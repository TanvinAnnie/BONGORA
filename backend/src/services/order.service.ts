
import mongoose, { Types } from "mongoose";
import { randomBytes } from "crypto";

import Order, { IOrder } from "../models/Order";
import SellerOrder, {
  ISellerOrderItem,
} from "../models/SellerOrder";
import Payment from "../models/Payment";
import Cart from "../models/Cart";
import Address from "../models/Address";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";
import Category from "../models/Category";
import Coupon from "../models/Coupon";
import CouponUsage from "../models/CouponUsage";
import { createNotification } from "./notification.service";

import { CheckoutInput } from "../validations/checkout.validation";

// Seller-wise Order Group
interface SellerOrderGroup {
  storeId: Types.ObjectId;
  storeName: string;
  sellerId: Types.ObjectId;
  items: ISellerOrderItem[];
  subtotal: number;
  eligibleSubtotal: number;
  deliveryCharge: number;
}

// Round Monetary Values to Two Decimal Places
const roundMoney = (amount: number): number => {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

// Generate Unique Order Number
const generateOrderNumber = (): string => {
  const timestamp = Date.now();
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `BONGO-${timestamp}-${random}`;
};

// Calculate Discount for Coupon
const calculateCouponDiscount = (
  eligibleAmount: number,
  discountType: "percentage" | "fixed",
  discountValue: number,
  maxDiscountAmount?: number,
): number => {
  let discount = 0;

  if (discountType === "percentage") {
    discount = (eligibleAmount * discountValue) / 100;

    if (maxDiscountAmount !== undefined) {
      discount = Math.min(discount, maxDiscountAmount);
    }
  } else {
    discount = Math.min(discountValue, eligibleAmount);
  }

  return roundMoney(Math.min(discount, eligibleAmount));
};

// Distribute Discount Proportionally Among Seller Orders
const distributeSellerDiscounts = (
  sellerGroups: Map<string, SellerOrderGroup>,
  totalDiscount: number,
  totalEligibleAmount: number,
): Map<string, number> => {
  const distributions = new Map<string, number>();

  const eligibleGroups = Array.from(sellerGroups.entries()).filter(
    ([, group]) => group.eligibleSubtotal > 0,
  );

  if (
    totalDiscount <= 0 ||
    totalEligibleAmount <= 0 ||
    eligibleGroups.length === 0
  ) {
    for (const [storeId] of sellerGroups) {
      distributions.set(storeId, 0);
    }

    return distributions;
  }

  const totalDiscountCents = Math.round(totalDiscount * 100);

  let remainingCents = totalDiscountCents;

  eligibleGroups.forEach(([storeId, group], index) => {
    let allocatedCents = 0;

    if (index === eligibleGroups.length - 1) {
      // Last seller receives the rounding remainder.
      allocatedCents = remainingCents;
    } else {
      allocatedCents = Math.round(
        (totalDiscountCents * group.eligibleSubtotal) /
          totalEligibleAmount,
      );

      allocatedCents = Math.min(allocatedCents, remainingCents);
    }

    distributions.set(storeId, allocatedCents / 100);

    remainingCents -= allocatedCents;
  });

  for (const [storeId] of sellerGroups) {
    if (!distributions.has(storeId)) {
      distributions.set(storeId, 0);
    }
  }

  return distributions;
};

// Distribute Seller Discount Proportionally Among Eligible Items
const distributeItemDiscounts = (
  items: ISellerOrderItem[],
  totalDiscount: number,
  eligibleProductIds: Set<string>,
): void => {
  // Reset all item discounts before allocation.
  for (const item of items) {
    item.discountAmount = 0;
  }

  if (totalDiscount <= 0) {
    return;
  }

  const eligibleItems = items.filter((item) =>
    eligibleProductIds.has(item.product.toString()),
  );

  if (eligibleItems.length === 0) {
    throw new Error(
      "Unable to allocate discount to eligible products.",
    );
  }

  const eligibleSubtotal = eligibleItems.reduce(
    (total, item) => roundMoney(total + item.subtotal),
    0,
  );

  if (
    eligibleSubtotal <= 0 ||
    totalDiscount > eligibleSubtotal
  ) {
    throw new Error("Invalid item-level discount allocation.");
  }

  const totalDiscountCents = Math.round(totalDiscount * 100);

  let remainingCents = totalDiscountCents;

  eligibleItems.forEach((item, index) => {
    let allocatedCents = 0;

    if (index === eligibleItems.length - 1) {
      // Last eligible item receives the rounding remainder.
      allocatedCents = remainingCents;
    } else {
      allocatedCents = Math.round(
        (totalDiscountCents * item.subtotal) / eligibleSubtotal,
      );

      allocatedCents = Math.min(
        allocatedCents,
        remainingCents,
      );
    }

    item.discountAmount = allocatedCents / 100;

    remainingCents -= allocatedCents;
  });

  const allocatedTotal = roundMoney(
    items.reduce(
      (total, item) => total + item.discountAmount,
      0,
    ),
  );

  if (allocatedTotal !== roundMoney(totalDiscount)) {
    throw new Error(
      "Item-level discount allocation is inconsistent.",
    );
  }
};

// Create Customer Order
export const createOrder = async (
  customerId: string,
  data: CheckoutInput,
) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID.");
  }

  const customerObjectId = new Types.ObjectId(customerId);

  const session = await mongoose.startSession();

  let createdOrder: mongoose.HydratedDocument<IOrder> | null = null;
  let createdSellerOrders: mongoose.Types.ObjectId[] = [];
  let createdPayment: mongoose.Document | null = null;

  try {
    await session.withTransaction(async () => {
      // 1. Verify Customer Address
      const address = await Address.findOne({
        _id: data.addressId,
        customer: customerObjectId,
      }).session(session);

      if (!address) {
        throw new Error(
          "Delivery address not found. Please select a valid address.",
        );
      }

      // 2. Get Customer Cart
      const cart = await Cart.findOne({
        customer: customerObjectId,
      }).session(session);

      if (!cart || cart.items.length === 0) {
        throw new Error("Your shopping cart is empty.");
      }

      const sellerGroups = new Map<string, SellerOrderGroup>();
      const orderedCartItems: typeof cart.items = [];

      let totalProductAmount = 0;
      let totalDeliveryCharge = 0;
      let totalEligibleAmount = 0;

      // 3. Revalidate Every Cart Item
      for (const cartItem of cart.items) {
        const productId = cartItem.product;
        const variantId = cartItem.variant;
        const quantity = cartItem.quantity;

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error("Invalid product quantity in your cart.");
        }

        // 4. Verify Product
        const product = await Product.findById(productId).session(
          session,
        );

        if (
          data.storeId &&
          product &&
          product.store.toString() !== data.storeId
        ) {
          continue;
        }

        if (!product || product.status !== "published") {
          throw new Error(
            "One or more products are no longer available.",
          );
        }

        orderedCartItems.push(cartItem);

        // 5. Verify Store
        const store = await Store.findById(product.store).session(
          session,
        );

        if (!store || store.status !== "active") {
          throw new Error(
            `The store selling "${product.name}" is currently unavailable.`,
          );
        }

        // 5b. Verify Category
        const category = await Category.findOne({
          _id: product.category,
          isActive: true,
        }).session(session);

        if (!category) {
          throw new Error(
            `The category for "${product.name}" is currently unavailable.`,
          );
        }

        // 6. Verify Product Variant
        const variant = await ProductVariant.findOne({
          _id: variantId,
          product: product._id,
        }).session(session);

        if (!variant) {
          throw new Error(
            `The selected variant for "${product.name}" is unavailable.`,
          );
        }

        // 7. Validate Current Price
        const currentPrice = product.price;
        const itemSubtotal = roundMoney(currentPrice * quantity);

        if (
          !Number.isFinite(currentPrice) ||
          currentPrice < 0 ||
          !Number.isFinite(itemSubtotal)
        ) {
          throw new Error(
            `Invalid price for product "${product.name}".`,
          );
        }

        // 8. Validate Delivery Charge
        const deliveryCharge = store.deliveryCharge ?? 0;

        if (
          !Number.isFinite(deliveryCharge) ||
          deliveryCharge < 0
        ) {
          throw new Error(
            `Invalid delivery charge for "${store.storeName}".`,
          );
        }

        const storeId = store._id.toString();

        // 9. Prepare Purchase-time Item Snapshot
        const itemSnapshot: ISellerOrderItem = {
          product: product._id,
          variant: variant._id,
          productName: product.name,
          productImage: product.image,
          price: currentPrice,
          size: variant.size,
          color: variant.color,
          sku: variant.sku,
          quantity,
          subtotal: itemSubtotal,
          discountAmount: 0,
        };

        // 10. Group Products by Seller Store
        if (!sellerGroups.has(storeId)) {
          sellerGroups.set(storeId, {
            storeId: store._id,
            storeName: store.storeName,
            sellerId: store.owner,
            items: [],
            subtotal: 0,
            eligibleSubtotal: 0,
            deliveryCharge,
          });

          totalDeliveryCharge = roundMoney(
            totalDeliveryCharge + deliveryCharge,
          );
        }

        const sellerGroup = sellerGroups.get(storeId)!;

        sellerGroup.items.push(itemSnapshot);

        sellerGroup.subtotal = roundMoney(
          sellerGroup.subtotal + itemSubtotal,
        );

        totalProductAmount = roundMoney(
          totalProductAmount + itemSubtotal,
        );
      }

      if (sellerGroups.size === 0 || orderedCartItems.length === 0) {
        throw new Error(
          data.storeId
            ? "No items found in your cart for the selected store."
            : "Your shopping cart has no eligible items for checkout.",
        );
      }

      if (sellerGroups.size > 1) {
        throw new Error(
          "Please select a single store to checkout. Orders must be placed one store at a time.",
        );
      }

      // 11. Validate Coupon Inside Transaction
      let couponDocument:
        | mongoose.HydratedDocument<
            import("../models/Coupon").ICoupon
          >
        | null = null;

      let discountAmount = 0;

      let eligibleProductIds = new Set<string>();

      if (data.couponCode) {
        const normalizedCode = data.couponCode.trim().toUpperCase();

        couponDocument = await Coupon.findOne({
          code: normalizedCode,
        }).session(session);

        if (!couponDocument) {
          throw new Error("Invalid coupon code.");
        }

        if (!couponDocument.isActive) {
          throw new Error("This coupon is currently inactive.");
        }

        const now = new Date();

        if (now < couponDocument.startsAt) {
          throw new Error("This coupon is not available yet.");
        }

        if (now >= couponDocument.expiresAt) {
          throw new Error("This coupon has expired.");
        }

        if (couponDocument.usageCount >= couponDocument.usageLimit) {
          throw new Error(
            "This coupon usage limit has been reached.",
          );
        }

        // Check Customer Usage Limit
        const customerUsageCount = await CouponUsage.countDocuments({
          coupon: couponDocument._id,
          customer: customerObjectId,
        }).session(session);

        if (customerUsageCount >= couponDocument.perUserLimit) {
          throw new Error(
            "You have already reached the usage limit for this coupon.",
          );
        }

        // Determine Eligible Products
        if (couponDocument.applicability === "all") {
          eligibleProductIds = new Set(
            Array.from(sellerGroups.values()).flatMap((group) =>
              group.items.map((item) => item.product.toString()),
            ),
          );
        } else {
          eligibleProductIds = new Set(
            (
              couponDocument.eligibleProducts as Types.ObjectId[]
            ).map((id: Types.ObjectId) => id.toString()),
          );
        }

        for (const [storeId, group] of sellerGroups) {
          let groupEligibleAmount = 0;

          for (const item of group.items) {
            const isEligible = eligibleProductIds.has(
              item.product.toString(),
            );

            if (isEligible) {
              groupEligibleAmount = roundMoney(
                groupEligibleAmount + item.subtotal,
              );
            }
          }

          group.eligibleSubtotal = groupEligibleAmount;

          totalEligibleAmount = roundMoney(
            totalEligibleAmount + groupEligibleAmount,
          );

          sellerGroups.set(storeId, group);
        }

        // Check Eligible Product Amount
        if (totalEligibleAmount <= 0) {
          throw new Error(
            "Your cart does not contain products eligible for this coupon.",
          );
        }

        // Check Minimum Order Amount
        if (totalEligibleAmount < couponDocument.minOrderAmount) {
          throw new Error(
            `Minimum eligible product amount of ${couponDocument.minOrderAmount} is required for this coupon.`,
          );
        }

        // Calculate Discount
        discountAmount = calculateCouponDiscount(
          totalEligibleAmount,
          couponDocument.discountType,
          couponDocument.discountValue,
          couponDocument.maxDiscountAmount,
        );

        if (
          !Number.isFinite(discountAmount) ||
          discountAmount <= 0 ||
          discountAmount > totalEligibleAmount
        ) {
          throw new Error(
            "Unable to calculate a valid coupon discount.",
          );
        }
      }

      // 12. Distribute Discount Across Seller Orders
      const sellerDiscounts = distributeSellerDiscounts(
        sellerGroups,
        discountAmount,
        totalEligibleAmount,
      );

      // 13. Distribute Seller Discounts Across Individual Items
      for (const [storeId, group] of sellerGroups) {
        const sellerDiscount = sellerDiscounts.get(storeId) ?? 0;

        distributeItemDiscounts(
          group.items,
          sellerDiscount,
          eligibleProductIds,
        );
      }

      // 14. Calculate Final Parent Order Amount
      const grandTotal = roundMoney(
        totalProductAmount +
          totalDeliveryCharge -
          discountAmount,
      );

      if (!Number.isFinite(grandTotal) || grandTotal < 0) {
        throw new Error("Invalid order total.");
      }

      // 15. Atomically Deduct Stock
      for (const cartItem of orderedCartItems) {
        const stockUpdate = await ProductVariant.updateOne(
          {
            _id: cartItem.variant,
            product: cartItem.product,
            stock: { $gte: cartItem.quantity },
          },
          {
            $inc: {
              stock: -cartItem.quantity,
            },
          },
          {
            session,
          },
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new Error(
            "Insufficient stock. Please update your cart and try again.",
          );
        }
      }

      // 16. Create Parent Order
      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            customer: customerObjectId,

            shippingAddress: {
              recipientName: address.recipientName,
              phone: address.phone,
              division: address.division,
              district: address.district,
              area: address.area,
              addressLine: address.addressLine,
              postalCode: address.postalCode,
              label: address.label,
            },

            sellerOrders: [],

            totalProductAmount,
            totalDeliveryCharge,
            discountAmount,
            grandTotal,

            paymentMethod: data.paymentMethod,
            paymentStatus: "pending",
            status: "pending",

            statusHistory: [
              {
                status: "pending",
                note: "Order placed successfully.",
                changedBy: customerObjectId,
                changedAt: new Date(),
              },
            ],
          },
        ],
        { session },
      );

      createdOrder = order;

      // 17. Atomically Reserve Coupon Usage and Record Usage
      if (couponDocument && discountAmount > 0) {
        const usageUpdate = await Coupon.updateOne(
          {
            _id: couponDocument._id,
            isActive: true,
            startsAt: { $lte: new Date() },
            expiresAt: { $gt: new Date() },
            usageCount: {
              $lt: couponDocument.usageLimit,
            },
          },
          {
            $inc: {
              usageCount: 1,
            },
          },
          { session },
        );

        if (usageUpdate.modifiedCount !== 1) {
          throw new Error(
            "This coupon is no longer available. Please try another coupon.",
          );
        }

        await CouponUsage.create(
          [
            {
              coupon: couponDocument._id,
              customer: customerObjectId,
              order: order._id,
              discountAmount,
            },
          ],
          { session },
        );
      }

      // 18. Create Seller-wise Sub-orders
      const sellerOrderDocuments = Array.from(
        sellerGroups.entries(),
      ).map(([storeId, group]) => {
        const sellerDiscount = sellerDiscounts.get(storeId) ?? 0;

        // Verify item-level discount reconciliation.
        const itemDiscountTotal = roundMoney(
          group.items.reduce(
            (total, item) => total + item.discountAmount,
            0,
          ),
        );

        if (itemDiscountTotal !== roundMoney(sellerDiscount)) {
          throw new Error(
            "Seller item discounts do not match seller order discount.",
          );
        }

        const sellerTotal = roundMoney(
          group.subtotal +
            group.deliveryCharge -
            sellerDiscount,
        );

        return {
          order: order._id,
          customer: customerObjectId,
          seller: group.sellerId,
          store: group.storeId,
          items: group.items,
          subtotal: group.subtotal,
          deliveryCharge: group.deliveryCharge,
          discountAmount: sellerDiscount,
          totalAmount: sellerTotal,
          status: "pending" as const,
          statusHistory: [
            {
              status: "pending" as const,
              note: "Seller order created.",
              changedBy: customerObjectId,
              changedAt: new Date(),
            },
          ],
        };
      });

      const sellerOrders = await SellerOrder.insertMany(
        sellerOrderDocuments,
        { session },
      );

      createdSellerOrders = sellerOrders.map(
        (sellerOrder) => sellerOrder._id,
      );

      // 19. Link Seller Orders to Parent Order
      order.sellerOrders = createdSellerOrders;

      await order.save({ session });

      // 20. Create Initial Payment Attempt
      const [payment] = await Payment.create(
        [
          {
            order: order._id,
            customer: customerObjectId,
            paymentMethod: data.paymentMethod,
            amount: grandTotal,
            status: "pending",
            attemptNumber: 1,
          },
        ],
        { session },
      );

      createdPayment = payment;

      // 21. Remove Ordered Store Items from Customer Cart
      const orderedVariantIds = orderedCartItems.map(
        (item) => new Types.ObjectId(item.variant.toString()),
      );

      const cartUpdate = await Cart.updateOne(
        {
          _id: cart._id,
          customer: customerObjectId,
        },
        {
          $pull: {
            items: {
              variant: { $in: orderedVariantIds },
            },
          },
        },
        { session },
      );

      if (cartUpdate.matchedCount !== 1) {
        throw new Error(
          "Unable to clear cart after order creation.",
        );
      }

      // 22. Verify Financial Consistency
      const sellerTotalAmount = sellerOrderDocuments.reduce(
        (total, sellerOrder) =>
          roundMoney(total + sellerOrder.totalAmount),
        0,
      );

      if (sellerTotalAmount !== grandTotal) {
        throw new Error(
          "Order financial totals do not match seller order totals.",
        );
      }

      // 23. Verify Global Discount Consistency
      const allocatedSellerDiscount = roundMoney(
        sellerOrderDocuments.reduce(
          (total, sellerOrder) =>
            roundMoney(total + sellerOrder.discountAmount),
          0,
        ),
      );

      if (allocatedSellerDiscount !== roundMoney(discountAmount)) {
        throw new Error(
          "Seller discounts do not match parent order discount.",
        );
      }
    });

    
