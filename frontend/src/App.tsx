
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import HomePage from "./pages/customer/HomePage";
import "./App.css";

// Temporary pages.
// এগুলো পরবর্তী ধাপে আলাদা Page files-এ নেওয়া হবে।

function ProductsPage() {
  return <div className="mx-auto max-w-7xl px-4 py-20">All Products</div>;
}

function ProductDetailsPage() {
  return <div className="mx-auto max-w-7xl px-4 py-20">Product Details</div>;
}

function StorePage() {
  return <div className="mx-auto max-w-7xl px-4 py-20">Store Details</div>;
}

function WishlistPage() {
  return <div className="mx-auto max-w-7xl px-4 py-20">My Wishlist</div>;
}

function CartPage() {
  return <div className="mx-auto max-w-7xl px-4 py-20">Shopping Cart</div>;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">404</h1>
        <p className="mt-3 text-gray-500">Page Not Found</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <MainLayout>
              <HomePage />
            </MainLayout>
          }
        />

        <Route
          path="/products"
          element={
            <MainLayout>
              <ProductsPage />
            </MainLayout>
          }
        />

        <Route
          path="/products/:productId"
          element={
            <MainLayout>
              <ProductDetailsPage />
            </MainLayout>
          }
        />

        <Route
          path="/stores/:storeSlug"
          element={
            <MainLayout>
              <StorePage />
            </MainLayout>
          }
        />

        <Route
          path="/wishlist"
          element={
            <MainLayout>
              <WishlistPage />
            </MainLayout>
          }
        />

        <Route
          path="/cart"
          element={
            <MainLayout>
              <CartPage />
            </MainLayout>
          }
        />

        <Route
          path="*"
          element={
            <MainLayout>
              <NotFoundPage />
            </MainLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
