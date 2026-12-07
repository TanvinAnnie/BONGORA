
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface StoreInfo {
  storeName: string;
  slug: string;
  logo?: string;
}

interface SellerOrderItem {
  product: string;
  variant: string;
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

interface SellerOrder {
  _id: string;
  store: StoreInfo | string;
  items: SellerOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  status: string;
  statusHistory: {
    status: string;
    note?: string;
    changedAt: string;
  }[];
}

interface Order {
  _id: string;
  orderNumber: string;
  shippingAddress: {
    recipientName: string;
    phone: string;
    division: string;
    district: string;
    area: string;
    addressLine: string;
    postalCode?: string;
    label: string;
  };
  sellerOrders: SellerOrder[];
  totalProductAmount: number;
  totalDeliveryCharge: number;
  discountAmount: number;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  statusHistory: {
    status: string;
    note?: string;
    changedAt: string;
  }[];
  createdAt: string;
}

interface Payment {
  _id: string;
  paymentMethod: string;
  transactionId?: string;
  amount: number;
  status: string;
  attemptNumber: number;
  verifiedAt?: string;
  failureReason?: string;
  createdAt: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: {
    order: Order;
    payments: Payment[];
  };
}

const formatPrice = (amount: number) =>
  `৳${amount.toLocaleString("en-BD")}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const statusClass = (status: string) => {
  switch (status) {
    case "delivered":
    case "paid":
      return "bg-green-100 text-green-700";
    case "cancelled":
    case "failed":
    case "returned":
      return "bg-red-100 text-red-700";
    case "shipped":
    case "processing":
      return "bg-blue-100 text-blue-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
};

function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(async () => {
    if (!orderId) {
      setError("Invalid order ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/orders/${orderId}`,
        { credentials: "include" },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load order.");
      }

      setOrder(result.data.order);
      setPayments(result.data.payments || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load order.",
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, navigate]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm text-gray-500">Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
        <h1 className="text-xl font-bold text-red-600">
          {error || "Order not found"}
        </h1>
        <button
          type="button"
          onClick={() => void fetchOrder()}
          className="mt-5 rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white"
        >
          Try Again
        </button>
        <Link
          to="/orders"
          className="mt-4 text-sm font-semibold text-[#725b49]"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  const address = order.shippingAddress;

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/orders"
          className="text-sm font-semibold text-[#725b49] hover:underline"
        >
          ← Back to My Orders
        </Link>

        <div className="mb-8 mt-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Order Information
            </p>
            <h1 className="mt-2 break-all text-2xl font-bold text-[#24211e] sm:text-3xl">
              {order.orderNumber}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClass(order.status)}`}
          >
            {order.status}
          </span>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#24211e]">
                Ordered Products
              </h2>

              <div className="mt-5 space-y-7">
                {order.sellerOrders.map((sellerOrder) => {
                  const storeName =
                    typeof sellerOrder.store === "object"
                      ? sellerOrder.store.storeName
                      : "BONGORA Store";

                  return (
                    <div key={sellerOrder._id}>
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e3] pb-3">
                        <h3 className="font-semibold text-[#725b49]">
                          {storeName}
                        </h3>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(sellerOrder.status)}`}
                        >
                          {sellerOrder.status}
                        </span>
                      </div>

                      <div className="space-y-4">
                        {sellerOrder.items.map((item, index) => (
                          <div
                            key={`${item.variant}-${index}`}
                            className="flex gap-4"
                          >
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              className="h-24 w-20 shrink-0 rounded-lg bg-[#f1eee9] object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />

                            <div className="min-w-0 flex-1">
                              <h4 className="font-semibold text-[#24211e]">
                                {item.productName}
                              </h4>

                              <p className="mt-1 text-sm text-gray-500">
                                Size: {item.size} · Color: {item.color}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                SKU: {item.sku}
                              </p>

                              <p className="mt-2 text-sm text-gray-600">
                                {formatPrice(item.price)} × {item.quantity}
                              </p>

                              {item.discountAmount > 0 && (
                                <p className="mt-1 text-xs text-green-700">
                                  Discount: {formatPrice(item.discountAmount)}
                                </p>
                              )}

                              <p className="mt-1 font-bold text-[#725b49]">
                                {formatPrice(item.subtotal - item.discountAmount)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-5 space-y-2 border-t border-[#eee9e3] pt-4 text-sm">
                        <div className="flex justify-between text-gray-600">
                          <span>Store Subtotal</span>
                          <span>{formatPrice(sellerOrder.subtotal)}</span>
                        </div>

                        <div className="flex justify-between text-gray-600">
                          <span>Store Discount</span>
                          <span>
                            -{formatPrice(sellerOrder.discountAmount)}
                          </span>
                        </div>

                        <div className="flex justify-between text-gray-600">
                          <span>Delivery</span>
                          <span>
                            {formatPrice(sellerOrder.deliveryCharge)}
                          </span>
                        </div>

                        <div className="flex justify-between font-bold text-[#24211e]">
                          <span>Store Total</span>
                          <span>{formatPrice(sellerOrder.totalAmount)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#24211e]">
                Order Status History
              </h2>

              <div className="mt-5 space-y-5">
                {order.statusHistory?.length ? (
                  order.statusHistory.map((history, index) => (
                    <div key={`${history.changedAt}-${index}`} className="flex gap-3">
                      <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-[#9b806b]" />
                      <div>
                        <p className="font-semibold capitalize text-[#24211e]">
                          {history.status}
                        </p>
                        {history.note && (
                          <p className="mt-1 text-sm text-gray-500">
                            {history.note}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-400">
                          {formatDate(history.changedAt)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">
                    No status updates available yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Shipping Address
              </h2>

              <div className="mt-4 space-y-2 text-sm text-gray-600">
                <p className="font-semibold text-[#24211e]">
                  {address.recipientName}
                </p>
                <p>{address.phone}</p>
                <p>{address.addressLine}</p>
                <p>
                  {address.area}, {address.district}, {address.division}
                </p>
                {address.postalCode && <p>Postal Code: {address.postalCode}</p>}
                <p className="capitalize">Address Type: {address.label}</p>
              </div>
            </section>

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Payment Summary
              </h2>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Product Amount</span>
                  <span>{formatPrice(order.totalProductAmount)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery</span>
                  <span>{formatPrice(order.totalDeliveryCharge)}</span>
                </div>

                <div className="flex justify-between text-green-700">
                  <span>Discount</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>

                <div className="flex justify-between border-t border-[#eee9e3] pt-4 font-bold text-[#24211e]">
                  <span>Grand Total</span>
                  <span className="text-lg text-[#725b49]">
                    {formatPrice(order.grandTotal)}
                  </span>
                </div>

                <div className="border-t border-[#eee9e3] pt-4">
                  <p className="text-gray-500">Payment Method</p>
                  <p className="mt-1 font-semibold capitalize">
                    {order.paymentMethod}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Payment Status</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(order.paymentStatus)}`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Payment History
              </h2>

              <div className="mt-4 space-y-4">
                {payments.length ? (
                  payments.map((payment) => (
                    <div
                      key={payment._id}
                      className="border-b border-[#eee9e3] pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="text-sm font-semibold">
                          Attempt #{payment.attemptNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${statusClass(payment.status)}`}
                        >
                          {payment.status}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold text-[#725b49]">
                        {formatPrice(payment.amount)}
                      </p>

                      <p className="mt-1 text-xs capitalize text-gray-500">
                        {payment.paymentMethod}
                      </p>

                      {payment.transactionId && (
                        <p className="mt-1 break-all text-xs text-gray-500">
                          Transaction: {payment.transactionId}
                        </p>
                      )}

                      {payment.failureReason && (
                        <p className="mt-1 text-xs text-red-600">
                          {payment.failureReason}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-400">
                        {formatDate(payment.createdAt)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">
                    No payment records available.
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetailsPage;