if (!createdOrder || !createdPayment) {
  throw new Error("Order creation failed.");
}

const confirmedOrder =
  createdOrder as mongoose.HydratedDocument<IOrder>;


    // 24. Create Seller Notifications After Successful Transaction
    // Notifications run after the order transaction commits.
    // A notification failure must never invalidate a successfully created order.
  

    try {
      const sellerOrdersForNotifications = await SellerOrder.find({
        _id: { $in: createdSellerOrders },
      })
        .select("_id seller")
        .lean();

      const notificationResults = await Promise.allSettled(
        sellerOrdersForNotifications.map((sellerOrder) =>
          createNotification({
            recipient: sellerOrder.seller.toString(),
            recipientRole: "seller",
            notificationType: "new_order",
            title: "New Order Received",
            message: `A new order (${confirmedOrder.orderNumber}) has been placed for your store.`,
            relatedOrder: confirmedOrder._id.toString(),
            relatedSellerOrder: sellerOrder._id.toString(),
          }),
        ),
      );

      const failedNotifications = notificationResults.filter(
        (result) => result.status === "rejected",
      );

      if (failedNotifications.length > 0) {
        console.error(
          `${failedNotifications.length} seller notification(s) could not be created.`,
          failedNotifications,
        );
      }
    } catch (notificationError) {
      console.error(
        "Failed to create seller order notifications:",
        notificationError,
      );
    }

    // 25. Return Created Order
    return {
      order: createdOrder,
      sellerOrders: createdSellerOrders,
      payment: createdPayment,
    };
  } finally {
    await session.endSession();
  }
};

