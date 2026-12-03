'use client';

import React from 'react';
import { cn } from './button';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'error' | 'neutral' | 'sage';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = 'primary', children, className }: BadgeProps) {
  const styles: Record<BadgeVariant, string> = {
    primary: 'bg-primary-soft text-primary border border-primary/20',
    success: 'bg-primary-soft text-success border border-success/25',
    warning: 'bg-amber-500/10 text-warning border border-warning/25',
    error: 'bg-red-500/10 text-error border border-error/25',
    neutral: 'bg-surface-secondary text-body border border-border',
    sage: 'bg-accent-sage/25 text-heading border border-accent-sage/40',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold leading-tight',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
