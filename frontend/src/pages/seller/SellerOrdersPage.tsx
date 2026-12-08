
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type SellerOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

interface SellerOrderStore {
  storeName?: string;
  slug?: string;
  logo?: string;
}

interface ParentOrder {
  orderNumber?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    address?: string;
    city?: string;
  };
}

interface SellerOrderItem {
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
  order?: ParentOrder;
  store?: SellerOrderStore;
  items: SellerOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  status: SellerOrderStatus;
  createdAt: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalOrders: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface SellerOrdersResponse {
  success: boolean;
  message?: string;
  data?: {
    orders: SellerOrder[];
    pagination: Pagination;
  };
}

const statusStyles: Record<SellerOrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  returned: "bg-gray-100 text-gray-700",
};

const formatStatus = (status: SellerOrderStatus) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const formatCurrency = (amount: number) =>
  `৳${Number(amount || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/orders?page=${page}&limit=10`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result: SellerOrdersResponse = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Failed to load seller orders.",
        );
      }

      setOrders(result.data.orders);
      setPagination(result.data.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-500">
            Seller Dashboard
          </p>

          <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            Orders
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View and manage orders received by your store.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Orders</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {pagination?.totalOrders ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Current Page</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {pagination
                ? `${pagination.currentPage} / ${pagination.totalPages || 1}`
                : "—"}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">
              Recent Orders
            </h2>
          </div>

          {loading ? (
            <div className="flex min-h-60 items-center justify-center">
              <div className="text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-black" />
                <p className="mt-3 text-sm text-gray-500">
                  Loading orders...
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={fetchOrders}
                className="mt-4 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
              >
                Try Again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <h3 className="text-lg font-semibold text-gray-900">
                No orders yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                New customer orders will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Order</th>
                      <th className="px-5 py-4 font-semibold">Date</th>
                      <th className="px-5 py-4 font-semibold">Items</th>
                      <th className="px-5 py-4 font-semibold">Total</th>
                      <th className="px-5 py-4 font-semibold">Payment</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {orders.map((order) => (
                      <tr key={order._id} className="hover:bg-gray-50">
                        <td className="px-5 py-4 font-semibold text-gray-900">
                          {order.order?.orderNumber || order._id.slice(-8)}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {order.items?.reduce(
                            (total, item) => total + item.quantity,
                            0,
                          ) ?? 0}
                        </td>

                        <td className="px-5 py-4 font-medium text-gray-900">
                          {formatCurrency(order.totalAmount)}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          <span className="capitalize">
                            {order.order?.paymentMethod || "N/A"}
                          </span>
                          <p className="mt-1 text-xs text-gray-400">
                            {order.order?.paymentStatus || "N/A"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              statusStyles[order.status]
                            }`}
                          >
                            {formatStatus(order.status)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            to={`/seller/orders/${order._id}`}
                            className="font-medium text-blue-600 hover:text-blue-800"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-500">
                  Page {pagination?.currentPage ?? page} of{" "}
                  {pagination?.totalPages || 1}
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={!pagination?.hasPreviousPage || loading}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    disabled={!pagination?.hasNextPage || loading}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
