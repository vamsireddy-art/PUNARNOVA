'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand-logo';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  ShoppingCart,
  Heart,
  PlusCircle,
  Package,
  PackageCheck,
  ClipboardList,
  Repeat,
  User,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Leaf,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, logout, cart, wishlist, orders, isInitialized } = useAppStore();
  const [collapsed, setCollapsed] = useState(false);

  const isHydratingAuth = !isInitialized && !currentUser;

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const incomingPendingCount = currentUser
    ? orders.filter(
        (o) =>
          (o.sellerId === currentUser.id ||
            o.items.some((item) => item.product?.sellerId === currentUser.id)) &&
          o.orderStatus !== 'completed' &&
          o.orderStatus !== 'cancelled'
      ).length
    : 0;
  const isAdmin = currentUser?.role === 'admin';

  const navItems: { label: string; href: string; icon: any; badge?: number }[] = isAdmin
    ? [
        { label: 'Dashboard', href: '/', icon: LayoutDashboard },
        { label: 'All Listings', href: '/listings', icon: Package },
        { label: 'Customer Orders', href: '/orders', icon: ClipboardList },
        { label: 'Customers', href: '/admin/customers', icon: Users },
        { label: 'Profile', href: '/profile', icon: User },
        { label: 'Settings', href: '/settings', icon: Settings },
      ]
    : [
        { label: 'Dashboard', href: '/', icon: LayoutDashboard },
        { label: 'Explore Marketplace', href: '/buy', icon: Store },
        { label: 'Sell Products', href: '/sell', icon: PlusCircle },
        { label: 'My Listings', href: '/listings', icon: Package },
        { label: 'Smart Swap', href: '/exchange', icon: Repeat },
        { label: 'Orders', href: '/seller-orders', icon: PackageCheck, badge: incomingPendingCount },
        { label: 'My Cart', href: '/cart', icon: ShoppingCart, badge: cartCount },
        { label: 'My Wishlist', href: '/wishlist', icon: Heart, badge: wishlist.length },
        { label: 'My Orders', href: '/orders', icon: ClipboardList },
        { label: 'Profile', href: '/profile', icon: User },
        { label: 'Settings', href: '/settings', icon: Settings },
      ];

  const handleLogout = () => {
    logout();
    router.push('/auth/signin');
  };

  return (
    <aside
      className={`hidden md:flex flex-col sticky top-0 h-screen bg-sidebar border-r border-border transition-all duration-200 shrink-0 z-30 ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-3.5 flex items-center justify-between border-b border-border">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <BrandLogo compact={collapsed} size="md" />
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-muted hover:text-heading hover:bg-surface border border-transparent hover:border-border transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {isHydratingAuth ? (
          <div className="space-y-2 px-1">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-9 rounded-xl bg-surface-secondary/70 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {navItems.map((item) => {
              const Icon = item.icon;
              const baseHref = item.href.split('?')[0];
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : !item.href.includes('?') && (pathname === baseHref || pathname.startsWith(`${baseHref}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ease-out ${
                    isActive
                      ? 'bg-primary-soft text-primary font-semibold shadow-soft'
                      : 'text-body hover:bg-surface hover:text-heading hover:translate-x-1 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-primary' : 'text-muted'}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed && 'badge' in item && item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-primary text-primary-foreground">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Impact Ledger & Admin Console Section */}
            <div className="pt-3 mt-3 border-t border-border space-y-1">
              <Link
                href="/sustainability"
                title={collapsed ? 'Impact Ledger' : undefined}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ease-out ${
                  pathname === '/sustainability'
                    ? 'bg-primary-soft text-primary font-semibold shadow-soft'
                    : 'text-body hover:bg-surface hover:text-heading hover:translate-x-1 font-medium'
                }`}
              >
                <Leaf className="w-4 h-4 shrink-0 text-primary transition-transform duration-200 group-hover:scale-110" />
                {!collapsed && <span className="truncate">Impact Ledger</span>}
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  title={collapsed ? 'Admin Console' : undefined}
                  className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ease-out ${
                    pathname === '/admin'
                      ? 'bg-primary-soft text-primary font-semibold shadow-soft'
                      : 'text-body hover:bg-surface hover:text-heading hover:translate-x-1 font-medium'
                  }`}
                >
                  <ShieldCheck className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${pathname === '/admin' ? 'text-primary' : 'text-muted'}`} />
                  {!collapsed && <span className="truncate">Admin Console</span>}
                </Link>
              )}
            </div>
          </>
        )}
      </nav>

      {/* Bottom User & Logout Section */}
      <div className="p-3 border-t border-border space-y-2">
        {isHydratingAuth ? (
          <div className="h-10 rounded-xl bg-surface-secondary/70 animate-pulse" />
        ) : currentUser ? (
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-error hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        ) : (
          <Link
            href="/auth/signin"
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-primary hover:bg-primary-hover text-primary-foreground transition-colors"
          >
            <User className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign In</span>}
          </Link>
        )}
      </div>
    </aside>
  );
}
