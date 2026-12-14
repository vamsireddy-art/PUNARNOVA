'use client';

import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ compact = false, size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 44 : size === 'sm' ? 32 : 38;
  const titleClass =
    size === 'lg'
      ? 'text-xl font-extrabold'
      : size === 'sm'
        ? 'text-sm font-extrabold'
        : 'text-base font-extrabold';
  const taglineClass =
    size === 'lg'
      ? 'text-[10px]'
      : size === 'sm'
        ? 'text-[8px]'
        : 'text-[9px]';

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <div
        className="rounded-full overflow-hidden border border-primary/25 bg-[#0B1410] shrink-0 shadow-xs flex items-center justify-center"
        style={{ width: iconSize, height: iconSize }}
      >
        <Image
          src="/logo.png"
          alt="PunarNova"
          width={iconSize}
          height={iconSize}
          className="w-full h-full object-cover"
          priority
        />
      </div>
      {!compact && (
        <div className="flex flex-col min-w-0 text-left">
          <span className={`font-heading tracking-tight text-heading leading-tight truncate ${titleClass}`}>
            Punar<span className="text-primary">Nova</span>
          </span>
          <span className={`font-semibold tracking-wider text-muted uppercase leading-tight truncate ${taglineClass}`}>
            Reuse More. Waste Less.
          </span>
        </div>
      )}
    </div>
  );
}
