'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { Sidebar } from '@/components/sidebar';
import { BottomNav } from '@/components/bottom-nav';
import { Footer } from '@/components/footer';
import { AppStoreProvider } from '@/lib/store';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith('/auth');

  if (isAuthRoute) {
    return (
      <AppStoreProvider>
        <div className="min-h-screen flex flex-col bg-background text-body">
          <main className="flex-1">{children}</main>
        </div>
      </AppStoreProvider>
    );
  }

  return (
    <AppStoreProvider>
      <div className="min-h-screen flex bg-background text-body">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Navbar />
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
            {children}
          </main>
          <Footer />
        </div>
        <BottomNav />
      </div>
    </AppStoreProvider>
  );
}
