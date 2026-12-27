
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

interface CartProduct {
  _id: string;
  name: string;
  price: number;
  image: string;
  status: string;
  category?: {
    name: string;
    slug: string;
  };
  store?: {
    _id: string;
    storeName: string;
    slug: string;
    status: string;
  };
}

interface CartVariant {
  _id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
}

interface CartItem {
  product: CartProduct;
  variant: CartVariant;
  quantity: number;
  reservedUntil?: string;
}

interface Cart {
  _id: string;
  customer: string;
  items: CartItem[];
}

interface CartApiResponse {
  success: boolean;
  message: string;
  data: Cart;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function CartPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const notifyCustomerDataChanged = () => {
    window.dispatchEvent(
      new Event("bongora:customer-data-changed"),
    );
  };

  const fetchCart = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/cart`, {
        credentials: "include",
        signal,
      });

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: CartApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load your cart.");
      }

      setCart(result.data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your cart.",
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [navigate]);

  useEffect(() => {
    const controller = new AbortController();

    void fetchCart(controller.signal);

    return () => controller.abort();
  }, [fetchCart]);

  useEffect(() => {
    if (!cart?.items?.length) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      const hasExpired = cart.items.some(
        (item) =>
          item.reservedUntil &&
          new Date(item.reservedUntil).getTime() <= current,
      );

      if (hasExpired) {
        void fetchCart();
        notifyCustomerDataChanged();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cart, fetchCart]);

  const formatCountdown = (reservedUntil?: string) => {
    if (!reservedUntil) return null;
    const diffMs = Math.max(0, new Date(reservedUntil).getTime() - nowMs);
    const totalSec = Math.floor(diffMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const subtotal = useMemo(() => {
    return (cart?.items || []).reduce(
      (total, item) =>
        total + item.product.price * item.quantity,
      0,
    );
  }, [cart]);

  const totalItems = useMemo(() => {
    return (cart?.items || []).reduce(
      (total, item) => total + item.quantity,
      0,
    );
  }, [cart]);

  const storeGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        storeId: string;
        storeName: string;
        items: CartItem[];
        subtotal: number;
      }
    >();

    for (const item of cart?.items || []) {
      const storeId = item.product.store?._id || "unknown";
      const storeName = item.product.store?.storeName || "BONGORA Store";

      if (!groups.has(storeId)) {
        groups.set(storeId, {
          storeId,
          storeName,
          items: [],
          subtotal: 0,
        });
      }

      const group = groups.get(storeId)!;
      group.items.push(item);
      group.subtotal += item.product.price * item.quantity;
    }

    return Array.from(groups.values());
  }, [cart]);

  const updateQuantity = async (
    variantId: string,
    quantity: number,
  ) => {
    if (updatingId || removingId || clearing) return;

    try {
      setUpdatingId(variantId);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/cart/items/${variantId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ quantity }),
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: CartApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update item quantity.",
        );
      }

      setCart(result.data);
      notifyCustomerDataChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update quantity.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const removeItem = async (variantId: string) => {
    if (removingId || updatingId || clearing) return;

    try {
      setRemovingId(variantId);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/cart/items/${variantId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: CartApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to remove this product.",
        );
      }

      setCart(result.data);
      notifyCustomerDataChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove product.",
      );
    } finally {
      setRemovingId(null);
    }
  };

  const clearCart = async () => {
    if (
      clearing ||
      updatingId ||
      removingId ||
      !cart?.items.length
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to remove all items from your cart?",
    );

    if (!confirmed) return;

    try {
      setClearing(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/cart`, {
        method: "DELETE",
        credentials: "include",
      });

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: CartApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to clear cart.");
      }

      setCart(result.data);
      notifyCustomerDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to clear cart.",
      );
    } finally {
      setClearing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm font-medium text-gray-500">
          Loading your cart...
        </p>
      </div>
    );
  }

  if (error && !cart) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
        <p className="text-lg font-semibold text-red-600">{error}</p>

        <button
          type="button"
          onClick={() => void fetchCart()}
          className="mt-5 rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!cart?.items.length) {
    return (
      <div className="min-h-[60vh] bg-[#faf9f7] px-4 py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl bg-white px-6 py-14 text-center shadow-sm">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f1eee9] text-3xl">
            🛍️
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#24211e]">
            Your Cart is Empty
          </h1>

          <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
            Looks like you haven't added anything to your cart yet.
            Explore our collections and find something you love.
          </p>

          <Link
            to="/products"
            className="mt-7 rounded-lg bg-[#28231f] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#51463d]"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Your Shopping Bag
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-[#24211e] sm:text-4xl">
              Shopping Cart
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
            </p>
          </div>

          <button
            type="button"
            onClick={() => void clearCart()}
            disabled={clearing || Boolean(updatingId) || Boolean(removingId)}
            className="text-sm font-semibold text-red-600 transition hover:text-red-700 disabled:opacity-50"
          >
            {clearing ? "Clearing..." : "Clear Cart"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          <section className="space-y-6 lg:col-span-2">
            <div className="rounded-xl border border-[#e7dfd6] bg-[#f8f4ef] px-4 py-3 text-xs text-[#6c5a4b]">
              Stock is reserved for <strong>10 minutes</strong> when added to
              your cart. If you do not confirm your order within 10 minutes,
              the items are automatically removed and returned to store stock.
            </div>

            {storeGroups.length > 1 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Your cart has items from {storeGroups.length} stores. Orders
                and payments are placed one store at a time.
              </div>
            )}

            {storeGroups.map((group) => {
              return (
                <div
                  key={group.storeId}
                  className="space-y-4 rounded-2xl border border-[#eee9e3] bg-[#fcfbfa] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e3] pb-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#9b806b]">
                        Store
                      </p>
                      <h2 className="text-base font-bold text-[#24211e]">
                        {group.storeName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm font-semibold text-[#725b49]">
                        ৳{group.subtotal.toLocaleString("en-BD")}
                      </span>

                      {storeGroups.length > 1 && group.storeId !== "unknown" && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/checkout?storeId=${group.storeId}`)
                          }
                          disabled={
                            clearing ||
                            Boolean(updatingId) ||
                            Boolean(removingId)
                          }
                          className="rounded-lg bg-[#28231f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#51463d] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
                        >
                          Checkout This Store
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    {group.items.map((item) => {
              const variantId = item.variant._id;
              const isUpdating = updatingId === variantId;
              const isRemoving = removingId === variantId;
              const countdown = formatCountdown(item.reservedUntil);

              return (
                <article
                  key={variantId}
                  className="flex flex-col gap-5 rounded-xl border border-[#eee9e3] bg-white p-4 sm:flex-row sm:p-5"
                >
                  <Link
                    to={`/products/${item.product._id}`}
                    className="h-36 w-full shrink-0 overflow-hidden rounded-lg bg-[#f1eee9] sm:h-40 sm:w-32"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#9b806b]">
                        {item.product.store?.storeName || "BONGORA Store"}
                      </p>

                      <Link
                        to={`/products/${item.product._id}`}
                        className="mt-1 block text-lg font-semibold text-[#24211e] hover:text-[#725b49]"
                      >
                        {item.product.name}
                      </Link>

                      <p className="mt-1 text-sm text-gray-500">
                        {item.product.category?.name || "Clothing"}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
                        <span>
                          Size:{" "}
                          <strong className="text-[#24211e]">
                            {item.variant.size}
                          </strong>
                        </span>

                        <span>
                          Color:{" "}
                          <strong className="text-[#24211e]">
                            {item.variant.color}
                          </strong>
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-400">
                        SKU: {item.variant.sku}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-lg font-bold text-[#725b49]">
                          ৳{item.product.price.toLocaleString("en-BD")}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Remaining Store Stock: {item.variant.stock}
                        </p>

                        {countdown && (
                          <p className="mt-1 inline-block rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            Reserved: {countdown}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center rounded-lg border border-gray-200">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={
                              isUpdating ||
                              isRemoving ||
                              item.quantity <= 1
                            }
                            onClick={() =>
                              void updateQuantity(
                                variantId,
                                item.quantity - 1,
                              )
                            }
                            className="h-9 w-9 text-lg text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                          >
                            −
                          </button>

                          <span className="min-w-9 text-center text-sm font-semibold text-[#24211e]">
                            {isUpdating ? "..." : item.quantity}
                          </span>

                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={
                              isUpdating ||
                              isRemoving ||
                              item.variant.stock <= 0
                            }
                            onClick={() =>
                              void updateQuantity(
                                variantId,
                                item.quantity + 1,
                              )
                            }
                            className="h-9 w-9 text-lg text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={isRemoving || isUpdating}
                          onClick={() => void removeItem(variantId)}
                          className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                        >
                          {isRemoving ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </div>

                  </div>
                </article>
              );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          <aside className="rounded-xl border border-[#eee9e3] bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#24211e]">
              Order Summary
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Items ({totalItems})</span>
                <span>৳{subtotal.toLocaleString("en-BD")}</span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Delivery Charge</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="border-t border-[#eee9e3] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#24211e]">
                    Subtotal
                  </span>

                  <span className="text-xl font-bold text-[#725b49]">
                    ৳{subtotal.toLocaleString("en-BD")}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  storeGroups.length === 1 &&
                    storeGroups[0].storeId !== "unknown"
                    ? `/checkout?storeId=${storeGroups[0].storeId}`
                    : "/checkout",
                )
              }
              disabled={
                clearing ||
                Boolean(updatingId) ||
                Boolean(removingId)
              }
              className="mt-7 w-full rounded-lg bg-[#28231f] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#51463d] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
            >
              {storeGroups.length > 1
                ? "Checkout One Store at a Time"
                : "Proceed to Checkout"}
            </button>

            <p className="mt-3 text-center text-xs leading-5 text-gray-400">
              Review your delivery address and order details at checkout.
            </p>

            <Link
              to="/products"
              className="mt-5 block text-center text-sm font-semibold text-[#725b49] hover:underline"
            >
              Continue Shopping
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
