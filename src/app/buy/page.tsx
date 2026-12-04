'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  SlidersHorizontal,
  Filter,
  ArrowUpDown,
  BookOpen,
  ShieldCheck,
  RotateCcw,
  Repeat,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { MOCK_CATEGORIES } from '@/lib/mock-data';
import { ProductCard } from '@/components/product-card';
import { calculateDealScore } from '@/lib/deal-score';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ProductCardSkeleton } from '@/components/ui/skeleton';

function BuyMarketplaceContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const initialQuery = searchParams.get('q') || '';

  const { isInitialized, products, selectedCampus, allInstitutions } = useAppStore();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');
  const [selectedInstitution, setSelectedInstitution] = useState<string>(
    selectedCampus ? selectedCampus.id : 'all'
  );
  const [dealFilter, setDealFilter] = useState<'all' | 'steal_deals' | 'great_value'>('all');
  const [exchangeOnly, setExchangeOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [sortBy, setSortBy] = useState<'recent' | 'price_asc' | 'price_desc' | 'popular' | 'deal_score'>('deal_score');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          const matches =
            p.title.toLowerCase().includes(query) ||
            p.author?.toLowerCase().includes(query) ||
            p.isbn?.toLowerCase().includes(query) ||
            p.subject?.toLowerCase().includes(query) ||
            p.brand?.toLowerCase().includes(query) ||
            p.categoryName.toLowerCase().includes(query);
          if (!matches) return false;
        }

        if (selectedCategory && p.categoryName !== selectedCategory) return false;
        if (selectedCondition !== 'all' && p.condition !== selectedCondition) return false;
        if (
          selectedDepartment !== 'all' &&
          (!p.subject || !p.subject.toLowerCase().includes(selectedDepartment.toLowerCase()))
        ) {
          return false;
        }
        if (
          selectedSemester !== 'all' &&
          (!p.semester || !p.semester.toLowerCase().includes(selectedSemester.toLowerCase()))
        ) {
          return false;
        }
        if (selectedInstitution !== 'all' && p.institutionId !== selectedInstitution) return false;

        const dealScore =
          p.dealScore ||
          calculateDealScore(p.sellingPrice, p.originalPrice, p.categoryName, p.condition, products);
        if (dealFilter === 'steal_deals' && dealScore.grade !== 'Steal Deal') return false;
        if (
          dealFilter === 'great_value' &&
          dealScore.grade !== 'Steal Deal' &&
          dealScore.grade !== 'Great Value'
        ) {
          return false;
        }

        if (exchangeOnly && !p.isExchangeAvailable) return false;
        if (p.sellingPrice > maxPrice) return false;
        if (verifiedOnly && p.sellerVerificationStatus !== 'verified') return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.sellingPrice - b.sellingPrice;
        if (sortBy === 'price_desc') return b.sellingPrice - a.sellingPrice;
        if (sortBy === 'popular') return b.viewCount - a.viewCount;
        if (sortBy === 'deal_score') {
          const scoreA =
            a.dealScore?.scoreOutOf100 ||
            calculateDealScore(a.sellingPrice, a.originalPrice, a.categoryName, a.condition, products)
              .scoreOutOf100;
          const scoreB =
            b.dealScore?.scoreOutOf100 ||
            calculateDealScore(b.sellingPrice, b.originalPrice, b.categoryName, b.condition, products)
              .scoreOutOf100;
          return scoreB - scoreA;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedCondition,
    selectedDepartment,
    selectedSemester,
    selectedInstitution,
    dealFilter,
    exchangeOnly,
    maxPrice,
    verifiedOnly,
    sortBy,
  ]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedCondition('all');
    setSelectedDepartment('all');
    setSelectedSemester('all');
    setSelectedInstitution('all');
    setDealFilter('all');
    setExchangeOnly(false);
    setMaxPrice(5000);
    setVerifiedOnly(false);
    setSortBy('deal_score');
  };

  const paginatedProducts = filteredProducts.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            Explore Marketplace
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Peer-verified textbooks, calculators, stationery &amp; electronics with transparent ₹20 platform fee.
          </p>
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onSubmit={(e) => e.preventDefault()}
          placeholder="Search title, ISBN, author, calculator..."
          className="md:w-96"
        />
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Panel */}
        <aside
          className={`${
            showMobileFilters ? 'block' : 'hidden'
          } lg:block space-y-5 bg-surface p-5 rounded-2xl border border-border shadow-soft h-fit`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <span className="font-semibold text-heading text-sm flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-primary" />
              <span>Filters</span>
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-muted hover:text-primary flex items-center gap-1 font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Campus Institution */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Campus Institution</label>
            <select
              value={selectedInstitution}
              onChange={(e) => setSelectedInstitution(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="all">All Campuses Nationwide</option>
              {allInstitutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="">All Categories</option>
              {MOCK_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Department / Subject */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Department / Subject</label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="all">All Departments</option>
              <option value="Computer Science">Computer Science / IT</option>
              <option value="Engineering">Engineering &amp; Mechanics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Medical">Medical &amp; Anatomy</option>
              <option value="Physics">Physics &amp; Electronics</option>
              <option value="Chemistry">Chemistry &amp; Lab</option>
            </select>
          </div>

          {/* Semester */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Semester</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="all">All Semesters</option>
              <option value="1">Semester 1–2 (First Year)</option>
              <option value="3">Semester 3–4 (Second Year)</option>
              <option value="5">Semester 5–6 (Third Year)</option>
              <option value="7">Semester 7–8 (Final Year)</option>
            </select>
          </div>

          {/* Value Rating */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-heading">Deal Value</label>
            <div className="space-y-1.5 text-xs text-body">
              {[
                { id: 'all', label: 'All Listings' },
                { id: 'steal_deals', label: 'Steal Deals (>45% off)' },
                { id: 'great_value', label: 'Great Value & Steals' },
              ].map((item) => (
                <label key={item.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="dealFilter"
                    checked={dealFilter === item.id}
                    onChange={() => setDealFilter(item.id as any)}
                    className="accent-primary"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Condition */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-heading">Condition</label>
            <div className="space-y-1.5 text-xs text-body">
              {['all', 'Like New', 'Excellent', 'Good', 'Fair', 'Needs Repair'].map((cond) => (
                <label key={cond} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="condition"
                    checked={selectedCondition === cond}
                    onChange={() => setSelectedCondition(cond)}
                    className="accent-primary"
                  />
                  <span>{cond === 'all' ? 'All Conditions' : cond}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="pt-3 border-t border-border space-y-2.5">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-heading">
              <input
                type="checkbox"
                checked={exchangeOnly}
                onChange={(e) => setExchangeOnly(e.target.checked)}
                className="rounded accent-primary w-4 h-4"
              />
              <Repeat className="w-3.5 h-3.5 text-primary" />
              <span>Available for Swap</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-heading">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded accent-primary w-4 h-4"
              />
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Verified Sellers Only</span>
            </label>
          </div>

          {/* Price Range */}
          <div className="pt-3 border-t border-border">
            <div className="flex justify-between text-xs font-semibold text-heading mb-1.5">
              <span>Max Price</span>
              <span className="text-primary">₹{maxPrice.toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min="100"
              max="5000"
              step="50"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted mt-1">
              <span>₹100</span>
              <span>₹5,000</span>
            </div>
          </div>
        </aside>

        {/* Product Results Column */}
        <div className="lg:col-span-3 space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-3.5 rounded-2xl border border-border shadow-soft">
            <div className="text-xs text-muted">
              Showing <span className="text-heading font-semibold">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'listing' : 'listings'}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                className="lg:hidden px-3 py-1.5 rounded-xl border border-border bg-surface-secondary text-xs font-semibold text-heading flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                <span>{showMobileFilters ? 'Hide Filters' : 'Filters'}</span>
              </button>

              <div className="flex items-center gap-1.5 text-xs text-muted">
                <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline font-medium">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="bg-surface-secondary border border-border text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-primary text-heading"
                >
                  <option value="deal_score">Best Relevance &amp; Deal</option>
                  <option value="recent">Newest Listed</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="popular">Most Viewed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Grid / Loading / Empty State */}
          {!isInitialized ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-7 h-7" />}
              title="No Listings Match Your Filters"
              description="Try widening your price range, clearing search keywords, or browsing all campuses."
              actionLabel="Reset All Filters"
              onAction={handleResetFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 9)}
                    className="px-6 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-sm font-semibold text-heading transition-colors"
                  >
                    Load More ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BuyMarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 py-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      }
    >
      <BuyMarketplaceContent />
    </Suspense>
  );
}
