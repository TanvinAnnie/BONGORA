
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

import { CheckoutInput } from "../validations/checkout.validation";

// Seller-wise Order Group
interface SellerOrderGroup {
  storeId: Types.ObjectId;
  storeName: string;
  sellerId: Types.ObjectId;
  items: ISellerOrderItem[];
  subtotal: number;
  deliveryCharge: number;
}

// Generate Unique Order Number
const generateOrderNumber = (): string => {
  const timestamp = Date.now();
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `BONGO-${timestamp}-${random}`;
};

// Create Customer Order
export const createOrder = async (
  customerId: string,
  data: CheckoutInput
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
          "Delivery address not found. Please select a valid address."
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

      let totalProductAmount = 0;
      let totalDeliveryCharge = 0;

      // 3. Revalidate Every Cart Item
      for (const cartItem of cart.items) {
        const productId = cartItem.product;
        const variantId = cartItem.variant;
        const quantity = cartItem.quantity;

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error("Invalid product quantity in your cart.");
        }

        // 4. Verify Product
        const product = await Product.findById(productId).session(session);

        if (!product || product.status !== "published") {
          throw new Error(
            "One or more products are no longer available."
          );
        }

        // 5. Verify Store
        const store = await Store.findById(product.store).session(session);

        if (!store || store.status !== "active") {
          throw new Error(
            `The store selling "${product.name}" is currently unavailable.`
          );
        }

        // 6. Verify Product Variant
        const variant = await ProductVariant.findOne({
          _id: variantId,
          product: product._id,
        }).session(session);

        if (!variant) {
          throw new Error(
            `The selected variant for "${product.name}" is unavailable.`
          );
        }

        // 7. Validate Current Price
        const currentPrice = product.price;
        const itemSubtotal = currentPrice * quantity;

        if (
          !Number.isFinite(currentPrice) ||
          currentPrice < 0 ||
          !Number.isFinite(itemSubtotal)
        ) {
          throw new Error(
            `Invalid price for product "${product.name}".`
          );
        }

        // 8. Validate Delivery Charge
        const deliveryCharge = store.deliveryCharge ?? 0;

        if (
          !Number.isFinite(deliveryCharge) ||
          deliveryCharge < 0
        ) {
          throw new Error(
            `Invalid delivery charge for "${store.storeName}".`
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
        };

        // 10. Group Products by Seller Store
        if (!sellerGroups.has(storeId)) {
          sellerGroups.set(storeId, {
            storeId: store._id,
            storeName: store.storeName,
            sellerId: store.owner,
            items: [],
            subtotal: 0,
            deliveryCharge,
          });

          totalDeliveryCharge += deliveryCharge;
        }

        const sellerGroup = sellerGroups.get(storeId)!;

        sellerGroup.items.push(itemSnapshot);
        sellerGroup.subtotal += itemSubtotal;

        totalProductAmount += itemSubtotal;
      }

      // 11. Calculate Final Amount
      const discountAmount = 0;

      const grandTotal =
        totalProductAmount +
        totalDeliveryCharge -
        discountAmount;

      if (!Number.isFinite(grandTotal) || grandTotal < 0) {
        throw new Error("Invalid order total.");
      }

      // 12. Atomically Deduct Stock
      for (const cartItem of cart.items) {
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
          }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new Error(
            "Insufficient stock. Please update your cart and try again."
          );
        }
      }

      // 13. Create Parent Order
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
        { session }
      );

      createdOrder = order;

      // 14. Create Seller-wise Sub-orders
      const sellerOrderDocuments = Array.from(
        sellerGroups.values()
      ).map((group) => ({
        order: order._id,
        customer: customerObjectId,
        seller: group.sellerId,
        store: group.storeId,
        items: group.items,
        subtotal: group.subtotal,
        deliveryCharge: group.deliveryCharge,
        discountAmount: 0,
        totalAmount:
          group.subtotal + group.deliveryCharge,
        status: "pending" as const,
        statusHistory: [
          {
            status: "pending" as const,
            note: "Seller order created.",
            changedBy: customerObjectId,
            changedAt: new Date(),
          },
        ],
      }));

      const sellerOrders = await SellerOrder.insertMany(
        sellerOrderDocuments,
        { session }
      );

      createdSellerOrders = sellerOrders.map(
        (sellerOrder) => sellerOrder._id
      );

      // 15. Link Seller Orders to Parent Order
      order.sellerOrders = createdSellerOrders;

      await order.save({ session });

      // 16. Create Initial Payment Attempt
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
        { session }
      );

      createdPayment = payment;

      // 17. Clear Customer Cart
      const cartUpdate = await Cart.updateOne(
        {
          _id: cart._id,
          customer: customerObjectId,
        },
        {
          $set: {
            items: [],
          },
        },
        { session }
      );

      if (cartUpdate.matchedCount !== 1) {
        throw new Error(
          "Unable to clear cart after order creation."
        );
      }
    });

    if (!createdOrder || !createdPayment) {
      throw new Error("Order creation failed.");
    }

    // 18. Return Created Order
    return {
      order: createdOrder,
      sellerOrders: createdSellerOrders,
      payment: createdPayment,
    };
  } finally {
    await session.endSession();
  }
};
