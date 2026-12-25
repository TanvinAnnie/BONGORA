import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const CATEGORY_IMAGE_FALLBACK =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="500">
      <rect width="100%" height="100%" fill="#f4ebe0"/>
      <text x="50%" y="50%" text-anchor="middle"
        dominant-baseline="middle" fill="#9a4d1a"
        font-family="Georgia, serif" font-size="22">
        BONGORA
      </text>
    </svg>
  `);

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
}

function CategorySection() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const fetchCategories = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/categories`, { signal });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load categories.");
      }

      const list = Array.isArray(result.data) ? result.data : [];
      setCategories(list);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error ? err.message : "Unable to load categories."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchCategories(controller.signal);
    return () => controller.abort();
  }, [fetchCategories]);

  if (!loading && !error && categories.length === 0) {
    return null;
  }

  return (
    <section id="collections" className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c96a2b]">
              Explore our world
            </span>

            <h2 className="mt-3 font-serif text-3xl text-[#24211e] sm:text-4xl lg:text-5xl">
              Shop by Category
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
              Discover collections that match your personality and express your
              unique style.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex w-fit items-center gap-3 border-b border-[#24211e] pb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition hover:border-[#c96a2b] hover:text-[#c96a2b]"
          >
            View All Products
            <span>→</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/5] animate-pulse bg-[#f4ebe0]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void fetchCategories()}
              className="mt-4 rounded-sm bg-[#24211e] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#c96a2b]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {categories.slice(0, 8).map((category) => {
              const imgSrc =
                !failedImages[category._id] && category.image?.trim()
                  ? category.image.trim()
                  : CATEGORY_IMAGE_FALLBACK;

              return (
                <Link
                  key={category._id}
                  to={`/products?category=${encodeURIComponent(category.slug)}`}
                  className="group block"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#f4ebe0]">
                    <img
                      src={imgSrc}
                      alt={category.name}
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [category._id]: true,
                        }))
                      }
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <h3 className="font-serif text-2xl text-white sm:text-3xl">
                        {category.name}
                      </h3>

                      {category.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-white/85">
                          {category.description}
                        </p>
                      )}

                      <span className="mt-4 inline-flex items-center gap-3 border-b border-white/70 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white transition group-hover:gap-5">
                        Explore Collection
                        <span>→</span>
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default CategorySection;
