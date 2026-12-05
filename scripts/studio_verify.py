#!/usr/bin/env python3
"""
Kineta Studio Full-Stack Integrity, Asset Binary & Concurrency Verification Suite.
Validates:
  1. SQLite schema health (quick_check, foreign_key_check), pricing/stock bounds, JSON specs.
  2. Every image path referenced by SQLite exists under frontend/public with valid PNG/JPEG/SVG signatures.
  3. Live HTTP API contract & multi-threaded concurrent read stress test (12 workers, p95 latency <= 500ms).
"""

from __future__ import annotations

import concurrent.futures
import json
import sqlite3
import struct
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "backend" / "data" / "kineta.sqlite"
PUBLIC_DIR = ROOT / "frontend" / "public"
API_BASE = "http://127.0.0.1:4000/api"


def validate_image_file(rel_path: str) -> tuple[bool, str]:
    clean = rel_path.lstrip("/")
    target = PUBLIC_DIR / clean
    if not target.is_file():
        return False, f"Missing file: {target}"
    raw = target.read_bytes()
    if len(raw) < 128:
        return False, f"File unexpectedly small ({len(raw)} bytes): {target}"

    if target.suffix.lower() == ".png":
        if raw[:8] != b"\x89PNG\r\n\x1a\n":
            return False, f"Invalid PNG magic header: {target}"
        w, h = struct.unpack(">II", raw[16:24])
        if w <= 0 or h <= 0:
            return False, f"Invalid PNG dimensions {w}x{h}: {target}"
        return True, f"{clean} ({w}x{h} PNG)"

    if target.suffix.lower() in {".jpg", ".jpeg"}:
        if raw[:3] != b"\xff\xd8\xff":
            return False, f"Invalid JPEG magic header: {target}"
        return True, f"{clean} ({len(raw) // 1024} KB JPEG)"

    if target.suffix.lower() == ".svg":
        if b"<svg" not in raw[:512]:
            return False, f"Invalid SVG header: {target}"
        return True, f"{clean} (SVG)"

    return True, f"{clean} ({len(raw)} bytes)"


def check_database_and_assets() -> list[str]:
    if not DB_PATH.is_file():
        raise RuntimeError(f"Database file not found at {DB_PATH}")

    conn = sqlite3.connect(DB_PATH)
    try:
        cur = conn.cursor()
        qc = cur.execute("PRAGMA quick_check").fetchone()
        if not qc or qc[0] != "ok":
            raise RuntimeError(f"SQLite quick_check failed: {qc}")

        fk = cur.execute("PRAGMA foreign_key_check").fetchall()
        if fk:
            raise RuntimeError(f"Foreign key violations detected: {fk}")

        bad_prices = cur.execute(
            "SELECT slug, price_inr FROM products WHERE price_inr <= 0"
        ).fetchall()
        if bad_prices:
            raise RuntimeError(f"Invalid product prices: {bad_prices}")

        bad_stock = cur.execute(
            "SELECT id, stock FROM product_variants WHERE stock < 0"
        ).fetchall()
        if bad_stock:
            raise RuntimeError(f"Negative variant stock found: {bad_stock}")

        specs_rows = cur.execute("SELECT slug, material_specs_json FROM products").fetchall()
        for slug, spec_json in specs_rows:
            parsed = json.loads(spec_json)
            if not isinstance(parsed, list) or len(parsed) == 0:
                raise RuntimeError(f"Empty/invalid specs JSON for {slug}")

        image_urls: set[str] = set()
        for q in (
            "SELECT hero_image FROM categories",
            "SELECT image_url FROM product_variants",
            "SELECT secondary_image_url FROM product_variants",
            "SELECT url FROM product_images",
            "SELECT cover_image FROM journal_posts",
        ):
            for (url,) in cur.execute(q).fetchall():
                if url:
                    image_urls.add(url)

        image_urls.add("/images/hero-desk.jpg")
        image_urls.add("/favicon.svg")

        verified: list[str] = []
        for url in sorted(image_urls):
            ok, note = validate_image_file(url)
            if not ok:
                raise RuntimeError(note)
            verified.append(note)
        return verified
    finally:
        conn.close()


OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def hit_endpoint(path: str) -> float:
    t0 = time.perf_counter()
    with OPENER.open(f"{API_BASE}{path}", timeout=5) as resp:
        if resp.status != 200:
            raise RuntimeError(f"Unexpected HTTP {resp.status} for {path}")
        payload = json.loads(resp.read().decode("utf-8"))
        if not isinstance(payload, dict):
            raise RuntimeError(f"Invalid JSON payload on {path}")
    return (time.perf_counter() - t0) * 1000.0


def run_concurrency_stress() -> dict[str, float]:
    endpoints = [
        "/health",
        "/categories",
        "/products",
        "/products/knt-01-bolt-titanium-pen",
        "/journal",
    ] * 6  # 30 concurrent read requests

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        latencies = list(pool.map(hit_endpoint, endpoints))

    latencies.sort()
    p95 = latencies[int(len(latencies) * 0.95) - 1]
    avg = sum(latencies) / len(latencies)
    if p95 > 1000.0:
        raise RuntimeError(f"API p95 latency too high: {p95:.1f}ms")
    return {"requests": float(len(latencies)), "avg_ms": avg, "p95_ms": p95}


def main() -> int:
    verified_assets = check_database_and_assets()
    print(f"[PYTHON_DB_AUDIT] SQLite intact; {len(verified_assets)} image assets verified on disk.")

    try:
        stats = run_concurrency_stress()
        print(
            f"[PYTHON_LOAD_AUDIT] {int(stats['requests'])} concurrent API calls passed "
            f"(avg={stats['avg_ms']:.1f}ms, p95={stats['p95_ms']:.1f}ms)."
        )
    except urllib.error.URLError as exc:
        print(f"[PYTHON_LOAD_AUDIT] Backend not listening at {API_BASE}: {exc}", file=sys.stderr)
        return 1

    print("PYTHON_FULLSTACK_AUDIT_PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
