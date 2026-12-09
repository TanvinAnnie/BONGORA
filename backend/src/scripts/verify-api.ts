import "dotenv/config";
import http from "http";
import assert from "assert";
import app from "../app";

async function runVerification() {
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to bind test server");
  }

  const baseUrl = `http://127.0.0.1:${address.port}/api`;
  let passed = 0;

  const test = async (name: string, fn: () => Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  try {
    await test("Health check returns 200", async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as { success: boolean };
      assert.strictEqual(body.success, true);
    });

    await test("Unauthenticated /auth/me returns 401", async () => {
      const res = await fetch(`${baseUrl}/auth/me`);
      assert.strictEqual(res.status, 401);
    });

    await test("Unauthenticated /admin/dashboard returns 401", async () => {
      const res = await fetch(`${baseUrl}/admin/dashboard`);
      assert.strictEqual(res.status, 401);
    });

    await test("Unauthenticated /seller/dashboard returns 401", async () => {
      const res = await fetch(`${baseUrl}/seller/dashboard`);
      assert.strictEqual(res.status, 401);
    });

    await test("Unauthenticated /customer/cart returns 401", async () => {
      const res = await fetch(`${baseUrl}/customer/cart`);
      assert.strictEqual(res.status, 401);
    });

    await test("Unauthenticated /customer/orders returns 401", async () => {
      const res = await fetch(`${baseUrl}/customer/orders`);
      assert.strictEqual(res.status, 401);
    });

    await test("Unauthenticated /notifications returns 401", async () => {
      const res = await fetch(`${baseUrl}/notifications`);
      assert.strictEqual(res.status, 401);
    });

    await test("Invalid registration payload returns 400", async () => {
      const res = await fetch(`${baseUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", password: "123" }),
      });
      assert.strictEqual(res.status, 400);
    });

    await test("Invalid login payload returns 400", async () => {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "bad", password: "" }),
      });
      assert.strictEqual(res.status, 400);
    });

    console.log(`\nAll ${passed} API & Security baseline checks passed!`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

runVerification().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
