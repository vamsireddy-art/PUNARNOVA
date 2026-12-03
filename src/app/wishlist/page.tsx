'use client';

import React from 'react';
import { Heart } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui/empty-state';

export default function WishlistPage() {
  const { products, wishlist } = useAppStore();
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-border">
        <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
          Saved Wishlist ({wishlistedProducts.length})
        </h1>
        <p className="text-xs sm:text-sm text-muted mt-1">
          Textbooks, calculators, and campus essentials you saved for later.
        </p>
      </div>

      {wishlistedProducts.length === 0 ? (
        <div className="py-8">
          <EmptyState
            icon={<Heart className="w-7 h-7" />}
            title="Your Wishlist is Empty"
            description="Tap the heart icon on any product card to save it here for quick access."
            actionLabel="Browse Products"
            actionHref="/buy"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {wishlistedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
