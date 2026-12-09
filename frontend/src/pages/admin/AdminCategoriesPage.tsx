import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentCategory?: { _id: string; name: string } | null;
  isActive: boolean;
}

function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`${API_URL}/admin/categories?limit=100`, {
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load categories.");
      }
      setCategories(result.data.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      const response = await fetch(`${API_URL}/admin/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          parentCategory: parentCategory || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to create category.");
      }
      setName("");
      setDescription("");
      setParentCategory("");
      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create category."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: CategoryItem) => {
    try {
      setError("");
      const response = await fetch(`${API_URL}/admin/categories/${cat._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update category.");
      }
      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update category."
      );
    }
  };

  const handleDelete = async (categoryId: string) => {
    try {
      setError("");
      const response = await fetch(`${API_URL}/admin/categories/${categoryId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete category.");
      }
      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete category."
      );
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold text-[#28231f]">
          Category Management
        </h1>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Create Form */}
          <form
            onSubmit={handleCreate}
            className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#28231f]">Add Category</h2>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                placeholder="e.g. Men, Women, Kurtis"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Parent Category (Optional)
              </label>
              <select
                value={parentCategory}
                onChange={(e) => setParentCategory(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              >
                <option value="">None (Top-level)</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#28231f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#44382f] disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Category"}
            </button>
          </form>

          {/* List */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm lg:col-span-2">
            {loading ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Loading categories...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-6 py-3">Name</th>
                      <th className="px-6 py-3">Parent</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {categories.map((cat) => (
                      <tr key={cat._id}>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#28231f]">{cat.name}</p>
                          <p className="text-xs text-gray-400">/{cat.slug}</p>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {cat.parentCategory?.name || "—"}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              cat.isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {cat.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="flex gap-2 px-6 py-4">
                          <button
                            type="button"
                            onClick={() => void toggleActive(cat)}
                            className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold hover:bg-gray-50"
                          >
                            {cat.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(cat._id)}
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
        </div>
      </div>
    </main>
  );
}

export default AdminCategoriesPage;
