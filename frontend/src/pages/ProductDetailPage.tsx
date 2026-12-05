import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Layers,
  Maximize2,
  Moon,
  Plus,
  Rotate3d,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Truck,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api, formatInr, type Product, type Review } from "../api/client";
import { CustomKitModal } from "../components/CustomKitModal";
import { Product3DViewer } from "../components/Product3DViewer";
import { ProductCard } from "../components/ProductCard";
import { useStore } from "../context/StoreContext";

const RECENT_KEY = "kineta_recent_slugs";

const BUILD_OPTIONS = [
  {
    id: "standard",
    name: "Standard Billet",
    subtitle: "Precision CNC · Steel core",
    priceDelta: 0,
  },
  {
    id: "pro",
    name: "Grade-5 Studio Edition",
    subtitle: "Ceramic bearing · Pro sleeve",
    priceDelta: 300,
  },
] as const;

const SPEC_SIZES = [
  { code: "S", dim: "0.5mm Fine", inStock: true },
  { code: "M", dim: "0.7mm Standard", inStock: true },
  { code: "L", dim: "1.0mm Broad", inStock: true },
  { code: "PRO", dim: "Custom Balance", inStock: true },
  { code: "LTD", dim: "Raw Billet", inStock: false },
];

export function ProductDetailPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const {
    user,
    products: allCatalogProducts,
    addToCart,
    wishlistIds,
    toggleWishlist,
    showToast,
    cart,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [bundleCompanion, setBundleCompanion] = useState<Product | null>(null);
  const [bundleVariantIdx, setBundleVariantIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedBuildId, setSelectedBuildId] = useState<"standard" | "pro">("standard");
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [activeImage, setActiveImage] = useState<string>("");
  const [slideDir, setSlideDir] = useState<number>(1);
  const [hexPulseKey, setHexPulseKey] = useState<number>(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Studio 3D Mode + Clean Cream Default + Hover Loupe
  const [is3DMode, setIs3DMode] = useState(false);
  const [darkStudioMode, setDarkStudioMode] = useState(false);

  const [loupe, setLoupe] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });

  const [includeBundle, setIncludeBundle] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [openAccordion, setOpenAccordion] = useState<"why" | "specs" | "shipping" | "decl">(
    "why",
  );
  const [showStickyBar, setShowStickyBar] = useState(false);
  const primaryCtaRef = useRef<HTMLDivElement | null>(null);

  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revSending, setRevSending] = useState(false);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setIs3DMode(false);
    api
      .productDetail(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setReviews(res.reviews);
        setRelatedProducts(res.relatedProducts);
        setBundleCompanion(res.bundleCompanion);
        setSelectedVariantIndex(0);
        setBundleVariantIdx(0);
        setSelectedBuildId("standard");
        setSelectedSize("M");
        setActiveImage(
          res.product.variants[0]?.imageUrl ?? res.product.images[0]?.url ?? "",
        );
        setIncludeBundle(false);
        setGiftWrap(false);
        setQuantity(1);
        setDarkStudioMode(false);

        try {
          const prev = JSON.parse(sessionStorage.getItem(RECENT_KEY) || "[]") as string[];
          const next = [res.product.slug, ...prev.filter((s) => s !== res.product.slug)].slice(
            0,
            6,
          );
          sessionStorage.setItem(RECENT_KEY, JSON.stringify(next));
          setRecentSlugs(next.filter((s) => s !== res.product.slug));
        } catch {
          setRecentSlugs([]);
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      if (!primaryCtaRef.current) return;
      const rect = primaryCtaRef.current.getBoundingClientRect();
      setShowStickyBar(rect.bottom < 70);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeVariant = product?.variants[selectedVariantIndex] ?? product?.variants[0];

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const urls = new Set<string>();
    if (activeVariant?.imageUrl) urls.add(activeVariant.imageUrl);
    if (activeVariant?.secondaryImageUrl) urls.add(activeVariant.secondaryImageUrl);
    for (const img of product.images) urls.add(img.url);
    urls.add("/images/spec-dimensions.png");
    urls.add("/images/packaging-box.png");
    return Array.from(urls).slice(0, 7);
  }, [product, activeVariant]);

  useEffect(() => {
    if (activeVariant?.imageUrl) {
      setSlideDir(1);
      setActiveImage(activeVariant.imageUrl);
    }
  }, [activeVariant?.imageUrl]);

  const recentlyViewed = useMemo(() => {
    return recentSlugs
      .map((s) => allCatalogProducts.find((p) => p.slug === s))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [recentSlugs, allCatalogProducts]);

  const estimatedDeliveryDate = useMemo(() => {
    const d = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1370px] px-4 pt-32 pb-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="aspect-square animate-pulse rounded-[24px] bg-[#F4F0E2] lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-8 w-2/3 animate-pulse rounded bg-[#F4F0E2]" />
            <div className="h-12 w-full animate-pulse rounded bg-[#F4F0E2]" />
            <div className="h-44 w-full animate-pulse rounded-[18px] bg-[#F4F0E2]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36 pb-24 text-center">
        <h1 className="font-display text-3xl font-semibold">Object Not Found</h1>
        <p className="mt-2 text-sm text-neutral-600">
          This piece may have rotated to a newer studio edition.
        </p>
        <Link
          to="/collections"
          className="mt-6 inline-block rounded-full bg-[#0B0B0C] px-6 py-3 text-sm font-semibold text-white"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const buildExtra = BUILD_OPTIONS.find((b) => b.id === selectedBuildId)?.priceDelta ?? 0;
  const unitPrice = product.priceInr + (activeVariant?.priceDeltaInr ?? 0) + buildExtra;
  const companionVariant =
    bundleCompanion?.variants[bundleVariantIdx] ?? bundleCompanion?.variants[0];
  const companionPrice = bundleCompanion
    ? bundleCompanion.priceInr + (companionVariant?.priceDeltaInr ?? 0)
    : 0;
  const bundleEffectiveCompanion = bundleCompanion?.isBogoEligible
    ? Math.floor(companionPrice * 0.5)
    : companionPrice;
  const totalSelected =
    unitPrice * quantity + (includeBundle && bundleCompanion ? bundleEffectiveCompanion : 0);

  const wishlisted = wishlistIds.includes(product.id);
  const effectiveMerchTotal = Math.max(cart.summary.subtotalInr, totalSelected);
  const giftProgressPct = Math.min(100, Math.round((effectiveMerchTotal / 3000) * 100));
  const activeImgIdx = Math.max(0, galleryImages.indexOf(activeImage));

  const selectGalleryImage = (url: string, idx: number) => {
    setSlideDir(idx >= activeImgIdx ? 1 : -1);
    setActiveImage(url);
    setHexPulseKey((k) => k + 1);
    setIs3DMode(false);
  };

  const stepGallery = (dir: -1 | 1) => {
    if (galleryImages.length <= 1) return;
    setSlideDir(dir);
    const nextIdx = (activeImgIdx + dir + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[nextIdx]!);
    setHexPulseKey((k) => k + 1);
    setIs3DMode(false);
  };

  const handleAddPrimary = async (buyNow = false) => {
    if (!activeVariant) return;
    setSubmitting(true);
    try {
      await addToCart({
        productId: product.id,
        variantId: activeVariant.id,
        quantity,
        giftWrap,
        openDrawer: !buyNow,
      });

      if (includeBundle && bundleCompanion && companionVariant) {
        await addToCart({
          productId: bundleCompanion.id,
          variantId: companionVariant.id,
          quantity: 1,
          giftWrap: false,
          openDrawer: !buyNow,
        });
      }

      setAddedFeedback(true);
      window.setTimeout(() => setAddedFeedback(false), 1600);

      if (buyNow) {
        navigate("/checkout");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCrossSellAdd = async (companion: Product) => {
    const v = companion.variants[0];
    if (!v) return;
    await addToCart({
      productId: companion.id,
      variantId: v.id,
      quantity: 1,
      openDrawer: true,
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    setRevSending(true);
    try {
      const res = await api.addReview(product.slug, {
        rating: revRating,
        title: revTitle.trim(),
        body: revBody.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setRevTitle("");
      setRevBody("");
      showToast("Review published.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit review");
    } finally {
      setRevSending(false);
    }
  };

  const surfaceBg = darkStudioMode
    ? "bg-[#0B0B0C] text-[#FDFCF6]"
    : "bg-[#FDFCF6] text-[#1A1A1A]";
  const cardSurface = darkStudioMode
    ? "border-white/12 bg-[#161513] text-white"
    : "border-black/10 bg-white text-[#1A1A1A]";
  const mutedText = darkStudioMode ? "text-white/60" : "text-neutral-500";
  const borderHair = darkStudioMode ? "border-white/12" : "border-black/10";

  return (
    <div
      className={`relative min-h-screen pt-24 pb-28 transition-colors duration-300 ${surfaceBg}`}
    >
      {/* ONE-SHOT 30% OPACITY HEXAGON WAVE BACKGROUND TRANSITION ON IMAGE/VARIANT CHANGE */}
      {hexPulseKey > 0 && (
        <div
          key={hexPulseKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            opacity: 0,
            animation: "hex-wave-pulse 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            backgroundColor: "transparent",
            backgroundImage: `radial-gradient(circle at 28% 36%, ${activeVariant?.colorHex ?? "#3B6FD8"}55 0%, transparent 62%), url("data:image/svg+xml,%3Csvg width='64' height='112' viewBox='0 0 64 112' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M32 74.6L0 56V18.6L32 0l32 18.6V56L32 74.6zm0-2.4l29.8-17.2V19.8L32 2.4 2.2 19.8v35.2L32 72.2z' fill='${encodeURIComponent(darkStudioMode ? "#E6C678" : "#1A1A1A")}' fill-opacity='0.42' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-[1370px] px-4 sm:px-8">
        {/* Top Back + Breadcrumb + Dark Studio Toggle */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1 font-semibold hover:text-[#3B6FD8]"
            >
              <ArrowLeft size={13} />
              Back
            </button>
            <span>/</span>
            <Link to={`/collections/${product.category.slug}`} className="hover:underline">
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="font-semibold">{product.title}</span>
          </nav>

          <button
            type="button"
            onClick={() => {
              setDarkStudioMode((v) => !v);
              setHexPulseKey((k) => k + 1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition ${cardSurface}`}
          >
            {darkStudioMode ? (
              <>
                <Sun size={13} className="text-[#E6C678]" />
                <span>Studio Cream View</span>
              </>
            ) : (
              <>
                <Moon size={13} className="text-[#3B6FD8]" />
                <span>Dark Studio View</span>
              </>
            )}
          </button>
        </div>

        {/* TOP PRODUCT SPLIT: STICKY LEFT GALLERY + RIGHT BUYBOX */}
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* LEFT: STICKY 7-THUMBNAIL RAIL + DIRECTIONAL SLIDE + LOUPE ZOOM + INTERACTIVE 3D STAGE */}
          <div className="flex flex-col-reverse items-start gap-3.5 sm:flex-row lg:sticky lg:top-20 lg:col-span-6">
            <div className="flex gap-2 overflow-x-auto sm:w-18 sm:flex-col">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  aria-label={`Go to item ${idx + 1}`}
                  onClick={() => selectGalleryImage(imgUrl, idx)}
                  className={`aspect-square w-14 shrink-0 overflow-hidden rounded-xl border-2 transition sm:w-18 ${
                    activeImage === imgUrl && !is3DMode
                      ? "border-[#E6C678] ring-2 ring-[#3B6FD8]/40"
                      : `${borderHair} opacity-70 hover:opacity-100`
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.title} angle ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>

            <div
              className={`relative aspect-square max-h-[510px] w-full flex-1 overflow-hidden rounded-[22px] border shadow-lg ${
                darkStudioMode
                  ? "border-white/15 bg-[#121110]"
                  : "border-black/10 bg-[#F4F0E2]"
              }`}
              onMouseMove={(e) => {
                if (is3DMode) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setLoupe({ active: true, x, y });
              }}
              onMouseLeave={() => setLoupe((l) => ({ ...l, active: false }))}
            >
              {!is3DMode ? (
                <AnimatePresence initial={false} custom={slideDir}>
                  <motion.div
                    key={activeImage || product.variants[0]?.imageUrl}
                    custom={slideDir}
                    variants={{
                      enter: (dir: number) => ({
                        opacity: 0,
                        x: dir * 48,
                        rotateY: dir * 6,
                      }),
                      center: { opacity: 1, x: 0, rotateY: 0 },
                      exit: (dir: number) => ({
                        opacity: 0,
                        x: dir * -48,
                        rotateY: dir * -6,
                      }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-full w-full"
                    style={{ perspective: 1000 }}
                  >
                    <img
                      src={activeImage || product.variants[0]?.imageUrl}
                      alt={product.title}
                      style={
                        loupe.active
                          ? {
                              transform: "scale(1.55)",
                              transformOrigin: `${loupe.x}% ${loupe.y}%`,
                            }
                          : undefined
                      }
                      className="h-full w-full object-cover transition-transform duration-200 ease-out"
                    />
                  </motion.div>
                </AnimatePresence>
              ) : (
                <Product3DViewer
                  title={product.title}
                  categorySlug={product.category.slug}
                  colorHex={activeVariant?.colorHex ?? "#8D9199"}
                  finishName={activeVariant?.name ?? "Standard"}
                />
              )}

              {/* Top-left badge */}
              {product.badge && (
                <span className="absolute top-4 left-4 rounded-full bg-[#0B0B0C]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#E6C678]">
                  {product.badge}
                </span>
              )}

              {/* Top-right Zoom button */}
              <button
                type="button"
                aria-label="Zoom"
                onClick={() => setZoomOpen(true)}
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#1A1A1A] shadow hover:scale-105 transition"
              >
                <Maximize2 size={15} />
              </button>

              {/* Floating Mid-Height Left & Right Circular Chevrons (< / >) matching Screenshots 4 & 5 */}
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous product image"
                    onClick={() => stepGallery(-1)}
                    className="absolute top-1/2 left-3.5 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1A1A1A] shadow-xl hover:scale-110 transition"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next product image"
                    onClick={() => stepGallery(1)}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1A1A1A] shadow-xl hover:scale-110 transition"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}

              {/* Floating Cobalt "View in 3D" button matching Screenshot 5! */}
              <button
                type="button"
                onClick={() => setIs3DMode((v) => !v)}
                className="btn-shine absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-[#3B6FD8] px-4 py-2 text-xs font-semibold text-white shadow-xl hover:bg-[#2C5AC0]"
              >
                <Rotate3d size={14} />
                <span>{is3DMode ? "Exit 3D" : "View in 3D"}</span>
              </button>
            </div>
          </div>

          {/* RIGHT: COMPLETE MESMERIZE-MATCHING PDP BUYBOX */}
          <div className="lg:col-span-6">
            {/* Rating & Save + Customize It Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} fill="currentColor" />
                  ))}
                </span>
                <span>{product.rating.toFixed(1)}</span>
                <span className={`underline underline-offset-2 ${mutedText}`}>
                  {product.reviewCount} reviews
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKitOpen(true)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${cardSurface}`}
                >
                  <Wand2 size={13} className="text-[#3B6FD8]" />
                  <span>Customize kit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    wishlisted ? "border-rose-400 bg-rose-500/15 text-rose-500" : cardSurface
                  }`}
                >
                  <Heart size={13} fill={wishlisted ? "currentColor" : "none"} />
                  <span>{wishlisted ? "Saved" : "Save"}</span>
                </button>
              </div>
            </div>

            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
              {product.title}
            </h1>
            <p className={`mt-1.5 text-sm ${mutedText}`}>{product.subtitle}</p>
            <button
              type="button"
              onClick={() => setOpenAccordion("specs")}
              className="mt-1.5 text-xs font-semibold underline underline-offset-2 hover:text-[#3B6FD8]"
            >
              Inspect tolerances &amp; specs ↓
            </button>

            {/* DESIGN / FINISH PHOTOGRAPH THUMBNAIL STRIP */}
            <div className="mt-6">
              <div className={`mb-2 flex items-center justify-between text-xs font-semibold ${mutedText}`}>
                <span>
                  DESIGN / FINISH:{" "}
                  <strong className={darkStudioMode ? "text-white" : "text-[#1A1A1A]"}>
                    {activeVariant?.name}
                  </strong>
                </span>
                <Link to="/collections/all" className="text-[11px] hover:underline">
                  SEE ALL →
                </Link>
              </div>

              <div className="flex flex-wrap items-start gap-2.5">
                {product.variants.map((variant, idx) => {
                  const selected = idx === selectedVariantIndex;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantIndex(idx);
                        setHexPulseKey((k) => k + 1);
                      }}
                      className="group flex w-16 flex-col items-center text-center"
                    >
                      <div
                        className={`aspect-square w-15 overflow-hidden rounded-xl border-2 transition ${
                          selected
                            ? "border-[#E6C678] ring-2 ring-[#3B6FD8]/40 scale-105"
                            : `${borderHair} opacity-75 group-hover:opacity-100`
                        }`}
                      >
                        <img
                          src={variant.imageUrl}
                          alt={variant.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold">
                        <span
                          className="inline-block h-2 w-2 rounded-full border border-black/25"
                          style={{ backgroundColor: variant.colorHex }}
                        />
                        {variant.name.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* "SELECT A BUILD" 2-CARD ARCHITECTURE SWITCHER (Screenshot 6) */}
            <div className="mt-6">
              <p className={`mb-2 text-[11px] font-bold uppercase tracking-widest ${mutedText}`}>
                SELECT A BUILD
              </p>
              <div className="grid grid-cols-2 gap-3">
                {BUILD_OPTIONS.map((opt) => {
                  const selected = selectedBuildId === opt.id;
                  const optPrice = product.priceInr + (activeVariant?.priceDeltaInr ?? 0) + opt.priceDelta;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedBuildId(opt.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? "border-[#E6C678] bg-[#E6C678]/10 ring-1 ring-[#E6C678]"
                          : cardSurface
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Layers
                          size={18}
                          className={selected ? "text-[#3B6FD8]" : mutedText}
                        />
                        <span className="text-xs font-bold">{formatInr(optPrice)}</span>
                      </div>
                      <div className="mt-2.5">
                        <p className="text-xs font-bold">{opt.name}</p>
                        <p className={`text-[10px] ${mutedText}`}>{opt.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* "SPEC / TIP · CHOOSE" + "Find your fit in 20 sec" (Screenshot 5) */}
            <div className="mt-5">
              <p className={`mb-2 text-[11px] font-bold uppercase tracking-widest ${mutedText}`}>
                EDITION · CHOOSE
              </p>
              <div className="flex flex-wrap gap-2">
                {SPEC_SIZES.map((sz) => {
                  const selected = selectedSize === sz.code;
                  return (
                    <button
                      key={sz.code}
                      type="button"
                      disabled={!sz.inStock}
                      onClick={() => setSelectedSize(sz.code)}
                      className={`min-w-[74px] rounded-xl border px-3 py-2 text-center transition ${
                        !sz.inStock
                          ? "opacity-40 line-through cursor-not-allowed border-dashed border-neutral-400"
                          : selected
                            ? "border-[#3B6FD8] bg-[#3B6FD8]/12 ring-1 ring-[#3B6FD8]"
                            : cardSurface
                      }`}
                    >
                      <div className="text-xs font-bold">{sz.code}</div>
                      <div className={`text-[9px] ${mutedText}`}>{sz.dim}</div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSizeGuideOpen((s) => !s)}
                className={`mt-2.5 flex w-full items-center justify-between rounded-xl border px-4 py-2 text-xs ${cardSurface}`}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Ruler size={14} className="text-[#3B6FD8]" />
                  Find your balanced spec in 20 sec →
                </span>
                <span className="font-semibold text-emerald-500">✓ Free spec exchange</span>
              </button>

              {sizeGuideOpen && (
                <div className={`mt-2 rounded-xl border p-3.5 text-xs leading-relaxed ${cardSurface}`}>
                  Standard <strong>M (0.7mm / 38g)</strong> suits 85% of studio tasks cleanly.
                  Choose <strong>Fine S</strong> for crisp grid notebooks or{" "}
                  <strong>PRO</strong> for weighted acoustic damping.
                </div>
              )}
            </div>

            {/* PRICE ROW + GLOSSY "50% off the 2nd item" BADGE */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-bold">{formatInr(unitPrice)}</span>
                {product.compareAtInr && (
                  <span className={`text-sm line-through ${mutedText}`}>
                    {formatInr(product.compareAtInr)}
                  </span>
                )}
                <span className={`text-xs ${mutedText}`}>Inclusive of all taxes</span>
              </div>

              {product.isBogoEligible && (
                <span className="offer-sheen rounded-full border border-[#E6C678]/60 bg-[#0B0B0C] px-3.5 py-1 text-[11px] font-bold text-[#E6C678]">
                  50% off the 2nd item
                </span>
              )}
            </div>

            {/* PRIMARY COBALT ADD TO CART + BUY NOW */}
            <div ref={primaryCtaRef} className="mt-4 flex flex-wrap items-center gap-3">
              <div
                className={`inline-flex items-center rounded-full border px-2 py-1 ${cardSurface}`}
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-8 w-8 rounded-full text-sm font-bold hover:bg-black/10"
                >
                  −
                </button>
                <span className="w-7 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="h-8 w-8 rounded-full text-sm font-bold hover:bg-black/10"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={submitting || !activeVariant || activeVariant.stock <= 0}
                onClick={() => void handleAddPrimary(false)}
                className={`btn-shine flex-1 rounded-full py-3.5 text-sm font-semibold text-white shadow-md transition-all ${
                  addedFeedback ? "bg-emerald-600" : "bg-[#3B6FD8] hover:bg-[#2C5AC0]"
                } disabled:opacity-50`}
              >
                {submitting
                  ? "Adding..."
                  : addedFeedback
                    ? "Added ✓"
                    : `Add to cart · ${formatInr(totalSelected)}`}
              </button>

              <button
                type="button"
                disabled={submitting || !activeVariant || activeVariant.stock <= 0}
                onClick={() => void handleAddPrimary(true)}
                className="rounded-full bg-[#1F1D19] px-5 py-3.5 text-sm font-semibold text-white ring-1 ring-white/15 hover:bg-[#3B6FD8] disabled:opacity-50"
              >
                Buy Now
              </button>
            </div>

            {/* ANIMATED DASHED DELIVERY TIMELINE STRIP (Screenshot 1) */}
            <div className={`mt-4 flex items-center gap-3 border-y py-3 text-xs ${borderHair}`}>
              <span className="shrink-0">
                Receive by <strong>{estimatedDeliveryDate}</strong>
              </span>
              <div className="relative flex-1 border-b border-dashed border-[#9E7827]/60 h-1">
                <Truck
                  size={15}
                  className="animate-truck absolute -top-2.5 left-1/3 text-[#C69B42]"
                />
              </div>
              <span className={`shrink-0 ${mutedText}`}>Free Shipping across IN</span>
            </div>

            {/* GOLD-BADGE BUNDLE BOX ("GET BOTH FOR JUST ...") */}
            {bundleCompanion && (
              <div className="relative mt-6 rounded-2xl border border-[#C69B42]/60 bg-[#C69B42]/8 p-4 pt-5">
                <span className="absolute -top-3 left-4 rounded-full bg-[#9E7827] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  GET BOTH FOR JUST {formatInr(unitPrice + bundleEffectiveCompanion)}
                </span>

                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={includeBundle}
                    onChange={(e) => setIncludeBundle(e.target.checked)}
                    className="h-4 w-4 accent-[#3B6FD8]"
                  />
                  <img
                    src={companionVariant?.imageUrl}
                    alt={bundleCompanion.title}
                    className="h-12 w-12 rounded-xl border border-black/10 object-cover"
                  />
                  <div className="flex-1 text-xs">
                    <p className="font-semibold">
                      Add <span className="font-bold">{bundleCompanion.title}</span>
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-bold text-emerald-500">
                        {formatInr(bundleEffectiveCompanion)}
                      </span>
                      <span className={`line-through ${mutedText}`}>
                        {formatInr(companionPrice)}
                      </span>
                      <div className="flex items-center gap-1">
                        {bundleCompanion.variants.map((bv, idx) => (
                          <button
                            key={bv.id}
                            type="button"
                            aria-label={`Select bundle finish ${bv.name}`}
                            onClick={(e) => {
                              e.preventDefault();
                              setBundleVariantIdx(idx);
                            }}
                            className={`h-3.5 w-3.5 rounded-full border ${
                              idx === bundleVariantIdx
                                ? "ring-2 ring-[#3B6FD8] border-black/50"
                                : "border-black/25"
                            }`}
                            style={{ backgroundColor: bv.colorHex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </label>
              </div>
            )}

            {/* PACKAGING GIFT WRAP CARD (Screenshot 2) */}
            <label
              className={`mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${cardSurface}`}
            >
              <div className="flex items-center gap-3">
                <img
                  src="/images/packaging-box.png"
                  alt="Gold foil Kineta presentation crate"
                  className="h-12 w-12 rounded-xl border border-black/10 object-cover"
                />
                <div>
                  <p className="text-xs font-semibold">Add a gift wrap</p>
                  <p className={`text-[11px] ${mutedText}`}>Gold Foil Presentation Crate</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold">₹39 / item</p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#C69B42]">
                    MOST LOVED
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="h-4 w-4 accent-[#3B6FD8]"
                />
              </div>
            </label>

            {/* 6-PILL SPEC BADGE GRID (3x2 matching Screenshot 2) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              {[
                { icon: Box, label: "All New Billet Core" },
                { icon: Layers, label: "SpringCore Inside" },
                { icon: Sparkles, label: product.specs[0]?.value ?? "CNC Grade-5 Alloy" },
                { icon: ShieldCheck, label: "Certificate Card Included" },
                { icon: Check, label: "5-Year Warranty" },
                { icon: Gift, label: "Made In India" },
              ].map((badge) => (
                <div
                  key={badge.label}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F0E2] px-3.5 py-2.5 font-medium text-[#1A1A1A]"
                >
                  <badge.icon size={15} className="shrink-0 text-[#9E7827]" />
                  <span className="truncate">{badge.label}</span>
                </div>
              ))}
            </div>

            {/* UNIFIED "2 FREE GIFTS TO UNLOCK" + "ADD TO YOUR BUNDLE · PAIRS PERFECTLY" CARD (Screenshots 2 & 3) */}
            <div className={`mt-5 rounded-[22px] border p-5 ${cardSurface}`}>
              <h2 className="font-display text-lg font-bold">2 free gifts to unlock</h2>

              {/* Continuous Single Dark Gold Progress Bar with Anchored Milestone Thumbnails */}
              <div className="mt-3 rounded-2xl bg-[#0B0B0C] p-4 pb-5 text-white">
                <p className="text-xs font-semibold text-[#F6E2A3]">
                  {effectiveMerchTotal >= 3000
                    ? "Both Free USB-C Cable & Cable Anchor unlocked!"
                    : `Add ${formatInr(1999 - Math.min(1999, effectiveMerchTotal))} more for a free USB-C Cable (or unlock both at ₹3,000).`}
                </p>

                <div className="relative mt-4 pt-3 pb-7">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E6C678] via-[#CFA248] to-[#FFF2CF] transition-all duration-500"
                      style={{ width: `${giftProgressPct}%` }}
                    />
                  </div>

                  {/* Milestone 1 thumbnail anchored neatly with label below bar */}
                  <div className="absolute left-[56%] top-0 -translate-x-1/2 flex flex-col items-center">
                    <img
                      src="/images/prod-cable-1.png"
                      alt="Free Braided USB-C"
                      className="h-9 w-9 rounded-lg border border-[#E6C678]/70 bg-black object-cover shadow-lg"
                    />
                    <span className="mt-1 whitespace-nowrap text-[10px] font-bold text-[#E6C678]">
                      ₹1,999 · USB-C
                    </span>
                  </div>

                  {/* Milestone 2 thumbnail anchored neatly at right edge with label below bar */}
                  <div className="absolute right-0 top-0 flex flex-col items-end">
                    <img
                      src="/images/prod-anchor-1.png"
                      alt="Free Cable Anchor"
                      className="h-9 w-9 rounded-lg border border-[#E6C678]/70 bg-black object-cover shadow-lg"
                    />
                    <span className="mt-1 whitespace-nowrap text-[10px] font-bold text-[#E6C678]">
                      ₹3,000 · Anchor
                    </span>
                  </div>
                </div>
              </div>

              {/* ADD TO YOUR BUNDLE · PAIRS PERFECTLY (Screenshot 3!) */}
              {relatedProducts.length > 0 && (
                <div className="mt-5">
                  <p className={`mb-3 text-[10px] font-bold uppercase tracking-[0.2em] ${mutedText}`}>
                    ADD TO YOUR BUNDLE · PAIRS PERFECTLY
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {relatedProducts.slice(0, 4).map((item) => {
                      const pairPrice = item.isBogoEligible
                        ? Math.floor(item.priceInr * 0.5)
                        : item.priceInr;
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between rounded-2xl border p-2.5 ${cardSurface}`}
                        >
                          <div>
                            <Link
                              to={`/products/${item.slug}`}
                              className="block aspect-square overflow-hidden rounded-xl bg-[#F4F0E2]"
                            >
                              <img
                                src={item.variants[0]?.imageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover hover:scale-105 transition duration-300"
                              />
                            </Link>
                            <Link
                              to={`/products/${item.slug}`}
                              className="mt-2 block text-[11px] font-semibold leading-snug line-clamp-2 hover:text-[#3B6FD8]"
                            >
                              {item.title}
                            </Link>
                            <div className="mt-1 flex items-baseline gap-1 text-xs">
                              <span className="font-bold">{formatInr(pairPrice)}</span>
                              <span className={`text-[10px] line-through ${mutedText}`}>
                                {formatInr(item.priceInr)}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleQuickCrossSellAdd(item)}
                            className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-[#3B6FD8] py-1.5 text-[11px] font-semibold text-[#3B6FD8] transition hover:bg-[#3B6FD8] hover:text-white"
                          >
                            <Plus size={12} /> Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ACCORDIONS + SPECS + DECLARATIONS */}
            <div className={`mt-6 divide-y border-y ${borderHair}`}>
              <div className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenAccordion("why")}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Design Story &amp; Architecture</span>
                  <ChevronDown size={16} className={openAccordion === "why" ? "rotate-180" : ""} />
                </button>
                {openAccordion === "why" && (
                  <div className={`mt-2.5 space-y-2 text-sm leading-relaxed ${mutedText}`}>
                    <p>{product.whyWeMadeIt}</p>
                    <p>{product.description}</p>
                  </div>
                )}
              </div>

              <div className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenAccordion("specs")}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Machining &amp; Material Specs</span>
                  <ChevronDown size={16} className={openAccordion === "specs" ? "rotate-180" : ""} />
                </button>
                {openAccordion === "specs" && (
                  <div className="mt-3 space-y-3">
                    <dl className="grid grid-cols-2 gap-2.5 text-xs">
                      {product.specs.map((spec) => (
                        <div key={spec.label} className={`rounded-xl border p-3 ${cardSurface}`}>
                          <dt className={`font-semibold ${mutedText}`}>{spec.label}</dt>
                          <dd className="mt-0.5 font-semibold">{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <img
                      src="/images/spec-dimensions.png"
                      alt="Engineering tolerance diagram"
                      className="w-full rounded-xl border border-black/10"
                    />
                  </div>
                )}
              </div>

              <div className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenAccordion("shipping")}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Shipping, Exchanges &amp; Care</span>
                  <ChevronDown
                    size={16}
                    className={openAccordion === "shipping" ? "rotate-180" : ""}
                  />
                </button>
                {openAccordion === "shipping" && (
                  <p className={`mt-2.5 text-sm leading-relaxed ${mutedText}`}>
                    Dispatches within 24 hours from Mumbai. Complimentary express courier above
                    ₹1,499 and hassle-free 14-day return pickups for unused hardware.
                  </p>
                )}
              </div>

              <div className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenAccordion("decl")}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Product information &amp; declarations</span>
                  <ChevronDown size={16} className={openAccordion === "decl" ? "rotate-180" : ""} />
                </button>
                {openAccordion === "decl" && (
                  <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>
                    SKU: {product.sku} · Designed &amp; Assembled by Kineta Objects Pvt Ltd, Lower
                    Parel, Mumbai 400013. Country of Origin: India. Net Quantity: 1 Unit + QC
                    Inspection Certificate.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CENTERED DUAL BRONZE KPI STRIP (4.8★ Average rating | 2,459+ Orders this week - Screenshot 1) */}
        <section className={`mt-16 grid grid-cols-2 border-y py-8 text-center ${borderHair}`}>
          <div className={`border-r pr-4 ${borderHair}`}>
            <div className="font-display text-3xl font-bold text-[#9E7827] sm:text-4xl">
              {product.rating.toFixed(1)}★
            </div>
            <p className={`mt-1 text-xs ${mutedText}`}>Average rating</p>
          </div>
          <div className="pl-4">
            <div className="font-display text-3xl font-bold text-[#9E7827] sm:text-4xl">
              2,459+
            </div>
            <p className={`mt-1 text-xs ${mutedText}`}>Orders this week</p>
          </div>
        </section>

        {/* BUYER REVIEWS */}
        <section className="pt-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                Buyer Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className={`mt-4 text-sm ${mutedText}`}>
                  Be the first owner to share a field review on this piece.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {reviews.map((rev) => (
                    <article key={rev.id} className={`rounded-2xl border p-5 ${cardSurface}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} size={13} fill="currentColor" />
                          ))}
                        </div>
                        <span className={`text-[11px] ${mutedText}`}>
                          {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-semibold">{rev.title}</h3>
                      <p className={`mt-1 text-sm ${mutedText}`}>{rev.body}</p>
                      <p className={`mt-3 text-xs font-semibold ${mutedText}`}>
                        {rev.authorName} {rev.verifiedPurchase && "· Verified Owner"}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className={`rounded-[22px] border p-6 lg:col-span-5 ${cardSurface}`}>
              <h3 className="font-display text-xl font-semibold">Write a Review</h3>
              <p className={`mt-1 text-xs ${mutedText}`}>
                {user
                  ? `Posting as ${user.name} (${user.email})`
                  : "Sign in with demo@example.com or your account to post a verified review."}
              </p>

              <form onSubmit={handleReviewSubmit} className="mt-5 space-y-3.5">
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRevRating(n)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        revRating >= n
                          ? "bg-amber-400 text-[#0B0B0C]"
                          : "bg-black/10 text-neutral-500"
                      }`}
                    >
                      {n}★
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Review headline"
                  className="w-full rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#0B0B0C]"
                />
                <textarea
                  required
                  rows={3}
                  value={revBody}
                  onChange={(e) => setRevBody(e.target.value)}
                  placeholder="Share tactile feel, tolerances, or everyday use..."
                  className="w-full rounded-xl border border-black/15 bg-[#FDFCF6] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#0B0B0C]"
                />
                <button
                  type="submit"
                  disabled={revSending}
                  className="w-full rounded-full bg-[#3B6FD8] py-3 text-sm font-semibold text-white hover:bg-[#2C5AC0]"
                >
                  {user ? (revSending ? "Publishing..." : "Publish Review") : "Sign In to Review"}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* FULL PRODUCT CARDS: RELATED + RECENTLY VIEWED */}
        {relatedProducts.length > 0 && (
          <section className={`mt-16 border-t pt-12 ${borderHair}`}>
            <h2 className="mb-6 font-display text-2xl font-semibold sm:text-3xl">
              Pairs Well With
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {recentlyViewed.length > 0 && (
          <section className={`mt-16 border-t pt-12 ${borderHair}`}>
            <h2 className="mb-6 font-display text-2xl font-semibold sm:text-3xl">
              Recently Viewed
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewed.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* FLOATING STICKY BOTTOM MINI BUY-CARD BAR MATCHING SCREENSHOT 6 */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 110, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 110, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed inset-x-3 sm:inset-x-6 bottom-3 z-40 mx-auto max-w-3xl rounded-2xl border border-black/15 bg-white/95 px-4 py-3 text-[#1A1A1A] shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={activeVariant?.imageUrl}
                  alt={product.title}
                  className="h-12 w-12 shrink-0 rounded-xl border border-black/10 object-cover"
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-base font-bold">
                      {formatInr(totalSelected)}
                    </span>
                    {product.compareAtInr && (
                      <span className="text-xs text-neutral-400 line-through">
                        {formatInr(product.compareAtInr * quantity)}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs font-semibold">{product.title}</p>
                  <p className="truncate text-[10px] text-neutral-500">
                    {activeVariant?.name} · {selectedSize}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting || !activeVariant || activeVariant.stock <= 0}
                onClick={() => void handleAddPrimary(false)}
                className="btn-shine shrink-0 rounded-xl bg-[#3B6FD8] px-6 py-3 text-xs font-semibold text-white shadow-md hover:bg-[#2C5AC0]"
              >
                Add to cart
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULLSCREEN IMAGE ZOOM LIGHTBOX */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-6 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomOpen(false)}
            className="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1A1A1A]"
          >
            <X size={20} />
          </button>
          <img
            src={activeImage}
            alt={product.title}
            className="max-h-[86vh] max-w-4xl rounded-2xl object-contain"
          />
        </div>
      )}

      <CustomKitModal open={kitOpen} onClose={() => setKitOpen(false)} />
    </div>
  );
}
