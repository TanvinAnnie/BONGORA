import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentCategory?: { _id: string; name: string } | null;
  isActive: boolean;
}

function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setParentCategory("");
    setImageUrl("");
    setImageFile(null);
  };

  const startEdit = (cat: CategoryItem) => {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || "");
    setParentCategory(cat.parentCategory?._id || "");
    setImageUrl(cat.image || "");
    setImageFile(null);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingId
        ? `${API_URL}/admin/categories/${editingId}`
        : `${API_URL}/admin/categories`;
      const method = editingId ? "PATCH" : "POST";

      let response: Response;

      if (imageFile) {
        const formData = new FormData();
        formData.append("name", name.trim());
        if (description.trim()) {
          formData.append("description", description.trim());
        }
        if (parentCategory) {
          formData.append("parentCategory", parentCategory);
        }
        formData.append("image", imageFile);

        response = await fetch(url, {
          method,
          credentials: "include",
          body: formData,
        });
      } else {
        response = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || undefined,
            parentCategory: parentCategory || (editingId ? null : undefined),
            image: imageUrl.trim() || undefined,
          }),
        });
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            (editingId ? "Failed to update category." : "Failed to create category.")
        );
      }

      setSuccess(
        editingId
          ? "Category updated successfully."
          : "Category created successfully."
      );
      resetForm();
      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingId
          ? "Failed to update category."
          : "Failed to create category."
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
      if (editingId === categoryId) {
        resetForm();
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
        {success && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Create / Edit Form */}
          <form
            onSubmit={handleSubmit}
            className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#28231f]">
                {editingId ? "Edit Category" : "Add Category"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-900"
                >
                  Cancel
                </button>
              )}
            </div>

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
                {categories
                  .filter((c) => c._id !== editingId)
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Upload Picture (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs"
              />
              {imageFile && (
                <p className="mt-1 text-xs text-green-700">
                  Selected: {imageFile.name}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Or Picture URL (Optional)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                disabled={Boolean(imageFile)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm disabled:bg-gray-100"
              />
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
              {saving
                ? "Saving..."
                : editingId
                ? "Update Category"
                : "Create Category"}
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
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-6 py-3">Category</th>
                      <th className="px-6 py-3">Parent</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {categories.map((cat) => (
                      <tr key={cat._id}>
                        <td className="flex items-center gap-3 px-6 py-4">
                          {cat.image ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="h-10 w-10 shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#f4ebe0] text-xs font-bold text-[#9a4d1a]">
                              {cat.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-[#28231f]">
                              {cat.name}
                            </p>
                            <p className="text-xs text-gray-400">/{cat.slug}</p>
                          </div>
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
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold hover:bg-gray-50"
                            >
                              Edit
                            </button>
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
    </main>
  );
}

export default AdminCategoriesPage;
