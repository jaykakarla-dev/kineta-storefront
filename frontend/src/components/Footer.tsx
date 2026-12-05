import { ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { api } from "../api/client";
import { useStore } from "../context/StoreContext";

export function Footer() {
  const { categories } = useStore();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setStatus({ ok: true, text: res.message });
      setEmail("");
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Could not subscribe right now",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-gradient-to-b from-[#FDFCF6] via-[#F4F0E2] to-[#E6D7BE] text-[#1A1A1A] border-t border-black/10 pt-14 pb-10 px-4 sm:px-8">
      <div className="max-w-[1370px] mx-auto">
        {/* Centered Badge + Newsletter */}
        <div className="flex flex-col items-center text-center mb-12 pb-10 border-b border-black/10">
          <div className="inline-flex items-center justify-center px-6 py-2 rounded-lg border border-amber-400/50 bg-white/80 shadow-sm mb-3">
            <span className="font-display text-2xl font-bold tracking-[0.28em] pl-[0.28em]">
              KINETA
            </span>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-600 mb-6">
            Machined Desk, Tactile Carry & Architectural Lighting · Studio Mumbai
          </p>

          <form
            onSubmit={handleSubscribe}
            className="w-full max-w-md flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Join Kineta Dispatch for 10% off..."
                aria-label="Newsletter email"
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-black/15 text-sm outline-none focus:border-[#3B6FD8]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#1A1A1A] text-white text-sm font-semibold hover:bg-[#3B6FD8] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <span>{submitting ? "Joining..." : "Subscribe"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          {status && (
            <p
              className={`mt-2.5 text-xs font-medium inline-flex items-center gap-1.5 ${
                status.ok ? "text-emerald-800" : "text-rose-700"
              }`}
            >
              {status.ok && <CheckCircle2 className="w-3.5 h-3.5" />}
              {status.text}
            </p>
          )}
        </div>

        {/* Multi-Column Links matching Mesmerize Architecture */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 text-xs leading-relaxed text-neutral-700">
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#1A1A1A]">
              About Kineta Studio
            </h3>
            <p>
              Kineta designs durable everyday desk tools, modular X-Pac carry, cordless warm
              lighting, and vitrified stoneware vessels engineered for quiet tactile satisfaction.
              All products ship in plastic-free foil presentation boxes with a 2-year mechanical
              warranty.
            </p>
            <div className="pt-1 space-y-1 text-neutral-600">
              <p>
                <strong>Studio Workshop:</strong> Unit 204, Industrial Design Compound, Lower Parel,
                Mumbai 400013
              </p>
              <p>
                <strong>Support:</strong> studio@kineta-objects.local · Mon–Sat 10 AM – 6 PM IST
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#1A1A1A] mb-3">
              Five Worlds
            </h3>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    to={`/collections/${cat.slug}`}
                    className="hover:text-[#3B6FD8] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/collections/bogo" className="hover:text-[#3B6FD8] font-semibold">
                  50% Off 2nd Item
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#1A1A1A] mb-3">
              Discover
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/collections/all" className="hover:text-[#3B6FD8]">
                  All Objects
                </Link>
              </li>
              <li>
                <Link to="/collections/new" className="hover:text-[#3B6FD8]">
                  New Drops
                </Link>
              </li>
              <li>
                <Link to="/journal" className="hover:text-[#3B6FD8]">
                  The Kineta Journal
                </Link>
              </li>
              <li>
                <Link to="/pages/about" className="hover:text-[#3B6FD8]">
                  Materials & Craft
                </Link>
              </li>
              <li>
                <Link to="/pages/warranty" className="hover:text-[#3B6FD8]">
                  2-Year Warranty
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#1A1A1A] mb-3">
              Customer Care
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/pages/track-order" className="hover:text-[#3B6FD8]">
                  Track My Order
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#3B6FD8]">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#3B6FD8]">
                  Demo Sign In (demo@example.com)
                </Link>
              </li>
              <li>
                <Link to="/pages/shipping-returns" className="hover:text-[#3B6FD8]">
                  Shipping & 14-Day Returns
                </Link>
              </li>
              <li>
                <Link to="/pages/privacy-terms" className="hover:text-[#3B6FD8]">
                  Privacy & Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-black/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-600">
          <p>© {new Date().getFullYear()} Jay Kakarla · Falconova.com. All rights reserved.</p>
          <p>Demo promo codes: KINETA10 (10% off) · WELCOME200 (₹200 off ₹999+)</p>
        </div>
      </div>
    </footer>
  );
}
