import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Clock,
  Compass,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wand2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { api, formatInr, type JournalPost } from "../api/client";
import { CustomKitModal } from "../components/CustomKitModal";
import { ParallaxHeroMedia, RevealSection } from "../components/MotionPrimitives";
import { ProductCard } from "../components/ProductCard";
import { StyleFinderModal } from "../components/StyleFinderModal";
import { TactileHardwareLab } from "../components/TactileHardwareLab";
import { useStore } from "../context/StoreContext";

const LOOKBOOK_SPREADS = [
  {
    chapter: "01 / BENCHTOP SILENCE",
    tag: "DESIGNER PICK",
    title: "KNT-01 Bolt Titanium.",
    pullQuote: "“Turns every note into a deliberately weighted tactile pause.”",
    caption:
      "Turned from Grade-5 Ti-6Al-4V bar stock with a single-micron J-slot bolt channel and PVD stainless clip.",
    image: "/images/prod-pen-1.jpg",
    ctaLabel: "Shop Titanium Bolt Pen",
    ctaHref: "/products/knt-01-bolt-titanium-pen",
  },
  {
    chapter: "02 / ROTARY CONTROL",
    tag: "STUDIO PICK",
    title: "Dial-01 Rotary Control.",
    pullQuote: "“Replaces repetitive shortcuts with analog brass resistance.”",
    caption:
      "High-inertia CNC knurled encoder powered by open QMK + VIA firmware for scrubbing audio timelines or canvas zoom.",
    image: "/images/prod-audio-1.png",
    ctaLabel: "Shop CNC Macro Rotary",
    ctaHref: "/products/dial-01-cnc-macro-rotary",
  },
  {
    chapter: "03 / WEATHERPROOF CARRY",
    tag: "TRANSIT PICK",
    title: "Nomad X-Pac Architecture.",
    pullQuote: "“Built to stand upright on wet concrete without soaking a seam.”",
    caption:
      "Self-standing VX21 waterproof sailcloth laminated shell with Fidlock V-Buckle magnetic hardware.",
    image: "/images/prod-carry-1.png",
    ctaLabel: "Shop Nomad X-Pac Sling",
    ctaHref: "/products/nomad-xpac-tech-sling",
  },
  {
    chapter: "04 / CIRCADIAN LIGHT",
    tag: "EVENING RITUAL",
    title: "Halo Cordless Optics.",
    pullQuote: "“Zero cables, warm 2700K wash across 48 cordless hours.”",
    caption:
      "Solid brushed brass task dome with stepless capacitive dimmer and CRI 95+ non-flicker warm LED optics.",
    image: "/images/prod-lamp-1.png",
    ctaLabel: "Shop Halo Brass Lamp",
    ctaHref: "/products/halo-cordless-brass-lamp",
  },
  {
    chapter: "05 / KILN CRAFT",
    tag: "SMALL BATCH",
    title: "Kyoto Stoneware Ritual.",
    pullQuote: "“Unglazed mineral foot rings anchor every pour-over morning.”",
    caption:
      "Fired to 1260°C in small reduction kiln runs with double-wall thermal retention and precision pour spout.",
    image: "/images/prod-vessel-1.jpg",
    ctaLabel: "Shop Kyoto Ceramic Set",
    ctaHref: "/products/kyoto-ceramic-pour-over-set",
  },
];

const POLAROID_REVIEWS = [
  {
    id: 1,
    quote:
      "The Titanium Bolt Pen replaced three plastic pens on day one. The J-slot detent still clicks like a vault six months in.",
    author: "Rohan Verma",
    role: "Industrial Designer · Bengaluru",
    productSlug: "knt-01-bolt-titanium-pen",
    productName: "KNT-01 Bolt Titanium Pen",
    image: "/images/prod-pen-1.jpg",
    rating: 5,
  },
  {
    id: 2,
    quote:
      "Halo Lamp sits on my oak desk without a single wire in sight. The warm 2700K step makes late editing sessions effortless.",
    author: "Ananya Nair",
    role: "Creative Director · Mumbai",
    productSlug: "halo-cordless-brass-lamp",
    productName: "Halo Cordless Brass Lamp",
    image: "/images/prod-lamp-1.png",
    rating: 5,
  },
  {
    id: 3,
    quote:
      "Paired the Nomad Sling with the Axis Valet Tray via automatic BOGO 50%. Zero cable spaghetti in my backpack now.",
    author: "Kabir Sethi",
    role: "Sound Engineer · New Delhi",
    productSlug: "nomad-xpac-tech-sling",
    productName: "Nomad X-Pac Tech Sling",
    image: "/images/prod-carry-1.png",
    rating: 5,
  },
  {
    id: 4,
    quote:
      "The rotary resistance on the Macro Dial feels just like an analog Leica lens. Worth every rupee for Figma and Premiere.",
    author: "Meera Kulkarni",
    role: "Product Lead · Pune",
    productSlug: "dial-01-cnc-macro-rotary",
    productName: "Dial-01 CNC Macro Rotary",
    image: "/images/prod-audio-1.png",
    rating: 5,
  },
];

const WORLD_THEMES: Record<
  string,
  { giantWord: string; stripGradient: string; accent: string }
> = {
  "machined-desk": {
    giantWord: "MACHINED.",
    stripGradient: "from-[#2d2922] via-[#1c1914] to-[#0f0e0c]",
    accent: "#E6C678",
  },
  "audio-tech": {
    giantWord: "TACTILE.",
    stripGradient: "from-[#232730] via-[#151820] to-[#0c0d11]",
    accent: "#9BB8F5",
  },
  "modular-carry": {
    giantWord: "MODULAR.",
    stripGradient: "from-[#1e2629] via-[#121719] to-[#0b0d0e]",
    accent: "#A4D3D8",
  },
  "ambient-lighting": {
    giantWord: "LUMINOUS.",
    stripGradient: "from-[#362815] via-[#1d160c] to-[#0e0c09]",
    accent: "#F2CE7A",
  },
  "studio-vessels": {
    giantWord: "STONEWARE.",
    stripGradient: "from-[#2b231e] via-[#191411] to-[#0e0b09]",
    accent: "#E0B99B",
  },
};

