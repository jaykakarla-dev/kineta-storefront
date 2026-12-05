import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Compass,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api, formatInr, type Product } from "../api/client";
import { useStore } from "../context/StoreContext";
import { CustomKitModal } from "./CustomKitModal";
import { StyleFinderModal } from "./StyleFinderModal";

const THEME_CARDS = [
  {
    title: "Machined Precision",
    subtitle: "Titanium & billet",
    slug: "/collections/machined-desk",
    image: "/images/prod-pen-1.jpg",
  },
  {
    title: "Tactile Control",
    subtitle: "Dials & acoustics",
    slug: "/collections/audio-tech",
    image: "/images/prod-audio-1.png",
  },
  {
    title: "Ambient Rituals",
    subtitle: "Warm light & clay",
    slug: "/collections/ambient-lighting",
    image: "/images/prod-lamp-1.png",
  },
];

export function Header() {
  const {
    user,
    categories,
    cart,
    audience,
    setAudience,
    isMenuOpen,
    setMenuOpen,
    isSearchOpen,
    setSearchOpen,
    setCartOpen,
  } = useStore();

  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 44);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    let active = true;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.products(
          searchQuery.trim() ? { q: searchQuery.trim() } : { featured: true },
        );
        if (active) setSearchResults(res.products.slice(0, 6));
      } finally {
        if (active) setSearching(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, isSearchOpen]);

  const compact = scrolled || isMenuOpen;

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="relative z-40 bg-[#0B0B0C] text-[#E6C678] text-xs sm:text-[13px] font-medium py-2 px-4 text-center tracking-wide border-b border-white/10">
        <Link
          to="/collections/bogo"
          className="inline-flex items-center gap-2 hover:underline underline-offset-4"
        >
          <span>
            Studio Offer: <strong>50% off the 2nd item</strong>, plus free desk gifts over ₹1,999
          </span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Floating Header: Morphs smoothly from Full Bar at top -> Short 540px Pill when scrolling */}
      <header
        className={`fixed left-0 right-0 z-50 px-2.5 sm:px-6 pointer-events-none transition-all duration-300 ease-out ${
          scrolled ? "top-3" : "top-11"
        }`}
      >
        <div
          className={`mx-auto pointer-events-auto transition-all duration-300 ease-out ${
            compact ? "max-w-[540px]" : "max-w-[1160px]"
          }`}
        >
          <div className="bg-white/95 backdrop-blur-md border border-black/8 shadow-[0_10px_32px_rgb(0,0,0,0.12)] rounded-full h-13 px-2.5 sm:px-5 flex items-center justify-between gap-1 sm:gap-3 transition-all duration-300">
            {/* Left controls */}
            <div className="flex items-center gap-0.5 sm:gap-2">
              <button
                type="button"
                aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                onClick={() => setMenuOpen(!isMenuOpen)}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  isMenuOpen
                    ? "bg-[#1A1A1A] text-white"
                    : "hover:bg-neutral-100 text-[#1A1A1A]"
                }`}
              >
                {isMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
              </button>
              <button
                type="button"
                aria-label="Open search"
                onClick={() => {
                  setMenuOpen(false);
                  setSearchOpen(true);
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-neutral-100 transition-colors text-[#1A1A1A]"
              >
                <Search className="w-4 h-4" />
              </button>

              {!compact && (
                <nav className="hidden lg:flex items-center gap-5 ml-2 text-[13px] font-medium text-neutral-700 whitespace-nowrap">
                  <Link to="/collections/all" className="hover:text-[#1A1A1A] transition-colors">
                    Shop All
                  </Link>
                  <Link to="/collections/bogo" className="hover:text-[#3B6FD8] transition-colors">
                    50% Off 2nd
                  </Link>
                  <Link
                    to="/collections/machined-desk"
                    className="hover:text-[#1A1A1A] transition-colors"
                  >
                    Desk
                  </Link>
                </nav>
              )}
            </div>

            {/* Center Brand Badge */}
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="group relative inline-flex items-center justify-center px-2.5 sm:px-4 py-1 rounded-md border border-amber-300/60 bg-gradient-to-r from-amber-50/70 via-white to-blue-50/70 shadow-xs shrink-0"
            >
              <span className="font-display text-xs sm:text-sm font-bold tracking-[0.18em] sm:tracking-[0.26em] text-[#1A1A1A] pl-[0.18em] sm:pl-[0.26em]">
                KINETA
              </span>
            </Link>

            {/* Right controls */}
            <div className="flex items-center gap-0.5 sm:gap-2 relative">
              {!compact && (
                <nav className="hidden lg:flex items-center gap-5 mr-1 text-[13px] font-medium text-neutral-700 whitespace-nowrap">
                  <Link
                    to="/collections/ambient-lighting"
                    className="hover:text-[#1A1A1A] transition-colors"
                  >
                    Lighting
                  </Link>
                  <Link to="/journal" className="hover:text-[#1A1A1A] transition-colors">
                    Journal
                  </Link>
                </nav>
              )}

              <button
                type="button"
                aria-label="What's new notifications"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-neutral-100 transition-colors text-[#1A1A1A]"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              </button>

              <Link
                to={user ? "/account" : "/login"}
                aria-label={user ? "Your account" : "Sign in"}
                className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 h-8 sm:h-9 rounded-full hover:bg-neutral-100 transition-colors text-xs font-medium text-[#1A1A1A]"
              >
                <UserIcon className="w-4 h-4" />
                {!compact && (
                  <span className="hidden sm:inline max-w-[80px] truncate">
                    {user ? user.name.split(" ")[0] : "Sign In"}
                  </span>
                )}
              </Link>

              <button
                type="button"
                aria-label="Open cart"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-1 px-2.5 sm:px-3 h-8 sm:h-9 rounded-full bg-[#1A1A1A] text-white hover:bg-[#3B6FD8] transition-colors text-xs font-semibold shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{cart.summary.itemCount}</span>
              </button>

              {/* Notification Popover */}
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-12 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-black/10 p-4 z-50"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-display font-semibold text-sm flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#3B6FD8]" />
                        Studio Drops &amp; Offers
                      </span>
                      <button
                        type="button"
                        aria-label="Close notifications"
                        onClick={() => setNotifOpen(false)}
                        className="p-1 rounded-full hover:bg-neutral-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <Link
                        to="/products/knt-01-bolt-titanium-pen"
                        onClick={() => setNotifOpen(false)}
                        className="block p-2.5 rounded-xl bg-[#FDFCF6] border border-black/5 hover:border-[#3B6FD8]/40 transition-colors"
                      >
                        <div className="font-semibold text-[#1A1A1A]">
                          New: Grade-5 Titanium Bolt Pen
                        </div>
                        <p className="text-neutral-600 mt-0.5">
                          Zero-rattle CNC mechanism. Eligible for 50% off 2nd item.
                        </p>
                      </Link>
                      <Link
                        to="/collections/bogo"
                        onClick={() => setNotifOpen(false)}
                        className="block p-2.5 rounded-xl bg-[#FDFCF6] border border-black/5 hover:border-[#3B6FD8]/40 transition-colors"
                      >
                        <div className="font-semibold text-[#1A1A1A]">Promo Codes Active</div>
                        <p className="text-neutral-600 mt-0.5">
                          Use <code className="font-mono font-bold">KINETA10</code> for 10% off or{" "}
                          <code className="font-mono font-bold">WELCOME200</code> on orders ₹999+.
                        </p>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* ZERO-SCROLL ONE-PAGE MEGA-MENU DROP OVERLAY */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs z-40"
            />
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.985 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`fixed inset-x-3 sm:inset-x-6 z-40 mx-auto max-w-[1340px] rounded-[24px] border border-black/10 bg-[#F7F5EE]/98 p-4 sm:p-5 shadow-2xl backdrop-blur-xl lg:overflow-hidden max-h-[calc(100vh-92px)] overflow-y-auto ${
                scrolled ? "top-[74px]" : "top-[104px]"
              }`}
            >
              <div className="grid gap-4 lg:gap-5 lg:grid-cols-12">
                {/* LEFT COLUMN: BY THEME (Compact 3 Horizontal-Split Cards — fits cleanly with 0 scroll!) */}
                <div className="lg:col-span-3 flex flex-col justify-between gap-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                    BY THEME
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 flex-1">
                    {THEME_CARDS.map((card, i) => (
                      <motion.div
                        key={card.title}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.03 * i }}
                      >
                        <Link
                          to={card.slug}
                          onClick={() => setMenuOpen(false)}
                          className="group flex lg:flex-col overflow-hidden rounded-xl border border-black/10 bg-white shadow-xs transition hover:border-[#3B6FD8]/50 hover:shadow-md h-full"
                        >
                          <div className="w-24 sm:w-full h-24 lg:h-24 shrink-0 overflow-hidden bg-[#0B0B0C]">
                            <img
                              src={card.image}
                              alt={card.title}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-2.5 flex flex-col justify-center">
                            <p className="font-display text-xs sm:text-sm font-semibold text-[#1A1A1A] group-hover:text-[#3B6FD8]">
                              {card.title}
                            </p>
                            <p className="text-[11px] text-neutral-500">{card.subtitle}</p>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* CENTER COLUMN: BY CATEGORY (3x2 Compact Photo Tiles + 2 Feature Studio Cards) */}
                <div className="lg:col-span-6 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      BY CATEGORY
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {categories.map((cat, i) => (
                        <motion.div
                          key={cat.slug}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.03 * i }}
                        >
                          <Link
                            to={`/collections/${cat.slug}`}
                            onClick={() => setMenuOpen(false)}
                            className="group relative flex h-24 sm:h-26 flex-col justify-end overflow-hidden rounded-xl border border-black/10 bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <img
                              src={cat.heroImage}
                              alt={cat.name}
                              className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/75 to-transparent" />
                            <span className="relative z-10 font-display text-xs sm:text-sm font-semibold text-[#1A1A1A] group-hover:text-[#3B6FD8]">
                              {cat.name}
                            </span>
                          </Link>
                        </motion.div>
                      ))}
                      <Link
                        to="/collections/all"
                        onClick={() => setMenuOpen(false)}
                        className="group relative flex h-24 sm:h-26 flex-col justify-end overflow-hidden rounded-xl border border-black/10 bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <img
                          src="/images/prod-shelf-1.png"
                          alt="All Hardware"
                          className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent" />
                        <span className="relative z-10 font-display text-xs sm:text-sm font-semibold text-[#1A1A1A] group-hover:text-[#3B6FD8]">
                          All Objects
                        </span>
                      </Link>
                    </div>
                  </div>

                  {/* Interactive Feature Cards row aligned evenly */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setKitOpen(true);
                      }}
                      className="group relative flex h-28 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#12110E] p-3.5 text-left text-white shadow-md transition hover:scale-[1.01]"
                    >
                      <span className="inline-block w-fit rounded-md bg-[#3B6FD8] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        NEW
                      </span>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-semibold">Studio Kit Builder</p>
                          <p className="text-[11px] text-white/65">Build a 3-piece desk setup</p>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6C678]/40 bg-[#E6C678]/15 text-[#E6C678] transition-transform duration-500 group-hover:rotate-45">
                          <Wand2 size={16} />
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setFinderOpen(true);
                      }}
                      className="group relative flex h-28 flex-col justify-between overflow-hidden rounded-xl border border-white/10 p-3.5 text-left text-white shadow-md transition hover:scale-[1.01]"
                      style={{
                        background:
                          "linear-gradient(125deg, #091330 0%, #102559 55%, #1D3F8C 100%)",
                      }}
                    >
                      <span className="inline-block w-fit rounded-md bg-[#3B6FD8] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        FREE
                      </span>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-semibold">Hardware Finder</p>
                          <p className="text-[11px] text-white/75">60-sec material diagnostic</p>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6C678] text-[#0B0B0C] shadow-lg transition-transform duration-500 group-hover:scale-110">
                          <Compass size={16} />
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* RIGHT COLUMN: BY WORKSPACE + BOGO + 5 COLLECTION BARS (aligned cleanly to 1-screen height) */}
                <div className="lg:col-span-3 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500 mb-2">
                      BY WORKSPACE
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: "everyday", label: "Everyday" },
                          { id: "studio", label: "Deep Studio" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setAudience(opt.id);
                            setMenuOpen(false);
                            navigate("/collections/all");
                          }}
                          className={`rounded-xl py-2 text-xs font-semibold transition ${
                            audience === opt.id
                              ? "bg-[#0B0B0C] text-white"
                              : "bg-white border border-black/10 text-[#1A1A1A] hover:border-black/30"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 flex-1 flex flex-col justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      BY COLLECTION
                    </p>
                    <Link
                      to="/collections/bogo"
                      onClick={() => setMenuOpen(false)}
                      className="offer-sheen flex items-center justify-between rounded-xl px-3.5 py-2.5 text-white shadow-md"
                      style={{
                        background: "linear-gradient(95deg, #12100C 0%, #3E3022 100%)",
                      }}
                    >
                      <div>
                        <p className="font-display text-xs font-semibold">Buy 1 Get 50% Off</p>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-[#E6C678]">
                          PICK ANY TWO
                        </p>
                      </div>
                      <span className="rounded-full bg-[#E6C678] px-2 py-0.5 text-[9px] font-extrabold text-[#0B0B0C]">
                        1+1 50%
                      </span>
                    </Link>

                    {[
                      { label: "New Drops", href: "/collections/new", img: "/images/prod-pen-alt.png" },
                      { label: "Top Audio", href: "/collections/audio-tech", img: "/images/prod-audio-1.png" },
                      { label: "X-Pac Carry", href: "/collections/modular-carry", img: "/images/prod-carry-1.png" },
                      { label: "Studio Vessels", href: "/collections/studio-vessels", img: "/images/prod-vessel-1.jpg" },
                      { label: "Track My Order", href: "/pages/track-order", img: "/images/packaging-box.png" },
                    ].map((row) => (
                      <Link
                        key={row.label}
                        to={row.href}
                        onClick={() => setMenuOpen(false)}
                        className="group flex items-center justify-between overflow-hidden rounded-xl border border-black/8 bg-white pl-3 pr-1 py-1 transition hover:border-[#3B6FD8]/45 hover:shadow-xs"
                      >
                        <span className="text-xs font-semibold text-[#1A1A1A] group-hover:text-[#3B6FD8]">
                          {row.label}
                        </span>
                        <img
                          src={row.img}
                          alt={row.label}
                          className="h-8 w-14 rounded-lg object-cover"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50"
            />
            <motion.div
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.2 }}
              className="fixed top-4 left-3 right-3 max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl border border-black/10 z-50 overflow-hidden"
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-black/10">
                <Search className="w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      setSearchOpen(false);
                      navigate(`/collections/all?q=${encodeURIComponent(searchQuery.trim())}`);
                    }
                  }}
                  placeholder="Search titanium pen, cordless lamp, sling, rotary knob..."
                  className="flex-1 text-sm sm:text-base outline-none bg-transparent"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-4">
                <div className="flex items-center justify-between text-xs text-neutral-500 mb-3 px-1">
                  <span>
                    {searching
                      ? "Searching catalog..."
                      : searchQuery.trim()
                        ? `Results for "${searchQuery.trim()}"`
                        : "Popular Objects"}
                  </span>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/collections/all?q=${encodeURIComponent(searchQuery.trim())}`);
                      }}
                      className="text-[#3B6FD8] font-medium hover:underline"
                    >
                      View all in catalog →
                    </button>
                  )}
                </div>

                {searchResults.length === 0 ? (
                  <p className="text-sm text-neutral-500 py-8 text-center">
                    No matching items found. Try "brass", "lamp", "sling", or "titanium".
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {searchResults.map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#FDFCF6] border border-transparent hover:border-black/10 transition-all"
                      >
                        <img
                          src={p.variants[0]?.imageUrl ?? "/images/prod-pen-1.jpg"}
                          alt={p.title}
                          className="w-14 h-14 rounded-lg object-cover bg-neutral-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#1A1A1A] truncate">
                            {p.title}
                          </div>
                          <div className="text-xs text-neutral-500 truncate">
                            {p.category.name}
                          </div>
                          <div className="text-xs font-semibold text-[#3B6FD8] mt-0.5">
                            {formatInr(p.priceInr)}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <CustomKitModal open={kitOpen} onClose={() => setKitOpen(false)} />
      <StyleFinderModal open={finderOpen} onClose={() => setFinderOpen(false)} />
    </>
  );
}
