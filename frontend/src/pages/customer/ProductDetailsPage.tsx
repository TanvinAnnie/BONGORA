
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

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
  averageRating?: number;
  reviewCount?: number;
}

interface ProductApiResponse {
  success: boolean;
  message: string;
  data: Product;
}

interface ProductReview {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  customer: {
    _id: string;
    name: string;
  } | null;
}

interface ProductReviewsApiResponse {
  success: boolean;
  message: string;
  data: {
    averageRating: number;
    reviewCount: number;
    reviews: ProductReview[];
    pagination: {
      totalReviews: number;
      currentPage: number;
      totalPages: number;
      limit: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
  };
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function formatReviewDate(date: string) {
  return new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  // Review States
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsPagination, setReviewsPagination] =
    useState<ProductReviewsApiResponse["data"]["pagination"] | null>(null);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  // Fetch Product Details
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
        setQuantity(1);
        setCartMessage("");
        setCartError("");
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

    void fetchProduct();

    return () => controller.abort();
  }, [productId]);

  // Fetch Public Approved Product Reviews
  useEffect(() => {
    if (!productId) {
      setReviewsLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchReviews = async () => {
      try {
        setReviewsLoading(true);
        setReviewsError("");

        const response = await fetch(
          `${API_URL}/products/${productId}/reviews?page=${reviewsPage}&limit=10`,
          { signal: controller.signal }
        );

        const result: ProductReviewsApiResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load product reviews."
          );
        }

        setReviews(result.data.reviews);
        setReviewsPagination(result.data.pagination);
        setAverageRating(result.data.averageRating);
        setReviewCount(result.data.reviewCount);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setReviewsError(
          err instanceof Error
            ? err.message
            : "Unable to load product reviews."
        );
      } finally {
        if (!controller.signal.aborted) {
          setReviewsLoading(false);
        }
      }
    };

    void fetchReviews();

    return () => controller.abort();
  }, [productId, reviewsPage]);

  // Available Sizes
  const availableSizes = useMemo(
    () =>
      [...new Set(product?.variants.map((variant) => variant.size) || [])],
    [product]
  );

  // Available Colors
  const availableColors = useMemo(
    () =>
      [...new Set(product?.variants.map((variant) => variant.color) || [])],
    [product]
  );

  // Find Selected Variant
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

  // Handle Size Selection
  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    setQuantity(1);
    setCartMessage("");
    setCartError("");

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

  // Handle Color Selection
  const handleColorChange = (color: string) => {
    setSelectedColor(color);
    setQuantity(1);
    setCartMessage("");
    setCartError("");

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

  // Add Product to Cart
  const handleAddToCart = async () => {
    if (!product) {
      return;
    }

    if (!selectedSize || !selectedColor || !matchingVariant) {
      setCartError("Please select a valid size and color.");
      setCartMessage("");
      return;
    }

    if (matchingVariant.stock <= 0) {
      setCartError("This variant is currently out of stock.");
      setCartMessage("");
      return;
    }

    if (quantity > matchingVariant.stock) {
      setCartError("Requested quantity exceeds available stock.");
      setCartMessage("");
      return;
    }

    try {
      setAddingToCart(true);
      setCartError("");
      setCartMessage("");

      const response = await fetch(`${API_URL}/customer/cart/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          productId: product._id,
          variantId: matchingVariant._id,
          quantity,
        }),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to add product to cart."
        );
      }

      setCartMessage("Product successfully added to your cart!");

      // Immediately update Navbar Cart Count
      window.dispatchEvent(
        new Event("bongora:customer-data-changed")
      );
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setAddingToCart(false);
    }
  };

  // Check Product Stock
  const allVariantsOutOfStock =
    !!product &&
    (product.variants.length === 0 ||
      product.variants.every((variant) => variant.stock <= 0));

  // Loading State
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

  // Error / Not Found State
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

            {/* Product Rating Summary */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-lg tracking-wide text-amber-500">
                {"★".repeat(Math.round(averageRating))}
                {"☆".repeat(5 - Math.round(averageRating))}
              </span>

              <span className="text-sm font-semibold text-[#24211e]">
                {averageRating.toFixed(1)} / 5
              </span>

              <span className="text-sm text-gray-500">
                ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>

            <div className="my-7 border-t border-[#e9e3dc]" />

            {/* Product Description */}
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

            {/* Quantity Selection */}
            <div className="mt-7">
              <label
                htmlFor="product-quantity"
                className="mb-3 block text-sm font-semibold text-[#24211e]"
              >
                Quantity
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!matchingVariant || quantity <= 1}
                  onClick={() =>
                    setQuantity((previous) => Math.max(1, previous - 1))
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-lg disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  −
                </button>

                <input
                  id="product-quantity"
                  type="number"
                  min={1}
                  max={matchingVariant?.stock || 1}
                  value={quantity}
                  disabled={!matchingVariant || matchingVariant.stock <= 0}
                  onChange={(event) => {
                    const value = Number(event.target.value);

                    if (
                      Number.isInteger(value) &&
                      value >= 1 &&
                      value <= (matchingVariant?.stock || 1)
                    ) {
                      setQuantity(value);
                    }
                  }}
                  className="h-11 w-20 rounded-lg border border-gray-200 text-center outline-none focus:border-[#9b806b] disabled:bg-gray-100"
                />

                <button
                  type="button"
                  disabled={
                    !matchingVariant ||
                    quantity >= matchingVariant.stock
                  }
                  onClick={() =>
                    setQuantity((previous) =>
                      Math.min(
                        matchingVariant?.stock || 1,
                        previous + 1
                      )
                    )
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-lg disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Cart Feedback */}
            {cartMessage && (
              <p
                role="status"
                className="mt-4 text-sm font-medium text-green-700"
              >
                {cartMessage}
              </p>
            )}

            {cartError && (
              <p
                role="alert"
                className="mt-4 text-sm font-medium text-red-600"
              >
                {cartError}
              </p>
            )}

            {/* Cart Actions */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={
                  addingToCart ||
                  !matchingVariant ||
                  matchingVariant.stock <= 0 ||
                  allVariantsOutOfStock
                }
                className="flex-1 rounded-lg bg-[#28231f] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#51463d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addingToCart ? "Adding..." : "Add to Cart"}
              </button>

              <Link
                to="/cart"
                className="flex items-center justify-center rounded-lg border border-[#28231f] px-6 py-4 text-sm font-semibold text-[#28231f] transition hover:bg-[#28231f] hover:text-white"
              >
                View Cart
              </Link>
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

      {/* Customer Reviews Section */}
      <section className="border-t border-[#eee9e3] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9b806b]">
              Customer Feedback
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#24211e] sm:text-3xl">
              Customer Reviews
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-2xl font-bold text-[#24211e]">
                {averageRating.toFixed(1)}
              </span>

              <span className="text-xl tracking-wide text-amber-500">
                {"★".repeat(Math.round(averageRating))}
                {"☆".repeat(5 - Math.round(averageRating))}
              </span>

              <span className="text-sm text-gray-500">
                Based on {reviewCount}{" "}
                {reviewCount === 1 ? "review" : "reviews"}
              </span>
            </div>
          </div>

          {reviewsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-[#eee9e3] p-5"
                >
                  <div className="h-4 w-32 rounded bg-gray-200" />
                  <div className="mt-4 h-3 w-full rounded bg-gray-200" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-gray-200" />
                </div>
              ))}
            </div>
          ) : reviewsError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
            >
              {reviewsError}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#ddd5cc] bg-[#faf9f7] px-5 py-12 text-center">
              <p className="text-lg font-semibold text-[#24211e]">
                No reviews yet
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Be the first customer to share feedback about this product.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {reviews.map((review) => (
                  <article
                    key={review._id}
                    className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-semibold text-[#24211e]">
                          {review.customer?.name || "Customer"}
                        </h3>

                        <p className="mt-1 text-xs text-gray-400">
                          {formatReviewDate(review.createdAt)}
                        </p>
                      </div>

                      <div
                        className="text-lg tracking-wide text-amber-500"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </div>
                    </div>

                    <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                      {review.comment}
                    </p>
                  </article>
                ))}
              </div>

              {/* Review Pagination */}
              {reviewsPagination &&
                reviewsPagination.totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-gray-500">
                      Page {reviewsPagination.currentPage} of{" "}
                      {reviewsPagination.totalPages}
                    </p>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={!reviewsPagination.hasPreviousPage}
                        onClick={() =>
                          setReviewsPage((page) => Math.max(1, page - 1))
                        }
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#24211e] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>

                      <button
                        type="button"
                        disabled={!reviewsPagination.hasNextPage}
                        onClick={() =>
                          setReviewsPage((page) => page + 1)
                        }
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#24211e] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default ProductDetailsPage;
