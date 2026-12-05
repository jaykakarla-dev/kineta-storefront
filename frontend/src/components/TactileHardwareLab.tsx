import { motion } from "framer-motion";
import { RotateCw, Sliders, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const DIAL_MODES = [
  "Master Gain · -12 dB",
  "Timeline Frame Scrub",
  "Figma Canvas Zoom",
  "Color Temperature Fine",
  "Studio Monitor Mute",
  "Shutter Aperture f/2.0",
];

export function TactileHardwareLab() {
  const [dialAngle, setDialAngle] = useState(45);
  const [kelvin, setKelvin] = useState(2700);
  const [boltLocked, setBoltLocked] = useState(false);
  const [cycleCount, setCycleCount] = useState(1420);

  const detentStep = Math.round(((dialAngle % 360) + 360) % 360 / 15) % 24;
  const modeLabel = DIAL_MODES[detentStep % DIAL_MODES.length];

  const warmthPct = (kelvin - 2200) / (4800 - 2200);
  const glowColor =
    warmthPct < 0.35
      ? "rgba(255, 178, 86, 0.72)"
      : warmthPct < 0.7
        ? "rgba(255, 214, 138, 0.72)"
        : "rgba(235, 245, 255, 0.75)";

  return (
    <section className="border-y border-white/10 bg-[#0B0B0C] py-16 text-[#FDFCF6] sm:py-22">
      <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#E6C678]">
              <Sparkles size={13} />
              INTERACTIVE BENCHMARK LAB
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
              Feel the Detent Before It Ships.
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-white/60 sm:text-sm">
            Test rotary encoder sensitivity, luminaire warm-dimming curves, and Grade-5 J-slot
            spring lock right in your browser.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* 1. ROTARY ENCODER PLAYGROUND */}
          <div className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#15130F] p-6">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-widest text-[#E6C678]">
                  01 · Rotary Encoder
                </span>
                <span className="font-mono text-[11px] text-white/60">
                  Step {String(detentStep + 1).padStart(2, "0")} / 24
                </span>
              </div>

              <div className="my-7 flex items-center justify-center">
                <motion.button
                  type="button"
                  aria-label="Turn tactile brass rotary knob"
                  animate={{ rotate: dialAngle }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  onClick={() => setDialAngle((a) => a + 30)}
                  className="relative flex h-32 w-32 items-center justify-center rounded-full border-4 border-[#C69B42] shadow-[0_14px_40px_rgba(0,0,0,0.8)]"
                  style={{
                    background:
                      "radial-gradient(circle at 35% 30%, #484642 0%, #1b1a17 62%, #0c0c0b 100%)",
                  }}
                >
                  <span className="absolute top-3 h-3 w-3 rounded-full bg-[#E6C678] shadow-[0_0_10px_#E6C678]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Click to Turn
                  </span>
                </motion.button>
              </div>

              <p className="text-center font-mono text-xs text-[#9BB8F5]">{modeLabel}</p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <button
                type="button"
                onClick={() => setDialAngle((a) => a + 15)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-semibold hover:bg-white/20"
              >
                <RotateCw size={12} /> +1 Detent
              </button>
              <Link
                to="/products/dial-01-cnc-macro-rotary"
                className="font-semibold text-[#E6C678] hover:underline"
              >
                Inspect Dial-01 →
              </Link>
            </div>
          </div>

          {/* 2. CIRCADIAN WARM-DIMMER SIMULATOR */}
          <div className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#15130F] p-6">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-widest text-[#E6C678]">
                  02 · CRI 95+ Dimmer
                </span>
                <span className="font-mono text-[11px] text-white/60">{kelvin}K</span>
              </div>

              <div className="relative my-6 flex h-36 items-center justify-center overflow-hidden rounded-2xl bg-[#0B0B0C]">
                <div
                  className="h-28 w-44 rounded-full blur-2xl transition-colors duration-300"
                  style={{ background: glowColor }}
                />
                <div className="absolute flex flex-col items-center">
                  <div className="h-10 w-24 rounded-t-full bg-gradient-to-b from-[#F4DC94] to-[#9E7827] shadow-lg" />
                  <div className="h-9 w-2 rounded-b bg-[#C69B42]" />
                  <div className="h-2 w-12 rounded-full bg-[#C69B42]" />
                </div>
              </div>

              <label className="flex items-center gap-3 text-xs text-white/75">
                <Sliders size={14} className="shrink-0 text-[#E6C678]" />
                <input
                  type="range"
                  aria-label="Color temperature slider"
                  min={2200}
                  max={4800}
                  step={100}
                  value={kelvin}
                  onChange={(e) => setKelvin(Number(e.target.value))}
                  className="w-full accent-[#E6C678]"
                />
              </label>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <span className="text-white/60">
                {kelvin <= 2700 ? "Evening Amber" : kelvin <= 3600 ? "Neutral Ink" : "Clean Daylight"}
              </span>
              <Link
                to="/products/halo-cordless-brass-lamp"
                className="font-semibold text-[#E6C678] hover:underline"
              >
                Inspect Halo Lamp →
              </Link>
            </div>
          </div>

          {/* 3. TITANIUM J-SLOT BOLT ACTUATOR */}
          <div className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#15130F] p-6">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-widest text-[#E6C678]">
                  03 · J-Slot Bolt Action
                </span>
                <span className="font-mono text-[11px] text-white/60">
                  {cycleCount.toLocaleString("en-IN")} cycles
                </span>
              </div>

              <div className="my-7 flex items-center justify-center">
                <button
                  type="button"
                  aria-label="Actuate titanium bolt mechanism"
                  onClick={() => {
                    setBoltLocked((b) => !b);
                    setCycleCount((c) => c + 1);
                  }}
                  className="relative flex h-32 w-56 items-center justify-center rounded-2xl border border-white/15 bg-[#0B0B0C] px-6 transition hover:border-[#E6C678]/50"
                >
                  {/* Simulated Titanium Pen Body & Machined J-Slot */}
                  <div className="relative h-12 w-full rounded-full bg-gradient-to-b from-[#d8dce3] via-[#9ea3ac] to-[#4c5159] shadow-lg">
                    <div className="absolute top-3 left-10 h-6 w-16 rounded-full bg-[#151517] shadow-inner" />
                    <motion.div
                      animate={{
                        x: boltLocked ? 38 : 0,
                        y: boltLocked ? 7 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 520, damping: 24 }}
                      className="absolute top-2 left-11 h-5 w-5 rounded-full border border-[#FFF2CF] bg-[#C69B42] shadow-md"
                    />
                  </div>
                </button>
              </div>

              <p className="text-center font-mono text-xs text-white/75">
                {boltLocked ? "CARTRIDGE DEPLOYED · LOCKED" : "RETRACTED · CLICK TO ACTUATE"}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <span className="text-white/60">±0.02mm Ti-6Al-4V</span>
              <Link
                to="/products/knt-01-bolt-titanium-pen"
                className="font-semibold text-[#E6C678] hover:underline"
              >
                Inspect KNT-01 →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
