
import { Link } from "react-router-dom";

const categories = [
  {
    name: "Men's Fashion",
    subtitle: "Modern essentials for him",
    image:
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85",
    search: "men",
  },
  {
    name: "Women's Fashion",
    subtitle: "Discover your elegance",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
    search: "women",
  },
  {
    name: "Streetwear",
    subtitle: "Express your individuality",
    image:
      "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85",
    search: "streetwear",
  },
  {
    name: "Accessories",
    subtitle: "Complete your look",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85",
    search: "accessories",
  },
];

function CategorySection() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Section Heading */}
        <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#968477]">
              Explore our world
            </span>

            <h2 className="mt-3 font-serif text-3xl text-[#24211e] sm:text-4xl lg:text-5xl">
              Shop by Category
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
              Discover collections that match your personality and
              express your unique style.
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

        {/* Category Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {categories.map((category) => (
            <Link
              key={category.name}
              to={`/products?category=${encodeURIComponent(category.search)}`}
              className="group block"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-[#eeeae5]">
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <h3 className="font-serif text-2xl text-white sm:text-3xl">
                    {category.name}
                  </h3>

                  <p className="mt-2 text-xs text-white/80">
                    {category.subtitle}
                  </p>

                  <span className="mt-5 inline-flex items-center gap-3 border-b border-white/70 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white transition group-hover:gap-5">
                    Explore Collection
                    <span>→</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}

export default CategorySection;
