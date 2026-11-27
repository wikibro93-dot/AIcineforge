'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { Zap, Check, ShieldCheck, ExternalLink, Clock } from 'lucide-react';
import {
  ONE_TIME_PACKS,
  SUBSCRIPTION_PLANS,
  buildPolarCheckoutUrl,
} from '@/lib/polar-plans';

export default function CreditsPage() {
  const { user, signIn } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'one-time' | 'subscription'>('one-time');

  const currentPlans = billingCycle === 'one-time' ? ONE_TIME_PACKS : SUBSCRIPTION_PLANS;
  const availableCredits = Math.max(0, (user?.credits || 0) - (user?.creditsReserved || 0));

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      {/* Header & Current Balance */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-zinc-800/80 pb-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-emerald-400">Polar.sh Billing & Credits</p>
          <h1 className="text-3xl font-display font-bold tracking-tight text-zinc-100">
            Credits & Studio Plans
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            1 credit renders 1 second of cinematic video. One-time packs never expire; monthly subscription credits reset on your billing cycle date with zero rollover.
          </p>
        </div>

        {user && (
          <div className="bg-[#111114] border border-zinc-800/80 rounded-xl px-5 py-4 flex items-center gap-6 shrink-0">
            <div>
              <p className="text-xs text-zinc-400">Available Balance</p>
              <p className="text-2xl font-mono font-bold text-emerald-400 tabular-nums">
                {availableCredits.toLocaleString()}
              </p>
            </div>
            <div className="w-px h-9 bg-zinc-800" />
            <div>
              <p className="text-xs text-zinc-400">Reserved</p>
              <p className="text-lg font-mono font-semibold text-zinc-200 tabular-nums">
                {(user.creditsReserved || 0).toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Billing Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center p-1 bg-[#111114] border border-zinc-800 rounded-lg self-start"
          role="tablist"
          aria-label="Purchase type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={billingCycle === 'one-time'}
            onClick={() => setBillingCycle('one-time')}
            className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              billingCycle === 'one-time'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            One-Time Packs (Never Expire)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={billingCycle === 'subscription'}
            onClick={() => setBillingCycle('subscription')}
            className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              billingCycle === 'subscription'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Monthly Subscriptions (0-Day Rollover)
          </button>
        </div>

        <p className="text-xs text-zinc-500">
          Checkout links attach your account ID and email automatically.
        </p>
      </div>

      {/* Product Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {currentPlans.map((pack) => {
          const checkoutUrl = buildPolarCheckoutUrl(pack, user);
          return (
            <div
              key={pack.id}
              className={`bg-[#111114] border rounded-xl p-7 flex flex-col justify-between transition-colors ${
                pack.popular
                  ? 'border-emerald-500/50'
                  : 'border-zinc-800/80 hover:border-zinc-700'
              }`}
            >
              <div className="space-y-6">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-display font-semibold text-zinc-100">{pack.name}</h2>
                    {pack.popular && (
                      <span className="text-xs font-medium text-emerald-400">Most Popular</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">{pack.targetAudience}</p>
                </div>

                <div className="flex items-baseline gap-1.5 pb-5 border-b border-zinc-800/80">
                  <span className="text-4xl font-display font-bold text-zinc-100 tabular-nums">
                    ${pack.price}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {billingCycle === 'subscription' ? '/ month' : 'one-time'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-emerald-400">
                  <Zap className="w-4 h-4 shrink-0" />
                  <span className="text-base font-mono font-semibold tabular-nums">
                    {pack.credits.toLocaleString()} Credits
                  </span>
                </div>

                <p className="text-sm text-zinc-400 leading-relaxed">{pack.description}</p>

                <ul className="space-y-2.5 text-xs text-zinc-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{pack.limits.resolution}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{pack.limits.rollover}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{pack.limits.queue}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Full commercial usage rights</span>
                  </li>
                </ul>
              </div>

              {user ? (
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-8 w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                    pack.popular
                      ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                      : 'bg-zinc-900 text-zinc-100 border border-zinc-800 hover:bg-zinc-800'
                  }`}
                >
                  <span>
                    {billingCycle === 'subscription' ? 'Subscribe via Polar.sh' : 'Buy Pack via Polar.sh'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={signIn}
                  className="mt-8 w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-zinc-100 text-zinc-950 hover:bg-white transition-colors"
                >
                  Sign In to Purchase
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Billing Guarantees */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-zinc-800/80">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-zinc-100">Polar.sh Merchant of Record</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Global VAT/sales tax compliance, instant receipts, and encrypted checkout hosted by Polar.sh.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-zinc-100">Atomic Credit Fulfillment</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Verified webhooks credit your Firestore balance immediately with idempotent order deduplication.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-zinc-100">Clear Expiration Rules</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              One-time packs never expire. Subscription credits reset on your monthly renewal date.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
