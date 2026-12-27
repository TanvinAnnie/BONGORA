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

interface StoreRevenueItem {
  storeId: string;
  storeName: string;
  slug: string;
  status: "active" | "suspended";
  deliveryCharge: number;
  owner?: { name?: string; email?: string };
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  totalItemsSold: number;
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  allTimeRevenue: number;
  dailyPaidRevenue: number;
  weeklyPaidRevenue: number;
  monthlyPaidRevenue: number;
  yearlyPaidRevenue: number;
  allTimePaidRevenue: number;
}

interface StoreRevenueAnalyticsData {
  stores: StoreRevenueItem[];
  totals: {
    dailyRevenue: number;
    weeklyRevenue: number;
    monthlyRevenue: number;
    yearlyRevenue: number;
    allTimeRevenue: number;
    allTimePaidRevenue: number;
    totalOrders: number;
  };
}

interface StoreRevenueDetailsData {
  store: {
    _id: string;
    storeName: string;
    slug: string;
    status: string;
    deliveryCharge: number;
    owner?: { name?: string; email?: string; phone?: string };
  };
  summary: {
    totalOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    returnedOrders: number;
    totalSubtotal: number;
    totalDeliveryCharge: number;
    totalDiscount: number;
    dailyRevenue: number;
    weeklyRevenue: number;
    monthlyRevenue: number;
    yearlyRevenue: number;
    allTimeRevenue: number;
    allTimePaidRevenue: number;
  };
  recentOrders: Array<{
    _id: string;
    items: Array<{ productName: string; quantity: number }>;
    subtotal: number;
    deliveryCharge: number;
    discountAmount: number;
    totalAmount: number;
    status: string;
    createdAt: string;
    order?: {
      orderNumber?: string;
      paymentStatus?: string;
      paymentMethod?: string;
    };
    customer?: { name?: string; email?: string };
  }>;
}

