'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Package, PlusCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export default function MyListingsPage() {
  const { currentUser, products } = useAppStore();
  const [filter, setFilter] = useState<'active' | 'deleted'>('active');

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

  const currentListed = myProducts.filter((p) => p.status !== 'delisted');
  const deletedListed = myProducts.filter((p) => p.status === 'delisted');
  const displayedProducts = filter === 'active' ? currentListed : deletedListed;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            {isAdmin ? 'All Listings' : 'My Listings'}
          </h1>
          <p className="text-sm text-muted mt-1">
            {currentListed.length} current {currentListed.length === 1 ? 'listing' : 'listings'} • {deletedListed.length} deleted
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

      {/* Filter Tabs: Current Listed vs Deleted Products */}
      <div className="flex items-center gap-2 border-b border-border pb-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setFilter('active')}
          className={`px-4 py-2 rounded-xl transition-colors ${
            filter === 'active'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-surface border border-border text-body hover:text-heading'
          }`}
        >
          Current Listed ({currentListed.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('deleted')}
          className={`px-4 py-2 rounded-xl transition-colors ${
            filter === 'deleted'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-surface border border-border text-body hover:text-heading'
          }`}
        >
          Deleted Products ({deletedListed.length})
        </button>
      </div>

      {displayedProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="w-7 h-7" />}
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
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
