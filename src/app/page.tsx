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
  Sparkles,
  ShieldCheck,
  MapPin,
  Scan,
  Users,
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

const QUICK_SUGGESTIONS = [
  'Engineering Books',
  'Scientific Calculator',
  'Medical Books',
  'Drafting Tools',
  'Lab Equipment',
];

export default function DashboardPage() {
  const router = useRouter();
  const { currentUser, selectedCampus, products, orders, wishlist, environmentalStats } =
    useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const isAdmin = currentUser?.role === 'admin';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/buy?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/buy');
    }
  };

  const availableProducts = products.filter((p) => p.status === 'available');
  const campusProducts = selectedCampus
    ? availableProducts.filter((p) => p.institutionId === selectedCampus.id)
    : availableProducts;

  const recentProducts = [...campusProducts].reverse().slice(0, 4);
  const recommendedProducts = [...campusProducts]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 4);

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
    <div className="space-y-10">
      {/* 1. HERO SECTION: Discover. Reuse. Grow. */}
      <section className="animate-fade-in-up bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-soft relative overflow-hidden transition-shadow duration-300 hover:shadow-md">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary-soft blur-3xl pointer-events-none"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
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
                <Badge variant="primary">
                  {currentUser ? `Welcome, ${currentUser.fullName.split(' ')[0]}` : 'Reuse More. Waste Less.'}
                </Badge>
                <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight mt-1">
                  Discover. Reuse. Grow.
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-body leading-relaxed">
              PunarNova connects verified students{selectedCampus ? ` at ${selectedCampus.name}` : ''} to
              buy, sell, and swap second-hand textbooks, calculators, stationery, and lab instruments
              at fair peer prices.
            </p>

            {/* Search Bar + Smart Suggestions */}
            <div className="space-y-2.5 max-w-xl">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={handleSearch}
                placeholder="Search textbooks, calculators, ISBN, department..."
              />
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span className="text-muted font-medium">Popular:</span>
                {QUICK_SUGGESTIONS.map((tag) => (
                  <Link
                    key={tag}
                    href={`/buy?q=${encodeURIComponent(tag)}`}
                    className="px-2.5 py-1 rounded-full bg-surface-secondary hover:bg-primary hover:text-primary-foreground text-heading border border-border transition-colors font-medium"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Actions: Admin Controls vs Student Buy / Sell / Swap */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            {isAdmin ? (
              <>
                <Link href="/listings">
                  <Button size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                    <span className="flex items-center gap-2">
                      <Package className="w-4 h-4" />
                      <span>All Listings</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/orders">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                    <span className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-primary" />
                      <span>Customer Orders</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/admin/customers">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary" />
                      <span>Customers</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </>
            ) : (
              <>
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
                <Link href="/exchange">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto lg:w-52 justify-between">
                    <span className="flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-primary" />
                      <span>Smart Swap</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 2. REAL-TIME SUMMARY CARDS */}
      <section className="animate-fade-in-up animate-delay-1 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isAdmin ? (
          <>
            <StatsCard
              label="Active Listings"
              value={availableProducts.length}
              sublabel={`Total: ${products.length} listings`}
              icon={<Package className="w-4 h-4" />}
            />
            <StatsCard
              label="Customer Orders"
              value={orders.length}
              sublabel="Across all users"
              icon={<ClipboardList className="w-4 h-4" />}
            />
            <StatsCard
              label="Sold / Removed"
              value={products.filter((p) => p.status !== 'available').length}
              sublabel="No longer active"
              icon={<ShieldCheck className="w-4 h-4" />}
            />
            <StatsCard
              label="CO₂ Avoided"
              value={`${environmentalStats.totalCo2AvoidedKg.toFixed(1)} kg`}
              sublabel={`${environmentalStats.totalItemsReused} verified reuses`}
              icon={<Leaf className="w-4 h-4" />}
            />
          </>
        ) : (
          <>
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
          </>
        )}
      </section>

      {!isAdmin && (
        <>
          {/* 3. FEATURED ACADEMIC CATEGORIES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
              Featured Academic Categories
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Browse verified study resources by department and category.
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

      {/* 6. HOW PUNARNOVA WORKS & AI-POWERED SELLING */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-6 shadow-soft space-y-5">
          <div>
            <Badge variant="sage">How PunarNova Works</Badge>
            <h2 className="text-xl font-semibold font-heading text-heading mt-2">
              Trusted Student-to-Student Exchange in 3 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                step: '01',
                title: 'Verify Campus ID',
                desc: 'Sign up with email OTP and verify your student ID card for trusted peer access.',
                icon: ShieldCheck,
              },
              {
                step: '02',
                title: 'AI Smart Listing',
                desc: 'Scan book covers or ISBNs and get an estimated resale price range in seconds.',
                icon: Scan,
              },
              {
                step: '03',
                title: 'Safe Handover',
                desc: 'Meet at institution-approved campus spots like the Central Library or Security Gate.',
                icon: MapPin,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-4 rounded-xl bg-surface-secondary/70 border border-border space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary">{item.step}</span>
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold text-heading font-heading">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI-Powered Selling Highlight */}
        <div className="bg-surface border border-border rounded-2xl p-6 shadow-soft flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold font-heading text-heading">
              AI-Powered Selling
            </h2>
            <p className="text-xs sm:text-sm text-body leading-relaxed">
              Upload a photo of your textbook or enter its ISBN. Our scanner extracts title, author,
              and edition, while our ML valuation engine suggests a fair resale price range.
            </p>
          </div>
          <Link href="/sell">
            <Button className="w-full justify-between">
              <span>Start Smart Listing</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>
        </>
      )}

      {/* 7. ENVIRONMENTAL IMPACT DASHBOARD */}
      <div className="animate-fade-in-up animate-delay-2">
        <SustainabilityWidget />
      </div>

      {/* 8. OPENSTREETMAP CAMPUS CONNECT */}
      {!isAdmin && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold font-heading text-heading">
              Campus Handover &amp; Proximity
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Approved campus handover zones for safe, private student exchanges.
            </p>
          </div>
          <CampusLocationMap selectedCampus={selectedCampus} />
        </section>
      )}
    </div>
  );
}
