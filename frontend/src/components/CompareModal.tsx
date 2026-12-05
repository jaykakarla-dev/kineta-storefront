import { AnimatePresence, motion } from "framer-motion";
import { Scale, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";

import { formatInr } from "../api/client";
import { useStore } from "../context/StoreContext";

export function CompareModal() {
  const {
    products,
    compareIds,
    isCompareOpen,
    setCompareOpen,
    toggleCompare,
    clearCompare,
  } = useStore();

  const selected = products.filter((p) => compareIds.includes(p.id));

  if (selected.length === 0) return null;

  return (
    <>
      {/* FLOATING COMPARE BAR */}
      <AnimatePresence>
        {!isCompareOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-[#0B0B0C]/95 px-4 py-2 text-xs text-white shadow-2xl backdrop-blur-md"
          >
            <Scale size={14} className="text-[#E6C678]" />
            <span className="font-semibold">
              Compare ({selected.length}/3)
            </span>
            <div className="flex -space-x-2">
              {selected.map((p) => (
                <img
                  key={p.id}
                  src={p.variants[0]?.imageUrl}
                  alt={p.title}
                  className="h-7 w-7 rounded-full border border-[#0B0B0C] object-cover"
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="rounded-full bg-[#3B6FD8] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2C5AC0]"
            >
              Inspect
            </button>
            <button
              type="button"
              aria-label="Clear compare list"
              onClick={clearCompare}
              className="rounded-full p-1 text-white/60 hover:text-white"
            >
              <Trash2 size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SIDE-BY-SIDE SPEC COMPARISON MATRIX MODAL */}
      <AnimatePresence>
        {isCompareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCompareOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-x-auto rounded-[24px] border border-black/10 bg-[#FDFCF6] p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#1A1A1A]">
                  Side-by-Side Hardware Comparison
                </h2>
                <button
                  type="button"
                  aria-label="Close comparison"
                  onClick={() => setCompareOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {selected.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-4"
                  >
                    <div>
                      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F4F0E2]">
                        <img
                          src={p.variants[0]?.imageUrl}
                          alt={p.title}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          aria-label={`Remove ${p.title} from compare`}
                          className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs shadow"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <h3 className="mt-3 font-display text-base font-semibold">{p.title}</h3>
                      <p className="font-display text-lg font-bold text-[#3B6FD8]">
                        {formatInr(p.priceInr)}
                      </p>

                      <dl className="mt-4 space-y-2 border-t border-black/10 pt-3 text-xs">
                        <div className="flex justify-between">
                          <dt className="text-neutral-500">World</dt>
                          <dd className="font-semibold">{p.category.name}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-neutral-500">Rating</dt>
                          <dd className="font-semibold">{p.rating.toFixed(1)}★</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-neutral-500">Stock</dt>
                          <dd className="font-semibold">{p.totalStock} units</dd>
                        </div>
                        {p.specs.slice(0, 3).map((s) => (
                          <div key={s.label} className="flex justify-between gap-2">
                            <dt className="text-neutral-500">{s.label}</dt>
                            <dd className="text-right font-semibold">{s.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <Link
                      to={`/products/${p.slug}`}
                      onClick={() => setCompareOpen(false)}
                      className="mt-5 block rounded-full bg-[#0B0B0C] py-2.5 text-center text-xs font-semibold text-white hover:bg-[#3B6FD8]"
                    >
                      View Product →
                    </Link>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
