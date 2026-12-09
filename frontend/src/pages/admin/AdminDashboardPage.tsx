import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminDashboardData {
  users: {
    total: number;
    customers: number;
    sellers: number;
    admins: number;
    active: number;
    inactive: number;
  };
  stores: { total: number; active: number; suspended: number };
  sellerApplications: { pending: number; approved: number; rejected: number };
  products: { total: number; published: number; draft: number };
  orders: {
    total: number;
    pending: number;
    delivered: number;
    cancelled: number;
    totalSales: number;
    paidRevenue: number;
  };
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    grandTotal: number;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    customer?: { name?: string; email?: string };
    createdAt: string;
  }>;
}

const formatPrice = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`${API_URL}/admin/dashboard`, {
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load admin dashboard.");
      }
      setData(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#92765f]">
            ADMIN PANEL
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
            Platform Overview
          </h1>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading platform analytics...
          </div>
        ) : (
          <div className="space-y-8">
            {/* Revenue */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#28231f] p-6 text-white shadow-sm">
                <p className="text-xs uppercase tracking-wider text-gray-300">
                  Total Marketplace Sales (Non-Cancelled)
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {formatPrice(data.orders.totalSales)}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Across {data.orders.total} orders ({data.orders.delivered} delivered)
                </p>
              </div>
              <div className="rounded-2xl bg-[#92765f] p-6 text-white shadow-sm">
                <p className="text-xs uppercase tracking-wider text-white/80">
                  Paid Revenue
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {formatPrice(data.orders.paidRevenue)}
                </p>
                <p className="mt-1 text-xs text-white/80">
                  Verified COD & Paid Simulated Orders
                </p>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/admin/users"
                className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase text-gray-500">Users</p>
                <p className="mt-2 text-3xl font-bold text-[#28231f]">
                  {data.users.total}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {data.users.customers} customers · {data.users.sellers} sellers
                </p>
              </Link>

              <Link
                to="/admin/seller-applications"
                className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Pending Applications
                </p>
                <p className="mt-2 text-3xl font-bold text-yellow-600">
                  {data.sellerApplications.pending}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {data.sellerApplications.approved} approved ·{" "}
                  {data.sellerApplications.rejected} rejected
                </p>
              </Link>

              <Link
                to="/admin/stores"
                className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase text-gray-500">Stores</p>
                <p className="mt-2 text-3xl font-bold text-[#28231f]">
                  {data.stores.total}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {data.stores.active} active · {data.stores.suspended} suspended
                </p>
              </Link>

              <Link
                to="/admin/products"
                className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase text-gray-500">Products</p>
                <p className="mt-2 text-3xl font-bold text-[#28231f]">
                  {data.products.total}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {data.products.published} published · {data.products.draft} draft
                </p>
              </Link>
            </div>

            {/* Recent Orders */}
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="border-b border-gray-100 px-6 py-4">
                <h2 className="text-lg font-bold text-[#28231f]">Recent Orders</h2>
              </div>
              {data.recentOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  No orders placed yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-6 py-3">Order</th>
                        <th className="px-6 py-3">Customer</th>
                        <th className="px-6 py-3">Method</th>
                        <th className="px-6 py-3">Payment</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.recentOrders.map((order) => (
                        <tr key={order._id}>
                          <td className="px-6 py-4 font-semibold text-[#28231f]">
                            {order.orderNumber}
                          </td>
                          <td className="px-6 py-4 text-gray-600">
                            {order.customer?.name || "Customer"}
                          </td>
                          <td className="px-6 py-4 uppercase">{order.paymentMethod}</td>
                          <td className="px-6 py-4 capitalize">{order.paymentStatus}</td>
                          <td className="px-6 py-4 capitalize">{order.status}</td>
                          <td className="px-6 py-4 font-semibold">
                            {formatPrice(order.grandTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default AdminDashboardPage;
