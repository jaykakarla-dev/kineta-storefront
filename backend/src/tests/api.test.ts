import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { createApp } from "../app.js";
import { loadConfig } from "../config.js";
import { openDatabase } from "../db/database.js";

let baseUrl = "";
let server: ReturnType<ReturnType<typeof createApp>["listen"]>;
let db: ReturnType<typeof openDatabase>;

class CookieJar {
  private cookies = new Map<string, string>();

  updateFromHeaders(headers: Headers) {
    const setCookies = headers.getSetCookie?.() ?? [];
    for (const raw of setCookies) {
      const pair = raw.split(";")[0];
      if (!pair) continue;
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      if (val === "" || raw.toLowerCase().includes("max-age=0")) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
  }

  header(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

async function api(path: string, jar: CookieJar, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const cookieHeader = jar.header();
  if (cookieHeader) headers.set("cookie", cookieHeader);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  jar.updateFromHeaders(res.headers);
  const data = (await res.json()) as Record<string, unknown>;
  return { status: res.status, data };
}

before(async () => {
  db = openDatabase(":memory:");
  const config = loadConfig({
    PORT: "0",
    HOST: "127.0.0.1",
    SESSION_SECRET: "test-session-secret-0123456789abcdef0123456789",
  });
  const app = createApp(db, config);
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  db.close();
});

test("health and seeded catalog endpoints return all 5 categories and 16 products", async () => {
  const jar = new CookieJar();
  const health = await api("/api/health", jar);
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  assert.equal(health.data.products, 16);

  const cats = await api("/api/categories", jar);
  assert.equal(cats.status, 200);
  assert.equal((cats.data.categories as unknown[]).length, 5);

  const prods = await api("/api/products", jar);
  assert.equal(prods.status, 200);
  assert.equal((prods.data.products as unknown[]).length, 16);
});

test("SQL injection attempt in search query returns safely without error", async () => {
  const jar = new CookieJar();
  const res = await api("/api/products?q=' OR 1=1 --; DROP TABLE products;", jar);
  assert.equal(res.status, 200);
  assert.equal((res.data.products as unknown[]).length, 0);
});

test("demo user login (demo@example.com / demo@12345), cart merge, checkout, and order isolation", async () => {
  const jar = new CookieJar();

  // Add item as guest first
  const prodsRes = await api("/api/products?bogo=true", jar);
  const firstProd = (prodsRes.data.products as Array<{ id: number; slug: string; variants: Array<{ id: number; stock: number }> }>)[0]!;
  const addRes = await api("/api/cart/items", jar, {
    method: "POST",
    body: JSON.stringify({
      productId: firstProd.id,
      variantId: firstProd.variants[0]!.id,
      quantity: 2,
      giftWrap: true,
    }),
  });
  assert.equal(addRes.status, 201);
  const summary = addRes.data.summary as { bogoDiscountInr: number; giftWrapInr: number };
  assert.ok(summary.bogoDiscountInr > 0, "Expected automatic 50% off 2nd item discount");
  assert.equal(summary.giftWrapInr, 78);

  // Wrong password rejected
  const badLogin = await api("/api/auth/login", jar, {
    method: "POST",
    body: JSON.stringify({ email: "demo@example.com", password: "wrongpassword" }),
  });
  assert.equal(badLogin.status, 401);

  // Demo login succeeds and retains merged cart
  const login = await api("/api/auth/login", jar, {
    method: "POST",
    body: JSON.stringify({ email: "demo@example.com", password: "demo@12345" }),
  });
  assert.equal(login.status, 200);
  assert.equal((login.data.user as { email: string }).email, "demo@example.com");

  const cartAfterLogin = await api("/api/cart", jar);
  assert.equal((cartAfterLogin.data.items as unknown[]).length, 1);

  // Place atomic order
  const orderRes = await api("/api/orders", jar, {
    method: "POST",
    body: JSON.stringify({
      email: "demo@example.com",
      customerName: "Demo Customer",
      phone: "9820145678",
      addressLine1: "402 Studio Road",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400013",
      promoCode: "KINETA10",
      paymentMethod: "upi",
    }),
  });
  assert.equal(orderRes.status, 201);
  const order = orderRes.data.order as { orderNumber: string; totalInr: number };
  assert.ok(order.orderNumber.startsWith("KNT-"));
  assert.ok(order.totalInr > 0);

  // Cart cleared after order
  const emptyCart = await api("/api/cart", jar);
  assert.equal((emptyCart.data.items as unknown[]).length, 0);

  // Another user cannot view demo user's orders
  const otherJar = new CookieJar();
  const unauthOrders = await api("/api/orders", otherJar);
  assert.equal(unauthOrders.status, 401);

  const regOther = await api("/api/auth/register", otherJar, {
    method: "POST",
    body: JSON.stringify({
      name: "Other User",
      email: "other@example.com",
      password: "Password@123",
    }),
  });
  assert.equal(regOther.status, 201);
  const otherOrders = await api("/api/orders", otherJar);
  assert.equal((otherOrders.data.orders as unknown[]).length, 0);

  // Customer cannot call admin endpoint
  const adminAttempt = await api("/api/admin/overview", jar);
  assert.equal(adminAttempt.status, 403);
});
