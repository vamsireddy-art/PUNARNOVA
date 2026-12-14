'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  Repeat, 
  ArrowRightLeft, 
  Sparkles, 
  BookOpen, 
  CheckCircle2, 
  MapPin, 
  Plus, 
  MessageSquare,
  ShieldCheck,
  Search,
  Zap,
  Building,
  Check,
  X,
  Star
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { findTopSwapMatches } from '@/lib/swap-matcher';
import { ProductExchange, Product } from '@/types';
import { ChatModal } from '@/components/chat-modal';

export default function ExchangeMarketplacePage() {
  const { products, currentUser, exchanges, proposeExchange, updateExchangeStatus, rateExchange, allInstitutions, selectedCampus } = useAppStore();
  const exchangeableProducts = products.filter((p) => p.isExchangeAvailable && p.status === 'available');

  const [searchQuery, setSearchQuery] = useState('');
  const [campusScope, setCampusScope] = useState<'my_campus' | 'all_campuses'>(
    selectedCampus ? 'my_campus' : 'all_campuses'
  );
  const [selectedTargetProduct, setSelectedTargetProduct] = useState<Product | null>(null);
  const [selectedOfferedProductId, setSelectedOfferedProductId] = useState<string>('custom');
  const [myOfferedProductTitle, setMyOfferedProductTitle] = useState('');
  const [chatProduct, setChatProduct] = useState<Product | null>(null);

  const mySwapListings = useMemo(
    () =>
      currentUser
        ? products.filter((p) => p.sellerId === currentUser.id && p.status === 'available')
        : [],
    [products, currentUser]
  );
  const [exchangeNote, setExchangeNote] = useState('');
  const [handoverSpot, setHandoverSpot] = useState('Central Library Foyer');
  const [isSuccess, setIsSuccess] = useState(false);

  // Filter exchanges relevant to logged in user or general demo
  const userExchanges = currentUser
    ? exchanges.filter((e) => e.requesterId === currentUser.id || e.ownerId === currentUser.id)
    : exchanges;

  // Filter products matching campus scope & search
  const filteredProducts = useMemo(() => {
    return exchangeableProducts.filter((p) => {
      if (campusScope === 'my_campus' && selectedCampus && p.institutionId !== selectedCampus.id) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.author && p.author.toLowerCase().includes(q)) ||
        (p.exchangeWantedNotes && p.exchangeWantedNotes.toLowerCase().includes(q))
      );
    });
  }, [exchangeableProducts, searchQuery, campusScope, selectedCampus]);

  // Smart Swap Compatibility Engine: Multi-factor scoring across category, condition, value parity & wanted notes
  const smartMatches = useMemo(() => {
    const scopePool =
      campusScope === 'my_campus' && selectedCampus
        ? exchangeableProducts.filter((p) => p.institutionId === selectedCampus.id)
        : exchangeableProducts;
    return findTopSwapMatches(scopePool, 4);
  }, [exchangeableProducts, campusScope, selectedCampus]);

  const handleProposeSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetProduct || !myOfferedProductTitle.trim()) return;

    const chosenProduct =
      selectedOfferedProductId !== 'custom'
        ? mySwapListings.find((p) => p.id === selectedOfferedProductId)
        : undefined;

    proposeExchange({
      requesterId: currentUser?.id || 'guest',
      requesterName: currentUser?.fullName || 'Student',
      requesterCampus: currentUser?.institutionName || selectedCampus?.name || 'Campus Partner',
      offeredProduct: chosenProduct || {
        id: selectedTargetProduct.id,
        sellerId: currentUser?.id || 'guest',
        sellerName: currentUser?.fullName || 'Student',
        sellerVerificationStatus: currentUser?.verificationStatus || 'not_verified',
        institutionId: currentUser?.institutionId || 'inst-aditya',
        institutionName: currentUser?.institutionName || 'Aditya University',
        categoryId: 'cat-exchange',
        categoryName: 'Books & Coursework',
        title: myOfferedProductTitle.trim(),
        description: exchangeNote,
        brand: 'Academic',
        condition: 'Good',
        originalPrice: 600,
        sellingPrice: 0,
        images: [],
        status: 'available',
        isNegotiable: false,
        isExchangeAvailable: true,
        deliveryAvailable: false,
        viewCount: 0,
        wishlistCount: 0,
        createdAt: new Date().toISOString(),
      },
      targetProduct: selectedTargetProduct,
      ownerId: selectedTargetProduct.sellerId,
      ownerName: selectedTargetProduct.sellerName,
      ownerCampus: selectedTargetProduct.institutionName,
      notes: exchangeNote || 'Direct book exchange proposed',
      handoverSpot,
    });

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setSelectedTargetProduct(null);
      setMyOfferedProductTitle('');
      setExchangeNote('');
    }, 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-surface text-heading rounded-2xl p-6 sm:p-8 border border-border shadow-soft flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-accent-sage/20 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-2.5 max-w-xl relative z-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold border border-primary/20">
            <Repeat className="w-3.5 h-3.5" />
            <span>Campus Barter System</span>
          </div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading tracking-tight text-heading">
            Peer Textbook &amp; Material Swaps
          </h1>
          <p className="text-xs sm:text-sm text-body leading-relaxed">
            Need a course reference for next semester? Swap with peers on your campus for <strong className="text-primary">₹0 cash exchange</strong>. Save money and keep educational resources circulating.
          </p>
        </div>

        <div className="bg-surface-secondary border border-border p-4 rounded-xl text-xs space-y-2 shrink-0 max-w-xs relative z-10">
          <p className="font-semibold text-heading flex items-center">
            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-primary" />
            Student Barter Protocol
          </p>
          <ul className="space-y-1.5 text-body text-[11px] list-disc pl-4">
            <li>Select an item marked &quot;Open for Swap&quot;</li>
            <li>Offer your previous semester material</li>
            <li>Meet at official Campus Safe Handover spots</li>
            <li>Both students earn sustainability points</li>
          </ul>
        </div>
      </div>

      {/* Smart Swap Recommendations */}
      {smartMatches.length > 0 && (
        <section className="p-6 bg-surface border border-border rounded-2xl space-y-4 shadow-xs">
          <div className="flex items-center space-x-2 text-heading font-black text-sm">
            <Zap className="w-4 h-4 text-primary" />
            <h2>Recommended Peer Exchange Pairings</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {smartMatches.map((pair, idx) => (
              <div key={idx} className="p-4 bg-surface-secondary rounded-xl border border-border shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border gap-2">
                  <span className="font-bold text-heading">{pair.reason}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-primary-soft text-primary border border-primary/25 shrink-0">
                    {pair.matchScore}% Match
                  </span>
                </div>

                {/* Transparent Scoring Breakdown */}
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                    Wanted: <strong className="text-heading">{pair.breakdown.wantedMatchScore}/40</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                    Value Parity: <strong className="text-heading">{pair.breakdown.valueParityScore}/25</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                    Category: <strong className="text-heading">{pair.breakdown.categoryScore}/15</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                    Condition: <strong className="text-heading">{pair.breakdown.conditionScore}/10</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                    Campus: <strong className="text-heading">{pair.breakdown.campusBonus}/10</strong>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex-1 p-3 bg-surface rounded-xl border border-border">
                    <span className="text-[10px] text-muted block font-bold">{pair.itemA.sellerName} has:</span>
                    <p className="font-bold text-heading line-clamp-1">{pair.itemA.title}</p>
                    <span className="text-[10px] text-muted">{pair.itemA.institutionName.split(' ')[0]}</span>
                  </div>

                  <ArrowRightLeft className="w-4 h-4 text-primary shrink-0" />

                  <div className="flex-1 p-3 bg-surface rounded-xl border border-border">
                    <span className="text-[10px] text-muted block font-bold">{pair.itemB.sellerName} has:</span>
                    <p className="font-bold text-heading line-clamp-1">{pair.itemB.title}</p>
                    <span className="text-[10px] text-muted">{pair.itemB.institutionName.split(' ')[0]}</span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedTargetProduct(pair.itemB)}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black transition-colors flex items-center justify-center space-x-1 shadow-xs"
                >
                  <span>Propose Exchange</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Proposals Section */}
      {userExchanges.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-black text-heading flex items-center">
            <ArrowRightLeft className="w-4 h-4 mr-2 text-primary" />
            Your Exchange Proposals & Agreements ({userExchanges.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userExchanges.map((ex) => (
              <div key={ex.id} className="p-5 bg-surface rounded-2xl border border-border shadow-xs space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div>
                    <span className="font-bold text-heading">{ex.requesterName}</span>
                    <span className="text-muted"> ➔ </span>
                    <span className="font-bold text-heading">{ex.ownerName}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                    ex.status === 'completed'
                      ? 'bg-primary-soft text-primary border border-primary/25'
                      : ex.status === 'accepted'
                      ? 'bg-emerald-100 text-primary'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {ex.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div className="p-3 bg-surface-secondary rounded-xl">
                    <span className="text-[10px] text-muted block font-bold mb-1">Offered Item:</span>
                    <p className="font-bold text-heading line-clamp-2">{ex.offeredProduct.title}</p>
                  </div>

                  <div className="p-3 bg-primary-soft rounded-xl border border-primary/25">
                    <span className="text-[10px] text-primary block font-bold mb-1">Requested Item:</span>
                    <p className="font-bold text-heading line-clamp-2">{ex.targetProduct.title}</p>
                  </div>
                </div>

                {ex.handoverSpot && (
                  <p className="text-[11px] text-primary bg-primary-soft p-2.5 rounded-xl border border-primary/25 flex items-center font-medium">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-primary shrink-0" />
                    <span>Safe Campus Handover: <strong>{ex.handoverSpot}</strong></span>
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  {ex.status === 'proposed' && (
                    <>
                      {currentUser?.id === ex.ownerId ? (
                        <>
                          <button
                            onClick={() => updateExchangeStatus(ex.id, 'declined')}
                            className="px-3 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold rounded-xl transition"
                          >
                            Decline
                          </button>
                          <button
                            onClick={() => updateExchangeStatus(ex.id, 'accepted')}
                            className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground font-bold rounded-xl transition shadow-xs"
                          >
                            Accept Swap
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl mr-auto">
                            Waiting for {ex.ownerName} to review & accept
                          </span>
                          <button
                            onClick={() => updateExchangeStatus(ex.id, 'cancelled')}
                            className="px-3 py-2 border border-border text-muted hover:text-rose-600 hover:border-rose-200 font-semibold rounded-xl transition"
                          >
                            Cancel Request
                          </button>
                        </>
                      )}
                    </>
                  )}
                  {ex.status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setChatProduct(ex.targetProduct)}
                        className="px-3.5 py-2 border border-primary/30 bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground font-bold rounded-xl transition flex items-center space-x-1.5 mr-auto"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>
                          Contact {currentUser?.id === ex.ownerId ? ex.requesterName : ex.ownerName}
                        </span>
                      </button>
                      <button
                        onClick={() => updateExchangeStatus(ex.id, 'cancelled')}
                        className="px-3 py-2 border border-border text-muted hover:text-rose-600 font-semibold rounded-xl transition"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => updateExchangeStatus(ex.id, 'completed')}
                        className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground font-bold rounded-xl transition flex items-center space-x-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm Completed Handover</span>
                      </button>
                    </>
                  )}
                  {ex.status === 'completed' && (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
                      <span className="text-primary font-bold text-xs flex items-center">
                        <CheckCircle2 className="w-4 h-4 mr-1 text-primary" />
                        Completed & Recorded in Environmental Ledger
                      </span>
                      <div className="flex items-center gap-1" aria-label="Rate this exchange">
                        <span className="text-[11px] text-muted mr-1">
                          {ex.rating ? 'Your Rating:' : 'Rate Swap:'}
                        </span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => rateExchange(ex.id, star)}
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                            className="p-0.5 hover:scale-110 transition"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                (ex.rating || 0) >= star
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {(ex.status === 'cancelled' || ex.status === 'declined') && (
                    <span className="text-xs font-semibold text-muted">
                      Exchange {ex.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Available Products for Exchange */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-heading">
              {campusScope === 'my_campus' && selectedCampus
                ? `Swap Items at ${selectedCampus.name} (${filteredProducts.length})`
                : `All Campuses Open for Barter (${filteredProducts.length})`}
            </h2>
            <p className="text-xs text-muted">
              Sellers who are ready to accept peer textbook swaps instead of cash.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {selectedCampus && (
              <div className="inline-flex rounded-xl border border-border bg-surface p-1 text-xs font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => setCampusScope('my_campus')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    campusScope === 'my_campus'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-body hover:text-heading'
                  }`}
                >
                  My Campus
                </button>
                <button
                  type="button"
                  onClick={() => setCampusScope('all_campuses')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    campusScope === 'all_campuses'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-body hover:text-heading'
                  }`}
                >
                  All Campuses
                </button>
              </div>
            )}

            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search by book title, author, subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-border bg-surface text-heading focus:outline-none focus:border-primary"
              />
              <Search className="w-4 h-4 text-muted absolute left-3 top-3" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((p) => (
            <div key={p.id} className="bg-surface rounded-3xl border border-border overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-elevated transition">
              <div>
                <div className="relative aspect-[4/3] bg-surface-secondary overflow-hidden">
                  <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3 bg-surface/90 backdrop-blur-sm text-primary text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm flex items-center space-x-1 border border-border">
                    <Repeat className="w-3 h-3 text-primary" />
                    <span>Open for Swap</span>
                  </div>
                </div>

                <div className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="font-bold text-primary">{p.categoryName}</span>
                    <span className="flex items-center font-medium">
                      <MapPin className="w-3 h-3 mr-0.5 text-muted" />
                      {p.institutionName.split(' ')[0]}
                    </span>
                  </div>

                  <h3 className="font-black text-heading text-sm line-clamp-2 leading-snug">{p.title}</h3>

                  {p.exchangeWantedNotes && (
                    <div className="p-2.5 bg-primary-soft border border-primary/25 rounded-xl text-[11px] text-primary">
                      <span className="font-bold block">Wants in exchange:</span>
                      <p className="line-clamp-2 mt-0.5">{p.exchangeWantedNotes}</p>
                    </div>
                  )}

                  <p className="text-[11px] text-muted flex items-center pt-1">
                    <span>Seller: <strong className="text-heading">{p.sellerName}</strong></span>
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  onClick={() => setSelectedTargetProduct(p)}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 shadow-soft"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Propose Exchange Offer</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Propose Swap Modal */}
      {selectedTargetProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/75 backdrop-blur-sm">
          <div className="bg-surface rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-navy-900 text-base">
                Propose Educational Item Swap
              </h3>
              <button onClick={() => setSelectedTargetProduct(null)} className="p-1 text-muted hover:text-body">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted">
              Swap with <strong>{selectedTargetProduct.sellerName}</strong> ({selectedTargetProduct.institutionName}) for "{selectedTargetProduct.title}".
            </p>

            {isSuccess ? (
              <div className="p-6 text-center text-xs space-y-2">
                <CheckCircle2 className="w-12 h-12 text-brand-green mx-auto" />
                <p className="font-bold text-navy-900 text-sm">Swap Proposal Sent!</p>
                <p className="text-muted">The peer seller has been notified to review your barter terms.</p>
              </div>
            ) : (
              <form onSubmit={handleProposeSwap} className="space-y-4 text-xs">
                {mySwapListings.length > 0 && (
                  <div>
                    <label className="block font-bold text-body mb-1">
                      Select one of your listed items (optional)
                    </label>
                    <select
                      value={selectedOfferedProductId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedOfferedProductId(val);
                        const found = mySwapListings.find((item) => item.id === val);
                        if (found) setMyOfferedProductTitle(found.title);
                      }}
                      className="w-full p-2.5 rounded-xl border border-border bg-surface text-heading"
                    >
                      <option value="custom">Enter a custom item below</option>
                      {mySwapListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} (₹{item.sellingPrice})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-bold text-body mb-1">
                    What textbook / gear are you offering?
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Higher Engineering Mathematics or Lab Kit"
                    value={myOfferedProductTitle}
                    onChange={(e) => {
                      setMyOfferedProductTitle(e.target.value);
                      if (selectedOfferedProductId !== 'custom') setSelectedOfferedProductId('custom');
                    }}
                    className="w-full p-2.5 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block font-bold text-body mb-1">
                    Preferred Official Campus Handover Zone
                  </label>
                  <select
                    value={handoverSpot}
                    onChange={(e) => setHandoverSpot(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border bg-surface"
                  >
                    <option value="Central Library Foyer">Central Library Foyer (Reading Hall entrance)</option>
                    <option value="Student Activity Center (SAC)">Student Activity Center (SAC)</option>
                    <option value="Main Campus Security Gate Desk">Main Campus Security Gate Desk</option>
                    <option value="Department Foyer">Department Foyer</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-body mb-1">
                    Message to Peer
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Book is in excellent shape, clean pages. Can meet tomorrow afternoon..."
                    value={exchangeNote}
                    onChange={(e) => setExchangeNote(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTargetProduct(null)}
                    className="px-4 py-2 border border-border text-body rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-brand-green hover:bg-emerald-600 text-white font-bold rounded-xl transition shadow-soft"
                  >
                    Send Swap Proposal
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {chatProduct && (
        <ChatModal
          product={chatProduct}
          isOpen={Boolean(chatProduct)}
          onClose={() => setChatProduct(null)}
        />
      )}
    </div>
  );
}
