'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/providers/toast-provider';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { success, error } = useToast();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      error('Please enter a valid email address.', 'Invalid Email');
      return;
    }
    setSubscribed(true);
    setEmail('');
    success('Subscribed to CineForge release notes.', 'Subscribed');
  };

  return (
    <footer className="bg-[#09090B] border-t border-zinc-800/80 pt-16 pb-10 px-6 print:hidden">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-zinc-800/60">
        {/* Brand Column */}
        <div className="md:col-span-4 space-y-4">
          <Link
            href="/"
            className="inline-block text-lg font-display font-bold tracking-tight text-zinc-100 whitespace-nowrap"
          >
            CineForge AI
          </Link>
          <p className="text-zinc-400 text-sm leading-relaxed max-w-xs">
            Multi-scene film orchestration, persistent character casting, and production-grade storyboarding for studios and independent directors.
          </p>
        </div>

        {/* Workspace Links */}
        <div className="md:col-span-2 space-y-4">
          <h4 className="text-xs font-semibold text-zinc-400">Studio</h4>
          <ul className="space-y-3 text-sm">
            <li>
              <Link href="/dashboard" className="text-zinc-300 hover:text-white transition-colors">
                Overview
              </Link>
            </li>
            <li>
              <Link href="/dashboard/generate" className="text-zinc-300 hover:text-white transition-colors">
                New Film Project
              </Link>
            </li>
            <li>
              <Link href="/dashboard/projects" className="text-zinc-300 hover:text-white transition-colors">
                My Projects
              </Link>
            </li>
            <li>
              <Link href="/dashboard/credits" className="text-zinc-300 hover:text-white transition-colors">
                Pricing & Credits
              </Link>
            </li>
          </ul>
        </div>

        {/* Legal & Support */}
        <div className="md:col-span-2 space-y-4">
          <h4 className="text-xs font-semibold text-zinc-400">Company</h4>
          <ul className="space-y-3 text-sm">
            <li>
              <Link href="/#capabilities" className="text-zinc-300 hover:text-white transition-colors">
                Capabilities
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-zinc-300 hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-zinc-300 hover:text-white transition-colors">
                Terms of Service
              </Link>
            </li>
            <li>
              <a
                href="mailto:waqasali5991@gmail.com"
                className="text-zinc-300 hover:text-white transition-colors"
              >
                Support
              </a>
            </li>
          </ul>
        </div>

        {/* Release Notes Form */}
        <div className="md:col-span-4 space-y-3">
          <h4 className="text-xs font-semibold text-zinc-400">Production Updates</h4>
          <p className="text-zinc-400 text-sm">
            Receive model pipeline updates and release changelogs.
          </p>
          {subscribed ? (
            <div className="flex items-center gap-2 text-sm text-emerald-400 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>You are subscribed to release notes.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@studio.com"
                className="bg-[#111114] border border-zinc-800 rounded-lg px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 transition-colors w-full"
              />
              <button
                type="submit"
                aria-label="Subscribe to release notes"
                className="px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-sm font-medium hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Subscribe
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
        <span>© {currentYear} CineForge AI. All rights reserved.</span>
        <div className="flex items-center gap-6">
          <Link href="/privacy" className="hover:text-zinc-300 transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-zinc-300 transition-colors">
            Terms
          </Link>
          <span>Billing powered by Polar.sh</span>
        </div>
      </div>
    </footer>
  );
}
