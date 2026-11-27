'use client';

import React, { useEffect } from 'react';
import FilmGenerationForm from '@/components/generate/film-generation-form';
import { useAuth } from '@/components/providers/firebase-provider';
import Link from 'next/link';

export default function GeneratePage() {
  const { firebaseUser, loading, signIn } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      signIn();
    }
  }, [firebaseUser, loading, signIn]);

  if (loading || !firebaseUser) {
    return (
      <main className="min-h-screen bg-[#09090B] flex flex-col items-center justify-center gap-4 px-6">
        <div className="w-8 h-8 border-2 border-zinc-800 border-t-emerald-400 rounded-full animate-spin" />
        <button
          type="button"
          onClick={signIn}
          className="px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold"
        >
          Sign In with Google
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090B] pb-20">
      <header className="h-16 px-6 border-b border-zinc-800/80 flex items-center justify-between max-w-7xl mx-auto">
        <Link href="/" className="text-lg font-display font-bold tracking-tight text-zinc-100">
          CineForge AI
        </Link>
        <Link
          href="/dashboard"
          className="text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          Back to Studio
        </Link>
      </header>
      <div className="pt-10 px-6">
        <FilmGenerationForm />
      </div>
    </main>
  );
}
