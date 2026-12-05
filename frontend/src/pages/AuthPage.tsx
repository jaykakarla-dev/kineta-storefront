import { KeyRound, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useStore } from "../context/StoreContext";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const { login, register, showToast } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fillDemoUser = () => {
    setEmail("demo@example.com");
    setPassword("demo@12345");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
        navigate("/account");
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });
        navigate("/account");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg);
      showToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[88vh] items-center justify-center bg-cream px-4 pt-24 pb-16">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[26px] border border-black/10 bg-white shadow-xl md:grid-cols-12">
        {/* Dark Brand Column */}
        <div className="flex flex-col justify-between bg-obsidian p-8 text-cream md:col-span-5">
          <div>
            <span className="font-display text-2xl font-bold tracking-[0.2em] text-white">
              KINETA
            </span>
            <p className="mt-4 text-sm leading-relaxed text-white/70">
              Sign in to access saved studio setups, synchronized guest-to-account bags,
              one-click repeat ordering, and GST invoices.
            </p>
          </div>

          {mode === "login" && (
            <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-warm">
                <KeyRound size={14} />
                Demo Customer Account
              </div>
              <p className="mt-2 text-xs text-white/80">
                Email: <code className="text-white">demo@example.com</code>
              </p>
              <p className="text-xs text-white/80">
                Password: <code className="text-white">demo@12345</code>
              </p>
              <button
                type="button"
                onClick={fillDemoUser}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gold-warm px-4 py-1.5 text-xs font-bold text-obsidian hover:opacity-90"
              >
                <Sparkles size={12} />
                Fill Demo Credentials
              </button>
            </div>
          )}
        </div>

        {/* Form Column */}
        <div className="p-8 sm:p-10 md:col-span-7">
          <h1 className="font-display text-3xl font-semibold text-obsidian">
            {mode === "login" ? "Welcome Back" : "Create Studio Account"}
          </h1>
          <p className="mt-1.5 text-sm text-black/60">
            {mode === "login"
              ? "Sign in to manage orders, saved hardware, and reviews."
              : "Register to unlock saved bags and 5-year warranty tracking."}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-black/70">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-black/70">
                    Phone Number (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98201 45678"
                    className="w-full rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-black/70">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@example.com"
                className="w-full rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-black/70">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-black/15 bg-cream px-4 py-3 text-sm outline-none focus:border-obsidian"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-shine w-full rounded-full bg-cobalt py-3.5 text-sm font-semibold text-white hover:bg-cobalt-dark disabled:opacity-60"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-black/60">
            {mode === "login" ? (
              <>
                New to Kineta?{" "}
                <Link to="/register" className="font-semibold text-cobalt hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already registered?{" "}
                <Link to="/login" className="font-semibold text-cobalt hover:underline">
                  Sign in here
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
