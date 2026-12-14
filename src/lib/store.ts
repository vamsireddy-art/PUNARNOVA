'use client';

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  createContext,
  useContext,
  type ReactNode,
} from 'react';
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

const UI_CAMPUS_PREF_KEY = 'punarnova_selected_campus_id';
const CACHED_USER_KEY = 'punarnova_cached_user';

function readCachedUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: User | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CACHED_USER_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function useAppStoreState() {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [allInstitutions, setAllInstitutionsState] = useState<Institution[]>([]);
  const [selectedCampus, setSelectedCampusState] = useState<Institution | null>(null);
  const [customInstitutions, setCustomInstitutionsState] = useState<Institution[]>([]);
  const [products, setProductsState] = useState<Product[]>([]);
  const [cart, setCartState] = useState<CartItem[]>([]);
  const [wishlist, setWishlistState] = useState<string[]>([]);
  const [orders, setOrdersState] = useState<Order[]>([]);
  const [verifications, setVerificationsState] = useState<VerificationRequest[]>([]);
  const [exchanges, setExchangesState] = useState<ProductExchange[]>([]);
  const [conversations, setConversationsState] = useState<Conversation[]>([]);
  const [notifications, setNotificationsState] = useState<NotificationItem[]>([]);
  const [productReports, setProductReportsState] = useState<ProductReport[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshStore = useCallback(async () => {
    try {
      setSyncError(null);
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Database sync failed (${res.status})`);
      }

      const insts: Institution[] = data.institutions || [];
      setAllInstitutionsState(insts);
      const authedUser = data.currentUser || null;
      setCurrentUserState(authedUser);
      writeCachedUser(authedUser);
      setProductsState(data.products || []);
      setCartState(data.cart || []);
      setWishlistState(data.wishlist || []);
      setOrdersState(data.orders || []);
      setNotificationsState(data.notifications || []);
      setExchangesState(data.exchanges || []);
      setVerificationsState(data.verifications || []);
      setProductReportsState(data.productReports || []);

      if (typeof window !== 'undefined' && insts.length > 0) {
        const savedId = localStorage.getItem(UI_CAMPUS_PREF_KEY);
        if (savedId === 'all') {
          setSelectedCampusState(null);
        } else if (savedId) {
          const matched = insts.find((i) => i.id === savedId);
          setSelectedCampusState(matched || insts[0]);
        } else if (data.currentUser?.institutionId) {
          const userInst = insts.find((i) => i.id === data.currentUser.institutionId);
          setSelectedCampusState(userInst || insts[0]);
        } else {
          setSelectedCampusState(insts[0]);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to sync with Supabase database.';
      console.error('[useAppStore.refreshStore]', msg);
      setSyncError(msg);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cached = readCachedUser();
    if (cached) {
      setCurrentUserState(cached);
    }
    refreshStore();
  }, [refreshStore]);

  const setCurrentUser = (user: User | null) => {
    setCurrentUserState(user);
    writeCachedUser(user);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout
    }
    setCurrentUserState(null);
    writeCachedUser(null);
    setCartState([]);
    setWishlistState([]);
    setOrdersState([]);
    setNotificationsState([]);
    setExchangesState([]);
    setVerificationsState([]);
    setProductReportsState([]);
    await refreshStore();
  };

  // Deprecated demo switcher kept for signature compatibility (no-op in production)
  const switchDemoUser = (_role: 'verified_student' | 'unverified_student' | 'admin') => {};

  const setSelectedCampus = (campus: Institution | null) => {
    setSelectedCampusState(campus);
    if (typeof window !== 'undefined') {
      localStorage.setItem(UI_CAMPUS_PREF_KEY, campus ? campus.id : 'all');
    }
  };

  const addCustomInstitution = (
    name: string,
    type: Institution['type'],
    city = 'Campus City',
    state = 'India'
  ) => {
    const newInst: Institution = {
      id: `inst-pending-${Date.now()}`,
      name,
      type,
      code: name.slice(0, 6).toUpperCase(),
      city,
      state,
      country: 'India',
      isVerified: false,
      safeHandoverSpots: [
        {
          id: `spot-custom-${Date.now()}`,
          name: 'Main Campus Gate / Library',
          landmark: 'Campus Entrance',
          timing: '9:00 AM - 6:00 PM',
          isOfficialCampusPoint: false,
        },
      ],
    };
    setCustomInstitutionsState((prev) => [...prev, newInst]);
    setAllInstitutionsState((prev) => [...prev, newInst]);
    return newInst;
  };

  // Add Product to Supabase PostgreSQL
  const addProduct = async (
    productData: Omit<Product, 'id' | 'viewCount' | 'wishlistCount' | 'createdAt'>
  ): Promise<{ success: boolean; product?: Product; error?: string }> => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.product) {
        const err = data.error || 'Failed to publish product to database.';
        setSyncError(err);
        return { success: false, error: err };
      }

      setProductsState((prev) => [data.product, ...prev]);
      return { success: true, product: data.product };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error while saving product.';
      setSyncError(message);
      return { success: false, error: message };
    }
  };

  // Permanently delete product from Supabase PostgreSQL & Storage
  const deleteProduct = async (
    productId: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data.error || 'Failed to delete product.';
        return { success: false, error: err };
      }

      if (data.archived) {
        setProductsState((prev) =>
          prev.map((p) => (p.id === productId ? { ...p, status: 'archived' } : p))
        );
      } else {
        setProductsState((prev) => prev.filter((p) => p.id !== productId));
      }
      setCartState((prev) => prev.filter((c) => c.product.id !== productId));
      setWishlistState((prev) => prev.filter((id) => id !== productId));
      await refreshStore();
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error while deleting product.';
      setSyncError(message);
      return { success: false, error: message };
    }
  };

  // Alias for backwards compatibility — executes actual DELETE
  const delistProduct = deleteProduct;

  // Cart Actions (synced to Supabase)
  const addToCart = async (product: Product, quantity = 1) => {
    const maxStock = Math.max(1, product.stock ?? 1);
    setCartState((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, maxStock);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { product, quantity: Math.min(Math.max(1, quantity), maxStock) }];
    });

    if (currentUser) {
      try {
        const res = await fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id, quantity }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setSyncError(data.error || 'Failed to sync cart with Supabase.');
        }
      } catch {
        setSyncError('Network error syncing cart.');
      }
    }
  };

  const removeFromCart = async (productId: string) => {
    setCartState((prev) => prev.filter((item) => item.product.id !== productId));
    if (currentUser) {
      await fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const updateCartQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    setCartState((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const maxStock = Math.max(1, item.product.stock ?? 1);
        return { ...item, quantity: Math.min(quantity, maxStock) };
      })
    );
    if (currentUser) {
      await fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity }),
      }).catch(() => {});
    }
  };

  const clearCart = async () => {
    setCartState([]);
    if (currentUser) {
      await fetch('/api/cart', { method: 'DELETE' }).catch(() => {});
    }
  };

  // Wishlist Toggle (synced to Supabase)
  const toggleWishlist = async (productId: string) => {
    setWishlistState((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (currentUser) {
      try {
        const res = await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setSyncError(data.error || 'Failed to sync wishlist.');
        }
      } catch {
        setSyncError('Network error syncing wishlist.');
      }
    }
  };

  // Create Order (synced to Supabase PostgreSQL)
  const createOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> & { address?: Record<string, any> }
  ): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.order) {
      const err = data.error || 'Failed to persist order in database.';
      setSyncError(err);
      throw new Error(err);
    }

    const newOrder: Order = {
      ...orderData,
      id: data.order.id,
      orderNumber: data.order.orderNumber,
      pickupCode: data.order.pickupCode,
      createdAt: data.order.createdAt,
    };

    setOrdersState((prev) => [newOrder, ...prev]);
    setCartState([]);
    await refreshStore();
    return newOrder;
  };

  // Update Order Status (synced to Supabase + Confirmation Email)
  const updateOrderStatus = async (orderId: string, status: OrderStatus, notes?: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status, notes }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      setSyncError(errData.error || 'Failed to update order status.');
      return;
    }

    setOrdersState((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: status } : o))
    );

    if (
      status === 'confirmed' &&
      targetOrder &&
      targetOrder.orderStatus !== 'confirmed' &&
      targetOrder.buyerEmail
    ) {
      fetch('/api/orders/confirm-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: targetOrder.buyerEmail,
          buyerName: targetOrder.buyerName,
          orderNumber: targetOrder.orderNumber,
          totalAmount: targetOrder.totalAmount,
          pickupCode: targetOrder.pickupCode,
          deliveryAddress: targetOrder.deliveryAddress,
          fulfillmentType: targetOrder.fulfillmentType,
          items: targetOrder.items.map((item) => ({
            title: item.product.title,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        }),
      }).catch((err) => {
        console.warn('[Order Confirmation Email] Dispatch error:', err);
      });
    }

    await refreshStore();
  };

  // Smart Swap: Propose Product Exchange
  const proposeExchange = async (
    exchangeData: Omit<ProductExchange, 'id' | 'createdAt' | 'status'>
  ) => {
    const res = await fetch('/api/exchanges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetProductId: exchangeData.targetProduct.id,
        offeredProductId: exchangeData.offeredProduct.id,
        offeredProductTitle: exchangeData.offeredProduct.title,
        ownerId: exchangeData.ownerId,
        notes: exchangeData.notes,
        handoverSpot: exchangeData.handoverSpot,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setSyncError(data.error || 'Failed to propose exchange.');
      return null;
    }

    await refreshStore();
    return data.exchange;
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
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setSyncError(err.error || 'Failed to update exchange status.');
      return;
    }
    setExchangesState((prev) =>
      prev.map((ex) =>
        ex.id === exchangeId
          ? {
              ...ex,
              status,
              completedAt: status === 'completed' ? new Date().toISOString() : ex.completedAt,
            }
          : ex
      )
    );
  };

  const rateExchange = (exchangeId: string, rating: number, ratingComment?: string) => {
    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
    setExchangesState((prev) =>
      prev.map((ex) =>
        ex.id === exchangeId
          ? { ...ex, rating: clampedRating, ratingComment: ratingComment?.trim() || undefined }
          : ex
      )
    );
  };

  const reportProduct = async (
    report: Omit<ProductReport, 'id' | 'createdAt' | 'status'>
  ) => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setSyncError(err.error || 'Failed to submit report.');
      return;
    }
    await refreshStore();
  };

  const blockUser = (conversationId: string) => {
    setConversationsState((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, isBlocked: true, blockedBy: currentUser?.id } : c
      )
    );
  };

  const unblockUser = (conversationId: string) => {
    setConversationsState((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, isBlocked: false, blockedBy: undefined } : c
      )
    );
  };

  // Transparent Environmental Stats derived strictly from completed orders & exchanges
  const environmentalStats: EnvironmentalStats = useMemo(() => {
    let totalItemsReused = 0;
    let totalMoneySavedInr = 0;
    let totalCo2AvoidedKg = 0;
    let totalWaterSavedLiters = 0;
    let paperSavedKg = 0;

    const completedOrders = orders.filter((o) => o.orderStatus === 'completed');
    const completedSwaps = exchanges.filter((e) => e.status === 'completed');

    completedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const qty = item.quantity || 1;
        totalItemsReused += qty;
        const orig = item.product.originalPrice || item.unitPrice;
        totalMoneySavedInr += Math.max(0, orig - item.unitPrice) * qty;

        const isElectronics = ['Calculators', 'Lab Equipment'].includes(item.product.categoryName);
        if (isElectronics) {
          totalCo2AvoidedKg += 4.2 * qty;
          totalWaterSavedLiters += 120 * qty;
        } else {
          totalCo2AvoidedKg += 2.8 * qty;
          totalWaterSavedLiters += 45 * qty;
          paperSavedKg += 0.9 * qty;
        }
      });
    });

    completedSwaps.forEach((swap) => {
      totalItemsReused += 2;
      totalMoneySavedInr += swap.targetProduct?.originalPrice || 450;
      totalCo2AvoidedKg += 5.6;
      totalWaterSavedLiters += 90;
      paperSavedKg += 1.8;
    });

    return {
      totalItemsReused,
      totalMoneySavedInr,
      totalCo2AvoidedKg: Number(totalCo2AvoidedKg.toFixed(1)),
      totalWaterSavedLiters: Math.round(totalWaterSavedLiters),
      treesEquivalentPreserved: Number((totalCo2AvoidedKg / 21.7).toFixed(2)),
      paperSavedKg: Number(paperSavedKg.toFixed(1)),
      verifiedTransactionsCount: completedOrders.length + completedSwaps.length,
    };
  }, [orders, exchanges]);

  const submitVerification = async (
    req: Omit<VerificationRequest, 'id' | 'status' | 'createdAt' | 'submittedAt'> & {
      submittedAt?: string;
      documentNumber?: string;
    }
  ) => {
    const res = await fetch('/api/verifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentType: req.documentType,
        documentImageUrl: req.documentUrl,
        documentNumber: req.documentNumber,
        verifiedLegalName: req.verifiedLegalName,
        nameMatchScore: req.nameMatchScore,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setSyncError(err.error || 'Failed to submit verification.');
      return;
    }
    await refreshStore();
  };

  const reviewVerification = async (
    verificationId: string,
    statusOrApproved: 'verified' | 'rejected' | boolean,
    rejectionReason?: string
  ) => {
    const status =
      typeof statusOrApproved === 'boolean'
        ? statusOrApproved
          ? 'verified'
          : 'rejected'
        : statusOrApproved;
    const res = await fetch('/api/verifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verificationId, status, rejectionReason }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setSyncError(err.error || 'Failed to review verification.');
      return;
    }
    await refreshStore();
  };

  const addNotification = (notif: NotificationItem) => {
    setNotificationsState((prev) => [notif, ...prev]);
  };

  const markNotificationsAsRead = async () => {
    setNotificationsState((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (currentUser) {
      await fetch('/api/notifications', { method: 'PATCH' }).catch(() => {});
    }
  };

  const deleteNotification = async (id: string) => {
    setNotificationsState((prev) => prev.filter((n) => n.id !== id));
    if (currentUser) {
      await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  return {
    isInitialized,
    syncError,
    refreshStore,
    currentUser,
    setCurrentUser,
    logout,
    switchDemoUser,
    selectedCampus,
    setSelectedCampus,
    allInstitutions,
    customInstitutions,
    addCustomInstitution,
    products,
    addProduct,
    deleteProduct,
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
    deleteNotification,
  };
}

type AppStoreValue = ReturnType<typeof useAppStoreState>;

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const value = useAppStoreState();
  return React.createElement(AppStoreContext.Provider, { value }, children);
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used within an AppStoreProvider');
  }
  return ctx;
}
