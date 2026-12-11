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
    delistProduct,
    orders,
    updateOrderStatus,
    productReports,
    reviewProductReport
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'verifications' | 'orders' | 'products' | 'ai_performance' | 'moderation'>('verifications');
  const [selectedVerificationDoc, setSelectedVerificationDoc] = useState<any | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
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
      <div className="border-b border-border flex space-x-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('verifications')}
          className={`pb-3 transition ${
            activeTab === 'verifications'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          Student Verifications ({pendingVerifications.length})
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 transition ${
            activeTab === 'orders'
              ? 'border-b-2 border-brand-blue text-brand-blue'
              : 'text-muted hover:text-heading'
          }`}
        >
          Orders & Handovers ({orders.length})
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

      {/* TAB 1: VERIFICATIONS QUEUE */}
      {activeTab === 'verifications' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900 text-sm">
              Pending Student ID Card Review ({pendingVerifications.length})
            </h3>
            <span className="text-xs text-muted">Strict Encrypted Vault Access</span>
          </div>

          {pendingVerifications.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">
              All verification requests have been processed! No pending submissions.
            </p>
          ) : (
            <div className="divide-y divide-border text-xs">
              {pendingVerifications.map((v) => (
                <div key={v.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-navy-900 text-sm">{v.userName}</span>
                      <span className="bg-primary-soft text-primary border border-primary/25 px-2 py-0.5 rounded text-[10px] font-bold">
                        {v.institutionName}
                      </span>
                    </div>
                    <p className="text-muted text-[11px]">
                      Account Name: <strong>{v.userName}</strong> | Document Legal Name: <strong>{v.verifiedLegalName}</strong>
                    </p>
                    <div className="flex items-center space-x-2 text-[11px]">
                      <span className="font-bold text-emerald-600">
                        Fuzzy Match Score: {v.nameMatchScore}% Match
                      </span>
                      <span className="text-slate-300">|</span>
                      <button
                        onClick={() => setSelectedVerificationDoc(v)}
                        className="text-brand-blue hover:underline flex items-center font-medium"
                      >
                        <Eye className="w-3 h-3 mr-1" /> View Encrypted ID Preview
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => reviewVerification(v.id, true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center space-x-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Verified</span>
                    </button>
                    <button
                      onClick={() => reviewVerification(v.id, false, 'Card image blurry or expired academic year')}
                      className="px-3.5 py-2 bg-surface-secondary hover:bg-rose-50 text-body hover:text-rose-600 font-bold rounded-xl text-xs transition"
                    >
                      Reject with Reason
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
                    onClick={async () => {
                      if (confirm(`Remove listing "${p.title}" for policy violation?`)) {
                        await delistProduct(p.id);
                      }
                    }}
                    disabled={p.status === 'delisted'}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition disabled:opacity-40"
                    title={p.status === 'delisted' ? 'Already Delisted' : 'Remove Listing'}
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
                        onClick={() => reviewProductReport(report.id, 'dismiss')}
                        disabled={report.status !== 'pending'}
                        className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-heading rounded-lg text-xs font-semibold disabled:opacity-40"
                      >
                        {report.status === 'dismissed' ? 'Dismissed' : 'Dismiss'}
                      </button>
                      <button
                        onClick={() => reviewProductReport(report.id, 'delist')}
                        disabled={report.status === 'resolved'}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold disabled:opacity-40"
                      >
                        {report.status === 'resolved' ? 'Delisted' : 'Delist Product'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <h3 className="font-bold text-navy-900 text-sm mb-2">
              Encrypted ID Review: {selectedVerificationDoc.userName}
            </h3>
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-300 bg-surface">
              <img
                src={selectedVerificationDoc.documentUrl}
                alt="ID Document"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-white/40 text-2xl font-black rotate-[-25deg] tracking-widest uppercase">
                  CONFIDENTIAL • VERIFICATION ONLY
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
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
