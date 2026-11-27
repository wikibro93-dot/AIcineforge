'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextType {
  toast: (options: { title?: string; message: string; variant?: ToastVariant; durationMs?: number }) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      message,
      variant = 'info',
      durationMs = 5000,
    }: {
      title?: string;
      message: string;
      variant?: ToastVariant;
      durationMs?: number;
    }) => {
      const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random()}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, message, variant }]);

      if (durationMs > 0) {
        setTimeout(() => {
          dismiss(id);
        }, durationMs);
      }
    },
    [dismiss]
  );

  const success = useCallback(
    (message: string, title = 'Completed') => toast({ title, message, variant: 'success' }),
    [toast]
  );
  const error = useCallback(
    (message: string, title = 'Action Failed') => toast({ title, message, variant: 'error', durationMs: 7000 }),
    [toast]
  );
  const warning = useCallback(
    (message: string, title = 'Attention') => toast({ title, message, variant: 'warning', durationMs: 6000 }),
    [toast]
  );
  const info = useCallback(
    (message: string, title = 'Notice') => toast({ title, message, variant: 'info' }),
    [toast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toasts.length > 0) {
        setToasts((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toasts.length]);

  const variantConfig: Record<
    ToastVariant,
    { icon: React.ComponentType<{ className?: string }>; border: string; iconColor: string; label: string }
  > = {
    success: {
      icon: CheckCircle2,
      border: 'border-emerald-500/30',
      iconColor: 'text-emerald-400',
      label: 'Success',
    },
    error: {
      icon: AlertCircle,
      border: 'border-red-500/30',
      iconColor: 'text-red-400',
      label: 'Error',
    },
    warning: {
      icon: AlertTriangle,
      border: 'border-amber-500/30',
      iconColor: 'text-amber-400',
      label: 'Warning',
    },
    info: {
      icon: Info,
      border: 'border-zinc-700',
      iconColor: 'text-zinc-300',
      label: 'Info',
    },
  };

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const cfg = variantConfig[item.variant];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                role="status"
                className={`pointer-events-auto bg-[#111114]/95 backdrop-blur-md border ${cfg.border} rounded-xl p-4 shadow-2xl flex items-start gap-3`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-100">{item.title || cfg.label}</p>
                  <p className="text-xs text-zinc-400 leading-relaxed break-words">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="p-1.5 -m-1 text-zinc-500 hover:text-zinc-200 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
