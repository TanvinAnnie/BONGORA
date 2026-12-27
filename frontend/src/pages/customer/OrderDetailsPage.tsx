
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DemoPaymentGateway from "../../components/common/DemoPaymentGateway";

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

interface ReviewFormProps {
  productId: string;
  productName: string;
  sellerOrderId: string;
}

interface ReviewApiResponse {
  success: boolean;
  message: string;
}

interface ReturnFormProps {
  productId: string;
  variantId: string;
  productName: string;
  sellerOrderId: string;
  purchasedQuantity: number;
}

interface ReturnApiResponse {
  success: boolean;
  message: string;
  data?: {
    returnRequest: {
      _id: string;
      returnNumber: string;
      status: string;
    };
    refundSummary: {
      unitPrice: number;
      quantity: number;
      subtotal: number;
      discountAmount: number;
      refundAmount: number;
    };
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
    case "refunded":
      return "bg-green-100 text-green-700";
    case "cancelled":
    case "failed":
    case "returned":
    case "rejected":
      return "bg-red-100 text-red-700";
    case "shipped":
    case "processing":
      return "bg-blue-100 text-blue-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
};

// Customer Product Review Form
function ReviewForm({
  productId,
  productName,
  sellerOrderId,
}: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [open, setOpen] = useState(false);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (comment.trim().length < 3) {
      setError("Please write at least 3 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/reviews`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          sellerOrderId,
          rating,
          comment: comment.trim(),
        }),
      });

      const result: ReviewApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to submit review.");
      }

      setSuccess(true);
      setOpen(false);
      setComment("");
      setRating(5);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit review.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3">
      {success ? (
        <p className="text-sm font-medium text-green-700">
          Thank you! Your review has been submitted for moderation.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen((previous) => !previous);
            setError("");
          }}
          className="rounded-lg border border-[#725b49] px-4 py-2 text-sm font-semibold text-[#725b49] transition hover:bg-[#725b49] hover:text-white"
        >
          {open ? "Close Review Form" : "Write a Review"}
        </button>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-lg border border-[#eee9e3] bg-[#faf9f7] p-4"
        >
          <h4 className="font-semibold text-[#24211e]">
            Review: {productName}
          </h4>

          <label
            htmlFor={`rating-${sellerOrderId}-${productId}`}
            className="mt-4 block text-sm font-medium text-gray-700"
          >
            Your Rating
          </label>

          <select
            id={`rating-${sellerOrderId}-${productId}`}
            value={rating}
            onChange={(event) => setRating(Number(event.target.value))}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#725b49]"
          >
            <option value={5}>★★★★★ - Excellent</option>
            <option value={4}>★★★★☆ - Very Good</option>
            <option value={3}>★★★☆☆ - Good</option>
            <option value={2}>★★☆☆☆ - Fair</option>
            <option value={1}>★☆☆☆☆ - Poor</option>
          </select>

          <label
            htmlFor={`comment-${sellerOrderId}-${productId}`}
            className="mt-4 block text-sm font-medium text-gray-700"
          >
            Your Comment
          </label>

          <textarea
            id={`comment-${sellerOrderId}-${productId}`}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={4}
            minLength={3}
            maxLength={1000}
            placeholder="Share your experience with this product..."
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#725b49]"
            required
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {comment.length}/1000 characters
          </p>

          {error && (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-3 rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#725b49] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}
    </div>
  );
}

// Customer Return Request Form
function ReturnForm({
  productId,
  variantId,
  productName,
  sellerOrderId,
  purchasedQuantity,
}: ReturnFormProps) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("defective");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [refundAmount, setRefundAmount] = useState<number | null>(null);
  const [returnNumber, setReturnNumber] = useState("");

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (quantity < 1 || quantity > purchasedQuantity) {
      setError("Please select a valid return quantity.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/returns`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sellerOrderId,
          productId,
          variantId,
          quantity,
          reason,
          description: description.trim() || undefined,
        }),
      });

      const result: ReturnApiResponse = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Unable to submit return request.",
        );
      }

      setRefundAmount(result.data.refundSummary.refundAmount);
      setReturnNumber(result.data.returnRequest.returnNumber);
      setOpen(false);
      setDescription("");
      setQuantity(1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit return request.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3">
      {returnNumber ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3">
          <p className="text-sm font-semibold text-green-800">
            Return request submitted successfully.
          </p>

          <p className="mt-1 text-xs text-green-700">
            Return No: {returnNumber}
          </p>

          <p className="mt-1 text-sm font-semibold text-green-800">
            Estimated Refund: {formatPrice(refundAmount ?? 0)}
          </p>

          <p className="mt-1 text-xs text-green-700">
            Your request is pending review.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen((previous) => !previous);
            setError("");
          }}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          {open ? "Close Return Form" : "Request Return"}
        </button>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-lg border border-[#eee9e3] bg-[#faf9f7] p-4"
        >
          <h4 className="font-semibold text-[#24211e]">
            Return: {productName}
          </h4>

          <label
            htmlFor={`return-quantity-${sellerOrderId}-${variantId}`}
            className="mt-4 block text-sm font-medium text-gray-700"
          >
            Return Quantity
          </label>

          <select
            id={`return-quantity-${sellerOrderId}-${variantId}`}
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            {Array.from(
              { length: purchasedQuantity },
              (_, index) => index + 1,
            ).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          <label
            htmlFor={`return-reason-${sellerOrderId}-${variantId}`}
            className="mt-4 block text-sm font-medium text-gray-700"
          >
            Return Reason
          </label>

          <select
            id={`return-reason-${sellerOrderId}-${variantId}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="defective">Defective Product</option>
            <option value="wrong_item">Wrong Item Received</option>
            <option value="wrong_size">Wrong Size</option>
            <option value="not_as_described">Not As Described</option>
            <option value="quality_issue">Quality Issue</option>
            <option value="other">Other</option>
          </select>

          <label
            htmlFor={`return-description-${sellerOrderId}-${variantId}`}
            className="mt-4 block text-sm font-medium text-gray-700"
          >
            Description (Optional)
          </label>

          <textarea
            id={`return-description-${sellerOrderId}-${variantId}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            maxLength={1000}
            placeholder="Explain why you want to return this product..."
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {description.length}/1000 characters
          </p>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-3 rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#725b49] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Return Request"}
          </button>
        </form>
      )}
    </div>
  );
}

