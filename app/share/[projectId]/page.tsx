'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';
import {
  Film,
  Clapperboard,
  MapPin,
  Camera,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import ProductionBible from '@/components/dashboard/ProductionBible';

export default function PublicSharePage() {
  const { projectId } = useParams();
  const [project, setProject] = useState<any>(null);
  const [characters, setCharacters] = useState<any[]>([]);
  const [scenes, setScenes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!projectId) return;

      try {
        const projectDoc = await getDoc(doc(db, 'filmProjects', projectId as string));
        if (projectDoc.exists()) {
          const data: any = { id: projectDoc.id, ...projectDoc.data() };
          if (!data.isPublic) {
            setError('This production is private.');
            setLoading(false);
            return;
          }
          setProject(data);

          const charsSnap = await getDocs(collection(db, `filmProjects/${projectId}/characters`));
          setCharacters(charsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

          const scenesSnap = await getDocs(
            query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order'))
          );
          setScenes(scenesSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        } else {
          setError('Project not found.');
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load shared project.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-[#09090B] flex flex-col items-center justify-center space-y-4 px-6 text-center">
        <p className="text-zinc-300 text-sm">{error}</p>
        <Link href="/" className="text-sm text-emerald-400 hover:underline">
          Return to CineForge AI
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090B] text-zinc-100 pb-24">
      <header className="border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <Film className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="font-display font-bold tracking-tight text-zinc-100">CineForge AI</span>
          </Link>
          <Link
            href="/dashboard/generate"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold hover:bg-white transition-colors"
          >
            Create Your Film
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
        <div className="space-y-3 border-b border-zinc-800/80 pb-8">
          <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Shared Production Dossier
          </p>
          <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-tight text-zinc-100">
            {project.title}
          </h1>
          <p className="text-sm text-zinc-400">
            Directed by <span className="text-zinc-200 font-medium">{project.director || 'Studio Director'}</span>
            {project.genre ? ` · ${project.genre}` : ''}
          </p>
        </div>

        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-display font-bold text-zinc-100">Rendered Scenes</h2>
            <p className="text-xs text-zinc-400">Pre-visualizations and generated Veo clips</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {scenes.map((scene, idx) => (
              <div
                key={scene.id}
                className="bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden"
              >
                <div className="aspect-video bg-zinc-950 relative">
                  {scene.videoUrl ? (
                    <video src={scene.videoUrl} className="w-full h-full object-cover" controls />
                  ) : scene.storyboardUrl ? (
                    <Image
                      src={scene.storyboardUrl}
                      alt={scene.title || `Scene ${idx + 1}`}
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 gap-2">
                      <Clapperboard className="w-8 h-8" />
                      <span className="text-xs font-medium">Awaiting Visual Render</span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/80 border border-zinc-700 text-[11px] font-mono font-semibold text-zinc-200 z-10 tabular-nums">
                    SCENE {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="text-base font-semibold text-zinc-100">{scene.title}</h3>
                  <div className="flex items-center gap-4 text-zinc-400 text-xs">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {scene.location || 'Studio Set'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5" />
                      {scene.shotType || 'Wide Shot'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl overflow-hidden border border-zinc-800">
          <ProductionBible project={project} characters={characters} scenes={scenes} />
        </div>
      </div>
    </main>
  );
}
