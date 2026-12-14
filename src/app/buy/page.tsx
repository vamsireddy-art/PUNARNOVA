'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  SlidersHorizontal,
  Filter,
  ArrowUpDown,
  BookOpen,
  ShieldCheck,
  RotateCcw,
  Repeat,
  X,
  MapPin,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { MOCK_CATEGORIES } from '@/lib/mock-data';
import { ProductCard } from '@/components/product-card';
import { calculateDealScore } from '@/lib/deal-score';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ProductCardSkeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

function BuyMarketplaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { isInitialized, products, selectedCampus, allInstitutions } = useAppStore();

  const defaultCampusId = selectedCampus ? selectedCampus.id : 'all';

  // Initialize from URL parameters
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedCondition, setSelectedCondition] = useState(searchParams.get('cond') || 'all');
  const [selectedDepartment, setSelectedDepartment] = useState(searchParams.get('dept') || 'all');
  const [selectedSemester, setSelectedSemester] = useState(searchParams.get('sem') || 'all');
  const [selectedInstitution, setSelectedInstitution] = useState(
    searchParams.get('campus') || defaultCampusId
  );
  const [dealFilter, setDealFilter] = useState<'all' | 'steal_deals' | 'great_value'>(
    (searchParams.get('deal') as any) || 'all'
  );
  const [exchangeOnly, setExchangeOnly] = useState(searchParams.get('swap') === '1');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified') === '1');
  const [maxPrice, setMaxPrice] = useState<number>(
    Number(searchParams.get('maxPrice')) || 5000
  );
  const [sortBy, setSortBy] = useState<
    'recent' | 'price_asc' | 'price_desc' | 'popular' | 'deal_score'
  >((searchParams.get('sort') as any) || 'deal_score');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  // Sync state when browser Back / Forward changes URL searchParams
  const isFirstRender = useRef(true);
  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || '');
    setSelectedCondition(searchParams.get('cond') || 'all');
    setSelectedDepartment(searchParams.get('dept') || 'all');
    setSelectedSemester(searchParams.get('sem') || 'all');
    const urlCampus = searchParams.get('campus');
    if (urlCampus) {
      setSelectedInstitution(urlCampus);
    }
    setDealFilter((searchParams.get('deal') as any) || 'all');
    setExchangeOnly(searchParams.get('swap') === '1');
    setVerifiedOnly(searchParams.get('verified') === '1');
    setMaxPrice(Number(searchParams.get('maxPrice')) || 5000);
    setSortBy((searchParams.get('sort') as any) || 'deal_score');
  }, [searchParams]);

  // Helper to write current filter state to URL cleanly (removing empty/default params)
  const syncUrlParams = (overrides?: Partial<{
    q: string;
    category: string;
    cond: string;
    dept: string;
    sem: string;
    campus: string;
    deal: string;
    swap: boolean;
    verified: boolean;
    maxPrice: number;
    sort: string;
  }>) => {
    const state = {
      q: searchQuery,
      category: selectedCategory,
      cond: selectedCondition,
      dept: selectedDepartment,
      sem: selectedSemester,
      campus: selectedInstitution,
      deal: dealFilter,
      swap: exchangeOnly,
      verified: verifiedOnly,
      maxPrice,
      sort: sortBy,
      ...overrides,
    };

    const params = new URLSearchParams();
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.category) params.set('category', state.category);
    if (state.cond && state.cond !== 'all') params.set('cond', state.cond);
    if (state.dept && state.dept !== 'all') params.set('dept', state.dept);
    if (state.sem && state.sem !== 'all') params.set('sem', state.sem);
    if (state.campus && state.campus !== defaultCampusId) params.set('campus', state.campus);
    if (state.deal && state.deal !== 'all') params.set('deal', state.deal);
    if (state.swap) params.set('swap', '1');
    if (state.verified) params.set('verified', '1');
    if (state.maxPrice < 5000) params.set('maxPrice', String(state.maxPrice));
    if (state.sort && state.sort !== 'deal_score') params.set('sort', state.sort);

    const qs = params.toString();
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;
    router.replace(targetUrl, { scroll: false });
  };

  // Debounced URL sync for searchQuery
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      syncUrlParams({ q: searchQuery });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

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

        const dealScore = calculateDealScore(
          p.sellingPrice,
          p.originalPrice,
          p.categoryName,
          p.condition,
          products
        );
        if (dealFilter === 'steal_deals' && dealScore.grade !== 'Steal Deal') return false;
        if (
          dealFilter === 'great_value' &&
          dealScore.grade !== 'Steal Deal' &&
          dealScore.grade !== 'Great Value'
        ) {
          return false;
        }

        if (p.status === 'archived' || p.status === 'delisted') return false;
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
          const scoreA = calculateDealScore(
            a.sellingPrice,
            a.originalPrice,
            a.categoryName,
            a.condition,
            products
          ).scoreOutOf100;
          const scoreB = calculateDealScore(
            b.sellingPrice,
            b.originalPrice,
            b.categoryName,
            b.condition,
            products
          ).scoreOutOf100;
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

  // Clear filters WITHOUT silently broadening campus scope
  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedCondition('all');
    setSelectedDepartment('all');
    setSelectedSemester('all');
    setDealFilter('all');
    setExchangeOnly(false);
    setMaxPrice(5000);
    setVerifiedOnly(false);
    setSortBy('deal_score');
    syncUrlParams({
      q: '',
      category: '',
      cond: 'all',
      dept: 'all',
      sem: 'all',
      deal: 'all',
      swap: false,
      verified: false,
      maxPrice: 5000,
      sort: 'deal_score',
    });
  };

  const activeCampusObj =
    selectedInstitution === 'all'
      ? null
      : allInstitutions.find((i) => i.id === selectedInstitution) || selectedCampus;

  // Active filter chips
  const activeChips: { label: string; onRemove: () => void }[] = [];
  if (searchQuery.trim()) {
    activeChips.push({
      label: `Search: "${searchQuery.trim()}"`,
      onRemove: () => {
        setSearchQuery('');
        syncUrlParams({ q: '' });
      },
    });
  }
  if (selectedCategory) {
    activeChips.push({
      label: selectedCategory,
      onRemove: () => {
        setSelectedCategory('');
        syncUrlParams({ category: '' });
      },
    });
  }
  if (selectedDepartment !== 'all') {
    activeChips.push({
      label: `Dept: ${selectedDepartment}`,
      onRemove: () => {
        setSelectedDepartment('all');
        syncUrlParams({ dept: 'all' });
      },
    });
  }
  if (selectedSemester !== 'all') {
    activeChips.push({
      label: `Sem ${selectedSemester}+`,
      onRemove: () => {
        setSelectedSemester('all');
        syncUrlParams({ sem: 'all' });
      },
    });
  }
  if (selectedCondition !== 'all') {
    activeChips.push({
      label: `Condition: ${selectedCondition}`,
      onRemove: () => {
        setSelectedCondition('all');
        syncUrlParams({ cond: 'all' });
      },
    });
  }
  if (dealFilter !== 'all') {
    activeChips.push({
      label: dealFilter === 'steal_deals' ? 'Steal Deals' : 'Great Value',
      onRemove: () => {
        setDealFilter('all');
        syncUrlParams({ deal: 'all' });
      },
    });
  }
  if (exchangeOnly) {
    activeChips.push({
      label: 'Swap Open',
      onRemove: () => {
        setExchangeOnly(false);
        syncUrlParams({ swap: false });
      },
    });
  }
  if (verifiedOnly) {
    activeChips.push({
      label: 'Verified Sellers',
      onRemove: () => {
        setVerifiedOnly(false);
        syncUrlParams({ verified: false });
      },
    });
  }
  if (maxPrice < 5000) {
    activeChips.push({
      label: `Under ₹${maxPrice.toLocaleString('en-IN')}`,
      onRemove: () => {
        setMaxPrice(5000);
        syncUrlParams({ maxPrice: 5000 });
      },
    });
  }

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
          onSubmit={(e) => {
            e.preventDefault();
            syncUrlParams({ q: searchQuery });
          }}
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
              onClick={handleClearFilters}
              className="text-xs text-muted hover:text-primary flex items-center gap-1 font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          </div>

          {/* Campus Scope Selector (My Campus vs All Campuses) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Campus Scope</label>
            <select
              value={selectedInstitution}
              onChange={(e) => {
                setSelectedInstitution(e.target.value);
                syncUrlParams({ campus: e.target.value });
              }}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="all">All Campuses (Nationwide)</option>
              {allInstitutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {selectedCampus?.id === inst.id ? `My Campus: ${inst.name}` : inst.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-heading">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                syncUrlParams({ category: e.target.value });
              }}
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
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                syncUrlParams({ dept: e.target.value });
              }}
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
              onChange={(e) => {
                setSelectedSemester(e.target.value);
                syncUrlParams({ sem: e.target.value });
              }}
              className="w-full text-xs p-2.5 rounded-xl border border-border bg-surface-secondary text-heading focus:outline-none focus:border-primary"
            >
              <option value="all">All Semesters</option>
              <option value="1">Semester 1–2 (First Year)</option>
              <option value="3">Semester 3–4 (Second Year)</option>
              <option value="5">Semester 5–6 (Third Year)</option>
              <option value="7">Semester 7–8 (Final Year)</option>
            </select>
          </div>

          {/* Deal Value */}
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
                    onChange={() => {
                      setDealFilter(item.id as any);
                      syncUrlParams({ deal: item.id });
                    }}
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
                    onChange={() => {
                      setSelectedCondition(cond);
                      syncUrlParams({ cond });
                    }}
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
                onChange={(e) => {
                  setExchangeOnly(e.target.checked);
                  syncUrlParams({ swap: e.target.checked });
                }}
                className="rounded accent-primary w-4 h-4"
              />
              <Repeat className="w-3.5 h-3.5 text-primary" />
              <span>Available for Swap</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-heading">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  syncUrlParams({ verified: e.target.checked });
                }}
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
              onChange={(e) => {
                const val = Number(e.target.value);
                setMaxPrice(val);
                syncUrlParams({ maxPrice: val });
              }}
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
          {/* Controls Bar with Active Campus Scope */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-3.5 rounded-2xl border border-border shadow-soft">
            <div className="flex items-center gap-2.5 flex-wrap text-xs text-muted">
              <span>
                Showing <span className="text-heading font-semibold">{filteredProducts.length}</span>{' '}
                {filteredProducts.length === 1 ? 'listing' : 'listings'}
              </span>
              <Badge variant={activeCampusObj ? 'primary' : 'neutral'}>
                <MapPin className="w-3 h-3" />
                {activeCampusObj ? activeCampusObj.name : 'All Campuses (Nationwide)'}
              </Badge>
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
                  onChange={(e: any) => {
                    setSortBy(e.target.value);
                    syncUrlParams({ sort: e.target.value });
                  }}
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

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary border border-primary/25 text-xs font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs text-muted hover:text-primary font-medium underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Grid / Loading / Empty State */}
          {!isInitialized ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="space-y-3">
              <EmptyState
                icon={<BookOpen className="w-7 h-7" />}
                title="No Listings Match Your Filters"
                description={
                  activeCampusObj
                    ? `No matching listings found at ${activeCampusObj.name}. Try clearing filters or browsing all campuses.`
                    : 'Try widening your price range or clearing search keywords.'
                }
                actionLabel="Clear Filters"
                onAction={handleClearFilters}
              />
              {activeCampusObj && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInstitution('all');
                      syncUrlParams({ campus: 'all' });
                    }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Switch to All Campuses (Nationwide) →
                  </button>
                </div>
              )}
            </div>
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
