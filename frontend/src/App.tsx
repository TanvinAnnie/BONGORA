
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/MainLayout";

import HomePage from "./pages/customer/HomePage";
import ProductsPage from "./pages/customer/ProductsPage";
import ProductDetailsPage from "./pages/customer/ProductDetailsPage";
import StorePage from "./pages/customer/StorePage";
import WishlistPage from "./pages/customer/WishlistPage";
import CartPage from "./pages/customer/CartPage";
import LoginPage from "./pages/customer/LoginPage";
import RegisterPage from "./pages/customer/RegisterPage";
import AddressesPage from "./pages/customer/AddressesPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import OrderHistoryPage from "./pages/customer/OrderHistoryPage";
import OrderDetailsPage from "./pages/customer/OrderDetailsPage";
import MyReturnsPage from "./pages/customer/MyReturnsPage";
import ReturnDetailsPage from "./pages/customer/ReturnDetailsPage";

import SellerOrdersPage from "./pages/seller/SellerOrdersPage";
import SellerOrderDetailsPage from "./pages/seller/SellerOrderDetailsPage";
import SellerDashboardPage from "./pages/seller/SellerDashboardPage";
import SellerStoreProfilePage from "./pages/seller/SellerStoreProfilePage";
import SellerProductsPage from "./pages/seller/SellerProductsPage";
import SellerCreateProductPage from "./pages/seller/SellerCreateProductPage";
import SellerEditProductPage from "./pages/seller/SellerEditProductPage";
import SellerProductVariantsPage from "./pages/seller/SellerProductVariantsPage";

import NotFoundPage from "./pages/errors/NotFoundPage";

function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          {/* Customer storefront */}
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route
            path="/products/:productId"
            element={<ProductDetailsPage />}
          />
          <Route path="/stores/:storeSlug" element={<StorePage />} />

          {/* Customer shopping */}
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/addresses" element={<AddressesPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />

          {/* Customer orders */}
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route
            path="/orders/:orderId"
            element={<OrderDetailsPage />}
          />

          {/* Customer returns */}
          <Route path="/returns" element={<MyReturnsPage />} />
          <Route
            path="/returns/:returnId"
            element={<ReturnDetailsPage />}
          />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Seller dashboard */}
          <Route
            path="/seller/dashboard"
            element={<SellerDashboardPage />}
          />
          <Route
            path="/seller/store"
            element={<SellerStoreProfilePage />}
          />

          {/* Seller products */}
          <Route
            path="/seller/products"
            element={<SellerProductsPage />}
          />
          <Route
            path="/seller/products/create"
            element={<SellerCreateProductPage />}
          />
          <Route
            path="/seller/products/:productId/edit"
            element={<SellerEditProductPage />}
          />
          <Route
            path="/seller/products/:productId/variants"
            element={<SellerProductVariantsPage />}
          />

          {/* Seller orders */}
          <Route
            path="/seller/orders"
            element={<SellerOrdersPage />}
          />
          <Route
            path="/seller/orders/:sellerOrderId"
            element={<SellerOrderDetailsPage />}
          />

          {/* Not found */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;
