import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { formatInr } from "../api/client";
import { useStore } from "../context/StoreContext";

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setCartOpen,
    updateCartItem,
    removeCartItem,
    applyPromoCode,
    showToast,
  } = useStore();
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);
  const navigate = useNavigate();

  const { summary } = cart;
  const netMerchandise = Math.max(0, summary.subtotalInr - summary.discountInr);
  const progressPercent = Math.min(
    100,
    Math.round((netMerchandise / summary.freeGiftTier2ThresholdInr) * 100),
  );

  const handleApplyPromo = async (e: FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoError(null);
    try {
      await applyPromoCode(promoInput.trim());
      showToast(`Applied promo ${promoInput.trim().toUpperCase()}`);
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "Invalid promo code");
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            aria-label="Shopping Bag"
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[#FDFCF6] z-50 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-black/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#1A1A1A]" />
                <h2 className="font-display font-bold text-lg">
                  Your Bag ({summary.itemCount})
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setCartOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Gift & Free Shipping Progress */}
            <div className="px-5 py-3.5 bg-[#0B0B0C] text-white">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="inline-flex items-center gap-1.5 text-[#E6C678] font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  {netMerchandise >= summary.freeGiftTier2ThresholdInr
                    ? "Both studio gifts + free shipping unlocked!"
                    : netMerchandise >= summary.freeGiftTier1ThresholdInr
                      ? `Add ${formatInr(summary.freeGiftTier2ThresholdInr - netMerchandise)} more for Tier 2 gift`
                      : `Add ${formatInr(summary.freeGiftTier1ThresholdInr - netMerchandise)} for Free Braided Cable`}
                </span>
                <span className="text-[11px] text-neutral-400">{progressPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  className="h-full bg-gradient-to-r from-[#E6C678] to-[#3B6FD8]"
                />
              </div>
              {summary.freeGiftUnlocked && (
                <p className="text-[11px] text-emerald-300 mt-1.5 flex items-center gap-1">
                  <Gift className="w-3 h-3" /> Unlocked: {summary.freeGiftUnlocked}
                </p>
              )}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cart.items.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#F4F0E2] mx-auto flex items-center justify-center">
                    <ShoppingBag className="w-7 h-7 text-neutral-500" />
                  </div>
                  <div>
                    <p className="font-display font-semibold text-base">
                      Your studio bag is empty
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Explore machined desk tools, ambient lighting, and X-Pac carry.
                    </p>
                  </div>
                  <Link
                    to="/collections/all"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#3B6FD8] text-white text-sm font-semibold hover:bg-[#2C5AC0]"
                  >
                    Browse Objects
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-black/8 p-3.5 flex gap-3.5 shadow-2xs"
                  >
                    <Link
                      to={`/products/${item.productSlug}`}
                      onClick={() => setCartOpen(false)}
                      className="w-20 h-20 rounded-xl overflow-hidden bg-[#F4F0E2] shrink-0"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productTitle}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${item.productSlug}`}
                          onClick={() => setCartOpen(false)}
                          className="font-display font-semibold text-sm leading-tight hover:text-[#3B6FD8] truncate"
                        >
                          {item.productTitle}
                        </Link>
                        <button
                          type="button"
                          aria-label={`Remove ${item.productTitle}`}
                          onClick={() => void removeCartItem(item.id)}
                          className="text-neutral-400 hover:text-rose-600 p-0.5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1.5">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full border border-black/20"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        {item.variantName}
                      </p>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-black/15 rounded-full bg-[#FDFCF6]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              void updateCartItem(item.id, { quantity: item.quantity - 1 })
                            }
                            className="w-7 h-7 flex items-center justify-center hover:text-[#3B6FD8]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() =>
                              void updateCartItem(item.id, { quantity: item.quantity + 1 })
                            }
                            className="w-7 h-7 flex items-center justify-center hover:text-[#3B6FD8]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-display font-bold text-sm">
                          {formatInr(item.lineTotalInr)}
                        </span>
                      </div>

                      <label className="mt-2.5 inline-flex items-center gap-2 text-[11px] text-neutral-600">
                        <input
                          type="checkbox"
                          checked={item.giftWrap}
                          onChange={(e) =>
                            void updateCartItem(item.id, { giftWrap: e.target.checked })
                          }
                          className="rounded border-neutral-300 text-[#3B6FD8]"
                        />
                        <span>Gold-foil presentation gift box (+₹39/item)</span>
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.items.length > 0 && (
              <div className="p-5 bg-white border-t border-black/10 space-y-3.5">
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (KINETA10)"
                      className="w-full pl-8 pr-3 py-2 rounded-full border border-black/15 text-xs outline-none focus:border-[#3B6FD8]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-700"
                  >
                    Apply
                  </button>
                </form>
                {promoError && <p className="text-xs text-rose-600">{promoError}</p>}

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span>{formatInr(summary.subtotalInr)}</span>
                  </div>
                  {summary.bogoDiscountInr > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>50% Off 2nd Item Savings</span>
                      <span>−{formatInr(summary.bogoDiscountInr)}</span>
                    </div>
                  )}
                  {summary.promoDiscountInr > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Promo ({summary.appliedPromoCode})</span>
                      <span>−{formatInr(summary.promoDiscountInr)}</span>
                    </div>
                  )}
                  {summary.giftWrapInr > 0 && (
                    <div className="flex justify-between text-neutral-600">
                      <span>Gift Wrapping</span>
                      <span>{formatInr(summary.giftWrapInr)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Shipping</span>
                    <span>
                      {summary.shippingInr === 0 ? "FREE" : formatInr(summary.shippingInr)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-display font-bold pt-2 border-t border-black/10">
                    <span>Total</span>
                    <span>{formatInr(summary.totalInr)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate("/checkout");
                  }}
                  className="btn-shine w-full py-3 rounded-full bg-[#3B6FD8] hover:bg-[#2C5AC0] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <span>Checkout Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
