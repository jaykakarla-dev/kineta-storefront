import { Box, IndianRupee, PackageCheck, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api, formatInr } from "../api/client";
import { useStore } from "../context/StoreContext";

interface AdminOverview {
  totals: {
    product_count: number;
    order_count: number;
    revenue_inr: number;
    user_count: number;
  };
  recentOrders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    email: string;
    total_inr: number;
    status: string;
    created_at: string;
  }>;
}

export function AdminPage() {
  const { user, products, refreshProducts, showToast } = useStore();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stockDrafts, setStockDrafts] = useState<Record<number, number>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.adminOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin access required");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadOverview();
    }
  }, [user, loadOverview]);

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 pt-36 pb-24 text-center">
        <div className="rounded-[24px] border border-black/10 bg-white p-10 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <ShieldAlert size={22} />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#1A1A1A]">
            Studio Admin Access Only
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Inventory mutations and order fulfillment endpoints are restricted strictly to
            authenticated studio administrators (`admin@kineta.local`).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/login"
              className="rounded-full bg-[#0B0B0C] px-6 py-2.5 text-xs font-semibold text-white"
            >
              Sign In
            </Link>
            <Link
              to="/"
              className="rounded-full border border-black/15 px-6 py-2.5 text-xs font-semibold text-[#1A1A1A]"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleStatusChange = async (
    orderId: number,
    status: "confirmed" | "packed" | "shipped" | "delivered" | "cancelled",
  ) => {
    try {
      await api.adminUpdateOrderStatus(orderId, status);
      showToast(`Order #${orderId} updated to ${status}`);
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update order");
    }
  };

  const handleStockUpdate = async (variantId: number, currentStock: number) => {
    const nextStock = stockDrafts[variantId] ?? currentStock;
    try {
      await api.adminUpdateStock(variantId, nextStock);
      showToast("Stock count updated in SQLite");
      await refreshProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update stock");
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF6] pt-28 pb-20">
      <div className="mx-auto max-w-[1370px] px-4 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#3B6FD8]">
              STUDIO OPERATIONS CONSOLE
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#1A1A1A] sm:text-4xl">
              Inventory &amp; Fulfillment Live Telemetry
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#1A1A1A] hover:bg-[#F4F0E2]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh Telemetry
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {overview && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Revenue", val: formatInr(overview.totals.revenue_inr), icon: IndianRupee },
                { label: "Orders Logged", val: overview.totals.order_count, icon: PackageCheck },
                { label: "Active Hardware", val: overview.totals.product_count, icon: Box },
                { label: "Registered Members", val: overview.totals.user_count, icon: Users },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-black/10 bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-semibold uppercase tracking-wider">{stat.label}</span>
                    <stat.icon size={16} className="text-[#3B6FD8]" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-[#1A1A1A]">{stat.val}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-12">
              <section className="rounded-[24px] border border-black/10 bg-white p-6 lg:col-span-7">
                <h2 className="font-display text-xl font-semibold">Recent Orders</h2>
                <div className="mt-4 divide-y divide-black/10">
                  {overview.recentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#3B6FD8]">{ord.order_number}</p>
                        <p className="text-neutral-600">
                          {ord.customer_name} ({ord.email}) · {formatInr(ord.total_inr)}
                        </p>
                      </div>
                      <select
                        aria-label={`Order status for ${ord.order_number}`}
                        value={ord.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            ord.id,
                            e.target.value as
                              | "confirmed"
                              | "packed"
                              | "shipped"
                              | "delivered"
                              | "cancelled",
                          )
                        }
                        className="rounded-full border border-black/15 bg-[#FDFCF6] px-3 py-1.5 font-semibold"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[24px] border border-black/10 bg-white p-6 lg:col-span-5">
                <h2 className="font-display text-xl font-semibold">Variant Stock Quick Edit</h2>
                <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto pr-1">
                  {products.slice(0, 8).map((p) => {
                    const v = p.variants[0];
                    if (!v) return null;
                    return (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#FDFCF6] p-3 text-xs border border-black/5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{p.title}</p>
                          <p className="text-[11px] text-neutral-500">{v.name}</p>
                        </div>
                        <input
                          type="number"
                          min={0}
                          max={9999}
                          value={stockDrafts[v.id] ?? v.stock}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [v.id]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="w-16 rounded-lg border border-black/15 bg-white px-2 py-1 text-center font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => void handleStockUpdate(v.id, v.stock)}
                          className="rounded-lg bg-[#0B0B0C] px-3 py-1.5 font-semibold text-white hover:bg-[#3B6FD8]"
                        >
                          Save
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
