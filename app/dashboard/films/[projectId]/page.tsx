'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/firebase-provider';
import { useToast } from '@/components/providers/toast-provider';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { db } from '@/lib/firebase';
import {
  doc,
  getDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Film,
  Users,
  Clapperboard,
  Play,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  Settings,
  Download,
  Share2,
  Plus,
  Monitor,
  Zap,
  Sparkles,
  Save,
  MapPin,
  Edit3,
  Trash2,
  Camera,
  Music,
  BookOpen,
  Globe,
  Link as LinkIcon,
  Image as ImageIcon,
  GripVertical,
  X,
  ChevronRight,
  Coins,
  UserPlus,
  Check,
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import DirectorVoiceControl from '@/components/dashboard/DirectorVoiceControl';
import ProductionBible from '@/components/dashboard/ProductionBible';
import { GoogleGenAI } from '@google/genai';
import { buildCinematicPrompt } from '@/lib/utils';
import { generateAtmosphericAudio, LYRIA_PERMISSION_ERROR } from '@/lib/audio-service';
import { uploadImageToStorage, uploadVideoToStorage } from '@/lib/storage-service';
import {
  enqueueSceneGenerationJob,
  settleCredits,
  releaseReservedCredits,
} from '@/lib/services';

async function callStudioAiTextOrImage(payload: {
  action: 'text' | 'image';
  prompt: string;
  aspectRatio?: string;
}) {
  const clientKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (clientKey) {
    const ai = new GoogleGenAI({ apiKey: clientKey });
    if (payload.action === 'image') {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: payload.prompt }] },
        config: {
          imageConfig: { aspectRatio: (payload.aspectRatio as '1:1' | '16:9' | '9:16') || '16:9' },
        },
      });
      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          return {
            dataUrl: `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`,
          };
        }
      }
      throw new Error('No image data received from model.');
    }
    const result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: payload.prompt,
    });
    return { text: result.text || '' };
  }

  const res = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'AI generation request failed.');
  return data;
}

interface SortableSceneCardProps {
  scene: any;
  index: number;
  characters: any[];
  isPublicView: boolean;
  isGeneratingStoryboard: boolean;
  isGeneratingAudio: boolean;
  isEnhancingPrompt: boolean;
  onGenerateScene: (sceneId: string) => void;
  onGenerateStoryboard: (sceneId: string) => void;
  onGenerateAudio: (sceneId: string) => void;
  onEnhancePrompt: (sceneId: string) => void;
  onToggleCharacter: (sceneId: string, characterId: string) => void;
  onUpdateSceneFields: (sceneId: string, fields: Record<string, any>) => Promise<void>;
  onRequestDeleteScene: (sceneId: string) => void;
}

