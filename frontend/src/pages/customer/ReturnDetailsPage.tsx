
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type ReturnStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "received"
  | "refunded"
  | "cancelled";

interface ReturnProduct {
  _id?: string;
  name?: string;
  productName?: string;
  image?: string;
  images?: string[];
  price?: number;
}

interface ReturnStore {
  _id?: string;
  storeName?: string;
  name?: string;
}

interface ReturnSellerOrder {
  _id?: string;
  orderNumber?: string;
  status?: string;
}

interface ReturnReviewer {
  _id?: string;
  name?: string;
  fullName?: string;
}

interface ReturnRequest {
  _id: string;
  returnNumber: string;
  productName: string;
  productImage?: string;
  sku?: string;
  size?: string;
  color?: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  refundAmount: number;
  reason: string;
  description?: string;
  evidenceImages?: string[];
  status: ReturnStatus;
  sellerNote?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
  product?: ReturnProduct;
  store?: ReturnStore;
  sellerOrder?: ReturnSellerOrder;
  reviewedBy?: ReturnReviewer;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  data?: ReturnRequest;
}

const statusStyles: Record<ReturnStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  received: "bg-blue-100 text-blue-800",
  refunded: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-gray-100 text-gray-700",
};

const statusDescriptions: Record<ReturnStatus, string> = {
  pending: "Your return request is waiting for seller review.",
  approved: "Your return request has been approved.",
  rejected: "Your return request has been rejected.",
  received: "The returned product has been received.",
  refunded: "Your refund has been processed.",
  cancelled: "This return request has been cancelled.",
};

