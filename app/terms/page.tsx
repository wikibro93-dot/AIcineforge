'use client';

import React from 'react';
import { Shield, FileText, Scale, AlertCircle, CreditCard } from 'lucide-react';
import Link from 'next/link';

export default function TermsOfService() {
  return (
    <main className="min-h-screen bg-[#09090B] py-16 px-6">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="space-y-3 border-b border-zinc-800/80 pb-8">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
            <Scale className="w-4 h-4" />
            Legal Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-zinc-100">
            Terms of Service
          </h1>
          <p className="text-sm text-zinc-400">Last Updated: May 2026</p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-8 sm:p-10 space-y-10 text-sm text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-zinc-400" />
              1. Acceptance of Terms
            </h2>
            <p className="text-zinc-400">
              By accessing or using CineForge AI (&quot;the Service&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not access the studio platform.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <CreditCard className="w-4 h-4 text-zinc-400" />
              2. Billing, Credits & Polar.sh Processing
            </h2>
            <p className="text-zinc-400">
              All paid credit packs and monthly subscriptions are processed through our Merchant of Record,{' '}
              <strong className="text-zinc-200">Polar.sh</strong>. By completing checkout on Polar.sh, you also agree to Polar&apos;s buyer terms and applicable tax handling.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
              <li>
                <strong className="text-zinc-200">One-Time Credit Packs:</strong> Purchased pack credits remain in your account balance and do not expire.
              </li>
              <li>
                <strong className="text-zinc-200">Monthly Subscriptions:</strong> Subscription credits are granted at the start of each billing cycle and reset to your plan allowance on renewal (0-day rollover).
              </li>
              <li>
                <strong className="text-zinc-200">Credit Reservation:</strong> Credits are reserved when a generation job is queued and settled upon successful video completion. Failed jobs automatically release reserved credits.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-zinc-400" />
              3. AI Content Generation & Acceptable Use
            </h2>
            <p className="text-zinc-400">
              You retain commercial rights to the films, storyboards, and scripts you create using paid credits, subject to underlying AI provider terms. You agree not to use the Service to generate:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
              <li>Sexually explicit, non-consensual, or exploitative content.</li>
              <li>Content that promotes hate speech, violence, harassment, or illegal acts.</li>
              <li>Material that infringes third-party copyrights, trademarks, or publicity rights.</li>
              <li>Deceptive impersonations or harmful synthetic media.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-zinc-400" />
              4. Account Suspension & Limitation of Liability
            </h2>
            <p className="text-zinc-400">
              We reserve the right to suspend accounts that violate acceptable use policies or attempt to abuse billing webhooks or generation quotas. CineForge AI is provided &quot;as is&quot; without warranties of any kind.
            </p>
          </section>

          <div className="pt-6 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
            <span>© {new Date().getFullYear()} CineForge AI</span>
            <Link href="/" className="text-zinc-300 hover:text-white font-medium transition-colors">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
