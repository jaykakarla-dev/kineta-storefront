import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";

const stockSchema = z.object({
  stock: z.number().int().min(0).max(10000),
});

const orderStatusSchema = z.object({
  status: z.enum(["confirmed", "packed", "shipped", "delivered", "cancelled"]),
});

export function createAdminRouter(
  db: DatabaseSync,
  requireAdmin: ReturnType<typeof import("../middleware/auth.js").createAuthMiddleware>["requireAdmin"],
): Router {
  const router = Router();

  router.use(requireAdmin);

  router.get("/overview", (_req, res) => {
    const totals = db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM products) AS product_count,
           (SELECT COUNT(*) FROM orders) AS order_count,
           (SELECT COALESCE(SUM(total_inr), 0) FROM orders WHERE status != 'cancelled') AS revenue_inr,
           (SELECT COUNT(*) FROM users) AS user_count`,
      )
      .get() as {
      product_count: number;
      order_count: number;
      revenue_inr: number;
      user_count: number;
    };

    const recentOrders = db
      .prepare(
        "SELECT id, order_number, customer_name, email, total_inr, status, created_at FROM orders ORDER BY id DESC LIMIT 15",
      )
      .all();

    res.json({ totals, recentOrders });
  });

  router.patch("/variants/:id/stock", validateBody(stockSchema), (req, res) => {
    const variantId = Number(req.params.id);
    if (!Number.isInteger(variantId) || variantId <= 0) {
      res.status(400).json({ error: "Invalid variant id" });
      return;
    }
    const { stock } = req.body as z.infer<typeof stockSchema>;
    const updated = db
      .prepare("UPDATE product_variants SET stock = ? WHERE id = ?")
      .run(stock, variantId);
    if (updated.changes === 0) {
      res.status(404).json({ error: "Variant not found" });
      return;
    }
    res.json({ ok: true, variantId, stock });
  });

  router.patch("/orders/:id/status", validateBody(orderStatusSchema), (req, res) => {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }
    const { status } = req.body as z.infer<typeof orderStatusSchema>;
    const updated = db
      .prepare("UPDATE orders SET status = ? WHERE id = ?")
      .run(status, orderId);
    if (updated.changes === 0) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json({ ok: true, orderId, status });
  });

  return router;
}
