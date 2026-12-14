'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, MapPin, CheckCircle2, Repeat, ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import { useAppStore } from '@/lib/store';
import { calculateDealScore, calculateRetailDiscountPercent } from '@/lib/deal-score';
import { Badge } from '@/components/ui/badge';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { wishlist, toggleWishlist, products } = useAppStore();
  const isWishlisted = wishlist.includes(product.id);

  const discountPercent = calculateRetailDiscountPercent(
    product.sellingPrice,
    product.originalPrice
  );

  const dealScore = calculateDealScore(
    product.sellingPrice,
    product.originalPrice,
    product.categoryName,
    product.condition,
    products
  );

  return (
    <article className="group bg-surface rounded-2xl border border-border hover:border-accent-sage shadow-soft hover:shadow-card transition-all duration-200 flex flex-col overflow-hidden relative">
      {/* Consistent 4:3 Image Container */}
      <div className="relative aspect-[4/3] bg-surface-secondary overflow-hidden border-b border-border flex items-center justify-center p-1.5">
        <img
          src={
            product.images[0] ||
            'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
          }
          alt={product.title}
          loading="lazy"
          className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300 ease-out"
        />

        {/* Condition / Deal Badge */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {dealScore && dealScore.grade === 'Steal Deal' ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary text-primary-foreground shadow-xs">
              Steal Deal
            </span>
          ) : dealScore && dealScore.grade === 'Great Value' ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary-soft text-primary border border-primary/25 shadow-xs">
              Great Value
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface/95 text-heading border border-border shadow-xs">
              {product.condition}
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-colors shadow-xs border border-border/60 ${isWishlisted
            ? 'bg-surface text-error'
            : 'bg-surface/90 text-muted hover:text-error hover:bg-surface'
            }`}
          title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Swap Tag */}
        {product.isExchangeAvailable && (
          <div className="absolute bottom-2.5 left-2.5 bg-surface/95 backdrop-blur-md text-heading text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs border border-border">
            <Repeat className="w-3 h-3 text-primary" />
            <span>Swap Open</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <Badge variant="sage" className="max-w-[140px] truncate">
              {product.categoryName}
            </Badge>
            <span className="flex items-center gap-0.5 text-[11px] text-muted truncate max-w-[110px]">
              <MapPin className="w-3 h-3 text-primary shrink-0" />
              <span className="truncate">
                {product.institutionName ? product.institutionName.split(' ')[0] : 'Campus'}
              </span>
            </span>
          </div>

          <Link href={`/product/${product.id}`} className="block">
            <h3 className="font-semibold text-heading text-[15px] font-heading line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {product.title}
            </h3>
          </Link>

          <p className="text-xs text-muted line-clamp-1">
            Condition: <span className="text-body font-medium">{product.condition}</span>
            {product.edition ? ` • ${product.edition}` : ''}
            {product.status === 'available' && (product.stock ?? 1) > 1
              ? ` • ${product.stock} in stock`
              : ''}
          </p>

          <div className="flex items-center gap-1.5 pt-0.5 text-xs text-muted">
            <span className="truncate max-w-[120px] text-body font-medium">
              {product.sellerName}
            </span>
            {product.sellerVerificationStatus === 'verified' && (
              <span className="inline-flex items-center gap-0.5 text-success text-[10px] font-semibold bg-primary-soft px-1.5 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
            )}
          </div>
        </div>

        {/* Footer: Price & Details CTA */}
        <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-heading font-heading tracking-tight">
                ₹{product.sellingPrice.toLocaleString('en-IN')}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-xs text-muted line-through">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            {discountPercent > 0 && (
              <span className="text-[11px] text-success font-semibold block">
                {discountPercent}% off retail
              </span>
            )}
          </div>

          <Link
            href={`/product/${product.id}`}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-surface-secondary hover:bg-primary text-heading hover:text-primary-foreground border border-border hover:border-primary text-xs font-semibold transition-colors shrink-0"
          >
            <span>Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
