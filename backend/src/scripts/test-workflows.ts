import "dotenv/config";
import http from "http";
import assert from "assert";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import app from "../app";
import connectDB from "../config/db";

import User from "../models/User";
import SellerApplication from "../models/SellerApplication";
import Store from "../models/Store";
import Category from "../models/Category";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Cart from "../models/Cart";
import Wishlist from "../models/Wishlist";
import Address from "../models/Address";
import Order from "../models/Order";
import SellerOrder from "../models/SellerOrder";
import Payment from "../models/Payment";
import Coupon from "../models/Coupon";
import CouponUsage from "../models/CouponUsage";
import Review from "../models/Review";
import ReturnModel from "../models/Return";
import Commission from "../models/Commission";
import CommissionSetting from "../models/CommissionSetting";
import Notification from "../models/Notification";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie");
  if (!raw) return "";
  const match = raw.match(/bongora_token=([^;]+)/);
  return match ? `bongora_token=${match[1]}` : "";
}

async function api(
  baseUrl: string,
  path: string,
  options: RequestInit & { cookie?: string } = {},
) {
  const headers = new Headers(options.headers);
  if (options.cookie) {
    headers.set("Cookie", options.cookie);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    data?: any;
  };
  return { status: res.status, res, data };
}

async function runWorkflowTests() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to bind test server");
  }

  const baseUrl = `http://127.0.0.1:${address.port}/api`;
  const runId = Date.now().toString(36);

  const createdUserIds: mongoose.Types.ObjectId[] = [];
  const createdCategoryIds: mongoose.Types.ObjectId[] = [];
  const createdProductIds: mongoose.Types.ObjectId[] = [];
  const createdCouponIds: mongoose.Types.ObjectId[] = [];

  const existingSetting = await CommissionSetting.findOne({
    settingKey: "global",
  }).lean();

  let passed = 0;
  const check = async (name: string, fn: () => Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  try {
    // Seed temporary test admin
    const adminPassword = "TestAdminPassword123!";
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminEmail = `test-admin-${runId}@bongora.test`;
    const adminUser = await User.create({
      name: "Test Admin",
      email: adminEmail,
      phone: "01700000001",
      password: hashedPassword,
      role: "admin",
      isActive: true,
    });
    createdUserIds.push(adminUser._id);

    const adminLogin = await api(baseUrl, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin.res);
    assert.ok(adminCookie, "Admin login must set HTTP-only cookie");

    // Register & login seller-applicant customer
    const sellerEmail = `test-seller-${runId}@bongora.test`;
    const sellerReg = await api(baseUrl, "/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Test Seller",
        email: sellerEmail,
        phone: "01700000002",
        password: "Password123!",
      }),
    });
    assert.strictEqual(sellerReg.status, 201);
    createdUserIds.push(new mongoose.Types.ObjectId(sellerReg.data.data.id));

    const sellerLogin = await api(baseUrl, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: sellerEmail, password: "Password123!" }),
    });
    assert.strictEqual(sellerLogin.status, 200);
    const sellerCookie = extractCookie(sellerLogin.res);

    // Register & login buyer customer
    const buyerEmail = `test-buyer-${runId}@bongora.test`;
    const buyerReg = await api(baseUrl, "/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Test Buyer",
        email: buyerEmail,
        phone: "01700000003",
        password: "Password123!",
      }),
    });
    assert.strictEqual(buyerReg.status, 201);
    const buyerId = buyerReg.data.data.id as string;
    createdUserIds.push(new mongoose.Types.ObjectId(buyerId));

    const buyerLogin = await api(baseUrl, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: buyerEmail, password: "Password123!" }),
    });
    assert.strictEqual(buyerLogin.status, 200);
    const buyerCookie = extractCookie(buyerLogin.res);

    // 1. RBAC Tests
    await check("RBAC isolates Customer, Seller, and Admin endpoints", async () => {
      const cToAdmin = await api(baseUrl, "/admin/dashboard", { cookie: buyerCookie });
      assert.strictEqual(cToAdmin.status, 403);

      const cToSeller = await api(baseUrl, "/seller/dashboard", { cookie: buyerCookie });
      assert.strictEqual(cToSeller.status, 403);

      const aToCart = await api(baseUrl, "/customer/cart", { cookie: adminCookie });
      assert.strictEqual(aToCart.status, 403);

      const aToSeller = await api(baseUrl, "/seller/dashboard", { cookie: adminCookie });
      assert.strictEqual(aToSeller.status, 403);
    });

    // 2. Seller Application + Duplicate Prevention + Admin Approval + Store Creation
    let applicationId = "";
    let storeId = "";
    await check("Seller application, duplicate guard, and transactional approval", async () => {
      const applyRes = await api(baseUrl, "/seller/apply", {
        method: "POST",
        cookie: sellerCookie,
        body: JSON.stringify({
          storeName: `Test Store ${runId}`,
          storeDescription: "Test clothing store for workflow verification.",
          contactPhone: "01711111112",
          businessAddress: "Dhaka, Bangladesh",
        }),
      });
      assert.strictEqual(applyRes.status, 201);
      applicationId = applyRes.data.data._id;

      const dupRes = await api(baseUrl, "/seller/apply", {
        method: "POST",
        cookie: sellerCookie,
        body: JSON.stringify({
          storeName: `Test Store Dup ${runId}`,
          storeDescription: "Duplicate pending application should fail.",
          contactPhone: "01711111112",
          businessAddress: "Dhaka, Bangladesh",
        }),
      });
      assert.strictEqual(dupRes.status, 409);

      const approveRes = await api(
        baseUrl,
        `/admin/seller-applications/${applicationId}/approve`,
        { method: "PATCH", cookie: adminCookie },
      );
      assert.strictEqual(approveRes.status, 200);
      storeId = approveRes.data.data.store.id;

      const sToCart = await api(baseUrl, "/customer/cart", { cookie: sellerCookie });
      assert.strictEqual(sToCart.status, 403);
    });

    // 3. Category, Product, Variant, Suspend Restriction
    let categoryId = "";
    let productId = "";
    let variantId = "";
    await check("Category, product, variant creation and suspended store restriction", async () => {
      const catRes = await api(baseUrl, "/admin/categories", {
        method: "POST",
        cookie: adminCookie,
        body: JSON.stringify({
          name: `Test Cat ${runId}`,
          description: "Clothing test category",
        }),
      });
      assert.strictEqual(catRes.status, 201);
      categoryId = catRes.data.data._id;
      createdCategoryIds.push(new mongoose.Types.ObjectId(categoryId));

      // Set delivery charge on store
      const storePatch = await api(baseUrl, "/seller/store", {
        method: "PATCH",
        cookie: sellerCookie,
        body: JSON.stringify({ deliveryCharge: 60 }),
      });
      assert.strictEqual(storePatch.status, 200);

      // Create product directly in DB (skipping external Cloudinary upload in automated test)
      const product = await Product.create({
        store: new mongoose.Types.ObjectId(storeId),
        category: new mongoose.Types.ObjectId(categoryId),
        name: `Cotton Panjabi ${runId}`,
        description: "Test clothing item",
        price: 1000,
        image: "https://example.com/panjabi.jpg",
        status: "draft",
      });
      productId = product._id.toString();
      createdProductIds.push(product._id);

      const varRes = await api(baseUrl, `/seller/products/${productId}/variants`, {
        method: "POST",
        cookie: sellerCookie,
        body: JSON.stringify({ size: "L", color: "White", stock: 5 }),
      });
      assert.strictEqual(varRes.status, 201);
      variantId = varRes.data.data._id;

      const pubRes = await api(baseUrl, `/seller/products/${productId}/publish`, {
        method: "PATCH",
        cookie: sellerCookie,
      });
      assert.strictEqual(pubRes.status, 200);

      // Suspend store -> variant update must return 403
      const suspendRes = await api(baseUrl, `/admin/stores/${storeId}/suspend`, {
        method: "PATCH",
        cookie: adminCookie,
      });
      assert.strictEqual(suspendRes.status, 200);

      const blockedEdit = await api(baseUrl, `/seller/product-variants/${variantId}`, {
        method: "PATCH",
        cookie: sellerCookie,
        body: JSON.stringify({ stock: 10 }),
      });
      assert.strictEqual(blockedEdit.status, 403);

      const reactivateRes = await api(baseUrl, `/admin/stores/${storeId}/reactivate`, {
        method: "PATCH",
        cookie: adminCookie,
      });
      assert.strictEqual(reactivateRes.status, 200);
    });

    // 4. Address, Cart, Coupon, Checkout, Order Cancellation & Stock Restoration
    let addressId = "";
    const couponCode = `BONGO${runId.toUpperCase()}`;
    await check("Cart, coupon, checkout stock deduction, and customer cancellation stock restoration", async () => {
      const addrRes = await api(baseUrl, "/customer/addresses", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({
          recipientName: "Buyer One",
          phone: "01711111113",
          division: "Dhaka",
          district: "Dhaka",
          area: "Mirpur",
          addressLine: "House 10, Road 2",
          label: "home",
        }),
      });
      assert.strictEqual(addrRes.status, 201);
      addressId = addrRes.data.data._id;

      const couponRes = await api(baseUrl, "/admin/coupons", {
        method: "POST",
        cookie: adminCookie,
        body: JSON.stringify({
          code: couponCode,
          discountType: "percentage",
          discountValue: 10,
          minOrderAmount: 500,
          applicability: "all",
          eligibleProducts: [],
          usageLimit: 10,
          perUserLimit: 5,
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          isActive: true,
        }),
      });
      assert.strictEqual(couponRes.status, 201);
      createdCouponIds.push(new mongoose.Types.ObjectId(couponRes.data.data._id));

      const addCartRes = await api(baseUrl, "/customer/cart/items", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ productId, variantId, quantity: 2 }),
      });
      assert.strictEqual(addCartRes.status, 200);
      assert.strictEqual(addCartRes.data.data.subtotal, 2000);

      const validateRes = await api(baseUrl, "/customer/checkout/validate", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ addressId, paymentMethod: "cod", couponCode }),
      });
      assert.strictEqual(validateRes.status, 200);
      assert.strictEqual(validateRes.data.data.discountAmount, 200);
      assert.strictEqual(validateRes.data.data.totalDeliveryCharge, 60);
      assert.strictEqual(validateRes.data.data.grandTotal, 1860);

      const orderRes = await api(baseUrl, "/customer/orders", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ addressId, paymentMethod: "cod", couponCode }),
      });
      assert.strictEqual(orderRes.status, 201);
      const orderId = orderRes.data.data.order._id;

      const afterOrderVariant = await ProductVariant.findById(variantId).lean();
      assert.strictEqual(afterOrderVariant?.stock, 3);

      const cancelRes = await api(baseUrl, `/customer/orders/${orderId}/cancel`, {
        method: "PATCH",
        cookie: buyerCookie,
        body: JSON.stringify({ note: "Changed mind" }),
      });
      assert.strictEqual(cancelRes.status, 200);
      assert.strictEqual(cancelRes.data.data.status, "cancelled");

      const afterCancelVariant = await ProductVariant.findById(variantId).lean();
      assert.strictEqual(afterCancelVariant?.stock, 5);
    });

    // 5. Simulated Payment Retry + Delivery + Commission Rate Isolation + Review + Return/Refund
    await check("Simulated payment retry, delivery commission, rate isolation, review, and refund adjustment", async () => {
      await api(baseUrl, "/admin/commissions/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: JSON.stringify({ commissionRate: 10 }),
      });

      const addCart = await api(baseUrl, "/customer/cart/items", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ productId, variantId, quantity: 2 }),
      });
      assert.strictEqual(addCart.status, 200);

      const orderRes = await api(baseUrl, "/customer/orders", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ addressId, paymentMethod: "simulated", couponCode }),
      });
      assert.strictEqual(orderRes.status, 201);
      const orderId = orderRes.data.data.order._id as string;
      const sellerOrderId = orderRes.data.data.sellerOrders[0] as string;
      const paymentId = orderRes.data.data.payment._id as string;

      // Fail payment, retry, then succeed
      const failPay = await api(baseUrl, `/customer/payments/${paymentId}/simulate`, {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ outcome: "failure" }),
      });
      assert.strictEqual(failPay.status, 200);
      assert.strictEqual(failPay.data.data.status, "failed");

      const retryPay = await api(
        baseUrl,
        `/customer/payments/orders/${orderId}/retry`,
        { method: "POST", cookie: buyerCookie },
      );
      assert.strictEqual(retryPay.status, 201);
      const retryPaymentId = retryPay.data.data._id as string;

      const okPay = await api(baseUrl, `/customer/payments/${retryPaymentId}/simulate`, {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({ outcome: "success" }),
      });
      assert.strictEqual(okPay.status, 200);
      assert.strictEqual(okPay.data.data.status, "paid");

      // Seller fulfillment: confirmed -> processing -> shipped -> delivered
      for (const nextStatus of ["confirmed", "processing", "shipped", "delivered"]) {
        const stepRes = await api(
          baseUrl,
          `/seller/orders/${sellerOrderId}/status`,
          {
            method: "PATCH",
            cookie: sellerCookie,
            body: JSON.stringify({ status: nextStatus }),
          },
        );
        assert.strictEqual(stepRes.status, 200);
      }

      // Verify Commission: subtotal 2000 - discount 200 = 1800 base; 10% = 180; sellerEarning = 1620
      const comm = await Commission.findOne({ sellerOrder: sellerOrderId }).lean();
      assert.ok(comm, "Commission record must exist after delivery");
      assert.strictEqual(comm.commissionBase, 1800);
      assert.strictEqual(comm.commissionRate, 10);
      assert.strictEqual(comm.commissionAmount, 180);
      assert.strictEqual(comm.sellerEarning, 1620);

      // Update global commission rate to 20% and verify historical record stays 10%
      const ratePatch = await api(baseUrl, "/admin/commissions/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: JSON.stringify({ commissionRate: 20 }),
      });
      assert.strictEqual(ratePatch.status, 200);

      const commAfterRateChange = await Commission.findById(comm._id).lean();
      assert.strictEqual(commAfterRateChange?.commissionRate, 10);
      assert.strictEqual(commAfterRateChange?.commissionAmount, 180);

      // Verified-purchase review + moderation
      const revRes = await api(baseUrl, "/customer/reviews", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({
          productId,
          sellerOrderId,
          rating: 5,
          comment: "Excellent fabric quality!",
        }),
      });
      assert.strictEqual(revRes.status, 201);
      const reviewId = revRes.data.data._id as string;

      const modRes = await api(baseUrl, `/admin/reviews/${reviewId}/moderate`, {
        method: "PATCH",
        cookie: adminCookie,
        body: JSON.stringify({ status: "approved" }),
      });
      assert.strictEqual(modRes.status, 200);
      assert.strictEqual(modRes.data.data.productRating.averageRating, 5);
      assert.strictEqual(modRes.data.data.productRating.reviewCount, 1);

      // Return request (1 of 2 items) -> seller approve -> admin receive -> admin refund -> commission adjustment
      const retRes = await api(baseUrl, "/customer/returns", {
        method: "POST",
        cookie: buyerCookie,
        body: JSON.stringify({
          sellerOrderId,
          productId,
          variantId,
          quantity: 1,
          reason: "wrong_size",
        }),
      });
      assert.strictEqual(retRes.status, 201);
      const returnId = retRes.data.data.returnRequest._id as string;
      assert.strictEqual(retRes.data.data.refundSummary.refundAmount, 900);

      const sellerApproveRet = await api(
        baseUrl,
        `/seller/returns/${returnId}/review`,
        {
          method: "PATCH",
          cookie: sellerCookie,
          body: JSON.stringify({ status: "approved" }),
        },
      );
      assert.strictEqual(sellerApproveRet.status, 200);

      const adminRecv = await api(baseUrl, `/admin/returns/${returnId}/status`, {
        method: "PATCH",
        cookie: adminCookie,
        body: JSON.stringify({ status: "received" }),
      });
      assert.strictEqual(adminRecv.status, 200);

      const adminRefund = await api(baseUrl, `/admin/returns/${returnId}/status`, {
        method: "PATCH",
        cookie: adminCookie,
        body: JSON.stringify({ status: "refunded" }),
      });
      assert.strictEqual(adminRefund.status, 200);

      const adjustedComm = await Commission.findById(comm._id).lean();
      assert.strictEqual(adjustedComm?.status, "adjusted");
      assert.strictEqual(adjustedComm?.commissionBase, 900);
      assert.strictEqual(adjustedComm?.commissionAmount, 90);
      assert.strictEqual(adjustedComm?.sellerEarning, 810);
    });

    // 6. Notification Ownership Isolation
    await check("Notifications are isolated per recipient user", async () => {
      const sellerNotifs = await api(baseUrl, "/notifications", {
        cookie: sellerCookie,
      });
      assert.strictEqual(sellerNotifs.status, 200);
      assert.ok(sellerNotifs.data.data.notifications.length > 0);

      const sellerNotifId = sellerNotifs.data.data.notifications[0]._id as string;
      const buyerReadSellerNotif = await api(
        baseUrl,
        `/notifications/${sellerNotifId}/read`,
        { method: "PATCH", cookie: buyerCookie },
      );
      assert.strictEqual(buyerReadSellerNotif.status, 404);
    });

    // 7. Forgot Password & Account Recovery Security Tests (Customer, Seller, Admin)
    await check("Forgot Password securely resets Customer, Seller, and Admin passwords and rejects invalid inputs", async () => {
      // Invalid email format rejected
      const badEmail = await api(baseUrl, "/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: "not-an-email",
          recoverySecret: "mysecret",
          newPassword: "NewPassword123!",
          confirmPassword: "NewPassword123!",
        }),
      });
      assert.strictEqual(badEmail.status, 400);

      // Password mismatch rejected
      const mismatch = await api(baseUrl, "/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: buyerEmail,
          recoverySecret: "mysecret",
          newPassword: "NewPassword123!",
          confirmPassword: "DifferentPassword123!",
        }),
      });
      assert.strictEqual(mismatch.status, 400);

      // Weak password rejected
      const weakPass = await api(baseUrl, "/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: buyerEmail,
          recoverySecret: "mysecret",
          newPassword: "short",
          confirmPassword: "short",
        }),
      });
      assert.strictEqual(weakPass.status, 400);

      // Cannot reset without recovery secret configured
      const noSecret = await api(baseUrl, "/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: buyerEmail,
          recoverySecret: "wrong-secret",
          newPassword: "NewPassword123!",
          confirmPassword: "NewPassword123!",
        }),
      });
      assert.strictEqual(noSecret.status, 401);

      // Configure recovery secrets for Customer, Seller, and Admin (authenticated)
      for (const [cookie, currentPass, secret] of [
        [buyerCookie, "Password123!", "BuyerSecret#1"],
        [sellerCookie, "Password123!", "SellerSecret#1"],
        [adminCookie, adminPassword, "AdminSecret#1"],
      ] as const) {
        const setSec = await api(baseUrl, "/auth/recovery-secret", {
          method: "PATCH",
          cookie,
          body: JSON.stringify({
            currentPassword: currentPass,
            recoverySecret: secret,
          }),
        });
        assert.strictEqual(setSec.status, 200);
      }

      // Wrong recovery secret rejected (cannot reset another user's password)
      const wrongSec = await api(baseUrl, "/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: adminEmail,
          recoverySecret: "BuyerSecret#1",
          newPassword: "HackedPassword123!",
          confirmPassword: "HackedPassword123!",
        }),
      });
      assert.strictEqual(wrongSec.status, 401);

      // Valid recovery updates Customer, Seller, and Admin passwords; old fails, new succeeds
      for (const [email, secret, oldPass, newPass] of [
        [buyerEmail, "BuyerSecret#1", "Password123!", "BuyerNewPass123!"],
        [sellerEmail, "SellerSecret#1", "Password123!", "SellerNewPass123!"],
        [adminEmail, "AdminSecret#1", adminPassword, "AdminNewPass123!"],
      ] as const) {
        const resetRes = await api(baseUrl, "/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({
            email,
            recoverySecret: secret,
            newPassword: newPass,
            confirmPassword: newPass,
          }),
        });
        assert.strictEqual(resetRes.status, 200);

        const oldLogin = await api(baseUrl, "/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password: oldPass }),
        });
        assert.strictEqual(oldLogin.status, 401);

        const newLogin = await api(baseUrl, "/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password: newPass }),
        });
        assert.strictEqual(newLogin.status, 200);
        assert.ok(extractCookie(newLogin.res));
      }
    });

    console.log(`\nAll ${passed} end-to-end workflow tests passed!`);
  } finally {
    // Restore original global commission setting
    if (existingSetting) {
      await CommissionSetting.updateOne(
        { settingKey: "global" },
        { $set: { commissionRate: existingSetting.commissionRate, isActive: existingSetting.isActive } },
      );
    }

    // Cleanup all test documents created during this run
    await Promise.all([
      Notification.deleteMany({ recipient: { $in: createdUserIds } }),
      Commission.deleteMany({ seller: { $in: createdUserIds } }),
      ReturnModel.deleteMany({ customer: { $in: createdUserIds } }),
      Review.deleteMany({ customer: { $in: createdUserIds } }),
      CouponUsage.deleteMany({ customer: { $in: createdUserIds } }),
      Coupon.deleteMany({ _id: { $in: createdCouponIds } }),
      Payment.deleteMany({ customer: { $in: createdUserIds } }),
      SellerOrder.deleteMany({ customer: { $in: createdUserIds } }),
      Order.deleteMany({ customer: { $in: createdUserIds } }),
      Address.deleteMany({ customer: { $in: createdUserIds } }),
      Cart.deleteMany({ customer: { $in: createdUserIds } }),
      Wishlist.deleteMany({ customer: { $in: createdUserIds } }),
      ProductVariant.deleteMany({ product: { $in: createdProductIds } }),
      Product.deleteMany({ _id: { $in: createdProductIds } }),
      Category.deleteMany({ _id: { $in: createdCategoryIds } }),
      Store.deleteMany({ owner: { $in: createdUserIds } }),
      SellerApplication.deleteMany({ user: { $in: createdUserIds } }),
      User.deleteMany({ _id: { $in: createdUserIds } }),
    ]);

    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runWorkflowTests().catch((err) => {
  console.error("Workflow tests failed:", err);
  process.exit(1);
});
