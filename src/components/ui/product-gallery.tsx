'use client';

import React, { useState } from 'react';
import { cn } from './button';

interface ProductGalleryProps {
  images: string[];
  title: string;
  badge?: React.ReactNode;
}

export function ProductGallery({ images, title, badge }: ProductGalleryProps) {
  const safeImages =
    images && images.length > 0
      ? images
      : ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80'];

  const [selectedIndex, setSelectedIndex] = useState(0);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-surface-secondary border border-border shadow-soft">
        <img
          src={safeImages[selectedIndex] || safeImages[0]}
          alt={title}
          className="w-full h-full object-cover"
        />
        {badge && <div className="absolute top-3 left-3">{badge}</div>}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {safeImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                'aspect-square rounded-xl overflow-hidden border-2 transition-all bg-surface-secondary',
                selectedIndex === idx
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border hover:border-accent-sage opacity-75 hover:opacity-100'
              )}
            >
              <img
                src={img}
                alt={`${title} view ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
