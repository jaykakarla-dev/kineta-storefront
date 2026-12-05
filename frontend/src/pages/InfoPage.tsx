import { CheckCircle2, HelpCircle, PackageSearch, ShieldCheck, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { api, formatInr, type Order } from "../api/client";
import { useStore } from "../context/StoreContext";

const STATIC_PAGES: Record<
  string,
  { eyebrow: string; title: string; lead: string; sections: Array<{ heading: string; body: string }> }
> = {
  about: {
    eyebrow: "OUR DESIGN STUDIO",
    title: "About Kineta",
    lead: "Kineta builds quiet, service-oriented desk tools, acoustic controllers, and modular carry from Mumbai using aerospace alloys and small-batch ceramics.",
    sections: [
      {
        heading: "Material Honesty",
        body: "Every surface stays unpainted wherever possible — beads, chamfered edges, PVD steel, raw C360 brass, and 1260°C stoneware age cleanly with use instead of peeling.",
      },
      {
        heading: "Engineered for Repairability",
        body: "Refill springs, encoders, gaskets, and LED drivers use standard fasteners so an everyday instrument outlasts disposable tech cycles.",
      },
    ],
  },
  warranty: {
    eyebrow: "5-YEAR COVERAGE",
    title: "Mechanical & Electronics Warranty",
    lead: "Solid titanium, brass, and aluminum hardware carries a 5-year mechanical replacement promise; powered lamps and macro dials carry 2-year cover.",
    sections: [
      {
        heading: "What Is Covered",
        body: "Bolt channels, magnets, rotary detents, LED warm-dimming arrays, and Fidlock buckles against manufacturing defects under normal studio use.",
      },
      {
        heading: "Fast Replacement Desk",
        body: "Share your order number (for example KNT-2026-481920) with a quick photo and we dispatch replacement hardware or parts within 48 hours.",
      },
    ],
  },
  "shipping-returns": {
    eyebrow: "LOGISTICS & RETURNS",
    title: "Shipping & 14-Day Returns",
    lead: "Complimentary insured air shipping on orders above ₹1,499 across India, with free 14-day pickups for unused items.",
    sections: [
      {
        heading: "Dispatch Cadence",
        body: "Orders placed before 14:00 IST ship same business day from Bandra West, Mumbai via Blue Dart or Delhivery Express.",
      },
      {
        heading: "Returns & Variant Swaps",
        body: "Unused hardware in its original kraft crate qualifies for a free finish swap or full refund within 14 days of delivery.",
      },
    ],
  },
  "privacy-terms": {
    eyebrow: "TRUST & COMPLIANCE",
    title: "Privacy & Terms of Service",
    lead: "Kineta stores only session, cart, wishlist, review, and shipping records necessary to fulfill your orders.",
    sections: [
      {
        heading: "Credential & Payment Safety",
        body: "Passwords use per-user cryptographic scrypt hashes; session tokens travel via HTTP-only signed cookies with rate limiting across sensitive routes.",
      },
      {
        heading: "GST Invoicing",
        body: "All INR prices are inclusive of applicable Indian GST; studio and corporate orders receive tax breakdowns automatically.",
      },
    ],
  },
};

export function InfoPage() {
  const { slug = "about" } = useParams();
  const [searchParams] = useSearchParams();
  const { showToast } = useStore();

  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") ?? "KNT-2026-481920");
  const [email, setEmail] = useState(searchParams.get("email") ?? "demo@example.com");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState("");

  useEffect(() => {
    const qOrder = searchParams.get("order");
    const qEmail = searchParams.get("email");
    if (qOrder) setOrderNumber(qOrder);
    if (qEmail) setEmail(qEmail);
  }, [searchParams]);

  if (slug === "track-order") {
    const handleTrack = async (e: React.FormEvent) => {
      e.preventDefault();
      setTrackError("");
      setTracking(true);
      try {
        const res = await api.trackOrder(orderNumber.trim(), email.trim());
        setTrackedOrder(res.order);
      } catch (err) {
        setTrackedOrder(null);
        const msg = err instanceof Error ? err.message : "Order not found";
        setTrackError(msg);
        showToast(msg);
      } finally {
        setTracking(false);
      }
    };

    return (
      <div className="min-h-screen bg-cream pt-28 pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-[24px] border border-black/10 bg-white p-7 shadow-sm sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-sand px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-obsidian">
              <PackageSearch size={14} />
              Order Tracking
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold text-obsidian sm:text-4xl">
              Track Your Kineta Dispatch
            </h1>
            <p className="mt-2 text-sm text-black/60">
              Try our seeded demo record: <code className="font-semibold">KNT-2026-481920</code>{" "}
              with <code className="font-semibold">demo@example.com</code>.
            </p>

            <form onSubmit={handleTrack} className="mt-6 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Order Number (KNT-...)"
                className="rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian sm:col-span-5"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian sm:col-span-4"
              />
              <button
                type="submit"
                disabled={tracking}
                className="btn-shine rounded-xl bg-cobalt px-5 py-3 text-sm font-semibold text-white hover:bg-cobalt-dark sm:col-span-3"
              >
                {tracking ? "Checking..." : "Track"}
              </button>
            </form>

            {trackError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {trackError}
              </div>
            )}

            {trackedOrder && (
              <div className="mt-6 space-y-4 rounded-2xl bg-sand p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-cobalt">
                      {trackedOrder.orderNumber}
                    </p>
                    <p className="font-display text-xl font-semibold text-obsidian">
                      Status: <span className="capitalize">{trackedOrder.status}</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 size={14} />
                    {formatInr(trackedOrder.totalInr)}
                  </span>
                </div>

                <div className="divide-y divide-black/10 border-t border-black/10 pt-3">
                  {trackedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2 text-sm">
                      <span>
                        {item.productTitle} ({item.variantName}) × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const page = STATIC_PAGES[slug] ?? STATIC_PAGES.about;

  return (
    <div className="min-h-screen bg-cream pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-[26px] border border-black/10 bg-white p-8 shadow-sm sm:p-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-obsidian">
            {slug === "warranty" ? (
              <ShieldCheck size={13} />
            ) : slug === "shipping-returns" ? (
              <Truck size={13} />
            ) : (
              <HelpCircle size={13} />
            )}
            {page.eyebrow}
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-obsidian sm:text-5xl">
            {page.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-black/70">{page.lead}</p>

          <div className="mt-8 space-y-6 border-t border-black/10 pt-8">
            {page.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-xl font-semibold text-obsidian">
                  {section.heading}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-black/70">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-black/10 pt-6">
            <Link
              to="/collections"
              className="rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-cream"
            >
              Browse Hardware
            </Link>
            <Link
              to="/pages/track-order"
              className="rounded-full border border-black/15 px-6 py-2.5 text-xs font-semibold text-obsidian"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
