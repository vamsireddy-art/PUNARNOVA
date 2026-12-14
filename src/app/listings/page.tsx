'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Package, PlusCircle, Trash2, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export default function MyListingsPage() {
  const { currentUser, products, deleteProduct, syncError, isInitialized } = useAppStore();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'sold' | 'deleted'>('all');

  if (!isInitialized) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center text-xs text-muted">
        Loading listings...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="py-12">
        <EmptyState
          icon={<Package className="w-7 h-7" />}
          title="Sign In to View Your Listings"
          description="Sign in with your student account to manage products you have listed for sale or swap."
          actionLabel="Sign In Now"
          actionHref="/auth/signin"
        />
      </div>
    );
  }

  const isAdmin = currentUser.role === 'admin';

  const myProducts = isAdmin
    ? products
    : products.filter(
      (p) =>
        p.sellerId === currentUser.id ||
        (currentUser.fullName && p.sellerName.toLowerCase() === currentUser.fullName.toLowerCase())
    );

  const currentListed = myProducts.filter((p) => p.status === 'available');
  const soldListed = myProducts.filter((p) => p.status === 'sold' || p.status === 'reserved');
  const deletedListed = myProducts.filter((p) => p.status === 'delisted' || p.status === 'archived');

  const handleDelete = async (productId: string, title: string) => {
    setActionError(null);
    if (typeof window !== 'undefined' && !window.confirm(`Permanently delete "${title}" from PunarNova?`)) {
      return;
    }
    setDeletingId(productId);
    const result = await deleteProduct(productId);
    setDeletingId(null);
    if (!result.success) {
      setActionError(result.error || 'Could not delete listing.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            {isAdmin ? 'All Listings' : 'My Listings'}
          </h1>
          <p className="text-sm text-muted mt-1">
            {currentListed.length} active • {soldListed.length} sold / ordered • {deletedListed.length} deleted
            {isAdmin ? ' across all users' : ''}
          </p>
        </div>

        {!isAdmin && (
          <Link href="/sell">
            <Button>
              <PlusCircle className="w-4 h-4" />
              <span>Sell New Product</span>
            </Button>
          </Link>
        )}
      </div>

      {(actionError || syncError) && (
        <div className="p-3.5 rounded-xl bg-error/10 border border-error/25 text-error text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError || syncError}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all' as const, label: `All (${myProducts.length})` },
          { key: 'active' as const, label: `Current Active (${currentListed.length})` },
          { key: 'sold' as const, label: `Sold / Ordered (${soldListed.length})` },
          { key: 'deleted' as const, label: `Deleted / Archived (${deletedListed.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${filter === tab.key
                ? 'bg-primary text-primary-foreground border-primary shadow-soft'
                : 'bg-surface text-body border-border hover:bg-surface-secondary hover:text-heading'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(() => {
        const displayedProducts =
          filter === 'active'
            ? currentListed
            : filter === 'sold'
              ? soldListed
              : filter === 'deleted'
                ? deletedListed
                : myProducts;

        if (displayedProducts.length === 0) {
          return (
            <EmptyState
              icon={<Package className="w-7 h-7" />}
              title={
                filter === 'active'
                  ? 'No Current Active Listings'
                  : filter === 'sold'
                    ? 'No Sold or Ordered Listings'
                    : filter === 'deleted'
                      ? 'No Deleted / Archived Listings'
                      : 'No Listings Found'
              }
              description={
                filter === 'sold'
                  ? 'Listings that have been ordered or sold to buyers will appear here.'
                  : filter === 'deleted'
                    ? 'Deleted or archived listings will appear here.'
                    : isAdmin
                      ? 'There are currently no listings from any users.'
                      : 'Turn your previous semester textbooks, calculators, and lab equipment into cash or swap them with campus peers.'
              }
              actionLabel={
                filter === 'deleted' || filter === 'sold'
                  ? 'View Current Active Listings'
                  : isAdmin
                    ? undefined
                    : 'List Your First Product'
              }
              actionHref={filter === 'deleted' || filter === 'sold' ? undefined : isAdmin ? undefined : '/sell'}
              onAction={filter === 'deleted' || filter === 'sold' ? () => setFilter('active') : undefined}
            />
          );
        }

        const renderProductGrid = (items: typeof myProducts) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {items.map((product) => (
              <div key={product.id} className="flex flex-col gap-2">
                <div className="relative">
                  <ProductCard product={product} />
                  {product.status !== 'available' && (
                    <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide bg-rose-600 text-white shadow-soft">
                      {product.status}
                    </span>
                  )}
                </div>
                {product.status === 'archived' ? (
                  <div className="w-full py-2 px-3 rounded-xl border border-border bg-surface-secondary text-muted text-xs font-medium text-center">
                    Archived (Order History Preserved)
                  </div>
                ) : (product.status === 'sold' || product.status === 'reserved') && !isAdmin ? (
                  <Link
                    href="/seller-orders"
                    className="w-full py-2 px-3 rounded-xl border border-primary/30 bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground text-xs font-semibold text-center transition"
                  >
                    Ordered — Manage in Orders
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={deletingId === product.id}
                    onClick={() => handleDelete(product.id, product.title)}
                    className="w-full py-2 px-3 rounded-xl border border-error/30 text-error hover:bg-error/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingId === product.id ? 'Deleting...' : 'Delete Permanently'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        );

        if (filter === 'all') {
          return (
            <div className="space-y-8">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold font-heading text-heading">
                    Current Active Listings ({currentListed.length})
                  </h2>
                </div>
                {currentListed.length > 0 ? (
                  renderProductGrid(currentListed)
                ) : (
                  <p className="text-sm text-muted bg-surface border border-border rounded-xl p-4">
                    No active listings right now.
                  </p>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold font-heading text-heading">
                    Sold / Ordered Listings ({soldListed.length})
                  </h2>
                </div>
                {soldListed.length > 0 ? (
                  renderProductGrid(soldListed)
                ) : (
                  <p className="text-sm text-muted bg-surface border border-border rounded-xl p-4">
                    No sold or ordered listings yet.
                  </p>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold font-heading text-heading">
                    Deleted / Archived Listings ({deletedListed.length})
                  </h2>
                </div>
                {deletedListed.length > 0 ? (
                  renderProductGrid(deletedListed)
                ) : (
                  <p className="text-sm text-muted bg-surface border border-border rounded-xl p-4">
                    No deleted or archived listings.
                  </p>
                )}
              </section>
            </div>
          );
        }

        return renderProductGrid(displayedProducts);
      })()}
    </div>
  );
}
