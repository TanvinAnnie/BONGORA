
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface SellerProduct {
  _id: string;
  name?: string;
  title?: string;
  description?: string;
  price?: number;
  image?: string;
  imageUrl?: string;
  status?: string;
  isPublished?: boolean;
  category?: {
    name?: string;
  } | string;
  createdAt?: string;
}

interface ProductResponse {
  success: boolean;
  message: string;
  data:
    | SellerProduct[]
    | {
        products?: SellerProduct[];
        items?: SellerProduct[];
        total?: number;
        totalPages?: number;
        page?: number;
      };
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SellerProductsPage = () => {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/products?page=${page}&limit=10`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result: ProductResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load products.",
        );
      }

      const data = result.data;

      if (Array.isArray(data)) {
        setProducts(data);
        setTotalProducts(data.length);
        setTotalPages(1);
      } else {
        setProducts(data.products ?? data.items ?? []);
        setTotalProducts(
          data.total ?? data.products?.length ?? data.items?.length ?? 0,
        );
        setTotalPages(data.totalPages ?? 1);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const getProductName = (product: SellerProduct) =>
    product.name || product.title || "Unnamed Product";

  const getProductImage = (product: SellerProduct) =>
    product.imageUrl || product.image || "";

  const getCategoryName = (product: SellerProduct) => {
    if (typeof product.category === "string") {
      return product.category;
    }

    return product.category?.name || "Uncategorized";
  };

  const getProductStatus = (product: SellerProduct) => {
    if (product.status) {
      return product.status;
    }

    return product.isPublished ? "published" : "draft";
  };

  // Delete Product
  const handleDelete = async (product: SellerProduct) => {
    const productName = getProductName(product);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName}"?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(product._id);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/products/${product._id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to delete product.",
        );
      }

      if (products.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchProducts();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete product.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Publish / Unpublish Product
  const handlePublishToggle = async (product: SellerProduct) => {
    const isPublished = getProductStatus(product) === "published";

    try {
      setUpdatingStatusId(product._id);
      setError("");

      const response = await fetch(
        `${API_URL}/seller/products/${product._id}/${
          isPublished ? "unpublish" : "publish"
        }`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update product status.",
        );
      }

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update product status.",
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              My Products
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage and monitor your store products.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void fetchProducts()}
              disabled={loading}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              Refresh
            </button>

            <Link
              to="/seller/products/create"
              className="rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#44382f]"
            >
              + Add New Product
            </Link>
          </div>
        </div>

        {/* Summary */}
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Products</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {totalProducts}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void fetchProducts()}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Product List */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">
              Product List
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-lg bg-gray-100"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mb-3 text-4xl">📦</div>
              <h3 className="font-semibold text-gray-900">
                No products found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Your products will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Price</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {products.map((product) => {
                      const status = getProductStatus(product);

                      return (
                        <tr key={product._id} className="hover:bg-gray-50">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {getProductImage(product) ? (
                                <img
                                  src={getProductImage(product)}
                                  alt={getProductName(product)}
                                  className="h-12 w-12 rounded-lg border object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xl">
                                  📦
                                </div>
                              )}

                              <div className="min-w-0">
                                <p className="font-medium text-gray-900">
                                  {getProductName(product)}
                                </p>
                                <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                                  {product.description || "No description"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {getCategoryName(product)}
                          </td>

                          <td className="px-5 py-4 font-medium text-gray-900">
                            ৳{Number(product.price ?? 0).toLocaleString("en-BD")}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                status === "published"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {status}
                            </span>
                          </td>

                          {/* Desktop Actions */}
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-3">
                              <Link
                                to={`/seller/products/${product._id}/edit`}
                                className="font-medium text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </Link>

                              <Link
                                to={`/seller/products/${product._id}/variants`}
                                className="font-medium text-purple-600 hover:text-purple-800"
                              >
                                Variants
                              </Link>

                              <button
                                type="button"
                                onClick={() => void handlePublishToggle(product)}
                                disabled={updatingStatusId === product._id}
                                className={`font-medium disabled:opacity-50 ${
                                  status === "published"
                                    ? "text-orange-600 hover:text-orange-800"
                                    : "text-green-600 hover:text-green-800"
                                }`}
                              >
                                {updatingStatusId === product._id
                                  ? "Updating..."
                                  : status === "published"
                                    ? "Unpublish"
                                    : "Publish"}
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDelete(product)}
                                disabled={deletingId === product._id}
                                className="font-medium text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {deletingId === product._id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-gray-100 md:hidden">
                {products.map((product) => {
                  const status = getProductStatus(product);

                  return (
                    <div key={product._id} className="flex gap-3 p-4">
                      {getProductImage(product) ? (
                        <img
                          src={getProductImage(product)}
                          alt={getProductName(product)}
                          className="h-20 w-20 rounded-lg border object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                          📦
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-gray-900">
                          {getProductName(product)}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {getCategoryName(product)}
                        </p>

                        <p className="mt-1 font-semibold text-gray-900">
                          ৳{Number(product.price ?? 0).toLocaleString("en-BD")}
                        </p>

                        <span className="mt-2 inline-block rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">
                          {status}
                        </span>

                        {/* Mobile Actions */}
                        <div className="mt-3 flex flex-wrap items-center gap-4">
                          <Link
                            to={`/seller/products/${product._id}/edit`}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </Link>

                          <Link
                            to={`/seller/products/${product._id}/variants`}
                            className="text-sm font-medium text-purple-600 hover:text-purple-800"
                          >
                            Variants
                          </Link>

                          <button
                            type="button"
                            onClick={() => void handlePublishToggle(product)}
                            disabled={updatingStatusId === product._id}
                            className={`text-sm font-medium disabled:opacity-50 ${
                              status === "published"
                                ? "text-orange-600 hover:text-orange-800"
                                : "text-green-600 hover:text-green-800"
                            }`}
                          >
                            {updatingStatusId === product._id
                              ? "Updating..."
                              : status === "published"
                                ? "Unpublish"
                                : "Publish"}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDelete(product)}
                            disabled={deletingId === product._id}
                            className="text-sm font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            {deletingId === product._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Pagination */}
          {!loading && products.length > 0 && (
            <div className="flex flex-col justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerProductsPage;
