'use client';

import React from 'react';
import { Film, User, MapPin, Clapperboard, Users } from 'lucide-react';

import Image from 'next/image';

interface ProductionBibleProps {
  project: any;
  characters: any[];
  scenes: any[];
}

export default function ProductionBible({ project, characters, scenes }: ProductionBibleProps) {
  return (
    <div className="bg-white text-black p-12 max-w-5xl mx-auto space-y-12 font-serif print:p-0">
      {/* Cover Page */}
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-center space-y-8 border-b-2 border-black pb-20">
        <Clapperboard className="w-16 h-16" />
        <div className="space-y-4">
          <h1 className="text-6xl font-bold uppercase tracking-tighter">{project.title}</h1>
          <p className="text-2xl italic">A Film by {project.director || 'Unknown Director'}</p>
        </div>
        <div className="pt-20 space-y-2 text-sm uppercase tracking-widest font-sans font-bold text-gray-500">
          <p>Genre: {project.genre}</p>
          <p>Format: {project.aspectRatio}</p>
          <p>Created: {project.createdAt?.toDate ? project.createdAt.toDate().toLocaleDateString() : project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'Draft'}</p>
        </div>
      </div>

      {/* Story Concept */}
      <section className="space-y-6">
        <h2 className="text-3xl font-bold border-b border-black pb-2 font-sans uppercase tracking-tight">Story Concept</h2>
        <p className="text-lg leading-relaxed whitespace-pre-wrap">{project.description}</p>
      </section>

      {/* Characters */}
      <section className="space-y-8">
        <h2 className="text-3xl font-bold border-b border-black pb-2 font-sans uppercase tracking-tight">The Cast</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {characters.map((char) => (
            <div key={char.id} className="flex gap-6 items-start">
              <div className="w-32 h-32 bg-gray-100 shrink-0 border border-black/10 overflow-hidden relative">
                {char.imageUrl && (
                  <Image 
                    src={char.imageUrl} 
                    alt={char.name} 
                    fill 
                    className="object-cover" 
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold font-sans">{char.name}</h3>
                <p className="text-sm italic text-gray-600">{char.description}</p>
                <div className="pt-2 text-xs font-sans">
                  <span className="font-bold uppercase">Role Instructions:</span>
                  <p className="mt-1 text-gray-500">{char.roleInstructions}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Scenes / Screenplay */}
      <section className="space-y-12 page-break-before">
        <h2 className="text-3xl font-bold border-b border-black pb-2 font-sans uppercase tracking-tight">Screenplay & Storyboards</h2>
        {scenes.map((scene, index) => (
          <div key={scene.id} className="space-y-6 pb-12 border-b border-gray-100 last:border-0">
            <div className="flex items-center justify-between font-sans font-bold text-sm">
              <div className="flex items-center gap-4">
                <span className="bg-black text-white px-2 py-0.5 uppercase tracking-widest">Scene {index + 1}</span>
                <span className="uppercase">{scene.title}</span>
              </div>
              <div className="flex items-center gap-4 text-gray-500 uppercase tracking-widest">
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {scene.location || 'INT. UNKNOWN LOCATION'}
                </div>
                <div className="flex items-center gap-1 font-bold">
                  {scene.shotType || 'WIDE SHOT'}
                </div>
              </div>
            </div>

            {/* Script Format */}
            <div className="max-w-2xl mx-auto space-y-4 font-mono text-sm uppercase">
              <div className="pl-4 border-l-2 border-black/10">
                <p className="whitespace-pre-wrap leading-relaxed">{scene.script}</p>
              </div>
            </div>

            {/* Storyboard Image */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-lg font-sans">
              <div className="aspect-video bg-gray-200 border-2 border-dashed border-gray-300 flex items-center justify-center relative overflow-hidden">
                {scene.storyboardUrl ? (
                  <Image 
                    src={scene.storyboardUrl} 
                    alt="Storyboard" 
                    fill 
                    className="object-cover" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center text-gray-400 space-y-2">
                    <Film className="w-8 h-8 mx-auto opacity-20" />
                    <p className="text-[10px] font-bold uppercase tracking-widest">Visualization Not Generated</p>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Cinematography Prompt</p>
                  <p className="text-xs text-gray-600 line-clamp-4">{scene.visualPrompt || scene.prompt || 'No visual prompt set.'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Musical Direction</p>
                  <p className="text-xs text-gray-600 italic">Mood: {scene.mood || 'Cinematic'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Cast Present:</span>
                  <div className="flex gap-1">
                    {characters.filter(c => scene.characterIds?.includes(c.id)).map(c => (
                      <span key={c.id} className="text-[9px] bg-black/5 px-1.5 py-0.5 rounded font-bold">{c.name}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="pt-20 border-t border-black text-center font-sans text-[10px] uppercase tracking-widest font-bold text-gray-400">
        <p>© {new Date().getFullYear()} CineForge AI - Confidential Production Asset</p>
        <p>Generated for {project.userId}</p>
      </footer>
    </div>
  );
}