const formatPrice = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [storeAnalytics, setStoreAnalytics] =
    useState<StoreRevenueAnalyticsData | null>(null);
  const [storeSearch, setStoreSearch] = useState("");
  const [storeStatusFilter, setStoreStatusFilter] = useState<
    "all" | "active" | "suspended"
  >("all");
  const [revenueMode, setRevenueMode] = useState<"sales" | "paid">("sales");

  const [selectedStoreDetails, setSelectedStoreDetails] =
    useState<StoreRevenueDetailsData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [dashboardRes, revenueRes] = await Promise.all([
        fetch(`${API_URL}/admin/dashboard`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/admin/stores/revenue`, {
          credentials: "include",
        }),
      ]);
      const result = await dashboardRes.json();
      if (!dashboardRes.ok || !result.success) {
        throw new Error(result.message || "Failed to load admin dashboard.");
      }
      setData(result.data);

      const revenueResult = await revenueRes.json();
      if (revenueRes.ok && revenueResult.success) {
        setStoreAnalytics(revenueResult.data);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const openStoreDetails = async (storeId: string) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedStoreDetails(null);

      const response = await fetch(
        `${API_URL}/admin/stores/${storeId}/revenue`,
        { credentials: "include" }
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load store sales details."
        );
      }
      setSelectedStoreDetails(result.data);
    } catch (err) {
      setDetailsError(
        err instanceof Error
          ? err.message
          : "Failed to load store sales details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const filteredStores = (storeAnalytics?.stores || []).filter((store) => {
    const matchesStatus =
      storeStatusFilter === "all" || store.status === storeStatusFilter;
    const q = storeSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      store.storeName.toLowerCase().includes(q) ||
      store.slug.toLowerCase().includes(q) ||
      (store.owner?.name || "").toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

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

            {/* Period Revenue Strip */}
            {storeAnalytics && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#eee9e3] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Today (Daily)
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#28231f]">
                    {formatPrice(storeAnalytics.totals.dailyRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    All stores non-cancelled sales
                  </p>
                </div>
                <div className="rounded-xl border border-[#eee9e3] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Last 7 Days (Weekly)
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#28231f]">
                    {formatPrice(storeAnalytics.totals.weeklyRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Rolling 7-day store sales
                  </p>
                </div>
                <div className="rounded-xl border border-[#eee9e3] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    This Month (Monthly)
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#28231f]">
                    {formatPrice(storeAnalytics.totals.monthlyRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Current calendar month
                  </p>
                </div>
                <div className="rounded-xl border border-[#eee9e3] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    This Year (Yearly)
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#92765f]">
                    {formatPrice(storeAnalytics.totals.yearlyRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Current calendar year
                  </p>
                </div>
              </div>
            )}

            {/* Store-Wise Revenue & Sales Breakdown */}
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-gray-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#28231f]">
                    Store-Wise Revenue & Sales Breakdown
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Daily, weekly, monthly, and yearly revenue per store. Click
                    Sales Details to inspect orders.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                    placeholder="Search store or owner..."
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#92765f]"
                  />

                  <select
                    value={storeStatusFilter}
                    onChange={(e) =>
                      setStoreStatusFilter(
                        e.target.value as "all" | "active" | "suspended"
                      )
                    }
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#92765f]"
                  >
                    <option value="all">All Stores</option>
                    <option value="active">Active Only</option>
                    <option value="suspended">Suspended Only</option>
                  </select>

                  <div className="inline-flex rounded-lg border border-gray-200 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setRevenueMode("sales")}
                      className={`rounded-md px-3 py-1.5 font-semibold transition ${
                        revenueMode === "sales"
                          ? "bg-[#28231f] text-white"
                          : "text-gray-600 hover:text-[#28231f]"
                      }`}
                    >
                      Total Sales
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevenueMode("paid")}
                      className={`rounded-md px-3 py-1.5 font-semibold transition ${
                        revenueMode === "paid"
                          ? "bg-[#92765f] text-white"
                          : "text-gray-600 hover:text-[#28231f]"
                      }`}
                    >
                      Paid Revenue
                    </button>
                  </div>
                </div>
              </div>

              {filteredStores.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  No matching stores found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Store</th>
                        <th className="px-4 py-3">Orders / Items</th>
                        <th className="px-4 py-3 text-right">Daily</th>
                        <th className="px-4 py-3 text-right">Weekly (7d)</th>
                        <th className="px-4 py-3 text-right">Monthly</th>
                        <th className="px-4 py-3 text-right">Yearly</th>
                        <th className="px-4 py-3 text-right">All-Time</th>
                        <th className="px-5 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredStores.map((store) => {
                        const daily =
                          revenueMode === "paid"
                            ? store.dailyPaidRevenue
                            : store.dailyRevenue;
                        const weekly =
                          revenueMode === "paid"
                            ? store.weeklyPaidRevenue
                            : store.weeklyRevenue;
                        const monthly =
                          revenueMode === "paid"
                            ? store.monthlyPaidRevenue
                            : store.monthlyRevenue;
                        const yearly =
                          revenueMode === "paid"
                            ? store.yearlyPaidRevenue
                            : store.yearlyRevenue;
                        const allTime =
                          revenueMode === "paid"
                            ? store.allTimePaidRevenue
                            : store.allTimeRevenue;

                        return (
                          <tr key={store.storeId} className="hover:bg-[#faf9f7]">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[#28231f]">
                                  {store.storeName}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                    store.status === "active"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {store.status}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-gray-400">
                                Owner: {store.owner?.name || "Seller"} · /{store.slug}
                              </p>
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-600">
                              <p className="font-semibold text-[#28231f]">
                                {store.totalOrders} orders ({store.deliveredOrders} delivered)
                              </p>
                              <p className="mt-0.5 text-gray-400">
                                {store.totalItemsSold} items sold
                              </p>
                            </td>
                            <td className="px-4 py-4 text-right font-medium text-[#28231f]">
                              {formatPrice(daily)}
                            </td>
                            <td className="px-4 py-4 text-right font-medium text-[#28231f]">
                              {formatPrice(weekly)}
                            </td>
                            <td className="px-4 py-4 text-right font-medium text-[#28231f]">
                              {formatPrice(monthly)}
                            </td>
                            <td className="px-4 py-4 text-right font-semibold text-[#92765f]">
                              {formatPrice(yearly)}
                            </td>
                            <td className="px-4 py-4 text-right font-bold text-[#28231f]">
                              {formatPrice(allTime)}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => void openStoreDetails(store.storeId)}
                                className="rounded-lg border border-[#92765f] px-3 py-1.5 text-xs font-semibold text-[#92765f] transition hover:bg-[#92765f] hover:text-white"
                              >
                                Sales Details
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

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

      {/* Store Sales Details Modal */}
      {(detailsLoading || detailsError || selectedStoreDetails) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#92765f]">
                  Store Sales & Revenue Details
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#28231f]">
                  {selectedStoreDetails?.store.storeName || "Loading store..."}
                </h3>
                {selectedStoreDetails?.store.owner && (
                  <p className="mt-1 text-xs text-gray-500">
                    Owner: {selectedStoreDetails.store.owner.name} (
                    {selectedStoreDetails.store.owner.email})
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedStoreDetails(null);
                  setDetailsError("");
                }}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            {detailsLoading ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Loading store sales details...
              </div>
            ) : detailsError ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {detailsError}
              </div>
            ) : selectedStoreDetails ? (
              <div className="mt-5 space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-[#faf9f7] p-4">
                    <p className="text-xs text-gray-500">Daily Revenue</p>
                    <p className="mt-1 text-lg font-bold text-[#28231f]">
                      {formatPrice(selectedStoreDetails.summary.dailyRevenue)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] p-4">
                    <p className="text-xs text-gray-500">Weekly (7d)</p>
                    <p className="mt-1 text-lg font-bold text-[#28231f]">
                      {formatPrice(selectedStoreDetails.summary.weeklyRevenue)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] p-4">
                    <p className="text-xs text-gray-500">Monthly Revenue</p>
                    <p className="mt-1 text-lg font-bold text-[#28231f]">
                      {formatPrice(selectedStoreDetails.summary.monthlyRevenue)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] p-4">
                    <p className="text-xs text-gray-500">Yearly Revenue</p>
                    <p className="mt-1 text-lg font-bold text-[#92765f]">
                      {formatPrice(selectedStoreDetails.summary.yearlyRevenue)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-100 p-4 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-gray-500">All-Time Sales</p>
                    <p className="mt-1 font-bold text-[#28231f]">
                      {formatPrice(selectedStoreDetails.summary.allTimeRevenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Paid Revenue</p>
                    <p className="mt-1 font-bold text-green-700">
                      {formatPrice(
                        selectedStoreDetails.summary.allTimePaidRevenue
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Delivery Fees</p>
                    <p className="mt-1 font-bold text-[#28231f]">
                      {formatPrice(
                        selectedStoreDetails.summary.totalDeliveryCharge
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Coupon Discounts</p>
                    <p className="mt-1 font-bold text-amber-700">
                      -{formatPrice(selectedStoreDetails.summary.totalDiscount)}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-bold text-[#28231f]">
                    Recent Store Orders (Last 15)
                  </h4>
                  {selectedStoreDetails.recentOrders.length === 0 ? (
                    <p className="rounded-xl bg-gray-50 p-6 text-center text-xs text-gray-500">
                      No orders found for this store yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                      <table className="w-full min-w-[620px] text-left text-xs">
                        <thead className="bg-gray-50 uppercase text-gray-500">
                          <tr>
                            <th className="px-4 py-2.5">Order</th>
                            <th className="px-4 py-2.5">Customer</th>
                            <th className="px-4 py-2.5">Items</th>
                            <th className="px-4 py-2.5">Payment</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {selectedStoreDetails.recentOrders.map((ord) => (
                            <tr key={ord._id}>
                              <td className="px-4 py-3 font-semibold text-[#28231f]">
                                {ord.order?.orderNumber || ord._id.slice(-8)}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {ord.customer?.name || "Customer"}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {ord.items.reduce(
                                  (sum, i) => sum + i.quantity,
                                  0
                                )}{" "}
                                pcs
                              </td>
                              <td className="px-4 py-3 capitalize">
                                {ord.order?.paymentMethod || "cod"} ·{" "}
                                {ord.order?.paymentStatus || "pending"}
                              </td>
                              <td className="px-4 py-3 capitalize">
                                {ord.status}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-[#28231f]">
                                {formatPrice(ord.totalAmount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminDashboardPage;
