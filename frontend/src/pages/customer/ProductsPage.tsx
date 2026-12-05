
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
}

interface ProductStore {
  _id: string;
  storeName: string;
  slug: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  status: "draft" | "published";
  category: ProductCategory;
  store: ProductStore;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ProductApiResponse {
  success: boolean;
  message: string;
  data: {
    products: Product[];
    pagination: Pagination;
  };
}

interface WishlistApiResponse {
  success: boolean;
  message: string;
  data?: {
    products: Array<string | { _id: string }>;
  };
}

interface Filters {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  size: string;
  color: string;
  availability: string;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const initialFilters: Filters = {
  search: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  size: "",
  color: "",
  availability: "",
};

function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Product states
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter states
  const [filters, setFilters] = useState<Filters>({
    ...initialFilters,
    search: searchParams.get("search") || "",
  });

  const [appliedFilters, setAppliedFilters] = useState<Filters>({
    ...initialFilters,
    search: searchParams.get("search") || "",
  });

  // Pagination states
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0,
  });

  const [currentPage, setCurrentPage] = useState(1);

  // Wishlist states
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistLoadingId, setWishlistLoadingId] = useState<string | null>(
    null,
  );
  const [wishlistError, setWishlistError] = useState("");

  // Fetch customer wishlist
  const fetchWishlist = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/customer/wishlist`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        setWishlistIds([]);
        return;
      }

      const result: WishlistApiResponse = await response.json();

      if (result.success && Array.isArray(result.data?.products)) {
        const ids = result.data.products
          .map((product) =>
            typeof product === "string" ? product : product._id,
          )
          .filter((id): id is string => Boolean(id));

        setWishlistIds(ids);
      }
    } catch {
      // Wishlist loading must not block public product browsing.
    }
  }, []);

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  // Add product to wishlist
  const handleWishlist = async (productId: string) => {
    if (wishlistLoadingId || wishlistIds.includes(productId)) {
      return;
    }

    try {
      setWishlistLoadingId(productId);
      setWishlistError("");

      const response = await fetch(`${API_URL}/customer/wishlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ productId }),
      });

      const result: WishlistApiResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to add product to wishlist.",
        );
      }

      setWishlistIds((previous) =>
        previous.includes(productId)
          ? previous
          : [...previous, productId],
      );

      // Immediately refresh Navbar wishlist and cart counts.
      window.dispatchEvent(
        new Event("bongora:customer-data-changed"),
      );
    } catch (err) {
      setWishlistError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating wishlist.",
      );
    } finally {
      setWishlistLoadingId(null);
    }
  };

  // Fetch products
  const fetchProducts = useCallback(
    async (
      page: number,
      activeFilters: Filters,
      signal: AbortSignal,
    ) => {
      try {
        setLoading(true);
        setError("");

        const query = new URLSearchParams();

        query.set("page", String(page));
        query.set("limit", "12");

        if (activeFilters.search.trim()) {
          query.set("search", activeFilters.search.trim());
        }

        if (activeFilters.category) {
          query.set("category", activeFilters.category);
        }

        if (activeFilters.minPrice) {
          query.set("minPrice", activeFilters.minPrice);
        }

        if (activeFilters.maxPrice) {
          query.set("maxPrice", activeFilters.maxPrice);
        }

        if (activeFilters.size) {
          query.set("size", activeFilters.size);
        }

        if (activeFilters.color.trim()) {
          query.set("color", activeFilters.color.trim());
        }

        if (activeFilters.availability) {
          query.set("availability", activeFilters.availability);
        }

        const response = await fetch(
          `${API_URL}/products?${query.toString()}`,
          { signal },
        );

        const result: ProductApiResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to fetch products.",
          );
        }

        setProducts(result.data.products);
        setPagination(result.data.pagination);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setProducts([]);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading products.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchProducts(
      currentPage,
      appliedFilters,
      controller.signal,
    );

    return () => controller.abort();
  }, [currentPage, appliedFilters, fetchProducts]);

  // Sync search query with URL
  useEffect(() => {
    const search = searchParams.get("search") || "";

    setFilters((previous) => ({
      ...previous,
      search,
    }));

    setAppliedFilters((previous) => ({
      ...previous,
      search,
    }));

    setCurrentPage(1);
  }, [searchParams]);

  // Filter handlers
  const handleFilterChange = (
    field: keyof Filters,
    value: string,
  ) => {
    setFilters((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleApplyFilters = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setCurrentPage(1);
    setAppliedFilters({ ...filters });

    if (filters.search.trim()) {
      setSearchParams({ search: filters.search.trim() });
    } else {
      setSearchParams({});
    }
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setCurrentPage(1);
    setSearchParams({});
  };

  // Pagination handler
  const handlePageChange = (page: number) => {
    if (page < 1 || page > pagination.totalPages) {
      return;
    }

    setCurrentPage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <div className="min-h-screen bg-[#faf9f7]">
      {/* Page Header */}
      <section className="border-b border-[#eee9e3] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
            Discover Your Style
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#24211e] sm:text-4xl">
            Explore All Products
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500 sm:text-base">
            Discover clothing collections from different sellers and
            find something that matches your style.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[260px_1fr] lg:px-8">
        {/* Filters */}
        <aside className="h-fit rounded-xl border border-[#eee9e3] bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#24211e]">
              Filters
            </h2>

            <button
              type="button"
              onClick={handleResetFilters}
              className="text-sm font-medium text-[#9b806b] hover:text-[#725b49]"
            >
              Reset
            </button>
          </div>

          <form
            onSubmit={handleApplyFilters}
            className="space-y-6"
          >
            {/* Search */}
            <div>
              <label
                htmlFor="product-search"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Search Products
              </label>

              <input
                id="product-search"
                type="search"
                value={filters.search}
                onChange={(event) =>
                  handleFilterChange("search", event.target.value)
                }
                placeholder="Search clothing..."
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-[#9b806b] focus:ring-2 focus:ring-[#9b806b]/10"
              />
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="category"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Category
              </label>

              <select
                id="category"
                value={filters.category}
                onChange={(event) =>
                  handleFilterChange("category", event.target.value)
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
              >
                <option value="">All Categories</option>
                <option value="men-s-fashion">
                  Men&apos;s Fashion
                </option>
                <option value="women-s-fashion">
                  Women&apos;s Fashion
                </option>
              </select>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                Price Range (৳)
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(event) =>
                    handleFilterChange("minPrice", event.target.value)
                  }
                  placeholder="Min"
                  className="min-w-0 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
                />

                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(event) =>
                    handleFilterChange("maxPrice", event.target.value)
                  }
                  placeholder="Max"
                  className="min-w-0 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
                />
              </div>
            </div>

            {/* Size */}
            <div>
              <label
                htmlFor="size"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Size
              </label>

              <select
                id="size"
                value={filters.size}
                onChange={(event) =>
                  handleFilterChange("size", event.target.value)
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
              >
                <option value="">All Sizes</option>
                <option value="S">Small (S)</option>
                <option value="M">Medium (M)</option>
                <option value="L">Large (L)</option>
                <option value="XL">Extra Large (XL)</option>
                <option value="XXL">XXL</option>
              </select>
            </div>

            {/* Color */}
            <div>
              <label
                htmlFor="color"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Color
              </label>

              <input
                id="color"
                type="text"
                value={filters.color}
                onChange={(event) =>
                  handleFilterChange("color", event.target.value)
                }
                placeholder="e.g. Black"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
              />
            </div>

            {/* Availability */}
            <div>
              <label
                htmlFor="availability"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Availability
              </label>

              <select
                id="availability"
                value={filters.availability}
                onChange={(event) =>
                  handleFilterChange("availability", event.target.value)
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b806b]"
              >
                <option value="">All Products</option>
                <option value="in-stock">In Stock</option>
                <option value="out-of-stock">Out of Stock</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#28231f] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#51463d]"
            >
              Apply Filters
            </button>
          </form>
        </aside>

        {/* Product Listing */}
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#24211e]">
                All Products
              </h2>

              {!loading && !error && (
                <p className="mt-1 text-sm text-gray-500">
                  Showing {products.length} of {pagination.total} products
                </p>
              )}
            </div>

            <span className="rounded-full bg-[#eee9e3] px-4 py-2 text-xs font-medium text-[#725b49]">
              BONGORA Collection
            </span>
          </div>

          {/* Wishlist Error */}
          {wishlistError && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {wishlistError}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-gray-100 bg-white"
                >
                  <div className="aspect-[4/5] animate-pulse bg-gray-200" />

                  <div className="space-y-3 p-4">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Product Fetch Error */}
          {!loading && error && (
            <div className="rounded-xl border border-red-100 bg-white px-6 py-12 text-center">
              <p className="font-semibold text-red-600">
                Unable to load products
              </p>

              <p className="mt-2 text-sm text-gray-500">
                {error}
              </p>

              <button
                type="button"
                onClick={() => {
                  setAppliedFilters({ ...appliedFilters });
                }}
                className="mt-5 rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#51463d]"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && products.length === 0 && (
            <div className="rounded-xl border border-[#eee9e3] bg-white px-6 py-16 text-center">
              <div className="mb-4 text-5xl">🛍️</div>

              <h3 className="text-lg font-bold text-[#24211e]">
                No Products Found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Try changing your search or filter options.
              </p>

              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#51463d]"
              >
                Clear Filters
              </button>
            </div>
          )}

          {/* Products Grid */}
          {!loading && !error && products.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => {
                const isWishlisted = wishlistIds.includes(product._id);
                const isAdding = wishlistLoadingId === product._id;

                return (
                  <article
                    key={product._id}
                    className="group overflow-hidden rounded-xl border border-[#eee9e3] bg-white transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* Product Image and Wishlist Button */}
                    <div className="relative">
                      <Link
                        to={`/products/${product._id}`}
                        className="block"
                      >
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#f1eee9]">
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />

                          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#725b49]">
                            {product.category?.name || "Clothing"}
                          </span>
                        </div>
                      </Link>

                      {/* Wishlist Heart Button */}
                      <button
                        type="button"
                        onClick={() => void handleWishlist(product._id)}
                        disabled={isAdding || isWishlisted}
                        aria-label={
                          isWishlisted
                            ? "Product already in wishlist"
                            : "Add product to wishlist"
                        }
                        aria-pressed={isWishlisted}
                        className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-2xl shadow-md transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-70 ${
                          isWishlisted
                            ? "text-red-600"
                            : "text-[#24211e] hover:text-red-600"
                        }`}
                      >
                        {isAdding ? "…" : isWishlisted ? "♥" : "♡"}
                      </button>
                    </div>

                    {/* Product Information */}
                    <Link
                      to={`/products/${product._id}`}
                      className="block"
                    >
                      <div className="p-4">
                        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                          {product.store?.storeName || "BONGORA Store"}
                        </p>

                        <h3 className="line-clamp-1 text-base font-semibold text-[#24211e]">
                          {product.name}
                        </h3>

                        <p className="mt-3 text-lg font-bold text-[#725b49]">
                          ৳{product.price.toLocaleString("en-BD")}
                        </p>
                      </div>
                    </Link>

                    {isWishlisted && (
                      <p className="px-4 pb-3 text-xs font-medium text-green-700">
                        Added to Wishlist
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!loading &&
            !error &&
            pagination.totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                {Array.from(
                  { length: pagination.totalPages },
                  (_, index) => index + 1,
                ).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => handlePageChange(page)}
                    className={`h-10 w-10 rounded-lg text-sm font-semibold transition ${
                      currentPage === page
                        ? "bg-[#28231f] text-white"
                        : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={currentPage === pagination.totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
        </section>
      </div>
    </div>
  );
}

export default ProductsPage;
