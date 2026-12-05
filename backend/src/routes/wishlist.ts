import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";
import { hydrateProducts } from "./catalog.js";

const toggleSchema = z.object({
  productId: z.number().int().positive(),
});

export function createWishlistRouter(
  db: DatabaseSync,
  requireAuth: ReturnType<typeof import("../middleware/auth.js").createAuthMiddleware>["requireAuth"],
): Router {
  const router = Router();

  router.get("/", requireAuth, (req, res) => {
    const rows = db
      .prepare(
        `SELECT p.*, c.slug AS category_slug, c.name AS category_name
         FROM wishlist_items w
         JOIN products p ON p.id = w.product_id
         JOIN categories c ON c.id = p.category_id
         WHERE w.user_id = ?
         ORDER BY w.id DESC`,
      )
      .all(req.authUser!.id) as unknown as Parameters<typeof hydrateProducts>[1];

    res.json({
      items: hydrateProducts(db, rows),
      productIds: rows.map((r) => r.id),
    });
  });

  router.post("/toggle", requireAuth, validateBody(toggleSchema), (req, res) => {
    const { productId } = req.body as z.infer<typeof toggleSchema>;
    const userId = req.authUser!.id;
    const existsProduct = db
      .prepare("SELECT id FROM products WHERE id = ?")
      .get(productId);
    if (!existsProduct) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const existing = db
      .prepare("SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?")
      .get(userId, productId) as { id: number } | undefined;

    let saved = false;
    if (existing) {
      db.prepare("DELETE FROM wishlist_items WHERE id = ?").run(existing.id);
    } else {
      db.prepare(
        "INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)",
      ).run(userId, productId);
      saved = true;
    }

    const ids = (
      db
        .prepare("SELECT product_id FROM wishlist_items WHERE user_id = ?")
        .all(userId) as Array<{ product_id: number }>
    ).map((r) => r.product_id);

    res.json({ saved, productIds: ids });
  });

  return router;
}
