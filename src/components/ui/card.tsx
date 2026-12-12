'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from './button';

interface StatsCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  trend?: string;
  className?: string;
}

export function StatsCard({
  label,
  value,
  sublabel,
  icon,
  trend,
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        'group bg-surface border border-border rounded-2xl p-5 shadow-soft hover:border-accent-sage hover:-translate-y-1 hover:shadow-md transition-all duration-200 ease-out',
        className
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-muted">{label}</span>
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
            {icon}
          </div>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-2xl font-bold text-heading font-heading tracking-tight">
          {value}
        </p>
        {trend && (
          <span className="text-[11px] font-semibold text-success bg-primary-soft px-2 py-0.5 rounded-full">
            {trend}
          </span>
        )}
      </div>
      {sublabel && <p className="text-xs text-muted mt-1.5">{sublabel}</p>}
    </div>
  );
}

interface PriceCardProps {
  sellingPrice: number;
  originalPrice?: number;
  note?: string;
  className?: string;
}

export function PriceCard({
  sellingPrice,
  originalPrice,
  note,
  className,
}: PriceCardProps) {
  const discount =
    originalPrice && originalPrice > sellingPrice
      ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      : 0;

  return (
    <div
      className={cn(
        'p-4 bg-surface-secondary border border-border rounded-2xl space-y-1.5',
        className
      )}
    >
      <div className="flex items-baseline gap-2.5 flex-wrap">
        <span className="text-2xl sm:text-3xl font-bold text-heading font-heading tracking-tight">
          ₹{sellingPrice.toLocaleString('en-IN')}
        </span>
        {originalPrice && originalPrice > sellingPrice && (
          <>
            <span className="text-sm text-muted line-through">
              ₹{originalPrice.toLocaleString('en-IN')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary">
              {discount}% off
            </span>
          </>
        )}
      </div>
      {note && <p className="text-xs text-secondary font-medium">{note}</p>}
    </div>
  );
}

interface CategoryCardProps {
  name: string;
  description?: string;
  href: string;
  icon: React.ReactNode;
  count?: number;
}

export function CategoryCard({
  name,
  description,
  href,
  icon,
  count,
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      className="group bg-surface hover:bg-surface-secondary border border-border hover:border-primary/40 rounded-2xl p-4 transition-all duration-200 flex items-center gap-3.5 shadow-soft hover:shadow-card"
    >
      <div className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-heading group-hover:text-primary transition-colors truncate">
          {name}
        </h3>
        {description && (
          <p className="text-xs text-muted truncate mt-0.5">{description}</p>
        )}
      </div>
      {count !== undefined && (
        <span className="text-xs font-semibold text-muted bg-surface-secondary px-2 py-0.5 rounded-full border border-border">
          {count}
        </span>
      )}
    </Link>
  );
}
