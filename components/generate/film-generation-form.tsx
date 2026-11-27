'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { useToast } from '@/components/providers/toast-provider';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  Film,
  UserPlus,
  Plus,
  Trash2,
  Sparkles,
  Play,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Type as TypeIcon,
  Zap,
  Wand2,
  Mic,
  MicOff,
  FileText,
  MapPin,
  Coins,
  Check,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { reserveCredits } from '@/lib/services';
import { uploadImageToStorage } from '@/lib/storage-service';
import { GoogleGenAI, Type } from '@google/genai';

interface Character {
  id: string;
  name: string;
  imageUrl: string;
  description: string;
  roleInstructions: string;
  isAiGenerated: boolean;
}

interface Scene {
  id: string;
  title: string;
  location: string;
  script: string;
  prompt: string;
  shotType?: string;
  mood?: string;
  characterIds: string[];
  status: 'pending' | 'generating' | 'completed' | 'failed';
}

function createStableId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

async function callStudioAi(payload: {
  action: 'text' | 'script' | 'image';
  prompt: string;
  aspectRatio?: string;
}) {
  const clientKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (clientKey) {
    const ai = new GoogleGenAI({ apiKey: clientKey });
    if (payload.action === 'script') {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: payload.prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                script: { type: Type.STRING },
                characters: { type: Type.ARRAY, items: { type: Type.STRING } },
                shotType: { type: Type.STRING },
                mood: { type: Type.STRING },
                prompt: { type: Type.STRING },
              },
              required: ['title', 'location', 'script', 'characters', 'shotType', 'mood', 'prompt'],
            },
          },
        },
      });
      return { text: response.text || '[]' };
    }
    if (payload.action === 'image') {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: payload.prompt }] },
        config: {
          imageConfig: { aspectRatio: (payload.aspectRatio as '1:1' | '16:9' | '9:16') || '1:1' },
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
      throw new Error('No image data returned from model.');
    }
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: payload.prompt,
    });
    return { text: response.text || '' };
  }

  const res = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI generation request failed.');
  }
  return data;
}

