'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  MapPin,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function CartPage() {
  const router = useRouter();
  const { cart, removeFromCart, updateCartQuantity, clearCart } = useAppStore();

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );
  const deliveryFee = 0;
  const platformFee = 20;
  const totalAmount = subtotal + deliveryFee + platformFee;
  const hasSoldItems = cart.some((item) => item.product.status === 'sold');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            My Cart
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Review items before safe campus handover checkout.
          </p>
        </div>

        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-muted hover:text-error transition-colors"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="py-8">
          <EmptyState
            icon={<ShoppingBag className="w-7 h-7" />}
            title="Your Cart is Empty"
            description="Explore textbooks, scientific calculators, and lab tools listed by students at your campus."
            actionLabel="Explore Marketplace"
            actionHref="/buy"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <div
                key={item.product.id}
                className="p-4 bg-surface rounded-2xl border border-border shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.product.images[0]}
                    alt={item.product.title}
                    className="w-20 h-20 rounded-xl object-cover border border-border shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="sage">{item.product.categoryName}</Badge>
                      <span className="text-[11px] text-muted">
                        Condition: {item.product.condition}
                      </span>
                    </div>

                    <Link
                      href={`/product/${item.product.id}`}
                      className="font-semibold text-heading text-sm hover:text-primary transition-colors line-clamp-1 block"
                    >
                      {item.product.title}
                    </Link>

                    <p className="text-xs text-muted flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-primary shrink-0" />
                      <span className="truncate">
                        {item.product.sellerName} • {item.product.institutionName}
                      </span>
                    </p>

                    {item.product.status === 'sold' && (
                      <Badge variant="error">Item Sold — Please Remove</Badge>
                    )}
                  </div>
                </div>

                {/* Quantity & Price */}
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  {(() => {
                    const maxStock =
                      item.product.status === 'available' ? Math.max(1, item.product.stock ?? 1) : 0;
                    const atLimit = item.quantity >= maxStock;
                    return (
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center border border-border rounded-xl bg-surface-secondary">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-2 text-muted hover:text-heading"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-heading">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atLimit}
                            onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            title={atLimit ? `Maximum stock (${maxStock}) reached` : 'Increase quantity'}
                            className="p-2 text-muted hover:text-heading disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-[10px] text-muted">
                          {maxStock <= 1 ? 'Single-item listing' : `Max stock: ${maxStock}`}
                        </span>
                      </div>
                    );
                  })()}

                  <div className="text-right min-w-[72px]">
                    <p className="text-base font-bold font-heading text-heading">
                      ₹{(item.product.sellingPrice * item.quantity).toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-muted">
                      ₹{item.product.sellingPrice} each
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-2 text-muted hover:text-error rounded-lg transition-colors"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Card */}
          <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5 h-fit sticky top-24">
            <h2 className="font-semibold font-heading text-heading text-lg pb-3 border-b border-border">
              Order Summary
            </h2>

            <div className="space-y-3 text-xs sm:text-sm text-body">
              <div className="flex justify-between">
                <span>
                  Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items)
                </span>
                <span className="font-semibold text-heading">
                  ₹{subtotal.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex justify-between">
                <span>Campus Peer Handover</span>
                <span className="font-semibold text-success">FREE (₹0)</span>
              </div>

              <div className="flex justify-between">
                <span>Platform Fee</span>
                <span className="font-semibold text-heading">₹{platformFee}</span>
              </div>

              <div className="pt-3 border-t border-border flex justify-between text-base font-bold font-heading text-heading">
                <span>Total Amount</span>
                <span className="text-primary">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="p-3.5 bg-primary-soft/60 border border-primary/20 rounded-xl text-xs text-heading space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-primary">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Verified Campus Handover</span>
              </div>
              <p className="text-body text-[11px] leading-relaxed">
                Inspect item condition in person at a designated campus handover spot before confirming.
              </p>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={() => router.push('/checkout')}
              disabled={hasSoldItems}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
