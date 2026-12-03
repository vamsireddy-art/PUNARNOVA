'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from './button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'bg-surface border border-border rounded-2xl p-10 sm:p-12 text-center max-w-md mx-auto shadow-soft space-y-4',
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary mx-auto flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold text-heading font-heading">{title}</h3>
        <p className="text-xs sm:text-sm text-muted leading-relaxed">{description}</p>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold rounded-xl transition-colors shadow-soft"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold rounded-xl transition-colors shadow-soft"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
