import { Heart, LogOut, Package, ShieldCheck, User as UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api, formatInr, type Order, type Product } from "../api/client";
import { ProductCard } from "../components/ProductCard";
import { useStore } from "../context/StoreContext";

export function AccountPage() {
  const navigate = useNavigate();
  const { user, authLoading, logout, refreshUser, showToast } = useStore();

  const [tab, setTab] = useState<"orders" | "wishlist" | "profile">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone || "");
    setLoadingData(true);

    Promise.all([api.orders(), api.wishlist()])
      .then(([ordRes, wishRes]) => {
        setOrders(ordRes.orders);
        setWishlistItems(wishRes.items);
      })
      .finally(() => setLoadingData(false));
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-36 pb-24">
        <div className="h-44 animate-pulse rounded-[24px] bg-sand" />
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({ name: name.trim(), phone: phone.trim() });
      await refreshUser();
      showToast("Profile updated.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream pt-28 pb-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
        {/* Account Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-obsidian p-7 text-cream sm:p-9">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gold-warm">
              <ShieldCheck size={12} />
              {user.role === "admin" ? "Studio Admin" : "Verified Member"}
            </span>
            <h1 className="mt-2 font-display text-3xl font-semibold text-white">{user.name}</h1>
            <p className="text-sm text-white/65">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate("/");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-7 flex gap-2 overflow-x-auto pb-2">
          {[
            { id: "orders" as const, label: `Orders (${orders.length})`, icon: Package },
            { id: "wishlist" as const, label: `Saved (${wishlistItems.length})`, icon: Heart },
            { id: "profile" as const, label: "Profile & Contact", icon: UserIcon },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                tab === item.id
                  ? "bg-obsidian text-cream"
                  : "border border-black/15 bg-white text-obsidian hover:bg-black/5"
              }`}
            >
              <item.icon size={14} />
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="mt-7">
          {tab === "orders" && (
            <div className="space-y-4">
              {loadingData ? (
                <div className="h-36 animate-pulse rounded-2xl bg-sand" />
              ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
                  <p className="font-display text-xl font-semibold">No orders placed yet</p>
                  <Link
                    to="/collections"
                    className="mt-4 inline-block rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-cream"
                  >
                    Explore Hardware
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-[20px] border border-black/10 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-cobalt">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-black/55">
                          Placed {new Date(order.createdAt).toLocaleDateString("en-IN")} ·{" "}
                          {order.city}, {order.state}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold uppercase text-emerald-800">
                          {order.status}
                        </span>
                        <p className="mt-1 font-display text-lg font-semibold text-obsidian">
                          {formatInr(order.totalInr)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 text-sm">
                          <img
                            src={item.imageUrl}
                            alt={item.productTitle}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-obsidian">{item.productTitle}</p>
                            <p className="text-xs text-black/55">
                              {item.variantName} × {item.quantity}
                            </p>
                          </div>
                          <span className="font-semibold">
                            {formatInr(item.unitPriceInr * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === "wishlist" && (
            <div>
              {wishlistItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
                  <p className="font-display text-xl font-semibold">Wishlist is empty</p>
                  <p className="mt-1 text-sm text-black/60">
                    Click Save on any product card to pin hardware here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {wishlistItems.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-xl space-y-4 rounded-[22px] border border-black/10 bg-white p-7"
            >
              <h2 className="font-display text-xl font-semibold">Profile Details</h2>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-black/65">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-cream px-4 py-2.5 text-sm outline-none focus:border-obsidian"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-cream hover:bg-espresso"
              >
                {savingProfile ? "Saving..." : "Update Profile"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
