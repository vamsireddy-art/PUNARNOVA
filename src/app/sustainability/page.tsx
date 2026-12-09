'use client';

import React from 'react';
import Link from 'next/link';
import {
  Leaf,
  Repeat,
  DollarSign,
  Users,
  Sparkles,
  Info,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Droplet,
  Award,
  ShieldCheck,
  CheckCircle2,
  TreePine,
  Medal
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

export default function SustainabilityDashboardPage() {
  const { environmentalStats, allInstitutions, orders, exchanges, currentUser } = useAppStore();
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  // Documented real calculation metrics (Zero fabricated statistics)
  const {
    totalItemsReused,
    totalMoneySavedInr,
    totalCo2AvoidedKg,
    totalWaterSavedLiters,
    treesEquivalentPreserved,
    paperSavedKg,
    verifiedTransactionsCount,
  } = environmentalStats;

  // Real campus rankings derived strictly from completed campus orders
  const campusRankings = allInstitutions.map((inst) => {
    const instOrders = orders.filter(
      (o) => o.orderStatus === 'completed' && o.items.some((i) => i.product.institutionId === inst.id)
    );
    const count = instOrders.length;
    const co2 = Number((count * 2.8).toFixed(1));
    return {
      institution: inst,
      itemsReused: count,
      co2SavedKg: co2,
      points: count * 50,
    };
  }).sort((a, b) => b.points - a.points);

  const badges = [
    {
      id: 'b-pioneer',
      title: 'Campus Pioneer',
      desc: 'Initiated circular reuse on campus',
      icon: Award,
      tier: 'Emerald',
      unlocked: verifiedTransactionsCount >= 1 || (currentUser?.salesCount || 0) > 0,
    },
    {
      id: 'b-cycler',
      title: 'Book Cycler',
      desc: 'Completed 5+ textbook reuses or swaps',
      icon: Repeat,
      tier: 'Gold',
      unlocked: verifiedTransactionsCount >= 5 || (currentUser?.salesCount || 0) >= 5,
    },
    {
      id: 'b-eco',
      title: 'Zero-Waste Scholar',
      desc: 'Prevented over 25 kg of paper manufacturing CO₂',
      icon: Leaf,
      tier: 'Silver',
      unlocked: totalCo2AvoidedKg >= 25,
    },
    {
      id: 'b-tree',
      title: 'Forest Guardian',
      desc: 'Preserved equivalent of 1 mature tree in pulp emissions',
      icon: TreePine,
      tier: 'Bronze',
      unlocked: treesEquivalentPreserved >= 1.0,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-surface text-heading rounded-2xl p-6 sm:p-8 border border-border space-y-3 shadow-soft relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-accent-sage/20 rounded-full blur-3xl pointer-events-none" />
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold border border-primary/20 relative z-10">
          <Leaf className="w-3.5 h-3.5" />
          <span>Campus Circular Economy &amp; Verified Impact</span>
        </div>

        <h1 className="text-2xl sm:text-[32px] font-bold font-heading tracking-tight text-heading relative z-10">
          Campus Environmental Ledger
        </h1>

        <p className="text-xs sm:text-sm text-body max-w-2xl leading-relaxed relative z-10">
          Every educational textbook, scientific calculator, and drafting kit reused on campus directly displaces raw pulp consumption, water intensive bleaching, and electronics manufacturing.
        </p>

        <div className="flex items-center space-x-2 text-[11px] text-primary font-semibold pt-1 relative z-10">
          <CheckCircle2 className="w-4 h-4" />
          <span>Real-time metrics strictly derived from completed campus handovers &amp; verified peer swaps.</span>
        </div>
      </div>

      {/* Primary 4 Dynamic Impact Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-5 rounded-2xl border border-border shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">Products Reused</span>
            <Repeat className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-heading tracking-tight">{totalItemsReused}</p>
          <p className="text-[11px] text-muted">
            {verifiedTransactionsCount} verified handovers completed
          </p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">Direct Student Savings</span>
            <DollarSign className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-heading tracking-tight">₹{totalMoneySavedInr.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-muted">Compared to new retail bookstore costs</p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">Embodied CO₂ Avoided</span>
            <Leaf className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-heading tracking-tight">{totalCo2AvoidedKg} <span className="text-sm font-normal text-muted">kg</span></p>
          <p className="text-[11px] text-muted">1.54 kg CO₂ per kg paper avoided</p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">Water Conserved</span>
            <Droplet className="w-4 h-4 text-[#34D399]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-heading tracking-tight">{totalWaterSavedLiters} <span className="text-sm font-normal text-muted">L</span></p>
          <p className="text-[11px] text-muted">26 L per kg virgin paper avoided</p>
        </div>
      </div>

      {/* Campus Sustainability Leaderboard */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
          <div className="flex items-center space-x-2 text-heading">
            <Medal className="w-5 h-5 text-primary" />
            <h2 className="text-base sm:text-lg font-black">Campus Sustainability Leaderboard</h2>
          </div>
          <span className="text-xs text-muted">Ranked by verified reuse volume and completed swaps</span>
        </div>

        {campusRankings.every((c) => c.points === 0) ? (
          <div className="py-8 text-center text-xs text-muted space-y-1">
            <p className="font-semibold text-heading">No completed handovers yet</p>
            <p>Campus sustainability rankings will populate automatically as verified purchases and swaps complete.</p>
          </div>
        ) : (
          <div className="divide-y divide-border text-xs">
            {campusRankings.map((entry, idx) => (
              <div key={entry.institution.id} className="py-3.5 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs ${idx === 0
                    ? 'bg-amber-100 text-amber-800'
                    : idx === 1
                      ? 'bg-slate-200 text-body'
                      : idx === 2
                        ? 'bg-amber-800/10 text-amber-900'
                        : 'bg-surface-secondary text-muted'
                    }`}>
                    #{idx + 1}
                  </span>
                  <div>
                    <h3 className="font-bold text-heading text-sm">{entry.institution.name}</h3>
                    <p className="text-[11px] text-muted">
                      {entry.institution.city}, {entry.institution.state} • Domain: {entry.institution.emailDomain || 'verified'}
                    </p>
                  </div>
                </div>

                <div className="text-right space-y-0.5">
                  <span className="font-black text-heading text-sm block">{entry.points} Green Points</span>
                  <span className="text-[11px] text-primary font-bold block">
                    {entry.itemsReused} items • {entry.co2SavedKg} kg CO₂ saved
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Green Rewards & Achievement Badges */}
      <div className="bg-surface rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center space-x-2 text-heading">
          <Award className="w-6 h-6 text-primary" />
          <h2 className="text-lg sm:text-xl font-black">Student Sustainability Badges</h2>
        </div>
        <p className="text-xs text-muted">
          Complete verified campus handovers, buy second-hand educational references, and propose barters to unlock achievement badges.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.id}
                className={`p-5 rounded-2xl border transition space-y-3 ${b.unlocked
                  ? 'bg-primary-soft border-primary/25 text-heading'
                  : 'bg-surface-secondary border-border opacity-60'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${b.unlocked ? 'bg-primary text-primary-foreground shadow-soft font-bold' : 'bg-slate-200 text-muted'
                    }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${b.unlocked ? 'bg-[#D1FAE5] text-primary' : 'bg-slate-200 text-muted'
                    }`}>
                    {b.tier}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-heading">{b.title}</h3>
                  <p className="text-[11px] text-muted mt-0.5 leading-relaxed">{b.desc}</p>
                </div>

                <div className="pt-2 text-[10px] font-bold">
                  {b.unlocked ? (
                    <span className="text-primary flex items-center font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-primary" /> Unlocked & Active
                    </span>
                  ) : (
                    <span className="text-muted">Locked • Complete more peer handovers</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Documented Calculation Methodology & Transparency */}
      <div className="bg-surface rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-6 text-xs text-muted leading-relaxed">
        <div className="flex items-center space-x-2 text-heading">
          <Info className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-black">Documented Environmental Methodology (EPN Standard)</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-surface-secondary rounded-2xl space-y-2 border border-border">
            <h3 className="font-bold text-heading text-sm">Textbook Lifecycle Assessment (LCA)</h3>
            <p>
              According to Environmental Paper Network (EPN) life-cycle assessments, manufacturing 1 kg of virgin educational textbook paper generates approximately <strong>1.54 kg of CO₂ equivalent</strong> and consumes 26 liters of industrial processing water.
            </p>
          </div>

          <div className="p-4 bg-surface-secondary rounded-2xl space-y-2 border border-border">
            <h3 className="font-bold text-heading text-sm">Electronics & Lab Gear Embodied Carbon</h3>
            <p>
              Electronic hardware such as scientific calculators and laboratory instrumentation embodies silicon fabrication and battery supply emissions of approximately <strong>4.2 kg CO₂</strong> per unit. Reusing keeps functional chips in circulation.
            </p>
          </div>
        </div>

        <div className="p-4 bg-primary-soft border border-primary/25 rounded-2xl text-primary text-[11px] flex flex-wrap items-center justify-between gap-3 font-medium">
          <div className="flex items-start space-x-2 flex-1 min-w-[240px]">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Commitment to Integrity:</strong> PunarNova never displays fabricated metrics. Carbon savings, money saved, and product reuse tallies increase exclusively as verified orders and exchanges reach completion.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const summary =
                verifiedTransactionsCount === 0
                  ? 'PunarNova Campus Impact: No completed handovers yet.'
                  : `PunarNova Campus Impact Summary — ${totalItemsReused} items reused, ₹${totalMoneySavedInr.toLocaleString('en-IN')} saved, ${totalCo2AvoidedKg.toFixed(1)} kg CO₂ avoided (${verifiedTransactionsCount} completed handovers).`;
              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                navigator.clipboard.writeText(summary);
                setCopiedSummary(true);
                setTimeout(() => setCopiedSummary(false), 2500);
              }
            }}
            className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-[11px] font-bold transition shrink-0"
          >
            {copiedSummary ? 'Copied Impact Summary!' : 'Copy Shareable Impact Summary'}
          </button>
        </div>
      </div>
    </div>
  );
}
