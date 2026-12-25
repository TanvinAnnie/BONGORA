import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";

import HomePage from "./pages/customer/HomePage";
import ProductsPage from "./pages/customer/ProductsPage";
import ProductDetailsPage from "./pages/customer/ProductDetailsPage";
import StorePage from "./pages/customer/StorePage";
import StoresListPage from "./pages/customer/StoresListPage";
import WishlistPage from "./pages/customer/WishlistPage";
import CartPage from "./pages/customer/CartPage";
import LoginPage from "./pages/customer/LoginPage";
import RegisterPage from "./pages/customer/RegisterPage";
import ForgotPasswordPage from "./pages/customer/ForgotPasswordPage";
import AddressesPage from "./pages/customer/AddressesPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import OrderHistoryPage from "./pages/customer/OrderHistoryPage";
import OrderDetailsPage from "./pages/customer/OrderDetailsPage";
import MyReturnsPage from "./pages/customer/MyReturnsPage";
import ReturnDetailsPage from "./pages/customer/ReturnDetailsPage";
import CustomerDashboardPage from "./pages/customer/CustomerDashboardPage";

import NotificationsPage from "./pages/common/NotificationsPage";
import AccountSecurityPage from "./pages/common/AccountSecurityPage";

import SellerOrdersPage from "./pages/seller/SellerOrdersPage";
import SellerOrderDetailsPage from "./pages/seller/SellerOrderDetailsPage";
import SellerDashboardPage from "./pages/seller/SellerDashboardPage";
import SellerStoreProfilePage from "./pages/seller/SellerStoreProfilePage";
import SellerProductsPage from "./pages/seller/SellerProductsPage";
import SellerCreateProductPage from "./pages/seller/SellerCreateProductPage";
import SellerEditProductPage from "./pages/seller/SellerEditProductPage";
import SellerProductVariantsPage from "./pages/seller/SellerProductVariantsPage";
import SellerReturnsPage from "./pages/seller/SellerReturnsPage";
import SellerCommissionsPage from "./pages/seller/SellerCommissionsPage";

import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminSellerApplicationsPage from "./pages/admin/AdminSellerApplicationsPage";
import AdminStoresPage from "./pages/admin/AdminStoresPage";
import AdminCategoriesPage from "./pages/admin/AdminCategoriesPage";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import AdminCouponsPage from "./pages/admin/AdminCouponsPage";
import AdminReviewsPage from "./pages/admin/AdminReviewsPage";
import AdminReturnsPage from "./pages/admin/AdminReturnsPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminCommissionsPage from "./pages/admin/AdminCommissionsPage";

import NotFoundPage from "./pages/errors/NotFoundPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            {/* Public storefront */}
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route
              path="/products/:productId"
              element={<ProductDetailsPage />}
            />
            <Route path="/stores" element={<StoresListPage />} />
            <Route path="/stores/:storeSlug" element={<StorePage />} />

            {/* Authentication */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Shared authenticated routes */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account-security"
              element={
                <ProtectedRoute>
                  <AccountSecurityPage />
                </ProtectedRoute>
              }
            />

            {/* Customer dashboard & shopping */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wishlist"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <WishlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cart"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CartPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addresses"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <AddressesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <OrderHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders/:orderId"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <OrderDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/returns"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <MyReturnsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/returns/:returnId"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <ReturnDetailsPage />
                </ProtectedRoute>
              }
            />

            {/* Seller dashboard & operations */}
            <Route
              path="/seller/dashboard"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/store"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerStoreProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/products"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/products/create"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerCreateProductPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/products/:productId/edit"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerEditProductPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/products/:productId/variants"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerProductVariantsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/orders"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerOrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/orders/:sellerOrderId"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerOrderDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/returns"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerReturnsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/commissions"
              element={
                <ProtectedRoute allowedRoles={["seller"]}>
                  <SellerCommissionsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin panel */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/seller-applications"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSellerApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stores"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminStoresPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminCategoriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/coupons"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminCouponsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminReviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/returns"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminReturnsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/commissions"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminCommissionsPage />
                </ProtectedRoute>
              }
            />

            {/* Not found */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
