
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

interface ProductVariant {
  _id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SellerProductVariantsPage = () => {
  const { productId } = useParams<{ productId: string }>();

  const [productName, setProductName] = useState("Product");
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    size: "",
    color: "",
    sku: "",
    stock: "0",
  });

  const fetchData = useCallback(async () => {
    if (!productId) return;

    try {
      setLoading(true);
      setError("");

      const [productResponse, variantResponse] = await Promise.all([
        fetch(`${API_URL}/seller/products/${productId}`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/seller/products/${productId}/variants`, {
          credentials: "include",
        }),
      ]);

      const productResult = await productResponse.json();
      const variantResult = await variantResponse.json();

      if (!productResponse.ok || !productResult.success) {
        throw new Error(
          productResult.message || "Failed to load product.",
        );
      }

      if (!variantResponse.ok || !variantResult.success) {
        throw new Error(
          variantResult.message || "Failed to load variants.",
        );
      }

      const product = productResult.data?.product ?? productResult.data;
      setProductName(product?.name || "Product");

      const data = variantResult.data;
      const variantList = Array.isArray(data)
        ? data
        : data?.variants ?? data?.items ?? [];

      setVariants(variantList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const resetForm = () => {
    setForm({
      size: "",
      color: "",
      sku: "",
      stock: "0",
    });
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!productId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        size: form.size.trim().toUpperCase(),
        color: form.color.trim(),
        sku: form.sku.trim().toUpperCase(),
        stock: Number(form.stock),
      };

      const isEditing = Boolean(editingId);

      const response = await fetch(
        isEditing
          ? `${API_URL}/seller/product-variants/${editingId}`
          : `${API_URL}/seller/products/${productId}/variants`,
        {
          method: isEditing ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to save product variant.",
        );
      }

      setSuccess(
        isEditing
          ? "Variant updated successfully."
          : "Variant created successfully.",
      );

      resetForm();
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save variant.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (variant: ProductVariant) => {
    setEditingId(variant._id);
    setForm({
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      stock: String(variant.stock),
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (variant: ProductVariant) => {
    const confirmed = window.confirm(
      `Delete variant ${variant.size} / ${variant.color}?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(variant._id);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/seller/product-variants/${variant._id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to delete variant.",
        );
      }

      setSuccess("Variant deleted successfully.");
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete variant.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const totalStock = variants.reduce(
    (total, variant) => total + Number(variant.stock || 0),
    0,
  );

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <Link
            to="/seller/products"
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            ← Back to Products
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Variant & Inventory Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage sizes, colors, SKU and stock for {productName}.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Inventory Summary */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Variants</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {variants.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Available Stock</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalStock}
            </p>
          </div>
        </div>

        {/* Add / Edit Variant Form */}
        <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId ? "Edit Product Variant" : "Add New Variant"}
            </h2>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-sm font-medium text-gray-600 hover:text-gray-900"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Size
                </label>
                <input
                  required
                  value={form.size}
                  onChange={(event) =>
                    setForm({ ...form, size: event.target.value })
                  }
                  placeholder="e.g. M, L, XL"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Color
                </label>
                <input
                  required
                  value={form.color}
                  onChange={(event) =>
                    setForm({ ...form, color: event.target.value })
                  }
                  placeholder="e.g. Black"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  SKU
                </label>
                <input
                  required
                  value={form.sku}
                  onChange={(event) =>
                    setForm({ ...form, sku: event.target.value })
                  }
                  placeholder="e.g. BNG-TS-M-BLK"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Stock Quantity
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) =>
                    setForm({ ...form, stock: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-gray-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-5 rounded-lg bg-[#28231f] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#44382f] disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Variant"
                  : "Add Variant"}
            </button>
          </form>
        </div>

        {/* Variant List */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">
              Product Variants & Stock
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-lg bg-gray-100"
                />
              ))}
            </div>
          ) : variants.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mb-3 text-4xl">📦</div>
              <h3 className="font-semibold text-gray-900">
                No variants added yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Add a size and color combination using the form above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Size</th>
                    <th className="px-5 py-4">Color</th>
                    <th className="px-5 py-4">SKU</th>
                    <th className="px-5 py-4">Stock</th>
                    <th className="px-5 py-4">Stock Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {variants.map((variant) => (
                    <tr key={variant._id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-medium text-gray-900">
                        {variant.size}
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {variant.color}
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {variant.sku}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {variant.stock}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            variant.stock === 0
                              ? "bg-red-100 text-red-700"
                              : variant.stock <= 5
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-green-100 text-green-700"
                          }`}
                        >
                          {variant.stock === 0
                            ? "Out of Stock"
                            : variant.stock <= 5
                              ? "Low Stock"
                              : "In Stock"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleEdit(variant)}
                            className="font-medium text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDelete(variant)}
                            disabled={deletingId === variant._id}
                            className="font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            {deletingId === variant._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerProductVariantsPage;
