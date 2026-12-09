import { useCallback, useEffect, useState } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminReviewItem {
  _id: string;
  rating: number;
  comment: string;
  status: "pending" | "approved" | "rejected";
  customer?: { name?: string; email?: string };
  product?: { name?: string };
  createdAt: string;
}

function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ limit: "20" });
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `${API_URL}/admin/reviews?${params.toString()}`,
        { credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load reviews.");
      }
      setReviews(result.data.reviews || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void fetchReviews();
  }, [fetchReviews]);

  const moderate = async (
    reviewId: string,
    status: "approved" | "rejected"
  ) => {
    try {
      setActingId(reviewId);
      setError("");
      const response = await fetch(
        `${API_URL}/admin/reviews/${reviewId}/moderate`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Moderation failed.");
      }
      await fetchReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Moderation failed.");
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
            Review Moderation
          </h1>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
            No reviews found.
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm"
              >
                <div>
                  <p className="text-sm font-bold text-[#28231f]">
                    {r.product?.name || "Product"} — {r.rating}/5 ★
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    By {r.customer?.name || "Customer"} ({r.customer?.email || ""})
                  </p>
                  <p className="mt-2 text-sm text-gray-700">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize">
                    {r.status}
                  </span>
                  {r.status !== "approved" && (
                    <button
                      type="button"
                      disabled={actingId === r._id}
                      onClick={() => void moderate(r._id, "approved")}
                      className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                  )}
                  {r.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={actingId === r._id}
                      onClick={() => void moderate(r._id, "rejected")}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default AdminReviewsPage;