const FAQ_ITEMS = [
  {
    q: "How does the 50% off the 2nd item offer work automatically?",
    a: "Add any two BOGO-eligible hardware pieces or vessels into your cart. The server automatically discounts 50% off the lower-priced eligible unit per pair and stacks with coupon codes KINETA10 or WELCOME200.",
  },
  {
    q: "What materials and warranties back Kineta instruments?",
    a: "Every metal desk piece is CNC-machined from Grade-5 Ti-6Al-4V titanium, C360 free-machining brass, or 6063 aluminum. Mechanical gear carries a 5-year replacement cover; powered lamps and encoders carry 2-year cover.",
  },
  {
    q: "How fast are deliveries dispatched across India?",
    a: "In-stock orders dispatch within 24 business hours from Lower Parel, Mumbai. Prepaid air delivery unlocks free shipping above ₹1,499 with live tracking in 2–3 metro days.",
  },
  {
    q: "Can our studio order engraved onboarding kits with GST billing?",
    a: "Yes. Open the Custom 3-Piece Studio Kit builder for instant personal bundles, or expand Corporate Gifting below under Work With Kineta for laser engraving and bulk GST invoicing.",
  },
];

const WORK_WITH_OPTIONS: Array<{
  num: string;
  kind: "collaborate" | "popups" | "gifting" | "partners" | "careers";
  label: string;
  teaser: string;
  summary: string;
}> = [
  {
    num: "01",
    kind: "collaborate",
    label: "Collaborate",
    teaser: "Co-create limited anodized finishes and editions with us.",
    summary:
      "Work directly with Kineta industrial designers on numbered studio releases, signature ink/alloy runs, and creator desk collections.",
  },
  {
    num: "02",
    kind: "popups",
    label: "Pop-ups",
    teaser: "Host tactile hardware testing bars at your venue.",
    summary:
      "Bring weighted titanium pens, cordless brass lighting, and rotary controllers to design markets, specialty roasteries, and conferences.",
  },
  {
    num: "03",
    kind: "gifting",
    label: "Corporate Gifting",
    teaser: "Custom laser engraving and foil presentation crates.",
    summary:
      "Bespoke studio hampers with GST tax invoices, custom foam inserts, and individual monogram engraving for teams of 15 to 2,000+.",
  },
  {
    num: "04",
    kind: "partners",
    label: "Retail Partners",
    teaser: "Stock precision desk hardware in curated stores.",
    summary:
      "Dedicated countertop acrylic display plinths and wholesale margin tiers for independent design shops and architectural bookstores.",
  },
  {
    num: "05",
    kind: "careers",
    label: "Careers",
    teaser: "Join industrial engineers and storytellers in Mumbai.",
    summary:
      "Openings across Fusion/SolidWorks CAD prototyping, QMK/VIA embedded firmware, fulfillment ops, and editorial art direction.",
  },
];

function AnimatedMetric({
  target,
  suffix = "",
  decimals = 0,
}: {
  target: number;
  suffix?: string;
  decimals?: number;
}) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const duration = 950;
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(target * eased);
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);

  const formatted = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-IN");
  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}

