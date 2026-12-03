'use client';

import React from 'react';
import { cn } from './button';

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-surface-secondary border border-border/50',
        className
      )}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-soft flex flex-col">
      <LoadingSkeleton className="aspect-[4/3] rounded-none border-0" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <LoadingSkeleton className="h-3 w-20" />
          <LoadingSkeleton className="h-3 w-16" />
        </div>
        <LoadingSkeleton className="h-4 w-4/5" />
        <LoadingSkeleton className="h-3 w-1/2" />
        <div className="pt-3 border-t border-border flex items-center justify-between">
          <LoadingSkeleton className="h-5 w-16" />
          <LoadingSkeleton className="h-8 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
