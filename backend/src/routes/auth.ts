import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import {
  SESSION_COOKIE_NAME,
  type AuthenticatedUser,
} from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  generateToken,
  hashPassword,
  hashToken,
  signValue,
  verifyPassword,
} from "../utils/crypto.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128),
  phone: z.string().trim().max(24).optional().default(""),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(1, "Password is required").max(128),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(24).optional().default(""),
});

export function mergeGuestCartToUser(
  db: DatabaseSync,
  guestOwnerKey: string | undefined,
  userId: number,
): void {
  if (!guestOwnerKey || !guestOwnerKey.startsWith("guest:")) return;
  const userOwnerKey = `user:${userId}`;
  const guestRows = db
    .prepare(
      "SELECT id, product_id, variant_id, quantity, gift_wrap FROM cart_items WHERE owner_key = ?",
    )
    .all(guestOwnerKey) as Array<{
    id: number;
    product_id: number;
    variant_id: number;
    quantity: number;
    gift_wrap: number;
  }>;
  if (guestRows.length === 0) return;

  const findExisting = db.prepare(
    "SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND variant_id = ? AND gift_wrap = ?",
  );
  const updateQty = db.prepare(
    "UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?",
  );
  const assignOwner = db.prepare(
    "UPDATE cart_items SET owner_key = ?, updated_at = datetime('now') WHERE id = ?",
  );
  const removeGuestRow = db.prepare("DELETE FROM cart_items WHERE id = ?");

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const item of guestRows) {
      const existing = findExisting.get(
        userOwnerKey,
        item.product_id,
        item.variant_id,
        item.gift_wrap,
      ) as { id: number; quantity: number } | undefined;
      if (existing) {
        updateQty.run(Math.min(20, existing.quantity + item.quantity), existing.id);
        removeGuestRow.run(item.id);
      } else {
        assignOwner.run(userOwnerKey, item.id);
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function createAuthRouter(
  db: DatabaseSync,
  sessionSecret: string,
  isProduction: boolean,
  requireAuth: ReturnType<typeof import("../middleware/auth.js").createAuthMiddleware>["requireAuth"],
): Router {
  const router = Router();
  const findUserByEmail = db.prepare(
    "SELECT id, email, name, password_hash, role, phone FROM users WHERE email = ?",
  );
  const insertUser = db.prepare(
    "INSERT INTO users (email, name, password_hash, role, phone) VALUES (?, ?, ?, 'customer', ?)",
  );
  const insertSession = db.prepare(
    "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
  );
  const deleteSession = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
  const updateProfileStmt = db.prepare(
    "UPDATE users SET name = ?, phone = ? WHERE id = ?",
  );

  const issueSession = (res: import("express").Response, userId: number): void => {
    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    insertSession.run(userId, hashToken(rawToken), expiresAt);
    res.cookie(SESSION_COOKIE_NAME, signValue(rawToken, sessionSecret), {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });
  };

  router.get("/me", (req, res) => {
    res.json({ user: req.authUser ?? null });
  });

  router.post("/register", validateBody(registerSchema), (req, res) => {
    const { name, email, password, phone } = req.body as z.infer<typeof registerSchema>;
    const normalizedEmail = email.toLowerCase();
    const existing = findUserByEmail.get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = insertUser.run(normalizedEmail, name, passwordHash, phone);
    const userId = Number(result.lastInsertRowid);

    mergeGuestCartToUser(db, req.ownerKey, userId);
    issueSession(res, userId);

    const user: AuthenticatedUser = {
      id: userId,
      email: normalizedEmail,
      name,
      role: "customer",
      phone,
    };
    res.status(201).json({ user });
  });

  router.post("/login", validateBody(loginSchema), (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const row = findUserByEmail.get(email.toLowerCase()) as
      | {
          id: number;
          email: string;
          name: string;
          password_hash: string;
          role: "customer" | "admin";
          phone: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    mergeGuestCartToUser(db, req.ownerKey, row.id);
    issueSession(res, row.id);

    res.json({
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        phone: row.phone ?? "",
      },
    });
  });

  router.post("/logout", (req, res) => {
    const signed = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof signed === "string") {
      const dot = signed.lastIndexOf(".");
      if (dot > 0) {
        deleteSession.run(hashToken(signed.slice(0, dot)));
      }
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    res.json({ ok: true });
  });

  router.patch("/profile", requireAuth, validateBody(profileSchema), (req, res) => {
    const user = req.authUser!;
    const { name, phone } = req.body as z.infer<typeof profileSchema>;
    updateProfileStmt.run(name, phone, user.id);
    res.json({
      user: {
        ...user,
        name,
        phone,
      },
    });
  });

  return router;
}
