
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

interface Category {
  _id: string;
  name: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: Category | string;
  image: string;
  status: "draft" | "published";
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SellerEditProductPage = () => {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [image, setImage] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const [productResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/seller/products/${productId}`, {
            credentials: "include",
          }),
          fetch(`${API_URL}/categories`, {
            credentials: "include",
          }),
        ]);

        const productResult = await productResponse.json();
        const categoryResult = await categoryResponse.json();

        if (!productResponse.ok || !productResult.success) {
          throw new Error(
            productResult.message || "Failed to load product.",
          );
        }

        if (!categoryResponse.ok || !categoryResult.success) {
          throw new Error(
            categoryResult.message || "Failed to load categories.",
          );
        }

        const currentProduct: Product = productResult.data;
        const categoryData = categoryResult.data;

        const categoryList: Category[] = Array.isArray(categoryData)
          ? categoryData
          : categoryData.categories ?? categoryData.items ?? [];

        setProduct(currentProduct);
        setCategories(categoryList);

        setName(currentProduct.name);
        setDescription(currentProduct.description);
        setPrice(String(currentProduct.price));
        setCategory(
          typeof currentProduct.category === "string"
            ? currentProduct.category
            : currentProduct.category._id,
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load data.",
        );
      } finally {
        setLoading(false);
      }
    };

    if (productId) void loadData();
  }, [productId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!productId) return;

    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("description", description.trim());
      formData.append("price", price);
      formData.append("category", category);

      if (image) {
        formData.append("image", image);
      }

      const response = await fetch(
        `${API_URL}/seller/products/${productId}`,
        {
          method: "PATCH",
          credentials: "include",
          body: formData,
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update product.");
      }

      navigate("/seller/products");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-600">
          {error || "Product not found."}
        </p>
        <Link to="/seller/products" className="mt-4 inline-block underline">
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/seller/products"
          className="text-sm font-medium text-gray-600 hover:text-black"
        >
          ← Back to Products
        </Link>

        <h1 className="mb-2 mt-5 text-2xl font-bold text-gray-900">
          Edit Product
        </h1>
        <p className="mb-6 text-sm text-gray-500">
          Update your product information.
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border bg-white p-5 shadow-sm sm:p-7"
        >
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Product Name *
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={150}
              required
              className="w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Description *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={1}
              maxLength={3000}
              required
              rows={5}
              className="w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Price (BDT) *
            </label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min="0"
              step="0.01"
              required
              className="w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full rounded-lg border bg-white px-4 py-3"
            >
              <option value="">Select Category</option>
              {categories.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Current Product Image
            </label>
            <img
              src={product.image}
              alt={product.name}
              className="mb-3 h-36 w-36 rounded-lg border object-cover"
            />
            <label className="mb-2 block text-sm font-semibold">
              Replace Image (Optional)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) =>
                setImage(e.target.files?.[0] ?? null)
              }
              className="w-full rounded-lg border p-3 text-sm"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Link
              to="/seller/products"
              className="rounded-lg border px-5 py-3 text-center text-sm font-semibold"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white hover:bg-[#44382f] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SellerEditProductPage;
