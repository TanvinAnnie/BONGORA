
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface DashboardSummary {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  deliveredSales: number;
}

interface RecentOrder {
  _id: string;
  order?: {
    orderNumber?: string;
    createdAt?: string;
  } | string;
  store?: {
    storeName?: string;
  } | string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface DashboardData {
  summary: DashboardSummary;
  recentOrders: RecentOrder[];
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: DashboardData;
}

const initialSummary: DashboardSummary = {
  totalOrders: 0,
  pendingOrders: 0,
  confirmedOrders: 0,
  processingOrders: 0,
  shippedOrders: 0,
  deliveredOrders: 0,
  cancelledOrders: 0,
  returnedOrders: 0,
  deliveredSales: 0,
};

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

function SellerDashboardPage() {
  const navigate = useNavigate();

  const [summary, setSummary] =
    useState<DashboardSummary>(initialSummary);

  const [recentOrders, setRecentOrders] =
    useState<RecentOrder[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/dashboard`,
        {
          credentials: "include",
        },
      );

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        navigate("/login");
        return;
      }

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load seller dashboard.",
        );
      }

      setSummary(result.data.summary);
      setRecentOrders(result.data.recentOrders);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const dashboardCards = [
    {
      title: "Total Orders",
      value: summary.totalOrders,
      color: "border-l-gray-500",
    },
    {
      title: "Pending Orders",
      value: summary.pendingOrders,
      color: "border-l-yellow-500",
    },
    {
      title: "Confirmed Orders",
      value: summary.confirmedOrders,
      color: "border-l-indigo-500",
    },
    {
      title: "Processing Orders",
      value: summary.processingOrders,
      color: "border-l-blue-500",
    },
    {
      title: "Shipped Orders",
      value: summary.shippedOrders,
      color: "border-l-purple-500",
    },
    {
      title: "Delivered Orders",
      value: summary.deliveredOrders,
      color: "border-l-green-500",
    },
    {
      title: "Cancelled Orders",
      value: summary.cancelledOrders,
      color: "border-l-red-500",
    },
    {
      title: "Returned Orders",
      value: summary.returnedOrders,
      color: "border-l-orange-500",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm text-gray-500">
          Loading seller dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
        <p className="text-lg font-semibold text-red-600">
          {error}
        </p>

        <button
          type="button"
          onClick={() => void fetchDashboard()}
          className="mt-5 rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#44382f]"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Page Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#92765f]">
              SELLER PANEL
            </p>

            <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
              Dashboard Overview
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Monitor your store orders and sales performance.
            </p>
          </div>

        <div className="flex flex-wrap gap-3">
  <Link
    to="/seller/store"
    className="inline-flex items-center justify-center rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] transition hover:bg-gray-100"
  >
    Manage Store
  </Link>

  <Link
    to="/seller/products"
    className="inline-flex items-center justify-center rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] transition hover:bg-gray-100"
  >
    Manage Products
  </Link>

  <Link
    to="/seller/orders"
    className="inline-flex items-center justify-center rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#44382f]"
  >
    View All Orders
  </Link>

  <Link
    to="/seller/returns"
    className="inline-flex items-center justify-center rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] transition hover:bg-gray-100"
  >
    Returns
  </Link>

  <Link
    to="/seller/commissions"
    className="inline-flex items-center justify-center rounded-lg border border-[#28231f] px-5 py-3 text-sm font-semibold text-[#28231f] transition hover:bg-gray-100"
  >
    Commissions
  </Link>
</div>
        </div>

        {/* Delivered Sales */}
        <div className="mb-8 rounded-2xl bg-[#28231f] p-6 text-white shadow-sm sm:p-8">
          <p className="text-sm font-medium text-gray-300">
            Total Delivered Sales
          </p>

          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            {formatPrice(summary.deliveredSales)}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Based on delivered seller orders.
          </p>
        </div>

        {/* Order Statistics */}
        <section>
          <h2 className="mb-5 text-xl font-bold text-[#28231f]">
            Order Statistics
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dashboardCards.map((card) => (
              <div
                key={card.title}
                className={`rounded-xl border-l-4 ${card.color} bg-white p-5 shadow-sm`}
              >
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <p className="mt-3 text-3xl font-bold text-[#28231f]">
                  {card.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Orders */}
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#28231f]">
              Recent Orders
            </h2>

            <Link
              to="/seller/orders"
              className="text-sm font-semibold text-[#92765f] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            {recentOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="font-semibold text-gray-700">
                  No orders yet
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  Your recent orders will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-6 py-4">Order Number</th>
                      <th className="px-6 py-4">Store</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Total</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {recentOrders.map((order) => {
                      const parentOrder =
                        typeof order.order === "object"
                          ? order.order
                          : null;

                      const store =
                        typeof order.store === "object"
                          ? order.store
                          : null;

                      return (
                        <tr key={order._id}>
                          <td className="px-6 py-4 font-semibold text-[#28231f]">
                            {parentOrder?.orderNumber ||
                              order._id.slice(-8).toUpperCase()}
                          </td>

                          <td className="px-6 py-4 text-gray-600">
                            {store?.storeName || "My Store"}
                          </td>

                          <td className="px-6 py-4 text-gray-600">
                            {formatDate(order.createdAt)}
                          </td>

                          <td className="px-6 py-4 font-semibold text-[#28231f]">
                            {formatPrice(order.totalAmount)}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(order.status)}`}
                            >
                              {order.status}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <Link
                              to={`/seller/orders/${order._id}`}
                              className="font-semibold text-[#92765f] hover:underline"
                            >
                              Details
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default SellerDashboardPage;
