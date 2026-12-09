
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface WishlistResponse {
  data?: {
    products?: unknown[];
  };
  products?: unknown[];
}

interface CartItem {
  quantity?: number;
}

interface CartResponse {
  data?: {
    items?: CartItem[];
  };
  items?: CartItem[];
}

function Navbar() {
  const { user, logout } = useAuth();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const navigate = useNavigate();

  const dashboardPath =
    user?.role === "admin"
      ? "/admin/dashboard"
      : user?.role === "seller"
      ? "/seller/dashboard"
      : "/dashboard";

  const fetchCustomerCounts = useCallback(async () => {
    if (!user) {
      setWishlistCount(0);
      setCartCount(0);
      setUnreadNotifications(0);
      return;
    }

    try {
      const notifResponse = await fetch(
        `${API_URL}/notifications/unread-count`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (notifResponse.ok) {
        const notifData = await notifResponse.json();
        setUnreadNotifications(notifData.data?.unreadCount ?? 0);
      } else {
        setUnreadNotifications(0);
      }

      if (user.role !== "customer") {
        setWishlistCount(0);
        setCartCount(0);
        return;
      }

      const [wishlistResponse, cartResponse] = await Promise.all([
        fetch(`${API_URL}/customer/wishlist`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${API_URL}/customer/cart`, {
          method: "GET",
          credentials: "include",
        }),
      ]);

      if (wishlistResponse.ok) {
        const wishlistData: WishlistResponse =
          await wishlistResponse.json();

        const products =
          wishlistData.data?.products ??
          wishlistData.products ??
          [];

        setWishlistCount(products.length);
      } else if (
        wishlistResponse.status === 401 ||
        wishlistResponse.status === 403
      ) {
        setWishlistCount(0);
      }

      if (cartResponse.ok) {
        const cartData: CartResponse = await cartResponse.json();

        const items =
          cartData.data?.items ??
          cartData.items ??
          [];

        const totalQuantity = items.reduce(
          (total, item) => total + (item.quantity ?? 0),
          0,
        );

        setCartCount(totalQuantity);
      } else if (
        cartResponse.status === 401 ||
        cartResponse.status === 403
      ) {
        setCartCount(0);
      }
    } catch (error) {
      console.error("Failed to fetch customer counts:", error);
    }
  }, [user]);

  useEffect(() => {
    fetchCustomerCounts();

    const handleFocus = () => {
      fetchCustomerCounts();
    };

    const handleCustomerDataChange = () => {
      fetchCustomerCounts();
    };

    window.addEventListener("focus", handleFocus);

    window.addEventListener(
      "bongora:customer-data-changed",
      handleCustomerDataChange,
    );

    return () => {
      window.removeEventListener("focus", handleFocus);

      window.removeEventListener(
        "bongora:customer-data-changed",
        handleCustomerDataChange,
      );
    };
  }, [fetchCustomerCounts]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const keyword = search.trim();

    if (!keyword) return;

    navigate(`/products?search=${encodeURIComponent(keyword)}`);
    setSearch("");
    setMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="shrink-0">
          <span className="text-2xl font-black tracking-[0.18em] text-[#171717]">
            BONGORA
          </span>
          <span className="mt-0.5 block text-[9px] font-medium tracking-[0.35em] text-gray-500">
            FASHION MARKETPLACE
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 lg:flex">
          <Link
            to="/"
            className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
          >
            Home
          </Link>

          <Link
            to="/products"
            className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
          >
            Shop
          </Link>

          <a
            href="/#collections"
            className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
          >
            Collections
          </a>

          <Link
            to="/stores"
            className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
          >
            Stores
          </Link>

          {user && (
            <Link
              to={dashboardPath}
              className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
            >
              Dashboard
            </Link>
          )}
        </div>

        {/* Search Bar */}
        <form
          onSubmit={handleSearch}
          className="hidden max-w-xs flex-1 items-center rounded-full border border-gray-200 bg-gray-50 px-4 py-2.5 transition focus-within:border-gray-500 md:flex"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 shrink-0 text-gray-500"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search fashion..."
            className="ml-2 w-full bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
          />
        </form>

        {/* Action Icons */}
        <div className="flex shrink-0 items-center gap-4 sm:gap-5">
          {/* Notifications */}
          {user && (
            <Link
              to="/notifications"
              aria-label={`Notifications, ${unreadNotifications} unread`}
              className="relative text-gray-800 transition hover:text-gray-500"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>

              {unreadNotifications > 0 && (
                <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold text-white">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
          )}

          {/* Wishlist */}
          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${wishlistCount} items`}
            className="relative text-gray-800 transition hover:text-gray-500"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
            </svg>

            {wishlistCount > 0 && (
              <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold text-white">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          {/* Shopping Cart */}
          <Link
            to="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative text-gray-800 transition hover:text-gray-500"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>

            {cartCount > 0 && (
              <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {/* Auth Actions (Desktop) */}
          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  className="rounded-full border border-gray-200 px-3.5 py-1.5 text-xs font-semibold text-gray-800 transition hover:border-gray-400"
                >
                  {user.name.split(" ")[0]}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="rounded-full bg-[#171717] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-gray-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-semibold text-gray-800 transition hover:text-gray-500"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#171717] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-gray-700"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((previous) => !previous)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="text-gray-800 lg:hidden"
          >
            {menuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="border-t border-gray-100 bg-white px-5 py-5 lg:hidden">
          <form
            onSubmit={handleSearch}
            className="mb-5 flex items-center rounded-full border border-gray-200 bg-gray-50 px-4 py-3"
          >
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search fashion..."
              className="w-full bg-transparent text-sm outline-none"
            />

            <button type="submit" aria-label="Search">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-gray-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </button>
          </form>

          <div className="flex flex-col gap-4">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800"
            >
              Home
            </Link>

            <Link
              to="/products"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800"
            >
              Shop
            </Link>

            <a
              href="/#collections"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800"
            >
              Collections
            </a>

            <Link
              to="/orders"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
            >
              My Orders
            </Link>

            <Link
              to="/returns"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800 transition hover:text-gray-500"
            >
              My Returns
            </Link>

            <Link
              to="/wishlist"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between text-sm font-medium text-gray-800"
            >
              My Wishlist
              <span>{wishlistCount}</span>
            </Link>

            <Link
              to="/cart"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between text-sm font-medium text-gray-800"
            >
              Shopping Cart
              <span>{cartCount}</span>
            </Link>

            <Link
              to="/stores"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-800"
            >
              Discover Stores
            </Link>

            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMenuOpen(false)}
                  className="text-sm font-semibold text-[#92765f]"
                >
                  Dashboard ({user.role})
                </Link>
                <Link
                  to="/notifications"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between text-sm font-medium text-gray-800"
                >
                  Notifications
                  <span>{unreadNotifications}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="mt-2 rounded-lg bg-[#171717] px-4 py-2.5 text-left text-sm font-semibold text-white"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-3">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-center text-sm font-semibold text-gray-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg bg-[#171717] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
