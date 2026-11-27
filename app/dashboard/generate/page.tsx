'use client';

import React, { useEffect } from 'react';
import FilmGenerationForm from '@/components/generate/film-generation-form';
import { useAuth } from '@/components/providers/firebase-provider';

export default function GeneratePage() {
  const { firebaseUser, loading, signIn } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      signIn();
    }
  }, [firebaseUser, loading, signIn]);

  if (loading || !firebaseUser) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6">
        <div className="w-8 h-8 border-2 border-zinc-800 border-t-emerald-400 rounded-full animate-spin" />
        <p className="text-xs text-zinc-400">Connecting to your studio workspace...</p>
      </div>
    );
  }

  return (
    <div className="py-10 px-6">
      <FilmGenerationForm />
    </div>
  );
}
