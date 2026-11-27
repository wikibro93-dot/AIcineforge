'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Zap, ExternalLink, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/providers/firebase-provider';
import { ONE_TIME_PACKS, buildPolarCheckoutUrl } from '@/lib/polar-plans';
import Link from 'next/link';

interface CreditRefillModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreditRefillModal({ isOpen, onClose }: CreditRefillModalProps) {
  const { user } = useAuth();
  const [selectedPack, setSelectedPack] = useState(ONE_TIME_PACKS[1]);

  if (!isOpen) return null;

  const checkoutUrl = buildPolarCheckoutUrl(selectedPack, user);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-2xl bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <Zap className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display font-semibold text-base text-zinc-100">
                Purchase Production Credits
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close credit refill modal"
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-zinc-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ONE_TIME_PACKS.map((pack) => {
                const selected = selectedPack.id === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPack(pack)}
                    className={`p-5 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-zinc-900 border-emerald-500/60'
                        : 'bg-[#09090B] border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-zinc-400">{pack.name}</span>
                      {pack.popular && (
                        <span className="text-[11px] font-medium text-emerald-400">Popular</span>
                      )}
                    </div>
                    <p className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                      {pack.credits.toLocaleString()}
                    </p>
                    <p className="text-xs text-zinc-500 mb-4">credits (never expire)</p>
                    <p className="text-lg font-mono font-semibold text-zinc-100 tabular-nums">
                      ${pack.price}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#09090B] border border-zinc-800/80 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Selected Pack</span>
                <span className="font-medium text-zinc-100">
                  {selectedPack.name} ({selectedPack.credits.toLocaleString()} credits)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Merchant of Record</span>
                <span className="text-zinc-200">Polar.sh</span>
              </div>
              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="font-semibold text-zinc-100">Total Due</span>
                <span className="text-xl font-mono font-bold text-emerald-400 tabular-nums">
                  ${selectedPack.price}.00
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Credits apply automatically via webhook after Polar checkout.</span>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Link
                  href="/dashboard/credits"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg text-xs font-medium text-zinc-300 border border-zinc-800 hover:bg-zinc-900 transition-colors whitespace-nowrap"
                >
                  Monthly Plans
                </Link>
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Checkout on Polar
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
