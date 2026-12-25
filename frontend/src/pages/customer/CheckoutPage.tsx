
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface Address {
  _id: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postalCode?: string;
  label?: string;
  isDefault: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface CheckoutItem {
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
  discountAmount?: number;
}

interface SellerOrder {
  storeId: string;
  storeName: string;
  storeSlug: string;
  sellerId: string;
  items: CheckoutItem[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount?: number;
}

interface CheckoutSummary {
  customerId: string;
  address: {
    addressId: string;
    recipientName: string;
    phone: string;
    division: string;
    district: string;
    area: string;
    addressLine: string;
    postalCode?: string;
    label?: string;
  };
  paymentMethod: "cod" | "simulated";
  sellerOrders: SellerOrder[];
  totalProductAmount: number;
  discountAmount?: number;
  totalDeliveryCharge: number;
  grandTotal: number;
}

interface CartStoreOption {
  storeId: string;
  storeName: string;
  itemCount: number;
  subtotal: number;
}

interface CartApiItem {
  product: {
    _id: string;
    price: number;
    store?: {
      _id: string;
      storeName: string;
    };
  };
  quantity: number;
}

interface CartApiResponseData {
  items: CartApiItem[];
}

interface OrderResult {
  order: {
    _id: string;
    orderNumber?: string;
    grandTotal: number;
    discountAmount?: number;
    paymentStatus?: string;
  };
  sellerOrders: string[];
  payment: {
    _id: string;
    status: string;
  };
}
const PRODUCT_IMAGE_FALLBACK =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
      <rect width="100%" height="100%" fill="#f1eee9"/>
      <text x="50%" y="50%" text-anchor="middle"
        dominant-baseline="middle" fill="#9b806b"
        font-family="Arial" font-size="16">
        No Image
      </text>
    </svg>
  `);

function formatPrice(amount: number) {
  return `৳${amount.toLocaleString("en-BD")}`;
}

function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cartStores, setCartStores] = useState<CartStoreOption[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState(
    searchParams.get("storeId") || "",
  );
  const initialStoreIdRef = useRef(searchParams.get("storeId") || "");
  const [selectedAddress, setSelectedAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "cod" | "simulated"
  >("cod");

  const [couponCode, setCouponCode] = useState("");
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paying, setPaying] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [placedOrder, setPlacedOrder] = useState<OrderResult | null>(
    null,
  );
  const [paymentCompleted, setPaymentCompleted] = useState(false);

  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [addressResponse, cartResponse] = await Promise.all([
        fetch(`${API_URL}/customer/addresses`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/customer/cart`, {
          credentials: "include",
        }),
      ]);

      if (
        addressResponse.status === 401 ||
        addressResponse.status === 403 ||
        cartResponse.status === 401 ||
        cartResponse.status === 403
      ) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<Address[]> = await addressResponse.json();

      if (!addressResponse.ok || !result.success) {
        throw new Error(result.message || "Unable to load addresses.");
      }

      const cartResult: ApiResponse<CartApiResponseData> =
        await cartResponse.json();

      if (cartResponse.ok && cartResult.success) {
        const storeMap = new Map<string, CartStoreOption>();

        for (const item of cartResult.data?.items || []) {
          const storeId = item.product?.store?._id;
          if (!storeId) continue;

          if (!storeMap.has(storeId)) {
            storeMap.set(storeId, {
              storeId,
              storeName:
                item.product.store?.storeName || "BONGORA Store",
              itemCount: 0,
              subtotal: 0,
            });
          }

          const entry = storeMap.get(storeId)!;
          entry.itemCount += item.quantity;
          entry.subtotal += item.product.price * item.quantity;
        }

        const stores = Array.from(storeMap.values());
        setCartStores(stores);

        const requestedStoreId = initialStoreIdRef.current;
        const validRequested = stores.some(
          (store) => store.storeId === requestedStoreId,
        );

        if (validRequested) {
          setSelectedStoreId(requestedStoreId);
        } else if (stores.length > 0) {
          setSelectedStoreId(stores[0].storeId);
        } else {
          setSelectedStoreId("");
        }
      }

      const addressList = result.data || [];
      setAddresses(addressList);

      const defaultAddress = addressList.find(
        (address) => address.isDefault,
      );

      setSelectedAddress(
        defaultAddress?._id || addressList[0]?._id || "",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load addresses.",
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const validateCheckout = useCallback(async () => {
    if (!selectedAddress) {
      setSummary(null);
      return;
    }

    try {
      setValidating(true);
      setError("");
      setSummary(null);

      const response = await fetch(
        `${API_URL}/customer/checkout/validate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            addressId: selectedAddress,
            ...(selectedStoreId ? { storeId: selectedStoreId } : {}),
            paymentMethod,
            ...(couponCode.trim()
              ? { couponCode: couponCode.trim() }
              : {}),
          }),
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<CheckoutSummary> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Checkout validation failed.",
        );
      }

      setSummary(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to validate checkout.",
      );
    } finally {
      setValidating(false);
    }
  }, [selectedAddress, selectedStoreId, paymentMethod, couponCode, navigate]);

  useEffect(() => {
    void fetchAddresses();
  }, [fetchAddresses]);

  useEffect(() => {
    if (selectedAddress && (cartStores.length <= 1 || selectedStoreId)) {
      void validateCheckout();
    }
  }, [selectedAddress, selectedStoreId, cartStores.length, paymentMethod, validateCheckout]);

  const placeOrder = async () => {
    if (!selectedAddress || placingOrder || !summary) return;

    try {
      setPlacingOrder(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/customer/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          addressId: selectedAddress,
          ...(selectedStoreId ? { storeId: selectedStoreId } : {}),
          paymentMethod,
          ...(couponCode.trim()
            ? { couponCode: couponCode.trim() }
            : {}),
        }),
      });

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<OrderResult> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to place order.");
      }

      setPlacedOrder(result.data);
      setSuccess("Your order has been placed successfully.");

      window.dispatchEvent(
        new Event("bongora:customer-data-changed"),
      );

      if (paymentMethod === "cod") {
        setPaymentCompleted(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to place order.",
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  const completeSimulatedPayment = async () => {
    if (!placedOrder?.payment?._id || paying) return;

    try {
      setPaying(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/payments/${placedOrder.payment._id}/simulate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ outcome: "success" }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Simulated payment failed.",
        );
      }

      setPaymentCompleted(true);
      setSuccess("Demo payment completed successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete simulated payment.",
      );
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm font-medium text-gray-500">
          Loading checkout...
        </p>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="min-h-[60vh] bg-[#faf9f7] px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">
            {paymentMethod === "cod" || paymentCompleted ? "✅" : "📦"}
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#24211e]">
            Order Placed Successfully!
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            Your order has been created successfully.
          </p>

          <div className="mt-6 rounded-xl bg-[#faf9f7] p-5 text-left">
            <p className="text-sm text-gray-500">Order ID</p>
            <p className="mt-1 break-all font-semibold text-[#24211e]">
              {placedOrder.order.orderNumber ||
                placedOrder.order._id}
            </p>

            <div className="mt-4 flex justify-between text-sm">
              <span className="text-gray-500">Order Total</span>
              <strong>
                {formatPrice(placedOrder.order.grandTotal)}
              </strong>
            </div>

            <div className="mt-3 flex justify-between text-sm">
              <span className="text-gray-500">Payment Method</span>
              <strong>
                {paymentMethod === "cod"
                  ? "Cash on Delivery"
                  : "Simulated Payment"}
              </strong>
            </div>

            {paymentMethod === "cod" && (
              <p className="mt-4 text-sm text-green-700">
                Please pay when your order is delivered.
              </p>
            )}

            {paymentMethod === "simulated" && (
              <p className="mt-4 text-sm text-gray-600">
                {paymentCompleted
                  ? "Demo payment successful."
                  : "Complete the demo payment to mark this payment as successful."}
              </p>
            )}
          </div>

          {paymentMethod === "simulated" && !paymentCompleted && (
            <button
              type="button"
              onClick={() => void completeSimulatedPayment()}
              disabled={paying}
              className="mt-6 w-full rounded-lg bg-[#28231f] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#51463d] disabled:opacity-50"
            >
              {paying ? "Processing..." : "Complete Demo Payment"}
            </button>
          )}

          {cartStores.filter((store) => store.storeId !== selectedStoreId)
            .length > 0 && (
            <button
              type="button"
              onClick={() => {
                const remaining = cartStores.filter(
                  (store) => store.storeId !== selectedStoreId,
                );
                const nextStoreId = remaining[0].storeId;
                setCartStores(remaining);
                setSelectedStoreId(nextStoreId);
                setSearchParams({ storeId: nextStoreId });
                setPlacedOrder(null);
                setPaymentCompleted(false);
                setSuccess("");
                setError("");
                setCouponCode("");
              }}
              className="mt-4 w-full rounded-lg bg-[#725b49] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5d493a]"
            >
              Checkout Next Store (
              {
                cartStores.filter(
                  (store) => store.storeId !== selectedStoreId,
                ).length
              }{" "}
              remaining)
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-4 w-full rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] hover:bg-gray-50"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if (!addresses.length) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
        <h1 className="text-2xl font-bold text-[#24211e]">
          No Delivery Address Found
        </h1>

        <p className="mt-3 text-sm text-gray-500">
          Please add a delivery address before proceeding.
        </p>

        <button
          type="button"
          onClick={() => navigate("/addresses")}
          className="mt-6 rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white"
        >
          Manage Addresses
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
            Almost There
          </p>

          <h1 className="text-3xl font-bold text-[#24211e] sm:text-4xl">
            Checkout
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Confirm your delivery details and place your order.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {cartStores.length > 1 && (
              <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#24211e]">
                  Select Store to Checkout
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Orders and payments are processed one store at a time. Items
                  from other stores will remain in your cart.
                </p>

                <div className="mt-4 space-y-3">
                  {cartStores.map((store) => (
                    <label
                      key={store.storeId}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition ${
                        selectedStoreId === store.storeId
                          ? "border-[#725b49] bg-[#faf9f7]"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="checkoutStore"
                          value={store.storeId}
                          checked={selectedStoreId === store.storeId}
                          onChange={() => {
                            setSelectedStoreId(store.storeId);
                            setSearchParams({ storeId: store.storeId });
                          }}
                          className="accent-[#725b49]"
                        />
                        <div>
                          <p className="font-semibold text-[#24211e]">
                            {store.storeName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {store.itemCount}{" "}
                            {store.itemCount === 1 ? "item" : "items"}
                          </p>
                        </div>
                      </div>

                      <span className="text-sm font-bold text-[#725b49]">
                        {formatPrice(store.subtotal)}
                      </span>
                    </label>
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#24211e]">
                  Delivery Address
                </h2>

                <Link
                  to="/addresses"
                  className="text-sm font-semibold text-[#725b49] hover:underline"
                >
                  Manage Addresses
                </Link>
              </div>

              <div className="mt-5 space-y-3">
                {addresses.map((address) => (
                  <label
                    key={address._id}
                    className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                      selectedAddress === address._id
                        ? "border-[#725b49] bg-[#faf9f7]"
                        : "border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryAddress"
                      value={address._id}
                      checked={selectedAddress === address._id}
                      onChange={() => setSelectedAddress(address._id)}
                      className="mt-1 accent-[#725b49]"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#24211e]">
                          {address.recipientName}
                        </span>

                        {address.label && (
                          <span className="rounded-full bg-[#f1eee9] px-2 py-1 text-xs capitalize text-[#725b49]">
                            {address.label}
                          </span>
                        )}

                        {address.isDefault && (
                          <span className="text-xs font-semibold text-green-700">
                            Default
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm text-gray-600">
                        {address.addressLine}, {address.area},{" "}
                        {address.district}, {address.division}
                        {address.postalCode
                          ? ` - ${address.postalCode}`
                          : ""}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Phone: {address.phone}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-xl font-bold text-[#24211e]">
                Payment Method
              </h2>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                    paymentMethod === "cod"
                      ? "border-[#725b49] bg-[#faf9f7]"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="accent-[#725b49]"
                  />

                  <div>
                    <p className="font-semibold text-[#24211e]">
                      Cash on Delivery
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Pay when your order arrives
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                    paymentMethod === "simulated"
                      ? "border-[#725b49] bg-[#faf9f7]"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="simulated"
                    checked={paymentMethod === "simulated"}
                    onChange={() => setPaymentMethod("simulated")}
                    className="accent-[#725b49]"
                  />

                  <div>
                    <p className="font-semibold text-[#24211e]">
                      Demo Payment
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Development testing only
                    </p>
                  </div>
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-xl font-bold text-[#24211e]">
                Coupon Code
              </h2>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value)}
                  placeholder="Enter coupon code"
                  maxLength={30}
                  className="min-w-0 flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#725b49]"
                />

                <button
                  type="button"
                  onClick={() => void validateCheckout()}
                  disabled={validating || !selectedAddress}
                  className="rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] hover:bg-gray-50 disabled:opacity-50"
                >
                  {validating ? "Checking..." : "Update Summary"}
                </button>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Coupon discount is verified and calculated when your order
                is placed.
              </p>
            </section>
          </div>

          <aside className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#24211e]">
              Order Summary
            </h2>

            {validating ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Validating your order...
              </p>
            ) : summary ? (
              <>
                <div className="mt-6 space-y-6">
                  {summary.sellerOrders.map((seller) => (
                    <div
                      key={seller.storeId}
                      className="border-b border-[#eee9e3] pb-5"
                    >
                      <h3 className="font-semibold text-[#725b49]">
                        {seller.storeName}
                      </h3>

                      <div className="mt-4 space-y-4">
                        {seller.items.map((item) => (
                          <div
                            key={item.variantId}
                            className="flex gap-3"
                          >
                           <img
  src={item.productImage || PRODUCT_IMAGE_FALLBACK}
  alt={item.productName}
  onError={(event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = PRODUCT_IMAGE_FALLBACK;
  }}
  className="h-16 w-14 shrink-0 rounded-lg bg-[#f1eee9] object-cover"
/>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#24211e]">
                                {item.productName}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {item.size} / {item.color} · Qty:{" "}
                                {item.quantity}
                              </p>

                              <p className="mt-1 text-sm font-semibold text-[#725b49]">
                                {formatPrice(item.subtotal)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex justify-between text-sm text-gray-600">
                        <span>Store Subtotal</span>
                        <span>{formatPrice(seller.subtotal)}</span>
                      </div>
{(seller.discountAmount ?? 0) > 0 && (
  <div className="mt-2 flex justify-between text-sm text-green-700">
    <span>Coupon Discount</span>
    <span>-{formatPrice(seller.discountAmount ?? 0)}</span>
  </div>
)}
                      <div className="mt-2 flex justify-between text-sm text-gray-600">
                        <span>Delivery Charge</span>
                        <span>
                          {formatPrice(seller.deliveryCharge)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Product Amount</span>
                    <span>
                      {formatPrice(summary.totalProductAmount)}
                    </span>
                  </div>
{(summary.discountAmount ?? 0) > 0 && (
  <div className="flex justify-between text-sm font-medium text-green-700">
    <span>Coupon Discount</span>
    <span>-{formatPrice(summary.discountAmount ?? 0)}</span>
  </div>
)}
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Total Delivery</span>
                    <span>
                      {formatPrice(summary.totalDeliveryCharge)}
                    </span>
                  </div>

                  <div className="border-t border-[#eee9e3] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#24211e]">
                        Grand Total
                      </span>

                      <span className="text-xl font-bold text-[#725b49]">
                        {formatPrice(summary.grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void placeOrder()}
                  disabled={placingOrder || validating || !summary}
                  className="mt-7 w-full rounded-lg bg-[#28231f] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#51463d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {placingOrder ? "Placing Order..." : "Place Order"}
                </button>
              </>
            ) : (
              <p className="mt-5 text-sm text-gray-500">
                Select a delivery address to see your order summary.
              </p>
            )}

            <Link
              to="/cart"
              className="mt-5 block text-center text-sm font-semibold text-[#725b49] hover:underline"
            >
              Back to Cart
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
