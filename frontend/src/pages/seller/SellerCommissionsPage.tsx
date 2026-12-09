import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CommissionSummary {
  totalCommission: number;
  totalEarnings: number;
  totalCommissionBase: number;
  totalRecords: number;
  earnedRecords: number;
  adjustedRecords: number;
  reversedRecords: number;
}

interface CommissionRecord {
  _id: string;
  order?: { orderNumber?: string };
  subtotal: number;
  discountAmount: number;
  commissionBase: number;
  commissionRate: number;
  commissionAmount: number;
  sellerEarning: number;
  status: string;
  createdAt: string;
}

const formatPrice = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

function SellerCommissionsPage() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState<CommissionSummary | null>(null);
  const [records, setRecords] = useState<CommissionRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCommissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [summaryRes, listRes] = await Promise.all([
        fetch(`${API_URL}/seller/commissions/summary`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/seller/commissions?page=${page}&limit=10`, {
          credentials: "include",
        }),
      ]);

      if (
        summaryRes.status === 401 ||
        summaryRes.status === 403 ||
        listRes.status === 401 ||
        listRes.status === 403
      ) {
        navigate("/login");
        return;
      }

      const summaryData = await summaryRes.json();
      const listData = await listRes.json();

      if (!summaryRes.ok || !summaryData.success) {
        throw new Error(summaryData.message || "Failed to load commission summary.");
      }
      if (!listRes.ok || !listData.success) {
        throw new Error(listData.message || "Failed to load commission records.");
      }

      setSummary(summaryData.data);
      setRecords(listData.data.commissions || []);
      setTotalPages(Math.max(1, listData.data.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load commissions."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate, page]);

  useEffect(() => {
    void fetchCommissions();
  }, [fetchCommissions]);

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <Link
            to="/seller/dashboard"
            className="text-sm font-semibold text-[#92765f] hover:underline"
          >
            ← Back to Seller Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
            Earnings & Commissions
          </h1>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading commission details...
          </div>
        ) : (
          <>
            {summary && (
              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#28231f] p-6 text-white shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-gray-300">
                    Net Seller Earnings
                  </p>
                  <p className="mt-2 text-3xl font-bold">
                    {formatPrice(summary.totalEarnings)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-6 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-gray-500">
                    Platform Commission
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#28231f]">
                    {formatPrice(summary.totalCommission)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-6 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-gray-500">
                    Commission Base
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#28231f]">
                    {formatPrice(summary.totalCommissionBase)}
                  </p>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {records.length === 0 ? (
                <div className="p-12 text-center text-sm text-gray-500">
                  No commission records yet. Commissions are generated when orders are delivered.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-6 py-4">Order</th>
                        <th className="px-6 py-4">Base</th>
                        <th className="px-6 py-4">Rate</th>
                        <th className="px-6 py-4">Commission</th>
                        <th className="px-6 py-4">Your Earning</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {records.map((rec) => (
                        <tr key={rec._id}>
                          <td className="px-6 py-4 font-semibold text-[#28231f]">
                            {rec.order?.orderNumber || rec._id.slice(-8)}
                          </td>
                          <td className="px-6 py-4">{formatPrice(rec.commissionBase)}</td>
                          <td className="px-6 py-4">{rec.commissionRate}%</td>
                          <td className="px-6 py-4 text-red-600">
                            -{formatPrice(rec.commissionAmount)}
                          </td>
                          <td className="px-6 py-4 font-bold text-green-700">
                            {formatPrice(rec.sellerEarning)}
                          </td>
                          <td className="px-6 py-4 capitalize">{rec.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default SellerCommissionsPage;
