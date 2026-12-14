'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  PackageCheck, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  QrCode, 
  ArrowRight,
  ShoppingBag,
  Filter,
  Check,
  AlertTriangle,
  Building,
  User as UserIcon,
  Phone,
  RefreshCw
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { OrderStatus, Order } from '@/types';

export function OrdersView({ mode = 'purchases' }: { mode?: 'purchases' | 'incoming' }) {
  const { orders, currentUser, updateOrderStatus, isInitialized } = useAppStore();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'created' | 'confirmed' | 'ready' | 'completed'>('all');
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  if (!isInitialized) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center text-xs text-muted">
        Loading orders...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary mx-auto flex items-center justify-center border border-primary/25">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-navy-900">Sign In to View Your Orders</h2>
        <p className="text-xs text-muted">
          Sign in to track your campus handovers, order statuses, and physical pickup codes.
        </p>
        <Link
          href="/auth/signin"
          className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black inline-block transition shadow-soft"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const isIncomingMode = mode === 'incoming';
  const canManageStatus = isAdmin || isIncomingMode;

  // Filter orders:
  // - incoming mode: orders where currentUser is the product owner / seller
  // - purchases mode: Admin sees all; regular user sees their own placed purchases
  const userRelevantOrders = isIncomingMode
    ? orders.filter(
        (o) =>
          o.sellerId === currentUser.id ||
          o.items.some((item) => item.product?.sellerId === currentUser.id)
      )
    : isAdmin
      ? orders
      : orders.filter(
          (o) =>
            o.buyerId === currentUser.id ||
            (currentUser.email && o.buyerEmail?.toLowerCase() === currentUser.email.toLowerCase()) ||
            (currentUser.fullName && o.buyerName?.toLowerCase() === currentUser.fullName.toLowerCase())
        );

  const filteredOrders = userRelevantOrders.filter((order) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'created') return order.orderStatus === 'created';
    if (selectedFilter === 'confirmed') return order.orderStatus === 'confirmed';
    if (selectedFilter === 'ready') return order.orderStatus === 'ready_for_handover' || order.orderStatus === 'ready_for_pickup';
    if (selectedFilter === 'completed') return order.orderStatus === 'completed';
    return true;
  });

  const handleAdminStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setStatusUpdatingId(orderId);
    const target = orders.find((o) => o.id === orderId);
    updateOrderStatus(orderId, newStatus);
    if (newStatus === 'confirmed' && target) {
      setStatusFeedback(
        `Order #${target.orderNumber} is confirmed! Scooter rider dispatched and confirmation email sent to buyer.`
      );
    } else if (target) {
      setStatusFeedback(`Order #${target.orderNumber} updated to ${newStatus.replace(/_/g, ' ')}.`);
    }
    setTimeout(() => {
      setStatusUpdatingId(null);
    }, 400);
  };

  const getRiderProgress = (status: OrderStatus) => {
    switch (status) {
      case 'created':
        return {
          trackPercent: 0,
          isMoving: false,
          badgeText: 'Order Placed — Rider on Standby',
          badgeTone: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'confirmed':
        return {
          trackPercent: 33.33,
          isMoving: true,
          badgeText: 'Order Confirmed — Scooter Rider Dispatched',
          badgeTone: 'bg-primary-soft text-primary border-primary/25',
        };
      case 'ready_for_handover':
      case 'ready_for_pickup':
        return {
          trackPercent: 66.67,
          isMoving: true,
          badgeText: 'Scooter Rider En Route — Ready for Handover',
          badgeTone: 'bg-purple-50 text-purple-800 border-purple-200',
        };
      case 'completed':
        return {
          trackPercent: 100,
          isMoving: false,
          badgeText: 'Delivered — Handover Completed',
          badgeTone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      default:
        return {
          trackPercent: 0,
          isMoving: false,
          badgeText: 'Order Cancelled',
          badgeTone: 'bg-rose-50 text-rose-800 border-rose-200',
        };
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'created':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
            Placed — Awaiting Confirmation
          </span>
        );
      case 'confirmed':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary-soft text-primary border border-primary/25 flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-primary" />
            Confirmed
          </span>
        );
      case 'ready_for_handover':
      case 'ready_for_pickup':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1 text-purple-600 animate-pulse" />
            Ready for Handover
          </span>
        );
      case 'completed':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center">
            <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-surface-secondary text-body">
            {status}
          </span>
        );
    }
  };

  // Helper for progress stepper calculation
  const getStepState = (currentStatus: OrderStatus, step: 'created' | 'confirmed' | 'ready' | 'completed') => {
    const orderRanks: Record<string, number> = {
      created: 1,
      confirmed: 2,
      ready_for_handover: 3,
      ready_for_pickup: 3,
      completed: 4,
      cancelled: 0,
    };

    const targetRanks: Record<string, number> = {
      created: 1,
      confirmed: 2,
      ready: 3,
      completed: 4,
    };

    const currentRank = orderRanks[currentStatus] || 1;
    const targetRank = targetRanks[step];

    if (currentStatus === 'cancelled') return 'cancelled';
    if (currentRank > targetRank) return 'done';
    if (currentRank === targetRank) return 'active';
    return 'pending';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {isIncomingMode ? (
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-bold border border-primary/25 mb-2">
              <PackageCheck className="w-4 h-4 text-primary" />
              <span>Seller Order Management</span>
            </div>
          ) : isAdmin ? (
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200 mb-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>Admin Order Lifecycle Console</span>
            </div>
          ) : (
            <div className="inline-flex items-center space-x-1.5 text-xs text-brand-blue font-semibold uppercase tracking-wider mb-1">
              <PackageCheck className="w-4 h-4" />
              <span>Student Peer Network</span>
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            {isIncomingMode
              ? 'Incoming Orders for My Products'
              : isAdmin
                ? 'Platform Orders & Handover Management'
                : 'My Orders & Handovers'}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            {isIncomingMode
              ? 'View buyers who ordered your listed products, confirm orders, and update handover status.'
              : isAdmin
                ? 'Review placed orders, confirm fulfillment, mark items ready for handover, and complete orders.'
                : 'Track real-time order confirmation, campus handover location, and security OTP codes.'}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${
              selectedFilter === 'all'
                ? 'bg-navy-900 text-white shadow-soft'
                : 'bg-surface border border-border text-body hover:bg-surface-secondary'
            }`}
          >
            All ({userRelevantOrders.length})
          </button>
          <button
            onClick={() => setSelectedFilter('created')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${
              selectedFilter === 'created'
                ? 'bg-amber-600 text-white shadow-soft'
                : 'bg-surface border border-border text-body hover:bg-surface-secondary'
            }`}
          >
            Placed ({userRelevantOrders.filter((o) => o.orderStatus === 'created').length})
          </button>
          <button
            onClick={() => setSelectedFilter('confirmed')}
            className={`px-3 py-1.5 rounded-xl font-bold transition ${
              selectedFilter === 'confirmed'
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'bg-surface border border-border text-body hover:bg-surface-secondary'
            }`}
          >
            Confirmed ({userRelevantOrders.filter((o) => o.orderStatus === 'confirmed').length})
          </button>
          <button
            onClick={() => setSelectedFilter('ready')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${
              selectedFilter === 'ready'
                ? 'bg-purple-600 text-white shadow-soft'
                : 'bg-surface border border-border text-body hover:bg-surface-secondary'
            }`}
          >
            Ready for Handover ({userRelevantOrders.filter((o) => o.orderStatus === 'ready_for_handover' || o.orderStatus === 'ready_for_pickup').length})
          </button>
          <button
            onClick={() => setSelectedFilter('completed')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${
              selectedFilter === 'completed'
                ? 'bg-emerald-600 text-white shadow-soft'
                : 'bg-surface border border-border text-body hover:bg-surface-secondary'
            }`}
          >
            Completed ({userRelevantOrders.filter((o) => o.orderStatus === 'completed').length})
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div className="p-3.5 rounded-2xl bg-primary-soft border border-primary/25 text-primary text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-primary hover:underline text-[11px] font-bold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-border p-12 text-center max-w-md mx-auto shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-surface-secondary text-muted mx-auto flex items-center justify-center mb-4">
            <PackageCheck className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-navy-900 text-base">
            {selectedFilter === 'all'
              ? isIncomingMode
                ? 'No Incoming Orders Yet'
                : 'No Orders Found'
              : `No ${selectedFilter.toUpperCase()} Orders`}
          </h3>
          <p className="text-xs text-muted mt-1 mb-6">
            {isIncomingMode
              ? 'When another student orders one of your listed products, it will appear here so you can confirm and update its status.'
              : isAdmin
                ? 'When students place orders on campus, they will appear here for admin confirmation.'
                : 'Browse pre-owned textbooks and scientific calculators listed by verified peers.'}
          </p>
          <Link
            href={isIncomingMode ? '/listings' : '/buy'}
            className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black transition inline-flex items-center space-x-1.5 shadow-soft"
          >
            <span>{isIncomingMode ? 'View My Listings' : 'Browse Marketplace'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-surface rounded-3xl border border-border shadow-sm overflow-hidden transition hover:shadow-card"
            >
              {/* Top Order Information Bar */}
              <div className="p-4 sm:p-5 bg-surface-secondary/90 border-b border-border/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-muted block text-[11px] font-medium">Order Number</span>
                  <span className="font-bold text-navy-900 text-sm font-mono">{order.orderNumber}</span>
                </div>

                <div>
                  <span className="text-muted block text-[11px] font-medium">Placed Date</span>
                  <span className="font-semibold text-body">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div>
                  <span className="text-muted block text-[11px] font-medium">Total Amount</span>
                  <span className="font-extrabold text-brand-blue text-sm sm:text-base">
                    ₹{order.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div>
                  <span className="text-muted block text-[11px] font-medium">Payment</span>
                  <span className="font-medium text-body uppercase text-[11px]">
                    {order.paymentMethod.replace(/_/g, ' ')} ({order.paymentStatus})
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {getStatusBadge(order.orderStatus)}
                </div>
              </div>

              {/* Handover & Delivery Details Banner */}
              <div className="p-4 sm:p-5 bg-gradient-to-r from-[#ECFDF5] to-emerald-50/40 border-b border-primary/25 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="flex items-start space-x-3.5">
                  <div className="p-2.5 bg-surface text-primary rounded-2xl shadow-soft shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-bold text-heading text-sm">
                        Physical Handover OTP Code:
                      </p>
                      <span className="font-mono text-base font-black text-heading bg-surface px-2 py-0.5 rounded-lg border border-primary/25">
                        #{order.pickupCode || '4821'}
                      </span>
                    </div>
                    <p className="text-muted text-[11px] mt-0.5">
                      Buyer presents this code upon inspecting item. Seller verifies before final handover.
                    </p>
                  </div>
                </div>

                {/* Campus Address Box */}
                <div className="bg-surface/80 backdrop-blur-sm p-3 rounded-xl border border-blue-200/60 text-left max-w-md">
                  <div className="flex items-center space-x-1.5 text-body font-bold text-xs mb-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-blue" />
                    <span>Campus Handover Location (Added by User):</span>
                  </div>
                  <p className="text-[11px] text-body leading-relaxed font-medium">
                    {order.deliveryAddress || 'Campus Peer Handover Point'}
                  </p>
                  <p className="text-[10px] text-muted mt-1">
                    Buyer: <strong>{order.buyerName}</strong> • Seller: <strong>{order.sellerName}</strong>
                  </p>
                </div>
              </div>

              {/* Order Items List */}
              <div className="p-5 divide-y divide-border">
                {order.items.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center space-x-3.5">
                      <img
                        src={item.product.images[0] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=100'}
                        alt={item.product.title}
                        className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-border"
                      />
                      <div>
                        <h4 className="font-bold text-navy-900 text-sm line-clamp-1">
                          {item.product.title}
                        </h4>
                        <p className="text-[11px] text-muted mt-0.5">
                          Category: {item.product.categoryName} • Condition: <span className="font-semibold text-body">{item.product.condition}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-navy-900 text-sm">₹{item.unitPrice.toLocaleString('en-IN')}</p>
                      <p className="text-[11px] text-muted">Qty: {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Progress Stepper Timeline with Scooter Delivery Rider */}
              <div className="p-4 sm:p-5 bg-surface-secondary/70 border-t border-border">
                {(() => {
                  const rider = getRiderProgress(order.orderStatus);
                  const isCancelled = order.orderStatus === 'cancelled';

                  return (
                    <div className="max-w-2xl mx-auto">
                      {/* Rider Live Status Pill */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${rider.badgeTone}`}
                        >
                          {rider.isMoving && (
                            <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                          )}
                          <span>{rider.badgeText}</span>
                        </span>
                        {!isCancelled && (
                          <span className="text-[11px] font-semibold text-muted">
                            {Math.round(rider.trackPercent)}% Complete
                          </span>
                        )}
                      </div>

                      {!isCancelled && (
                        <div className="relative pt-11">
                          {/* Connecting Road Track */}
                          <div className="absolute left-[12.5%] right-[12.5%] top-[59px] h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 via-primary to-emerald-600 rounded-full transition-all duration-700 ease-out"
                              style={{ width: `${rider.trackPercent}%` }}
                            />
                          </div>

                          {/* Animated Delivery Man on Scooter */}
                          <div className="absolute left-[12.5%] right-[12.5%] top-0 h-11 pointer-events-none">
                            <div
                              className="absolute bottom-0 -translate-x-1/2 transition-all duration-700 ease-out"
                              style={{ left: `${rider.trackPercent}%` }}
                              aria-label={rider.badgeText}
                            >
                              <div className={rider.isMoving ? 'animate-bounce' : ''} style={{ animationDuration: '1.2s' }}>
                                <svg
                                  width="46"
                                  height="36"
                                  viewBox="0 0 64 48"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="drop-shadow-sm"
                                >
                                  {/* Motion speed lines when moving */}
                                  {rider.isMoving && (
                                    <g stroke="#16A34A" strokeWidth="2" strokeLinecap="round" opacity="0.75">
                                      <line x1="2" y1="22" x2="10" y2="22" />
                                      <line x1="0" y1="28" x2="8" y2="28" />
                                      <line x1="4" y1="34" x2="11" y2="34" />
                                    </g>
                                  )}
                                  {/* Delivery Box on rear rack */}
                                  <rect x="11" y="18" width="13" height="11" rx="2.5" fill="#166534" stroke="#14532D" strokeWidth="1.5" />
                                  <path d="M15 23.5H20" stroke="#A7C4A0" strokeWidth="1.5" strokeLinecap="round" />
                                  {/* Rider Body & Jacket */}
                                  <path d="M27 19C27 16.8 28.8 15 31 15H35C36.7 15 38 16.3 38 18V25H27V19Z" fill="#15803D" />
                                  {/* Rider Arm to Handlebar */}
                                  <path d="M36 18L44 21" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
                                  {/* Rider Head & Helmet */}
                                  <circle cx="33" cy="10" r="5" fill="#FDE68A" />
                                  <path d="M27.5 10.5C27.5 7 30 4.5 33.5 4.5C36.8 4.5 39 6.8 39 10H27.5Z" fill="#166534" />
                                  <rect x="34" y="8" width="4.5" height="2.2" rx="1" fill="#DCFCE7" />
                                  {/* Scooter Frame */}
                                  <path d="M14 33H24L29 27H40L45 19H49" stroke="#1F2937" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                  <path d="M22 31C22 27.5 24.5 25 28 25H39C42 25 45 27.5 46 31H22Z" fill="#22C55E" />
                                  {/* Front Mudguard & Headlight */}
                                  <circle cx="48.5" cy="20" r="2" fill="#FBBF24" />
                                  {/* Rear Wheel */}
                                  <circle cx="19" cy="36" r="6" fill="#1F2937" />
                                  <circle cx="19" cy="36" r="2.5" fill="#E5E7EB" />
                                  {/* Front Wheel */}
                                  <circle cx="47" cy="36" r="6" fill="#1F2937" />
                                  <circle cx="47" cy="36" r="2.5" fill="#E5E7EB" />
                                </svg>
                              </div>
                            </div>
                          </div>

                          {/* 4 Steps Grid */}
                          <div className="relative z-10 grid grid-cols-4 gap-2 text-center text-[11px] font-semibold">
                            {/* Step 1: Placed */}
                            <div className="flex flex-col items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold ring-4 ring-surface-secondary transition-colors ${
                                getStepState(order.orderStatus, 'created') === 'done' || getStepState(order.orderStatus, 'created') === 'active'
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-200 text-muted'
                              }`}>
                                1
                              </div>
                              <span className={getStepState(order.orderStatus, 'created') === 'active' ? 'text-navy-900 font-bold' : 'text-muted'}>
                                Order Placed
                              </span>
                            </div>

                            {/* Step 2: Confirmed */}
                            <div className="flex flex-col items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold ring-4 ring-surface-secondary transition-colors ${
                                getStepState(order.orderStatus, 'confirmed') === 'done' || getStepState(order.orderStatus, 'confirmed') === 'active'
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-slate-200 text-muted'
                              }`}>
                                2
                              </div>
                              <span className={getStepState(order.orderStatus, 'confirmed') === 'active' ? 'text-primary font-bold' : 'text-muted'}>
                                Confirmed
                              </span>
                            </div>

                            {/* Step 3: Ready for Handover */}
                            <div className="flex flex-col items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold ring-4 ring-surface-secondary transition-colors ${
                                getStepState(order.orderStatus, 'ready') === 'done' || getStepState(order.orderStatus, 'ready') === 'active'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-slate-200 text-muted'
                              }`}>
                                3
                              </div>
                              <span className={getStepState(order.orderStatus, 'ready') === 'active' ? 'text-purple-600 font-bold' : 'text-muted'}>
                                Ready for Handover
                              </span>
                            </div>

                            {/* Step 4: Completed */}
                            <div className="flex flex-col items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 text-xs font-bold ring-4 ring-surface-secondary transition-colors ${
                                getStepState(order.orderStatus, 'completed') === 'done' || getStepState(order.orderStatus, 'completed') === 'active'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-200 text-muted'
                              }`}>
                                4
                              </div>
                              <span className={getStepState(order.orderStatus, 'completed') === 'active' ? 'text-emerald-600 font-bold' : 'text-muted'}>
                                Completed
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* ORDER STATUS CONTROLS (Admin or Product Owner in Incoming Orders) */}
              {canManageStatus && (
                <div className="p-4 sm:p-5 bg-purple-50/70 border-t border-purple-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-purple-700" />
                    <span className="font-bold text-purple-900">
                      {isIncomingMode && !isAdmin ? 'Seller Order Controls:' : 'Admin Action Center:'}
                    </span>
                    <span className="text-body">Current Status: <strong className="uppercase">{order.orderStatus}</strong></span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Confirm Button */}
                    {order.orderStatus === 'created' && (
                      <button
                        onClick={() => handleAdminStatusChange(order.id, 'confirmed')}
                        disabled={statusUpdatingId === order.id}
                        className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-primary-foreground font-black rounded-xl transition shadow-soft flex items-center space-x-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm Order</span>
                      </button>
                    )}

                    {/* Ready for Handover Button */}
                    {(order.orderStatus === 'confirmed' || order.orderStatus === 'created') && (
                      <button
                        onClick={() => handleAdminStatusChange(order.id, 'ready_for_handover')}
                        disabled={statusUpdatingId === order.id}
                        className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Mark Ready for Handover</span>
                      </button>
                    )}

                    {/* Completed Button */}
                    {(order.orderStatus === 'ready_for_handover' || order.orderStatus === 'ready_for_pickup' || order.orderStatus === 'confirmed') && (
                      <button
                        onClick={() => handleAdminStatusChange(order.id, 'completed')}
                        disabled={statusUpdatingId === order.id}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark as Completed (Handover Done)</span>
                      </button>
                    )}

                    {/* Direct Override Dropdown */}
                    <div className="flex items-center space-x-1 pl-2 border-l border-purple-200">
                      <span className="text-[11px] text-purple-800">Set:</span>
                      <select
                        value={order.orderStatus}
                        onChange={(e) => handleAdminStatusChange(order.id, e.target.value as OrderStatus)}
                        className="p-1.5 rounded-lg border border-purple-300 bg-surface text-xs font-semibold text-heading focus:outline-none focus:ring-1 focus:ring-purple-500"
                      >
                        <option value="created">Placed (created)</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="ready_for_handover">Ready for Handover</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
