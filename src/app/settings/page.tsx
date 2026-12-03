'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sun,
  Moon,
  Monitor,
  Bell,
  Shield,
  LogOut,
  User,
  KeyRound,
  Check,
} from 'lucide-react';
import { useTheme, ThemePreference } from '@/components/theme-provider';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Toast } from '@/components/ui/toast';

const NOTIF_PREF_KEY = 'punarnova-notification-prefs';

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { currentUser, logout } = useAppStore();

  const [prefs, setPrefs] = useState({
    orderUpdates: true,
    swapRequests: true,
    priceDrops: false,
  });
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTIF_PREF_KEY);
      if (saved) setPrefs(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const togglePref = (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      localStorage.setItem(NOTIF_PREF_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setToastMsg('Notification preferences saved.');
    setTimeout(() => setToastMsg(''), 2500);
  };

  const themeOptions: { value: ThemePreference; label: string; desc: string; icon: any }[] = [
    {
      value: 'light',
      label: 'Light Mode',
      desc: 'Warm cream canvas with Forest Green accents',
      icon: Sun,
    },
    {
      value: 'dark',
      label: 'Dark Mode',
      desc: 'Deep slate surface with bright green highlights',
      icon: Moon,
    },
    {
      value: 'system',
      label: 'System Default',
      desc: 'Automatically match your device appearance',
      icon: Monitor,
    },
  ];

  const handleLogout = () => {
    logout();
    router.push('/auth/signin');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50">
          <Toast message={toastMsg} type="success" onClose={() => setToastMsg('')} />
        </div>
      )}

      <div>
        <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted mt-1">
          Customize appearance, notifications, and account security.
        </p>
      </div>

      {/* Theme Preferences */}
      <section className="bg-surface border border-border rounded-2xl p-6 shadow-soft space-y-4">
        <div>
          <h2 className="text-base font-semibold text-heading font-heading">Theme Preference</h2>
          <p className="text-xs text-muted mt-0.5">
            Choose how PunarNova looks across your devices.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={`p-4 rounded-xl border text-left transition-all relative ${
                  active
                    ? 'border-primary bg-primary-soft/60 ring-2 ring-primary/20'
                    : 'border-border bg-surface-secondary/50 hover:border-accent-sage'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className={`w-5 h-5 ${active ? 'text-primary' : 'text-muted'}`} />
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-heading">{opt.label}</p>
                <p className="text-[11px] text-muted mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="bg-surface border border-border rounded-2xl p-6 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          <h2 className="text-base font-semibold text-heading font-heading">
            Notification Preferences
          </h2>
        </div>

        <div className="divide-y divide-border text-sm">
          {[
            {
              key: 'orderUpdates' as const,
              title: 'Order & Handover Updates',
              desc: 'Receive alerts when orders are confirmed or ready for pickup.',
            },
            {
              key: 'swapRequests' as const,
              title: 'Smart Swap Proposals',
              desc: 'Get notified when peers propose textbook or gear exchanges.',
            },
            {
              key: 'priceDrops' as const,
              title: 'Wishlist Price Alerts',
              desc: 'Notify when saved items drop in price.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="py-3.5 flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="font-medium text-heading">{item.title}</p>
                <p className="text-xs text-muted">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={() => togglePref(item.key)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Account Settings */}
      <section className="bg-surface border border-border rounded-2xl p-6 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          <h2 className="text-base font-semibold text-heading font-heading">Account & Security</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <Link
            href="/profile"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-surface-secondary/50 hover:border-primary transition-colors"
          >
            <User className="w-4 h-4 text-primary" />
            <div>
              <p className="font-semibold text-heading">Edit Profile</p>
              <p className="text-xs text-muted">Update name, phone, or campus</p>
            </div>
          </Link>

          <Link
            href="/auth/signin"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-surface-secondary/50 hover:border-primary transition-colors"
          >
            <KeyRound className="w-4 h-4 text-primary" />
            <div>
              <p className="font-semibold text-heading">Password & Sign In</p>
              <p className="text-xs text-muted">Reset password via email link</p>
            </div>
          </Link>
        </div>

        {currentUser && (
          <div className="pt-3 border-t border-border flex justify-end">
            <Button variant="danger" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              <span>Logout of Account</span>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
