
import { Link } from "react-router-dom";

function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-[#eae6df]">
      <div className="mx-auto grid min-h-[560px] max-w-7xl grid-cols-1 items-center gap-10 px-5 py-14 sm:px-8 md:min-h-[620px] md:grid-cols-2 lg:px-10 lg:py-20">

        {/* Hero Content */}
        <div className="relative z-10 max-w-xl">
          <span className="inline-block border-b border-[#8d8174] pb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#766b60]">
            Discover the new season
          </span>

          <h1 className="mt-7 text-5xl font-light leading-[1.12] tracking-tight text-[#24211e] sm:text-6xl lg:text-7xl">
            Fashion is
            <span className="block font-serif italic">
              your identity.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-[#6c6259] sm:text-base">
            Explore thoughtfully curated styles from independent fashion
            stores. Find pieces that express who you are.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              to="/products"
              className="inline-flex min-h-12 items-center justify-center bg-[#24211e] px-8 text-xs font-semibold uppercase tracking-[0.15em] text-white transition duration-300 hover:bg-[#4a4037]"
            >
              Explore Collection
              <span className="ml-4 text-base">→</span>
            </Link>

            <Link
              to="/products"
              className="inline-flex min-h-12 items-center justify-center border border-[#a69b90] px-7 text-xs font-semibold uppercase tracking-[0.15em] text-[#24211e] transition duration-300 hover:border-[#24211e]"
            >
              Shop Now
            </Link>
          </div>

          <div className="mt-12 flex items-center gap-5 border-t border-[#c9c0b5] pt-6">
            <div>
              <p className="text-xl font-semibold text-[#24211e]">01</p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-[#766b60]">
                Your style
              </p>
            </div>

            <div className="h-9 w-px bg-[#c9c0b5]" />

            <p className="max-w-[190px] text-xs leading-5 text-[#766b60]">
              A marketplace made for discovering your next favourite look.
            </p>
          </div>
        </div>

        {/* Hero Image */}
        <div className="relative mx-auto w-full max-w-[520px]">
          <div className="absolute -right-3 -top-3 h-full w-full border border-[#b8aa9b] sm:-right-5 sm:-top-5" />

          <div className="relative aspect-[4/5] overflow-hidden bg-[#d4c9bd]">
            <img
              src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=85"
              alt="Elegant modern fashion collection"
              className="h-full w-full object-cover object-center transition duration-700 hover:scale-105"
            />

            <div className="absolute bottom-5 left-5 bg-white/90 px-5 py-4 backdrop-blur-sm sm:bottom-7 sm:left-7">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#766b60]">
                The BONGORA Edit
              </p>
              <p className="mt-1 font-serif text-xl italic text-[#24211e]">
                Style without limits.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
