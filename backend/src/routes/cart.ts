import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";

const addCartSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
  giftWrap: z.boolean().optional().default(false),
});

const updateCartSchema = z.object({
  quantity: z.number().int().min(0).max(20).optional(),
  giftWrap: z.boolean().optional(),
});

const promoSchema = z.object({
  code: z.string().trim().min(1).max(40),
});

export interface CartRecord {
  id: number;
  productId: number;
  productSlug: string;
  productTitle: string;
  variantId: number;
  variantName: string;
  colorHex: string;
  imageUrl: string;
  unitPriceInr: number;
  quantity: number;
  giftWrap: boolean;
  stock: number;
  isBogoEligible: boolean;
  lineTotalInr: number;
}

export function computeCartPricing(
  items: CartRecord[],
  promoCodeRaw = "",
): {
  subtotalInr: number;
  bogoDiscountInr: number;
  promoDiscountInr: number;
  discountInr: number;
  giftWrapInr: number;
  shippingInr: number;
  totalInr: number;
  itemCount: number;
  freeShippingThresholdInr: number;
  freeGiftTier1ThresholdInr: number;
  freeGiftTier2ThresholdInr: number;
  freeGiftUnlocked: string;
  appliedPromoCode: string;
} {
  const subtotalInr = items.reduce((sum, item) => sum + item.lineTotalInr, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Automatic 50% off every 2nd BOGO-eligible unit (lowest priced eligible units discounted first)
  const bogoUnitPrices: number[] = [];
  for (const item of items) {
    if (item.isBogoEligible) {
      for (let i = 0; i < item.quantity; i++) {
        bogoUnitPrices.push(item.unitPriceInr);
      }
    }
  }
  bogoUnitPrices.sort((a, b) => a - b);
  const discountedCount = Math.floor(bogoUnitPrices.length / 2);
  let bogoDiscountInr = 0;
  for (let i = 0; i < discountedCount; i++) {
    bogoDiscountInr += Math.floor((bogoUnitPrices[i] ?? 0) * 0.5);
  }

  const code = promoCodeRaw.trim().toUpperCase();
  let promoDiscountInr = 0;
  let appliedPromoCode = "";
  const afterBogo = Math.max(0, subtotalInr - bogoDiscountInr);
  if (code === "KINETA10" && afterBogo > 0) {
    promoDiscountInr = Math.floor(afterBogo * 0.1);
    appliedPromoCode = "KINETA10";
  } else if (code === "WELCOME200" && afterBogo >= 999) {
    promoDiscountInr = 200;
    appliedPromoCode = "WELCOME200";
  }

  const discountInr = Math.min(subtotalInr, bogoDiscountInr + promoDiscountInr);
  const giftWrapInr = items.reduce(
    (sum, item) => sum + (item.giftWrap ? 39 * item.quantity : 0),
    0,
  );

  const freeShippingThresholdInr = 1499;
  const shippingInr =
    items.length === 0 ? 0 : subtotalInr - discountInr >= freeShippingThresholdInr ? 0 : 99;

  const freeGiftTier1ThresholdInr = 1999;
  const freeGiftTier2ThresholdInr = 3000;
  const netMerchandise = subtotalInr - discountInr;
  const freeGiftUnlocked =
    netMerchandise >= freeGiftTier2ThresholdInr
      ? "Free Machined Cable Anchor + Travel Sleeve"
      : netMerchandise >= freeGiftTier1ThresholdInr
        ? "Free Braided USB-C Desk Cable"
        : "";

  const totalInr = Math.max(0, subtotalInr - discountInr + giftWrapInr + shippingInr);

  return {
    subtotalInr,
    bogoDiscountInr,
    promoDiscountInr,
    discountInr,
    giftWrapInr,
    shippingInr,
    totalInr,
    itemCount,
    freeShippingThresholdInr,
    freeGiftTier1ThresholdInr,
    freeGiftTier2ThresholdInr,
    freeGiftUnlocked,
    appliedPromoCode,
  };
}

export function loadCartForOwner(
  db: DatabaseSync,
  ownerKey: string,
  promoCode = "",
) {
  const rows = db
    .prepare(
      `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity, ci.gift_wrap,
              p.slug AS product_slug, p.title AS product_title, p.price_inr, p.is_bogo_eligible,
              pv.name AS variant_name, pv.color_hex, pv.image_url, pv.stock, pv.price_delta_inr
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN product_variants pv ON pv.id = ci.variant_id
       WHERE ci.owner_key = ?
       ORDER BY ci.id ASC`,
    )
    .all(ownerKey) as Array<{
    id: number;
    product_id: number;
    variant_id: number;
    quantity: number;
    gift_wrap: number;
    product_slug: string;
    product_title: string;
    price_inr: number;
    is_bogo_eligible: number;
    variant_name: string;
    color_hex: string;
    image_url: string;
    stock: number;
    price_delta_inr: number;
  }>;

  const items: CartRecord[] = rows.map((r) => {
    const unitPriceInr = r.price_inr + r.price_delta_inr;
    return {
      id: r.id,
      productId: r.product_id,
      productSlug: r.product_slug,
      productTitle: r.product_title,
      variantId: r.variant_id,
      variantName: r.variant_name,
      colorHex: r.color_hex,
      imageUrl: r.image_url,
      unitPriceInr,
      quantity: r.quantity,
      giftWrap: r.gift_wrap === 1,
      stock: r.stock,
      isBogoEligible: r.is_bogo_eligible === 1,
      lineTotalInr: unitPriceInr * r.quantity,
    };
  });

  return {
    items,
    summary: computeCartPricing(items, promoCode),
  };
}

export function createCartRouter(db: DatabaseSync): Router {
  const router = Router();

  const findVariant = db.prepare(
    "SELECT id, product_id, stock FROM product_variants WHERE id = ? AND product_id = ?",
  );
  const findCartItem = db.prepare(
    "SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND variant_id = ? AND gift_wrap = ?",
  );
  const insertCartItem = db.prepare(
    "INSERT INTO cart_items (owner_key, product_id, variant_id, quantity, gift_wrap) VALUES (?, ?, ?, ?, ?)",
  );
  const updateCartQty = db.prepare(
    "UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?",
  );

  router.get("/", (req, res) => {
    const promo = typeof req.query.promo === "string" ? req.query.promo : "";
    res.json(loadCartForOwner(db, req.ownerKey!, promo));
  });

  router.post("/items", validateBody(addCartSchema), (req, res) => {
    const { productId, variantId, quantity, giftWrap } = req.body as z.infer<
      typeof addCartSchema
    >;
    const ownerKey = req.ownerKey!;
    const variant = findVariant.get(variantId, productId) as
      | { id: number; product_id: number; stock: number }
      | undefined;

    if (!variant) {
      res.status(404).json({ error: "Selected product variant not found" });
      return;
    }

    const giftFlag = giftWrap ? 1 : 0;
    const existing = findCartItem.get(ownerKey, productId, variantId, giftFlag) as
      | { id: number; quantity: number }
      | undefined;
    const desiredQty = (existing?.quantity ?? 0) + quantity;
    if (desiredQty > 20) {
      res.status(400).json({ error: "Maximum 20 units per item allowed" });
      return;
    }
    if (desiredQty > variant.stock) {
      res.status(409).json({
        error: `Only ${variant.stock} units left in stock for this finish`,
      });
      return;
    }

    if (existing) {
      updateCartQty.run(desiredQty, existing.id);
    } else {
      insertCartItem.run(ownerKey, productId, variantId, desiredQty, giftFlag);
    }

    res.status(201).json(loadCartForOwner(db, ownerKey));
  });

  router.patch("/items/:id", validateBody(updateCartSchema), (req, res) => {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).json({ error: "Invalid cart item id" });
      return;
    }
    const ownerKey = req.ownerKey!;
    const existing = db
      .prepare(
        `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity, ci.gift_wrap, pv.stock
         FROM cart_items ci
         JOIN product_variants pv ON pv.id = ci.variant_id
         WHERE ci.id = ? AND ci.owner_key = ?`,
      )
      .get(itemId, ownerKey) as
      | {
          id: number;
          product_id: number;
          variant_id: number;
          quantity: number;
          gift_wrap: number;
          stock: number;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: "Cart item not found" });
      return;
    }

    const { quantity, giftWrap } = req.body as z.infer<typeof updateCartSchema>;
    const nextQty = quantity ?? existing.quantity;
    if (nextQty === 0) {
      db.prepare("DELETE FROM cart_items WHERE id = ? AND owner_key = ?").run(
        itemId,
        ownerKey,
      );
      res.json(loadCartForOwner(db, ownerKey));
      return;
    }

    if (nextQty > existing.stock) {
      res.status(409).json({
        error: `Only ${existing.stock} units left in stock for this finish`,
      });
      return;
    }

    const nextGift = giftWrap === undefined ? existing.gift_wrap : giftWrap ? 1 : 0;
    if (nextGift !== existing.gift_wrap) {
      const collision = findCartItem.get(
        ownerKey,
        existing.product_id,
        existing.variant_id,
        nextGift,
      ) as { id: number; quantity: number } | undefined;
      if (collision) {
        const merged = Math.min(20, collision.quantity + nextQty);
        if (merged > existing.stock) {
          res.status(409).json({ error: `Only ${existing.stock} units left in stock` });
          return;
        }
        db.exec("BEGIN IMMEDIATE");
        try {
          updateCartQty.run(merged, collision.id);
          db.prepare("DELETE FROM cart_items WHERE id = ? AND owner_key = ?").run(
            itemId,
            ownerKey,
          );
          db.exec("COMMIT");
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
        res.json(loadCartForOwner(db, ownerKey));
        return;
      }
    }

    db.prepare(
      "UPDATE cart_items SET quantity = ?, gift_wrap = ?, updated_at = datetime('now') WHERE id = ? AND owner_key = ?",
    ).run(nextQty, nextGift, itemId, ownerKey);

    res.json(loadCartForOwner(db, ownerKey));
  });

  router.delete("/items/:id", (req, res) => {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).json({ error: "Invalid cart item id" });
      return;
    }
    db.prepare("DELETE FROM cart_items WHERE id = ? AND owner_key = ?").run(
      itemId,
      req.ownerKey!,
    );
    res.json(loadCartForOwner(db, req.ownerKey!));
  });

  router.post("/promo", validateBody(promoSchema), (req, res) => {
    const { code } = req.body as z.infer<typeof promoSchema>;
    const normalized = code.trim().toUpperCase();
    if (normalized !== "KINETA10" && normalized !== "WELCOME200") {
      res.status(400).json({
        error: "Invalid code. Try KINETA10 (10% off) or WELCOME200 (₹200 off orders ₹999+)",
      });
      return;
    }
    const cart = loadCartForOwner(db, req.ownerKey!, normalized);
    if (normalized === "WELCOME200" && cart.summary.promoDiscountInr === 0) {
      res.status(400).json({ error: "WELCOME200 requires a subtotal of at least ₹999" });
      return;
    }
    res.json(cart);
  });

  return router;
}
