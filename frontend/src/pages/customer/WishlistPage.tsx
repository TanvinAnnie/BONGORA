
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface WishlistProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category?: {
    name: string;
    slug: string;
  } | null;
  store?: {
    storeName: string;
    slug: string;
  } | null;
}

interface WishlistResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    customer: string;
    products: WishlistProduct[];
  };
}

function WishlistPage() {
  const [products, setProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/wishlist`, {
        method: "GET",
        credentials: "include",
      });

      const result: WishlistResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load wishlist");
      }

      setProducts(result.data.products || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading wishlist.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  const handleRemove = async (productId: string) => {
    if (removingId) return;

    try {
      setRemovingId(productId);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/wishlist/${productId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to remove product");
      }

      // Update Wishlist UI immediately.
      setProducts((currentProducts) =>
        currentProducts.filter((product) => product._id !== productId),
      );

      // Notify Navbar to refresh customer counts immediately.
      window.dispatchEvent(
        new Event("bongora:customer-data-changed"),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove product from wishlist.",
      );
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <section className="mx-auto min-h-[60vh] max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 h-8 w-56 animate-pulse rounded bg-stone-200" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse overflow-hidden rounded-xl"
            >
              <div className="aspect-[3/4] bg-stone-200" />
              <div className="mt-4 h-4 w-3/4 rounded bg-stone-200" />
              <div className="mt-3 h-4 w-1/3 rounded bg-stone-200" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto min-h-[60vh] max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-stone-500">
            Your personal collection
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
            My Wishlist
          </h1>
        </div>

        <p className="text-sm text-stone-500">
          {products.length} {products.length === 1 ? "item" : "items"} saved
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={() => void fetchWishlist()}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {products.length === 0 ? (
        <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-5 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm">
            ♡
          </div>

          <h2 className="text-xl font-semibold text-stone-900">
            Your wishlist is empty
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
            Save your favorite fashion pieces here and find them whenever
            you need them.
          </p>

          <Link
            to="/products"
            className="mt-6 rounded-full bg-stone-900 px-7 py-3 text-sm font-medium text-white transition hover:bg-stone-700"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <article key={product._id} className="group min-w-0">
              <div className="relative overflow-hidden rounded-xl bg-stone-100">
                <Link
                  to={`/products/${product._id}`}
                  aria-label={`View ${product.name}`}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                    className="aspect-[3/4] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </Link>

                <button
                  type="button"
                  onClick={() => void handleRemove(product._id)}
                  disabled={removingId === product._id}
                  aria-label={`Remove ${product.name} from wishlist`}
                  className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {removingId === product._id ? "…" : "♥"}
                </button>
              </div>

              <div className="pt-4">
                {product.category && (
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    {product.category.name}
                  </p>
                )}

                <Link
                  to={`/products/${product._id}`}
                  className="mt-1 block truncate text-base font-medium text-stone-900 transition hover:text-stone-600"
                >
                  {product.name}
                </Link>

                <p className="mt-2 text-base font-semibold text-stone-900">
                  ৳{product.price.toLocaleString("en-BD")}
                </p>

                {product.store && (
                  <Link
                    to={`/stores/${product.store.slug}`}
                    className="mt-1 inline-block text-xs text-stone-500 hover:text-stone-900"
                  >
                    {product.store.storeName}
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => void handleRemove(product._id)}
                  disabled={removingId === product._id}
                  className="mt-4 w-full rounded-full border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:border-stone-900 hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {removingId === product._id
                    ? "Removing..."
                    : "Remove from Wishlist"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default WishlistPage;
