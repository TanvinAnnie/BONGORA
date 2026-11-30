
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
}

interface ProductStore {
  _id: string;
  storeName: string;
  slug: string;
  description?: string;
}

interface ProductVariant {
  _id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  status: "draft" | "published";
  category: ProductCategory;
  store: ProductStore;
  variants: ProductVariant[];
}

interface ProductApiResponse {
  success: boolean;
  message: string;
  data: Product;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!productId) {
      setError("Product ID is missing.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setProduct(null);
        setSelectedSize("");
        setSelectedColor("");
        setImageError(false);

        const response = await fetch(
          `${API_URL}/products/${productId}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Product not found."
              : "Unable to load product details."
          );
        }

        const result: ProductApiResponse = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Something went wrong.");
        }

        setProduct(result.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => controller.abort();
  }, [productId]);

  const availableSizes = useMemo(
    () =>
      [...new Set(product?.variants.map((variant) => variant.size) || [])],
    [product]
  );

  const availableColors = useMemo(
    () =>
      [...new Set(product?.variants.map((variant) => variant.color) || [])],
    [product]
  );

  const matchingVariant = useMemo(() => {
    if (!product || !selectedSize || !selectedColor) {
      return null;
    }

    return (
      product.variants.find(
        (variant) =>
          variant.size === selectedSize &&
          variant.color === selectedColor
      ) || null
    );
  }, [product, selectedSize, selectedColor]);

  const handleSizeChange = (size: string) => {
    setSelectedSize(size);

    const compatibleColors = product?.variants
      .filter((variant) => variant.size === size)
      .map((variant) => variant.color);

    if (
      selectedColor &&
      compatibleColors &&
      !compatibleColors.includes(selectedColor)
    ) {
      setSelectedColor("");
    }
  };

  const handleColorChange = (color: string) => {
    setSelectedColor(color);

    const compatibleSizes = product?.variants
      .filter((variant) => variant.color === color)
      .map((variant) => variant.size);

    if (
      selectedSize &&
      compatibleSizes &&
      !compatibleSizes.includes(selectedSize)
    ) {
      setSelectedSize("");
    }
  };

  const allVariantsOutOfStock =
    !!product &&
    (product.variants.length === 0 ||
      product.variants.every((variant) => variant.stock <= 0));

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/5] rounded-xl bg-gray-200" />
          <div className="space-y-5 py-5">
            <div className="h-5 w-1/3 rounded bg-gray-200" />
            <div className="h-9 w-3/4 rounded bg-gray-200" />
            <div className="h-7 w-1/4 rounded bg-gray-200" />
            <div className="h-20 rounded bg-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h2 className="text-2xl font-bold text-[#24211e]">
            {error === "Product not found."
              ? "Product Not Found"
              : "Unable to Load Product"}
          </h2>

          <p className="mt-3 text-sm text-gray-500">
            {error || "The requested product is unavailable."}
          </p>

          <Link
            to="/products"
            className="mt-6 inline-block rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white hover:bg-[#51463d]"
          >
            Back to Products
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

          <span className="text-[#24211e]">{product.name}</span>
        </div>
      </div>

      {/* Product Details */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Product Image */}
          <div className="overflow-hidden rounded-2xl bg-[#f0ede8]">
            {imageError ? (
              <div className="flex aspect-[4/5] items-center justify-center text-center text-gray-500">
                Product image unavailable
              </div>
            ) : (
              <img
                src={product.image}
                alt={product.name}
                onError={() => setImageError(true)}
                className="aspect-[4/5] w-full object-cover"
              />
            )}
          </div>

          {/* Product Information */}
          <div className="flex flex-col py-2">
            <Link
              to={`/stores/${product.store.slug}`}
              className="w-fit text-sm font-semibold uppercase tracking-widest text-[#9b806b] hover:text-[#725b49]"
            >
              {product.store.storeName}
            </Link>

            <p className="mt-4 text-sm text-gray-500">
              {product.category.name}
            </p>

            <h1 className="mt-2 text-3xl font-bold leading-tight text-[#24211e] sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-5 text-2xl font-bold text-[#725b49]">
              ৳{product.price.toLocaleString("en-BD")}
            </p>

            <div className="my-7 border-t border-[#e9e3dc]" />

            <div>
              <h2 className="mb-2 text-base font-semibold text-[#24211e]">
                Product Description
              </h2>

              <p className="text-sm leading-7 text-gray-600">
                {product.description}
              </p>
            </div>

            {/* Size Selection */}
            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#24211e]">
                  Select Size
                </h2>

                <span className="text-xs text-gray-500">
                  {availableSizes.length} sizes available
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleSizeChange(size)}
                    className={`min-w-12 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                      selectedSize === size
                        ? "border-[#28231f] bg-[#28231f] text-white"
                        : "border-gray-200 bg-white text-gray-700 hover:border-[#9b806b]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Selection */}
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#24211e]">
                  Select Color
                </h2>

                <span className="text-xs text-gray-500">
                  {availableColors.length} colors available
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleColorChange(color)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                      selectedColor === color
                        ? "border-[#28231f] bg-[#28231f] text-white"
                        : "border-gray-200 bg-white text-gray-700 hover:border-[#9b806b]"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock Information */}
            <div className="mt-7">
              {allVariantsOutOfStock ? (
                <p className="text-sm font-semibold text-red-600">
                  Currently Out of Stock
                </p>
              ) : selectedSize && selectedColor ? (
                matchingVariant ? (
                  matchingVariant.stock > 0 ? (
                    <p className="text-sm font-medium text-green-700">
                      In Stock — {matchingVariant.stock} available
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-red-600">
                      This variant is Out of Stock
                    </p>
                  )
                ) : (
                  <p className="text-sm text-red-600">
                    This size and color combination is unavailable.
                  </p>
                )
              ) : (
                <p className="text-sm text-gray-500">
                  Select a size and color to check availability.
                </p>
              )}
            </div>

            {/* Store Information */}
            <div className="mt-8 rounded-xl border border-[#eee9e3] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Sold By
              </p>

              <Link
                to={`/stores/${product.store.slug}`}
                className="mt-2 inline-block font-semibold text-[#24211e] hover:text-[#9b806b]"
              >
                {product.store.storeName}
              </Link>

              {product.store.description && (
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {product.store.description}
                </p>
              )}
            </div>

            <p className="mt-5 text-xs leading-5 text-gray-400">
              SKU: {matchingVariant?.sku || "Select a variant"}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ProductDetailsPage;
