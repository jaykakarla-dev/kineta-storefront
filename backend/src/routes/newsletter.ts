import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

import { validateBody } from "../middleware/validate.js";

const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
});

const inquirySchema = z.object({
  kind: z.enum(["collaborate", "popups", "gifting", "partners", "careers"]),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  company: z.string().trim().max(120).optional().default(""),
  message: z.string().trim().min(10).max(1500),
});

export function createEngagementRouter(db: DatabaseSync): Router {
  const router = Router();

  router.post("/newsletter", validateBody(newsletterSchema), (req, res) => {
    const { email } = req.body as z.infer<typeof newsletterSchema>;
    const normalized = email.toLowerCase();
    const resInsert = db
      .prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)")
      .run(normalized);
    res.status(resInsert.changes > 0 ? 201 : 200).json({
      ok: true,
      alreadySubscribed: resInsert.changes === 0,
      message:
        resInsert.changes > 0
          ? "Subscribed! Use code KINETA10 for 10% off your first order."
          : "You are already on the Kineta Dispatch list.",
    });
  });

  router.post("/inquiries", validateBody(inquirySchema), (req, res) => {
    const { kind, name, email, company, message } = req.body as z.infer<
      typeof inquirySchema
    >;
    const resInsert = db
      .prepare(
        "INSERT INTO inquiries (kind, name, email, company, message) VALUES (?, ?, ?, ?, ?)",
      )
      .run(kind, name, email.toLowerCase(), company, message);
    res.status(201).json({
      ok: true,
      id: Number(resInsert.lastInsertRowid),
      message: "Inquiry received. Our studio team will respond within 2 business days.",
    });
  });

  return router;
}
