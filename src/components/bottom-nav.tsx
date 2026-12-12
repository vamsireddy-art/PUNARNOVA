'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Store, Plus, Heart, User, ShieldCheck, ClipboardList, UserCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function BottomNav() {
  const pathname = usePathname();
  const { wishlist, currentUser } = useAppStore();
  const isAdmin = currentUser?.role === 'admin';

  const navItems = isAdmin
    ? [
      { label: 'Console', href: '/admin', icon: ShieldCheck },
      { label: 'Orders', href: '/orders', icon: ClipboardList },
      { label: 'IDs', href: '/admin?tab=verifications', icon: UserCheck, isPrimary: true },
      { label: 'Market', href: '/buy', icon: Store },
      { label: 'Profile', href: '/profile', icon: User },
    ]
    : [
      { label: 'Home', href: '/', icon: Home },
      { label: 'Explore', href: '/buy', icon: Store },
      { label: 'Sell', href: '/sell', icon: Plus, isPrimary: true },
      { label: 'Wishlist', href: '/wishlist', icon: Heart, badge: wishlist.length },
      { label: 'Profile', href: '/profile', icon: User },
    ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border py-1.5 px-2 shadow-soft safe-bottom">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const baseHref = item.href.split('?')[0];
          const isActive =
            item.href === '/' ? pathname === '/' : pathname.startsWith(baseHref);

          if (item.isPrimary) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-3.5 group"
              >
                <div className="w-11 h-11 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground flex items-center justify-center shadow-card border-2 border-surface group-active:scale-95 transition-all">
                  <Icon className="w-5 h-5 stroke-[2.4]" />
                </div>
                <span className="text-[10px] font-semibold text-heading mt-1">{item.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 relative transition-colors ${isActive ? 'text-primary font-semibold' : 'text-muted hover:text-heading'
                }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                {'badge' in item && item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] flex items-center justify-center font-bold">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1 tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
