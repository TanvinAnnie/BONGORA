
import { Link } from "react-router-dom";
import ProductCard, { type ProductCardData } from "./ProductCard";

const featuredProducts: ProductCardData[] = [
  {
    id: "demo-1",
    name: "Classic Oversized Shirt",
    category: "Men's Collection",
    price: 1890,
    image:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=85",
    badge: "BEST SELLER",
  },
  {
    id: "demo-2",
    name: "Elegant Summer Dress",
    category: "Women's Collection",
    price: 2490,
    image:
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=85",
    badge: "NEW ARRIVAL",
  },
  {
    id: "demo-3",
    name: "Minimal Casual Jacket",
    category: "Men's Collection",
    price: 3290,
    image:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=85",
  },
  {
    id: "demo-4",
    name: "Modern Everyday Outfit",
    category: "Women's Collection",
    price: 2190,
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85",
  },
];

function FeaturedProducts() {
  return (
    <section className="bg-[#faf9f7] py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#968477]">
              Curated for you
            </span>

            <h2 className="mt-3 font-serif text-3xl text-[#24211e] sm:text-4xl lg:text-5xl">
              Featured Products
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
              Discover standout pieces selected from our fashion collections.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex w-fit items-center gap-3 border-b border-[#24211e] pb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition hover:text-[#968477]"
          >
            View All Products
            <span>→</span>
          </Link>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 lg:gap-6">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center sm:mt-16">
          <Link
            to="/products"
            className="inline-flex min-h-12 items-center justify-center border border-[#24211e] px-9 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition hover:bg-[#24211e] hover:text-white"
          >
            Explore All Products
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FeaturedProducts;
