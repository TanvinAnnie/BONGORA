import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminProductItem {
  _id: string;
  name: string;
  price: number;
  image: string;
  status: "draft" | "published";
  category?: { name?: string };
  store?: { storeName?: string };
}

function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `${API_URL}/admin/products?${params.toString()}`,
        { credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load products.");
      }
      setProducts(result.data.products || []);
      setTotalPages(Math.max(1, result.data.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page, statusFilter]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search);
  };

  const toggleStatus = async (product: AdminProductItem) => {
    const nextStatus = product.status === "published" ? "draft" : "published";
    try {
      setActingId(product._id);
      setError("");
      const response = await fetch(
        `${API_URL}/admin/products/${product._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update status.");
      }
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async (productId: string) => {
    try {
      setActingId(productId);
      setError("");
      const response = await fetch(`${API_URL}/admin/products/${productId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete product.");
      }
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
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
            Product Moderation
          </h1>
          <div className="flex flex-wrap gap-2">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#28231f] px-4 py-2 text-sm font-semibold text-white"
              >
                Search
              </button>
            </form>
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading products...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-6 py-3">Product</th>
                    <th className="px-6 py-3">Store</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Price</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td className="flex items-center gap-3 px-6 py-4">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-10 w-10 rounded-md object-cover"
                        />
                        <span className="font-semibold text-[#28231f]">
                          {p.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {p.store?.storeName || "—"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {p.category?.name || "—"}
                      </td>
                      <td className="px-6 py-4 font-semibold">
                        ৳{p.price.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            p.status === "published"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="flex gap-2 px-6 py-4">
                        <button
                          type="button"
                          disabled={actingId === p._id}
                          onClick={() => void toggleStatus(p)}
                          className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold hover:bg-gray-50"
                        >
                          {p.status === "published" ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          disabled={actingId === p._id}
                          onClick={() => void handleDelete(p._id)}
                          className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </td>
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
      </div>
    </main>
  );
}

export default AdminProductsPage;
