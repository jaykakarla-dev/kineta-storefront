import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import type { DatabaseSync } from "node:sqlite";

import type { AppConfig } from "./config.js";
import { initializeSchema } from "./db/schema.js";
import { seedDatabase } from "./db/seed.js";
import { createAuthMiddleware } from "./middleware/auth.js";
import { createAdminRouter } from "./routes/admin.js";
import { createAuthRouter } from "./routes/auth.js";
import { createCartRouter } from "./routes/cart.js";
import { createCatalogRouter } from "./routes/catalog.js";
import { createEngagementRouter } from "./routes/newsletter.js";
import { createOrdersRouter } from "./routes/orders.js";
import { createReviewsRouter } from "./routes/reviews.js";
import { createWishlistRouter } from "./routes/wishlist.js";

export function createApp(db: DatabaseSync, config: AppConfig) {
  initializeSchema(db);
  seedDatabase(db, config.isProduction);

  const app = express();
  app.disable("x-powered-by");

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not permitted by CORS"));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: "256kb" }));
  app.use(cookieParser());

  const { attachContext, requireAuth, requireAdmin } = createAuthMiddleware(
    db,
    config.sessionSecret,
    config.isProduction,
  );
  app.use(attachContext);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many auth attempts. Please wait a moment and try again." },
  });

  app.get("/api/health", (_req, res) => {
    const counts = db
      .prepare("SELECT COUNT(*) AS products FROM products")
      .get() as { products: number };
    res.json({
      ok: true,
      service: "kineta-api",
      products: counts.products,
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authLimiter, createAuthRouter(db, config.sessionSecret, config.isProduction, requireAuth));
  app.use("/api", createCatalogRouter(db));
  app.use("/api/cart", createCartRouter(db));
  app.use("/api/wishlist", createWishlistRouter(db, requireAuth));
  app.use("/api/orders", createOrdersRouter(db, requireAuth));
  app.use("/api/products", createReviewsRouter(db, requireAuth));
  app.use("/api", createEngagementRouter(db));
  app.use("/api/admin", createAdminRouter(db, requireAdmin));

  app.use((_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : "Unexpected server error";
    if (message.includes("CORS")) {
      res.status(403).json({ error: message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
