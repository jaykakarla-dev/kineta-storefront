import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, RotateCcw, SlidersHorizontal, Sparkles, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";

import { api, type Product } from "../api/client";
import { ProductCard } from "../components/ProductCard";
import { useStore } from "../context/StoreContext";

const FINISH_CHIPS = [
  { label: "All", value: "" },
  { label: "Titanium", value: "Titanium" },
  { label: "Obsidian", value: "Obsidian" },
  { label: "Brass", value: "Brass" },
  { label: "Slate", value: "Slate" },
  { label: "Walnut", value: "Walnut" },
];

const BUDGET_CHIPS = [
  { label: "All Prices", min: undefined, max: undefined },
  { label: "Under ₹999", min: 0, max: 999 },
  { label: "₹1,000 – ₹1,999", min: 1000, max: 1999 },
  { label: "₹2,000+", min: 2000, max: undefined },
] as const;

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Highest Rated" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
] as const;

export function CollectionPage() {
  const { slug = "all" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, audience, setAudience } = useStore();

  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [chipMode, setChipMode] = useState<"finish" | "category" | "budget">("finish");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);

  const initialQ = searchParams.get("q") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [inStockOnly, setInStockOnly] = useState(searchParams.get("inStock") === "true");
  const [bogoOnly, setBogoOnly] = useState(searchParams.get("bogo") === "true" || slug === "bogo");
  const [finishFilter, setFinishFilter] = useState(searchParams.get("finish") ?? "");
  const [budgetIndex, setBudgetIndex] = useState(0);
  const [sortBy, setSortBy] = useState(searchParams.get("sort") ?? "featured");

  useEffect(() => {
    const closeOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  useEffect(() => {
    setSearchQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    setBogoOnly(slug === "bogo");
  }, [slug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const tier = BUDGET_CHIPS[budgetIndex] ?? BUDGET_CHIPS[0];

    api
      .products({
        category: slug,
        audience: audience === "all" ? undefined : audience,
        inStock: inStockOnly ? "true" : undefined,
        bogo: bogoOnly ? "true" : undefined,
        finish: finishFilter || undefined,
        minPrice: tier.min,
        maxPrice: tier.max,
        sort: sortBy,
        q: searchQuery.trim() || undefined,
      })
      .then((res) => {
        if (active) setItems(res.products);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, audience, inStockOnly, bogoOnly, finishFilter, budgetIndex, sortBy, searchQuery]);

  const activeCategory = categories.find((c) => c.slug === slug);

  const heroTitle =
    slug === "bogo"
      ? "BUY 1 GET 50% OFF 2ND"
      : slug === "new"
        ? "LATEST STUDIO DROPS"
        : (activeCategory?.name ?? "ALL PRECISION HARDWARE").toUpperCase();

  const heroSubtitle =
    slug === "bogo"
      ? "Pair any two marked tools, cable folios, or stoneware sets. Your 50% discount calculates automatically at checkout."
      : slug === "new"
        ? "Newly turned titanium instruments, cordless CRI 95+ brass lighting, and VX21 carry gear."
        : activeCategory?.description ??
          "Everything milled, anodised, or fired in our workshop — titanium pens, acoustic controls, and weatherproof carry in one view.";

  const resetFilters = () => {
    setSearchQuery("");
    setInStockOnly(false);
    setBogoOnly(slug === "bogo");
    setFinishFilter("");
    setBudgetIndex(0);
    setSortBy("featured");
    setAudience("all");
    setSearchParams({});
  };

  const activeSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label ?? "Featured";

  return (
    <div className="min-h-screen bg-[#FDFCF6]">
      {/* LAYERED WAVE TOPOGRAPHY HERO HEADER MATCHING MESMERIZE COLLECTION */}
      <section className="relative overflow-hidden bg-[#F7F3E9] pt-24 pb-16 text-[#1A1A1A]">
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-60 w-full opacity-90"
        >
          <path d="M0,110 C320,70 680,150 1440,85 L1440,360 L0,360 Z" fill="#E3DEC9" />
          <path d="M0,165 C410,120 820,210 1440,145 L1440,360 L0,360 Z" fill="#D0C7AD" />
          <path d="M0,220 C360,185 920,255 1440,205 L1440,360 L0,360 Z" fill="#B7AB8E" />
          <path d="M0,275 C460,245 980,295 1440,260 L1440,360 L0,360 Z" fill="#9C8D70" />
        </svg>

        <motion.div
          animate={{ y: [-6, 6, -6] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute top-24 right-[12%] hidden h-32 w-32 overflow-hidden rounded-full border-4 border-white/70 shadow-2xl md:block"
        >
          <img
            src={activeCategory?.heroImage ?? "/images/prod-audio-1.png"}
            alt={heroTitle}
            className="h-full w-full object-cover"
          />
        </motion.div>

        <div className="relative z-10 mx-auto max-w-[1370px] px-4 sm:px-8">
          <div className="inline-flex rounded-full border border-black/10 bg-white/85 p-1 shadow-xs backdrop-blur-xs">
            {(["all", "everyday", "studio"] as const).map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => setAudience(aud)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                  audience === aud
                    ? "bg-[#0B0B0C] text-white"
                    : "text-neutral-700 hover:text-black"
                }`}
              >
                {aud === "all" ? "All Setups" : aud}
              </button>
            ))}
          </div>

          <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-600">
            CERTIFIED STUDIO HARDWARE
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-[#15130F] sm:text-6xl">
            {heroTitle}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-700">
            {heroSubtitle}
          </p>

          <div className="mt-7 flex flex-wrap gap-8 text-left">
            <div>
              <p className="inline-flex items-center gap-1 font-display text-xl font-bold text-[#1A1A1A]">
                4.8 <Star size={15} className="fill-amber-500 text-amber-500" />
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-600">
                VERIFIED BUYERS
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#1A1A1A]">CNC Grade-5</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-600">
                CERTIFIED MATERIALS
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#1A1A1A]">5-Year</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-600">
                MECHANICAL WARRANTY
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CENTERED OFFER PILL BANNER */}
      <div className="relative z-20 -mt-5 flex justify-center px-4">
        <div className="offer-sheen inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E6C678] shadow-xl">
          <Sparkles size={13} />
          <span>STUDIO OFFER: 50% OFF THE 2ND ITEM + FREE DESK GIFT FROM ₹1,999</span>
        </div>
      </div>

      {/* FILTER MODE BAR + CUSTOM FRAMER MOTION SORT DROPDOWN */}
      <section className="sticky top-[74px] z-30 border-b border-black/10 bg-[#FDFCF6]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1370px] px-4 py-4 sm:px-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "finish", label: "BY FINISH" },
                { id: "budget", label: "BY PRICE" },
                { id: "category", label: "BY QUICK FILTER" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setChipMode(mode.id)}
                className={`rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                  chipMode === mode.id
                    ? "bg-[#0B0B0C] text-white"
                    : "text-neutral-600 hover:bg-black/5"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {chipMode === "finish" &&
              FINISH_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setFinishFilter(chip.value)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    finishFilter === chip.value
                      ? "bg-[#0B0B0C] text-white"
                      : "border border-black/15 bg-white text-[#1A1A1A] hover:border-black/40"
                  }`}
                >
                  {chip.label}
                </button>
              ))}

            {chipMode === "budget" &&
              BUDGET_CHIPS.map((tier, idx) => (
                <button
                  key={tier.label}
                  type="button"
                  onClick={() => setBudgetIndex(idx)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    budgetIndex === idx
                      ? "bg-[#0B0B0C] text-white"
                      : "border border-black/15 bg-white text-[#1A1A1A] hover:border-black/40"
                  }`}
                >
                  {tier.label}
                </button>
              ))}

            {chipMode === "category" && (
              <>
                <button
                  type="button"
                  onClick={() => setInStockOnly((v) => !v)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    inStockOnly
                      ? "bg-[#0B0B0C] text-white"
                      : "border border-black/15 bg-white text-[#1A1A1A]"
                  }`}
                >
                  In Stock Only
                </button>
                <button
                  type="button"
                  onClick={() => setBogoOnly((v) => !v)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    bogoOnly
                      ? "bg-[#3B6FD8] text-white"
                      : "border border-black/15 bg-white text-[#1A1A1A]"
                  }`}
                >
                  BOGO 50% Eligible
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#1A1A1A] hover:text-[#3B6FD8]"
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
              </button>
              <button
                type="button"
                onClick={() => setInStockOnly((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  inStockOnly ? "bg-[#0B0B0C] text-white" : "bg-black/5 text-neutral-700"
                }`}
              >
                In Stock Only
              </button>
              <button
                type="button"
                onClick={() => setBogoOnly((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  bogoOnly ? "bg-[#3B6FD8] text-white" : "bg-black/5 text-neutral-700"
                }`}
              >
                BOGO 50% Eligible
              </button>
            </div>

            <span className="font-semibold text-neutral-600">
              {loading ? "Loading..." : `${items.length} · All items`}
            </span>

            <div className="flex items-center gap-2">
              {/* CUSTOM STYLISH ANIMATED PILL DROPDOWN (No ugly browser <select> highlight!) */}
              <div ref={sortRef} className="relative">
                <button
                  type="button"
                  aria-label="Sort products"
                  onClick={() => setSortOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#1A1A1A] shadow-xs transition hover:border-black/40"
                >
                  <span>Sort: {activeSortLabel}</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${sortOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <AnimatePresence>
                  {sortOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-10 z-40 w-48 overflow-hidden rounded-2xl border border-black/10 bg-white p-1.5 shadow-2xl"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const active = sortBy === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.value);
                              setSortOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                              active
                                ? "bg-[#0B0B0C] text-white font-semibold"
                                : "text-[#1A1A1A] hover:bg-[#F4F0E2]"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check size={13} className="text-[#E6C678]" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                aria-label="Reset filters"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-semibold text-neutral-600 hover:bg-black/5"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>
          </div>

          <AnimatePresence>
            {drawerOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 border border-black/10">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by title, material, SKU..."
                    aria-label="Search collection"
                    className="w-64 rounded-full border border-black/15 bg-[#FDFCF6] px-4 py-1.5 text-xs outline-none focus:border-[#0B0B0C]"
                  />
                  {FINISH_CHIPS.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => setFinishFilter(c.value)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        finishFilter === c.value ? "bg-[#0B0B0C] text-white" : "bg-[#F4F0E2]"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* PRODUCT GRID */}
      <main className="mx-auto max-w-[1370px] px-4 py-10 sm:px-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/5] animate-pulse rounded-[18px] bg-[#F4F0E2]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-black/20 bg-white p-12 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#1A1A1A]">
              No matching hardware found
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              Try resetting finish or budget chips to inspect the full batch.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 rounded-full bg-[#0B0B0C] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Show All Objects
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
