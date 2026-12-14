'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand-logo';
import { useRouter, usePathname } from 'next/navigation';
import {
  ShoppingBag,
  Bell,
  MapPin,
  Search,
  User as UserIcon,
  ChevronDown,
  Menu,
  X,
  Plus,
  Building2,
  CheckCircle2,
  Settings,
  LogOut,
  Package,
  PackageCheck,
  ClipboardList,
  Repeat,
  Heart,
  Store,
  LayoutDashboard,
  PlusCircle,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    currentUser,
    logout,
    selectedCampus,
    setSelectedCampus,
    allInstitutions,
    addCustomInstitution,
    cart,
    notifications,
    markNotificationsAsRead,
    isInitialized,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showCampusDropdown, setShowCampusDropdown] = useState(false);
  const [campusSearch, setCampusSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInstName, setNewInstName] = useState('');
  const [newInstType, setNewInstType] = useState<'School' | 'College' | 'University'>('College');
  const [newInstCity, setNewInstCity] = useState('');
  const [newInstState, setNewInstState] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const campusDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (campusDropdownRef.current && !campusDropdownRef.current.contains(e.target as Node)) {
        setShowCampusDropdown(false);
        setShowAddForm(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredInstitutions = useMemo(() => {
    const term = campusSearch.trim().toLowerCase();
    if (!term) return allInstitutions;
    return allInstitutions.filter(
      (inst) =>
        inst.name.toLowerCase().includes(term) ||
        inst.city?.toLowerCase().includes(term) ||
        inst.state?.toLowerCase().includes(term) ||
        inst.type.toLowerCase().includes(term)
    );
  }, [campusSearch, allInstitutions]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstName.trim()) return;
    const added = addCustomInstitution(newInstName, newInstType, newInstCity, newInstState);
    setSelectedCampus(added);
    setShowAddForm(false);
    setShowCampusDropdown(false);
    setNewInstName('');
    setNewInstCity('');
    setNewInstState('');
    setCampusSearch('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/buy?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/buy');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-border h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile Logo + Campus Selector */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Brand */}
        <Link href="/" className="md:hidden flex items-center shrink-0">
          <BrandLogo size="sm" />
        </Link>

        {/* Campus Selector Dropdown */}
        <div className="relative" ref={campusDropdownRef}>
          <button
            type="button"
            onClick={() => setShowCampusDropdown(!showCampusDropdown)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-secondary hover:bg-border/60 border border-border text-xs font-medium text-heading transition-colors max-w-[170px] sm:max-w-[230px]"
          >
            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">
              {selectedCampus ? selectedCampus.name : 'All Campuses'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
          </button>

          {showCampusDropdown && (
            <div className="absolute left-0 mt-2 w-80 bg-surface border border-border rounded-2xl shadow-elevated p-3 z-50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-heading flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                  Select Campus
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  Add Campus
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleAddCustom} className="space-y-2 pt-1 border-t border-border text-xs">
                  <input
                    type="text"
                    required
                    placeholder="Institution Name..."
                    value={newInstName}
                    onChange={(e) => setNewInstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-heading"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newInstType}
                      onChange={(e: any) => setNewInstType(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-border bg-background text-heading"
                    >
                      <option value="University">University</option>
                      <option value="College">College</option>
                      <option value="School">School</option>
                    </select>
                    <input
                      type="text"
                      placeholder="City"
                      value={newInstCity}
                      onChange={(e) => setNewInstCity(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-border bg-background text-heading"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 text-muted hover:text-heading"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Search college or city..."
                    value={campusSearch}
                    onChange={(e) => setCampusSearch(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-heading focus:outline-none focus:border-primary"
                  />
                  <div className="max-h-56 overflow-y-auto space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCampus(null);
                        setShowCampusDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                        !selectedCampus
                          ? 'bg-primary-soft text-primary font-semibold'
                          : 'hover:bg-surface-secondary text-body'
                      }`}
                    >
                      All Campuses Nationwide
                    </button>
                    {filteredInstitutions.map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => {
                          setSelectedCampus(inst);
                          setShowCampusDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                          selectedCampus?.id === inst.id
                            ? 'bg-primary-soft text-primary font-semibold'
                            : 'hover:bg-surface-secondary text-body'
                        }`}
                      >
                        <div className="font-medium truncate">{inst.name}</div>
                        <div className="text-[10px] text-muted">
                          {inst.city ? `${inst.city} • ` : ''}{inst.type}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center: Global Search Bar (Desktop & Tablet) */}
      <form
        onSubmit={handleSearchSubmit}
        className="hidden sm:flex flex-1 max-w-md relative"
      >
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search textbooks, calculators, stationery..."
          className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-border bg-surface-secondary/70 focus:bg-surface text-heading placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all"
        />
      </form>

      {/* Right Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <ThemeToggle />

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications && unreadNotifs > 0) {
                markNotificationsAsRead();
              }
            }}
            aria-label="Notifications"
            className="p-2 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-heading relative transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
                {unreadNotifs}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-surface border border-border rounded-2xl shadow-elevated p-4 z-50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-xs font-semibold text-heading">Notifications</span>
                <span className="text-[11px] text-muted">{notifications.length} total</span>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">No notifications yet.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-surface-secondary border border-border/60 text-xs space-y-0.5"
                    >
                      <p className="font-semibold text-heading">{n.title}</p>
                      <p className="text-[11px] text-muted leading-snug">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cart Button */}
        <Link
          href="/cart"
          aria-label="Shopping Cart"
          className="p-2 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-heading relative transition-colors"
        >
          <ShoppingBag className="w-4 h-4" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </Link>

        {/* User Avatar / Sign In */}
        {!isInitialized && !currentUser ? (
          <div className="hidden sm:block w-24 h-8 rounded-xl bg-surface-secondary/70 animate-pulse" />
        ) : currentUser ? (
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-secondary transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-primary-soft text-primary flex items-center justify-center text-xs font-bold">
                {currentUser.fullName?.charAt(0).toUpperCase() || 'S'}
              </div>
              <span className="hidden lg:inline text-xs font-semibold text-heading max-w-[110px] truncate">
                {currentUser.fullName.split(' ')[0]}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-muted" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-60 bg-surface border border-border rounded-2xl shadow-elevated p-2 z-50 text-xs space-y-1">
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="font-semibold text-heading truncate">{currentUser.fullName}</p>
                  <p className="text-[11px] text-muted truncate">{currentUser.email}</p>
                  {currentUser.verificationStatus === 'verified' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success mt-1">
                      <CheckCircle2 className="w-3 h-3" /> Verified Student
                    </span>
                  )}
                </div>
                <Link
                  href="/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-secondary text-body hover:text-heading"
                >
                  <UserIcon className="w-4 h-4 text-primary" />
                  <span>Profile</span>
                </Link>
                <Link
                  href="/listings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-secondary text-body hover:text-heading"
                >
                  <Package className="w-4 h-4 text-primary" />
                  <span>My Listings</span>
                </Link>
                <Link
                  href="/orders"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-secondary text-body hover:text-heading"
                >
                  <ClipboardList className="w-4 h-4 text-primary" />
                  <span>My Orders</span>
                </Link>
                <Link
                  href="/seller-orders"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-secondary text-body hover:text-heading"
                >
                  <PackageCheck className="w-4 h-4 text-primary" />
                  <span>Orders (For My Products)</span>
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-secondary text-body hover:text-heading"
                >
                  <Settings className="w-4 h-4 text-primary" />
                  <span>Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                    router.push('/auth/signin');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-red-500/10 text-error font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/auth/signin"
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors"
          >
            Sign In
          </Link>
        )}

        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Open menu"
          className="md:hidden p-2 rounded-xl border border-border bg-surface text-heading"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bg-surface border-b border-border shadow-elevated p-4 z-50 space-y-3 max-h-[80vh] overflow-y-auto">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-border bg-background text-heading"
            />
          </form>

          <div className="grid grid-cols-2 gap-2 text-xs font-medium">
            {[
              { label: 'Dashboard', href: '/', icon: LayoutDashboard },
              { label: 'Marketplace', href: '/buy', icon: Store },
              { label: 'Sell Product', href: '/sell', icon: PlusCircle },
              { label: 'My Listings', href: '/listings', icon: Package },
              { label: 'My Cart', href: '/cart', icon: ShoppingBag },
              { label: 'Wishlist', href: '/wishlist', icon: Heart },
              { label: 'My Orders', href: '/orders', icon: ClipboardList },
              { label: 'Orders', href: '/seller-orders', icon: PackageCheck },
              { label: 'Smart Swap', href: '/exchange', icon: Repeat },
              { label: 'Profile', href: '/profile', icon: UserIcon },
              { label: 'Settings', href: '/settings', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                    active
                      ? 'bg-primary-soft border-primary/30 text-primary font-semibold'
                      : 'bg-surface-secondary border-border text-body'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
