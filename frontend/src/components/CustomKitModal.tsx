import { AnimatePresence, motion } from "framer-motion";
import { Check, Layers, Sparkles, X } from "lucide-react";
import { useState } from "react";

import { formatInr, type Product } from "../api/client";
import { useStore } from "../context/StoreContext";

export function CustomKitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { products, addToCart, setCartOpen, showToast } = useStore();
  const kitCandidates = products.slice(0, 6);
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    kitCandidates.slice(0, 2).map((p) => p.id),
  );
  const [adding, setAdding] = useState(false);

  const toggleProduct = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const chosenProducts: Product[] = kitCandidates.filter((p) =>
    selectedIds.includes(p.id),
  );
  const kitTotal = chosenProducts.reduce((sum, p) => sum + p.priceInr, 0);

  const handleAddKit = async () => {
    if (chosenProducts.length === 0 || adding) return;
    setAdding(true);
    try {
      for (const p of chosenProducts) {
        const v = p.variants[0];
        if (v && v.stock > 0) {
          await addToCart({
            productId: p.id,
            variantId: v.id,
            quantity: 1,
            openDrawer: false,
          });
        }
      }
      onClose();
      setCartOpen(true);
      showToast(`Added ${chosenProducts.length}-piece custom desk kit`);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-4 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-auto sm:w-full sm:max-w-2xl max-h-[88vh] bg-[#FDFCF6] rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            <div className="p-5 bg-white border-b border-black/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-[#3B6FD8]" />
                <div>
                  <h3 className="font-display font-bold text-lg">
                    Custom Desk Kit Builder
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Pick 2+ objects to auto-unlock 50% off eligible second items
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close kit builder"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {kitCandidates.map((p) => {
                const active = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProduct(p.id)}
                    className={`text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                      active
                        ? "bg-white border-[#3B6FD8] ring-2 ring-[#3B6FD8]/20"
                        : "bg-white/70 border-black/10 hover:border-black/30"
                    }`}
                  >
                    <img
                      src={p.variants[0]?.imageUrl ?? "/images/prod-pen-1.jpg"}
                      alt={p.title}
                      className="w-14 h-14 rounded-xl object-cover bg-neutral-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm truncate">{p.title}</div>
                      <div className="text-xs text-neutral-500">{formatInr(p.priceInr)}</div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        active ? "bg-[#3B6FD8] text-white" : "border border-neutral-300"
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-5 bg-white border-t border-black/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-neutral-500">
                  {chosenProducts.length} selected
                </div>
                <div className="font-display font-bold text-lg">{formatInr(kitTotal)}</div>
              </div>
              <button
                type="button"
                disabled={chosenProducts.length === 0 || adding}
                onClick={() => void handleAddKit()}
                className="btn-shine px-6 py-3 rounded-full bg-[#3B6FD8] hover:bg-[#2C5AC0] disabled:bg-neutral-300 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{adding ? "Adding Kit..." : "Add Custom Kit to Bag"}</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
