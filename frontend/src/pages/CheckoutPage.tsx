import { CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api, formatInr, type Order } from "../api/client";
import { useStore } from "../context/StoreContext";

export function CheckoutPage() {
  const { user, cart, promoCode, applyPromoCode, refreshCart, showToast } = useStore();

  const [email, setEmail] = useState(user?.email ?? "");
  const [customerName, setCustomerName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "upi" | "cod">("upi");
  const [promoInput, setPromoInput] = useState(promoCode);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setEmail((prev) => prev || user.email);
      setCustomerName((prev) => prev || user.name);
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const fillDemoShipping = () => {
    setEmail("demo@example.com");
    setCustomerName("Demo Customer");
    setPhone("+91 98201 45678");
    setAddressLine1("402 Kineta House, Linking Road, Bandra West");
    setAddressLine2("Near studio courtyard");
    setCity("Mumbai");
    setStateName("Maharashtra");
    setPostalCode("400050");
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyPromoCode(promoInput.trim());
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        email: email.trim(),
        customerName: customerName.trim(),
        phone: phone.trim(),
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        promoCode,
        paymentMethod,
      });
      setPlacedOrder(res.order);
      await refreshCart("");
      showToast(`Order ${res.order.orderNumber} confirmed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-32 pb-20 sm:px-6">
        <div className="rounded-[24px] border border-emerald-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={26} />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-emerald-700">
            ORDER CONFIRMED
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-obsidian">
            Thank you, {placedOrder.customerName}
          </h1>
          <p className="mt-2 text-sm text-black/65">
            Order reference <span className="font-bold text-obsidian">{placedOrder.orderNumber}</span>{" "}
            is locked in and queued for dispatch to {placedOrder.city}, {placedOrder.state}.
          </p>

          <div className="mt-6 space-y-3 rounded-2xl bg-sand p-5">
            {placedOrder.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span>
                  {item.productTitle} ({item.variantName}) × {item.quantity}
                </span>
                <span className="font-semibold">
                  {formatInr(item.unitPriceInr * item.quantity)}
                </span>
              </div>
            ))}
            {placedOrder.freeGiftTitle && (
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span>Unlocked Gift: {placedOrder.freeGiftTitle}</span>
                <span>FREE</span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-black/10 pt-3 font-display text-lg font-semibold">
              <span>Total Paid</span>
              <span>{formatInr(placedOrder.totalInr)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {user ? (
              <Link
                to="/account"
                className="rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-cream"
              >
                View Order in Account
              </Link>
            ) : (
              <Link
                to={`/pages/track-order?order=${encodeURIComponent(placedOrder.orderNumber)}&email=${encodeURIComponent(placedOrder.email)}`}
                className="rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-cream"
              >
                Track This Order
              </Link>
            )}
            <Link
              to="/collections"
              className="rounded-full border border-black/15 px-6 py-3 text-sm font-semibold text-obsidian"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36 pb-24 text-center">
        <h1 className="font-display text-3xl font-semibold">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-black/60">
          Add precision instruments or carry gear before heading to checkout.
        </p>
        <Link
          to="/collections"
          className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3 text-sm font-semibold text-cream"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream pt-28 pb-20">
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-black/50">
              EXPRESS CHECKOUT
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-obsidian sm:text-4xl">
              Shipping &amp; Payment
            </h1>
          </div>
          <button
            type="button"
            onClick={fillDemoShipping}
            className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:bg-sand"
          >
            Auto-fill Demo Shipping Address
          </button>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid gap-10 lg:grid-cols-12">
          {/* LEFT FORM */}
          <div className="space-y-6 rounded-[24px] border border-black/10 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold">Contact &amp; Delivery</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-black/65">
                  Email for Order Updates &amp; GST Receipt
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-black/65">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-black/65">
                  Apartment / Studio Suite (optional)
                </label>
                <input
                  type="text"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">State</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">PIN Code</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
            </div>

            <div className="border-t border-black/10 pt-5">
              <h2 className="font-display text-xl font-semibold">Payment Mode</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(
                  [
                    { id: "upi", label: "Instant UPI" },
                    { id: "card", label: "Card / RuPay" },
                    { id: "cod", label: "Pay on Delivery" },
                  ] as const
                ).map((mode) => (
                  <label
                    key={mode.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3.5 text-xs font-semibold transition ${
                      paymentMethod === mode.id
                        ? "border-cobalt bg-cobalt/5 text-cobalt"
                        : "border-black/15 bg-cream text-obsidian"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === mode.id}
                      onChange={() => setPaymentMethod(mode.id)}
                      className="accent-cobalt"
                    />
                    <CreditCard size={14} />
                    <span>{mode.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-shine flex w-full items-center justify-center gap-2 rounded-full bg-cobalt py-4 text-sm font-semibold text-white shadow-lg shadow-cobalt/20 hover:bg-cobalt-dark disabled:opacity-60"
            >
              <Lock size={15} />
              {submitting
                ? "Confirming Atomic Stock..."
                : `Complete Order · ${formatInr(cart.summary.totalInr)}`}
            </button>
          </div>

          {/* RIGHT SUMMARY */}
          <aside className="h-fit space-y-5 rounded-[24px] border border-black/10 bg-white p-6 sm:p-8 lg:col-span-5">
            <h2 className="font-display text-xl font-semibold">Bag Summary</h2>

            <div className="divide-y divide-black/10">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productTitle}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="flex-1 text-xs">
                    <p className="font-semibold text-obsidian">{item.productTitle}</p>
                    <p className="text-black/55">
                      {item.variantName} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-obsidian">
                    {formatInr(item.lineTotalInr)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo (KINETA10, WELCOME200)"
                className="flex-1 rounded-xl border border-black/15 bg-cream px-3 py-2 text-xs outline-none focus:border-obsidian"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="rounded-xl bg-obsidian px-4 py-2 text-xs font-semibold text-cream"
              >
                Apply
              </button>
            </div>

            <div className="space-y-2 border-t border-black/10 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-black/60">Subtotal</span>
                <span>{formatInr(cart.summary.subtotalInr)}</span>
              </div>
              {cart.summary.discountInr > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>BOGO &amp; Promo Discounts</span>
                  <span>-{formatInr(cart.summary.discountInr)}</span>
                </div>
              )}
              {cart.summary.giftWrapInr > 0 && (
                <div className="flex justify-between">
                  <span className="text-black/60">Gift Box Packaging</span>
                  <span>{formatInr(cart.summary.giftWrapInr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-black/60">Air Courier Shipping</span>
                <span>
                  {cart.summary.shippingInr === 0 ? "FREE" : formatInr(cart.summary.shippingInr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-3 font-display text-lg font-semibold text-obsidian">
                <span>Total Payable</span>
                <span>{formatInr(cart.summary.totalInr)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-black/60">
              <div className="flex items-center gap-1.5 rounded-xl bg-sand p-2.5">
                <Truck size={14} className="text-cobalt" />
                <span>24h Mumbai dispatch</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-sand p-2.5">
                <ShieldCheck size={14} className="text-cobalt" />
                <span>Verified stock lock</span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
