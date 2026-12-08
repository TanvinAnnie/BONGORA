
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

interface Category {
  _id: string;
  name: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SellerCreateProductPage = () => {
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [image, setImage] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_URL}/categories`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load categories.");
        }

        const data = result.data;
        const categoryList = Array.isArray(data)
          ? data
          : data.categories ?? data.items ?? [];

        setCategories(categoryList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load categories.",
        );
      } finally {
        setCategoriesLoading(false);
      }
    };

    void fetchCategories();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!image) {
      setError("Please select a product image.");
      return;
    }

    if (!category) {
      setError("Please select a product category.");
      return;
    }

    const formData = new FormData();

    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("price", price);
    formData.append("category", category);
    formData.append("status", "draft");
    formData.append("image", image);

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/seller/products`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to create product.");
      }

      setSuccess("Product created successfully!");

      setName("");
      setDescription("");
      setPrice("");
      setCategory("");
      setImage(null);

      const fileInput = document.getElementById(
        "product-image",
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      setTimeout(() => {
        navigate("/seller/products");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Link
            to="/seller/products"
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            ← Back to Products
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Create New Product
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Add a new clothing product to your store.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Product Name *
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={150}
              required
              placeholder="Enter product name"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-gray-700"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Description *
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={1}
              maxLength={3000}
              required
              rows={5}
              placeholder="Describe your product..."
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-gray-700"
            />

            <p className="mt-1 text-right text-xs text-gray-400">
              {description.length}/3000 characters
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Product Price (BDT) *
            </label>

            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min="0"
              step="0.01"
              required
              placeholder="Enter product price"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-gray-700"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Category *
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              disabled={categoriesLoading || categories.length === 0}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-gray-700 disabled:bg-gray-100"
            >
              <option value="">
                {categoriesLoading
                  ? "Loading categories..."
                  : categories.length === 0
                    ? "No categories available"
                    : "Select a category"}
              </option>

              {categories.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>

            {!categoriesLoading && categories.length === 0 && (
              <p className="mt-2 text-xs text-red-600">
                Categories could not be loaded. Please check category availability.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Product Image *
            </label>

            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) =>
                setImage(e.target.files?.[0] ?? null)
              }
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
            />

            <p className="mt-2 text-xs text-gray-500">
              Select one product image (JPG, PNG or WebP).
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-sm font-semibold text-gray-800">
              Initial Product Status
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Draft — You can manage publishing in the next product management steps.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
            <Link
              to="/seller/products"
              className="rounded-lg border border-gray-300 px-5 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading || categoriesLoading || categories.length === 0}
              className="rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white hover:bg-[#44382f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating Product..." : "Create Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SellerCreateProductPage;
