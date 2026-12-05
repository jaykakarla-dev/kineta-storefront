import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { formatInr } from "../api/client";
import { useStore } from "../context/StoreContext";

export function ProductQuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [variantIdx, setVariantIdx] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setVariantIdx(0);
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const variant = quickViewProduct.variants[variantIdx] ?? quickViewProduct.variants[0];
  const price = quickViewProduct.priceInr + (variant?.priceDeltaInr ?? 0);

  const handleAdd = async () => {
    if (!variant) return;
    setAdding(true);
    try {
      await addToCart({
        productId: quickViewProduct.id,
        variantId: variant.id,
        quantity: 1,
        openDrawer: true,
      });
      setQuickViewProduct(null);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setQuickViewProduct(null)}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative grid w-full max-w-3xl overflow-hidden rounded-[26px] border border-black/10 bg-[#FDFCF6] shadow-2xl sm:grid-cols-12"
        >
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1A1A1A] shadow hover:bg-black/5"
          >
            <X size={18} />
          </button>

          <div className="bg-[#F4F0E2] sm:col-span-6">
            <img
              src={variant?.imageUrl ?? "/images/prod-pen-1.jpg"}
              alt={quickViewProduct.title}
              className="aspect-square h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:col-span-6 sm:p-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                  <Star size={12} fill="currentColor" />
                  {quickViewProduct.rating.toFixed(1)}
                </span>
                <span>{quickViewProduct.category.name}</span>
              </div>

              <h2 className="mt-3 font-display text-2xl font-semibold text-[#1A1A1A]">
                {quickViewProduct.title}
              </h2>
              <p className="mt-1.5 text-xs text-neutral-600">{quickViewProduct.subtitle}</p>

              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold text-[#1A1A1A]">
                  {formatInr(price)}
                </span>
                {quickViewProduct.compareAtInr && (
                  <span className="text-xs text-neutral-400 line-through">
                    {formatInr(quickViewProduct.compareAtInr)}
                  </span>
                )}
              </div>

              {quickViewProduct.variants.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    Finish: {variant?.name}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.variants.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVariantIdx(idx)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                          idx === variantIdx
                            ? "border-[#0B0B0C] bg-[#0B0B0C] text-white"
                            : "border-black/15 bg-white text-[#1A1A1A]"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/30"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-1.5 text-xs text-neutral-600">
                {quickViewProduct.specs.slice(0, 3).map((s) => (
                  <div key={s.label} className="flex items-center gap-2">
                    <Check size={13} className="shrink-0 text-[#3B6FD8]" />
                    <span>
                      <strong>{s.label}:</strong> {s.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={adding || !variant || variant.stock <= 0}
                onClick={() => void handleAdd()}
                className="btn-shine w-full rounded-full bg-[#3B6FD8] py-3 text-sm font-semibold text-white hover:bg-[#2C5AC0] disabled:opacity-50"
              >
                {adding ? "Adding to bag..." : `Quick Add · ${formatInr(price)}`}
              </button>
              <Link
                to={`/products/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-black/15 py-2.5 text-xs font-semibold text-[#1A1A1A] hover:bg-black/5"
              >
                Open Full 3D &amp; Spec Page <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
