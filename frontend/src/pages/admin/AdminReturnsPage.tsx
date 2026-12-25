import { useCallback, useEffect, useState } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminReturnItem {
  _id: string;
  returnNumber: string;
  productName: string;
  quantity: number;
  refundAmount: number;
  status: string;
  customer?: { name?: string };
  store?: { storeName?: string };
}

function AdminReturnsPage() {
  const [returns, setReturns] = useState<AdminReturnItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ limit: "20" });
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `${API_URL}/admin/returns?${params.toString()}`,
        { credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load returns.");
      }
      setReturns(
        Array.isArray(result.data?.returns)
          ? result.data.returns
          : Array.isArray(result.data)
          ? result.data
          : []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load returns.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void fetchReturns();
  }, [fetchReturns]);

  const updateStatus = async (
    returnId: string,
    status: "received" | "refunded"
  ) => {
    try {
      setActingId(returnId);
      setError("");
      const response = await fetch(`${API_URL}/admin/returns/${returnId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update return status.");
      }
      await fetchReturns();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[#28231f]">
            Return & Refund Management
          </h1>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="received">Received</option>
            <option value="refunded">Refunded</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading returns...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-6 py-3">Return #</th>
                    <th className="px-6 py-3">Product</th>
                    <th className="px-6 py-3">Store</th>
                    <th className="px-6 py-3">Refund</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {returns.map((r) => (
                    <tr key={r._id}>
                      <td className="px-6 py-4 font-semibold">{r.returnNumber}</td>
                      <td className="px-6 py-4">
                        {r.productName} × {r.quantity}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {r.store?.storeName || "—"}
                      </td>
                      <td className="px-6 py-4 font-semibold">
                        ৳{r.refundAmount.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4 capitalize">{r.status}</td>
                      <td className="px-6 py-4">
                        {r.status === "approved" && (
                          <button
                            type="button"
                            disabled={actingId === r._id}
                            onClick={() => void updateStatus(r._id, "received")}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Mark Received
                          </button>
                        )}
                        {r.status === "received" && (
                          <button
                            type="button"
                            disabled={actingId === r._id}
                            onClick={() => void updateStatus(r._id, "refunded")}
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Mark Refunded
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default AdminReturnsPage;
