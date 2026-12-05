import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Title too short").max(120),
  body: z.string().trim().min(8, "Please write at least 8 characters").max(1000),
});

export function createReviewsRouter(
  db: DatabaseSync,
  requireAuth: ReturnType<typeof import("../middleware/auth.js").createAuthMiddleware>["requireAuth"],
): Router {
  const router = Router();

  router.post(
    "/:slug/reviews",
    requireAuth,
    validateBody(reviewSchema),
    (req, res) => {
      const rawSlug = Array.isArray(req.params.slug)
        ? req.params.slug[0]
        : req.params.slug;
      const slug = (rawSlug ?? "").trim();
      const product = db
        .prepare("SELECT id FROM products WHERE slug = ?")
        .get(slug) as { id: number } | undefined;

      if (!product) {
        res.status(404).json({ error: "Product not found" });
        return;
      }

      const user = req.authUser!;
      const { rating, title, body } = req.body as z.infer<typeof reviewSchema>;

      const hasPurchased = db
        .prepare(
          `SELECT 1 FROM orders o
           JOIN order_items oi ON oi.order_id = o.id
           WHERE o.user_id = ? AND oi.product_id = ? AND o.status != 'cancelled'
           LIMIT 1`,
        )
        .get(user.id, product.id);

      let reviewId = 0;
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = db
          .prepare(
            `INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, verified_purchase)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            product.id,
            user.id,
            user.name,
            rating,
            title,
            body,
            hasPurchased ? 1 : 0,
          );
        reviewId = Number(result.lastInsertRowid);

        const stats = db
          .prepare(
            "SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS total FROM reviews WHERE product_id = ?",
          )
          .get(product.id) as { avg_rating: number; total: number };

        db.prepare(
          "UPDATE products SET rating = ?, review_count = ? WHERE id = ?",
        ).run(stats.avg_rating, stats.total, product.id);

        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }

      const created = db
        .prepare(
          "SELECT id, author_name, rating, title, body, verified_purchase, created_at FROM reviews WHERE id = ?",
        )
        .get(reviewId) as {
        id: number;
        author_name: string;
        rating: number;
        title: string;
        body: string;
        verified_purchase: number;
        created_at: string;
      };

      res.status(201).json({
        review: {
          id: created.id,
          authorName: created.author_name,
          rating: created.rating,
          title: created.title,
          body: created.body,
          verifiedPurchase: created.verified_purchase === 1,
          createdAt: created.created_at,
        },
      });
    },
  );

  return router;
}
