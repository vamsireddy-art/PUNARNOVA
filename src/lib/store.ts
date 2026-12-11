'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  User,
  Product,
  CartItem,
  Order,
  OrderStatus,
  Conversation,
  VerificationRequest,
  VerificationStatus,
  ProductExchange,
  NotificationItem,
  Institution,
  ProductReport,
  EnvironmentalStats,
} from '@/types';
import { MOCK_INSTITUTIONS } from './mock-data';

const STORAGE_KEYS = {
  CAMPUS: 'reuse_campus_selected_campus',
  CART: 'reuse_campus_cart',
  GUEST_WISHLIST: 'reuse_campus_wishlist',
};

interface AppStoreContextValue {
  isInitialized: boolean;
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  logout: () => Promise<void>;
  refreshStore: () => Promise<void>;
  switchDemoUser: (_role: 'verified_student' | 'unverified_student' | 'admin') => void;
  selectedCampus: Institution | null;
  setSelectedCampus: (campus: Institution | null) => void;
  allInstitutions: Institution[];
  customInstitutions: Institution[];
  addCustomInstitution: (
    name: string,
    type: 'School' | 'College' | 'University',
    city?: string,
    state?: string
  ) => Institution;
  products: Product[];
  addProduct: (newProduct: Product) => Promise<Product | null>;
  delistProduct: (productId: string) => Promise<boolean>;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  orders: Order[];
  createOrder: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>
  ) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: OrderStatus, notes?: string) => Promise<void>;
  exchanges: ProductExchange[];
  proposeExchange: (
    exchangeData: Omit<ProductExchange, 'id' | 'createdAt' | 'status'>
  ) => Promise<ProductExchange | null>;
  updateExchangeStatus: (
    exchangeId: string,
    status: ProductExchange['status']
  ) => Promise<void>;
  rateExchange: (exchangeId: string, rating: number, ratingComment?: string) => Promise<void>;
  productReports: ProductReport[];
  reportProduct: (report: Omit<ProductReport, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  reviewProductReport: (reportId: string, action: 'dismiss' | 'delist') => Promise<void>;
  blockUser: (userIdToBlock: string) => Promise<void>;
  unblockUser: (userIdToUnblock: string) => Promise<void>;
  environmentalStats: EnvironmentalStats;
  verifications: VerificationRequest[];
  submitVerification: (
    req: Omit<VerificationRequest, 'id' | 'submittedAt' | 'status'>
  ) => Promise<void>;
  reviewVerification: (verifId: string, approve: boolean, reason?: string) => Promise<void>;
  conversations: Conversation[];
  notifications: NotificationItem[];
  addNotification: (item: NotificationItem) => void;
  markNotificationsAsRead: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [selectedCampus, setSelectedCampusState] = useState<Institution | null>(MOCK_INSTITUTIONS[0]);
  const [allInstitutions, setAllInstitutions] = useState<Institution[]>(MOCK_INSTITUTIONS);
  const [products, setProductsState] = useState<Product[]>([]);
  const [cart, setCartState] = useState<CartItem[]>([]);
  const [wishlist, setWishlistState] = useState<string[]>([]);
  const [orders, setOrdersState] = useState<Order[]>([]);
  const [verifications, setVerificationsState] = useState<VerificationRequest[]>([]);
  const [exchanges, setExchangesState] = useState<ProductExchange[]>([]);
  const [conversations, setConversationsState] = useState<Conversation[]>([]);
  const [notifications, setNotificationsState] = useState<NotificationItem[]>([]);
  const [productReports, setProductReportsState] = useState<ProductReport[]>([]);
  const [completedOrdersForStats, setCompletedOrdersForStats] = useState<Order[]>([]);
  const [completedExchangesForStats, setCompletedExchangesForStats] = useState<ProductExchange[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.success) return;

      setCurrentUserState(data.currentUser || null);
      if (Array.isArray(data.institutions) && data.institutions.length > 0) {
        setAllInstitutions(data.institutions);
      }
      if (Array.isArray(data.products)) setProductsState(data.products);
      if (Array.isArray(data.orders)) setOrdersState(data.orders);
      if (Array.isArray(data.verifications)) setVerificationsState(data.verifications);
      if (Array.isArray(data.exchanges)) setExchangesState(data.exchanges);
      if (Array.isArray(data.productReports)) setProductReportsState(data.productReports);
      if (Array.isArray(data.notifications)) setNotificationsState(data.notifications);
      if (Array.isArray(data.conversations)) setConversationsState(data.conversations);
      if (Array.isArray(data.completedOrdersForStats)) {
        setCompletedOrdersForStats(data.completedOrdersForStats);
      }
      if (Array.isArray(data.completedExchangesForStats)) {
        setCompletedExchangesForStats(data.completedExchangesForStats);
      }
      if (data.currentUser && Array.isArray(data.wishlist)) {
        setWishlistState(data.wishlist);
      }
    } catch (err) {
      console.error('Error syncing database store:', err);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Load client preferences + bootstrap from database API
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedCampus = localStorage.getItem(STORAGE_KEYS.CAMPUS);
      if (savedCampus) setSelectedCampusState(JSON.parse(savedCampus));

      const savedCart = localStorage.getItem(STORAGE_KEYS.CART);
      if (savedCart) setCartState(JSON.parse(savedCart));

      const savedGuestWishlist = localStorage.getItem(STORAGE_KEYS.GUEST_WISHLIST);
      if (savedGuestWishlist) setWishlistState(JSON.parse(savedGuestWishlist));
    } catch {
      // ignore storage errors
    }

    refreshStore();

    const handleFocus = () => {
      refreshStore();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshStore]);

  const setCurrentUser = useCallback(
    (user: User | null) => {
      setCurrentUserState(user);
      refreshStore();
    },
    [refreshStore]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setCurrentUserState(null);
    setOrdersState([]);
    setVerificationsState([]);
    setExchangesState([]);
    setNotificationsState([]);
    setProductReportsState([]);
    setConversationsState([]);
    await refreshStore();
  }, [refreshStore]);

  const switchDemoUser = (_role: 'verified_student' | 'unverified_student' | 'admin') => {};

  const setSelectedCampus = (campus: Institution | null) => {
    setSelectedCampusState(campus);
    if (typeof window !== 'undefined') {
      if (campus) localStorage.setItem(STORAGE_KEYS.CAMPUS, JSON.stringify(campus));
      else localStorage.removeItem(STORAGE_KEYS.CAMPUS);
    }
  };

  const customInstitutions = useMemo(
    () => allInstitutions.filter((i) => !i.isVerified),
    [allInstitutions]
  );

  const addCustomInstitution = (
    name: string,
    type: 'School' | 'College' | 'University',
    city?: string,
    state?: string
  ): Institution => {
    const optimistic: Institution = {
      id: `custom-inst-${Date.now()}`,
      name: name.trim(),
      type,
      code: name
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 6),
      emailDomain: '',
      city: city?.trim() || '',
      state: state?.trim() || '',
      country: 'India',
      distanceKm: 0,
      isVerified: false,
      safeHandoverSpots: [
        {
          id: `spot-${Date.now()}-1`,
          name: 'Main Campus Gate Security Office',
          landmark: 'Visitor Desk',
          timing: '9:00 AM - 6:00 PM',
          isOfficialCampusPoint: true,
        },
        {
          id: `spot-${Date.now()}-2`,
          name: 'Central Campus Library',
          landmark: 'Main Entrance Foyer',
          timing: '9:00 AM - 8:00 PM',
          isOfficialCampusPoint: true,
        },
      ],
    };

    setAllInstitutions((prev) => [...prev, optimistic]);
    fetch('/api/institutions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, type, city, state }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.institution) {
          refreshStore();
        }
      })
      .catch(() => {});

    return optimistic;
  };

  const addProduct = async (newProduct: Product): Promise<Product | null> => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProduct),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.product) {
      throw new Error(data.error || 'Failed to publish listing.');
    }
    await refreshStore();
    return data.product as Product;
  };

  const delistProduct = async (productId: string): Promise<boolean> => {
    const res = await fetch('/api/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, status: 'delisted' }),
    });
    if (!res.ok) return false;
    await refreshStore();
    return true;
  };

  const addToCart = (product: Product, quantity = 1) => {
    const maxStock = product.status === 'available' ? Math.max(1, product.stock ?? 1) : 0;
    if (maxStock <= 0) return;

    let updated: CartItem[];
    const existingIndex = cart.findIndex((item) => item.product.id === product.id);
    if (existingIndex > -1) {
      updated = [...cart];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: Math.min(updated[existingIndex].quantity + quantity, maxStock),
      };
    } else {
      updated = [...cart, { product, quantity: Math.min(Math.max(1, quantity), maxStock) }];
    }
    setCartState(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(updated));
    }
  };

  const removeFromCart = (productId: string) => {
    const updated = cart.filter((item) => item.product.id !== productId);
    setCartState(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(updated));
    }
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const updated = cart.map((item) => {
      if (item.product.id !== productId) return item;
      const maxStock = item.product.status === 'available' ? Math.max(1, item.product.stock ?? 1) : 1;
      return { ...item, quantity: Math.min(quantity, maxStock) };
    });
    setCartState(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(updated));
    }
  };

  const clearCart = () => {
    setCartState([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.CART);
    }
  };

  const toggleWishlist = async (productId: string) => {
    if (currentUser) {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.wishlist)) {
          setWishlistState(data.wishlist);
        }
        await refreshStore();
        return;
      }
    }

    const updated = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];
    setWishlistState(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.GUEST_WISHLIST, JSON.stringify(updated));
    }
  };

  const createOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>
  ): Promise<Order | null> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        buyerName: orderData.buyerName,
        items: orderData.items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
        paymentMethod: orderData.paymentMethod,
        paymentStatus: orderData.paymentStatus,
        fulfillmentType: orderData.fulfillmentType,
        deliveryAddress: orderData.deliveryAddress,
        handoverSpot: orderData.handoverSpot,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.primaryOrder) {
      throw new Error(data.error || 'Could not place order.');
    }

    clearCart();
    await refreshStore();
    return data.primaryOrder as Order;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus, notes?: string) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status, notes }),
    });
    if (res.ok) {
      await refreshStore();
    }
  };

  const proposeExchange = async (
    exchangeData: Omit<ProductExchange, 'id' | 'createdAt' | 'status'>
  ): Promise<ProductExchange | null> => {
    const res = await fetch('/api/exchanges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(exchangeData),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Could not submit swap proposal.');
    }
    await refreshStore();
    return data.exchange as ProductExchange;
  };

  const updateExchangeStatus = async (
    exchangeId: string,
    status: ProductExchange['status']
  ) => {
    const res = await fetch('/api/exchanges', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exchangeId, status }),
    });
    if (res.ok) {
      await refreshStore();
    }
  };

  const rateExchange = async (exchangeId: string, rating: number, ratingComment?: string) => {
    const res = await fetch('/api/exchanges', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exchangeId, rating, ratingComment }),
    });
    if (res.ok) {
      await refreshStore();
    }
  };

  const reportProduct = async (report: Omit<ProductReport, 'id' | 'createdAt' | 'status'>) => {
    await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    await refreshStore();
  };

  const reviewProductReport = async (reportId: string, action: 'dismiss' | 'delist') => {
    await fetch('/api/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId, action }),
    });
    await refreshStore();
  };

  const blockUser = async (userIdToBlock: string) => {
    if (!currentUser) return;
    const currentBlocked = currentUser.blockedUserIds || [];
    if (!currentBlocked.includes(userIdToBlock)) {
      const nextBlocked = [...currentBlocked, userIdToBlock];
      await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockedUserIds: nextBlocked }),
      });
      await refreshStore();
    }
  };

  const unblockUser = async (userIdToUnblock: string) => {
    if (!currentUser) return;
    const currentBlocked = currentUser.blockedUserIds || [];
    const nextBlocked = currentBlocked.filter((id) => id !== userIdToUnblock);
    await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockedUserIds: nextBlocked }),
    });
    await refreshStore();
  };

  const environmentalStats: EnvironmentalStats = useMemo(() => {
    const completedOrders = completedOrdersForStats;
    const completedSwaps = completedExchangesForStats;

    let totalItems = 0;
    let moneySaved = 0;
    let paperKg = 0;
    let co2Kg = 0;
    let waterL = 0;

    completedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const qty = item.quantity || 1;
        totalItems += qty;
        const orig = item.product.originalPrice || 500;
        const sell = item.unitPrice || item.product.sellingPrice || 250;
        moneySaved += Math.max(orig - sell, 0) * qty;

        const isElectronics =
          item.product.categoryName === 'Calculators' ||
          item.product.categoryName === 'Lab Equipment';
        if (isElectronics) {
          co2Kg += 4.2 * qty;
          waterL += 12 * qty;
        } else {
          const bookPaperWeight = 1.1;
          paperKg += bookPaperWeight * qty;
          co2Kg += bookPaperWeight * 1.54 * qty;
          waterL += bookPaperWeight * 26.0 * qty;
        }
      });
    });

    completedSwaps.forEach(() => {
      totalItems += 2;
      moneySaved += 800;
      paperKg += 2.2;
      co2Kg += 3.38;
      waterL += 57.2;
    });

    return {
      totalItemsReused: totalItems,
      totalMoneySavedInr: Math.round(moneySaved),
      totalCo2AvoidedKg: Number(co2Kg.toFixed(1)),
      totalWaterSavedLiters: Math.round(waterL),
      treesEquivalentPreserved: Number((paperKg * 0.017).toFixed(2)),
      paperSavedKg: Number(paperKg.toFixed(1)),
      verifiedTransactionsCount: completedOrders.length + completedSwaps.length,
    };
  }, [completedOrdersForStats, completedExchangesForStats]);

  const submitVerification = async (
    req: Omit<VerificationRequest, 'id' | 'submittedAt' | 'status'>
  ) => {
    await fetch('/api/verifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    await refreshStore();
  };

  const reviewVerification = async (verifId: string, approve: boolean, reason?: string) => {
    await fetch('/api/verifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verifId, approve, reason }),
    });
    await refreshStore();
  };

  const addNotification = (item: NotificationItem) => {
    setNotificationsState((prev) => [item, ...prev]);
  };

  const markNotificationsAsRead = async () => {
    setNotificationsState((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (currentUser) {
      await fetch('/api/notifications', { method: 'PATCH' });
    }
  };

  const value: AppStoreContextValue = {
    isInitialized,
    currentUser,
    setCurrentUser,
    logout,
    refreshStore,
    switchDemoUser,
    selectedCampus,
    setSelectedCampus,
    allInstitutions,
    customInstitutions,
    addCustomInstitution,
    products,
    addProduct,
    delistProduct,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    wishlist,
    toggleWishlist,
    orders,
    createOrder,
    updateOrderStatus,
    exchanges,
    proposeExchange,
    updateExchangeStatus,
    rateExchange,
    productReports,
    reportProduct,
    reviewProductReport,
    blockUser,
    unblockUser,
    environmentalStats,
    verifications,
    submitVerification,
    reviewVerification,
    conversations,
    notifications,
    addNotification,
    markNotificationsAsRead,
  };

  return React.createElement(AppStoreContext.Provider, { value }, children);
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
