import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";

interface ProductRow {
  id: number;
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  category_id: number;
  category_slug: string;
  category_name: string;
  audience: string;
  badge: string;
  why_we_made_it: string;
  description: string;
  material_specs_json: string;
  price_inr: number;
  compare_at_inr: number | null;
  rating: number;
  review_count: number;
  is_featured: number;
  is_new: number;
  is_bogo_eligible: number;
  created_at: string;
}

interface VariantRow {
  id: number;
  product_id: number;
  name: string;
  color_hex: string;
  image_url: string;
  secondary_image_url: string;
  stock: number;
  price_delta_inr: number;
}

interface ImageRow {
  id: number;
  product_id: number;
  url: string;
  alt: string;
  sort_order: number;
}

export function hydrateProducts(db: DatabaseSync, rows: ProductRow[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(",");

  const variants = db
    .prepare(
      `SELECT id, product_id, name, color_hex, image_url, secondary_image_url, stock, price_delta_inr
       FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY id ASC`,
    )
    .all(...ids) as unknown as VariantRow[];

  const images = db
    .prepare(
      `SELECT id, product_id, url, alt, sort_order
       FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`,
    )
    .all(...ids) as unknown as ImageRow[];

  const variantMap = new Map<number, VariantRow[]>();
  for (const v of variants) {
    const list = variantMap.get(v.product_id) ?? [];
    list.push(v);
    variantMap.set(v.product_id, list);
  }

  const imageMap = new Map<number, ImageRow[]>();
  for (const img of images) {
    const list = imageMap.get(img.product_id) ?? [];
    list.push(img);
    imageMap.set(img.product_id, list);
  }

  return rows.map((row) => {
    const pVariants = variantMap.get(row.id) ?? [];
    const pImages = imageMap.get(row.id) ?? [];
    const totalStock = pVariants.reduce((sum, v) => sum + v.stock, 0);
    let specs: Array<{ label: string; value: string }> = [];
    try {
      specs = JSON.parse(row.material_specs_json) as Array<{ label: string; value: string }>;
    } catch {
      specs = [];
    }
    return {
      id: row.id,
      slug: row.slug,
      sku: row.sku,
      title: row.title,
      subtitle: row.subtitle,
      category: {
        id: row.category_id,
        slug: row.category_slug,
        name: row.category_name,
      },
      audience: row.audience,
      badge: row.badge,
      whyWeMadeIt: row.why_we_made_it,
      description: row.description,
      specs,
      priceInr: row.price_inr,
      compareAtInr: row.compare_at_inr,
      rating: row.rating,
      reviewCount: row.review_count,
      isFeatured: row.is_featured === 1,
      isNew: row.is_new === 1,
      isBogoEligible: row.is_bogo_eligible === 1,
      totalStock,
      variants: pVariants.map((v) => ({
        id: v.id,
        name: v.name,
        colorHex: v.color_hex,
        imageUrl: v.image_url,
        secondaryImageUrl: v.secondary_image_url,
        stock: v.stock,
        priceDeltaInr: v.price_delta_inr,
      })),
      images: pImages.map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.alt,
      })),
    };
  });
}

