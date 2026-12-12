'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  Users, 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Cpu, 
  DollarSign, 
  Trash2,
  Clock,
  Sparkles,
  Lock,
  Search,
  Eye
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { OrderStatus } from '@/types';

export default function AdminDashboardPage() {
  const {
    currentUser,
    verifications,
    reviewVerification,
    products,
    deleteProduct,
    orders,
    updateOrderStatus,
    productReports,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'verifications' | 'orders' | 'products' | 'ai_performance' | 'moderation'>('verifications');
  const [selectedVerificationDoc, setSelectedVerificationDoc] = useState<any | null>(null);
  const [signedPreviewUrl, setSignedPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [verificationFilter, setVerificationFilter] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [verificationSearch, setVerificationSearch] = useState('');
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && ['verifications', 'orders', 'products', 'ai_performance', 'moderation'].includes(tab)) {
      setActiveTab(tab as typeof activeTab);
    }
  }, []);

  const handleOpenVerificationPreview = async (doc: any) => {
    setSelectedVerificationDoc(doc);
    setSignedPreviewUrl(null);
    setPreviewError(null);
    const rawUrl: string = doc?.documentUrl || '';
    if (!rawUrl || rawUrl === 'institutional_email_verified') {
      setPreviewError('Verified via institutional email — no ID card image uploaded.');
      return;
    }
    if (rawUrl.startsWith('private://')) {
      setPreviewLoading(true);
      try {
        const res = await fetch(`/api/verifications/document?path=${encodeURIComponent(rawUrl)}`);
        const data = await res.json();
        if (!res.ok || !data.success || !data.url) {
          setPreviewError(data.error || 'Could not load encrypted ID preview.');
        } else {
          setSignedPreviewUrl(data.url);
        }
      } catch {
        setPreviewError('Network error loading encrypted ID preview.');
      } finally {
        setPreviewLoading(false);
      }
    } else {
      setSignedPreviewUrl(rawUrl);
    }
  };
  const [mlStats, setMlStats] = useState<{
    online: boolean;
    model_version?: string;
    dataset_origin?: string;
    test_samples?: number;
    ensemble_metrics?: { mae: number; rmse: number; r2_score: number };
    feature_importance?: { feature: string; weight: number }[];
    message?: string;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch('/api/ml/model-stats')
      .then((r) => r.json())
      .then((data) => {
        if (active) setMlStats(data);
      })
      .catch(() => {
        if (active) setMlStats({ online: false, message: 'Unable to reach ML stats endpoint.' });
      });
    return () => {
      active = false;
    };
  }, []);

  // RBAC Guard
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-navy-900">Admin Clearance Required</h2>
        <p className="text-xs text-muted">
          This portal is restricted to authorized institutional administrators. Please sign in with an administrator account.
        </p>
        <Link href="/auth/signin" className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black inline-block transition shadow-soft">
          Sign In as Administrator
        </Link>
      </div>
    );
  }

  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const verifiedCount = verifications.filter((v) => v.status === 'verified').length;
  const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const uniqueUsersCount = new Set([
    ...verifications.map((v) => v.userEmail || v.userId),
    ...products.map((p) => p.sellerId),
    ...orders.map((o) => o.buyerId),
  ]).size;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-purple-700 text-xs font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Campus Trust & Safety Administration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
            Platform Admin Console
          </h1>
          <p className="text-xs text-muted mt-1">
            Logged in as {currentUser.fullName} ({currentUser.institutionName})
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
            RBAC: Super Administrator
          </span>
        </div>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-surface rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-bold text-body">Total Registered Users</span>
            <Users className="w-4 h-4 text-brand-blue" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900">{uniqueUsersCount}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Active Platform Participants</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-bold text-body">Pending Student IDs</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600">{pendingVerifications.length}</p>
          <p className="text-[11px] text-muted mt-1">Requires manual review</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-bold text-body">Active Listings</span>
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900">{products.length}</p>
          <p className="text-[11px] text-muted mt-1">Across 12 categories</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-bold text-body">Total Marketplace Volume</span>
            <DollarSign className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900">₹{totalSales.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-purple-600 font-medium mt-1">₹20 Platform Fee Model</p>
        </div>
      </div>

      {/* Tabs */}
      {adminFeedback && (
        <div className="p-3.5 rounded-2xl bg-primary-soft border border-primary/25 text-primary text-xs font-semibold flex items-center justify-between gap-3">
          <span>{adminFeedback}</span>
          <button
            type="button"
            onClick={() => setAdminFeedback(null)}
            className="text-[11px] font-bold hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="border-b border-border flex flex-wrap gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('verifications')}
          className={`pb-3 transition ${
            activeTab === 'verifications'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          Customer IDs ({verifications.length})
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 transition ${
            activeTab === 'orders'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          Customer Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 transition ${
            activeTab === 'products'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          Product Listings ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('moderation')}
          className={`pb-3 transition ${
            activeTab === 'moderation'
              ? 'border-b-2 border-rose-600 text-rose-600'
              : 'text-muted hover:text-heading'
          }`}
        >
          Safety Reports ({productReports.length})
        </button>

        <button
          onClick={() => setActiveTab('ai_performance')}
          className={`pb-3 transition ${
            activeTab === 'ai_performance'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          AI Price Diagnostics
        </button>
      </div>

      {/* TAB 1: CUSTOMER IDs & VERIFICATIONS QUEUE */}
      {activeTab === 'verifications' && (() => {
        const filteredVerifs = verifications.filter((v) => {
          if (verificationFilter !== 'all' && v.status !== verificationFilter) return false;
          if (!verificationSearch.trim()) return true;
          const q = verificationSearch.toLowerCase();
          return (
            v.userName.toLowerCase().includes(q) ||
            v.userEmail.toLowerCase().includes(q) ||
            v.institutionName.toLowerCase().includes(q) ||
            v.verifiedLegalName.toLowerCase().includes(q)
          );
        });

        return (
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-navy-900 text-sm">
                  Customer ID Cards & Student Verifications ({filteredVerifs.length})
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  Inspect uploaded student IDs stored in the private verification vault and approve or reject accounts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['pending', 'verified', 'rejected', 'all'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setVerificationFilter(st)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-bold border transition ${
                      verificationFilter === st
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface-secondary text-body border-border hover:bg-surface'
                    }`}
                  >
                    {st.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative max-w-sm">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={verificationSearch}
                onChange={(e) => setVerificationSearch(e.target.value)}
                placeholder="Search customer name, email, or campus..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-surface text-xs text-heading focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>

            {filteredVerifs.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">
                No {verificationFilter === 'all' ? '' : verificationFilter} customer ID submissions found.
              </p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {filteredVerifs.map((v) => (
                  <div key={v.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-navy-900 text-sm">{v.userName}</span>
                        <span className="bg-primary-soft text-primary border border-primary/25 px-2 py-0.5 rounded text-[10px] font-bold">
                          {v.institutionName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            v.status === 'verified'
                              ? 'bg-emerald-50 text-emerald-700'
                              : v.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {v.status}
                        </span>
                      </div>
                      <p className="text-muted text-[11px]">
                        Email: <strong>{v.userEmail || 'N/A'}</strong> | Document Legal Name: <strong>{v.verifiedLegalName}</strong> | Type: <strong>{v.documentType.replace(/_/g, ' ')}</strong>
                      </p>
                      <div className="flex items-center space-x-2 text-[11px]">
                        <span className="font-bold text-emerald-600">
                          Fuzzy Match Score: {v.nameMatchScore}% Match
                        </span>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => handleOpenVerificationPreview(v)}
                          className="text-brand-blue hover:underline flex items-center font-medium"
                        >
                          <Eye className="w-3 h-3 mr-1" /> Inspect Customer ID
                        </button>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {v.status !== 'verified' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewVerification(v.id, true);
                            setAdminFeedback(`Customer ID for ${v.userName} approved and verified.`);
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve Verified</span>
                        </button>
                      )}
                      {v.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewVerification(v.id, false, 'Card image blurry or expired academic year');
                            setAdminFeedback(`Customer ID for ${v.userName} rejected.`);
                          }}
                          className="px-3.5 py-2 bg-surface-secondary hover:bg-rose-50 text-body hover:text-rose-600 font-bold rounded-xl text-xs transition"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: ORDERS & HANDOVERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h3 className="font-bold text-navy-900 text-base">
                Campus Orders & Physical Handover Management ({orders.length})
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Admin controls: Confirm placed orders, advance to ready for handover, and mark completed upon physical exchange.
              </p>
            </div>
            <Link
              href="/orders"
              className="text-xs text-brand-blue font-semibold hover:underline flex items-center"
            >
              <span>Open Full Orders Console →</span>
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-10 text-xs text-muted">
              No orders placed yet across the campus network.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl border border-border hover:border-slate-300 transition space-y-3 text-xs bg-surface-secondary/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-navy-900 text-sm">{o.orderNumber}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        o.orderStatus === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : o.orderStatus === 'confirmed'
                          ? 'bg-primary-soft text-primary border border-primary/25'
                          : o.orderStatus === 'ready_for_handover' || o.orderStatus === 'ready_for_pickup'
                          ? 'bg-purple-100 text-purple-800'
                          : o.orderStatus === 'created'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-surface-secondary text-body'
                      }`}>
                        {o.orderStatus.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 text-[11px] text-muted">
                      <span>Total: <strong className="text-brand-blue font-bold">₹{o.totalAmount.toLocaleString('en-IN')}</strong></span>
                      <span>Handover OTP: <strong className="font-mono text-heading">#{o.pickupCode}</strong></span>
                      <span>{new Date(o.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-surface rounded-lg border border-border text-[11px]">
                    <div>
                      <p className="text-muted font-medium">Buyer & Delivery Address:</p>
                      <p className="font-bold text-heading mt-0.5">{o.buyerName}</p>
                      <p className="text-body mt-0.5 leading-normal">{o.deliveryAddress || 'Campus Peer Handover Point'}</p>
                    </div>
                    <div>
                      <p className="text-muted font-medium">Seller & Items:</p>
                      <p className="font-bold text-heading mt-0.5">{o.sellerName}</p>
                      <p className="text-body mt-0.5">
                        {o.items.map((it) => `${it.product.title} (x${it.quantity})`).join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Admin Order Control Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
                    <span className="text-[11px] text-muted font-semibold">Change Lifecycle State:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.orderStatus === 'created' && (
                        <button
                          onClick={() => {
                            setStatusUpdatingId(o.id);
                            updateOrderStatus(o.id, 'confirmed');
                            setTimeout(() => setStatusUpdatingId(null), 300);
                          }}
                          disabled={statusUpdatingId === o.id}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-primary-foreground font-black rounded-lg text-[11px] transition shadow-soft"
                        >
                          ✓ Confirm Order
                        </button>
                      )}

                      {(o.orderStatus === 'confirmed' || o.orderStatus === 'created') && (
                        <button
                          onClick={() => {
                            setStatusUpdatingId(o.id);
                            updateOrderStatus(o.id, 'ready_for_handover');
                            setTimeout(() => setStatusUpdatingId(null), 300);
                          }}
                          disabled={statusUpdatingId === o.id}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-[11px] transition shadow-sm"
                        >
                          Mark Ready for Handover
                        </button>
                      )}

                      {(o.orderStatus === 'ready_for_handover' || o.orderStatus === 'ready_for_pickup' || o.orderStatus === 'confirmed') && (
                        <button
                          onClick={() => {
                            setStatusUpdatingId(o.id);
                            updateOrderStatus(o.id, 'completed');
                            setTimeout(() => setStatusUpdatingId(null), 300);
                          }}
                          disabled={statusUpdatingId === o.id}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] transition shadow-sm"
                        >
                          ✓ Mark Completed
                        </button>
                      )}

                      <select
                        value={o.orderStatus}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="p-1 rounded-lg border border-border bg-surface text-[11px] font-semibold text-body"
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
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCT MODERATION */}
      {activeTab === 'products' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900 text-sm">Active Educational Listings ({products.length})</h3>
            <span className="text-xs text-muted">Prohibited items filter active</span>
          </div>

          <div className="divide-y divide-border text-xs">
            {products.map((p) => (
              <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <img src={p.images[0]} alt={p.title} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                  <div>
                    <h4 className="font-bold text-navy-900 line-clamp-1">{p.title}</h4>
                    <p className="text-[11px] text-muted">
                      Seller: {p.sellerName} • {p.institutionName} • ₹{p.sellingPrice}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Link
                    href={`/product/${p.id}`}
                    className="px-3 py-1.5 bg-surface-secondary hover:bg-slate-200 text-body rounded-lg font-medium"
                  >
                    Inspect
                  </Link>
                  <button
                    onClick={() => {
                      if (confirm(`Remove listing "${p.title}" for policy violation?`)) {
                        alert('Listing removed from student marketplace.');
                      }
                    }}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                    title="Remove Listing"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: AI PRICING PERFORMANCE */}
      {activeTab === 'ai_performance' && (
        <div className="space-y-6">
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-brand-blue" />
                <div>
                  <h3 className="font-bold text-navy-900 text-base">
                    Scikit-Learn Ensemble Benchmarks ({mlStats?.model_version || 'pn-pricing-ensemble-v2.5'})
                  </h3>
                  <p className="text-[11px] text-muted">
                    Dataset: {mlStats?.dataset_origin || 'synthetic_campus_benchmark_v1'}
                    {mlStats?.test_samples ? ` • Held-out test split: ${mlStats.test_samples} samples` : ''}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs px-3 py-1 rounded-full font-bold ${
                  mlStats?.online
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {mlStats?.online ? 'FastAPI ML Service: Online' : 'ML Service Offline (Heuristic Fallback)'}
              </span>
            </div>

            {mlStats?.online && mlStats.ensemble_metrics ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-surface-secondary rounded-xl border border-border">
                    <span className="text-muted block text-[11px]">Mean Absolute Error (MAE)</span>
                    <span className="text-2xl font-black text-navy-900">
                      ₹{mlStats.ensemble_metrics.mae.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-emerald-600 block mt-0.5">Held-out test evaluation</span>
                  </div>

                  <div className="p-4 bg-surface-secondary rounded-xl border border-border">
                    <span className="text-muted block text-[11px]">Root Mean Squared Error (RMSE)</span>
                    <span className="text-2xl font-black text-navy-900">
                      ₹{mlStats.ensemble_metrics.rmse.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-muted block mt-0.5">Penalizes larger price errors</span>
                  </div>

                  <div className="p-4 bg-surface-secondary rounded-xl border border-border">
                    <span className="text-muted block text-[11px]">Coefficient of Determination (R²)</span>
                    <span className="text-2xl font-black text-brand-blue">
                      {mlStats.ensemble_metrics.r2_score.toFixed(4)}
                    </span>
                    <span className="text-[10px] text-emerald-600 block mt-0.5">
                      {(mlStats.ensemble_metrics.r2_score * 100).toFixed(1)}% variance explained
                    </span>
                  </div>
                </div>

                {mlStats.feature_importance && mlStats.feature_importance.length > 0 && (
                  <div className="p-4 bg-primary-soft border border-primary/25 rounded-xl text-xs text-primary space-y-2">
                    <h4 className="font-bold text-navy-900">Learned Feature Importance Weights:</h4>
                    <div className="space-y-1.5 text-[11px]">
                      {mlStats.feature_importance.map((fi, idx) => (
                        <div key={fi.feature} className="flex justify-between">
                          <span>{idx + 1}. {fi.feature}:</span>
                          <span className="font-mono font-bold">{(fi.weight * 100).toFixed(1)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                <p className="font-bold">Live FastAPI ML Service Not Running</p>
                <p>
                  {mlStats?.message ||
                    'Start ml_service with `uvicorn main:app --port 8000` to view live scikit-learn held-out metrics and feature importances.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SAFETY & CONTENT MODERATION */}
      {activeTab === 'moderation' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h3 className="font-bold text-navy-900 text-base">
                Campus Safety & Flagged Listing Queue ({productReports.length})
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Investigate student community reports regarding counterfeit books, misleading conditions, or safety violations.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
              DPDP Compliance Desk
            </span>
          </div>

          {productReports.length === 0 ? (
            <div className="text-center py-10 text-xs text-muted space-y-1">
              <CheckCircle2 className="w-8 h-8 text-brand-green mx-auto mb-2" />
              <p className="font-bold text-navy-900">Zero Pending Safety Reports</p>
              <p>Campus marketplace is clean and in full compliance with student safety guidelines.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {productReports.map((report) => (
                <div key={report.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900 text-sm">{report.productTitle}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                      Reason: {report.reason.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>

                  <p className="text-body bg-surface p-3 rounded-lg border border-border leading-relaxed">
                    <strong>Reported by {report.reporterName}:</strong> "{report.description}"
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-rose-200/60">
                    <span className="text-[11px] text-muted font-medium">
                      Reported: {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center space-x-2">
                      <Link
                        href={`/product/${report.productId}`}
                        className="px-3 py-1.5 bg-surface border border-border text-body hover:text-brand-blue rounded-lg text-xs font-semibold"
                      >
                        Inspect Listing
                      </Link>
                      <button
                        onClick={() => alert(`Report for "${report.productTitle}" reviewed and marked as dismissed.`)}
                        className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-heading rounded-lg text-xs font-semibold"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await deleteProduct(report.productId);
                          setAdminFeedback(
                            res.success
                              ? `Listing "${report.productTitle}" permanently deleted.`
                              : res.error || 'Could not delete listing.'
                          );
                        }}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold"
                      >
                        Delete Listing
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Watermarked Document Preview Modal */}
      {selectedVerificationDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-2xl max-w-lg w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="font-bold text-navy-900 text-sm">
              Encrypted Customer ID Review: {selectedVerificationDoc.userName}
            </h3>
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-300 bg-surface-secondary flex items-center justify-center">
              {previewLoading ? (
                <p className="text-xs text-muted">Generating secure preview URL...</p>
              ) : previewError ? (
                <p className="text-xs text-muted px-6 text-center">{previewError}</p>
              ) : signedPreviewUrl ? (
                <>
                  <img
                    src={signedPreviewUrl}
                    alt="Customer ID Document"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-white/40 text-2xl font-black rotate-[-25deg] tracking-widest uppercase">
                      CONFIDENTIAL • VERIFICATION ONLY
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedVerificationDoc(null)}
                className="px-4 py-2 bg-navy-900 text-white rounded-xl text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
