import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";

import { CartDrawer } from "./components/CartDrawer";
import { CompareModal } from "./components/CompareModal";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { BackToTopPill, ScrollProgressBar } from "./components/MotionPrimitives";
import { ProductQuickViewModal } from "./components/ProductQuickViewModal";
import { StoreProvider, useStore } from "./context/StoreContext";
import { HomePage } from "./pages/HomePage";

const CollectionPage = lazy(() =>
  import("./pages/CollectionPage").then((m) => ({ default: m.CollectionPage })),
);
const ProductDetailPage = lazy(() =>
  import("./pages/ProductDetailPage").then((m) => ({ default: m.ProductDetailPage })),
);
const AuthPage = lazy(() => import("./pages/AuthPage").then((m) => ({ default: m.AuthPage })));
const CheckoutPage = lazy(() =>
  import("./pages/CheckoutPage").then((m) => ({ default: m.CheckoutPage })),
);
const AccountPage = lazy(() =>
  import("./pages/AccountPage").then((m) => ({ default: m.AccountPage })),
);
const JournalPage = lazy(() =>
  import("./pages/JournalPage").then((m) => ({ default: m.JournalPage })),
);
const InfoPage = lazy(() => import("./pages/InfoPage").then((m) => ({ default: m.InfoPage })));
const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1370px] px-4 pt-32 pb-24 sm:px-8">
      <div className="h-64 animate-pulse rounded-[24px] bg-[#F4F0E2]" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function ToastBanner() {
  const { toastMessage } = useStore();
  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed right-5 bottom-5 z-50 rounded-full bg-[#0B0B0C] px-5 py-3 text-xs font-semibold text-[#FDFCF6] shadow-xl ring-1 ring-white/15"
        >
          {toastMessage}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <Suspense fallback={<RouteFallback />}>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/collections" element={<CollectionPage />} />
            <Route path="/collections/:slug" element={<CollectionPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/journal/:slug" element={<JournalPage />} />
            <Route path="/pages/:slug" element={<InfoPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </Suspense>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <StoreProvider>
          <ScrollToTop />
          <ScrollProgressBar />
          <div className="flex min-h-screen flex-col bg-[#FDFCF6] text-[#1A1A1A]">
            <Header />
            <div className="flex-1">
              <AnimatedRoutes />
            </div>
            <Footer />
            <CartDrawer />
            <ProductQuickViewModal />
            <CompareModal />
            <BackToTopPill />
            <ToastBanner />
          </div>
        </StoreProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
