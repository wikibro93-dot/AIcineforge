'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/firebase-provider';
import {
  LayoutGrid,
  FolderKanban,
  PlusSquare,
  CreditCard,
  User,
  ShieldCheck,
  LogOut,
  LogIn,
  Menu,
  X,
  AlertTriangle,
  Zap,
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, firebaseUser, loading, signIn, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const availableCredits = Math.max(0, (user?.credits || 0) - (user?.creditsReserved || 0));

  const navItems = [
    { href: '/dashboard', label: 'Overview', icon: LayoutGrid, exact: true },
    { href: '/dashboard/projects', label: 'Projects', icon: FolderKanban },
    { href: '/dashboard/generate', label: 'New Film', icon: PlusSquare },
    { href: '/dashboard/credits', label: 'Credits & Billing', icon: CreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: User },
  ];

  if (user?.role === 'admin') {
    navItems.push({ href: '/dashboard/admin', label: 'Admin Console', icon: ShieldCheck });
  }

  const isActive = (item: { href: string; exact?: boolean }) => {
    if (item.exact) return pathname === item.href;
    return pathname.startsWith(item.href);
  };

  const getBreadcrumb = () => {
    if (pathname === '/dashboard') return 'Studio / Overview';
    if (pathname.startsWith('/dashboard/projects')) return 'Studio / Projects';
    if (pathname.startsWith('/dashboard/generate')) return 'Studio / New Film';
    if (pathname.startsWith('/dashboard/credits')) return 'Studio / Credits & Billing';
    if (pathname.startsWith('/dashboard/profile')) return 'Studio / Account Profile';
    if (pathname.startsWith('/dashboard/admin')) return 'Studio / Admin Console';
    if (pathname.startsWith('/dashboard/films/')) return 'Studio / Projects / Production Workspace';
    return 'Studio';
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-zinc-800/80 bg-[#0B0B0E] sticky top-0 h-screen print:hidden">
        <div className="h-16 px-6 flex items-center border-b border-zinc-800/80">
          <Link
            href="/"
            className="text-base font-display font-bold tracking-tight text-zinc-100 whitespace-nowrap"
          >
            CineForge AI
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Studio navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-zinc-800/90 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-400' : 'text-zinc-500'}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Credit & Account Card */}
        <div className="p-4 border-t border-zinc-800/80 space-y-3">
          {firebaseUser && (
            <Link
              href="/dashboard/credits"
              className="block p-3.5 rounded-lg bg-[#111114] border border-zinc-800/80 hover:border-zinc-700 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Available Credits</span>
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xl font-mono font-semibold text-zinc-100 tabular-nums">
                {availableCredits.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500 capitalize">
                {user?.plan || 'free'} tier
              </p>
            </Link>
          )}

          {loading ? (
            <div className="h-10 bg-zinc-900 rounded-lg animate-pulse" />
          ) : firebaseUser ? (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200 truncate">
                  {user?.displayName || firebaseUser.displayName || 'Director'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">{firebaseUser.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-lg transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="w-full py-2.5 px-3 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-white transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 px-4 sm:px-8 border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              aria-label="Toggle workspace navigation"
              className="lg:hidden p-2 text-zinc-400 hover:text-zinc-100 border border-zinc-800 rounded-lg"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <p className="text-xs sm:text-sm font-medium text-zinc-400 truncate">
              {getBreadcrumb()}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser ? (
              <>
                <Link
                  href="/dashboard/credits"
                  className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111114] border border-zinc-800 text-xs font-mono text-zinc-200 hover:border-zinc-700 transition-colors tabular-nums whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  {availableCredits.toLocaleString()} credits
                </Link>
                <Link
                  href="/dashboard/generate"
                  className="px-3.5 py-2 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
                >
                  New Film
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={signIn}
                className="px-3.5 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-b border-zinc-800 bg-[#0B0B0E] px-4 py-4 space-y-1 print:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Suspended Account Notice */}
        {user?.role === 'suspended' && (
          <div className="mx-4 sm:mx-8 mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-red-300">Account Suspended</p>
              <p className="text-zinc-400">
                Your studio account is currently suspended from creating or modifying projects. Contact support at waqasali5991@gmail.com for review.
              </p>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
