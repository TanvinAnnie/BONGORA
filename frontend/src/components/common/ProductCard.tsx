
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const IMAGE_FALLBACK =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="500">
      <rect width="100%" height="100%" fill="#eeeae5"/>
      <text x="50%" y="50%" text-anchor="middle"
        dominant-baseline="middle" fill="#9b806b"
        font-family="Arial" font-size="22">
        Image Unavailable
      </text>
    </svg>
  `);

export interface ProductCardData {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  badge?: string;
}

interface ProductCardProps {
  product: ProductCardData;
}

interface WishlistApiResponse {
  success: boolean;
  message: string;
}

function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  const imageUrl = product.image?.trim();

  const handleWishlist = async () => {
    if (loading || isWishlisted) return;

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/wishlist`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            productId: product.id,
          }),
        },
      );

      const result: WishlistApiResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update wishlist.",
        );
      }

      setIsWishlisted(true);

      window.dispatchEvent(
        new Event("bongora:customer-data-changed"),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="group min-w-0">
      {/* Product Image */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[#eeeae5]">
        <Link
          to={`/products/${product.id}`}
          className="block h-full w-full"
        >
          <img
            src={!imageError && imageUrl ? imageUrl : IMAGE_FALLBACK}
            alt={product.name}
            loading="lazy"
            onError={() => {
              console.error("Product image failed to load:", imageUrl);
              setImageError(true);
            }}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />

          {product.badge && (
            <span className="absolute left-2 top-2 bg-white px-2 py-1 text-[8px] font-semibold tracking-wider text-[#24211e] sm:left-3 sm:top-3 sm:px-3 sm:text-[10px]">
              {product.badge}
            </span>
          )}

          <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg text-[#24211e] opacity-100 transition sm:bottom-3 sm:right-3 sm:opacity-0 sm:group-hover:opacity-100">
            →
          </span>
        </Link>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => void handleWishlist()}
          disabled={loading || isWishlisted}
          aria-label={
            isWishlisted
              ? "Product added to wishlist"
              : "Add product to wishlist"
          }
          aria-pressed={isWishlisted}
          className={`absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-110 sm:right-3 sm:top-3 ${
            isWishlisted
              ? "text-red-600"
              : "text-[#24211e] hover:text-red-600"
          } disabled:cursor-not-allowed disabled:opacity-70`}
        >
          {loading ? "…" : isWishlisted ? "♥" : "♡"}
        </button>
      </div>

      {/* Product Information */}
      <div className="pt-4">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 sm:text-xs">
          {product.category}
        </p>

        <Link to={`/products/${product.id}`}>
          <h3 className="mt-2 line-clamp-2 text-xs font-medium text-[#24211e] transition hover:text-[#968477] sm:text-sm">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 text-sm font-semibold text-[#24211e] sm:text-base">
          ৳{product.price.toLocaleString("en-BD")}
        </p>

        {isWishlisted && (
          <p className="mt-2 text-xs font-medium text-green-700">
            Added to Wishlist
          </p>
        )}

        {error && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