// Cancel Customer Order and Restore Stock
export const cancelCustomerOrder = async (
  customerId: string,
  orderId: string,
  note?: string,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(customerId) ||
    !mongoose.Types.ObjectId.isValid(orderId)
  ) {
    throw Object.assign(new Error("Invalid customer or order ID."), {
      statusCode: 400,
    });
  }

  const customerObjectId = new Types.ObjectId(customerId);
  const orderObjectId = new Types.ObjectId(orderId);

  const session = await mongoose.startSession();

  try {
    let cancelledOrder: mongoose.HydratedDocument<IOrder> | null = null;
    let sellerNotifications: Array<{
      sellerId: string;
      sellerOrderId: string;
      orderNumber: string;
    }> = [];

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderObjectId,
        customer: customerObjectId,
      }).session(session);

      if (!order) {
        throw Object.assign(new Error("Order not found."), {
          statusCode: 404,
        });
      }

      if (order.status === "cancelled") {
        throw Object.assign(new Error("Order is already cancelled."), {
          statusCode: 409,
        });
      }

      if (order.status !== "pending" && order.status !== "confirmed") {
        throw Object.assign(
          new Error(
            `Order cannot be cancelled in its current status (${order.status}).`,
          ),
          { statusCode: 409 },
        );
      }

      const sellerOrders = await SellerOrder.find({
        order: order._id,
      }).session(session);

      const nonCancellableSellerOrder = sellerOrders.find(
        (so) =>
          so.status !== "pending" &&
          so.status !== "confirmed" &&
          so.status !== "cancelled",
      );

      if (nonCancellableSellerOrder) {
        throw Object.assign(
          new Error(
            `Order cannot be cancelled because a seller order is already ${nonCancellableSellerOrder.status}.`,
          ),
          { statusCode: 409 },
        );
      }

      const cancelReason =
        note?.trim() || "Order cancelled by customer.";

      for (const sellerOrder of sellerOrders) {
        if (sellerOrder.status === "cancelled") {
          continue;
        }

        // Restore variant stock for each item
        for (const item of sellerOrder.items) {
          await ProductVariant.updateOne(
            {
              _id: item.variant,
              product: item.product,
            },
            {
              $inc: {
                stock: item.quantity,
              },
            },
            { session },
          );
        }

        sellerOrder.status = "cancelled";
        sellerOrder.statusHistory.push({
          status: "cancelled",
          note: cancelReason,
          changedBy: customerObjectId,
          changedAt: new Date(),
        });

        await sellerOrder.save({ session });

        sellerNotifications.push({
          sellerId: sellerOrder.seller.toString(),
          sellerOrderId: sellerOrder._id.toString(),
          orderNumber: order.orderNumber,
        });
      }

      order.status = "cancelled";
      order.statusHistory.push({
        status: "cancelled",
        note: cancelReason,
        changedBy: customerObjectId,
        changedAt: new Date(),
      });

      await order.save({ session });
      cancelledOrder = order;
    });

    if (!cancelledOrder) {
      throw new Error("Order cancellation failed.");
    }

    if (sellerNotifications.length > 0) {
      try {
        await Promise.allSettled(
          sellerNotifications.map((item) =>
            createNotification({
              recipient: item.sellerId,
              recipientRole: "seller",
              notificationType: "order_status_updated",
              title: "Order Cancelled by Customer",
              message: `Order ${item.orderNumber} was cancelled by the customer.`,
              relatedOrder: (cancelledOrder as mongoose.HydratedDocument<IOrder>)._id.toString(),
              relatedSellerOrder: item.sellerOrderId,
            }),
          ),
        );
      } catch (notificationError) {
        console.error(
          "Failed to create seller cancellation notifications:",
          notificationError,
        );
      }
    }

    return cancelledOrder;
  } finally {
    await session.endSession();
  }
};
