'use client';

import React from 'react';
import { Shield, Lock, Eye, Database, Share2, Mail } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#09090B] py-16 px-6">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="space-y-3 border-b border-zinc-800/80 pb-8">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
            <Shield className="w-4 h-4" />
            Privacy & Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-zinc-100">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-400">Last Updated: May 2026</p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-8 sm:p-10 space-y-10 text-sm text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Eye className="w-4 h-4 text-zinc-400" />
              1. Information We Collect
            </h2>
            <p className="text-zinc-400">
              We collect information required to operate your CineForge AI studio workspace:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
              <li>
                <strong className="text-zinc-200">Account Information:</strong> Name, email address, and profile avatar via Google Authentication.
              </li>
              <li>
                <strong className="text-zinc-200">Production Assets:</strong> Scripts, visual prompts, character portraits, storyboards, and rendered video clips.
              </li>
              <li>
                <strong className="text-zinc-200">Billing Metadata:</strong> Polar.sh order IDs, subscription status, and credit ledger transactions (we never store raw payment card numbers).
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-zinc-400" />
              2. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
              <li>To execute queued AI video, storyboard, and audio generation jobs.</li>
              <li>To verify Polar.sh payments and synchronize credit balances and billing expirations.</li>
              <li>To enforce platform security, prevent abuse, and maintain project isolation.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Database className="w-4 h-4 text-zinc-400" />
              3. Data Storage and Security
            </h2>
            <p className="text-zinc-400">
              Project metadata and user ledgers are stored in Google Cloud Firestore protected by role-based security rules. Uploaded portraits, storyboards, and video renders are stored in Firebase Cloud Storage. We do not sell personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Share2 className="w-4 h-4 text-zinc-400" />
              4. Third-Party Subprocessors
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
              <li>
                <strong className="text-zinc-200">Polar.sh:</strong> Merchant of Record for checkout, subscriptions, invoicing, and tax compliance.
              </li>
              <li>
                <strong className="text-zinc-200">Google Gemini & Veo APIs:</strong> AI script, image, audio, and video generation models.
              </li>
              <li>
                <strong className="text-zinc-200">Firebase (Google Cloud):</strong> Authentication, Firestore database, Cloud Functions, and Cloud Storage.
              </li>
              <li>
                <strong className="text-zinc-200">Vercel:</strong> Web application hosting and edge delivery.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display font-semibold text-zinc-100 flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-zinc-400" />
              5. Contact Us
            </h2>
            <p className="text-zinc-400">
              For privacy inquiries or data deletion requests, contact us at{' '}
              <a href="mailto:waqasali5991@gmail.com" className="text-zinc-200 underline underline-offset-4">
                waqasali5991@gmail.com
              </a>.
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
