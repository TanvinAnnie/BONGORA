
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface StoreInfo {
  storeName: string;
  slug: string;
}

interface SellerOrder {
  _id: string;
  store: StoreInfo | string;
  status: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  totalProductAmount: number;
  totalDeliveryCharge: number;
  discountAmount: number;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  sellerOrders: SellerOrder[];
  createdAt: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalOrders: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: {
    orders: Order[];
    pagination: Pagination;
  };
}

const formatPrice = (amount: number) =>
  `৳${amount.toLocaleString("en-BD")}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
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

function OrderHistoryPage() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/orders?page=${page}&limit=10`,
        { credentials: "include" },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(result.data.orders);
      setPagination(result.data.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, navigate]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
            Your Account
          </p>
          <h1 className="text-3xl font-bold text-[#24211e]">
            My Orders
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            View and track your purchases from BONGORA.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={() => void fetchOrders()}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-12 text-center text-sm text-gray-500">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-[#eee9e3] bg-white px-6 py-16 text-center">
            <div className="text-5xl">📦</div>
            <h2 className="mt-5 text-xl font-bold text-[#24211e]">
              No Orders Yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Your orders will appear here after you make a purchase.
            </p>
            <Link
              to="/products"
              className="mt-6 inline-block rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-5 flex justify-between text-sm text-gray-500">
              <span>Total Orders: {pagination?.totalOrders ?? 0}</span>
              <span>
                Page {pagination?.currentPage} of{" "}
                {pagination?.totalPages}
              </span>
            </div>

            <div className="space-y-5">
              {orders.map((order) => (
                <article
                  key={order._id}
                  className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee9e3] pb-4">
                    <div>
                      <p className="text-xs text-gray-500">Order Number</p>
                      <h2 className="mt-1 break-all font-bold text-[#24211e]">
                        {order.orderNumber}
                      </h2>
                      <p className="mt-2 text-xs text-gray-500">
                        Placed on {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(order.status)}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-gray-500">Order Total</p>
                      <p className="mt-1 font-bold text-[#725b49]">
                        {formatPrice(order.grandTotal)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Payment</p>
                      <p className="mt-1 text-sm font-semibold capitalize text-[#24211e]">
                        {order.paymentMethod}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Payment Status</p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-1 text-xs font-semibold capitalize ${statusClass(order.paymentStatus)}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Stores</p>
                      <p className="mt-1 text-sm font-semibold text-[#24211e]">
                        {order.sellerOrders.length}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#eee9e3] py-4">
                    {order.sellerOrders.map((sellerOrder) => {
                      const storeName =
                        typeof sellerOrder.store === "object"
                          ? sellerOrder.store.storeName
                          : "BONGORA Store";

                      return (
                        <div
                          key={sellerOrder._id}
                          className="flex flex-wrap items-center justify-between gap-3 text-sm"
                        >
                          <span className="text-gray-600">
                            {storeName}
                          </span>
                          <span className="font-medium capitalize text-[#24211e]">
                            {sellerOrder.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end border-t border-[#eee9e3] pt-4">
                   <Link
  to={`/orders/${order._id}`}
  className="rounded-lg bg-[#e8ded3] px-5 py-2.5 text-sm font-semibold text-[#51463d] transition hover:bg-[#d8c6b5] hover:text-[#28231f]"
>
  View Order Details →
</Link>
                  </div>
                </article>
              ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-gray-500">
                  {pagination.currentPage} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default OrderHistoryPage;
