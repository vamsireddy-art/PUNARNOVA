import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Leaf } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-surface-secondary text-body text-xs border-t border-border pt-10 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Purpose */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl overflow-hidden border border-border bg-surface shrink-0 p-0.5">
                <Image
                  src="/logo.png"
                  alt="PunarNova Logo"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="text-base font-bold font-heading text-heading tracking-tight block">
                  Punar<span className="text-primary">Nova</span>
                </span>
                <span className="text-[10px] text-muted block">
                  Reuse More. Waste Less.
                </span>
              </div>
            </div>
            <p className="text-muted leading-relaxed text-xs">
              Student-focused second-hand educational marketplace. Buy, sell, and swap verified textbooks, calculators, and lab tools within your campus.
            </p>
            <div className="flex items-center gap-1.5 text-primary font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Student Network</span>
            </div>
          </div>

          {/* Marketplace */}
          <div>
            <h4 className="text-heading font-semibold mb-3 text-xs uppercase tracking-wider font-heading">
              Marketplace
            </h4>
            <ul className="space-y-2 text-muted">
              <li><Link href="/buy" className="hover:text-primary transition-colors">Explore Products</Link></li>
              <li><Link href="/sell" className="hover:text-primary transition-colors">Sell Products</Link></li>
              <li><Link href="/exchange" className="hover:text-primary transition-colors">Smart Swap</Link></li>
              <li><Link href="/verification" className="hover:text-primary transition-colors">Student Verification</Link></li>
              <li><Link href="/sustainability" className="hover:text-primary transition-colors">Impact Ledger</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-heading font-semibold mb-3 text-xs uppercase tracking-wider font-heading">
              Categories
            </h4>
            <ul className="space-y-2 text-muted">
              <li><Link href="/buy?category=Engineering+Books" className="hover:text-primary transition-colors">Engineering Books</Link></li>
              <li><Link href="/buy?category=Calculators" className="hover:text-primary transition-colors">Scientific Calculators</Link></li>
              <li><Link href="/buy?category=Medical+Books" className="hover:text-primary transition-colors">Medical & Anatomy</Link></li>
              <li><Link href="/buy?category=Drawing+Instruments" className="hover:text-primary transition-colors">Drafting & Stationery</Link></li>
              <li><Link href="/buy?category=Lab+Equipment" className="hover:text-primary transition-colors">Electronics & Lab Tools</Link></li>
            </ul>
          </div>

          {/* Privacy & Trust */}
          <div>
            <h4 className="text-heading font-semibold mb-3 text-xs uppercase tracking-wider font-heading">
              Campus Safety
            </h4>
            <p className="text-muted leading-relaxed mb-3">
              Built with privacy-first student protections. Institutional credentials are verified and never exposed publicly.
            </p>
            <div className="p-3 rounded-xl bg-surface border border-border text-[11px] space-y-1">
              <span className="text-primary font-semibold flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5" />
                DPDP Act & Safe Handovers
              </span>
              <p className="text-muted">
                Meet at designated campus security or library handover points.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-5 flex flex-col sm:flex-row items-center justify-between text-[11px] text-muted gap-2">
          <p>© {new Date().getFullYear()} PunarNova. Reuse More. Waste Less.</p>
          <div className="flex gap-4">
            <Link href="/verification" className="hover:text-primary transition-colors">Verification</Link>
            <Link href="/settings" className="hover:text-primary transition-colors">Settings</Link>
            <Link href="/profile" className="hover:text-primary transition-colors">Profile</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
