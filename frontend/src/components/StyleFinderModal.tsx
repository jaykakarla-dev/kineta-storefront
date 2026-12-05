import { AnimatePresence, motion } from "framer-motion";
import { Compass, ArrowRight, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { formatInr } from "../api/client";
import { useStore } from "../context/StoreContext";

const QUESTIONS = [
  {
    id: "space",
    prompt: "Where will your new setup live?",
    options: [
      { label: "Deep-focus Studio Desk", value: "studio" },
      { label: "Daily Commute & Cafe Carry", value: "everyday" },
      { label: "Architectural Living & Morning Ritual", value: "ambient" },
    ],
  },
  {
    id: "material",
    prompt: "Which tactile finish speaks to you?",
    options: [
      { label: "Matte Obsidian & Titanium", value: "dark" },
      { label: "Brushed Brass & Walnut", value: "warm" },
      { label: "Minimal Silver & Basalt Ceramic", value: "stone" },
    ],
  },
];

export function StyleFinderModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { products } = useStore();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const pickAnswer = (qId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  const recommended = products.filter((p) => {
    if (answers.space === "studio") return p.audience === "studio" || p.category.slug === "audio-tech";
    if (answers.space === "everyday") return p.category.slug === "modular-carry" || p.audience === "everyday";
    return p.category.slug === "ambient-lighting" || p.category.slug === "studio-vessels";
  }).slice(0, 3);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-4 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-auto sm:w-full sm:max-w-lg bg-[#0D1B4C] text-white rounded-3xl shadow-2xl z-50 overflow-hidden border border-white/15"
          >
            <div className="p-5 border-b border-white/15 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#E6C678]" />
                <h3 className="font-display font-bold text-lg">
                  Setup & Finish Finder
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close finder"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {step < QUESTIONS.length ? (
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#E6C678] mb-2">
                    Step {step + 1} of {QUESTIONS.length}
                  </p>
                  <h4 className="font-display text-xl font-bold mb-5">
                    {QUESTIONS[step]?.prompt}
                  </h4>
                  <div className="space-y-3">
                    {QUESTIONS[step]?.options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => pickAnswer(QUESTIONS[step]!.id, opt.value)}
                        className="w-full p-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left text-sm font-medium flex items-center justify-between transition-colors"
                      >
                        <span>{opt.label}</span>
                        <ArrowRight className="w-4 h-4 text-[#E6C678]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#E6C678] mb-1">
                    Curated For Your Space
                  </p>
                  <h4 className="font-display text-xl font-bold mb-4">
                    Your Ideal Kineta Trio
                  </h4>
                  <div className="space-y-3 mb-5">
                    {recommended.map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        onClick={onClose}
                        className="flex items-center gap-3.5 p-3 rounded-2xl bg-white text-[#1A1A1A] hover:ring-2 hover:ring-[#E6C678] transition-all"
                      >
                        <img
                          src={p.variants[0]?.imageUrl ?? "/images/prod-pen-1.jpg"}
                          alt={p.title}
                          className="w-14 h-14 rounded-xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm truncate">{p.title}</div>
                          <div className="text-xs text-neutral-500 truncate">{p.subtitle}</div>
                        </div>
                        <span className="font-display font-bold text-sm text-[#3B6FD8]">
                          {formatInr(p.priceInr)}
                        </span>
                      </Link>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={reset}
                    className="text-xs text-white/75 hover:text-white underline underline-offset-4"
                  >
                    Retake quiz
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
