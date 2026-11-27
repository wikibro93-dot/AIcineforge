'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { ONE_TIME_PACKS, SUBSCRIPTION_PLANS } from '@/lib/polar-plans';

export default function PricingSection() {
  const [mode, setMode] = useState<'one-time' | 'subscription'>('one-time');
  const plans = mode === 'one-time' ? ONE_TIME_PACKS : SUBSCRIPTION_PLANS;

  return (
    <section className="py-24 px-6 max-w-7xl mx-auto border-t border-zinc-800/80" id="pricing">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium text-emerald-400">Transparent Production Billing</p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-zinc-100">
            Predictable credit packs and studio subscriptions.
          </h2>
          <p className="text-base text-zinc-400 leading-relaxed">
            One-time credit packs never expire. Monthly subscriptions reset on your billing cycle with zero rollover. All checkout and invoicing is handled securely by Polar.sh.
          </p>
        </div>

        {/* Interactive Segmented Control */}
        <div
          className="inline-flex items-center p-1 bg-[#111114] border border-zinc-800 rounded-lg self-start md:self-auto"
          role="tablist"
          aria-label="Billing cadence"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'one-time'}
            onClick={() => setMode('one-time')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'one-time'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            One-Time Packs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'subscription'}
            onClick={() => setMode('subscription')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'subscription'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Monthly Plans
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-[#111114] border rounded-xl p-8 flex flex-col justify-between transition-colors ${
              plan.popular
                ? 'border-emerald-500/50'
                : 'border-zinc-800/80 hover:border-zinc-700'
            }`}
          >
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-display font-semibold text-zinc-100">{plan.name}</h3>
                  {plan.popular && (
                    <span className="text-xs font-medium text-emerald-400">Recommended</span>
                  )}
                </div>
                <p className="text-xs text-zinc-400">{plan.targetAudience}</p>
              </div>

              <div className="flex items-baseline gap-1.5 pb-6 border-b border-zinc-800/80">
                <span className="text-4xl font-display font-bold tracking-tight text-zinc-100 tabular-nums">
                  ${plan.price}
                </span>
                <span className="text-sm text-zinc-400">
                  {plan.billingType === 'subscription' ? '/ month' : 'one-time'}
                </span>
              </div>

              <p className="text-sm text-zinc-400 leading-relaxed">{plan.description}</p>

              <dl className="space-y-3 text-sm pt-2">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Allocation</dt>
                  <dd className="font-mono font-semibold text-zinc-100 tabular-nums">
                    {plan.credits.toLocaleString()} credits
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Resolution</dt>
                  <dd className="text-zinc-200">{plan.limits.resolution}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Expiration</dt>
                  <dd className="text-zinc-200">{plan.limits.rollover}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Render Priority</dt>
                  <dd className="text-zinc-200">{plan.limits.queue}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Commercial License</dt>
                  <dd className="inline-flex items-center gap-1.5 text-emerald-400">
                    <Check className="w-4 h-4" />
                    Included
                  </dd>
                </div>
              </dl>
            </div>

            <Link
              href="/dashboard/credits"
              className={`mt-8 w-full py-2.5 px-4 rounded-lg text-sm font-medium text-center transition-colors whitespace-nowrap ${
                plan.popular
                  ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                  : 'bg-zinc-900 text-zinc-100 border border-zinc-800 hover:bg-zinc-800'
              }`}
            >
              {plan.billingType === 'subscription' ? 'Select Monthly Plan' : 'Purchase Credit Pack'}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
