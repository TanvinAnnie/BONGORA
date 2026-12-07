
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface ReturnProduct {
  _id: string;
  name: string;
  image: string;
  price: number;
}

interface ReturnStore {
  _id: string;
  storeName: string;
}

interface ReturnSellerOrder {
  _id: string;
  status: string;
}

interface ReturnRequest {
  _id: string;
  returnNumber: string;
  product: ReturnProduct | string;
  productName: string;
  productImage: string;
  sku: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  refundAmount: number;
  reason: string;
  description?: string;
  evidenceImages: string[];
  status: string;
  sellerNote?: string;
  adminNote?: string;
  sellerOrder: ReturnSellerOrder | string;
  store: ReturnStore | string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  totalReturns: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface ReturnsApiResponse {
  success: boolean;
  message: string;
  data: {
    returns: ReturnRequest[];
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

const formatStatus = (status: string) =>
  status.replace(/_/g, " ");

const statusClass = (status: string) => {
  switch (status) {
    case "approved":
    case "received":
    case "refunded":
      return "bg-green-100 text-green-700";

    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-700";

    case "pending":
      return "bg-yellow-100 text-yellow-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const reasonLabel = (reason: string) => {
  const labels: Record<string, string> = {
    defective: "Defective Product",
    wrong_item: "Wrong Item Received",
    wrong_size: "Wrong Size",
    not_as_described: "Not As Described",
    quality_issue: "Quality Issue",
    other: "Other",
  };

  return labels[reason] || reason;
};

function MyReturnsPage() {
  const navigate = useNavigate();

  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/returns?page=${page}&limit=10`,
        {
          credentials: "include",
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ReturnsApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load return requests.",
        );
      }

      setReturns(result.data.returns || []);
      setPagination(result.data.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load return requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, navigate]);

  useEffect(() => {
    void fetchReturns();
  }, [fetchReturns]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm text-gray-500">
          Loading your return requests...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
        <h2 className="text-xl font-bold text-red-600">
          Unable to Load Returns
        </h2>

        <p className="mt-2 text-sm text-gray-500">{error}</p>

        <button
          type="button"
          onClick={() => void fetchReturns()}
          className="mt-5 rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Customer Account
            </p>

            <h1 className="mt-2 text-2xl font-bold text-[#24211e] sm:text-3xl">
              My Return Requests
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Track and manage your product return requests.
            </p>
          </div>

          <Link
            to="/orders"
            className="rounded-lg border border-[#725b49] px-4 py-2.5 text-sm font-semibold text-[#725b49] transition hover:bg-[#725b49] hover:text-white"
          >
            My Orders
          </Link>
        </div>

        <div className="mb-6 rounded-xl border border-[#eee9e3] bg-white p-5">
          <p className="text-sm text-gray-500">Total Return Requests</p>

          <p className="mt-2 text-3xl font-bold text-[#725b49]">
            {pagination?.totalReturns ?? 0}
          </p>
        </div>

        {returns.length === 0 ? (
          <div className="rounded-xl border border-[#eee9e3] bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f1eee9] text-3xl">
              ↩
            </div>

            <h2 className="mt-5 text-xl font-bold text-[#24211e]">
              No Return Requests Yet
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              You have not submitted any product return requests.
            </p>

            <Link
              to="/orders"
              className="mt-6 inline-block rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#725b49]"
            >
              View My Orders
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-5">
              {returns.map((returnRequest) => {
                const storeName =
                  typeof returnRequest.store === "object"
                    ? returnRequest.store.storeName
                    : "BONGORA Store";

                return (
                  <article
                    key={returnRequest._id}
                    className="overflow-hidden rounded-xl border border-[#eee9e3] bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e3] px-5 py-4">
                      <div>
                        <p className="text-xs text-gray-500">
                          Return Number
                        </p>

                        <p className="mt-1 break-all font-semibold text-[#725b49]">
                          {returnRequest.returnNumber}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusClass(returnRequest.status)}`}
                      >
                        {formatStatus(returnRequest.status)}
                      </span>
                    </div>

                    <div className="flex flex-col gap-5 p-5 sm:flex-row">
                      <img
                        src={returnRequest.productImage}
                        alt={returnRequest.productName}
                        className="h-32 w-28 shrink-0 rounded-lg bg-[#f1eee9] object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />

                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-bold text-[#24211e]">
                          {returnRequest.productName}
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                          {storeName}
                        </p>

                        <p className="mt-2 text-sm text-gray-500">
                          Size: {returnRequest.size} · Color:{" "}
                          {returnRequest.color}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          SKU: {returnRequest.sku}
                        </p>

                        <p className="mt-2 text-sm text-gray-600">
                          Quantity: {returnRequest.quantity}
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                          Reason: {reasonLabel(returnRequest.reason)}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Requested on {formatDate(returnRequest.createdAt)}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col justify-between gap-4 border-t border-[#eee9e3] pt-4 sm:min-w-40 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                        <div>
                          <p className="text-xs text-gray-500">
                            Estimated Refund
                          </p>

                          <p className="mt-1 text-xl font-bold text-[#725b49]">
                            {formatPrice(returnRequest.refundAmount)}
                          </p>
                        </div>

                        <Link
                          to={`/returns/${returnRequest._id}`}
                          className="inline-block rounded-lg bg-[#28231f] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#725b49]"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>

                    {(returnRequest.sellerNote ||
                      returnRequest.adminNote) && (
                      <div className="space-y-2 border-t border-[#eee9e3] bg-[#faf9f7] px-5 py-4">
                        {returnRequest.sellerNote && (
                          <p className="text-sm text-gray-600">
                            <span className="font-semibold">
                              Seller Note:
                            </span>{" "}
                            {returnRequest.sellerNote}
                          </p>
                        )}

                        {returnRequest.adminNote && (
                          <p className="text-sm text-gray-600">
                            <span className="font-semibold">
                              Admin Note:
                            </span>{" "}
                            {returnRequest.adminNote}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#eee9e3] bg-white p-4">
                <p className="text-sm text-gray-500">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPreviousPage}
                    onClick={() => setPage((previous) => previous - 1)}
                    className="rounded-lg border border-[#eee9e3] px-4 py-2 text-sm font-semibold text-[#725b49] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((previous) => previous + 1)}
                    className="rounded-lg border border-[#eee9e3] px-4 py-2 text-sm font-semibold text-[#725b49] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default MyReturnsPage;
