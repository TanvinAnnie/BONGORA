
import Cart from "../models/Cart";
import Address from "../models/Address";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";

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
}

// Seller-wise Checkout Group
interface SellerCheckoutGroup {
  storeId: string;
  storeName: string;
  storeSlug: string;
  sellerId: string;
  items: CheckoutItemSnapshot[];
  subtotal: number;
  deliveryCharge: number;
}

// Validate Customer Checkout
export const validateCheckout = async (
  customerId: string,
  data: CheckoutInput
) => {
  // 1. Verify Customer Address
  const address = await Address.findOne({
    _id: data.addressId,
    customer: customerId,
  });

  if (!address) {
    throw new Error(
      "Delivery address not found. Please select a valid address."
    );
  }

  // 2. Get Customer Cart
  const cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart || cart.items.length === 0) {
    throw new Error("Your shopping cart is empty.");
  }

  const sellerGroups = new Map<string, SellerCheckoutGroup>();

  let totalProductAmount = 0;
  let totalDeliveryCharge = 0;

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

    if (!product || product.status !== "published") {
      throw new Error(
        "One or more products are no longer available."
      );
    }

    // 5. Verify Store
    const store = await Store.findById(product.store);

    if (!store || store.status !== "active") {
      throw new Error(
        `The store selling "${product.name}" is currently unavailable.`
      );
    }

    // 6. Verify Product Variant
    const variant = await ProductVariant.findOne({
      _id: variantId,
      product: product._id,
    });

    if (!variant) {
      throw new Error(
        `The selected variant for "${product.name}" is unavailable.`
      );
    }

    // 7. Verify Current Stock
    if (variant.stock < quantity) {
      throw new Error(
        `Insufficient stock for "${product.name}" (${variant.size} / ${variant.color}). Available: ${variant.stock}.`
      );
    }

    // 8. Calculate Latest Price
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

    // 9. Validate Store Delivery Charge
    const deliveryCharge = store.deliveryCharge ?? 0;

    if (
      !Number.isFinite(deliveryCharge) ||
      deliveryCharge < 0
    ) {
      throw new Error(
        `Invalid delivery charge for store "${store.storeName}".`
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
        deliveryCharge,
      });

      totalDeliveryCharge += deliveryCharge;
    }

    const sellerGroup = sellerGroups.get(storeId)!;

    sellerGroup.items.push(itemSnapshot);
    sellerGroup.subtotal += itemSubtotal;

    totalProductAmount += itemSubtotal;
  }

  // 12. Prepare Checkout Summary
  const groupedOrders = Array.from(sellerGroups.values());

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

    sellerOrders: groupedOrders,

    totalProductAmount,

    totalDeliveryCharge,

    grandTotal: totalProductAmount + totalDeliveryCharge,
  };
};
