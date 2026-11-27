'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { Zap, Clock, TrendingUp, AlertCircle, Plus } from 'lucide-react';
import CreditRefillModal from './CreditRefillModal';

export default function CreditUsageTracker() {
  const { user } = useAuth();
  const [isRefillOpen, setIsRefillOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  if (!user) return null;

  const totalCredits = user.credits || 0;
  const reservedCredits = user.creditsReserved || 0;
  const availableCredits = Math.max(0, totalCredits - reservedCredits);
  const usedCredits = user.totalCreditsUsed || 0;
  const expiryDate = user.creditsExpiry ? new Date(user.creditsExpiry) : null;
  const daysRemaining =
    expiryDate && nowMs !== null
      ? Math.max(0, Math.ceil((expiryDate.getTime() - nowMs) / (1000 * 60 * 60 * 24)))
      : null;

  const denom = usedCredits + totalCredits;
  const usagePercentage = denom > 0 ? Math.min(100, Math.round((usedCredits / denom) * 100)) : 0;

  return (
    <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          <h3 className="font-display font-semibold text-base text-zinc-100">Credit Balance</h3>
        </div>
        {daysRemaining !== null ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {daysRemaining}d left
          </span>
        ) : (
          <span className="text-xs text-zinc-400 capitalize">{user.plan || 'free'} tier</span>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Lifetime Consumption</span>
            <span className="font-mono tabular-nums">{usagePercentage}%</span>
          </div>
          <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              style={{ width: `${usagePercentage}%` }}
              className="h-full bg-emerald-500 transition-all duration-300"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-lg bg-[#141418] border border-zinc-800/60 space-y-1">
            <p className="text-xs text-zinc-400">Available</p>
            <p className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">
              {availableCredits.toLocaleString()}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#141418] border border-zinc-800/60 space-y-1">
            <p className="text-xs text-zinc-400">Reserved</p>
            <p className="text-xl font-mono font-semibold text-amber-400 tabular-nums">
              {reservedCredits.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#141418] border border-zinc-800/60">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <TrendingUp className="w-3.5 h-3.5 text-zinc-400" />
            <span>Lifetime Rendered</span>
          </div>
          <span className="font-mono text-sm text-zinc-200 tabular-nums">
            {usedCredits.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsRefillOpen(true)}
          className="w-full py-2.5 px-4 bg-zinc-100 text-zinc-950 rounded-lg font-semibold text-xs hover:bg-white transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Buy Credits via Polar.sh
        </button>
      </div>

      {expiryDate ? (
        <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-amber-300">Monthly Reset Cycle</p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Subscription credits reset on {expiryDate.toLocaleDateString()} with 0-day rollover.
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-zinc-500 leading-relaxed">
          One-time pack credits never expire. Monthly plans reset on each billing date.
        </p>
      )}

      <CreditRefillModal isOpen={isRefillOpen} onClose={() => setIsRefillOpen(false)} />
    </div>
  );
}
