
import { Link } from "react-router-dom";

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

function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="group min-w-0">
      {/* Product Image */}
      <Link
        to={`/products/${product.id}`}
        className="relative block aspect-[3/4] overflow-hidden bg-[#eeeae5]"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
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
      </div>
    </article>
  );
}

export default ProductCard;