export default function FilmGenerationForm() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [step, setStep] = useState<'setup' | 'cast' | 'scenes'>('setup');
  const [title, setTitle] = useState('');
  const [director, setDirector] = useState('');
  const [genre, setGenre] = useState('sci-fi');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '21:9'>('16:9');
  const [quality, setQuality] = useState<'480p' | '720p' | '1080p' | '4k'>('1080p');
  const [storyPrompt, setStoryPrompt] = useState('');
  const [audioPromptUrl, setAudioPromptUrl] = useState<string | null>(null);
  const [documentContent, setDocumentContent] = useState<string | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const [characters, setCharacters] = useState<Character[]>([
    {
      id: createStableId('char'),
      name: '',
      imageUrl: '',
      description: '',
      roleInstructions: '',
      isAiGenerated: false,
    },
  ]);

  const [isGeneratingCharacter, setIsGeneratingCharacter] = useState<string | null>(null);
  const [isUploadingCharacter, setIsUploadingCharacter] = useState<string | null>(null);
  const [enhancingFields, setEnhancingFields] = useState<Record<string, boolean>>({});

  const [scenes, setScenes] = useState<Scene[]>([]);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);

  const availableCredits = Math.max(0, Number(user?.credits || 0) - Number(user?.creditsReserved || 0));
  const productionCost = Math.max(10, scenes.length * 10);

  const handleImageUpload = (id: string, file: File) => {
    setIsUploadingCharacter(id);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string;
        const storageUrl = await uploadImageToStorage(
          `characters/${user?.id || 'studio'}/${id}_${Date.now()}.jpg`,
          base64,
          800,
          800
        );
        setCharacters((prev) =>
          prev.map((c) => (c.id === id ? { ...c, imageUrl: storageUrl, isAiGenerated: false } : c))
        );
        toast.success('Character portrait uploaded to cloud storage.');
      } catch (err: any) {
        toast.error(err?.message || 'Failed to upload portrait image.');
      } finally {
        setIsUploadingCharacter(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const addCharacter = () => {
    const newId = createStableId('char');
    setCharacters((prev) => [
      ...prev,
      {
        id: newId,
        name: '',
        imageUrl: '',
        description: '',
        roleInstructions: '',
        isAiGenerated: false,
      },
    ]);
    toast.success('New character slot added to cast.');
  };

  const removeCharacter = (id: string) => {
    setCharacters((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((c) => c.id !== id);
    });
  };

  const generateCharacterImage = async (charId: string) => {
    const char = characters.find((c) => c.id === charId);
    if (!char || !char.name.trim()) {
      const msg = 'Please enter a character name before generating a portrait.';
      setError(msg);
      toast.warning(msg);
      return;
    }

    setIsGeneratingCharacter(charId);
    setError(null);

    try {
      let finalDescription = char.description;
      if (!finalDescription.trim()) {
        const descData = await callStudioAi({
          action: 'text',
          prompt: `Generate a detailed physical description for a character named "${char.name}" in a ${genre} film. Focus on facial features, hair, wardrobe, and distinct traits for visual continuity. Keep it to 2-3 sentences.`,
        });
        finalDescription = descData.text || '';
        setCharacters((prev) =>
          prev.map((c) => (c.id === charId ? { ...c, description: finalDescription } : c))
        );
      }

      const portraitPrompt = `Cinematic character portrait of ${char.name}. ${finalDescription}. High detail, studio lighting, clear view of the face. Style: ${genre} film.`;
      const imgData = await callStudioAi({
        action: 'image',
        prompt: portraitPrompt,
        aspectRatio: '1:1',
      });

      if (!imgData.dataUrl) {
        throw new Error('No portrait image data received.');
      }

      const storageUrl = await uploadImageToStorage(
        `characters/${user?.id || 'studio'}/${charId}_${Date.now()}.jpg`,
        imgData.dataUrl,
        800,
        800
      );

      setCharacters((prev) =>
        prev.map((c) => (c.id === charId ? { ...c, imageUrl: storageUrl, isAiGenerated: true } : c))
      );
      toast.success(`Portrait forged for ${char.name}.`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to generate character portrait.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsGeneratingCharacter(null);
    }
  };

  const enhanceCharacterField = async (
    charId: string,
    field: 'name' | 'description' | 'roleInstructions'
  ) => {
    const char = characters.find((c) => c.id === charId);
    if (!char) return;

    if (field !== 'name' && !char.name.trim()) {
      const msg = 'Enter a character name first to refine this field.';
      setError(msg);
      toast.warning(msg);
      return;
    }

    const fieldKey = `${charId}_${field}`;
    setEnhancingFields((prev) => ({ ...prev, [fieldKey]: true }));

    try {
      let prompt = '';
      if (field === 'name') {
        prompt = `Suggest a memorable cinematic character name for a ${genre} film. ${
          char.description ? `Description: ${char.description}` : ''
        } ${char.roleInstructions ? `Role: ${char.roleInstructions}` : ''} Output ONLY the name.`;
      } else if (field === 'description') {
        prompt = `Refine this character's physical profile for visual consistency in AI video generation. Name: ${char.name}. Current: ${char.description || 'None'}. Genre: ${genre}. Output 30-50 words.`;
      } else {
        prompt = `Write concise director's performance instructions for ${char.name} in a ${genre} film. Current: ${char.roleInstructions || 'None'}. Cover demeanor and dialogue cadence in 30-50 words.`;
      }

      const data = await callStudioAi({ action: 'text', prompt });
      if (data.text) {
        setCharacters((prev) =>
          prev.map((c) => (c.id === charId ? { ...c, [field]: data.text.trim() } : c))
        );
        toast.success('Character profile enhanced.');
      }
    } catch (err: any) {
      toast.error(err?.message || `Failed to enhance ${field}.`);
    } finally {
      setEnhancingFields((prev) => ({ ...prev, [fieldKey]: false }));
    }
  };

  const enhancePrompt = async (text: string, type: 'story' | 'scene', sceneId?: string) => {
    if (!text.trim()) {
      toast.warning('Enter an initial concept before enhancing.');
      return;
    }
    setIsEnhancing(true);
    try {
      const data = await callStudioAi({
        action: 'text',
        prompt: `Enhance this ${
          type === 'story' ? 'film story concept' : 'cinematic scene prompt'
        } for AI video generation. Add lighting, camera movement, and atmosphere. Original: ${text}. Output ONLY the enhanced text.`,
      });
      if (data.text) {
        if (type === 'story') {
          setStoryPrompt(data.text.trim());
        } else if (sceneId) {
          updateScene(sceneId, { prompt: data.text.trim() });
        }
        toast.success('Prompt refined with cinematic direction.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to enhance prompt.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setMicBlocked(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicBlocked(true);
        toast.error('Microphone access is blocked by your browser.');
      } else {
        toast.error(`Microphone error: ${event.error}. Check your input device.`);
      }
    };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setStoryPrompt((prev) => prev + (prev ? ' ' : '') + transcript);
      setAudioPromptUrl('captured');
      toast.success('Voice dictation appended to story concept.');
    };

    recognition.start();
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    try {
      if (file.type === 'text/plain' || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
        const text = await file.text();
        setDocumentContent(text.slice(0, 12000));
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
        toast.success(`Imported treatment from ${file.name}`);
      } else {
        setDocumentContent(`[Treatment Reference: ${file.name}]`);
        toast.info(`Attached reference filename: ${file.name}. For full parsing, upload .txt or .md.`);
      }
    } catch {
      toast.error('Failed to read uploaded file.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const generateInitialScript = async () => {
    setError(null);

    if (!title.trim()) {
      const msg = 'Please enter a film title in the Setup step.';
      setError(msg);
      setStep('setup');
      toast.warning(msg);
      return;
    }
    if (!storyPrompt.trim()) {
      const msg = 'Please enter a story concept in the Setup step.';
      setError(msg);
      setStep('setup');
      toast.warning(msg);
      return;
    }

    const validCharacters = characters.filter((c) => c.name && c.name.trim().length > 0);
    if (validCharacters.length === 0) {
      const msg = 'Please enter a name for at least one cast character before generating the script.';
      setError(msg);
      toast.warning(msg);
      return;
    }

    setIsGeneratingScript(true);

    try {
      const charactersContext = validCharacters
        .map(
          (c) =>
            `Character: ${c.name.trim()}\nDescription: ${c.description || 'Not specified'}\nRole Instructions: ${
              c.roleInstructions || 'Follow general script'
            }`
        )
        .join('\n\n');

      const data = await callStudioAi({
        action: 'script',
        prompt: `Generate a 3-scene cinematic script based on this concept:
Title: ${title}
Genre: ${genre}
Concept: ${storyPrompt}
${documentContent ? `Additional Context: ${documentContent}` : ''}
${audioPromptUrl ? `Note: Voice dictation was provided for tone.` : ''}

Cast:
${charactersContext}

For each scene provide: title, location, script (50-100 words), characters (names from cast), shotType, mood, and prompt (detailed visual direction referencing character names and physical traits). Output JSON array.`,
      });

      const rawScenes = JSON.parse(data.text || '[]');
      const generatedScenes: Scene[] = rawScenes.map((s: any) => {
        const charIds = (s.characters || [])
          .map(
            (name: string) =>
              validCharacters.find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase())?.id
          )
          .filter(Boolean);

        return {
          id: createStableId('scene'),
          title: s.title || 'Untitled Scene',
          location: s.location || 'Studio Set',
          script: s.script || '',
          prompt: s.prompt || '',
          shotType: s.shotType || 'Wide Shot',
          mood: s.mood || 'Cinematic',
          characterIds: charIds,
          status: 'pending',
        };
      });

      setScenes(generatedScenes);
      setStep('scenes');
      toast.success(`Drafted ${generatedScenes.length} production scenes.`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to generate script.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const addScene = () => {
    setScenes((prev) => [
      ...prev,
      {
        id: createStableId('scene'),
        title: `Scene ${prev.length + 1}`,
        location: '',
        script: '',
        prompt: '',
        shotType: 'Wide Shot',
        mood: 'Cinematic',
        characterIds: [],
        status: 'pending',
      },
    ]);
    toast.success('Added new scene card.');
  };

  const removeScene = (id: string) => {
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  const updateScene = (id: string, updates: Partial<Scene>) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const toggleCharacterInScene = (sceneId: string, charId: string) => {
    setScenes((prev) =>
      prev.map((scene) => {
        if (scene.id !== sceneId) return scene;
        const currentIds = scene.characterIds || [];
        const newIds = currentIds.includes(charId)
          ? currentIds.filter((id) => id !== charId)
          : [...currentIds, charId];
        return { ...scene, characterIds: newIds };
      })
    );
  };

  const startProduction = async () => {
    if (!user) return;
    if (scenes.length === 0) {
      toast.warning('Add at least one scene before launching production.');
      return;
    }

    setIsSubmittingProject(true);
    setError(null);

    try {
      const cost = scenes.length * 10;
      await reserveCredits(user.id, cost);

      const validCharacters = characters.filter((c) => c.name && c.name.trim().length > 0);
      const coverUrl = validCharacters.find(
        (c) => c.imageUrl && c.imageUrl.startsWith('http') && c.imageUrl.length <= 2000
      )?.imageUrl;

      const projectPayload: Record<string, any> = {
        userId: user.id,
        title: title.trim(),
        director: director.trim() || user.displayName || 'Studio Director',
        genre,
        aspectRatio,
        quality,
        description: storyPrompt.trim(),
        status: 'producing',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (coverUrl) {
        projectPayload.thumbnailUrl = coverUrl;
      }

      const projectRef = await addDoc(collection(db, 'filmProjects'), projectPayload);

      const charIdMap = new Map<string, string>();
      for (const char of validCharacters) {
        const charDocRef = await addDoc(collection(db, `filmProjects/${projectRef.id}/characters`), {
          projectId: projectRef.id,
          name: char.name.trim(),
          imageUrl: char.imageUrl || '',
          description: char.description || '',
          roleInstructions: char.roleInstructions || '',
          isAiGenerated: Boolean(char.isAiGenerated),
        });
        charIdMap.set(char.id, charDocRef.id);
      }

      for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const mappedCharIds = (scene.characterIds || [])
          .map((localId) => charIdMap.get(localId) || localId)
          .filter(Boolean);

        await addDoc(collection(db, `filmProjects/${projectRef.id}/scenes`), {
          projectId: projectRef.id,
          order: i,
          title: scene.title || `Scene ${i + 1}`,
          location: scene.location || '',
          script: scene.script || '',
          visualPrompt: scene.prompt || '',
          prompt: scene.prompt || '',
          shotType: scene.shotType || 'Wide Shot',
          mood: scene.mood || 'Cinematic',
          characterIds: mappedCharIds,
          status: 'pending',
        });
      }

      toast.success('Production initialized. Redirecting to studio workspace...');
      router.push(`/dashboard/films/${projectRef.id}`);
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to start production.';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsSubmittingProject(false);
    }
  };

  const stepItems: Array<{ id: 'setup' | 'cast' | 'scenes'; num: string; label: string }> = [
    { id: 'setup', num: '01', label: 'Setup' },
    { id: 'cast', num: '02', label: 'Cast' },
    { id: 'scenes', num: '03', label: 'Scenes' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Studio Header & Credit Balance */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100 flex items-center gap-3">
            <Film className="w-7 h-7 text-emerald-400" />
            New Film Production
          </h1>
          <p className="text-sm text-zinc-400">
            Configure your brief, lock character continuity, and draft multi-scene storyboards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs">
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-zinc-400">Available:</span>
            <span className="font-mono font-semibold text-zinc-100 tabular-nums">
              {availableCredits.toLocaleString()} credits
            </span>
          </div>

          <div className="inline-flex items-center bg-[#111114] border border-zinc-800 rounded-lg p-1 gap-1">
            {stepItems.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id === 'scenes' && scenes.length === 0) return;
                  setStep(s.id);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  step === s.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span className="font-mono text-[10px] opacity-70">{s.num}</span>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>{error}</p>
              {error.toLowerCase().includes('insufficient credits') && (
                <Link
                  href="/dashboard/credits"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
                >
                  Purchase Credits via Polar.sh <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="p-1 text-red-300/60 hover:text-red-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="bg-[#111114] border border-zinc-800/80 rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <TypeIcon className="w-3.5 h-3.5" />
                  Film Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. The Last Echo"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  Director
                </label>
                <input
                  type="text"
                  value={director}
                  onChange={(e) => setDirector(e.target.value)}
                  placeholder="e.g. Denis Villeneuve"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Genre
                </label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none transition-colors"
                >
                  <option value="sci-fi">Sci-Fi Thriller</option>
                  <option value="noir">Neo-Noir</option>
                  <option value="fantasy">Epic Fantasy</option>
                  <option value="horror">Psychological Horror</option>
                  <option value="drama">Period Drama</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400">Aspect Ratio</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['16:9', '9:16', '1:1', '21:9'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        aspectRatio === ratio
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
                <label className="text-xs font-medium text-zinc-400">Render Target</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['480p', '720p', '1080p', '4k'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuality(q)}
                      className={`py-2 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        quality === q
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

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Story Concept & Treatment
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => enhancePrompt(storyPrompt, 'story')}
                    disabled={!storyPrompt.trim() || isEnhancing}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                  >
                    {isEnhancing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5" />
                    )}
                    Enhance Concept
                  </button>

                  <label className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:border-zinc-700 text-xs font-medium text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-colors">
                    {isProcessingFile ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    Upload Script
                    <input
                      type="file"
                      accept=".txt,.md,.pdf,.doc,.docx"
                      onChange={handleDocumentUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={startListening}
                    disabled={isListening}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                      isListening
                        ? 'border-blue-500/40 bg-blue-500/10 text-blue-400'
                        : audioPromptUrl
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {isListening ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                    {isListening ? 'Listening...' : audioPromptUrl ? 'Audio Captured' : 'Voice Dictation'}
                  </button>
                </div>
              </div>

              {micBlocked && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 text-xs text-amber-200 leading-relaxed">
                    <MicOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-amber-300">Microphone blocked</p>
                      <p className="text-amber-200/80">
                        Browser permission for your microphone is denied. To enable voice dictation: click the lock or tune icon next to the URL bar, set <strong>Microphone</strong> to <strong>Allow</strong>, and reload this page.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMicBlocked(false)}
                    className="p-1 text-amber-300/70 hover:text-amber-200"
                    aria-label="Close microphone notice"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="relative">
                <textarea
                  value={storyPrompt}
                  onChange={(e) => setStoryPrompt(e.target.value)}
                  placeholder="Describe the premise, central conflict, atmosphere, and key visual motifs..."
                  className="w-full h-44 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none transition-colors resize-none leading-relaxed"
                />
                {documentContent && (
                  <div className="mt-2 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                      <FileText className="w-3.5 h-3.5" />
                      Reference script attached
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocumentContent(null)}
                      className="text-emerald-400/60 hover:text-emerald-300 p-1"
                      aria-label="Remove document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep('cast')}
                disabled={!title.trim() || !storyPrompt.trim()}
                className="w-full sm:w-auto px-6 py-3 bg-zinc-100 text-zinc-950 hover:bg-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
              >
                Next: Assemble Cast
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 'cast' && (
          <motion.div
            key="cast"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {characters.map((char, idx) => (
                <div
                  key={char.id}
                  className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-zinc-500 tabular-nums">
                        CHARACTER {String(idx + 1).padStart(2, '0')}
                      </span>
                      {characters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCharacter(char.id)}
                          className="p-2 -m-1 text-zinc-500 hover:text-red-400 transition-colors"
                          title="Remove Character"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="relative aspect-square rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center">
                      {isGeneratingCharacter === char.id || isUploadingCharacter === char.id ? (
                        <div className="flex flex-col items-center gap-2 text-emerald-400">
                          <Loader2 className="w-8 h-8 animate-spin" />
                          <span className="text-xs font-medium">
                            {isUploadingCharacter === char.id ? 'Uploading to Storage...' : 'Forging Portrait...'}
                          </span>
                        </div>
                      ) : char.imageUrl ? (
                        <Image
                          src={char.imageUrl}
                          alt={char.name || 'Character portrait'}
                          fill
                          className="object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-zinc-600 text-center px-4">
                          <UserPlus className="w-8 h-8" />
                          <span className="text-xs">Upload photo or generate AI portrait</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="min-h-[40px] px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(char.id, file);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => generateCharacterImage(char.id)}
                        disabled={!char.name.trim() || isGeneratingCharacter === char.id}
                        className="min-h-[40px] px-3 py-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Portrait
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={char.name}
                          onChange={(e) =>
                            setCharacters((prev) =>
                              prev.map((c) => (c.id === char.id ? { ...c, name: e.target.value } : c))
                            )
                          }
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-medium text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
                          placeholder="Character Name *"
                        />
                        <button
                          type="button"
                          onClick={() => enhanceCharacterField(char.id, 'name')}
                          disabled={enhancingFields[`${char.id}_name`]}
                          className="min-w-[40px] min-h-[40px] rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 flex items-center justify-center transition-colors disabled:opacity-40"
                          title="Suggest Character Name"
                        >
                          {enhancingFields[`${char.id}_name`] ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <div className="relative">
                        <textarea
                          value={char.description}
                          onChange={(e) =>
                            setCharacters((prev) =>
                              prev.map((c) =>
                                c.id === char.id ? { ...c, description: e.target.value } : c
                              )
                            )
                          }
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 pr-12 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none resize-none h-20"
                          placeholder="Physical appearance, attire, lighting signature..."
                        />
                        <button
                          type="button"
                          onClick={() => enhanceCharacterField(char.id, 'description')}
                          disabled={!char.name.trim() || enhancingFields[`${char.id}_description`]}
                          className="absolute bottom-2 right-2 min-w-[36px] min-h-[36px] rounded-md border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 flex items-center justify-center transition-colors disabled:opacity-40"
                          title="Refine description"
                        >
                          {enhancingFields[`${char.id}_description`] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="relative">
                        <textarea
                          value={char.roleInstructions}
                          onChange={(e) =>
                            setCharacters((prev) =>
                              prev.map((c) =>
                                c.id === char.id ? { ...c, roleInstructions: e.target.value } : c
                              )
                            )
                          }
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 pr-12 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none resize-none h-20"
                          placeholder="Director notes: demeanor, dialogue style, motivation..."
                        />
                        <button
                          type="button"
                          onClick={() => enhanceCharacterField(char.id, 'roleInstructions')}
                          disabled={!char.name.trim() || enhancingFields[`${char.id}_roleInstructions`]}
                          className="absolute bottom-2 right-2 min-w-[36px] min-h-[36px] rounded-md border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 flex items-center justify-center transition-colors disabled:opacity-40"
                          title="Enhance director notes"
                        >
                          {enhancingFields[`${char.id}_roleInstructions`] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addCharacter}
                className="bg-[#111114]/60 border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-6 flex flex-col items-center justify-center gap-3 text-zinc-400 hover:text-zinc-200 transition-colors min-h-[320px]"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium">Add Character</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('setup')}
                className="order-2 sm:order-1 px-6 py-3 bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 rounded-lg text-sm font-medium transition-colors"
              >
                Back to Setup
              </button>
              <button
                type="button"
                onClick={generateInitialScript}
                disabled={isGeneratingScript}
                className="order-1 sm:order-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isGeneratingScript ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Screenplay...
                  </>
                ) : (
                  <>
                    Generate Script & Scenes
                    <Sparkles className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {step === 'scenes' && (
          <motion.div
            key="scenes"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="space-y-6"
          >
            <div className="space-y-5">
              {scenes.map((scene, index) => (
                <div
                  key={scene.id}
                  className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs font-mono font-semibold text-zinc-400 shrink-0 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) => updateScene(scene.id, { title: e.target.value })}
                        className="bg-transparent text-base sm:text-lg font-semibold text-zinc-100 outline-none border-b border-transparent focus:border-zinc-700 w-full"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800">
                        <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                        <input
                          type="text"
                          placeholder="Location..."
                          value={scene.location}
                          onChange={(e) => updateScene(scene.id, { location: e.target.value })}
                          className="bg-transparent border-none outline-none text-xs text-zinc-300 placeholder:text-zinc-600 w-40"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeScene(scene.id)}
                        className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                        title="Remove scene"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-zinc-400">Script / Dialogue</label>
                      <textarea
                        value={scene.script}
                        onChange={(e) => updateScene(scene.id, { script: e.target.value })}
                        className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-lg p-3.5 text-xs sm:text-sm text-zinc-200 focus:border-emerald-500/50 focus:outline-none resize-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-zinc-400">Visual Prompt</label>
                        <button
                          type="button"
                          onClick={() => enhancePrompt(scene.prompt, 'scene', scene.id)}
                          disabled={!scene.prompt.trim() || isEnhancing}
                          className="min-h-[34px] px-2.5 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                        >
                          <Wand2 className="w-3 h-3" />
                          Enhance
                        </button>
                      </div>
                      <textarea
                        value={scene.prompt}
                        onChange={(e) => updateScene(scene.id, { prompt: e.target.value })}
                        className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-lg p-3.5 text-xs sm:text-sm text-zinc-200 focus:border-emerald-500/50 focus:outline-none resize-none"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-zinc-500 mr-1">Scene Cast:</span>
                    {characters
                      .filter((c) => c.name.trim())
                      .map((char) => {
                        const isPresent = scene.characterIds.includes(char.id);
                        return (
                          <button
                            key={char.id}
                            type="button"
                            onClick={() => toggleCharacterInScene(scene.id, char.id)}
                            className={`min-h-[36px] flex items-center gap-2 px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                              isPresent
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            {isPresent && <Check className="w-3 h-3" />}
                            {char.name}
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addScene}
                className="w-full py-5 border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl flex items-center justify-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add New Scene
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => setStep('cast')}
                className="order-2 sm:order-1 px-6 py-3 bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 rounded-lg text-sm font-medium transition-colors"
              >
                Back to Cast
              </button>

              <div className="order-1 sm:order-2 flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-xs text-zinc-400 font-mono tabular-nums text-center sm:text-right">
                  Reservation: {productionCost} credits
                </span>
                <button
                  type="button"
                  onClick={startProduction}
                  disabled={isSubmittingProject}
                  className="px-7 py-3 bg-zinc-100 text-zinc-950 hover:bg-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {isSubmittingProject ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Initializing...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-zinc-950" />
                      Launch Production
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
