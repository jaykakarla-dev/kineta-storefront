import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  api,
  type CartState,
  type Category,
  type Product,
  type User,
} from "../api/client";

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  categories: Category[];
  products: Product[];
  cart: CartState;
  promoCode: string;
  wishlistIds: number[];
  compareIds: number[];
  quickViewProduct: Product | null;
  isCartOpen: boolean;
  isMenuOpen: boolean;
  isSearchOpen: boolean;
  isCompareOpen: boolean;
  audience: "everyday" | "studio" | "all";
  toastMessage: string | null;
  setAudience: (audience: "everyday" | "studio" | "all") => void;
  setCartOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setCompareOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  toggleCompare: (productId: number) => void;
  clearCompare: () => void;
  showToast: (msg: string) => void;
  refreshCart: (promo?: string) => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  addToCart: (payload: {
    productId: number;
    variantId: number;
    quantity?: number;
    giftWrap?: boolean;
    openDrawer?: boolean;
  }) => Promise<void>;
  updateCartItem: (
    id: number,
    payload: { quantity?: number; giftWrap?: boolean },
  ) => Promise<void>;
  removeCartItem: (id: number) => Promise<void>;
  applyPromoCode: (code: string) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
}

const emptyCart: CartState = {
  items: [],
  summary: {
    subtotalInr: 0,
    bogoDiscountInr: 0,
    promoDiscountInr: 0,
    discountInr: 0,
    giftWrapInr: 0,
    shippingInr: 0,
    totalInr: 0,
    itemCount: 0,
    freeShippingThresholdInr: 1499,
    freeGiftTier1ThresholdInr: 1999,
    freeGiftTier2ThresholdInr: 3000,
    freeGiftUnlocked: "",
    appliedPromoCode: "",
  },
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartState>(emptyCart);
  const [promoCode, setPromoCode] = useState("");
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isCompareOpen, setCompareOpen] = useState(false);
  const [audience, setAudience] = useState<"everyday" | "studio" | "all">("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const refreshProducts = useCallback(async () => {
    const prods = await api.products();
    setProducts(prods.products);
  }, []);

  const refreshCart = useCallback(
    async (nextPromo?: string) => {
      const code = nextPromo ?? promoCode;
      const data = await api.cart(code);
      setCart(data);
    },
    [promoCode],
  );

  const refreshWishlist = useCallback(async (loggedIn: boolean) => {
    if (!loggedIn) {
      setWishlistIds([]);
      return;
    }
    try {
      const data = await api.wishlist();
      setWishlistIds(data.productIds);
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: me } = await api.me();
      setUser(me);
      await refreshWishlist(me !== null);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshWishlist]);

  useEffect(() => {
    void (async () => {
      try {
        const [cats, prods, meRes, cartRes] = await Promise.all([
          api.categories(),
          api.products(),
          api.me(),
          api.cart(),
        ]);
        setCategories(cats.categories);
        setProducts(prods.products);
        setUser(meRes.user);
        setCart(cartRes);
        if (meRes.user) {
          await refreshWishlist(true);
        }
      } catch {
        // Initial load error handled via fallback UI
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [refreshWishlist]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: signedIn } = await api.login(email, password);
      setUser(signedIn);
      await Promise.all([refreshCart(), refreshWishlist(true)]);
      showToast(`Signed in as ${signedIn.name}`);
      return signedIn;
    },
    [refreshCart, refreshWishlist, showToast],
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      phone?: string;
    }) => {
      const { user: created } = await api.register(payload);
      setUser(created);
      await Promise.all([refreshCart(), refreshWishlist(true)]);
      showToast(`Welcome to Kineta, ${created.name}`);
      return created;
    },
    [refreshCart, refreshWishlist, showToast],
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setWishlistIds([]);
    setPromoCode("");
    await refreshCart("");
    showToast("Signed out");
  }, [refreshCart, showToast]);

  const addToCart = useCallback(
    async (payload: {
      productId: number;
      variantId: number;
      quantity?: number;
      giftWrap?: boolean;
      openDrawer?: boolean;
    }) => {
      const updated = await api.addToCart(payload);
      setCart(updated);
      if (payload.openDrawer !== false) {
        setCartOpen(true);
      } else {
        showToast("Added to bag");
      }
    },
    [showToast],
  );

  const updateCartItem = useCallback(
    async (id: number, payload: { quantity?: number; giftWrap?: boolean }) => {
      const updated = await api.updateCartItem(id, payload);
      setCart(updated);
    },
    [],
  );

  const removeCartItem = useCallback(async (id: number) => {
    const updated = await api.removeCartItem(id);
    setCart(updated);
  }, []);

  const applyPromoCode = useCallback(async (code: string) => {
    const updated = await api.applyPromo(code);
    setPromoCode(updated.summary.appliedPromoCode);
    setCart(updated);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        showToast("Sign in (demo@example.com) to save favorites");
        return false;
      }
      const res = await api.toggleWishlist(productId);
      setWishlistIds(res.productIds);
      showToast(res.saved ? "Saved to your wishlist" : "Removed from wishlist");
      return res.saved;
    },
    [user, showToast],
  );

  const toggleCompare = useCallback(
    (productId: number) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId);
        }
        if (prev.length >= 3) {
          showToast("Compare up to 3 objects at once");
          return prev;
        }
        showToast("Added to Compare tray");
        return [...prev, productId];
      });
    },
    [showToast],
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareOpen(false);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        categories,
        products,
        cart,
        promoCode,
        wishlistIds,
        compareIds,
        quickViewProduct,
        isCartOpen,
        isMenuOpen,
        isSearchOpen,
        isCompareOpen,
        audience,
        toastMessage,
        setAudience,
        setCartOpen,
        setMenuOpen,
        setSearchOpen,
        setCompareOpen,
        setQuickViewProduct,
        toggleCompare,
        clearCompare,
        showToast,
        refreshCart,
        refreshProducts,
        refreshUser,
        login,
        register,
        logout,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyPromoCode,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
