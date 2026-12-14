'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Navbar } from '@/components/navbar';
import { Sidebar } from '@/components/sidebar';
import { BottomNav } from '@/components/bottom-nav';
import { Footer } from '@/components/footer';
import { useAppStore } from '@/lib/store';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith('/auth');
  const { syncError, refreshStore, isInitialized } = useAppStore();

  if (isAuthRoute) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-body">
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-body">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        {syncError && (
          <div className="bg-error/10 border-b border-error/25 text-error px-4 py-2.5 text-xs font-semibold">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Database Sync Error: {syncError}</span>
              </div>
              <button
                type="button"
                onClick={() => refreshStore()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-error text-white text-[11px] font-bold hover:opacity-90 transition shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {!isInitialized ? (
            <div className="max-w-4xl mx-auto py-16 text-center text-xs text-muted">
              Loading...
            </div>
          ) : (
            children
          )}
        </main>
        <Footer />
      </div>
      <BottomNav />
    </div>
  );
}