export function HomePage() {
  const { categories, products, audience, setAudience, showToast } = useStore();

  const [bentoMode, setBentoMode] = useState<"products" | "experiences">("products");
  const [activePickTab, setActivePickTab] = useState<string>("bogo");
  const [priceTab, setPriceTab] = useState<"under999" | "1000-1499" | "1500-2499" | "flagship">(
    "1000-1499",
  );
  const [lookbookIndex, setLookbookIndex] = useState(0);
  const [polaroidIndex, setPolaroidIndex] = useState(0);
  const [openWorldSlug, setOpenWorldSlug] = useState<string>("machined-desk");
  const [openWorkKind, setOpenWorkKind] = useState<
    "collaborate" | "popups" | "gifting" | "partners" | "careers" | null
  >("gifting");
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [kitModalOpen, setKitModalOpen] = useState(false);
  const [finderModalOpen, setFinderModalOpen] = useState(false);
  const [journalPosts, setJournalPosts] = useState<JournalPost[]>([]);

  const [inqName, setInqName] = useState("");
  const [inqEmail, setInqEmail] = useState("");
  const [inqCompany, setInqCompany] = useState("");
  const [inqMessage, setInqMessage] = useState("");
  const [inqSending, setInqSending] = useState(false);

  useEffect(() => {
    api
      .journal()
      .then((res) => setJournalPosts(res.posts))
      .catch(() => {});
  }, []);

  const audienceFiltered = useMemo(() => {
    if (audience === "all") return products;
    return products.filter((p) => p.audience === audience || p.audience === "both");
  }, [products, audience]);

  const newReleaseStories = useMemo(() => {
    const prioritized = [
      ...audienceFiltered.filter((p) => p.isNew),
      ...audienceFiltered.filter((p) => !p.isNew),
    ];
    return prioritized.slice(0, 7);
  }, [audienceFiltered]);

  const topPicks = useMemo(() => {
    if (activePickTab === "bogo") {
      return audienceFiltered.filter((p) => p.isBogoEligible).slice(0, 7);
    }
    return audienceFiltered.filter((p) => p.category.slug === activePickTab).slice(0, 7);
  }, [audienceFiltered, activePickTab]);

  const priceFiltered = useMemo(() => {
    return audienceFiltered
      .filter((p) => {
        if (priceTab === "under999") return p.priceInr <= 999;
        if (priceTab === "1000-1499") return p.priceInr >= 1000 && p.priceInr <= 1499;
        if (priceTab === "1500-2499") return p.priceInr >= 1500 && p.priceInr <= 2499;
        return p.priceInr >= 2500;
      })
      .slice(0, 7);
  }, [audienceFiltered, priceTab]);

  const activeSpread = LOOKBOOK_SPREADS[lookbookIndex] ?? LOOKBOOK_SPREADS[0];
  const orderedPolaroids = useMemo(() => {
    return POLAROID_REVIEWS.map(
      (_, offset) => POLAROID_REVIEWS[(polaroidIndex + offset) % POLAROID_REVIEWS.length]!,
    );
  }, [polaroidIndex]);

  const coverStory = journalPosts[0];
  const sideStories = journalPosts.slice(1, 3);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openWorkKind || !inqName.trim() || !inqEmail.trim() || inqMessage.trim().length < 5) {
      showToast("Please complete name, valid email, and brief details.");
      return;
    }
    setInqSending(true);
    try {
      const res = await api.submitInquiry({
        kind: openWorkKind,
        name: inqName.trim(),
        email: inqEmail.trim(),
        company: inqCompany.trim(),
        message: inqMessage.trim(),
      });
      showToast(res.message);
      setInqName("");
      setInqEmail("");
      setInqCompany("");
      setInqMessage("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not send inquiry");
    } finally {
      setInqSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#15130F] text-[#1A1A1A]">
      {/* 1. MESMERIZE HERO BANNER WITH STAGGERED ENTRANCE & SCROLL PARALLAX */}
      <section className="relative flex min-h-[600px] sm:min-h-[660px] items-center overflow-hidden bg-[#0B0B0C] pt-28 sm:pt-32 pb-14 text-[#FDFCF6]">
        <ParallaxHeroMedia
          src="/images/hero-desk.jpg"
          alt="Kineta architectural titanium hardware and rotary desk setup"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, #0B0B0C 0%, rgba(11,11,12,0.88) 42%, rgba(11,11,12,0.35) 75%, rgba(11,11,12,0.2) 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#15130F] to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1370px] px-4 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E6C678]">
              STUDIO DROP OFFER
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.06] text-white sm:text-[54px]">
              Precision Objects:
              <br />
              <span className="text-[#E6C678]">50% off</span> the 2nd item
            </h1>

            {/* 3 Micro-Benefit Pills matching Mesmerize Hero */}
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                Buy any 2 · Auto BOGO50
              </span>
              <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                Free USB-C Cable over ₹1,999
              </span>
              <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                Free Express over ₹1,499
              </span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/collections/bogo"
                className="btn-shine inline-flex items-center gap-2 rounded-full bg-[#F5EED8] px-7 py-3 text-sm font-semibold text-[#0B0B0C] shadow-lg transition hover:bg-white"
              >
                <span>Shop the offer</span>
                <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                onClick={() => setKitModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <Wand2 size={15} />
                <span>Build Studio Kit</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. SHOP FOR AUDIENCE PILL SWITCH */}
      <section className="bg-[#15130F] pt-3 pb-8 text-center">
        <div className="mx-auto max-w-[1370px] px-4 flex flex-col items-center gap-2.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Shop for
          </span>
          <div className="inline-flex rounded-full border border-white/15 bg-white/5 p-1">
            {(
              [
                { key: "all", label: "All Hardware" },
                { key: "everyday", label: "Everyday" },
                { key: "studio", label: "Deep Studio" },
              ] as const
            ).map((opt) => {
              const active = audience === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAudience(opt.key)}
                  className={`relative rounded-full px-5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "text-[#0B0B0C]" : "text-white/70 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="homeAudienceIndicator"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#FDFCF6]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. DARK STORY BENTO ("WHAT'S NEW AT KINETA" - 7 STORY CARDS) */}
      <section className="bg-[#15130F] pt-6 pb-20 text-[#FDFCF6]">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <RevealSection className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold text-white sm:text-[40px]">
                What&apos;s new at Kineta
              </h2>
              <div className="mt-4 inline-flex rounded-full border border-white/15 bg-white/5 p-1">
                {(["products", "experiences"] as const).map((tab) => {
                  const active = bentoMode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setBentoMode(tab)}
                      className={`relative rounded-full px-5 py-1.5 text-xs font-semibold transition-colors ${
                        active ? "text-[#0B0B0C]" : "text-white/70 hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="whatsNewPill"
                          transition={{ type: "spring", stiffness: 360, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#F5EED8]"
                        />
                      )}
                      <span className="relative z-10">
                        {tab === "products" ? "Products" : "Experiences"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Link
              to="/collections/new"
              className="text-xs font-semibold text-[#E6C678] hover:underline"
            >
              See all new drops →
            </Link>
          </RevealSection>

          <AnimatePresence mode="wait">
            {bentoMode === "products" ? (
              <motion.div
                key="products"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="grid gap-5 md:grid-cols-3"
              >
                {newReleaseStories.map((item, idx) => {
                  const isWideSeventh = idx === 6;
                  return (
                    <Link
                      key={item.id}
                      to={`/products/${item.slug}`}
                      className={`group flex flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#1B1915] transition-all duration-300 hover:-translate-y-1 hover:border-[#E6C678]/40 ${
                        isWideSeventh ? "md:col-span-3 md:grid md:grid-cols-12" : ""
                      }`}
                    >
                      <div
                        className={`relative overflow-hidden bg-black ${
                          isWideSeventh
                            ? "aspect-[4/3] md:aspect-auto md:col-span-5"
                            : "aspect-[4/3]"
                        }`}
                      >
                        <img
                          src={item.variants[0]?.imageUrl ?? "/images/prod-pen-1.jpg"}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                        {item.badge && (
                          <span className="absolute top-3 left-3 rounded-full bg-[#0B0B0C]/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E6C678]">
                            {item.badge}
                          </span>
                        )}
                      </div>

                      <div
                        className={`flex flex-1 flex-col justify-between p-6 ${
                          isWideSeventh ? "md:col-span-7 md:p-8" : ""
                        }`}
                      >
                        <div>
                          <h3 className="font-display text-xl font-semibold text-white group-hover:text-[#E6C678] transition-colors">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                            {item.subtitle}
                          </p>
                          <div className="mt-4 border-l-2 border-[#E6C678]/70 pl-3 text-xs leading-relaxed text-white/75">
                            <span className="font-semibold text-[#E6C678]">Why we made it: </span>
                            {item.whyWeMadeIt}
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                          <span className="font-display text-base font-semibold text-white">
                            From {formatInr(item.priceInr)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#E6C678] group-hover:translate-x-1 transition-transform">
                            See the piece <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key="experiences"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="grid gap-6 md:grid-cols-2"
              >
                <div className="rounded-[24px] border border-white/10 bg-[#1B1915] p-8">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#E6C678]">
                    BUNDLE BUILDER
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                    Custom 3-Piece Studio Kit
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    Pair one Writing Tool, one Tactile Audio piece, and one Lighting or Carry
                    staple. Adds cleanly to your bag with automatic promo calculations.
                  </p>
                  <button
                    type="button"
                    onClick={() => setKitModalOpen(true)}
                    className="btn-shine mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B6FD8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2C5AC0]"
                  >
                    Launch Kit Builder
                    <ArrowRight size={15} />
                  </button>
                </div>

                <div className="rounded-[24px] border border-white/10 bg-[#1B1915] p-8">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#E6C678]">
                    CURATION ENGINE
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                    60-Second Hardware Finder
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    Answer three tactile prompts around desk materiality, workflow cadence, and
                    lighting warmth to reveal three matched pieces.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFinderModalOpen(true)}
                    className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    Start Style Finder
                    <Wand2 size={15} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 4. CREAM SECTION: OUR TOP PICKS (7 CARDS + FLOATING COBALT "SEE ALL" CARD) */}
      <section className="bg-[#FDFCF6] py-16 sm:py-22">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <RevealSection className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
              SHOP NOW
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#1A1A1A] sm:text-[38px]">
              Our top picks
            </h2>
          </RevealSection>

          <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
            {[
              { slug: "bogo", name: "Buy 1 Get 1 Free" },
              ...categories.map((c) => ({ slug: c.slug, name: c.name })),
            ].map((tab) => {
              const active = activePickTab === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => setActivePickTab(tab.slug)}
                  className={`relative shrink-0 rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                    active ? "text-white" : "border border-black/15 bg-white text-[#1A1A1A]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="topPicksPill"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#0B0B0C]"
                    />
                  )}
                  <span className="relative z-10">{tab.name}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {topPicks.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}

            {/* 8th See-all card with floating Cobalt arrow matching Mesmerize */}
            <Link
              to={`/collections/${activePickTab}`}
              className="group flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-black/10 bg-white p-7 text-center transition hover:shadow-xl"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#3B6FD8] text-white shadow-md transition-transform duration-300 group-hover:scale-110">
                <ArrowRight size={20} />
              </span>
              <p className="mt-4 font-display text-base font-semibold text-[#1A1A1A]">
                See all{" "}
                {activePickTab === "bogo"
                  ? "BOGO Offers"
                  : categories.find((c) => c.slug === activePickTab)?.name ?? "Products"}
              </p>
              <span className="mt-1 text-xs text-neutral-500">Full catalog &amp; filters</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. DUAL GRAPHIC FEATURE CARDS (RADIAL WHEEL & COBALT STUDIO ORB) */}
      <section className="bg-[#FDFCF6] pb-18">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="mb-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
              MADE FOR YOU
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#1A1A1A] sm:text-[38px]">
              Build it yourself, or let the studio choose
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* LEFT: Radial 12-Finish Alloy Wheel Graphic */}
            <button
              type="button"
              onClick={() => setKitModalOpen(true)}
              className="group flex flex-col sm:flex-row items-center gap-6 rounded-[24px] border border-black/10 bg-white p-7 text-left shadow-xs transition hover:shadow-xl"
            >
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 160 160"
                  className="h-full w-full transition-transform duration-700 ease-out group-hover:rotate-45"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r="56"
                    fill="none"
                    stroke="rgba(11,11,12,0.08)"
                    strokeWidth="2"
                  />
                  {[
                    "#1A1A1A",
                    "#8D9199",
                    "#C69B42",
                    "#3B6FD8",
                    "#53321D",
                    "#2E403B",
                    "#E6C678",
                    "#4A4E57",
                    "#A05A3C",
                    "#21242B",
                    "#B5B8BE",
                    "#73541C",
                  ].map((color, idx) => {
                    const angle = (idx / 12) * Math.PI * 2;
                    const cx = 80 + Math.cos(angle) * 56;
                    const cy = 80 + Math.sin(angle) * 56;
                    return (
                      <circle
                        key={color}
                        cx={cx}
                        cy={cy}
                        r="10"
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    );
                  })}
                  <circle cx="80" cy="80" r="18" fill="#F4F0E2" stroke="#1A1A1A" strokeWidth="1.5" />
                </svg>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#3B6FD8]">
                  CUSTOM DESK KIT BUILDER
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#1A1A1A]">
                  Design your own 3-piece desk setup
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#3B6FD8] group-hover:translate-x-1 transition-transform">
                  Start building <ArrowRight size={14} />
                </span>
              </div>
            </button>

            {/* RIGHT: Deep Midnight Cobalt Studio Finder Card */}
            <button
              type="button"
              onClick={() => setFinderModalOpen(true)}
              className="group relative flex flex-col sm:flex-row items-center gap-6 overflow-hidden rounded-[24px] p-7 text-left text-white shadow-lg transition hover:shadow-2xl"
              style={{
                background: "linear-gradient(125deg, #091330 0%, #102559 55%, #1D3F8C 100%)",
              }}
            >
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <div className="absolute inset-3 rounded-full border border-[#E6C678]/35 transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 rounded-full border border-dashed border-white/20 animate-stamp-spin" />
                <div
                  className="h-20 w-20 rounded-full shadow-2xl transition-transform duration-500 group-hover:scale-105"
                  style={{
                    background:
                      "radial-gradient(circle at 35% 30%, #FFF3CE 0%, #E6C678 48%, #7C5C1E 100%)",
                    boxShadow: "0 0 42px rgba(230, 198, 120, 0.45)",
                  }}
                />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6C678]">
                  FREE WORKSPACE DIAGNOSTIC
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-semibold text-white">
                  Which alloy &amp; acoustic gear fits you?
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#E6C678] group-hover:translate-x-1 transition-transform">
                  Find my setup <Compass size={14} />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 6. AS SEEN ON EDITORIAL MARQUEE */}
      <section className="overflow-hidden border-y border-black/10 bg-[#FDFCF6] py-6">
        <div className="animate-marquee flex items-center gap-14 whitespace-nowrap font-display text-sm font-bold uppercase tracking-[0.28em] text-neutral-500">
          {[
            "AS SEEN ON",
            "WIRED INDIA",
            "GQ DESIGN EDIT",
            "MONOCLE",
            "ARCHITECTURAL DIGEST",
            "CORE77",
            "WALLPAPER*",
            "AS SEEN ON",
            "WIRED INDIA",
            "GQ DESIGN EDIT",
            "MONOCLE",
            "ARCHITECTURAL DIGEST",
            "CORE77",
            "WALLPAPER*",
          ].map((entry, idx) => (
            <span key={`${entry}-${idx}`} className="inline-flex items-center gap-6">
              <span>{entry}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6FD8]" />
            </span>
          ))}
        </div>
      </section>

      {/* 7. DARK INTERACTIVE 3D LOOKBOOK MAGAZINE ("IN STUDIO") */}
      <section className="bg-[#0F0E0C] py-18 text-[#FDFCF6] sm:py-24">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left: 3D Page-Flip Magazine Book Spread */}
            <div className="magazine-perspective lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSpread.chapter}
                  initial={{ opacity: 0, rotateY: 14, x: 24 }}
                  animate={{ opacity: 1, rotateY: 0, x: 0 }}
                  exit={{ opacity: 0, rotateY: -14, x: -24 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="relative overflow-hidden rounded-[22px] border border-white/15 bg-[#15130F] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
                    <span>KINETA STUDIO EDITION</span>
                    <span className="text-[#E6C678]">ISSUE 04</span>
                  </div>

                  <div className="relative aspect-[4/4.3] overflow-hidden">
                    <img
                      src={activeSpread.image}
                      alt={activeSpread.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-[#0B0B0C]/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-7">
                      <span className="inline-block rounded-full bg-[#E6C678] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#0B0B0C]">
                        {activeSpread.tag}
                      </span>
                      <h3 className="mt-3 font-display text-3xl font-semibold text-white">
                        {activeSpread.title}
                      </h3>
                      <p className="mt-2 text-sm italic text-white/80">
                        {activeSpread.pullQuote}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-[#11100D] px-6 py-4">
                    <Link
                      to={activeSpread.ctaHref}
                      className="text-xs font-semibold text-[#E6C678] hover:underline"
                    >
                      {activeSpread.ctaLabel} →
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setLookbookIndex((i) => (i + 1) % LOOKBOOK_SPREADS.length)
                      }
                      className="rounded-full bg-[#E6C678] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B0B0C] hover:bg-white"
                    >
                      Turn page →
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right: Headline + 5-Thumbnail Clickable Filmstrip */}
            <div className="space-y-6 lg:col-span-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E6C678]">
                  {activeSpread.chapter}
                </p>
                <h2 className="mt-2 font-display text-4xl font-semibold text-white sm:text-[48px]">
                  Spotted on real desks.
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                  {activeSpread.caption}
                </p>
              </div>

              {/* Filmstrip thumbnails */}
              <div className="flex gap-3 overflow-x-auto pb-2">
                {LOOKBOOK_SPREADS.map((spread, idx) => (
                  <button
                    key={spread.chapter}
                    type="button"
                    aria-label={`Jump to lookbook spread ${idx + 1}`}
                    onClick={() => setLookbookIndex(idx)}
                    className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      idx === lookbookIndex
                        ? "border-[#E6C678] scale-105"
                        : "border-white/15 opacity-55 hover:opacity-90"
                    }`}
                  >
                    <img
                      src={spread.image}
                      alt={spread.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  aria-label="Previous lookbook spread"
                  onClick={() =>
                    setLookbookIndex(
                      (i) => (i - 1 + LOOKBOOK_SPREADS.length) % LOOKBOOK_SPREADS.length,
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                >
                  <ArrowLeft size={16} />
                </button>
                <span className="text-xs font-semibold text-white/65">
                  0{lookbookIndex + 1} / 0{LOOKBOOK_SPREADS.length}
                </span>
                <button
                  type="button"
                  aria-label="Next lookbook spread"
                  onClick={() => setLookbookIndex((i) => (i + 1) % LOOKBOOK_SPREADS.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. WARM SAND SECTION: GREAT PICKS AT EVERY PRICE */}
      <section className="bg-[#F4F0E2] py-16 sm:py-22">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                SHOP BY BUDGET
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#1A1A1A] sm:text-[38px]">
                Great picks at every price
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "under999", label: "Under ₹999" },
                  { id: "1000-1499", label: "₹1,000 – ₹1,499" },
                  { id: "1500-2499", label: "₹1,500 – ₹2,499" },
                  { id: "flagship", label: "₹2,500+" },
                ] as const
              ).map((tier) => {
                const active = priceTab === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setPriceTab(tier.id)}
                    className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      active ? "text-white" : "border border-black/15 bg-white text-[#1A1A1A]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="budgetPill"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[#0B0B0C]"
                      />
                    )}
                    <span className="relative z-10">{tier.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {priceFiltered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            <Link
              to="/collections/all"
              className="group flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-black/10 bg-white p-7 text-center transition hover:shadow-xl"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#3B6FD8] text-white shadow-md transition-transform group-hover:scale-110">
                <ArrowRight size={20} />
              </span>
              <p className="mt-4 font-display text-base font-semibold">See all price tiers</p>
            </Link>
          </div>
        </div>
      </section>

      {/* 9. STACKED POLAROID CUSTOMER REVIEWS + 10. ANIMATED METRICS */}
      <section className="bg-[#FDFCF6] py-16 sm:py-22">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div
            className="relative grid items-center gap-10 overflow-hidden rounded-[28px] p-8 sm:p-12 lg:grid-cols-12"
            style={{
              background: "linear-gradient(120deg, #F8F4EA 0%, #EFE6D5 55%, #DFD1BC 100%)",
            }}
          >
            {/* Rotating Circular Verified Stamp */}
            <svg
              viewBox="0 0 120 120"
              className="animate-stamp-spin pointer-events-none absolute top-6 left-1/2 hidden h-24 w-24 -translate-x-1/2 opacity-25 lg:block"
            >
              <defs>
                <path
                  id="stampPath"
                  d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0"
                />
              </defs>
              <text fill="#1A1A1A" fontSize="9.5" fontWeight="700" letterSpacing="3">
                <textPath href="#stampPath">
                  CUSTOMER APPROVED · VERIFIED STUDIO ·
                </textPath>
              </text>
            </svg>

            <div className="lg:col-span-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                REAL DESKS · REAL BUYERS
              </p>
              <h2 className="mt-2 font-display text-4xl font-semibold leading-[1.06] text-[#1A1A1A] sm:text-[50px]">
                Built, loved, reviewed.
              </h2>
              <p className="mt-4 text-sm text-neutral-600">
                Click through unfiltered Polaroid notes from founders and designers who put Kineta
                through daily work.
              </p>
              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Previous customer polaroid"
                  onClick={() =>
                    setPolaroidIndex(
                      (i) => (i - 1 + POLAROID_REVIEWS.length) % POLAROID_REVIEWS.length,
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white hover:bg-black/5"
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Next customer polaroid"
                  onClick={() => setPolaroidIndex((i) => (i + 1) % POLAROID_REVIEWS.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white hover:bg-black/5"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            {/* Layered Physical Polaroid Deck */}
            <div className="relative flex min-h-[380px] items-center justify-center lg:col-span-7">
              {orderedPolaroids
                .slice(0, 3)
                .reverse()
                .map((card, stackPos, arr) => {
                  const isFront = stackPos === arr.length - 1;
                  const tilt = isFront ? 0 : stackPos === 0 ? -7 : 5;
                  return (
                    <motion.div
                      key={card.id}
                      layout
                      initial={{ scale: 0.94, rotate: tilt + 4, opacity: 0.7 }}
                      animate={{
                        scale: isFront ? 1 : 0.96 - (arr.length - 1 - stackPos) * 0.03,
                        rotate: tilt,
                        x: isFront ? 0 : stackPos === 0 ? -24 : 20,
                        y: (arr.length - 1 - stackPos) * 6,
                        opacity: 1,
                      }}
                      transition={{ type: "spring", stiffness: 260, damping: 24 }}
                      onClick={() => {
                        if (isFront) {
                          setPolaroidIndex((i) => (i + 1) % POLAROID_REVIEWS.length);
                        }
                      }}
                      className={`w-full max-w-sm rounded-2xl border border-black/10 bg-white p-4 pb-6 shadow-2xl ${
                        isFront ? "relative z-30 cursor-pointer" : "absolute z-10 pointer-events-none"
                      }`}
                    >
                      <div className="aspect-[16/11] overflow-hidden rounded-xl bg-[#0B0B0C]">
                        <img
                          src={card.image}
                          alt={card.productName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="mt-4 px-1">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: card.rating }).map((_, idx) => (
                            <Star key={idx} size={13} fill="currentColor" />
                          ))}
                        </div>
                        <p className="mt-2 font-display text-base font-medium leading-snug text-[#1A1A1A]">
                          &ldquo;{card.quote}&rdquo;
                        </p>
                        <div className="mt-3 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#1A1A1A]">
                            {card.author} · <span className="text-neutral-500">{card.role}</span>
                          </span>
                          <Link
                            to={`/products/${card.productSlug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-semibold text-[#3B6FD8] hover:underline"
                          >
                            View →
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
            </div>
          </div>

          {/* 3 Large Cobalt Trust Counters matching Mesmerize */}
          <div className="mt-14 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
              Made in Mumbai, Shipped Across India
            </h2>
            <div className="mt-8 grid grid-cols-3 gap-6 max-w-3xl mx-auto">
              <div>
                <div className="font-display text-3xl font-bold text-[#3B6FD8] sm:text-5xl">
                  <AnimatedMetric target={5} suffix="+" />
                </div>
                <p className="mt-1 text-xs text-neutral-500">Hardware worlds</p>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-[#3B6FD8] sm:text-5xl">
                  <AnimatedMetric target={18} suffix="K+" />
                </div>
                <p className="mt-1 text-xs text-neutral-500">Reviews received</p>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-[#3B6FD8] sm:text-5xl">
                  <AnimatedMetric target={48} suffix="K+" />
                </div>
                <p className="mt-1 text-xs text-neutral-500">Objects delivered</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10.5 INTERACTIVE TACTILE HARDWARE BENCHMARK LAB */}
      <TactileHardwareLab />

      {/* 11. FIVE WORLDS. ONE BRAND. — FULL-WIDTH STACKED HORIZONTAL ACCORDION BANDS */}
      <section className="bg-[#0E0C0A] py-16 text-[#FDFCF6] sm:py-20">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8 mb-8 text-center">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-[0.06em] text-white sm:text-4xl">
            Five Worlds. One Brand.
          </h2>
        </div>

        <div className="divide-y divide-white/15 border-y border-white/15">
          {categories.map((cat, idx) => {
            const isOpen = openWorldSlug === cat.slug;
            const theme = WORLD_THEMES[cat.slug] ?? WORLD_THEMES["machined-desk"]!;
            return (
              <div
                key={cat.id}
                className={`relative overflow-hidden bg-gradient-to-r ${theme.stripGradient}`}
              >
                {!isOpen ? (
                  <button
                    type="button"
                    onClick={() => setOpenWorldSlug(cat.slug)}
                    className="mx-auto flex w-full max-w-[1370px] items-center justify-between px-4 py-4 sm:px-8 text-left transition hover:bg-white/5"
                  >
                    <span className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white/80">
                      0{idx + 1}. {cat.name}
                    </span>
                    <ChevronDown size={18} className="text-white/50" />
                  </button>
                ) : (
                  <motion.div
                    initial={{ opacity: 0.5 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.35 }}
                    className="relative flex min-h-[280px] sm:min-h-[320px] items-center overflow-hidden"
                  >
                    <img
                      src={cat.heroImage}
                      alt={cat.name}
                      className="absolute right-0 top-0 h-full w-full sm:w-2/3 object-cover opacity-55"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(14,12,10,0.96) 0%, rgba(14,12,10,0.82) 45%, rgba(14,12,10,0.2) 100%)",
                      }}
                    />
                    <div className="relative z-10 mx-auto flex w-full max-w-[1370px] flex-col sm:flex-row sm:items-end justify-between gap-6 px-4 py-10 sm:px-8">
                      <div>
                        <span
                          className="text-xs font-bold uppercase tracking-[0.2em]"
                          style={{ color: theme.accent }}
                        >
                          0{idx + 1}. {cat.badge}
                        </span>
                        <h3 className="mt-2 font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-6xl">
                          {theme.giantWord}
                        </h3>
                        <p className="mt-3 max-w-md text-sm text-white/80">{cat.tagline}</p>
                      </div>

                      <Link
                        to={`/collections/${cat.slug}`}
                        className="btn-shine inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#0B0B0C] shadow-lg hover:bg-[#F4F0E2]"
                      >
                        <span>Experience It</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 12. WORK WITH KINETA (EDITORIAL FULL-WIDTH ROWS) */}
      <section className="bg-[#FDFCF6] py-16 sm:py-22">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                BEYOND THE STORE
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#1A1A1A] sm:text-5xl">
                Work with Kineta.
              </h2>
            </div>
            <p className="text-xs text-neutral-500">
              Five ways in, whether you make, host, stock, or build.
            </p>
          </div>

          <div className="divide-y divide-black/15 border-y border-black/15">
            {WORK_WITH_OPTIONS.map((opt) => {
              const isOpen = openWorkKind === opt.kind;
              return (
                <div key={opt.kind}>
                  <button
                    type="button"
                    onClick={() => setOpenWorkKind(isOpen ? null : opt.kind)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 py-6 text-left hover:bg-black/[0.02] px-2 transition-colors"
                  >
                    <div className="flex items-center gap-4 sm:gap-8">
                      <span className="text-xs font-bold text-neutral-400">{opt.num}</span>
                      <span className="font-display text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
                        {opt.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-neutral-600">
                      <span className="hidden sm:inline">{opt.teaser}</span>
                      <ArrowRight
                        size={16}
                        className={`transition-transform duration-300 ${isOpen ? "rotate-90 text-[#3B6FD8]" : ""}`}
                      />
                    </div>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 bg-white p-6 sm:p-8 mb-4 rounded-2xl border border-black/10 lg:grid-cols-12">
                          <div className="lg:col-span-5">
                            <p className="text-xs font-bold uppercase tracking-widest text-[#3B6FD8]">
                              {opt.label}
                            </p>
                            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                              {opt.summary}
                            </p>
                          </div>
                          <form
                            onSubmit={handleInquirySubmit}
                            className="grid gap-3 sm:grid-cols-2 lg:col-span-7"
                          >
                            <input
                              type="text"
                              required
                              value={inqName}
                              onChange={(e) => setInqName(e.target.value)}
                              placeholder="Your Full Name"
                              className="rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm outline-none focus:border-[#0B0B0C]"
                            />
                            <input
                              type="email"
                              required
                              value={inqEmail}
                              onChange={(e) => setInqEmail(e.target.value)}
                              placeholder="Work Email Address"
                              className="rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm outline-none focus:border-[#0B0B0C]"
                            />
                            <input
                              type="text"
                              value={inqCompany}
                              onChange={(e) => setInqCompany(e.target.value)}
                              placeholder="Studio / Company (optional)"
                              className="sm:col-span-2 rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm outline-none focus:border-[#0B0B0C]"
                            />
                            <textarea
                              required
                              rows={2}
                              value={inqMessage}
                              onChange={(e) => setInqMessage(e.target.value)}
                              placeholder="Tell us estimated quantities, timeline, or idea..."
                              className="sm:col-span-2 rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm outline-none focus:border-[#0B0B0C]"
                            />
                            <button
                              type="submit"
                              disabled={inqSending}
                              className="btn-shine sm:col-span-2 rounded-full bg-[#0B0B0C] py-3 text-sm font-semibold text-white hover:bg-[#3B6FD8] disabled:opacity-60"
                            >
                              {inqSending ? "Sending inquiry..." : "Send Partnership Request"}
                            </button>
                          </form>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. FAQ SPLIT + ANIMATED DISPATCH CARD */}
      <section className="bg-[#FDFCF6] pb-20">
        <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="divide-y divide-black/10 border-y border-black/10 lg:col-span-7">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-base font-medium text-[#1A1A1A] sm:text-lg">
                        {item.q}
                      </span>
                      <ChevronDown
                        size={17}
                        className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col justify-between rounded-[24px] border border-black/10 bg-[#F4F0E2] p-8 lg:col-span-5">
              <div>
                <h2 className="font-display text-4xl font-light text-[#1A1A1A]">FAQ</h2>
                <div className="mt-4 flex items-center gap-3 text-xs text-neutral-700">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#3B6FD8] shadow-xs">
                    <Clock size={16} />
                  </span>
                  <div>
                    <p className="font-semibold text-[#1A1A1A]">Mumbai Studio Desk</p>
                    <p>Mon–Sat · 10 AM – 6 PM IST</p>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white p-4 text-xs">
                  <Truck size={20} className="animate-truck shrink-0 text-[#3B6FD8]" />
                  <span>Same-day express courier pickup from Lower Parel</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/pages/track-order"
                  className="btn-shine rounded-full bg-[#3B6FD8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2C5AC0]"
                >
                  Track an Order →
                </Link>
                <Link
                  to="/pages/warranty"
                  className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#1A1A1A]"
                >
                  5-Yr Warranty
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 14. BROADSHEET NEWSPAPER "THE KINETA JOURNAL" (#F4F0E2) */}
      {journalPosts.length > 0 && (
        <section className="border-t border-black/20 bg-[#F4F0E2] py-16 sm:py-22 text-[#1A1A1A]">
          <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
            {/* Masthead Newspaper Frame */}
            <div className="border-y-2 border-black py-2 text-center text-[10px] font-bold uppercase tracking-[0.26em] text-neutral-700">
              VOL. 4 · MUMBAI · STUDIO EDITION IV
            </div>
            <div className="py-6 text-center border-b border-black/30">
              <h2 className="font-display text-5xl font-bold tracking-tight text-[#111111] sm:text-7xl">
                The Kineta Journal
              </h2>
            </div>
            <div className="flex items-center justify-between border-b-2 border-black py-2 text-[11px] font-bold uppercase tracking-widest">
              <span>KNOW IT ALL · MATERIAL FIELD NOTES</span>
              <Link to="/journal" className="hover:text-[#3B6FD8]">
                ALL STORIES →
              </Link>
            </div>

            <div className="mt-8 grid gap-10 lg:grid-cols-12">
              {coverStory && (
                <Link
                  to={`/journal/${coverStory.slug}`}
                  className="group lg:col-span-8 lg:border-r lg:border-black/20 lg:pr-10"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#3B6FD8]">
                    COVER STORY · {coverStory.category}
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-semibold text-[#111111] group-hover:text-[#3B6FD8] sm:text-5xl">
                    {coverStory.title}
                  </h3>
                  <div className="mt-5 grid gap-6 sm:grid-cols-12">
                    <div className="overflow-hidden rounded-xl border border-black/15 sm:col-span-7">
                      <img
                        src={coverStory.coverImage}
                        alt={coverStory.title}
                        className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-col justify-between sm:col-span-5">
                      <p className="text-sm leading-relaxed text-neutral-700 first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-4xl first-letter:font-bold first-letter:leading-none">
                        {coverStory.excerpt}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#3B6FD8]">
                        Continue reading full story <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
                </Link>
              )}

              <div className="flex flex-col divide-y divide-black/20 lg:col-span-4">
                <p className="pb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                  IN THIS ISSUE
                </p>
                {sideStories.map((post) => (
                  <Link
                    key={post.id}
                    to={`/journal/${post.slug}`}
                    className="group py-5 flex gap-4 items-start"
                  >
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="h-20 w-20 shrink-0 rounded-lg border border-black/15 object-cover"
                    />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        {post.category} · {post.readTime}
                      </span>
                      <h4 className="mt-1 font-display text-lg font-semibold leading-snug group-hover:text-[#3B6FD8]">
                        {post.title}
                      </h4>
                      <span className="mt-2 inline-block text-xs font-semibold text-[#3B6FD8]">
                        Read →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trust reassurance footer bridge */}
      <div className="border-t border-black/10 bg-[#FDFCF6] py-5 text-center text-xs text-neutral-600">
        <span className="inline-flex flex-wrap items-center justify-center gap-6 px-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[#3B6FD8]" /> 5-Year Mechanical Warranty
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Package size={14} className="text-[#3B6FD8]" /> Plastic-Free Presentation Crates
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles size={14} className="text-[#3B6FD8]" /> Automatic 50% off 2nd eligible item
          </span>
        </span>
      </div>

      <CustomKitModal open={kitModalOpen} onClose={() => setKitModalOpen(false)} />
      <StyleFinderModal open={finderModalOpen} onClose={() => setFinderModalOpen(false)} />
    </div>
  );
}
