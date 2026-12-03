'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from './button';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose?: () => void;
  className?: string;
}

export function Toast({ message, type = 'success', onClose, className }: ToastProps) {
  const styles: Record<ToastType, string> = {
    success: 'bg-surface border-success/40 text-heading',
    error: 'bg-surface border-error/40 text-heading',
    info: 'bg-surface border-primary/40 text-heading',
  };

  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;
  const iconColor =
    type === 'success' ? 'text-success' : type === 'error' ? 'text-error' : 'text-primary';

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-elevated text-xs sm:text-sm font-medium',
        styles[type],
        className
      )}
      role="status"
    >
      <Icon className={cn('w-4 h-4 shrink-0', iconColor)} />
      <span className="flex-1">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-muted hover:text-heading p-0.5"
          aria-label="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
