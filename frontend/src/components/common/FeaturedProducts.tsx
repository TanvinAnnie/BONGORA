import { Link } from "react-router-dom";
import ProductCard, { type ProductCardData } from "./ProductCard";

interface FeaturedProductsProps {
  title?: string;
  eyebrow?: string;
  description?: string;
  products: ProductCardData[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  bgClassName?: string;
  showBottomCta?: boolean;
  hideWhenEmpty?: boolean;
}

function FeaturedProducts({
  title = "Featured Products",
  eyebrow = "Curated for you",
  description = "Discover standout pieces selected from our active fashion stores.",
  products,
  loading,
  error,
  onRetry,
  bgClassName = "bg-[#faf6f0]",
  showBottomCta = true,
  hideWhenEmpty = false,
}: FeaturedProductsProps) {
  if (!loading && !error && products.length === 0 && hideWhenEmpty) {
    return null;
  }

  return (
    <section className={`${bgClassName} py-16 sm:py-20 lg:py-24`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c96a2b]">
              {eyebrow}
            </span>

            <h2 className="mt-3 font-serif text-3xl text-[#24211e] sm:text-4xl lg:text-5xl">
              {title}
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
              {description}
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
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse bg-[#eadcc9]" />
                <div className="h-3 w-1/3 animate-pulse bg-[#eadcc9]" />
                <div className="h-4 w-3/4 animate-pulse bg-[#eadcc9]" />
                <div className="h-4 w-1/4 animate-pulse bg-[#eadcc9]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 rounded-sm bg-[#24211e] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#c96a2b]"
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-[#eadcc9] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold text-[#24211e]">
              No published products available yet
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Check back soon as sellers add new fashion collections.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 lg:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {showBottomCta && products.length > 0 && (
          <div className="mt-12 text-center sm:mt-16">
            <Link
              to="/products"
              className="inline-flex min-h-12 items-center justify-center rounded-sm border border-[#24211e] px-9 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition hover:border-[#c96a2b] hover:bg-[#c96a2b] hover:text-white"
            >
              Explore All Products
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
