import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly dbPath: string;
  readonly allowedOrigins: readonly string[];
  readonly sessionSecret: string;
  readonly isProduction: boolean;
}

const parseOrigins = (raw: string | undefined): readonly string[] => {
  if (!raw || raw.trim().length === 0) {
    return [
      "http://127.0.0.1:5174",
      "http://localhost:5174",
      "http://127.0.0.1:4175",
      "http://localhost:4175",
    ];
  }
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const portRaw = Number(env.PORT ?? 4000);
  const port = Number.isInteger(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : 4000;
  const host = env.HOST?.trim() || "127.0.0.1";
  const dbPath = env.DB_PATH?.trim() || resolve(process.cwd(), "data", "kineta.sqlite");
  const isProduction = env.NODE_ENV === "production";
  if (isProduction && (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)) {
    throw new Error("Set SESSION_SECRET to at least 32 characters in production.");
  }
  const sessionSecret =
    env.SESSION_SECRET && env.SESSION_SECRET.length >= 32
      ? env.SESSION_SECRET
      : randomBytes(32).toString("hex");

  return {
    port,
    host,
    dbPath,
    allowedOrigins: parseOrigins(env.FRONTEND_ORIGIN),
    sessionSecret,
    isProduction,
  };
}
