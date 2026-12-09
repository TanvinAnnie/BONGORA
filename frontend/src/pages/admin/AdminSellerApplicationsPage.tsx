import { useCallback, useEffect, useState } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface ApplicationItem {
  _id: string;
  storeName: string;
  storeDescription: string;
  contactPhone: string;
  businessAddress: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  user?: { name?: string; email?: string; phone?: string };
  createdAt: string;
}

function AdminSellerApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `${API_URL}/admin/seller-applications?${params.toString()}`,
        { credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load applications.");
      }
      setApplications(result.data.applications || []);
      setTotalPages(Math.max(1, result.data.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applications."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  const handleApprove = async (applicationId: string) => {
    try {
      setActingId(applicationId);
      setError("");
      const response = await fetch(
        `${API_URL}/admin/seller-applications/${applicationId}/approve`,
        { method: "PATCH", credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to approve application.");
      }
      await fetchApplications();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (applicationId: string) => {
    const reason = (reasons[applicationId] || "").trim();
    if (reason.length < 5) {
      setError("Please enter a rejection reason (at least 5 characters).");
      return;
    }

    try {
      setActingId(applicationId);
      setError("");
      const response = await fetch(
        `${API_URL}/admin/seller-applications/${applicationId}/reject`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ rejectionReason: reason }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to reject application.");
      }
      await fetchApplications();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-[#28231f]">
            Seller Applications
          </h1>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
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
            Loading seller applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
            No seller applications found.
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div
                key={app._id}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#28231f]">
                      {app.storeName}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Applicant: {app.user?.name || "User"} ({app.user?.email || ""}) ·{" "}
                      {app.contactPhone}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      Address: {app.businessAddress}
                    </p>
                    <p className="mt-2 text-sm text-gray-700">{app.storeDescription}</p>
                    {app.rejectionReason && (
                      <p className="mt-2 text-xs text-red-600">
                        Rejection reason: {app.rejectionReason}
                      </p>
                    )}
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      app.status === "approved"
                        ? "bg-green-100 text-green-700"
                        : app.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                {app.status === "pending" && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={reasons[app._id] || ""}
                      onChange={(e) =>
                        setReasons((prev) => ({
                          ...prev,
                          [app._id]: e.target.value,
                        }))
                      }
                      placeholder="Rejection reason (required if rejecting)..."
                      className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={actingId === app._id}
                        onClick={() => void handleApprove(app._id)}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={actingId === app._id}
                        onClick={() => void handleReject(app._id)}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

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
      </div>
    </main>
  );
}

export default AdminSellerApplicationsPage;
