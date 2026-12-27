
import Cart from "../models/Cart";
import Address from "../models/Address";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";
import Category from "../models/Category";
import Coupon from "../models/Coupon";
import CouponUsage from "../models/CouponUsage";
import { releaseExpiredCartReservations } from "./cart.service";

import { CheckoutInput } from "../validations/checkout.validation";

// Checkout Item Snapshot
interface CheckoutItemSnapshot {
  productId: string;
  variantId: string;
  productName: string;
  productImage: string;
  price: number;
  size: string;
  color: string;
  sku: string;
  quantity: number;
  subtotal: number;
  discountAmount: number;
}

// Seller-wise Checkout Group
interface SellerCheckoutGroup {
  storeId: string;
  storeName: string;
  storeSlug: string;
  sellerId: string;
  items: CheckoutItemSnapshot[];
  subtotal: number;
  eligibleSubtotal: number;
  deliveryCharge: number;
  discountAmount: number;
}

// Round Monetary Values
const roundMoney = (amount: number): number => {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

// Calculate Coupon Discount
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

// Validate Customer Checkout
export const validateCheckout = async (
  customerId: string,
  data: CheckoutInput,
) => {
  // 1. Verify Customer Address
  const address = await Address.findOne({
    _id: data.addressId,
    customer: customerId,
  });

  if (!address) {
    throw new Error(
      "Delivery address not found. Please select a valid address.",
    );
  }

  // 2. Release expired reservations & Get Customer Cart
  await releaseExpiredCartReservations(customerId);

  const cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart || cart.items.length === 0) {
    throw new Error("Your shopping cart is empty.");
  }

  const sellerGroups = new Map<string, SellerCheckoutGroup>();

  let totalProductAmount = 0;
  let totalDeliveryCharge = 0;
  let totalEligibleAmount = 0;
  let discountAmount = 0;

  let couponInfo:
    | {
        code: string;
        discountType: "percentage" | "fixed";
        discountValue: number;
      }
    | null = null;

  // 3. Validate Every Cart Item
  for (const cartItem of cart.items) {
    const productId = cartItem.product.toString();
    const variantId = cartItem.variant.toString();
    const quantity = cartItem.quantity;

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid product quantity in your cart.");
    }

    // 4. Verify Product
    const product = await Product.findById(productId);

    if (data.storeId && product && product.store.toString() !== data.storeId) {
      continue;
    }

    if (!product || product.status !== "published") {
      throw new Error(
        "One or more products are no longer available.",
      );
    }

    // 5. Verify Store
    const store = await Store.findById(product.store);

    if (!store || store.status !== "active") {
      throw new Error(
        `The store selling "${product.name}" is currently unavailable.`,
      );
    }

    // 5b. Verify Category
    const category = await Category.findOne({
      _id: product.category,
      isActive: true,
    });

    if (!category) {
      throw new Error(
        `The category for "${product.name}" is currently unavailable.`,
      );
    }

    // 6. Verify Product Variant
    const variant = await ProductVariant.findOne({
      _id: variantId,
      product: product._id,
    });

    if (!variant) {
      throw new Error(
        `The selected variant for "${product.name}" is unavailable.`,
      );
    }

    // 7. Verify Reservation (stock was already reserved in cart)
    if (cartItem.reservedUntil && cartItem.reservedUntil <= new Date()) {
      throw new Error(
        `Reservation expired for "${product.name}". Please re-add it to your cart.`,
      );
    }

    // 8. Calculate Latest Price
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

    // 9. Validate Store Delivery Charge
    const deliveryCharge = store.deliveryCharge ?? 0;

    if (
      !Number.isFinite(deliveryCharge) ||
      deliveryCharge < 0
    ) {
      throw new Error(
        `Invalid delivery charge for store "${store.storeName}".`,
      );
    }

    const storeId = store._id.toString();

    // 10. Create Item Snapshot
    const itemSnapshot: CheckoutItemSnapshot = {
      productId: product._id.toString(),
      variantId: variant._id.toString(),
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

    // 11. Group Items by Seller Store
    if (!sellerGroups.has(storeId)) {
      sellerGroups.set(storeId, {
        storeId,
        storeName: store.storeName,
        storeSlug: store.slug,
        sellerId: store.owner.toString(),
        items: [],
        subtotal: 0,
        eligibleSubtotal: 0,
        deliveryCharge,
        discountAmount: 0,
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

  if (sellerGroups.size === 0) {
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

  // 12. Validate Coupon
 let eligibleProductIds = new Set<string>();
  if (data.couponCode) {
    const normalizedCode = data.couponCode.trim().toUpperCase();

    const coupon = await Coupon.findOne({
      code: normalizedCode,
    });

    if (!coupon) {
      throw new Error("Invalid coupon code.");
    }

    if (!coupon.isActive) {
      throw new Error("This coupon is currently inactive.");
    }

    const now = new Date();

    if (now < coupon.startsAt) {
      throw new Error("This coupon is not available yet.");
    }

    if (now >= coupon.expiresAt) {
      throw new Error("This coupon has expired.");
    }

    // Check Global Usage Limit
    if (coupon.usageCount >= coupon.usageLimit) {
      throw new Error(
        "This coupon usage limit has been reached.",
      );
    }

    // Check Customer Usage Limit
    const customerUsageCount = await CouponUsage.countDocuments({
      coupon: coupon._id,
      customer: customerId,
    });

    if (customerUsageCount >= coupon.perUserLimit) {
      throw new Error(
        "You have already reached the usage limit for this coupon.",
      );
    }

    // 13. Determine Eligible Products
  

    if (coupon.applicability === "all") {
      eligibleProductIds = new Set(
        Array.from(sellerGroups.values()).flatMap((group) =>
          group.items.map((item) => item.productId),
        ),
      );
    } else {
      eligibleProductIds = new Set(
  coupon.eligibleProducts.map(
    (id: { toString: () => string }) => id.toString(),
  ),
);
    }

    // 14. Calculate Eligible Amount Per Seller
    for (const group of sellerGroups.values()) {
      let eligibleSubtotal = 0;

      for (const item of group.items) {
        if (eligibleProductIds.has(item.productId)) {
          eligibleSubtotal = roundMoney(
            eligibleSubtotal + item.subtotal,
          );
        }
      }

      group.eligibleSubtotal = eligibleSubtotal;

      totalEligibleAmount = roundMoney(
        totalEligibleAmount + eligibleSubtotal,
      );
    }

    if (totalEligibleAmount <= 0) {
      throw new Error(
        "Your cart does not contain products eligible for this coupon.",
      );
    }

    // 15. Check Minimum Order Amount
    if (totalEligibleAmount < coupon.minOrderAmount) {
      throw new Error(
        `Minimum eligible product amount of ${coupon.minOrderAmount} is required for this coupon.`,
      );
    }

    // 16. Calculate Coupon Discount
    discountAmount = calculateCouponDiscount(
      totalEligibleAmount,
      coupon.discountType,
      coupon.discountValue,
      coupon.maxDiscountAmount,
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

    couponInfo = {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    };
  }

  // 17. Distribute Discount Across Seller Orders
  const eligibleGroups = Array.from(
    sellerGroups.entries(),
  ).filter(([, group]) => group.eligibleSubtotal > 0);

  const totalDiscountCents = Math.round(discountAmount * 100);

  let remainingSellerCents = totalDiscountCents;

  eligibleGroups.forEach(([storeId, group], index) => {
    let allocatedCents = 0;

    if (index === eligibleGroups.length - 1) {
      allocatedCents = remainingSellerCents;
    } else {
      allocatedCents = Math.round(
        (totalDiscountCents * group.eligibleSubtotal) /
          totalEligibleAmount,
      );

      allocatedCents = Math.min(
        allocatedCents,
        remainingSellerCents,
      );
    }

    group.discountAmount = allocatedCents / 100;

    remainingSellerCents -= allocatedCents;

    // 18. Distribute Seller Discount Across Eligible Items
    const eligibleItems = group.items.filter((item) =>
      eligibleProductIds.has(item.productId),
    );

    const sellerDiscountCents = Math.round(
      group.discountAmount * 100,
    );

    let remainingItemCents = sellerDiscountCents;

    eligibleItems.forEach((item, itemIndex) => {
      let itemDiscountCents = 0;

      if (itemIndex === eligibleItems.length - 1) {
        itemDiscountCents = remainingItemCents;
      } else {
        itemDiscountCents = Math.round(
          (sellerDiscountCents * item.subtotal) /
            group.eligibleSubtotal,
        );

        itemDiscountCents = Math.min(
          itemDiscountCents,
          remainingItemCents,
        );
      }

      item.discountAmount = itemDiscountCents / 100;

      remainingItemCents -= itemDiscountCents;
    });

    sellerGroups.set(storeId, group);
  });

  // 19. Prepare Checkout Summary
  const groupedOrders = Array.from(
    sellerGroups.values(),
  ).map((group) => ({
    ...group,
    totalAmount: roundMoney(
      group.subtotal +
        group.deliveryCharge -
        group.discountAmount,
    ),
  }));

  const grandTotal = roundMoney(
    totalProductAmount +
      totalDeliveryCharge -
      discountAmount,
  );

  if (!Number.isFinite(grandTotal) || grandTotal < 0) {
    throw new Error("Invalid checkout total.");
  }

  // 20. Verify Seller-wise Financial Consistency
  const sellerTotalAmount = roundMoney(
    groupedOrders.reduce(
      (total, group) => total + group.totalAmount,
      0,
    ),
  );

  if (sellerTotalAmount !== grandTotal) {
    throw new Error(
      "Checkout totals do not match seller order totals.",
    );
  }

  return {
    customerId,

    address: {
      addressId: address._id.toString(),
      recipientName: address.recipientName,
      phone: address.phone,
      division: address.division,
      district: address.district,
      area: address.area,
      addressLine: address.addressLine,
      postalCode: address.postalCode,
      label: address.label,
    },

    paymentMethod: data.paymentMethod,

    coupon: couponInfo,

    sellerOrders: groupedOrders,

    totalProductAmount,

    totalDeliveryCharge,

    discountAmount,

    grandTotal,
  };
};
