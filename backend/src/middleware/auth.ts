import type { Request, Response, NextFunction } from "express";
import type { DatabaseSync } from "node:sqlite";

import { generateToken, hashToken, signValue, verifySignedValue } from "../utils/crypto.js";

export const SESSION_COOKIE_NAME = "kineta_session";
export const GUEST_COOKIE_NAME = "kineta_guest";

export interface AuthenticatedUser {
  readonly id: number;
  readonly email: string;
  readonly name: string;
  readonly role: "customer" | "admin";
  readonly phone: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
      ownerKey?: string;
    }
  }
}

export function createAuthMiddleware(
  db: DatabaseSync,
  sessionSecret: string,
  isProduction: boolean,
) {
  const selectSession = db.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.phone, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `);
  const deleteExpired = db.prepare("DELETE FROM sessions WHERE token_hash = ?");

  const attachContext = (req: Request, res: Response, next: NextFunction): void => {
    const rawSignedSession = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof rawSignedSession === "string" && rawSignedSession.length > 0) {
      const token = verifySignedValue(rawSignedSession, sessionSecret);
      if (token) {
        const tokenHash = hashToken(token);
        const row = selectSession.get(tokenHash) as
          | {
              id: number;
              email: string;
              name: string;
              role: "customer" | "admin";
              phone: string;
              expires_at: string;
            }
          | undefined;
        if (row) {
          if (new Date(row.expires_at).getTime() > Date.now()) {
            req.authUser = {
              id: row.id,
              email: row.email,
              name: row.name,
              role: row.role,
              phone: row.phone ?? "",
            };
            req.ownerKey = `user:${row.id}`;
          } else {
            deleteExpired.run(tokenHash);
          }
        }
      }
    }

    if (!req.ownerKey) {
      const rawGuest = req.cookies?.[GUEST_COOKIE_NAME];
      let guestId =
        typeof rawGuest === "string" ? verifySignedValue(rawGuest, sessionSecret) : null;
      if (!guestId) {
        guestId = generateToken().slice(0, 24);
        res.cookie(GUEST_COOKIE_NAME, signValue(guestId, sessionSecret), {
          httpOnly: true,
          sameSite: "lax",
          secure: isProduction,
          maxAge: 30 * 24 * 60 * 60 * 1000,
          path: "/",
        });
      }
      req.ownerKey = `guest:${guestId}`;
    }

    next();
  };

  const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    next();
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (req.authUser.role !== "admin") {
      res.status(403).json({ error: "Administrator access required" });
      return;
    }
    next();
  };

  return { attachContext, requireAuth, requireAdmin };
}
