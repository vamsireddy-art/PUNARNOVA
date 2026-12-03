'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from './button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'bg-surface text-body border border-border rounded-2xl w-full p-6 shadow-elevated relative max-h-[90vh] overflow-y-auto',
          maxWidthClass
        )}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
          {title && <h3 className="text-base font-semibold text-heading font-heading">{title}</h3>}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted hover:text-heading hover:bg-surface-secondary transition-colors ml-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
