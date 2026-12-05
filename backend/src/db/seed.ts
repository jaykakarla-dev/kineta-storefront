import { randomBytes } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "../utils/crypto.js";

interface SeedProduct {
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  categorySlug: string;
  audience: "everyday" | "studio" | "both";
  badge: string;
  whyWeMadeIt: string;
  description: string;
  specs: Array<{ label: string; value: string }>;
  priceInr: number;
  compareAtInr: number | null;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
  isBogoEligible: boolean;
  variants: Array<{
    name: string;
    colorHex: string;
    imageUrl: string;
    secondaryImageUrl: string;
    stock: number;
    priceDeltaInr?: number;
  }>;
  gallery: string[];
}

export function seedDatabase(db: DatabaseSync, production = false): void {
  const countRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM categories")
    .get() as { cnt: number };
  if (countRow.cnt > 0) return;

  db.exec("BEGIN IMMEDIATE");
  try {
    // 1. Seed Users (Demo customer: demo@example.com / demo@12345 + Admin)
    const insertUser = db.prepare(
      "INSERT INTO users (email, name, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)",
    );
    const demoUserRes = insertUser.run(
      "demo@example.com",
      "Demo Customer",
      hashPassword(production ? randomBytes(32).toString("hex") : "demo@12345"),
      "customer",
      "+91 98201 45678",
    );
    const demoUserId = Number(demoUserRes.lastInsertRowid);

    insertUser.run(
      "admin@kineta.local",
      "Kineta Studio Admin",
      hashPassword(production ? randomBytes(32).toString("hex") : "Admin@12345"),
      "admin",
      "+91 22 4000 1200",
    );

    // 2. Seed Categories ("Five Worlds")
    const categories = [
      {
        slug: "machined-desk",
        name: "Machined Desk",
        tagline: "CNC-milled pens, trays, and weighted desk anchors.",
        description:
          "Precision everyday writing instruments and solid metal desk organizers engineered to develop character with decades of use.",
        heroImage: "/images/prod-pen-1.jpg",
        badge: "CNC MILLED",
        sortOrder: 1,
      },
      {
        slug: "audio-tech",
        name: "Tactile Audio",
        tagline: "Rotary macro dials, coiled cables, and studio acoustics.",
        description:
          "Satisfying mechanical controls and acoustic desk hardware built for calm focus and tactile control.",
        heroImage: "/images/prod-audio-1.jpg",
        badge: "STUDIO GRADE",
        sortOrder: 2,
      },
      {
        slug: "modular-carry",
        name: "Modular Carry",
        tagline: "Weatherproof X-Pac slings, folios, and magnetic wallets.",
        description:
          "Lightweight ballistic nylon and Fidlock-latched everyday carry crafted to move cleanly between desk and transit.",
        heroImage: "/images/prod-carry-1.jpg",
        badge: "WEATHERPROOF",
        sortOrder: 3,
      },
      {
        slug: "ambient-lighting",
        name: "Ambient Lighting",
        tagline: "Cordless warm-dimmed task lamps and brass lanterns.",
        description:
          "CRI 95+ warm architectural lighting with stepless touch dimming and 48-hour USB-C battery life.",
        heroImage: "/images/prod-lamp-1.png",
        badge: "CRI 95+",
        sortOrder: 4,
      },
      {
        slug: "studio-vessels",
        name: "Studio Vessels",
        tagline: "Stoneware pour-over sets, tumblers, and oak coasters.",
        description:
          "Small-batch ceramic and borosilicate vessels designed for morning pour-overs and long studio nights.",
        heroImage: "/images/prod-vessel-1.jpg",
        badge: "SMALL BATCH",
        sortOrder: 5,
      },
    ];

    const insertCategory = db.prepare(
      "INSERT INTO categories (slug, name, tagline, description, hero_image, badge, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const categoryIdBySlug = new Map<string, number>();
    for (const c of categories) {
      const r = insertCategory.run(
        c.slug,
        c.name,
        c.tagline,
        c.description,
        c.heroImage,
        c.badge,
        c.sortOrder,
      );
      categoryIdBySlug.set(c.slug, Number(r.lastInsertRowid));
    }

    // 3. Seed 16 Original Products
    const products: SeedProduct[] = [
      {
        slug: "knt-01-bolt-titanium-pen",
        sku: "KNT-PEN-01",
        title: "KNT-01 Bolt Titanium Pen",
        subtitle: "Grade-5 titanium & brass bolt-action pen",
        categorySlug: "machined-desk",
        audience: "both",
        badge: "NEW",
        whyWeMadeIt:
          "We wanted a zero-rattle writing tool machined from solid bar stock with a crisp mechanical bolt action.",
        description:
          "CNC-turned from Grade-5 Ti-6Al-4V titanium with a diamond-knurled grip zone, ceramic ball bearing track, and universal Schmidt P900 / Parker G2 refill compatibility.",
        specs: [
          { label: "Body Material", value: "Grade-5 Titanium + C360 Brass" },
          { label: "Weight", value: "34g balanced center" },
          { label: "Refill", value: "Schmidt EasyFlow 9000 (Black)" },
          { label: "Warranty", value: "Lifetime Mechanical Guarantee" },
        ],
        priceInr: 1899,
        compareAtInr: 2499,
        rating: 4.9,
        reviewCount: 412,
        isFeatured: true,
        isNew: true,
        isBogoEligible: true,
        variants: [
          {
            name: "Matte Obsidian",
            colorHex: "#1E1F24",
            imageUrl: "/images/prod-pen-1.jpg",
            secondaryImageUrl: "/images/prod-pen-alt.png",
            stock: 42,
          },
          {
            name: "Raw Titanium",
            colorHex: "#A8AEB5",
            imageUrl: "/images/prod-pen-alt.png",
            secondaryImageUrl: "/images/prod-pen-1.jpg",
            stock: 28,
            priceDeltaInr: 100,
          },
          {
            name: "Brushed Brass",
            colorHex: "#C7A15A",
            imageUrl: "/images/prod-pen-1.jpg",
            secondaryImageUrl: "/images/prod-pen-alt.png",
            stock: 19,
          },
        ],
        gallery: [
          "/images/prod-pen-1.jpg",
          "/images/prod-pen-alt.png",
          "/images/hero-desk.jpg",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "axis-brass-valet-tray",
        sku: "KNT-DSK-02",
        title: "Axis Brass & Cork Valet Tray",
        subtitle: "Milled aluminum tray with natural cork liner",
        categorySlug: "machined-desk",
        audience: "studio",
        badge: "BESTSELLER",
        whyWeMadeIt:
          "Everyday objects deserve a quiet landing pad that protects watch crystals and anodized aluminum.",
        description:
          "Machined from a single billet of 6061 aluminum with micro-chamfered edges and a removable Portuguese acoustic cork inlay.",
        specs: [
          { label: "Dimensions", value: "210 × 110 × 16 mm" },
          { label: "Base", value: "Anodized 6061 Aluminum + Cork" },
          { label: "Weight", value: "380g weighted non-slip" },
        ],
        priceInr: 1499,
        compareAtInr: 1899,
        rating: 4.8,
        reviewCount: 284,
        isFeatured: true,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Slate Charcoal",
            colorHex: "#2B2D32",
            imageUrl: "/images/prod-tray-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 34,
          },
          {
            name: "Warm Sand",
            colorHex: "#D7CCBA",
            imageUrl: "/images/prod-tray-1.png",
            secondaryImageUrl: "/images/prod-pen-1.jpg",
            stock: 22,
          },
        ],
        gallery: [
          "/images/prod-tray-1.png",
          "/images/hero-desk.jpg",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "maglock-desk-cable-anchor",
        sku: "KNT-DSK-03",
        title: "MagLock Weighted Cable Anchor",
        subtitle: "3-channel solid steel magnetic cable dock",
        categorySlug: "machined-desk",
        audience: "everyday",
        badge: "UNDER ₹999",
        whyWeMadeIt:
          "Charging cables shouldn't drop behind your desk every time you unplug your phone or headphones.",
        description:
          "260g cold-rolled steel base with micro-suction pad and three precision silicone-lined magnetic channels for USB-C, Lightning, or braided audio cords.",
        specs: [
          { label: "Capacity", value: "3 cables (up to 4.5 mm)" },
          { label: "Core", value: "Cold-rolled steel + N52 magnets" },
          { label: "Footprint", value: "44 × 44 mm" },
        ],
        priceInr: 699,
        compareAtInr: 899,
        rating: 4.7,
        reviewCount: 519,
        isFeatured: true,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Obsidian Matte",
            colorHex: "#18181B",
            imageUrl: "/images/prod-anchor-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 65,
          },
          {
            name: "Cobalt Anodized",
            colorHex: "#3B6FD8",
            imageUrl: "/images/prod-anchor-1.png",
            secondaryImageUrl: "/images/prod-tray-1.png",
            stock: 41,
          },
        ],
        gallery: [
          "/images/prod-anchor-1.png",
          "/images/hero-desk.jpg",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "monolith-walnut-monitor-shelf",
        sku: "KNT-DSK-04",
        title: "Monolith Walnut Desk Shelf",
        subtitle: "Solid oiled walnut & brushed steel riser",
        categorySlug: "machined-desk",
        audience: "studio",
        badge: "LIMITED",
        whyWeMadeIt:
          "Elevates your display to ergonomic eye level while hiding keyboards, audio interfaces, and notebooks beneath.",
        description:
          "Hand-finished 18 mm American walnut ply paired with powder-coated steel legs and an integrated wool-felt pen ledge.",
        specs: [
          { label: "Span", value: "960 × 230 × 105 mm" },
          { label: "Load Rating", value: "25 kg dual-monitor ready" },
          { label: "Finish", value: "Zero-VOC natural hardwax oil" },
        ],
        priceInr: 4499,
        compareAtInr: 5499,
        rating: 4.9,
        reviewCount: 138,
        isFeatured: false,
        isNew: true,
        isBogoEligible: false,
        variants: [
          {
            name: "Smoked Walnut",
            colorHex: "#4E3829",
            imageUrl: "/images/prod-shelf-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 14,
          },
          {
            name: "Natural Ash",
            colorHex: "#C9B79C",
            imageUrl: "/images/prod-shelf-1.png",
            secondaryImageUrl: "/images/prod-lamp-1.jpg",
            stock: 9,
          },
        ],
        gallery: [
          "/images/prod-shelf-1.png",
          "/images/hero-desk.jpg",
          "/images/spec-dimensions.png",
        ],
      },
      {
        slug: "dial-01-cnc-macro-rotary",
        sku: "KNT-AUD-01",
        title: "Dial-01 Wireless Rotary Knob",
        subtitle: "CNC aluminum haptic dial & 4-key macro pad",
        categorySlug: "audio-tech",
        audience: "studio",
        badge: "NEW",
        whyWeMadeIt:
          "Adjusting volume, timeline scrub, and brush size feels effortlessly intuitive on a weighted rotary encoder.",
        description:
          "Dual-mode Bluetooth 5.3 + USB-C QMK/VIA programmable aluminum knob with hot-swap tactile switches and solid brass dampening core.",
        specs: [
          { label: "Encoder", value: "Alps EC11 detented CNC aluminum" },
          { label: "Connectivity", value: "USB-C + Bluetooth 5.3 (3 hosts)" },
          { label: "Battery", value: "1200 mAh (6 weeks wireless)" },
        ],
        priceInr: 3299,
        compareAtInr: 3999,
        rating: 4.9,
        reviewCount: 206,
        isFeatured: true,
        isNew: true,
        isBogoEligible: false,
        variants: [
          {
            name: "Silver Beadblast",
            colorHex: "#C5C8CE",
            imageUrl: "/images/prod-audio-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 25,
          },
          {
            name: "Anodized Noir",
            colorHex: "#1C1C20",
            imageUrl: "/images/prod-audio-1.png",
            secondaryImageUrl: "/images/prod-pen-1.jpg",
            stock: 30,
          },
        ],
        gallery: [
          "/images/prod-audio-1.png",
          "/images/hero-desk.jpg",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "pulse-acoustic-desk-speaker",
        sku: "KNT-AUD-02",
        title: "Pulse Nearfield Desk Speaker",
        subtitle: "Compact stereo aluminum reference bar",
        categorySlug: "audio-tech",
        audience: "studio",
        badge: "STUDIO",
        whyWeMadeIt:
          "Clean nearfield clarity without cluttering compact studio desks with twin speaker towers.",
        description:
          "Acoustic-damped aluminum unibody housing dual 45 mm neodymium drivers and passive bass radiator for crisp voice and instrumental detail.",
        specs: [
          { label: "Drivers", value: "2 × 45 mm Neodymium + Passive Radiator" },
          { label: "Inputs", value: "USB-C DAC + Bluetooth 5.3 + 3.5 mm" },
          { label: "Power", value: "20W RMS ultra-low noise amp" },
        ],
        priceInr: 4999,
        compareAtInr: 5999,
        rating: 4.8,
        reviewCount: 97,
        isFeatured: false,
        isNew: false,
        isBogoEligible: false,
        variants: [
          {
            name: "Graphite Grey",
            colorHex: "#383A40",
            imageUrl: "/images/prod-speaker-1.png",
            secondaryImageUrl: "/images/prod-audio-1.png",
            stock: 16,
          },
        ],
        gallery: [
          "/images/prod-speaker-1.png",
          "/images/prod-audio-1.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "braided-coiled-usbc-cable",
        sku: "KNT-AUD-03",
        title: "Aviator Coiled USB-C Cable",
        subtitle: "Double-sleeved Techflex keyboard & DAC cord",
        categorySlug: "audio-tech",
        audience: "both",
        badge: "BOGO 50%",
        whyWeMadeIt:
          "A rigid-memory reverse-wound coil keeps your mechanical keyboard connection crisp and architectural.",
        description:
          "1.5 m total length with CNC GX16 push-pull anodized connector, 240W USB-PD support, and tight spring-back paracord sleeving.",
        specs: [
          { label: "Connector", value: "CNC Push-Pull Quick Detach" },
          { label: "Power / Data", value: "USB-C 100W PD / 480 Mbps" },
          { label: "Sleeving", value: "Paracord + PET Techflex" },
        ],
        priceInr: 899,
        compareAtInr: 1199,
        rating: 4.8,
        reviewCount: 344,
        isFeatured: true,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Carbon & Brass",
            colorHex: "#242426",
            imageUrl: "/images/prod-cable-1.png",
            secondaryImageUrl: "/images/prod-audio-1.png",
            stock: 54,
          },
          {
            name: "Studio Cream",
            colorHex: "#EAE4D3",
            imageUrl: "/images/prod-cable-1.png",
            secondaryImageUrl: "/images/prod-pen-1.jpg",
            stock: 38,
          },
          {
            name: "Cobalt Blue",
            colorHex: "#3B6FD8",
            imageUrl: "/images/prod-cable-1.png",
            secondaryImageUrl: "/images/prod-audio-1.png",
            stock: 27,
          },
        ],
        gallery: [
          "/images/prod-cable-1.png",
          "/images/prod-audio-1.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "silent-switch-tester-fidget",
        sku: "KNT-AUD-04",
        title: "Cadence 6-Key Brass Fidget Dock",
        subtitle: "Hot-swap tactile switch sampler in milled brass",
        categorySlug: "audio-tech",
        audience: "everyday",
        badge: "UNDER ₹999",
        whyWeMadeIt:
          "Built originally as a tactile switch tester on our engineering bench—then everyone refused to give theirs back.",
        description:
          "Machined 6-key anodized housing loaded with muted linear, tactile, and click-bar switches plus sculpted PBT keycaps.",
        specs: [
          { label: "Housing", value: "CNC 6063 Aluminum + Silicone Base" },
          { label: "Switches", value: "6 Hot-Swap Mechanical Switches" },
        ],
        priceInr: 799,
        compareAtInr: 999,
        rating: 4.9,
        reviewCount: 615,
        isFeatured: false,
        isNew: true,
        isBogoEligible: true,
        variants: [
          {
            name: "Cobalt Accent",
            colorHex: "#3B6FD8",
            imageUrl: "/images/prod-audio-1.png",
            secondaryImageUrl: "/images/prod-cable-1.png",
            stock: 48,
          },
          {
            name: "Matte Onyx",
            colorHex: "#17171A",
            imageUrl: "/images/prod-audio-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 33,
          },
        ],
        gallery: ["/images/prod-audio-1.png", "/images/spec-dimensions.png"],
      },
      {
        slug: "nomad-xpac-tech-sling",
        sku: "KNT-CRY-01",
        title: "Nomad X-Pac Modular Sling 4L",
        subtitle: "Waterproof VX21 sling with Fidlock magnetic buckle",
        categorySlug: "modular-carry",
        audience: "everyday",
        badge: "BESTSELLER",
        whyWeMadeIt:
          "Keeps mirrorless gear, Kindle, passport, and daily tools dry in monsoon downpours without bulky straps.",
        description:
          "Dimension-Polyant VX21 laminated sailcloth exterior, YKK AquaGuard zippers, hi-vis ripstop orange interior, and one-handed Fidlock V-Buckle.",
        specs: [
          { label: "Shell", value: "VX21 X-Pac Sailcloth (100% Waterproof)" },
          { label: "Capacity", value: "4.0 Liters (Fits 11-inch tablet)" },
          { label: "Hardware", value: "Fidlock V-Buckle + YKK AquaGuard" },
        ],
        priceInr: 2899,
        compareAtInr: 3499,
        rating: 4.9,
        reviewCount: 482,
        isFeatured: true,
        isNew: true,
        isBogoEligible: false,
        variants: [
          {
            name: "Stealth X-Black",
            colorHex: "#16171A",
            imageUrl: "/images/prod-carry-1.png",
            secondaryImageUrl: "/images/prod-folio-1.png",
            stock: 29,
          },
          {
            name: "Olive Coyote",
            colorHex: "#555B46",
            imageUrl: "/images/prod-carry-1.png",
            secondaryImageUrl: "/images/prod-wallet-1.png",
            stock: 18,
          },
        ],
        gallery: [
          "/images/prod-carry-1.png",
          "/images/prod-folio-1.png",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "magsnap-rfid-card-vault",
        sku: "KNT-CRY-02",
        title: "MagSnap Carbon Card Vault",
        subtitle: "Slim magnetic pop-up RFID aluminum wallet",
        categorySlug: "modular-carry",
        audience: "everyday",
        badge: "BOGO 50%",
        whyWeMadeIt:
          "Replaces stretched leather bifolds with a crisp thumb-slider trigger that fans up to 6 cards instantly.",
        description:
          "Aerospace 6061 aluminum card chamber wrapped in pebbled vegan ballistic wrap with integrated cash strap and RFID shielding.",
        specs: [
          { label: "Capacity", value: "6 embossed / 8 flat cards + bills" },
          { label: "Protection", value: "Full-enclosure 13.56 MHz RFID block" },
          { label: "Thickness", value: "9.2 mm pocket slim" },
        ],
        priceInr: 1299,
        compareAtInr: 1699,
        rating: 4.8,
        reviewCount: 731,
        isFeatured: true,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Carbon Black",
            colorHex: "#18181B",
            imageUrl: "/images/prod-wallet-1.png",
            secondaryImageUrl: "/images/prod-carry-1.png",
            stock: 72,
          },
          {
            name: "Sandstone Tan",
            colorHex: "#B89B74",
            imageUrl: "/images/prod-wallet-1.png",
            secondaryImageUrl: "/images/prod-folio-1.png",
            stock: 44,
          },
        ],
        gallery: [
          "/images/prod-wallet-1.png",
          "/images/prod-carry-1.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "accordion-tech-cable-folio",
        sku: "KNT-CRY-03",
        title: "Origami Tech Organizer Folio",
        subtitle: "Flat-lay 180° ballistic nylon pouch",
        categorySlug: "modular-carry",
        audience: "both",
        badge: "POPULAR",
        whyWeMadeIt:
          "Opens like a book on airplane trays so you never fish blindly inside a dark bag for SSDs and dongles.",
        description:
          "1680D ballistic nylon exterior with elastic micro-loops, magnetic microSD slot, and padded laptop charger bay.",
        specs: [
          { label: "Opening", value: "180° flat accordion compartments" },
          { label: "Fabric", value: "1680D Ballistic Nylon + Microfiber" },
        ],
        priceInr: 1499,
        compareAtInr: 1999,
        rating: 4.8,
        reviewCount: 256,
        isFeatured: true,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Deep Charcoal",
            colorHex: "#26282E",
            imageUrl: "/images/prod-folio-1.png",
            secondaryImageUrl: "/images/prod-carry-1.png",
            stock: 36,
          },
          {
            name: "Navy Slate",
            colorHex: "#203454",
            imageUrl: "/images/prod-folio-1.png",
            secondaryImageUrl: "/images/prod-wallet-1.png",
            stock: 21,
          },
        ],
        gallery: [
          "/images/prod-folio-1.png",
          "/images/prod-carry-1.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "titanium-carabiner-key-dock",
        sku: "KNT-CRY-04",
        title: "Apex Spring Titanium Key Clip",
        subtitle: "Unibody wire-EDM CNC key carabiner",
        categorySlug: "modular-carry",
        audience: "everyday",
        badge: "UNDER ₹999",
        whyWeMadeIt:
          "Zero coil-spring fatigue: uses the natural elasticity of CNC-cut titanium for 50,000+ smooth snaps.",
        description:
          "Precision wire-EDM machined Grade-5 titanium carabiner with captive D-ring divider and integrated flathead pry tip.",
        specs: [
          { label: "Material", value: "Solid Grade-5 Titanium" },
          { label: "Weight", value: "18g featherweight" },
        ],
        priceInr: 849,
        compareAtInr: 1099,
        rating: 4.9,
        reviewCount: 389,
        isFeatured: false,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Stonewashed Ti",
            colorHex: "#8D9299",
            imageUrl: "/images/prod-anchor-1.png",
            secondaryImageUrl: "/images/prod-pen-1.jpg",
            stock: 52,
          },
        ],
        gallery: ["/images/prod-anchor-1.png", "/images/packaging-box.png"],
      },
      {
        slug: "halo-cordless-brass-lamp",
        sku: "KNT-LGT-01",
        title: "Halo Cordless Brass Task Lamp",
        subtitle: "Stepless warm-dimmed 2700K architectural lamp",
        categorySlug: "ambient-lighting",
        audience: "studio",
        badge: "NEW",
        whyWeMadeIt:
          "Brings warm evening studio lighting to any corner without ugly power bricks trailing off your table.",
        description:
          "Weighted matte obsidian steel base and spun brushed-brass dome casting glare-free indirect light for up to 48 hours per USB-C charge.",
        specs: [
          { label: "Color Temp", value: "2700K–3200K CRI 95+ Warm LED" },
          { label: "Battery", value: "5200 mAh (12h high / 48h ambient)" },
          { label: "Dimming", value: "Capacitive 3-stage + stepless touch" },
        ],
        priceInr: 3499,
        compareAtInr: 4299,
        rating: 4.9,
        reviewCount: 311,
        isFeatured: true,
        isNew: true,
        isBogoEligible: false,
        variants: [
          {
            name: "Brushed Brass & Noir",
            colorHex: "#C59E56",
            imageUrl: "/images/prod-lamp-1.png",
            secondaryImageUrl: "/images/prod-lamp-1.png",
            stock: 24,
          },
          {
            name: "Matte Obsidian",
            colorHex: "#1F1F23",
            imageUrl: "/images/prod-lamp-1.png",
            secondaryImageUrl: "/images/hero-desk.jpg",
            stock: 17,
          },
        ],
        gallery: [
          "/images/prod-lamp-1.png",
          "/images/hero-desk.jpg",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "lumen-monitor-light-bar",
        sku: "KNT-LGT-02",
        title: "Lumen Asymmetric Screen Light",
        subtitle: "Zero-glare optical monitor bar with puck remote",
        categorySlug: "ambient-lighting",
        audience: "studio",
        badge: "STUDIO PICK",
        whyWeMadeIt:
          "Illuminates physical sketches and keyboards evenly while projecting zero reflections onto matte or glossy monitors.",
        description:
          "Custom asymmetric optical reflector clips silently over flat or curved screens up to 45 mm thick, paired with a wireless rotary brightness puck.",
        specs: [
          { label: "Optics", value: "Asymmetric anti-glare CRI 97" },
          { label: "Control", value: "Wireless brass rotary puck included" },
        ],
        priceInr: 2699,
        compareAtInr: 3299,
        rating: 4.8,
        reviewCount: 192,
        isFeatured: false,
        isNew: false,
        isBogoEligible: false,
        variants: [
          {
            name: "Anodized Matte Black",
            colorHex: "#1C1D21",
            imageUrl: "/images/prod-lamp-1.jpg",
            secondaryImageUrl: "/images/prod-shelf-1.png",
            stock: 21,
          },
        ],
        gallery: ["/images/prod-lamp-1.jpg", "/images/prod-shelf-1.png"],
      },
      {
        slug: "kyoto-ceramic-pour-over-set",
        sku: "KNT-VSL-01",
        title: "Kyoto Stoneware Pour-Over Set",
        subtitle: "Matte basalt ceramic dripper, tumbler & oak coaster",
        categorySlug: "studio-vessels",
        audience: "both",
        badge: "NEW",
        whyWeMadeIt:
          "High-thermal-mass stoneware preserves extraction heat during morning desk pour-overs without metallic taste.",
        description:
          "Wheel-finished matte charcoal stoneware V60 dripper with double-walled insulated ceramic espresso tumbler and CNC white-oak saucer.",
        specs: [
          { label: "Clay Body", value: "High-fire Vitrified Basalt Stoneware" },
          { label: "Capacity", value: "260 ml double-walled vessel" },
          { label: "Coaster", value: "Oiled Solid White Oak" },
        ],
        priceInr: 2199,
        compareAtInr: 2699,
        rating: 4.9,
        reviewCount: 178,
        isFeatured: true,
        isNew: true,
        isBogoEligible: true,
        variants: [
          {
            name: "Basalt Charcoal",
            colorHex: "#2F3033",
            imageUrl: "/images/prod-vessel-1.jpg",
            secondaryImageUrl: "/images/prod-tray-1.png",
            stock: 28,
          },
          {
            name: "Raw Chalk",
            colorHex: "#E5DFD2",
            imageUrl: "/images/prod-vessel-1.jpg",
            secondaryImageUrl: "/images/prod-lamp-1.jpg",
            stock: 15,
          },
        ],
        gallery: [
          "/images/prod-vessel-1.jpg",
          "/images/prod-tray-1.png",
          "/images/spec-dimensions.png",
          "/images/packaging-box.png",
        ],
      },
      {
        slug: "anodized-oak-coaster-duo",
        sku: "KNT-VSL-02",
        title: "Weighted Aluminum & Oak Coasters",
        subtitle: "Set of 2 moisture-sealed condensation coasters",
        categorySlug: "studio-vessels",
        audience: "everyday",
        badge: "UNDER ₹999",
        whyWeMadeIt:
          "Paper coasters stick to chilled glasses; cork inlays inside solid machined aluminum rings stay put cleanly.",
        description:
          "Matched pair of matte-anodized aluminum rims cradling replaceable natural oak and cork inserts.",
        specs: [
          { label: "Diameter", value: "98 mm universal mug & tumbler fit" },
          { label: "Set Size", value: "Pair (2 coasters)" },
        ],
        priceInr: 799,
        compareAtInr: 999,
        rating: 4.7,
        reviewCount: 229,
        isFeatured: false,
        isNew: false,
        isBogoEligible: true,
        variants: [
          {
            name: "Obsidian & Oak",
            colorHex: "#2A2A2D",
            imageUrl: "/images/prod-vessel-1.jpg",
            secondaryImageUrl: "/images/prod-tray-1.png",
            stock: 60,
          },
        ],
        gallery: ["/images/prod-vessel-1.jpg", "/images/packaging-box.png"],
      },
    ];

    const insertProduct = db.prepare(
      `INSERT INTO products (
        slug, sku, title, subtitle, category_id, audience, badge, why_we_made_it,
        description, material_specs_json, price_inr, compare_at_inr, rating, review_count,
        is_featured, is_new, is_bogo_eligible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertVariant = db.prepare(
      "INSERT INTO product_variants (product_id, name, color_hex, image_url, secondary_image_url, stock, price_delta_inr) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const insertImage = db.prepare(
      "INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)",
    );

    const productIdBySlug = new Map<string, number>();
    const firstVariantBySlug = new Map<string, number>();

    for (const p of products) {
      const catId = categoryIdBySlug.get(p.categorySlug)!;
      const r = insertProduct.run(
        p.slug,
        p.sku,
        p.title,
        p.subtitle,
        catId,
        p.audience,
        p.badge,
        p.whyWeMadeIt,
        p.description,
        JSON.stringify(p.specs),
        p.priceInr,
        p.compareAtInr,
        p.rating,
        p.reviewCount,
        p.isFeatured ? 1 : 0,
        p.isNew ? 1 : 0,
        p.isBogoEligible ? 1 : 0,
      );
      const pid = Number(r.lastInsertRowid);
      productIdBySlug.set(p.slug, pid);

      p.variants.forEach((v, idx) => {
        const vr = insertVariant.run(
          pid,
          v.name,
          v.colorHex,
          v.imageUrl,
          v.secondaryImageUrl,
          v.stock,
          v.priceDeltaInr ?? 0,
        );
        if (idx === 0) firstVariantBySlug.set(p.slug, Number(vr.lastInsertRowid));
      });

      p.gallery.forEach((url, idx) => {
        insertImage.run(pid, url, `${p.title} view ${idx + 1}`, idx);
      });
    }

    // 4. Seed initial reviews
    const insertReview = db.prepare(
      "INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, verified_purchase) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const penId = productIdBySlug.get("knt-01-bolt-titanium-pen")!;
    const lampId = productIdBySlug.get("halo-cordless-brass-lamp")!;
    const slingId = productIdBySlug.get("nomad-xpac-tech-sling")!;
    const vesselId = productIdBySlug.get("kyoto-ceramic-pour-over-set")!;

    insertReview.run(
      penId,
      demoUserId,
      "Aarav Mehta",
      5,
      "Machining tolerance is unreal",
      "Zero tip wiggle when writing and the bolt track breaks in smoothly after the first day. Easily beats pens twice this price.",
      1,
    );
    insertReview.run(
      penId,
      null,
      "Riya Kulkarni",
      5,
      "Weight balance feels effortless",
      "Bought one for studio sketching and added a second brass finish under the 50% off offer.",
      1,
    );
    insertReview.run(
      lampId,
      null,
      "Kabir Nair",
      5,
      "Warm indirect light for late coding",
      "Lasts all week on medium dimming and completely eliminates monitor glare at night.",
      1,
    );
    insertReview.run(
      slingId,
      null,
      "Neha Verma",
      5,
      "Survived a Mumbai downpour dry",
      "The Fidlock clasp snaps shut effortlessly with one hand while cycling.",
      1,
    );
    insertReview.run(
      vesselId,
      null,
      "Devansh Kapoor",
      5,
      "Holds temperature way longer than glass",
      "The matte basalt glaze looks incredible beside the walnut desk riser.",
      1,
    );

    // 5. Seed 1 historical order + 1 wishlist item for Demo Customer (demo@example.com)
    const penVarId = firstVariantBySlug.get("knt-01-bolt-titanium-pen")!;
    const trayVarId = firstVariantBySlug.get("axis-brass-valet-tray")!;
    const trayId = productIdBySlug.get("axis-brass-valet-tray")!;

    const ordRes = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, email, customer_name, phone, address_line1, address_line2,
          city, state, postal_code, promo_code, subtotal_inr, discount_inr, gift_wrap_inr,
          shipping_inr, total_inr, free_gift_title, status, payment_method
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'delivered', 'upi')`,
      )
      .run(
        "KNT-2026-481920",
        demoUserId,
        "demo@example.com",
        "Demo Customer",
        "+91 98201 45678",
        "402 Atelier Lofts, Lower Parel",
        "Near High Street Phoenix",
        "Mumbai",
        "Maharashtra",
        "400013",
        "",
        3398,
        749,
        39,
        0,
        2688,
        "Free Braided USB-C Desk Cable",
      );
    const demoOrderId = Number(ordRes.lastInsertRowid);

    db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_title, variant_name, image_url, unit_price_inr, quantity, gift_wrap
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      demoOrderId,
      penId,
      penVarId,
      "KNT-01 Bolt Titanium Pen",
      "Matte Obsidian",
      "/images/prod-pen-1.jpg",
      1899,
      1,
      1,
    );
    db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_title, variant_name, image_url, unit_price_inr, quantity, gift_wrap
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      demoOrderId,
      trayId,
      trayVarId,
      "Axis Brass & Cork Valet Tray",
      "Slate Charcoal",
      "/images/prod-tray-1.png",
      1499,
      1,
      0,
    );

    db.prepare("INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)").run(
      demoUserId,
      lampId,
    );

    // 6. Seed Journal Posts ("The Kineta Journal")
    const insertJournal = db.prepare(
      "INSERT INTO journal_posts (slug, title, category, read_time, published_date, excerpt, cover_image, content_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );

    insertJournal.run(
      "why-tactile-hardware-matters-in-an-all-glass-world",
      "Why Tactile Hardware Matters in an All-Glass World",
      "Design Notes",
      "4 min read",
      "November 25, 2026",
      "Inside our Mumbai prototyping bench: why solid Grade-5 titanium, knurled rotary detents, and natural cork outperform disposable plastic desk accessories.",
      "/images/hero-desk.jpg",
      JSON.stringify([
        "Most modern work happens behind smooth panes of glass. Our hands rarely touch materials that carry honest weight, thermal conductivity, or mechanical feedback.",
        "When we prototyped the KNT-01 Bolt Pen and Dial-01 Rotary Knob, we obsessed over two sensations: the crisp click of a hardened ceramic ball riding along a J-slot, and the subtle magnetic resistance of a weighted aluminum dial.",
        "Rather than sealing devices behind glued shells, every Kineta desk object disassembles cleanly with standard Torx hardware so parts last decades instead of months.",
      ]),
    );

    insertJournal.run(
      "desk-lighting-for-late-night-focus-without-eye-strain",
      "Desk Lighting for Late-Night Focus Without Eye Strain",
      "Studio Craft",
      "3 min read",
      "November 18, 2026",
      "How asymmetric beam optics and CRI 95+ 2700K indirect glow turn harsh late-night workspaces into calm architectural studios.",
      "/images/prod-lamp-1.png",
      JSON.stringify([
        "Overhead office LEDs wash screens in contrast-killing glare while leaving your immediate notebook in shadow.",
        "By bouncing warm 2700K light inside a spun brushed-brass reflector cone, the Halo Cordless Lamp bathes the table surface cleanly while keeping the diode completely invisible to your eyes.",
      ]),
    );

    insertJournal.run(
      "thoughtful-studio-gifts-under-2000",
      "Thoughtful Studio Gifts Engineers and Designers Actually Use",
      "Gift Guide",
      "5 min read",
      "November 10, 2026",
      "From weighted magnetic cable docks to basalt stoneware pour-over sets—objects built to stay on their desk year-round.",
      "/images/prod-vessel-1.jpg",
      JSON.stringify([
        "Corporate hampers usually end up forgotten in drawers because they prioritize branding over material quality.",
        "Every Kineta gift piece ships in a rigid matte foil presentation box with zero external billboard logos—just solid anodized aluminum, brass, X-Pac sailcloth, and vitrified ceramic.",
      ]),
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