function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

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

  const handleCancelOrder = async () => {
    if (!orderId || cancelling) return;

    try {
      setCancelling(true);
      setCancelError("");

      const response = await fetch(
        `${API_URL}/customer/orders/${orderId}/cancel`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ note: "Cancelled by customer." }),
        },
      );

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to cancel order.");
      }

      await fetchOrder();
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Unable to cancel order.",
      );
    } finally {
      setCancelling(false);
    }
  };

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

          <div className="flex flex-wrap items-center gap-3">
            {(order.status === "pending" || order.status === "confirmed") && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancelOrder()}
                className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}

            <span
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClass(order.status)}`}
            >
              {order.status}
            </span>
          </div>
        </div>

        {cancelError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {cancelError}
          </div>
        )}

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
                                {formatPrice(
                                  item.subtotal - item.discountAmount,
                                )}
                              </p>

                              {sellerOrder.status === "delivered" && (
                                <>
                                  <ReviewForm
                                    productId={item.product}
                                    productName={item.productName}
                                    sellerOrderId={sellerOrder._id}
                                  />

                                  <ReturnForm
                                    productId={item.product}
                                    variantId={item.variant}
                                    productName={item.productName}
                                    sellerOrderId={sellerOrder._id}
                                    purchasedQuantity={item.quantity}
                                  />
                                </>
                              )}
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
                    <div
                      key={`${history.changedAt}-${index}`}
                      className="flex gap-3"
                    >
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

                {address.postalCode && (
                  <p>Postal Code: {address.postalCode}</p>
                )}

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

            {order.paymentMethod === "simulated" &&
              order.paymentStatus !== "paid" &&
              order.status !== "cancelled" &&
              payments[0]?._id && (
                <DemoPaymentGateway
                  orderId={order._id}
                  orderNumber={order.orderNumber}
                  amount={order.grandTotal}
                  initialPaymentId={payments[0]._id}
                  initialPaymentStatus={payments[0].status || order.paymentStatus}
                  onPaymentSuccess={() => {
                    void fetchOrder();
                  }}
                />
              )}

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
