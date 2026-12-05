import { randomInt } from "node:crypto";
import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";
import { computeCartPricing, loadCartForOwner } from "./cart.js";

const createOrderSchema = z.object({
  email: z.string().trim().email("Valid email required").max(160),
  customerName: z.string().trim().min(2, "Full name required").max(100),
  phone: z.string().trim().min(7, "Phone number required").max(20),
  addressLine1: z.string().trim().min(5, "Street address required").max(200),
  addressLine2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(2, "City required").max(80),
  state: z.string().trim().min(2, "State required").max(80),
  postalCode: z.string().trim().min(4, "Postal code required").max(16),
  promoCode: z.string().trim().max(40).optional().default(""),
  paymentMethod: z.enum(["card", "upi", "cod"]).default("card"),
});

export function createOrdersRouter(
  db: DatabaseSync,
  requireAuth: ReturnType<typeof import("../middleware/auth.js").createAuthMiddleware>["requireAuth"],
): Router {
  const router = Router();

  const attachOrderItems = (orderIds: number[]) => {
    if (orderIds.length === 0) return new Map<number, unknown[]>();
    const placeholders = orderIds.map(() => "?").join(",");
    const rows = db
      .prepare(
        `SELECT id, order_id, product_id, variant_id, product_title, variant_name, image_url, unit_price_inr, quantity, gift_wrap
         FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
      )
      .all(...orderIds) as Array<{
      id: number;
      order_id: number;
      product_id: number | null;
      variant_id: number | null;
      product_title: string;
      variant_name: string;
      image_url: string;
      unit_price_inr: number;
      quantity: number;
      gift_wrap: number;
    }>;

    const map = new Map<number, unknown[]>();
    for (const r of rows) {
      const list = map.get(r.order_id) ?? [];
      list.push({
        id: r.id,
        productId: r.product_id,
        variantId: r.variant_id,
        productTitle: r.product_title,
        variantName: r.variant_name,
        imageUrl: r.image_url,
        unitPriceInr: r.unit_price_inr,
        quantity: r.quantity,
        giftWrap: r.gift_wrap === 1,
      });
      map.set(r.order_id, list);
    }
    return map;
  };

  router.post("/", validateBody(createOrderSchema), (req, res) => {
    const payload = req.body as z.infer<typeof createOrderSchema>;
    const ownerKey = req.ownerKey!;

    const { items } = loadCartForOwner(db, ownerKey, payload.promoCode);
    if (items.length === 0) {
      res.status(400).json({ error: "Your cart is empty" });
      return;
    }

    const pricing = computeCartPricing(items, payload.promoCode);
    const orderNumber = `KNT-${new Date().getFullYear()}-${randomInt(100000, 999999)}`;

    const decrementStock = db.prepare(
      "UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?",
    );
    const insertOrder = db.prepare(
      `INSERT INTO orders (
        order_number, user_id, email, customer_name, phone, address_line1, address_line2,
        city, state, postal_code, promo_code, subtotal_inr, discount_inr, gift_wrap_inr,
        shipping_inr, total_inr, free_gift_title, status, payment_method
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
    );
    const insertItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_title, variant_name, image_url, unit_price_inr, quantity, gift_wrap
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const clearCart = db.prepare("DELETE FROM cart_items WHERE owner_key = ?");

    db.exec("BEGIN IMMEDIATE");
    let orderId = 0;
    try {
      for (const item of items) {
        const resUpdate = decrementStock.run(item.quantity, item.variantId, item.quantity);
        if (resUpdate.changes !== 1) {
          throw new Error(`INSUFFICIENT_STOCK:${item.productTitle} (${item.variantName})`);
        }
      }

      const orderResult = insertOrder.run(
        orderNumber,
        req.authUser?.id ?? null,
        payload.email.toLowerCase(),
        payload.customerName,
        payload.phone,
        payload.addressLine1,
        payload.addressLine2,
        payload.city,
        payload.state,
        payload.postalCode,
        pricing.appliedPromoCode,
        pricing.subtotalInr,
        pricing.discountInr,
        pricing.giftWrapInr,
        pricing.shippingInr,
        pricing.totalInr,
        pricing.freeGiftUnlocked,
        payload.paymentMethod,
      );
      orderId = Number(orderResult.lastInsertRowid);

      for (const item of items) {
        insertItem.run(
          orderId,
          item.productId,
          item.variantId,
          item.productTitle,
          item.variantName,
          item.imageUrl,
          item.unitPriceInr,
          item.quantity,
          item.giftWrap ? 1 : 0,
        );
      }

      clearCart.run(ownerKey);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      const message = err instanceof Error ? err.message : "Order placement failed";
      if (message.startsWith("INSUFFICIENT_STOCK:")) {
        res.status(409).json({
          error: `Insufficient stock for ${message.slice("INSUFFICIENT_STOCK:".length)}`,
        });
        return;
      }
      throw err;
    }

    const savedOrder = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(orderId) as Record<string, unknown>;
    const itemsMap = attachOrderItems([orderId]);

    res.status(201).json({
      order: {
        id: savedOrder.id,
        orderNumber: savedOrder.order_number,
        email: savedOrder.email,
        customerName: savedOrder.customer_name,
        city: savedOrder.city,
        state: savedOrder.state,
        subtotalInr: savedOrder.subtotal_inr,
        discountInr: savedOrder.discount_inr,
        giftWrapInr: savedOrder.gift_wrap_inr,
        shippingInr: savedOrder.shipping_inr,
        totalInr: savedOrder.total_inr,
        freeGiftTitle: savedOrder.free_gift_title,
        status: savedOrder.status,
        paymentMethod: savedOrder.payment_method,
        createdAt: savedOrder.created_at,
        items: itemsMap.get(orderId) ?? [],
      },
    });
  });

  router.get("/", requireAuth, (req, res) => {
    const rows = db
      .prepare(
        "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50",
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;

    const ids = rows.map((r) => Number(r.id));
    const itemsMap = attachOrderItems(ids);

    res.json({
      orders: rows.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        email: o.email,
        customerName: o.customer_name,
        addressLine1: o.address_line1,
        city: o.city,
        state: o.state,
        postalCode: o.postal_code,
        promoCode: o.promo_code,
        subtotalInr: o.subtotal_inr,
        discountInr: o.discount_inr,
        giftWrapInr: o.gift_wrap_inr,
        shippingInr: o.shipping_inr,
        totalInr: o.total_inr,
        freeGiftTitle: o.free_gift_title,
        status: o.status,
        paymentMethod: o.payment_method,
        createdAt: o.created_at,
        items: itemsMap.get(Number(o.id)) ?? [],
      })),
    });
  });

  router.get("/track/:orderNumber", (req, res) => {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const email =
      typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
    if (!email) {
      res.status(400).json({ error: "Email query parameter is required to track an order" });
      return;
    }

    const row = db
      .prepare(
        "SELECT id, order_number, status, city, state, total_inr, free_gift_title, created_at FROM orders WHERE order_number = ? AND LOWER(email) = ?",
      )
      .get(orderNumber, email) as
      | {
          id: number;
          order_number: string;
          status: string;
          city: string;
          state: string;
          total_inr: number;
          free_gift_title: string;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: "No order found matching that order number and email" });
      return;
    }

    const itemsMap = attachOrderItems([row.id]);
    res.json({
      order: {
        orderNumber: row.order_number,
        status: row.status,
        city: row.city,
        state: row.state,
        totalInr: row.total_inr,
        freeGiftTitle: row.free_gift_title,
        createdAt: row.created_at,
        items: itemsMap.get(row.id) ?? [],
      },
    });
  });

  return router;
}
