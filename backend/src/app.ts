
import express, { Application } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import sellerRoutes from "./routes/seller.routes";
import categoryRoutes from "./routes/category.routes";
import productRoutes from "./routes/product.routes";
import publicStoreRoutes from "./routes/publicStore.routes";
import wishlistRoutes from "./routes/wishlist.routes";
import cartRoutes from "./routes/cart.routes";
import addressRoutes from "./routes/address.routes";
import checkoutRoutes from "./routes/checkout.routes";
import orderRoutes from "./routes/order.routes";
import orderReadRoutes from "./routes/orderRead.routes";
import sellerOrderReadRoutes from "./routes/sellerOrderRead.routes";
import sellerOrderStatusRoutes from "./routes/sellerOrderStatus.routes";
import paymentRoutes from "./routes/payment.routes";
import couponRoutes from "./routes/coupon.routes";
import reviewRoutes from "./routes/review.routes";
import returnRoutes from "./routes/return.routes";
import sellerReturnRoutes from "./routes/sellerReturn.routes";
import notificationRoutes from "./routes/notification.routes";


import errorHandler from "./middlewares/errorHandler.middleware";

const app: Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
  })
);

app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "BONGORA API is running!",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/stores", publicStoreRoutes);
app.use("/api/customer/wishlist", wishlistRoutes);
app.use("/api/customer/cart", cartRoutes);
app.use("/api/customer/addresses", addressRoutes);
app.use("/api/customer/checkout", checkoutRoutes);
app.use("/api/customer/orders", orderRoutes);
app.use("/api/customer/orders", orderReadRoutes);
app.use("/api/seller/orders", sellerOrderReadRoutes);
app.use("/api/seller/orders", sellerOrderStatusRoutes);
app.use("/api/customer/payments", paymentRoutes);
app.use("/api/customer/coupons", couponRoutes);
app.use("/api/customer/reviews", reviewRoutes);
app.use("/api/customer/returns", returnRoutes);
app.use("/api/seller/returns", sellerReturnRoutes);
app.use("/api/notifications", notificationRoutes);


// Global error handler — must remain after all routes.
app.use(errorHandler);

export default app;