function SortableSceneCard({
  scene,
  index,
  characters,
  isPublicView,
  isGeneratingStoryboard,
  isGeneratingAudio,
  isEnhancingPrompt,
  onGenerateScene,
  onGenerateStoryboard,
  onGenerateAudio,
  onEnhancePrompt,
  onToggleCharacter,
  onUpdateSceneFields,
  onRequestDeleteScene,
}: SortableSceneCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: scene.id,
    disabled: isPublicView,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
  };

  const [localTitle, setLocalTitle] = useState(scene.title || '');
  const [localLocation, setLocalLocation] = useState(scene.location || '');
  const [localMood, setLocalMood] = useState(scene.mood || '');
  const [localScript, setLocalScript] = useState(scene.script || '');
  const [localVisualPrompt, setLocalVisualPrompt] = useState(scene.visualPrompt || '');
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLocalTitle(scene.title || '');
    setLocalLocation(scene.location || '');
    setLocalMood(scene.mood || '');
    setLocalScript(scene.script || '');
    setLocalVisualPrompt(scene.visualPrompt || '');
    setIsDirty(false);
  }, [scene.id, scene.title, scene.location, scene.mood, scene.script, scene.visualPrompt]);

  const handleSave = async () => {
    if (!isDirty || isPublicView) return;
    setIsSaving(true);
    try {
      await onUpdateSceneFields(scene.id, {
        title: localTitle,
        location: localLocation,
        mood: localMood,
        script: localScript,
        visualPrompt: localVisualPrompt,
      });
      setIsDirty(false);
    } finally {
      setIsSaving(false);
    }
  };

  const statusConfig =
    scene.status === 'completed'
      ? {
          label: 'Completed',
          cls: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          icon: <CheckCircle2 className="w-3 h-3" />,
        }
      : scene.status === 'generating'
      ? {
          label: 'Generating',
          cls: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
          icon: <Loader2 className="w-3 h-3 animate-spin" />,
        }
      : scene.status === 'failed'
      ? {
          label: 'Failed',
          cls: 'bg-red-500/10 border-red-500/30 text-red-400',
          icon: <AlertCircle className="w-3 h-3" />,
        }
      : {
          label: 'Pending',
          cls: 'bg-zinc-900 border-zinc-700 text-zinc-400',
          icon: <Clapperboard className="w-3 h-3" />,
        };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-[#111114] border rounded-xl overflow-hidden flex flex-col lg:flex-row transition-shadow ${
        isDragging ? 'border-emerald-500/60 shadow-2xl opacity-90' : 'border-zinc-800/80'
      }`}
    >
      {/* Drag Handle Strip */}
      {!isPublicView && (
        <button
          type="button"
          aria-label={`Reorder scene ${index + 1}`}
          {...attributes}
          {...listeners}
          className="lg:w-10 py-2.5 lg:py-0 flex items-center justify-center cursor-grab active:cursor-grabbing text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/80 border-b lg:border-b-0 lg:border-r border-zinc-800/80 touch-none shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      {/* Visual Stage Preview */}
      <div className="w-full lg:w-[360px] xl:w-[400px] bg-zinc-950 relative flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-zinc-800/80 shrink-0">
        <div className="aspect-video lg:aspect-auto lg:flex-1 relative flex items-center justify-center overflow-hidden min-h-[220px]">
          {scene.videoUrl ? (
            <video src={scene.videoUrl} className="w-full h-full object-cover" controls />
          ) : scene.storyboardUrl ? (
            <Image
              src={scene.storyboardUrl}
              alt={scene.title || `Scene ${index + 1} storyboard`}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex flex-col items-center gap-2.5 text-zinc-500 px-6 text-center">
              {scene.status === 'generating' || isGeneratingStoryboard ? (
                <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
              ) : (
                <Clapperboard className="w-7 h-7 text-zinc-600" />
              )}
              <span className="text-xs font-medium text-zinc-400">
                {scene.status === 'generating'
                  ? 'Rendering Veo Clip...'
                  : isGeneratingStoryboard
                  ? 'Generating Storyboard...'
                  : 'No visual frame rendered yet'}
              </span>
            </div>
          )}

          {/* Top Left Scene Number + Status */}
          <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
            <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-zinc-700/80 text-[11px] font-mono font-semibold text-zinc-200 tabular-nums">
              SCENE {String(index + 1).padStart(2, '0')}
            </span>
            <span
              className={`px-2.5 py-1 rounded-md backdrop-blur-md border text-[11px] font-medium flex items-center gap-1.5 ${statusConfig.cls}`}
            >
              {statusConfig.icon}
              {statusConfig.label}
            </span>
          </div>
        </div>

        {!isPublicView && (
          <div className="p-3 bg-[#0D0D10] border-t border-zinc-800/80 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onGenerateStoryboard(scene.id)}
              disabled={isGeneratingStoryboard}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {isGeneratingStoryboard ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
              )}
              {scene.storyboardUrl ? 'Refresh Storyboard' : 'Render Storyboard'}
            </button>
          </div>
        )}
      </div>

      {/* Scene Editor Column */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              disabled={isPublicView}
              value={localTitle}
              onChange={(e) => {
                setLocalTitle(e.target.value);
                setIsDirty(true);
              }}
              onBlur={handleSave}
              placeholder="Scene Title"
              className="text-lg sm:text-xl font-display font-semibold text-zinc-100 bg-transparent border-b border-transparent focus:border-zinc-700 outline-none w-full"
            />
            {!isPublicView && isDirty && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 shrink-0 hover:bg-emerald-400 transition-colors"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Edits
              </button>
            )}
          </div>

          {/* Location, Shot Type, Mood & Audio */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800">
              <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                placeholder="Location..."
                disabled={isPublicView}
                value={localLocation}
                onChange={(e) => {
                  setLocalLocation(e.target.value);
                  setIsDirty(true);
                }}
                onBlur={handleSave}
                className="bg-transparent border-none outline-none text-xs text-zinc-200 placeholder:text-zinc-600 w-full"
              />
            </div>

            <select
              disabled={isPublicView}
              value={scene.shotType || 'Wide Shot'}
              onChange={(e) => onUpdateSceneFields(scene.id, { shotType: e.target.value })}
              className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-200 outline-none focus:border-emerald-500/50 font-medium"
            >
              <option value="Wide Shot">Wide Shot</option>
              <option value="Close-up">Close-up</option>
              <option value="Extreme Close-up">Extreme Close-up</option>
              <option value="Tracking Shot">Tracking Shot</option>
              <option value="Drone View">Drone View</option>
              <option value="POV">POV</option>
            </select>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800">
              <Music className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                placeholder="Mood (e.g. Ominous)"
                disabled={isPublicView}
                value={localMood}
                onChange={(e) => {
                  setLocalMood(e.target.value);
                  setIsDirty(true);
                }}
                onBlur={handleSave}
                className="bg-transparent border-none outline-none text-xs text-zinc-200 placeholder:text-zinc-600 w-full min-w-0"
              />
              {!isPublicView && (
                <button
                  type="button"
                  onClick={() => onGenerateAudio(scene.id)}
                  disabled={isGeneratingAudio || !localMood.trim()}
                  className="min-w-[32px] min-h-[32px] rounded-md border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 transition-colors disabled:opacity-40"
                  title="Generate Atmospheric Audio"
                >
                  {isGeneratingAudio ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Zap className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {scene.audioUrl && (
            <div className="px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center gap-3">
              <Music className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <audio src={scene.audioUrl} controls className="h-7 flex-1" />
            </div>
          )}

          {/* Scene Cast Assignment */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 mr-1">Scene Cast:</span>
            {characters.map((char) => {
              const isPresent = scene.characterIds?.includes(char.id);
              return (
                <button
                  key={char.id}
                  type="button"
                  disabled={isPublicView}
                  onClick={() => onToggleCharacter(scene.id, char.id)}
                  className={`min-h-[36px] flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                    isPresent
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-6 h-6 rounded-md bg-zinc-900 overflow-hidden relative shrink-0">
                    {char.imageUrl ? (
                      <Image
                        src={char.imageUrl}
                        alt={char.name}
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Users className="w-3 h-3 text-zinc-500" />
                      </div>
                    )}
                  </div>
                  <span>{char.name}</span>
                  {isPresent && <Check className="w-3 h-3 text-emerald-400" />}
                </button>
              );
            })}
            {characters.length === 0 && (
              <span className="text-xs text-zinc-500">No cast members in project yet.</span>
            )}
          </div>

          {/* Inline Script & Visual Prompt Editors */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" />
                Scene Script / Action
              </label>
              <textarea
                placeholder="Write scene dialogue and action..."
                disabled={isPublicView}
                value={localScript}
                onChange={(e) => {
                  setLocalScript(e.target.value);
                  setIsDirty(true);
                }}
                onBlur={handleSave}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-zinc-200 placeholder:text-zinc-600 h-28 resize-none focus:border-emerald-500/50 outline-none font-mono leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  AI Visual Prompt
                </label>
                {!isPublicView && (
                  <button
                    type="button"
                    onClick={() => onEnhancePrompt(scene.id)}
                    disabled={isEnhancingPrompt}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {isEnhancingPrompt ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Enhance Prompt
                  </button>
                )}
              </div>
              <textarea
                placeholder="Describe lighting, camera motion, framing, and character consistency..."
                disabled={isPublicView}
                value={localVisualPrompt}
                onChange={(e) => {
                  setLocalVisualPrompt(e.target.value);
                  setIsDirty(true);
                }}
                onBlur={handleSave}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-zinc-200 placeholder:text-zinc-600 h-28 resize-none focus:border-emerald-500/50 outline-none leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        {!isPublicView && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-4 border-t border-zinc-800/80 gap-3">
            <button
              type="button"
              onClick={() => onRequestDeleteScene(scene.id)}
              className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium text-red-400/80 hover:text-red-300 hover:bg-red-500/10 transition-colors flex items-center gap-1.5 self-start"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Scene
            </button>

            <button
              type="button"
              onClick={() => onGenerateScene(scene.id)}
              disabled={scene.status === 'generating'}
              className={`min-h-[42px] px-5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
                scene.status === 'completed'
                  ? 'bg-zinc-900 border border-zinc-700 text-zinc-100 hover:bg-zinc-800'
                  : 'bg-zinc-100 text-zinc-950 hover:bg-white'
              } disabled:opacity-50`}
            >
              {scene.status === 'generating' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Queued in Studio...
                </>
              ) : scene.status === 'completed' ? (
                'Regenerate Clip (10 credits)'
              ) : (
                'Generate Video Clip (10 credits)'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FilmProjectPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [project, setProject] = useState<any>(null);
  const [characters, setCharacters] = useState<any[]>([]);
  const [scenes, setScenes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'scenes' | 'cast' | 'settings' | 'bible'>('scenes');
  const [isGeneratingStoryboard, setIsGeneratingStoryboard] = useState<string | null>(null);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<string | null>(null);
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState<string | null>(null);

  const [deleteSceneId, setDeleteSceneId] = useState<string | null>(null);
  const [deleteCharId, setDeleteCharId] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);

  const [charModalOpen, setCharModalOpen] = useState(false);
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [charName, setCharName] = useState('');
  const [charDescription, setCharDescription] = useState('');
  const [charRoleInstructions, setCharRoleInstructions] = useState('');
  const [charImageUrl, setCharImageUrl] = useState('');
  const [charIsAi, setCharIsAi] = useState(false);
  const [isSavingChar, setIsSavingChar] = useState(false);
  const [isGeneratingCharImg, setIsGeneratingCharImg] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const isPublicView = Boolean(project && user && project.userId !== user.id);
  const availableCredits = Math.max(0, Number(user?.credits || 0) - Number(user?.creditsReserved || 0));

  useEffect(() => {
    if (!projectId) return;

    const unsubProject = onSnapshot(doc(db, 'filmProjects', projectId as string), (docSnap) => {
      if (docSnap.exists()) {
        const data: any = { id: docSnap.id, ...docSnap.data() };
        setProject(data);
        if (user && data.userId !== user.id && !data.isPublic && user.role !== 'admin') {
          router.push('/dashboard/projects');
        }
      } else {
        setError('Project not found');
      }
      setLoading(false);
    });

    const unsubChars = onSnapshot(collection(db, `filmProjects/${projectId}/characters`), (snapshot) => {
      setCharacters(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubScenes = onSnapshot(
      query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')),
      (snapshot) => {
        setScenes(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    return () => {
      unsubProject();
      unsubChars();
      unsubScenes();
    };
  }, [projectId, router, user]);

  const updateSceneFields = useCallback(
    async (sceneId: string, fields: Record<string, any>) => {
      await updateDoc(doc(db, `filmProjects/${projectId}/scenes`, sceneId), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    },
    [projectId]
  );

  const generateScene = async (sceneId: string) => {
    if (!user || !project) return;
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene) return;

    const sceneCharacters = characters.filter((c) => scene.characterIds?.includes(c.id));
    const finalPrompt = buildCinematicPrompt({
      genre: project.genre,
      location: scene.location,
      script: scene.script,
      visualPrompt: scene.visualPrompt,
      characters: sceneCharacters,
      shotType: scene.shotType,
      mood: scene.mood,
      aspectRatio: project.aspectRatio,
    });

    const creditsCost = 10;
    let jobId: string | null = null;

    try {
      jobId = await enqueueSceneGenerationJob({
        userId: user.id,
        projectId: projectId as string,
        sceneId,
        prompt: finalPrompt,
        aspectRatio: project.aspectRatio || '16:9',
        quality: project.quality || '720p',
        characterIds: scene.characterIds || [],
        creditsCost,
      });

      toast.info('Generation job queued. Rendering Veo video clip...');

      // Give Cloud Functions 4 seconds to claim `status === 'processing'`;
      // if not claimed (e.g., preview environment without Functions deployed), execute via server route.
      await new Promise((resolve) => setTimeout(resolve, 4000));
      const jobSnap = await getDoc(doc(db, 'generationJobs', jobId));
      const jobStatus = jobSnap.data()?.status;

      if (jobStatus === 'pending') {
        await updateDoc(doc(db, 'generationJobs', jobId), {
          status: 'processing',
          updatedAt: serverTimestamp(),
        });

        const res = await fetch('/api/jobs/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: finalPrompt,
            aspectRatio: project.aspectRatio === '9:16' ? '9:16' : '16:9',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Video generation failed.');
        }

        const storageUrl = await uploadVideoToStorage(
          `projects/${projectId}/scenes/${sceneId}_${jobId}.mp4`,
          data.videoDataUrl
        );

        await updateDoc(doc(db, `filmProjects/${projectId}/scenes`, sceneId), {
          status: 'completed',
          prompt: finalPrompt,
          videoUrl: storageUrl,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'generationJobs', jobId), {
          status: 'completed',
          videoUrl: storageUrl,
          updatedAt: serverTimestamp(),
        });
        await settleCredits(user.id, creditsCost);
        toast.success(`Scene "${scene.title}" rendered and saved to Cloud Storage.`);
      }
    } catch (err: any) {
      const msg = err?.message || 'Scene generation failed.';
      if (jobId) {
        await updateDoc(doc(db, `filmProjects/${projectId}/scenes`, sceneId), {
          status: 'failed',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        await updateDoc(doc(db, 'generationJobs', jobId), {
          status: 'failed',
          error: msg,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        await releaseReservedCredits(user.id, creditsCost);
      }
      toast.error(msg);
    }
  };

  const generateStoryboard = async (sceneId: string) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene || !project) return;

    setIsGeneratingStoryboard(sceneId);
    try {
      const sceneCharacters = characters.filter((c) => scene.characterIds?.includes(c.id));
      const prompt =
        buildCinematicPrompt({
          genre: project.genre,
          location: scene.location,
          script: scene.script,
          visualPrompt: scene.visualPrompt,
          characters: sceneCharacters,
          shotType: scene.shotType,
          mood: scene.mood,
          aspectRatio: project.aspectRatio,
        }) + '\n\nOutput a high-quality still storyboard frame.';

      const imgData = await callStudioAiTextOrImage({
        action: 'image',
        prompt,
        aspectRatio: project.aspectRatio === '9:16' ? '9:16' : '16:9',
      });

      if (!imgData.dataUrl) {
        throw new Error('No storyboard frame returned.');
      }

      const storageUrl = await uploadImageToStorage(
        `projects/${projectId}/storyboards/${sceneId}_${Date.now()}.jpg`,
        imgData.dataUrl,
        1280,
        720
      );

      await updateSceneFields(sceneId, { storyboardUrl: storageUrl });
      toast.success('Storyboard frame rendered and uploaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to render storyboard frame.');
    } finally {
      setIsGeneratingStoryboard(null);
    }
  };

  const generateSceneAudio = async (sceneId: string) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene || !scene.mood?.trim()) {
      toast.warning('Specify a scene mood first before generating audio.');
      return;
    }

    setIsGeneratingAudio(sceneId);
    try {
      const audioUrl = await generateAtmosphericAudio(scene.mood, project.genre, scene.script);
      await updateSceneFields(sceneId, { audioUrl });
      toast.success('Atmospheric score generated for scene.');
    } catch (err: any) {
      const msg =
        err?.message === LYRIA_PERMISSION_ERROR || String(err?.message || '').includes('Lyria')
          ? LYRIA_PERMISSION_ERROR
          : err?.message || LYRIA_PERMISSION_ERROR;
      toast.error(msg, 'Audio Generation Notice');
    } finally {
      setIsGeneratingAudio(null);
    }
  };

  const enhanceVisualPrompt = async (sceneId: string) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene || !project) return;

    setIsEnhancingPrompt(sceneId);
    try {
      const sceneCharacters = characters.filter((c) => scene.characterIds?.includes(c.id));
      const prompt = `You are a cinematic prompt engineer. Generate a dense, atmospheric visual description for AI video generation. Focus on camera movement, lighting, lens framing, and character continuity.

Film Genre: ${project.genre}
Location: ${scene.location}
Scene Script: ${scene.script}
Cast Present: ${sceneCharacters.map((c) => `${c.name} (${c.description})`).join(', ')}
Mood: ${scene.mood}
Shot Type: ${scene.shotType}
Current Visual Note: ${scene.visualPrompt || 'None'}

Output ONLY the enhanced visual prompt text.`;

      const data = await callStudioAiTextOrImage({ action: 'text', prompt });
      if (data.text) {
        await updateSceneFields(sceneId, { visualPrompt: data.text.trim() });
        toast.success('Visual prompt enhanced.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to enhance visual prompt.');
    } finally {
      setIsEnhancingPrompt(null);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = scenes.findIndex((s) => s.id === active.id);
    const newIndex = scenes.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const previous = scenes;
    const reordered = arrayMove(scenes, oldIndex, newIndex);
    setScenes(reordered);

    try {
      await Promise.all(
        reordered.map((scene, idx) =>
          updateDoc(doc(db, `filmProjects/${projectId}/scenes`, scene.id), { order: idx })
        )
      );
      toast.success('Scene timeline order updated.');
    } catch {
      setScenes(previous);
      toast.error('Failed to persist new scene order.');
    }
  };

  const handleAddScene = async () => {
    try {
      const newOrder = scenes.length;
      await addDoc(collection(db, `filmProjects/${projectId}/scenes`), {
        projectId: projectId as string,
        order: newOrder,
        title: `Scene ${newOrder + 1}`,
        location: '',
        script: '',
        visualPrompt: '',
        prompt: '',
        shotType: 'Wide Shot',
        mood: 'Cinematic',
        characterIds: [],
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      toast.success('New scene added to timeline.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add scene.');
    }
  };

  const handleConfirmDeleteScene = async () => {
    if (!deleteSceneId) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, `filmProjects/${projectId}/scenes`, deleteSceneId));
      toast.success('Scene removed from project.');
      setDeleteSceneId(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete scene.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShareProject = async () => {
    try {
      if (!isPublicView && !project.isPublic) {
        await updateDoc(doc(db, 'filmProjects', projectId as string), { isPublic: true });
      }
      const url = `${window.location.origin}/share/${projectId}`;
      await navigator.clipboard.writeText(url);
      toast.success('Public production link copied to clipboard.');
    } catch {
      toast.error('Unable to copy share link.');
    }
  };

  const handleDownloadScriptPackage = () => {
    const lines = [
      `# ${project.title}`,
      `Director: ${project.director || 'Studio Director'}`,
      `Genre: ${project.genre} | Format: ${project.aspectRatio || '16:9'} | Quality: ${project.quality || '720p'}`,
      '',
      '## Premise',
      project.description || '',
      '',
      '## Cast',
      ...characters.map((c) => `- **${c.name}**: ${c.description || 'N/A'} (${c.roleInstructions || ''})`),
      '',
      '## Scenes',
      ...scenes.flatMap((s, i) => [
        `### Scene ${i + 1}: ${s.title || 'Untitled'}`,
        `Location: ${s.location || 'Studio Set'} | Shot: ${s.shotType || 'Wide Shot'} | Mood: ${s.mood || 'Cinematic'}`,
        '',
        'Script:',
        s.script || '',
        '',
        'Visual Prompt:',
        s.visualPrompt || s.prompt || '',
        '',
      ]),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project.title || 'cineforge-project').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-script.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded screenplay and prompt package.');
  };

  const openCharacterModal = (char?: any) => {
    if (char) {
      setEditingCharId(char.id);
      setCharName(char.name || '');
      setCharDescription(char.description || '');
      setCharRoleInstructions(char.roleInstructions || '');
      setCharImageUrl(char.imageUrl || '');
      setCharIsAi(Boolean(char.isAiGenerated));
    } else {
      setEditingCharId(null);
      setCharName('');
      setCharDescription('');
      setCharRoleInstructions('');
      setCharImageUrl('');
      setCharIsAi(false);
    }
    setCharModalOpen(true);
  };

  const handleCharPortraitUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string;
        const url = await uploadImageToStorage(
          `projects/${projectId}/characters/${editingCharId || 'new'}_${Date.now()}.jpg`,
          base64,
          800,
          800
        );
        setCharImageUrl(url);
        setCharIsAi(false);
        toast.success('Portrait uploaded to Cloud Storage.');
      } catch (err: any) {
        toast.error(err?.message || 'Failed to upload character image.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateCharPortrait = async () => {
    if (!charName.trim()) {
      toast.warning('Enter a character name first.');
      return;
    }
    setIsGeneratingCharImg(true);
    try {
      const imgData = await callStudioAiTextOrImage({
        action: 'image',
        prompt: `Cinematic portrait of ${charName}. ${charDescription}. Style: ${project.genre} film. Studio lighting.`,
        aspectRatio: '1:1',
      });
      if (!imgData.dataUrl) throw new Error('No portrait data returned.');
      const url = await uploadImageToStorage(
        `projects/${projectId}/characters/${editingCharId || 'new'}_${Date.now()}.jpg`,
        imgData.dataUrl,
        800,
        800
      );
      setCharImageUrl(url);
      setCharIsAi(true);
      toast.success('AI character portrait forged and saved.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate portrait.');
    } finally {
      setIsGeneratingCharImg(false);
    }
  };

  const handleSaveCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim()) {
      toast.warning('Character name is required.');
      return;
    }
    setIsSavingChar(true);
    try {
      const payload = {
        projectId: projectId as string,
        name: charName.trim(),
        description: charDescription.trim(),
        roleInstructions: charRoleInstructions.trim(),
        imageUrl: charImageUrl,
        isAiGenerated: charIsAi,
      };
      if (editingCharId) {
        await updateDoc(doc(db, `filmProjects/${projectId}/characters`, editingCharId), payload);
        toast.success('Character updated.');
      } else {
        await addDoc(collection(db, `filmProjects/${projectId}/characters`), payload);
        toast.success('Character added to cast.');
      }
      setCharModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save character.');
    } finally {
      setIsSavingChar(false);
    }
  };

  const handleConfirmDeleteCharacter = async () => {
    if (!deleteCharId) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, `filmProjects/${projectId}/characters`, deleteCharId));
      toast.success('Character removed.');
      setDeleteCharId(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete character.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'filmProjects', projectId as string));
      toast.success('Film project deleted.');
      router.push('/dashboard/projects');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete project.');
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-400" />
        <p className="text-zinc-400">{error || 'Project not found'}</p>
        <Link href="/dashboard/projects" className="text-sm text-emerald-400 hover:underline">
          Back to Projects
        </Link>
      </div>
    );
  }

  const backdropSrc =
    project.thumbnailUrl ||
    scenes.find((s) => s.storyboardUrl)?.storyboardUrl ||
    '/images/project_backdrop_default_1795780199498.jpg';

  const currentPreviewScene = scenes[previewIndex] || null;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* Studio Project Header */}
      <div className="relative rounded-2xl overflow-hidden border border-zinc-800/80 bg-[#111114]">
        <div className="absolute inset-0">
          <Image
            src={backdropSrc}
            alt={project.title}
            fill
            className="object-cover opacity-30"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/75 to-[#09090B]/40" />
        </div>

        <div className="relative z-10 p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/dashboard/projects"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              All Projects
            </Link>

            {user && (
              <Link
                href="/dashboard/credits"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#09090B]/80 border border-zinc-800 text-xs hover:border-zinc-700 transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                  {availableCredits.toLocaleString()} credits
                </span>
              </Link>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-medium capitalize">
                  {project.status}
                </span>
                <span className="capitalize">{project.genre}</span>
                {project.aspectRatio && (
                  <>
                    <span className="text-zinc-700">/</span>
                    <span className="font-mono tabular-nums">{project.aspectRatio}</span>
                  </>
                )}
                {project.quality && (
                  <>
                    <span className="text-zinc-700">/</span>
                    <span className="font-mono tabular-nums">{project.quality}</span>
                  </>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-zinc-100">
                {project.title}
              </h1>
              <p className="text-sm text-zinc-300 leading-relaxed line-clamp-2">
                {project.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleShareProject}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors"
                title="Copy public share link"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button
                type="button"
                onClick={handleDownloadScriptPackage}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors"
                title="Download screenplay & prompts"
              >
                <Download className="w-4 h-4" />
                Export Script
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewIndex(0);
                  setPreviewOpen(true);
                }}
                disabled={scenes.length === 0}
                className="min-h-[42px] px-5 py-2 bg-zinc-100 hover:bg-white text-zinc-950 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-40"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                Watch Preview
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Section Tabs */}
      <div className="border-b border-zinc-800/80 overflow-x-auto">
        <div className="flex items-center gap-6 min-w-max">
          {[
            { id: 'scenes', label: `Scenes (${scenes.length})`, icon: Clapperboard },
            { id: 'cast', label: `Cast (${characters.length})`, icon: Users },
            { id: 'bible', label: 'Production Bible', icon: BookOpen },
            { id: 'settings', label: 'Project Settings', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors relative whitespace-nowrap ${
                activeTab === tab.id ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {activeTab === tab.id && (
                <motion.div
                  layoutId="filmProjectActiveTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'scenes' && (
          <motion.div
            key="scenes"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="space-y-6"
          >
            {!isPublicView && (
              <DirectorVoiceControl projectId={projectId as string} project={project} />
            )}

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={scenes.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-5">
                  {scenes.map((scene, idx) => (
                    <SortableSceneCard
                      key={scene.id}
                      scene={scene}
                      index={idx}
                      characters={characters}
                      isPublicView={isPublicView}
                      isGeneratingStoryboard={isGeneratingStoryboard === scene.id}
                      isGeneratingAudio={isGeneratingAudio === scene.id}
                      isEnhancingPrompt={isEnhancingPrompt === scene.id}
                      onGenerateScene={generateScene}
                      onGenerateStoryboard={generateStoryboard}
                      onGenerateAudio={generateSceneAudio}
                      onEnhancePrompt={enhanceVisualPrompt}
                      onToggleCharacter={async (sId, cId) => {
                        const target = scenes.find((s) => s.id === sId);
                        if (!target) return;
                        const current = target.characterIds || [];
                        const next = current.includes(cId)
                          ? current.filter((id: string) => id !== cId)
                          : [...current, cId];
                        await updateSceneFields(sId, { characterIds: next });
                      }}
                      onUpdateSceneFields={updateSceneFields}
                      onRequestDeleteScene={(sId) => setDeleteSceneId(sId)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {!isPublicView && (
              <button
                type="button"
                onClick={handleAddScene}
                className="w-full py-6 border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl flex items-center justify-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add New Scene
              </button>
            )}
          </motion.div>
        )}

        {activeTab === 'cast' && (
          <motion.div
            key="cast"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {characters.map((char) => (
              <div
                key={char.id}
                className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="aspect-square rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden relative">
                    {char.imageUrl ? (
                      <Image
                        src={char.imageUrl}
                        alt={char.name}
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-700">
                        <Users className="w-12 h-12" />
                      </div>
                    )}
                    {char.isAiGenerated && (
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/75 border border-emerald-500/30 text-emerald-400 text-[10px] font-medium">
                        AI Portrait
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-zinc-100">{char.name}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {char.description || 'No physical profile provided.'}
                    </p>
                  </div>
                </div>

                {!isPublicView && (
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => openCharacterModal(char)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
                    >
                      Edit Character
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteCharId(char.id)}
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-zinc-900 border border-zinc-800 hover:border-red-500/40 text-zinc-400 hover:text-red-400 flex items-center justify-center transition-colors"
                      title="Delete character"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}

            {!isPublicView && (
              <button
                type="button"
                onClick={() => openCharacterModal()}
                className="bg-[#111114]/60 border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-6 flex flex-col items-center justify-center gap-3 text-zinc-400 hover:text-zinc-200 transition-colors min-h-[320px]"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium">Add Cast Member</span>
              </button>
            )}
          </motion.div>
        )}

        {activeTab === 'bible' && (
          <motion.div
            key="bible"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between max-w-5xl mx-auto">
              <div>
                <h2 className="text-xl font-display font-bold text-zinc-100">Production Bible</h2>
                <p className="text-xs text-zinc-400">Print-ready screenplay, cast profiles, and storyboard sheets</p>
              </div>
              {!isPublicView && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Print / Export PDF
                </button>
              )}
            </div>
            <div className="rounded-xl overflow-hidden border border-zinc-800">
              <ProductionBible project={project} characters={characters} scenes={scenes} />
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="max-w-2xl space-y-6"
          >
            <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400">Film Genre</label>
                <select
                  value={project.genre || 'sci-fi'}
                  disabled={isPublicView}
                  onChange={async (e) => {
                    await updateDoc(doc(db, 'filmProjects', projectId as string), { genre: e.target.value });
                    toast.success('Genre updated.');
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/50"
                >
                  <option value="sci-fi">Sci-Fi Thriller</option>
                  <option value="noir">Neo-Noir</option>
                  <option value="fantasy">Epic Fantasy</option>
                  <option value="horror">Psychological Horror</option>
                  <option value="drama">Period Drama</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Collaborative Visibility
                </label>
                <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-zinc-100">Public Share Link</p>
                    <p className="text-xs text-zinc-500">
                      Allow read-only access to the Production Bible and rendered scenes.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isPublicView}
                    onClick={async () => {
                      await updateDoc(doc(db, 'filmProjects', projectId as string), {
                        isPublic: !project.isPublic,
                      });
                      toast.success(!project.isPublic ? 'Public link enabled.' : 'Project set to private.');
                    }}
                    className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                      project.isPublic ? 'bg-emerald-500' : 'bg-zinc-800'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full transition-transform ${
                        project.isPublic ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {project.isPublic && (
                  <div className="flex items-center justify-between gap-3 p-3 bg-zinc-950 border border-zinc-800 rounded-lg">
                    <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 truncate">
                      <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                      {typeof window !== 'undefined' ? `${window.location.origin}/share/${projectId}` : ''}
                    </div>
                    <button
                      type="button"
                      onClick={handleShareProject}
                      className="px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-700 text-xs font-medium text-emerald-400 hover:bg-zinc-800 shrink-0"
                    >
                      Copy URL
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5" />
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-4 gap-2.5">
                  {['16:9', '9:16', '1:1', '21:9'].map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      disabled={isPublicView}
                      onClick={async () => {
                        await updateDoc(doc(db, 'filmProjects', projectId as string), { aspectRatio: ratio });
                        toast.success(`Aspect ratio set to ${ratio}.`);
                      }}
                      className={`py-2.5 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        project.aspectRatio === ratio
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400">Default Quality</label>
                <div className="grid grid-cols-4 gap-2.5">
                  {['480p', '720p', '1080p', '4k'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isPublicView}
                      onClick={async () => {
                        await updateDoc(doc(db, 'filmProjects', projectId as string), { quality: q });
                        toast.success(`Default quality set to ${q}.`);
                      }}
                      className={`py-2.5 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        project.quality === q
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!isPublicView && (
              <div className="pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteProject(true)}
                  className="w-full py-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold uppercase tracking-wider hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Film Project
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Screening Room Preview Modal */}
      <AnimatePresence>
        {previewOpen && currentPreviewScene && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewOpen(false)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative w-full max-w-4xl bg-[#111114] border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono text-emerald-400 tabular-nums">
                    SCREENING ROOM · SCENE {previewIndex + 1} / {scenes.length}
                  </span>
                  <h3 className="text-base font-semibold text-zinc-100">{currentPreviewScene.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="aspect-video bg-black relative flex items-center justify-center">
                {currentPreviewScene.videoUrl ? (
                  <video
                    key={currentPreviewScene.id}
                    src={currentPreviewScene.videoUrl}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                ) : currentPreviewScene.storyboardUrl ? (
                  <Image
                    src={currentPreviewScene.storyboardUrl}
                    alt={currentPreviewScene.title}
                    fill
                    className="object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center space-y-2 text-zinc-500 px-6">
                    <Clapperboard className="w-10 h-10 mx-auto" />
                    <p className="text-sm">This scene has not been rendered yet.</p>
                  </div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-zinc-400 line-clamp-2 flex-1">{currentPreviewScene.script}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={previewIndex === 0}
                    onClick={() => setPreviewIndex((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-200 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={previewIndex >= scenes.length - 1}
                    onClick={() => setPreviewIndex((i) => Math.min(scenes.length - 1, i + 1))}
                    className="px-3 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                  >
                    Next Scene
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Character Editor Modal */}
      <AnimatePresence>
        {charModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCharModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveCharacter}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative w-full max-w-lg bg-[#111114] border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-display font-semibold text-zinc-100">
                  {editingCharId ? 'Edit Cast Member' : 'Add Cast Member'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCharModalOpen(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-100 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden relative shrink-0 flex items-center justify-center">
                  {charImageUrl ? (
                    <Image
                      src={charImageUrl}
                      alt={charName || 'Portrait'}
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Users className="w-8 h-8 text-zinc-700" />
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <label className="min-h-[38px] px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Upload Portrait
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCharPortraitUpload(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateCharPortrait}
                    disabled={isGeneratingCharImg || !charName.trim()}
                    className="min-h-[38px] px-3 py-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    {isGeneratingCharImg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Generate AI Portrait
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Character Name *</label>
                  <input
                    type="text"
                    required
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="e.g. Elena Vance"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Physical Description</label>
                  <textarea
                    value={charDescription}
                    onChange={(e) => setCharDescription(e.target.value)}
                    placeholder="Appearance, wardrobe, lighting cues..."
                    className="w-full h-20 bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-200 outline-none focus:border-emerald-500/50 resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Director Instructions</label>
                  <textarea
                    value={charRoleInstructions}
                    onChange={(e) => setCharRoleInstructions(e.target.value)}
                    placeholder="Demeanor, pacing, vocal tone..."
                    className="w-full h-20 bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-200 outline-none focus:border-emerald-500/50 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setCharModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingChar}
                  className="px-5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold disabled:opacity-50"
                >
                  {isSavingChar ? 'Saving...' : 'Save Character'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={Boolean(deleteSceneId)}
        title="Delete Scene"
        description="This removes the scene and its script from your production timeline permanently."
        confirmLabel="Delete Scene"
        isLoading={isDeleting}
        onCancel={() => setDeleteSceneId(null)}
        onConfirm={handleConfirmDeleteScene}
      />
      <ConfirmModal
        isOpen={Boolean(deleteCharId)}
        title="Remove Cast Member"
        description="This deletes the character profile from this film project."
        confirmLabel="Remove Character"
        isLoading={isDeleting}
        onCancel={() => setDeleteCharId(null)}
        onConfirm={handleConfirmDeleteCharacter}
      />
      <ConfirmModal
        isOpen={confirmDeleteProject}
        title="Delete Film Project"
        description="Are you sure you want to permanently delete this entire film project? This cannot be undone."
        confirmLabel="Delete Project"
        isLoading={isDeleting}
        onCancel={() => setConfirmDeleteProject(false)}
        onConfirm={handleConfirmDeleteProject}
      />
    </div>
  );
}
