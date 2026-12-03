'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  PlusCircle,
  BookOpen,
  Calculator,
  Cpu,
  PenTool,
  FlaskConical,
  GraduationCap,
  ArrowRight,
  Package,
  ClipboardList,
  Heart,
  Leaf,
  Repeat,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { MOCK_CATEGORIES } from '@/lib/mock-data';
import { ProductCard } from '@/components/product-card';
import { SustainabilityWidget } from '@/components/sustainability-widget';
import { CampusLocationMap } from '@/components/campus-map';
import { SearchBar } from '@/components/ui/search-bar';
import { StatsCard, CategoryCard } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const categoryIcons: Record<string, React.ReactNode> = {
  'Engineering Books': <BookOpen className="w-5 h-5" />,
  'Calculators': <Calculator className="w-5 h-5" />,
  'Medical Books': <GraduationCap className="w-5 h-5" />,
  'Drawing Instruments': <PenTool className="w-5 h-5" />,
  'Lab Equipment': <FlaskConical className="w-5 h-5" />,
  'Electronics': <Cpu className="w-5 h-5" />,
};

export default function DashboardPage() {
  const router = useRouter();
  const { currentUser, selectedCampus, products, orders, wishlist, environmentalStats } =
    useAppStore();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/buy?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/buy');
    }
  };

  // Campus-scoped products
  const campusProducts = selectedCampus
    ? products.filter((p) => p.institutionId === selectedCampus.id)
    : products;

  const recentProducts = [...campusProducts].reverse().slice(0, 4);
  const recommendedProducts = [...campusProducts]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 4);

  // User real activity counts
  const myOrders = currentUser
    ? orders.filter(
        (o) =>
          o.buyerId === currentUser.id ||
          o.sellerId === currentUser.id ||
          (currentUser.email && o.buyerEmail === currentUser.email)
      )
    : [];

  const myListings = currentUser
    ? products.filter(
        (p) =>
          p.sellerId === currentUser.id ||
          (currentUser.fullName &&
            p.sellerName.toLowerCase() === currentUser.fullName.toLowerCase())
      )
    : [];

  return (
    <div className="space-y-8">
      {/* 1. PERSONALIZED HERO & GREETING CARD */}
      <section className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-soft relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-accent-sage/20 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center text-lg font-bold font-heading border border-primary/20 shrink-0">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  (currentUser?.fullName?.charAt(0) || 'P').toUpperCase()
                )}
              </div>
              <div>
                <Badge variant="primary">Reuse More. Waste Less.</Badge>
                <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight mt-1">
                  {currentUser
                    ? `Welcome back, ${currentUser.fullName.split(' ')[0]}`
                    : 'PunarNova Campus Marketplace'}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-body leading-relaxed">
              Buy, sell, and swap pre-owned textbooks, calculators, stationery, and lab gear with
              verified students{selectedCampus ? ` at ${selectedCampus.name}` : ''}.
            </p>

            <div className="pt-1 max-w-xl">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={handleSearch}
                placeholder="Search textbooks, calculators, engineering gear, ISBN..."
              />
            </div>
          </div>

          {/* Primary Dual CTAs */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <Link href="/buy">
              <Button size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                <span className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Buy Products</span>
                </span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/sell">
              <Button variant="outline" size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                <span className="flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-primary" />
                  <span>Sell Products</span>
                </span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. SUMMARY STATS CARDS (Real Application Data) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="My Orders"
          value={currentUser ? myOrders.length : '—'}
          sublabel={currentUser ? 'Active & completed orders' : 'Sign in to track orders'}
          icon={<ClipboardList className="w-4 h-4" />}
        />
        <StatsCard
          label="My Listings"
          value={currentUser ? myListings.length : '—'}
          sublabel={currentUser ? 'Items listed on campus' : 'Sign in to list items'}
          icon={<Package className="w-4 h-4" />}
        />
        <StatsCard
          label="Wishlist Saved"
          value={wishlist.length}
          sublabel="Saved for later review"
          icon={<Heart className="w-4 h-4" />}
        />
        <StatsCard
          label="CO₂ Avoided"
          value={`${environmentalStats.totalCo2AvoidedKg.toFixed(1)} kg`}
          sublabel={`${environmentalStats.totalItemsReused} verified reuses`}
          icon={<Leaf className="w-4 h-4" />}
        />
      </section>

      {/* 3. PRODUCT CATEGORIES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
              Product Categories
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Browse academic essentials by department and category.
            </p>
          </div>
          <Link
            href="/buy"
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MOCK_CATEGORIES.slice(0, 6).map((cat) => (
            <CategoryCard
              key={cat.id}
              name={cat.name}
              description={cat.description}
              href={`/buy?category=${encodeURIComponent(cat.name)}`}
              icon={categoryIcons[cat.name] || <BookOpen className="w-5 h-5" />}
            />
          ))}
        </div>
      </section>

      {/* 4. RECENTLY LISTED PRODUCTS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
              Recently Listed Products
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Fresh educational materials posted by peers{selectedCampus ? ` at ${selectedCampus.name}` : ''}.
            </p>
          </div>
          <Link
            href="/buy"
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <span>Explore all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recentProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. RECOMMENDED PRODUCTS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
              Recommended Products
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Popular textbooks and instruments with strong peer value.
            </p>
          </div>
          <Link
            href="/exchange"
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Smart Swap</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recommendedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. SUSTAINABILITY IMPACT SECTION */}
      <SustainabilityWidget />

      {/* 7. CAMPUS PROXIMITY MAP */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
            Campus Handover &amp; Proximity
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            Verified campus handover zones for safe student-to-student exchanges.
          </p>
        </div>
        <CampusLocationMap selectedCampus={selectedCampus} />
      </section>
    </div>
  );
}
