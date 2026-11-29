
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="bg-[#171717] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div>
            <Link to="/" className="inline-block">
              <h2 className="text-2xl font-black tracking-[0.18em]">
                BONGORA
              </h2>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-gray-400">
              Discover your style with BONGORA. Explore fashion from
              different sellers and find the perfect look for every moment.
            </p>

            <div className="mt-6 flex gap-4">
              <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" className="text-sm text-gray-400 transition hover:text-white">
                Facebook
              </a>

              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram" className="text-sm text-gray-400 transition hover:text-white">
                Instagram
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-semibold tracking-wider">
              EXPLORE
            </h3>

            <ul className="mt-6 space-y-4 text-sm text-gray-400">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Home
                </Link>
              </li>

              <li>
                <Link to="/products" className="transition hover:text-white">
                  Shop All
                </Link>
              </li>

              <li>
                <a href="/#collections" className="transition hover:text-white">
                  Collections
                </a>
              </li>

              <li>
                <Link to="/stores" className="transition hover:text-white">
                  Discover Stores
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Services */}
          <div>
            <h3 className="text-sm font-semibold tracking-wider">
              CUSTOMER SERVICE
            </h3>

            <ul className="mt-6 space-y-4 text-sm text-gray-400">
              <li>
                <Link to="/wishlist" className="transition hover:text-white">
                  My Wishlist
                </Link>
              </li>

              <li>
                <Link to="/cart" className="transition hover:text-white">
                  Shopping Cart
                </Link>
              </li>

              <li>
                <a href="mailto:support@bongora.com" className="transition hover:text-white">
                  Contact Support
                </a>
              </li>

              <li>
                <a href="mailto:support@bongora.com" className="transition hover:text-white">
                  Help & Support
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="text-sm font-semibold tracking-wider">
              STAY CONNECTED
            </h3>

            <p className="mt-6 text-sm leading-7 text-gray-400">
              Stay inspired. Discover new styles and explore the latest
              fashion collections.
            </p>

            <a
              href="mailto:support@bongora.com"
              className="mt-5 inline-flex items-center border-b border-gray-500 pb-2 text-sm text-white transition hover:border-white"
            >
              Get in touch
              <span className="ml-3">→</span>
            </a>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-7 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">

          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} BONGORA. All rights reserved.
          </p>

          <p className="text-xs tracking-wider text-gray-500">
            DISCOVER YOUR STYLE.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
