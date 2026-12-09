import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface SellerReturnItem {
  _id: string;
  returnNumber: string;
  productName: string;
  size: string;
  color: string;
  quantity: number;
  refundAmount: number;
  reason: string;
  description?: string;
  status: string;
  sellerNote?: string;
  customer?: { name?: string; email?: string };
  createdAt: string;
}

function SellerReturnsPage() {
  const navigate = useNavigate();

  const [returns, setReturns] = useState<SellerReturnItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (statusFilter) {
        params.set("status", statusFilter);
      }

      const response = await fetch(
        `${API_URL}/seller/returns?${params.toString()}`,
        { credentials: "include" }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load return requests.");
      }

      setReturns(result.data.returns || []);
      setTotalPages(Math.max(1, result.data.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load return requests."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate, page, statusFilter]);

  useEffect(() => {
    void fetchReturns();
  }, [fetchReturns]);

  const reviewReturn = async (
    returnId: string,
    status: "approved" | "rejected"
  ) => {
    try {
      setActingId(returnId);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/returns/${returnId}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            status,
            sellerNote: notes[returnId]?.trim() || undefined,
          }),
        }
      );

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to review return request.");
      }

      await fetchReturns();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to review return request."
      );
    } finally {
      setActingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              to="/seller/dashboard"
              className="text-sm font-semibold text-[#92765f] hover:underline"
            >
              ← Back to Seller Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
              Return Requests
            </h1>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#28231f]"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="received">Received</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading return requests...
          </div>
        ) : returns.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="font-semibold text-gray-700">No return requests found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {returns.map((item) => (
              <div
                key={item._id}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#92765f]">
                      {item.returnNumber}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#28231f]">
                      {item.productName} ({item.size} / {item.color}) × {item.quantity}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Customer: {item.customer?.name || "Customer"} ({item.customer?.email || ""})
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      Reason: <span className="capitalize">{item.reason.replace(/_/g, " ")}</span>
                      {item.description ? ` — ${item.description}` : ""}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#28231f]">
                      Refund Amount: ৳{item.refundAmount.toLocaleString("en-BD")}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      item.status === "approved" || item.status === "refunded"
                        ? "bg-green-100 text-green-700"
                        : item.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {item.status === "pending" && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={notes[item._id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      placeholder="Optional note for customer..."
                      className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-[#28231f]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={actingId === item._id}
                        onClick={() => void reviewReturn(item._id, "approved")}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={actingId === item._id}
                        onClick={() => void reviewReturn(item._id, "rejected")}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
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
          </div>
        )}
      </div>
    </main>
  );
}

export default SellerReturnsPage;
