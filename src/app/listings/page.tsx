'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Package, PlusCircle, Trash2, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export default function MyListingsPage() {
  const { currentUser, products, deleteProduct, syncError } = useAppStore();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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
<<<<<<< HEAD
            {currentListed.length} current {currentListed.length === 1 ? 'listing' : 'listings'} • {deletedListed.length} deleted
            {isAdmin ? ' across all users' : ''}
=======
            {myProducts.length} active or completed {myProducts.length === 1 ? 'listing' : 'listings'} posted by you.
>>>>>>> upstream/main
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

      {myProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="w-7 h-7" />}
<<<<<<< HEAD
          title={filter === 'active' ? 'No Current Listings' : 'No Deleted Products'}
          description={
            filter === 'active'
              ? isAdmin
                ? 'There are currently no active listings from any users.'
                : 'Turn your previous semester textbooks, calculators, and lab equipment into cash or swap them with campus peers.'
              : 'Products you delete from your listings will appear here.'
          }
          actionLabel={filter === 'active' ? (isAdmin ? undefined : 'List Your First Product') : 'View Current Listings'}
          actionHref={filter === 'active' ? (isAdmin ? undefined : '/sell') : undefined}
          onAction={filter === 'deleted' ? () => setFilter('active') : undefined}
=======
          title="No Listings Yet"
          description="Turn your previous semester textbooks, calculators, and lab equipment into cash or swap them with campus peers."
          actionLabel="List Your First Product"
          actionHref="/sell"
>>>>>>> upstream/main
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {myProducts.map((product) => (
            <div key={product.id} className="flex flex-col gap-2">
              <ProductCard product={product} />
              <button
                type="button"
                disabled={deletingId === product.id}
                onClick={() => handleDelete(product.id, product.title)}
                className="w-full py-2 px-3 rounded-xl border border-error/30 text-error hover:bg-error/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingId === product.id ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
