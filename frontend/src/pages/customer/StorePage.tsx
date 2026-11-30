
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

interface Store {
  _id: string;
  storeName: string;
  slug: string;
  description: string;
  logo?: string;
  banner?: string;
  businessAddress: string;
  createdAt: string;
}

interface Category {
  _id: string;
  name: string;
  slug: string;
}

interface StoreProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: Category;
  createdAt: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface StoreApiResponse {
  success: boolean;
  message: string;
  data: {
    store: Store;
    products: StoreProduct[];
    pagination: Pagination;
  };
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function StorePage() {
  const { storeSlug } = useParams<{ storeSlug: string }>();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bannerError, setBannerError] = useState(false);

  const fetchStore = useCallback(
    async (page: number, signal: AbortSignal) => {
      if (!storeSlug) {
        setError("Store not found.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const query = new URLSearchParams({
          page: String(page),
          limit: "12",
        });

        const response = await fetch(
          `${API_URL}/stores/${encodeURIComponent(storeSlug)}?${query}`,
          { signal }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Store not found."
              : "Unable to load store information."
          );
        }

        const result: StoreApiResponse = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Something went wrong.");
        }

        setStore(result.data.store);
        setProducts(result.data.products);
        setPagination(result.data.pagination);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the store."
        );

        setStore(null);
        setProducts([]);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [storeSlug]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchStore(currentPage, controller.signal);

    return () => controller.abort();
  }, [currentPage, fetchStore]);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > pagination.totalPages) {
      return;
    }

    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading && !store) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 rounded-2xl bg-gray-200" />
        <div className="mt-8 h-8 w-1/3 rounded bg-gray-200" />
        <div className="mt-4 h-4 w-2/3 rounded bg-gray-200" />
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="aspect-[4/5] rounded-xl bg-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#24211e]">
            Store Not Found
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            {error || "This store is unavailable."}
          </p>

          <Link
            to="/products"
            className="mt-6 inline-block rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white hover:bg-[#51463d]"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7]">
      {/* Breadcrumb */}
      <div className="border-b border-[#eee9e3] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 text-sm text-gray-500 sm:px-6 lg:px-8">
          <Link to="/" className="hover:text-[#9b806b]">
            Home
          </Link>

          <span className="mx-2">/</span>

          <Link to="/products" className="hover:text-[#9b806b]">
            Products
          </Link>

          <span className="mx-2">/</span>

          <span className="text-[#24211e]">{store.storeName}</span>
        </div>
      </div>

      {/* Store Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="relative flex min-h-[260px] items-center overflow-hidden rounded-2xl bg-[#39312b] px-6 py-12 sm:px-12">
          {store.banner && !bannerError && (
            <img
              src={store.banner}
              alt={`${store.storeName} banner`}
              onError={() => setBannerError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          <div className="absolute inset-0 bg-black/45" />

          <div className="relative z-10 max-w-2xl text-white">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
              BONGORA Marketplace Store
            </p>

            <h1 className="text-3xl font-bold sm:text-5xl">
              {store.storeName}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
              {store.description}
            </p>
          </div>
        </div>
      </section>

      {/* Store Information */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 rounded-xl border border-[#eee9e3] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#24211e]">
              About This Store
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {store.description}
            </p>

            <p className="mt-3 text-sm text-gray-500">
              <span className="font-semibold text-[#24211e]">
                Business Address:
              </span>{" "}
              {store.businessAddress}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {store.logo ? (
              <img
                src={store.logo}
                alt={`${store.storeName} logo`}
                className="h-16 w-16 rounded-full border border-gray-100 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eee9e3] text-2xl font-bold text-[#725b49]">
                {store.storeName.charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <p className="text-sm font-semibold text-[#24211e]">
                {store.storeName}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                BONGORA Seller Store
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Store Products */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Store Collection
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#24211e]">
              Products from {store.storeName}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {pagination.total} published products available
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-xl bg-white"
              >
                <div className="aspect-[4/5] bg-gray-200" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 rounded bg-gray-200" />
                  <div className="h-4 w-3/4 rounded bg-gray-200" />
                  <div className="h-4 w-1/4 rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-[#eee9e3] bg-white px-6 py-16 text-center">
            <div className="mb-4 text-5xl">🛍️</div>

            <h3 className="text-lg font-bold text-[#24211e]">
              No Products Available
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              This store has no published products at the moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <article
                key={product._id}
                className="group overflow-hidden rounded-xl border border-[#eee9e3] bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                <Link to={`/products/${product._id}`}>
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

                  <div className="p-4">
                    <h3 className="line-clamp-1 text-base font-semibold text-[#24211e]">
                      {product.name}
                    </h3>

                    <p className="mt-3 text-lg font-bold text-[#725b49]">
                      ৳{product.price.toLocaleString("en-BD")}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from(
              { length: pagination.totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => handlePageChange(page)}
                className={`h-10 w-10 rounded-lg text-sm font-semibold ${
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
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default StorePage;
