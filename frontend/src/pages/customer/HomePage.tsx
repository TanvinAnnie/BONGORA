import { useCallback, useEffect, useState } from "react";
import HeroSection from "../../components/common/HeroSection";
import CategorySection from "../../components/common/CategorySection";
import FeaturedProducts from "../../components/common/FeaturedProducts";
import StoresSection from "../../components/common/StoresSection";
import type { ProductCardData } from "../../components/common/ProductCard";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface ApiProduct {
  _id: string;
  name: string;
  price: number;
  image: string;
  category?: { name?: string };
}

function HomePage() {
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const fetchProducts = useCallback(async (signal?: AbortSignal) => {
    try {
      setProductsLoading(true);
      setProductsError("");

      // Backend /api/products sorts newest first ({ createdAt: -1 }) and enforces published + active store/category.
      const response = await fetch(`${API_URL}/products?page=1&limit=8`, {
        signal,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load products.");
      }

      const rawList: ApiProduct[] = Array.isArray(result.data?.products)
        ? result.data.products
        : [];

      const seen = new Set<string>();
      const mapped: ProductCardData[] = [];

      for (const item of rawList) {
        if (!item?._id || seen.has(item._id)) continue;
        seen.add(item._id);
        mapped.push({
          id: item._id,
          name: item.name,
          category: item.category?.name || "Fashion",
          price: item.price,
          image: item.image,
        });
      }

      setProducts(mapped);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setProductsError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      if (!signal?.aborted) {
        setProductsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchProducts(controller.signal);
    return () => controller.abort();
  }, [fetchProducts]);

  const featuredSlice = products.slice(0, 4);
  const newArrivalsSlice = products.slice(4, 8).map((p) => ({
    ...p,
    badge: "NEW ARRIVAL",
  }));

  return (
    <>
      <HeroSection />
      <CategorySection />
      <FeaturedProducts
        title="Featured Products"
        eyebrow="Curated for you"
        description="Discover standout pieces selected from our active fashion stores."
        products={featuredSlice}
        loading={productsLoading}
        error={productsError}
        onRetry={() => void fetchProducts()}
        bgClassName="bg-[#faf6f0]"
        showBottomCta={newArrivalsSlice.length === 0}
      />
      <StoresSection />
      <FeaturedProducts
        title="New Arrivals"
        eyebrow="Just landed"
        description="Fresh styles recently published by our independent sellers."
        products={newArrivalsSlice}
        loading={productsLoading}
        error={productsError}
        onRetry={() => void fetchProducts()}
        bgClassName="bg-[#faf6f0]"
        showBottomCta={true}
        hideWhenEmpty={true}
      />
    </>
  );
}

export default HomePage;