export function createCatalogRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get("/categories", (_req, res) => {
    const rows = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.tagline, c.description, c.hero_image, c.badge, c.sort_order,
                COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC`,
      )
      .all() as Array<{
      id: number;
      slug: string;
      name: string;
      tagline: string;
      description: string;
      hero_image: string;
      badge: string;
      sort_order: number;
      product_count: number;
    }>;

    res.json({
      categories: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        tagline: r.tagline,
        description: r.description,
        heroImage: r.hero_image,
        badge: r.badge,
        productCount: r.product_count,
      })),
    });
  });

  router.get("/products", (req, res) => {
    const where: string[] = ["1 = 1"];
    const params: Array<string | number> = [];

    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    if (category && category !== "all") {
      if (category === "bogo") {
        where.push("p.is_bogo_eligible = 1");
      } else if (category === "new") {
        where.push("p.is_new = 1");
      } else {
        where.push("c.slug = ?");
        params.push(category);
      }
    }

    const audience = typeof req.query.audience === "string" ? req.query.audience.trim() : "";
    if (audience === "everyday" || audience === "studio") {
      where.push("(p.audience = ? OR p.audience = 'both')");
      params.push(audience);
    }

    const minPrice = Number(req.query.minPrice);
    if (Number.isFinite(minPrice) && minPrice >= 0) {
      where.push("p.price_inr >= ?");
      params.push(Math.floor(minPrice));
    }

    const maxPrice = Number(req.query.maxPrice);
    if (Number.isFinite(maxPrice) && maxPrice > 0) {
      where.push("p.price_inr <= ?");
      params.push(Math.floor(maxPrice));
    }

    if (req.query.bogo === "true") {
      where.push("p.is_bogo_eligible = 1");
    }
    if (req.query.featured === "true") {
      where.push("p.is_featured = 1");
    }
    if (req.query.isNew === "true") {
      where.push("p.is_new = 1");
    }

    const finish = typeof req.query.finish === "string" ? req.query.finish.trim() : "";
    if (finish) {
      where.push(
        "EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND LOWER(pv.name) LIKE LOWER(?))",
      );
      params.push(`%${finish}%`);
    }

    if (req.query.inStock === "true") {
      where.push(
        "EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.stock > 0)",
      );
    }

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      where.push(
        "(LOWER(p.title) LIKE LOWER(?) OR LOWER(p.subtitle) LIKE LOWER(?) OR LOWER(c.name) LIKE LOWER(?) OR LOWER(p.description) LIKE LOWER(?))",
      );
      const pattern = `%${q}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    const sortMap: Record<string, string> = {
      featured: "p.is_featured DESC, p.rating DESC, p.id ASC",
      "price-asc": "p.price_inr ASC, p.id ASC",
      "price-desc": "p.price_inr DESC, p.id ASC",
      rating: "p.rating DESC, p.review_count DESC",
      newest: "p.is_new DESC, p.id DESC",
    };
    const sortKey = typeof req.query.sort === "string" ? req.query.sort : "featured";
    const orderBy = sortMap[sortKey] ?? sortMap.featured;

    const sql = `
      SELECT p.*, c.slug AS category_slug, c.name AS category_name
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(" AND ")}
      ORDER BY ${orderBy}
    `;
    const rows = db.prepare(sql).all(...params) as unknown as ProductRow[];
    res.json({ products: hydrateProducts(db, rows) });
  });

  router.get("/products/:slug", (req, res) => {
    const slug = req.params.slug.trim();
    const row = db
      .prepare(
        `SELECT p.*, c.slug AS category_slug, c.name AS category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ?`,
      )
      .get(slug) as unknown as ProductRow | undefined;

    if (!row) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const [product] = hydrateProducts(db, [row]);
    const reviews = db
      .prepare(
        `SELECT id, author_name, rating, title, body, verified_purchase, created_at
         FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT 30`,
      )
      .all(row.id) as Array<{
      id: number;
      author_name: string;
      rating: number;
      title: string;
      body: string;
      verified_purchase: number;
      created_at: string;
    }>;

    const relatedRows = db
      .prepare(
        `SELECT p.*, c.slug AS category_slug, c.name AS category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.id != ?
         ORDER BY (p.category_id = ?) DESC, p.rating DESC
         LIMIT 4`,
      )
      .all(row.id, row.category_id) as unknown as ProductRow[];

    const related = hydrateProducts(db, relatedRows);

    res.json({
      product,
      reviews: reviews.map((r) => ({
        id: r.id,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        verifiedPurchase: r.verified_purchase === 1,
        createdAt: r.created_at,
      })),
      relatedProducts: related,
      bundleCompanion: related[0] ?? null,
    });
  });

  router.get("/journal", (_req, res) => {
    const posts = db
      .prepare(
        "SELECT id, slug, title, category, read_time, published_date, excerpt, cover_image, content_json FROM journal_posts ORDER BY id ASC",
      )
      .all() as Array<{
      id: number;
      slug: string;
      title: string;
      category: string;
      read_time: string;
      published_date: string;
      excerpt: string;
      cover_image: string;
      content_json: string;
    }>;

    res.json({
      posts: posts.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        category: p.category,
        readTime: p.read_time,
        publishedDate: p.published_date,
        excerpt: p.excerpt,
        coverImage: p.cover_image,
        paragraphs: JSON.parse(p.content_json) as string[],
      })),
    });
  });

  router.get("/journal/:slug", (req, res) => {
    const post = db
      .prepare(
        "SELECT id, slug, title, category, read_time, published_date, excerpt, cover_image, content_json FROM journal_posts WHERE slug = ?",
      )
      .get(req.params.slug.trim()) as
      | {
          id: number;
          slug: string;
          title: string;
          category: string;
          read_time: string;
          published_date: string;
          excerpt: string;
          cover_image: string;
          content_json: string;
        }
      | undefined;
    if (!post) {
      res.status(404).json({ error: "Journal article not found" });
      return;
    }
    res.json({
      post: {
        id: post.id,
        slug: post.slug,
        title: post.title,
        category: post.category,
        readTime: post.read_time,
        publishedDate: post.published_date,
        excerpt: post.excerpt,
        coverImage: post.cover_image,
        paragraphs: JSON.parse(post.content_json) as string[],
      },
    });
  });

  return router;
}
