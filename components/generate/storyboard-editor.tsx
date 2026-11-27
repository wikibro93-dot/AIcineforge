'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface SceneClip {
  clipIndexInScene: number;
  prompt: string;
  continuityHint: string;
  visualStyle: string;
  mood: string;
  narration: string;
}

interface Scene {
  title: string;
  narrativeArc: string;
  durationSeconds: number;
  clipCount: number;
  clips: SceneClip[];
}

interface Storyboard {
  scenes: Scene[];
}
import { 
  Save, 
  Trash2, 
  Plus, 
  GripVertical, 
  Type, 
  Image as ImageIcon, 
  Music, 
  ChevronDown, 
  ChevronUp,
  X
} from 'lucide-react';
import { updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { generateNarrationAudio } from '@/lib/audio-service';
import { useToast } from '@/components/providers/toast-provider';
import { Loader2, Volume2 } from 'lucide-react';

interface StoryboardEditorProps {
  videoId: string;
  initialStoryboard: Storyboard;
  onClose: () => void;
}

export default function StoryboardEditor({ videoId, initialStoryboard, onClose }: StoryboardEditorProps) {
  const toast = useToast();
  const [storyboard, setStoryboard] = useState<Storyboard>(initialStoryboard);
  const [isSaving, setIsSaving] = useState(false);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number | null>(0);
  const [previewingClipIdx, setPreviewingClipIdx] = useState<string | null>(null);

  const previewNarration = async (sceneIdx: number, clipIdx: number, text: string) => {
    if (!text) return;
    const id = `${sceneIdx}-${clipIdx}`;
    setPreviewingClipIdx(id);
    try {
      const audioUrl = await generateNarrationAudio(text);
      const audio = new Audio(audioUrl);
      audio.play();
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate narration preview.');
    } finally {
      setPreviewingClipIdx(null);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'videos', videoId), {
        storyboard: storyboard
      });
      toast.success('Storyboard saved.');
      onClose();
    } catch (error) {
      console.error('Failed to save storyboard:', error);
      toast.error('Failed to save storyboard changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateClip = (sceneIdx: number, clipIdx: number, updates: Partial<SceneClip>) => {
    const newScenes = [...storyboard.scenes];
    newScenes[sceneIdx].clips[clipIdx] = {
      ...newScenes[sceneIdx].clips[clipIdx],
      ...updates
    };
    setStoryboard({ ...storyboard, scenes: newScenes });
  };

  const removeClip = (sceneIdx: number, clipIdx: number) => {
    const newScenes = [...storyboard.scenes];
    newScenes[sceneIdx].clips.splice(clipIdx, 1);
    newScenes[sceneIdx].clipCount = newScenes[sceneIdx].clips.length;
    setStoryboard({ ...storyboard, scenes: newScenes });
  };

  const addClip = (sceneIdx: number) => {
    const newScenes = [...storyboard.scenes];
    const newClip: SceneClip = {
      clipIndexInScene: newScenes[sceneIdx].clips.length,
      prompt: 'New cinematic clip description...',
      continuityHint: 'Smooth transition',
      visualStyle: 'Cinematic',
      mood: 'Neutral',
      narration: 'Voiceover text here...'
    };
    newScenes[sceneIdx].clips.push(newClip);
    newScenes[sceneIdx].clipCount = newScenes[sceneIdx].clips.length;
    setStoryboard({ ...storyboard, scenes: newScenes });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex flex-col">
      {/* Header */}
      <div className="border-b border-white/10 p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-xl font-display font-bold">Storyboard Editor</h2>
            <p className="text-sm text-white/40">Refine your narrative before generation</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-white text-black rounded-xl font-bold flex items-center gap-2 hover:bg-white/90 transition-all disabled:opacity-50"
          >
            {isSaving ? <Save className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Sidebar: Scenes List */}
        <div className="w-80 border-r border-white/10 overflow-y-auto p-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 px-2 mb-4">Scenes</p>
          {storyboard.scenes.map((scene, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSceneIdx(idx)}
              className={`w-full text-left p-4 rounded-xl transition-all group ${
                activeSceneIdx === idx ? 'bg-white/10 border border-white/10' : 'hover:bg-white/5 border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-white/40">SCENE {idx + 1}</span>
                <span className="text-[10px] font-bold text-white/40">{scene.durationSeconds}s</span>
              </div>
              <p className="font-bold truncate">{scene.title}</p>
            </button>
          ))}
        </div>

        {/* Editor Area: Clips List */}
        <div className="flex-1 overflow-y-auto p-8 bg-black/20">
          {activeSceneIdx !== null && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <input
                    value={storyboard.scenes[activeSceneIdx].title}
                    onChange={(e) => {
                      const newScenes = [...storyboard.scenes];
                      newScenes[activeSceneIdx].title = e.target.value;
                      setStoryboard({ ...storyboard, scenes: newScenes });
                    }}
                    className="text-3xl font-display font-bold bg-transparent border-none focus:ring-0 p-0 w-full"
                  />
                </div>
                <textarea
                  value={storyboard.scenes[activeSceneIdx].narrativeArc}
                  onChange={(e) => {
                    const newScenes = [...storyboard.scenes];
                    newScenes[activeSceneIdx].narrativeArc = e.target.value;
                    setStoryboard({ ...storyboard, scenes: newScenes });
                  }}
                  className="text-white/60 bg-transparent border-none focus:ring-0 p-0 w-full resize-none h-12 italic"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/20">Clips in this scene</p>
                  <button 
                    onClick={() => addClip(activeSceneIdx)}
                    className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Add Clip
                  </button>
                </div>

                <div className="space-y-4">
                  {storyboard.scenes[activeSceneIdx].clips.map((clip, clipIdx) => (
                    <motion.div
                      key={clipIdx}
                      layout
                      className="glass-panel p-6 space-y-6 group relative"
                    >
                      <div className="flex items-start justify-between gap-6">
                        <div className="flex-1 space-y-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/20 flex items-center gap-2">
                              <ImageIcon className="w-3 h-3" />
                              Visual Prompt
                            </label>
                            <textarea
                              value={clip.prompt}
                              onChange={(e) => updateClip(activeSceneIdx, clipIdx, { prompt: e.target.value })}
                              className="w-full bg-black/40 border border-white/5 rounded-xl p-4 text-sm focus:border-white/20 transition-all resize-none h-24"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-white/20 flex items-center gap-2">
                                  <Music className="w-3 h-3" />
                                  Narration (TTS)
                                </label>
                                <button
                                  onClick={() => previewNarration(activeSceneIdx, clipIdx, clip.narration)}
                                  disabled={previewingClipIdx === `${activeSceneIdx}-${clipIdx}`}
                                  className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 disabled:opacity-50"
                                >
                                  {previewingClipIdx === `${activeSceneIdx}-${clipIdx}` ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Volume2 className="w-3 h-3" />
                                  )}
                                  Preview
                                </button>
                              </div>
                              <input
                                value={clip.narration}
                                onChange={(e) => updateClip(activeSceneIdx, clipIdx, { narration: e.target.value })}
                                className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-2 text-sm focus:border-white/20 transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Mood / Style</label>
                              <div className="flex gap-2">
                                <input
                                  value={clip.mood}
                                  onChange={(e) => updateClip(activeSceneIdx, clipIdx, { mood: e.target.value })}
                                  placeholder="Mood"
                                  className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-2 text-sm focus:border-white/20 transition-all"
                                />
                                <input
                                  value={clip.visualStyle}
                                  onChange={(e) => updateClip(activeSceneIdx, clipIdx, { visualStyle: e.target.value })}
                                  placeholder="Style"
                                  className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-2 text-sm focus:border-white/20 transition-all"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <button 
                          onClick={() => removeClip(activeSceneIdx, clipIdx)}
                          className="p-2 text-white/20 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
