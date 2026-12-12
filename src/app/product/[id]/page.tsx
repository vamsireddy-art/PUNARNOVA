'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Heart,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  MessageSquare,
  ArrowLeft,
  Check,
  Calendar,
  Repeat,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ProductCard } from '@/components/product-card';
import { ChatModal } from '@/components/chat-modal';
import { ReportModal } from '@/components/report-modal';
import {
  calculateDealScore,
  calculateMedianDiscountPercent,
  calculateRetailDiscountPercent,
} from '@/lib/deal-score';
import { ProductGallery } from '@/components/ui/product-gallery';
import { PriceCard } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params?.id as string;

<<<<<<< HEAD
  const { products, orders, currentUser, addToCart, delistProduct, wishlist, toggleWishlist, allInstitutions } = useAppStore();
  const product = products.find((p) => p.id === productId);
  const isOwner = Boolean(currentUser && product && currentUser.id === product.sellerId);
  const isAdmin = currentUser?.role === 'admin';
=======
  const { products, addToCart, wishlist, toggleWishlist, allInstitutions } = useAppStore();
  const product = products.find((p) => p.id === productId);
>>>>>>> upstream/main

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [addedAnimation, setAddedAnimation] = useState(false);

  useEffect(() => {
    if (!product?.id || typeof window === 'undefined') return;
    try {
      const key = 'punarnova_recently_viewed';
      const existing: string[] = JSON.parse(localStorage.getItem(key) || '[]');
      const updated = [product.id, ...existing.filter((id) => id !== product.id)].slice(0, 8);
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="py-12">
        <EmptyState
          icon={<ShoppingBag className="w-7 h-7" />}
          title="Product Not Found"
          description="This educational listing may have been sold or removed."
          actionLabel="Back to Marketplace"
          actionHref="/buy"
        />
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const similarProducts = products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  const dealScore = calculateDealScore(
    product.sellingPrice,
    product.originalPrice,
    product.categoryName,
    product.condition,
    products
  );
  const medianPct = calculateMedianDiscountPercent(
    product.sellingPrice,
    product.dealScore?.categoryMedianPrice || dealScore.categoryMedianPrice
  );
  const effectiveMedianPrice =
    product.dealScore?.categoryMedianPrice || dealScore.categoryMedianPrice;
  const retailPct = calculateRetailDiscountPercent(
    product.sellingPrice,
    product.originalPrice
  );

  const matchingInst = allInstitutions.find(
    (i) =>
      i.id === product.institutionId ||
      i.name.toLowerCase() === product.institutionName.toLowerCase()
  );
  const safeSpot =
    matchingInst?.safeHandoverSpots.find((s) => s.id === product.pickupSpotId) ||
    matchingInst?.safeHandoverSpots[0];

  const handleAddToCart = () => {
    addToCart(product, 1);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 2000);
  };

  const handleBuyNow = () => {
    addToCart(product, 1);
    router.push('/checkout');
  };

  return (
    <div className="space-y-10">
      {/* Breadcrumb & Report */}
      <div className="flex items-center justify-between text-xs text-muted gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/buy" className="hover:text-primary flex items-center gap-1 font-medium shrink-0">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Marketplace</span>
          </Link>
          <span>/</span>
          <span className="hidden sm:inline shrink-0">{product.categoryName}</span>
          <span className="hidden sm:inline">/</span>
          <span className="text-heading font-semibold truncate">{product.title}</span>
        </div>

        <button
          type="button"
          onClick={() => setIsReportOpen(true)}
          className="text-muted hover:text-error transition flex items-center gap-1 font-medium shrink-0"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Report</span>
        </button>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
        {/* Left: Gallery & Valuation */}
        <div className="space-y-4">
          <ProductGallery
            images={product.images}
            title={product.title}
            badge={
              product.status === 'sold' ? (
                <Badge variant="error">SOLD</Badge>
              ) : (
                <Badge variant="primary">{product.condition}</Badge>
              )
            }
          />

          <div className="p-4 bg-surface border border-border rounded-2xl text-xs space-y-2 shadow-soft">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-heading">
                Fair Valuation Index: {dealScore.scoreOutOf100}/100 ({dealScore.grade})
              </span>
              {medianPct > 0 && (
                <Badge variant="success">
                  {medianPct}% Below Campus Median
                </Badge>
              )}
            </div>
            <p className="text-body leading-relaxed">{dealScore.assessmentNote}</p>
            <div className="flex items-center justify-between text-[11px] text-muted pt-2 border-t border-border">
              <span>Campus Median: ₹{effectiveMedianPrice}</span>
              <span>
                {product.status === 'sold'
                  ? 'Sold Out'
                  : (product.stock ?? 1) === 1
                  ? 'Single-item availability'
                  : `${product.stock} units available`}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Info & CTAs */}
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Badge variant="sage">{product.categoryName}</Badge>
            <span className="text-xs text-muted flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Listed {new Date(product.createdAt).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading leading-tight">
            {product.title}
          </h1>

          <PriceCard
            sellingPrice={product.sellingPrice}
            originalPrice={product.originalPrice}
            note={
              product.originalPrice > product.sellingPrice
                ? `Saves ₹${(product.originalPrice - product.sellingPrice).toLocaleString('en-IN')} (${retailPct}% off retail)`
                : undefined
            }
          />

          {/* Specs Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-surface border border-border rounded-xl">
              <span className="text-muted block text-[10px] uppercase tracking-wider mb-0.5">
                Condition
              </span>
              <span className="font-semibold text-heading">{product.condition}</span>
            </div>
            {product.edition && (
              <div className="p-3 bg-surface border border-border rounded-xl">
                <span className="text-muted block text-[10px] uppercase tracking-wider mb-0.5">
                  Edition
                </span>
                <span className="font-semibold text-heading">{product.edition}</span>
              </div>
            )}
            {product.author && (
              <div className="p-3 bg-surface border border-border rounded-xl">
                <span className="text-muted block text-[10px] uppercase tracking-wider mb-0.5">
                  Author
                </span>
                <span className="font-semibold text-heading line-clamp-1">{product.author}</span>
              </div>
            )}
            {product.isbn && (
              <div className="p-3 bg-surface border border-border rounded-xl">
                <span className="text-muted block text-[10px] uppercase tracking-wider mb-0.5">
                  ISBN
                </span>
                <span className="font-semibold text-heading font-mono">{product.isbn}</span>
              </div>
            )}
          </div>

          {/* Safe Handover Spot */}
          {safeSpot && (
            <div className="p-4 bg-primary-soft/60 border border-primary/20 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-heading font-semibold text-xs">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Verified Campus Handover Zone: {safeSpot.name}</span>
              </div>
              <p className="text-[11px] text-body">
                {safeSpot.landmark} • {safeSpot.timing}
              </p>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">
              Description
            </h3>
            <p className="text-sm text-body leading-relaxed whitespace-pre-line bg-surface p-4 rounded-xl border border-border">
              {product.description}
            </p>
          </div>

          {/* Swap Note */}
          {product.isExchangeAvailable && (
            <div className="p-4 bg-surface-secondary border border-border rounded-xl space-y-1.5">
              <div className="flex items-center gap-1.5 text-heading font-semibold text-xs">
                <Repeat className="w-4 h-4 text-primary" />
                <span>Open for Smart Swap</span>
              </div>
              <p className="text-xs text-body">
                {product.exchangeWantedNotes ||
                  'Open to relevant course materials or previous semester textbooks.'}
              </p>
              <Link
                href={`/exchange?target=${product.id}`}
                className="inline-block text-xs font-semibold text-primary hover:underline pt-0.5"
              >
                Propose an Exchange →
              </Link>
            </div>
          )}

          {/* Seller Info */}
          <div className="p-4 bg-surface border border-border rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center font-bold shrink-0">
                {product.sellerName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-heading text-sm truncate">
                    {product.sellerName}
                  </span>
                  {product.sellerVerificationStatus === 'verified' && (
                    <Badge variant="success">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted flex items-center gap-1 truncate mt-0.5">
                  <MapPin className="w-3 h-3 text-primary shrink-0" />
                  <span className="truncate">{product.institutionName}</span>
                </p>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={() => setIsChatOpen(true)}>
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message</span>
            </Button>
          </div>

          {/* Action Buttons */}
<<<<<<< HEAD
          {isAdmin ? (
            <div className="space-y-4 pt-1">
              <div className="bg-surface border border-border rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Admin Listing Overview
                  </span>
                  <Badge variant={product.status === 'available' ? 'success' : 'warning'}>
                    {product.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-2.5 rounded-xl bg-surface-secondary/70 border border-border">
                    <p className="text-[11px] text-muted">Creator / Owner</p>
                    <p className="text-xs font-semibold text-heading truncate mt-0.5">{product.sellerName}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-secondary/70 border border-border">
                    <p className="text-[11px] text-muted">Units Sold</p>
                    <p className="text-sm font-bold text-heading mt-0.5">
                      {orders
                        .filter((o) => o.orderStatus !== 'cancelled')
                        .reduce(
                          (sum, o) =>
                            sum +
                            o.items
                              .filter((item) => item.product.id === product.id)
                              .reduce((itemSum, item) => itemSum + item.quantity, 0),
                          0
                        )}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-secondary/70 border border-border">
                    <p className="text-[11px] text-muted">Quantity Left</p>
                    <p className="text-sm font-bold text-heading mt-0.5">{product.stock ?? (product.status === 'available' ? 1 : 0)}</p>
                  </div>
                </div>
              </div>
              <Button
                variant="danger"
                size="lg"
                className="w-full"
                disabled={product.status === 'delisted'}
                onClick={async () => {
                  if (confirm(`Are you sure you want to delete "${product.title}"?`)) {
                    const ok = await delistProduct(product.id);
                    if (ok) {
                      router.push('/listings');
                    }
                  }
                }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{product.status === 'delisted' ? 'Listing Removed' : 'Delete Listing'}</span>
              </Button>
            </div>
          ) : isOwner ? (
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button
                variant="danger"
                size="lg"
                className="flex-1"
                disabled={product.status === 'delisted'}
                onClick={async () => {
                  if (confirm(`Are you sure you want to delete "${product.title}"?`)) {
                    const ok = await delistProduct(product.id);
                    if (ok) {
                      router.push('/listings');
                    }
                  }
                }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{product.status === 'delisted' ? 'Listing Removed' : 'Delete Listing'}</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button
                size="lg"
                className="flex-1"
                onClick={handleBuyNow}
                disabled={product.status === 'sold'}
              >
                <span>Instant Checkout</span>
              </Button>
=======
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button
              size="lg"
              className="flex-1"
              onClick={handleBuyNow}
              disabled={product.status === 'sold'}
            >
              <span>Instant Checkout</span>
            </Button>
>>>>>>> upstream/main

            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={handleAddToCart}
              disabled={product.status === 'sold'}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-4 h-4 text-success" />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </>
              )}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-error text-error' : ''}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {similarProducts.length > 0 && (
        <section className="pt-8 border-t border-border space-y-5">
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} product={product} />
      <ReportModal isOpen={isReportOpen} product={product} onClose={() => setIsReportOpen(false)} />
    </div>
  );
}
