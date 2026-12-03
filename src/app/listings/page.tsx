'use client';

import React from 'react';
import Link from 'next/link';
import { Package, PlusCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export default function MyListingsPage() {
  const { currentUser, products } = useAppStore();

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

  const myProducts = products.filter(
    (p) =>
      p.sellerId === currentUser.id ||
      (currentUser.fullName && p.sellerName.toLowerCase() === currentUser.fullName.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            My Listings
          </h1>
          <p className="text-sm text-muted mt-1">
            {myProducts.length} active or completed {myProducts.length === 1 ? 'listing' : 'listings'} posted by you.
          </p>
        </div>

        <Link href="/sell">
          <Button>
            <PlusCircle className="w-4 h-4" />
            <span>Sell New Product</span>
          </Button>
        </Link>
      </div>

      {myProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="w-7 h-7" />}
          title="No Listings Yet"
          description="Turn your previous semester textbooks, calculators, and lab equipment into cash or swap them with campus peers."
          actionLabel="List Your First Product"
          actionHref="/sell"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {myProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
