import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface PublicStore {
  _id: string;
  storeName: string;
  slug: string;
  description?: string;
  logo?: string;
  businessAddress?: string;
}

function StoresSection() {
  const [stores, setStores] = useState<PublicStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  const fetchStores = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/stores?page=1&limit=6`, {
        signal,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load stores.");
      }

      const list = Array.isArray(result.data?.stores) ? result.data.stores : [];
      setStores(list);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to load stores.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchStores(controller.signal);
    return () => controller.abort();
  }, [fetchStores]);

  if (!loading && !error && stores.length === 0) {
    return null;
  }

  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c96a2b]">
              Independent Boutiques
            </span>

            <h2 className="mt-3 font-serif text-3xl text-[#24211e] sm:text-4xl lg:text-5xl">
              Explore Our Stores
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
              Shop directly from verified clothing brands and curated local
              designers.
            </p>
          </div>

          <Link
            to="/stores"
            className="inline-flex w-fit items-center gap-3 border-b border-[#24211e] pb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition hover:border-[#c96a2b] hover:text-[#c96a2b]"
          >
            All Stores
            <span>→</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-xl bg-[#faf6f0]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void fetchStores()}
              className="mt-4 rounded-sm bg-[#24211e] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#c96a2b]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => {
              const hasLogo = !failedLogos[store._id] && Boolean(store.logo?.trim());

              return (
                <Link
                  key={store._id}
                  to={`/stores/${store.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#eee5d8] bg-[#faf6f0]/60 p-6 transition hover:border-[#c96a2b]/60 hover:bg-[#faf6f0] hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-4">
                      {hasLogo ? (
                        <img
                          src={store.logo}
                          alt={store.storeName}
                          onError={() =>
                            setFailedLogos((prev) => ({
                              ...prev,
                              [store._id]: true,
                            }))
                          }
                          className="h-12 w-12 shrink-0 rounded-full border border-[#eadcc9] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#24211e] font-serif text-lg font-semibold text-white transition group-hover:bg-[#c96a2b]">
                          {store.storeName.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold text-[#24211e] group-hover:text-[#c96a2b]">
                          {store.storeName}
                        </h3>
                        {store.businessAddress && (
                          <p className="truncate text-xs text-gray-500">
                            {store.businessAddress}
                          </p>
                        )}
                      </div>
                    </div>

                    {store.description && (
                      <p className="mt-4 line-clamp-2 text-sm leading-6 text-gray-600">
                        {store.description}
                      </p>
                    )}
                  </div>

                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9a4d1a] transition group-hover:gap-3">
                    Visit Store
                    <span>→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default StoresSection;
