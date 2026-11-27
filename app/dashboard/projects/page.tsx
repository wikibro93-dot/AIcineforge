'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { getUserFilms } from '@/lib/services';
import {
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Film,
  Search,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import CreditUsageTracker from '@/components/dashboard/CreditUsageTracker';

function StatusText({ status }: { status: string }) {
  const configs: Record<string, { color: string; icon: React.ComponentType<{ className?: string }>; label: string }> = {
    pending: { color: 'text-zinc-400', icon: Clock, label: 'Pending' },
    scripting: { color: 'text-sky-400', icon: Clock, label: 'Scripting' },
    producing: { color: 'text-amber-400', icon: Loader2, label: 'Producing' },
    completed: { color: 'text-emerald-400', icon: CheckCircle2, label: 'Completed' },
    failed: { color: 'text-red-400', icon: AlertCircle, label: 'Failed' },
  };

  const config = configs[status] || configs.scripting;
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${config.color}`}>
      <Icon className={`w-3.5 h-3.5 ${status === 'producing' ? 'animate-spin' : ''}`} />
      {config.label}
    </span>
  );
}

export default function ProjectsPage() {
  const { user, firebaseUser, loading: authLoading, signIn } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'producing' | 'scripting' | 'completed'>('all');

  useEffect(() => {
    async function fetchAllProjects() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const films = await getUserFilms(user.id);
        const sorted = films.sort((a, b) => {
          const dateA = a.createdAt?.toDate?.() ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const dateB = b.createdAt?.toDate?.() ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        setProjects(sorted);
      } catch (error) {
        console.error('Error fetching projects:', error);
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      fetchAllProjects();
    }
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 bg-[#111114] border border-zinc-800/80 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-[#111114] border border-zinc-800/80 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !user) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="text-xl font-display font-bold text-zinc-100">Sign in to view projects</h1>
        <p className="text-sm text-zinc-400">Access your multi-scene films and production bibles.</p>
        <button
          type="button"
          onClick={signIn}
          className="px-5 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const filteredProjects = projects.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.director?.toLowerCase().includes(q) ||
      p.genre?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100">
            Film Projects
          </h1>
          <p className="text-sm text-zinc-400">
            Manage multi-scene screenplays, cast continuity, and rendered outputs.
          </p>
        </div>

        <Link
          href="/dashboard/generate"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Film Project
        </Link>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="inline-flex items-center p-1 bg-[#111114] border border-zinc-800 rounded-lg self-start overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter projects by status"
        >
          {(['all', 'producing', 'scripting', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by title, director, genre..."
            aria-label="Filter film projects"
            className="w-full bg-[#111114] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3">
          {filteredProjects.length === 0 ? (
            <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
                <Film className="w-6 h-6 text-zinc-500" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-display font-semibold text-zinc-100">
                  {projects.length === 0 ? 'No film projects yet' : 'No matching projects'}
                </h2>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  {projects.length === 0
                    ? 'Assemble your cast and generate your first multi-scene screenplay.'
                    : 'Adjust your status filter or search query to locate a project.'}
                </p>
              </div>
              {projects.length === 0 && (
                <Link
                  href="/dashboard/generate"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create First Film
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filteredProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/dashboard/films/${project.id}`}
                  className="group block bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden hover:border-zinc-700 transition-colors"
                >
                  <div className="aspect-video bg-zinc-900 relative overflow-hidden">
                    <Image
                      src={project.thumbnailUrl || '/images/project_backdrop_default_1795780199498.jpg'}
                      alt={project.title || 'Film project cover'}
                      fill
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111114]/90 via-black/20 to-transparent" />
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span className="capitalize">
                          {project.genre || 'Cinematic'}
                          {project.director ? ` · Dir. ${project.director}` : ''}
                        </span>
                        <StatusText status={project.status} />
                      </div>
                      <h3 className="text-base font-display font-semibold text-zinc-100 truncate">
                        {project.title || 'Untitled Masterpiece'}
                      </h3>
                      <p className="text-zinc-400 text-xs line-clamp-2 min-h-[2rem] leading-relaxed">
                        {project.description || project.prompt || 'No treatment description provided.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
                      <span className="font-mono text-zinc-500 tabular-nums">
                        {project.createdAt?.toDate
                          ? project.createdAt.toDate().toLocaleDateString()
                          : 'Recently'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-zinc-300 group-hover:text-emerald-400 font-medium transition-colors">
                        Open Workspace
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24">
            <CreditUsageTracker />
          </div>
        </div>
      </div>
    </div>
  );
}
