
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface StoreInfo {
  storeName: string;
  slug: string;
  logo?: string;
}

interface ShippingAddress {
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postalCode?: string;
  label: string;
}

interface ParentOrderInfo {
  _id: string;
  orderNumber: string;
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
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

interface StatusHistory {
  status: string;
  note?: string;
  changedAt: string;
}

interface SellerOrder {
  _id: string;
  store: StoreInfo | string;
  order: ParentOrderInfo | string;
  items: SellerOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  status: string;
  statusHistory: StatusHistory[];
  createdAt: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: SellerOrder;
}

interface StatusUpdateResponse {
  success: boolean;
  message: string;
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
      return "bg-green-100 text-green-700";
    case "cancelled":
    case "returned":
      return "bg-red-100 text-red-700";
    case "shipped":
    case "processing":
      return "bg-blue-100 text-blue-700";
    case "confirmed":
      return "bg-indigo-100 text-indigo-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
};

const allowedNextStatuses: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  returned: [],
};

function SellerOrderDetailsPage() {
  const { sellerOrderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<SellerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");

  const fetchOrder = useCallback(async () => {
    if (!sellerOrderId) {
      setError("Invalid seller order ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/orders/${sellerOrderId}`,
        {
          credentials: "include",
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load order details.",
        );
      }

      setOrder(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order details.",
      );
    } finally {
      setLoading(false);
    }
  }, [sellerOrderId, navigate]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const handleStatusUpdate = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!sellerOrderId || !selectedStatus) {
      setUpdateError("Please select a new order status.");
      return;
    }

    if (statusNote.length > 300) {
      setUpdateError("Note cannot exceed 300 characters.");
      return;
    }

    try {
      setUpdating(true);
      setUpdateError("");
      setUpdateSuccess("");

      const response = await fetch(
        `${API_URL}/seller/orders/${sellerOrderId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: selectedStatus,
            ...(statusNote.trim()
              ? { note: statusNote.trim() }
              : {}),
          }),
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: StatusUpdateResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update order status.",
        );
      }

      setUpdateSuccess(
        result.message || "Order status updated successfully.",
      );
      setSelectedStatus("");
      setStatusNote("");

      await fetchOrder();
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : "Unable to update order status.",
      );
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm text-gray-500">
          Loading seller order details...
        </p>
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
          to="/seller/orders"
          className="mt-4 text-sm font-semibold text-[#725b49] hover:underline"
        >
          Back to Seller Orders
        </Link>
      </div>
    );
  }

  const parentOrder =
    typeof order.order === "object" ? order.order : null;

  const storeName =
    typeof order.store === "object"
      ? order.store.storeName
      : "BONGORA Store";

  const address = parentOrder?.shippingAddress;
  const nextStatuses = allowedNextStatuses[order.status] || [];

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/seller/orders"
          className="text-sm font-semibold text-[#725b49] hover:underline"
        >
          ← Back to Seller Orders
        </Link>

        {/* Order Header */}
        <div className="mb-8 mt-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Seller Order Details
            </p>

            <h1 className="mt-2 break-all text-2xl font-bold text-[#24211e] sm:text-3xl">
              {parentOrder?.orderNumber || order._id}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Placed on {formatDate(order.createdAt)}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Store: {storeName}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClass(order.status)}`}
          >
            {order.status}
          </span>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Products */}
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#24211e]">
                Ordered Products
              </h2>

              <div className="mt-5 space-y-6">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.variant}-${index}`}
                    className="flex gap-4 border-b border-[#eee9e3] pb-6 last:border-0 last:pb-0"
                  >
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="h-28 w-24 shrink-0 rounded-lg bg-[#f1eee9] object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-[#24211e]">
                        {item.productName}
                      </h3>

                      <p className="mt-2 text-sm text-gray-500">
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

                      <p className="mt-2 font-bold text-[#725b49]">
                        {formatPrice(
                          item.subtotal - item.discountAmount,
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Seller Order Status Update */}
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#24211e]">
                Update Order Status
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Current status:{" "}
                <span className="font-semibold capitalize text-[#725b49]">
                  {order.status}
                </span>
              </p>

              {nextStatuses.length > 0 ? (
                <form
                  onSubmit={handleStatusUpdate}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="seller-order-status"
                      className="mb-2 block text-sm font-semibold text-[#24211e]"
                    >
                      Select New Status
                    </label>

                    <select
                      id="seller-order-status"
                      value={selectedStatus}
                      onChange={(event) =>
                        setSelectedStatus(event.target.value)
                      }
                      required
                      disabled={updating}
                      className="w-full rounded-lg border border-[#e5ded6] bg-white px-4 py-3 text-sm capitalize outline-none focus:border-[#9b806b]"
                    >
                      <option value="">Choose a status</option>

                      {nextStatuses.map((status) => (
                        <option
                          key={status}
                          value={status}
                          className="capitalize"
                        >
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="seller-order-note"
                      className="mb-2 block text-sm font-semibold text-[#24211e]"
                    >
                      Note (Optional)
                    </label>

                    <textarea
                      id="seller-order-note"
                      value={statusNote}
                      onChange={(event) =>
                        setStatusNote(event.target.value)
                      }
                      maxLength={300}
                      rows={3}
                      disabled={updating}
                      placeholder="Add a note about this status update..."
                      className="w-full resize-y rounded-lg border border-[#e5ded6] px-4 py-3 text-sm outline-none focus:border-[#9b806b]"
                    />

                    <p className="mt-1 text-right text-xs text-gray-400">
                      {statusNote.length}/300 characters
                    </p>
                  </div>

                  {updateError && (
                    <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                      {updateError}
                    </p>
                  )}

                  {updateSuccess && (
                    <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                      {updateSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={updating || !selectedStatus}
                    className="w-full rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#514237] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {updating ? "Updating..." : "Update Order Status"}
                  </button>
                </form>
              ) : (
                <div className="mt-5 rounded-lg bg-gray-50 px-4 py-4 text-sm text-gray-500">
                  This order has reached its final status. No further
                  status updates are available.
                </div>
              )}

              {updateError && nextStatuses.length === 0 && (
                <p className="mt-3 text-sm text-red-600">
                  {updateError}
                </p>
              )}

              {updateSuccess && nextStatuses.length === 0 && (
                <p className="mt-3 text-sm text-green-700">
                  {updateSuccess}
                </p>
              )}
            </section>

            {/* Status History */}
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

          {/* Right Column */}
          <div className="space-y-6">
            {/* Customer Shipping Information */}
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Customer Shipping Information
              </h2>

              {address ? (
                <div className="mt-4 space-y-2 text-sm text-gray-600">
                  <p className="font-semibold text-[#24211e]">
                    {address.recipientName}
                  </p>

                  <p>{address.phone}</p>
                  <p>{address.addressLine}</p>

                  <p>
                    {address.area}, {address.district},{" "}
                    {address.division}
                  </p>

                  {address.postalCode && (
                    <p>Postal Code: {address.postalCode}</p>
                  )}

                  <p className="capitalize">
                    Address Type: {address.label}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm text-gray-500">
                  Shipping information is unavailable.
                </p>
              )}
            </section>

            {/* Payment Information */}
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Payment Information
              </h2>

              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="text-gray-500">Payment Method</p>
                  <p className="mt-1 font-semibold capitalize text-[#24211e]">
                    {parentOrder?.paymentMethod || "Unavailable"}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Payment Status</p>

                  <span
                    className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(parentOrder?.paymentStatus || "pending")}`}
                  >
                    {parentOrder?.paymentStatus || "Unavailable"}
                  </span>
                </div>
              </div>
            </section>

            {/* Order Summary */}
            <section className="rounded-xl border border-[#eee9e3] bg-white p-5">
              <h2 className="text-lg font-bold text-[#24211e]">
                Order Summary
              </h2>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Discount</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charge</span>
                  <span>{formatPrice(order.deliveryCharge)}</span>
                </div>

                <div className="flex justify-between border-t border-[#eee9e3] pt-4 font-bold text-[#24211e]">
                  <span>Total Amount</span>
                  <span className="text-lg text-[#725b49]">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SellerOrderDetailsPage;
