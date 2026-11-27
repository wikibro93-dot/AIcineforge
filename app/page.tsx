'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { ChevronRight, Menu, X, ArrowUpRight, Film, Layers, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import PricingSection from '@/components/PricingSection';

export default function LandingPage() {
  const { user, firebaseUser, signIn, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <main className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="text-lg font-display font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0"
          >
            CineForge AI
          </Link>

          {/* Zone 2: 4-5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#capabilities"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <Link
              href="/dashboard/projects"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Projects
            </Link>
            <a
              href="#pricing"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            {user?.role === 'admin' && (
              <Link
                href="/dashboard/admin"
                className="text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                Admin
              </Link>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {loading ? (
              <div className="h-9 w-28 bg-zinc-900 border border-zinc-800 rounded-lg animate-pulse" />
            ) : firebaseUser ? (
              <Link
                href="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                Open Studio
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={signIn}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                Sign In with Google
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2.5 text-zinc-400 hover:text-zinc-100 border border-zinc-800 rounded-lg"
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-zinc-800 bg-[#09090B] px-6 py-5 space-y-4">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a
                href="#capabilities"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 text-zinc-300 hover:text-white"
              >
                Capabilities
              </a>
              <a
                href="#workflow"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 text-zinc-300 hover:text-white"
              >
                Workflow
              </a>
              <Link
                href="/dashboard/projects"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 text-zinc-300 hover:text-white"
              >
                Projects
              </Link>
              <a
                href="#pricing"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 text-zinc-300 hover:text-white"
              >
                Pricing
              </a>
            </div>
            <div className="pt-3 border-t border-zinc-800">
              {firebaseUser ? (
                <Link
                  href="/dashboard"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full py-2.5 px-4 bg-zinc-100 text-zinc-950 rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
                >
                  Open Studio
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    signIn();
                    setIsMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-4 bg-zinc-100 text-zinc-950 rounded-lg text-sm font-semibold"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
            <div className="space-y-5">
              <p className="text-xs font-medium text-emerald-400">
                Multi-Scene AI Film Production Suite
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.75rem)] font-display font-bold tracking-tight leading-[1.06] text-zinc-100">
                Direct long-form AI films with persistent cast continuity.
              </h1>
              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Write screenplays, lock character likeness across every shot, engineer scene-level visual prompts, and render queued clips into a unified production bible.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/dashboard/generate"
                className="px-6 py-3 bg-emerald-500 text-zinc-950 rounded-lg text-sm font-semibold inline-flex items-center gap-2 hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                Create Film Project
                <ChevronRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard/credits"
                className="px-5 py-3 bg-[#111114] border border-zinc-800 text-zinc-200 rounded-lg text-sm font-medium hover:border-zinc-700 transition-colors whitespace-nowrap"
              >
                View Credit Packs
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-zinc-800 bg-[#111114]">
              <Image
                src="/images/hero_cineforge_studio_1795780198104.jpg"
                alt="CineForge AI color grading and scene orchestration suite"
                fill
                priority
                className="object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 text-xs text-zinc-300">
                <span>Scene-by-Scene Continuity Pipeline</span>
                <span className="font-mono text-zinc-400 tabular-nums">16:9 · 21:9 · 9:16</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Studio Metrics Strip */}
        <div className="mt-14 pt-10 border-t border-zinc-800/80 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <p className="text-2xl font-display font-bold text-zinc-100 tabular-nums">1 Credit</p>
            <p className="text-xs text-zinc-400">Per second of rendered narrative</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-display font-bold text-zinc-100 tabular-nums">4 Formats</p>
            <p className="text-xs text-zinc-400">16:9, 21:9, 9:16, and 1:1 framing</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-display font-bold text-zinc-100 tabular-nums">Cloud Queue</p>
            <p className="text-xs text-zinc-400">Async Veo workers & Storage delivery</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-display font-bold text-zinc-100 tabular-nums">PDF Bible</p>
            <p className="text-xs text-zinc-400">Exportable script & cast dossier</p>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section id="capabilities" className="max-w-7xl mx-auto px-6 py-20 border-t border-zinc-800/80">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-medium text-emerald-400">Production Architecture</p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-zinc-100">
            Built for continuity across scenes, not isolated one-off clips.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Primary Wide Card */}
          <div className="lg:col-span-2 bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden flex flex-col">
            <div className="relative h-64 sm:h-72 w-full bg-zinc-900">
              <Image
                src="/images/bento_narrative_pipeline_1795780199190.jpg"
                alt="Storyboard table and multi-scene narrative script workspace"
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-black/30 to-transparent" />
            </div>
            <div className="p-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>01</span>
                <span aria-hidden="true">/</span>
                <span>Multi-Scene Script & Storyboard Engine</span>
              </div>
              <h3 className="text-xl font-display font-semibold text-zinc-100">
                Inline screenplay editing with decoupled visual prompt engineering
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
                Write dialogue independently from camera blocking, shot types, lighting direction, and atmospheric mood. Reorder scenes via touch-ready drag-and-drop and preview pre-visualization frames before committing render credits.
              </p>
            </div>
          </div>

          {/* Secondary Tall Card */}
          <div className="lg:col-span-1 bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden flex flex-col">
            <div className="relative h-64 sm:h-72 w-full bg-zinc-900">
              <Image
                src="/images/bento_cast_continuity_1795780199618.jpg"
                alt="Character portrait lighting test for consistent cast continuity"
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-black/30 to-transparent" />
            </div>
            <div className="p-7 space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>02</span>
                <span aria-hidden="true">/</span>
                <span>Cast Continuity</span>
              </div>
              <h3 className="text-xl font-display font-semibold text-zinc-100">
                Persistent character dossiers across every scene
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Define facial traits, wardrobe, and director instructions once. Assign cast per scene so only active characters are injected into each generation prompt.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Numbered Mechanism-to-Outcome Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-6 py-20 border-t border-zinc-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-emerald-400">Studio Workflow</p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100">
              From raw treatment to cloud-rendered cut.
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Every project progresses through deterministic stages backed by persistent storage and atomic credit reservation.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-zinc-800/80 border-y border-zinc-800/80">
            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-4 flex items-center gap-3">
                <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="text-sm font-semibold text-zinc-100">01. Cast & Bible Setup</span>
              </div>
              <p className="sm:col-span-8 text-sm text-zinc-400 leading-relaxed">
                Upload reference portraits or generate character sheets stored directly in Cloud Storage, paired with locked physical descriptions and dialogue cues.
              </p>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-4 flex items-center gap-3">
                <SlidersHorizontal className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="text-sm font-semibold text-zinc-100">02. Scene Prompting</span>
              </div>
              <p className="sm:col-span-8 text-sm text-zinc-400 leading-relaxed">
                Edit scripts inline, configure shot framing, refine visual direction with AI prompt enhancement, and generate preview storyboards per scene.
              </p>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-4 flex items-center gap-3">
                <Film className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="text-sm font-semibold text-zinc-100">03. Queued Video Render</span>
              </div>
              <p className="sm:col-span-8 text-sm text-zinc-400 leading-relaxed">
                Submit scenes to the background generation queue. Progress updates stream live to your workspace while completed clips persist to Cloud Storage.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PricingSection />
    </main>
  );
}
