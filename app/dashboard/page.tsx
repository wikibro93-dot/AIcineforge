'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/firebase-provider';
import { getUserFilms } from '@/lib/services';
import { Plus, Film, Zap, CreditCard, ChevronRight, FolderOpen, Clock } from 'lucide-react';

export default function DashboardOverviewPage() {
  const { user, firebaseUser, loading: authLoading, signIn } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const films = await getUserFilms(user.id);
        setProjects(films);
      } catch (err) {
        console.error('Overview load error:', err);
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      load();
    }
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="h-8 w-56 bg-zinc-900 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-[#111114] border border-zinc-800/80 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-[#111114] border border-zinc-800/80 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="text-2xl font-display font-bold text-zinc-100">Sign in to CineForge Studio</h1>
        <p className="text-sm text-zinc-400">
          Access your multi-scene film projects, character cast dossiers, and Polar credit balance.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="px-6 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg text-sm font-semibold hover:bg-emerald-400 transition-colors"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const availableCredits = Math.max(0, (user.credits || 0) - (user.creditsReserved || 0));
  const reservedCredits = user.creditsReserved || 0;
  const activeProductions = projects.filter((p) => p.status === 'producing' || p.status === 'scripting').length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100">
            Studio Overview
          </h1>
          <p className="text-sm text-zinc-400">
            Welcome back, {user.displayName || 'Director'}. Manage active film productions and render credits.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/credits"
            className="px-4 py-2 bg-[#111114] border border-zinc-800 text-zinc-200 rounded-lg text-xs font-medium hover:border-zinc-700 transition-colors whitespace-nowrap"
          >
            Buy Credits
          </Link>
          <Link
            href="/dashboard/generate"
            className="px-4 py-2 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-400 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Film Project
          </Link>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Available Credits</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {availableCredits.toLocaleString()}
          </p>
          <p className="text-xs text-zinc-500">Ready for scene generation</p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Reserved Credits</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {reservedCredits.toLocaleString()}
          </p>
          <p className="text-xs text-zinc-500">Locked in active queue jobs</p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Film Projects</span>
            <Film className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {projects.length}
          </p>
          <p className="text-xs text-zinc-500 tabular-nums">{activeProductions} in active production</p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Billing Tier</span>
            <CreditCard className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="text-2xl font-display font-semibold text-zinc-100 capitalize">
            {user.plan || 'free'}
          </p>
          <p className="text-xs text-zinc-500">
            {user.creditsExpiry
              ? `Resets ${new Date(user.creditsExpiry).toLocaleDateString()}`
              : 'Pack credits never expire'}
          </p>
        </div>
      </div>

      {/* Zero-Credit Prompt Banner */}
      {availableCredits === 0 && (
        <div className="bg-[#111114] border border-amber-500/30 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-zinc-100">Add credits to start rendering scenes</h2>
            <p className="text-xs text-zinc-400">
              New accounts start with 0 render credits. Choose a Starter pack ($10 for 200 credits) or monthly studio plan via Polar.sh.
            </p>
          </div>
          <Link
            href="/dashboard/credits"
            className="px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            View Plans
          </Link>
        </div>
      )}

      {/* Recent Projects Table */}
      <section className="bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-zinc-100">Recent Productions</h2>
          <Link
            href="/dashboard/projects"
            className="text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            View all projects
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <FolderOpen className="w-8 h-8 text-zinc-600 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-200">No film projects created yet</p>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                Assemble your cast, draft your 3-scene treatment, and launch your first production workspace.
              </p>
            </div>
            <Link
              href="/dashboard/generate"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create First Film
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800/80 text-xs text-zinc-400">
                  <th className="py-3 px-6 font-medium">Project Title</th>
                  <th className="py-3 px-4 font-medium">Genre</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Created</th>
                  <th className="py-3 px-6 font-medium text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-sm">
                {projects.slice(0, 6).map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-900/50 transition-colors">
                    <td className="py-3 px-6 font-medium text-zinc-100">{p.title || 'Untitled Project'}</td>
                    <td className="py-3 px-4 text-zinc-400 capitalize">{p.genre || 'cinematic'}</td>
                    <td className="py-3 px-4 text-zinc-300 capitalize">{p.status || 'draft'}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-400 tabular-nums">
                      {p.createdAt?.toDate
                        ? p.createdAt.toDate().toLocaleDateString()
                        : 'Recent'}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <Link
                        href={`/dashboard/films/${p.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        Open
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
