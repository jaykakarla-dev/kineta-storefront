import { motion } from "framer-motion";
import { Check, Eye, Heart, Plus, Scale, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { formatInr, type Product } from "../api/client";
import { useStore } from "../context/StoreContext";

export function ProductCard({ product }: { product: Product }) {
  const {
    addToCart,
    wishlistIds,
    toggleWishlist,
    compareIds,
    toggleCompare,
    setQuickViewProduct,
  } = useStore();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const primaryImage = variant?.imageUrl ?? "/images/prod-pen-1.jpg";
  const secondaryImage =
    variant?.secondaryImageUrl && variant.secondaryImageUrl !== primaryImage
      ? variant.secondaryImageUrl
      : primaryImage;
  const hasAlternateAngle = secondaryImage !== primaryImage;

  const activePrice = product.priceInr + (variant?.priceDeltaInr ?? 0);
  const outOfStock = !variant || variant.stock <= 0;
  const isSaved = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const handleQuickAdd = async () => {
    if (!variant || outOfStock || adding) return;
    setAdding(true);
    try {
      await addToCart({
        productId: product.id,
        variantId: variant.id,
        quantity: 1,
        openDrawer: true,
      });
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1600);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group bg-white rounded-2xl border border-black/8 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
    >
      <div>
        {/* Image Frame with Dual-Layer Crossfade & Quick-Inspect Actions */}
        <div className="relative aspect-square overflow-hidden bg-[#F4F0E2]">
          <Link to={`/products/${product.slug}`} className="block relative w-full h-full">
            <img
              src={primaryImage}
              alt={product.title}
              className={`w-full h-full object-cover transition-all duration-500 ${
                hovered && hasAlternateAngle
                  ? "opacity-0 scale-105"
                  : "opacity-100 group-hover:scale-105"
              }`}
            />
            {hasAlternateAngle && (
              <img
                src={secondaryImage}
                alt={`${product.title} alternate view`}
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
                  hovered ? "opacity-100 scale-105" : "opacity-0 scale-100"
                }`}
              />
            )}
          </Link>

          {/* Top-left badge */}
          {product.badge && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0B0B0C]/90 text-white text-[10px] font-bold tracking-wider uppercase shadow-xs">
              {product.badge}
            </span>
          )}

          {/* Top-right rating + wishlist */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[11px] font-semibold text-[#1A1A1A] shadow-xs">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
            <button
              type="button"
              aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
              onClick={() => void toggleWishlist(product.id)}
              className="w-7 h-7 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isSaved ? "fill-rose-500 text-rose-500" : "text-neutral-700"
                }`}
              />
            </button>
          </div>

          {/* Bottom-left BOGO offer pill */}
          {product.isBogoEligible && (
            <span className="offer-sheen absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#0B0B0C]/88 text-[#E6C678] text-[10px] font-semibold tracking-wide backdrop-blur-xs">
              Buy 1 Get 50% Off
            </span>
          )}

          {/* Bottom-right Quick View & Compare triggers */}
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              aria-label={`Quick view ${product.title}`}
              onClick={() => setQuickViewProduct(product)}
              className="w-7 h-7 rounded-full bg-white/95 text-[#1A1A1A] shadow-md flex items-center justify-center hover:bg-[#0B0B0C] hover:text-white transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Compare ${product.title}`}
              onClick={() => toggleCompare(product.id)}
              className={`w-7 h-7 rounded-full shadow-md flex items-center justify-center transition-colors ${
                isCompared
                  ? "bg-[#3B6FD8] text-white"
                  : "bg-white/95 text-[#1A1A1A] hover:bg-[#0B0B0C] hover:text-white"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Swatches & Title */}
        <div className="p-4 pb-2">
          {product.variants.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2.5">
              {product.variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.name}
                  aria-label={`Select finish ${v.name}`}
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`w-4 h-4 rounded-full border transition-transform ${
                    idx === selectedVariantIdx
                      ? "ring-2 ring-[#3B6FD8] ring-offset-1 scale-110 border-black/40"
                      : "border-black/20 hover:scale-110"
                  }`}
                  style={{ backgroundColor: v.colorHex }}
                />
              ))}
              <span className="text-[11px] text-neutral-500 ml-1 truncate">
                {variant?.name}
              </span>
            </div>
          )}

          <Link to={`/products/${product.slug}`} className="block group/title">
            <h3 className="font-display font-semibold text-[15px] leading-snug text-[#1A1A1A] group-hover/title:text-[#3B6FD8] transition-colors line-clamp-2">
              {product.title}
            </h3>
          </Link>
          <p className="text-xs text-neutral-500 mt-1 line-clamp-1">{product.subtitle}</p>
        </div>
      </div>

      {/* Bottom Price + Animated Add CTA */}
      <div className="p-4 pt-2 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-display font-bold text-base text-[#1A1A1A]">
              {formatInr(activePrice)}
            </span>
            {product.compareAtInr && (
              <span className="text-xs text-neutral-400 line-through">
                {formatInr(product.compareAtInr)}
              </span>
            )}
          </div>
          <span className="text-[10px] text-neutral-500">
            {outOfStock ? "Restocking soon" : `${variant.stock} ready to ship`}
          </span>
        </div>

        <button
          type="button"
          disabled={outOfStock || adding}
          onClick={() => void handleQuickAdd()}
          className={`btn-shine inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-white text-xs font-semibold transition-all duration-300 shrink-0 ${
            justAdded
              ? "bg-emerald-600 scale-105"
              : outOfStock
                ? "bg-neutral-300"
                : "bg-[#3B6FD8] hover:bg-[#2C5AC0]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Added</span>
            </>
          ) : outOfStock ? (
            <span>Sold out</span>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>{adding ? "Adding" : "Add"}</span>
            </>
          )}
        </button>
      </div>
    </motion.article>
  );
}