const formatCurrency = (amount: number) =>
  `৳${Number(amount || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatLabel = (value?: string) => {
  if (!value) return "N/A";

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

export default function ReturnDetailsPage() {
  const { returnId } = useParams<{ returnId: string }>();
  const navigate = useNavigate();

  const [returnRequest, setReturnRequest] =
    useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReturnDetails = useCallback(async () => {
    if (!returnId) {
      setError("Invalid return request ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/returns/${returnId}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Failed to load return request details.",
        );
      }

      setReturnRequest(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading return details.",
      );
    } finally {
      setLoading(false);
    }
  }, [returnId]);

  useEffect(() => {
    fetchReturnDetails();
  }, [fetchReturnDetails]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-black" />
          <p className="mt-4 text-sm text-gray-500">
            Loading return details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !returnRequest) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">!</div>
          <h2 className="text-xl font-semibold text-gray-900">
            Return Request Not Found
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            {error || "We could not find this return request."}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => navigate(-1)}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Go Back
            </button>

            <Link
              to="/returns"
              className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
            >
              My Returns
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const productName =
    returnRequest.productName ||
    returnRequest.product?.productName ||
    returnRequest.product?.name ||
    "Product";

  const productImage =
    returnRequest.productImage ||
    returnRequest.product?.image ||
    returnRequest.product?.images?.[0];

  const status = returnRequest.status;
  const statusClass = statusStyles[status] || statusStyles.pending;

  const subtotal =
    returnRequest.unitPrice * returnRequest.quantity;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-500">
          <Link to="/" className="hover:text-black">
            Home
          </Link>
          <span>/</span>
          <Link to="/returns" className="hover:text-black">
            My Returns
          </Link>
          <span>/</span>
          <span className="font-medium text-gray-900">
            Return Details
          </span>
        </div>

        {/* Page Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Return Details
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Return Number:{" "}
              <span className="font-semibold text-gray-800">
                {returnRequest.returnNumber}
              </span>
            </p>
          </div>

          <Link
            to="/returns"
            className="inline-flex w-fit items-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
          >
            ← Back to My Returns
          </Link>
        </div>

        {/* Status */}
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Current Status
              </p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${statusClass}`}
              >
                {formatLabel(status)}
              </span>
            </div>

            <p className="max-w-lg text-sm leading-6 text-gray-600">
              {statusDescriptions[status] ||
                "Your return request is being processed."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Product Information */}
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-lg font-semibold text-gray-900">
                Product Information
              </h2>

              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {productImage ? (
                    <img
                      src={productImage}
                      alt={productName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-400">
                      No Image
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="text-base font-semibold text-gray-900">
                    {productName}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    Store:{" "}
                    <span className="font-medium text-gray-800">
                      {returnRequest.store?.storeName ||
                        returnRequest.store?.name ||
                        "N/A"}
                    </span>
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <p className="text-gray-500">
                      SKU:{" "}
                      <span className="font-medium text-gray-800">
                        {returnRequest.sku || "N/A"}
                      </span>
                    </p>

                    <p className="text-gray-500">
                      Size:{" "}
                      <span className="font-medium text-gray-800">
                        {returnRequest.size || "N/A"}
                      </span>
                    </p>

                    <p className="text-gray-500">
                      Color:{" "}
                      <span className="font-medium text-gray-800">
                        {returnRequest.color || "N/A"}
                      </span>
                    </p>

                    <p className="text-gray-500">
                      Quantity:{" "}
                      <span className="font-medium text-gray-800">
                        {returnRequest.quantity}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Return Information */}
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-lg font-semibold text-gray-900">
                Return Information
              </h2>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-gray-500">Return Reason</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatLabel(returnRequest.reason)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Request Submitted
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatDate(returnRequest.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Last Updated
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatDate(
                      returnRequest.updatedAt ||
                        returnRequest.createdAt,
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Seller Order
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {returnRequest.sellerOrder?.orderNumber ||
                      returnRequest.sellerOrder?._id ||
                      "N/A"}
                  </p>
                </div>
              </div>

              {returnRequest.description && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                  <p className="text-sm text-gray-500">
                    Additional Description
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-800">
                    {returnRequest.description}
                  </p>
                </div>
              )}
            </section>

            {/* Evidence Images */}
            {returnRequest.evidenceImages &&
              returnRequest.evidenceImages.length > 0 && (
                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    Evidence Images
                  </h2>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {returnRequest.evidenceImages.map(
                      (image, index) => (
                        <a
                          key={`${image}-${index}`}
                          href={image}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-lg border border-gray-200"
                        >
                          <img
                            src={image}
                            alt={`Return evidence ${index + 1}`}
                            className="h-36 w-full object-cover transition hover:scale-105"
                          />
                        </a>
                      ),
                    )}
                  </div>
                </section>
              )}

            {/* Review Notes */}
            {(returnRequest.sellerNote ||
              returnRequest.adminNote) && (
              <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-900">
                  Review Notes
                </h2>

                {returnRequest.sellerNote && (
                  <div className="mb-4 rounded-lg bg-gray-50 p-4">
                    <p className="text-sm font-semibold text-gray-800">
                      Seller Note
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                      {returnRequest.sellerNote}
                    </p>
                  </div>
                )}

                {returnRequest.adminNote && (
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="text-sm font-semibold text-gray-800">
                      Admin Note
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                      {returnRequest.adminNote}
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Refund Summary */}
          <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              Refund Summary
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Unit Price</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(returnRequest.unitPrice)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Quantity</span>
                <span className="font-medium text-gray-900">
                  {returnRequest.quantity}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">
                  Discount Deduction
                </span>
                <span className="font-medium text-red-600">
                  -{formatCurrency(returnRequest.discountAmount)}
                </span>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-gray-900">
                    Estimated Refund
                  </span>
                  <span className="text-xl font-bold text-green-700">
                    {formatCurrency(returnRequest.refundAmount)}
                  </span>
                </div>
              </div>

              <p className="rounded-lg bg-gray-50 p-3 text-xs leading-5 text-gray-500">
                Delivery charges are not included in the refund amount.
                The refund amount is calculated based on the returned
                product quantity and applicable discount.
              </p>
            </div>

            <div className="mt-6 border-t border-gray-100 pt-5">
              <p className="text-xs leading-5 text-gray-500">
                Return request created on:
              </p>
              <p className="mt-1 text-sm font-medium text-gray-800">
                {formatDate(returnRequest.createdAt)}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
