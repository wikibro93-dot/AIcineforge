'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Loader2, Command, X, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { doc, updateDoc, collection, addDoc, query, orderBy, getDocs, limit } from 'firebase/firestore';
import { useToast } from '@/components/providers/toast-provider';

interface DirectorVoiceControlProps {
  projectId: string;
  project: any;
  onCommandExecuted?: (message: string) => void;
}

export default function DirectorVoiceControl({
  projectId,
  onCommandExecuted,
}: DirectorVoiceControlProps) {
  const { error: showError, info } = useToast();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [micBlocked, setMicBlocked] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const commands = [
    { cmd: 'Add scene [title]', desc: 'Creates a new scene' },
    { cmd: 'Add [character] to scene [num]', desc: 'Assigns cast to scene' },
    { cmd: 'Remove [character] from scene [num]', desc: 'Removes cast from scene' },
    { cmd: 'Edit scene [num] script to [text]', desc: 'Updates a scene script' },
    { cmd: 'Edit scene [num] title to [text]', desc: 'Updates a scene title' },
    { cmd: 'Set scene [num] location to [text]', desc: 'Sets scene location' },
    { cmd: 'Change genre to [genre]', desc: 'Sets project genre' },
    { cmd: 'Set director to [name]', desc: 'Sets project director' },
    { cmd: 'Change quality to [480p/720p/1080p/4k]', desc: 'Sets video quality' },
    { cmd: 'Change aspect ratio to [16:9/9:16/1:1/21:9]', desc: 'Sets aspect ratio' },
  ];

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recog = new SpeechRecognition();
    recog.continuous = true;
    recog.interimResults = true;
    recog.lang = 'en-US';

    recog.onresult = (event: any) => {
      let currentTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }
      setTranscript(currentTranscript);
    };

    recog.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicBlocked(true);
        setFeedback(null);
        showError(
          'Microphone permission was denied by your browser.',
          'Microphone Blocked'
        );
      } else if (event.error === 'no-speech') {
        setFeedback('No speech detected. Try speaking closer to your microphone.');
      } else {
        setFeedback(`Voice error: ${event.error}`);
      }
      setIsListening(false);
    };

    setRecognition(recog);

    return () => {
      try {
        recog.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, [showError]);

  const toggleListening = () => {
    if (!recognition) {
      info('Speech recognition is unavailable in this browser. Try Chrome or Edge.', 'Voice Unavailable');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      try {
        setMicBlocked(false);
        setFeedback(null);
        recognition.start();
        setIsListening(true);
      } catch (err) {
        console.error('Recognition start error:', err);
        setIsListening(true);
      }
    }
  };

  const processCommand = useCallback(
    async (text: string) => {
      const lowerText = text.toLowerCase();
      setIsProcessing(true);
      let message = '';

      try {
        if (lowerText.includes('edit scene') && lowerText.includes('script to')) {
          const parts = lowerText.split('edit scene')[1].split('script to');
          const sceneNum = parseInt(parts[0].trim(), 10);
          const newScript = parts[1].trim();
          const snapshot = await getDocs(query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')));
          const sceneDoc = snapshot.docs[sceneNum - 1];
          if (sceneDoc) {
            await updateDoc(sceneDoc.ref, { script: newScript });
            message = `Updated script for Scene ${sceneNum}`;
          } else {
            message = `Scene ${sceneNum} not found`;
          }
        } else if (lowerText.includes('edit scene') && lowerText.includes('title to')) {
          const parts = lowerText.split('edit scene')[1].split('title to');
          const sceneNum = parseInt(parts[0].trim(), 10);
          const newTitle = parts[1].trim();
          const snapshot = await getDocs(query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')));
          const sceneDoc = snapshot.docs[sceneNum - 1];
          if (sceneDoc) {
            await updateDoc(sceneDoc.ref, { title: newTitle });
            message = `Updated title for Scene ${sceneNum}`;
          } else {
            message = `Scene ${sceneNum} not found`;
          }
        } else if (lowerText.includes('set scene') && lowerText.includes('location to')) {
          const parts = lowerText.split('set scene')[1].split('location to');
          const sceneNum = parseInt(parts[0].trim(), 10);
          const newLocation = parts[1].trim();
          const snapshot = await getDocs(query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')));
          const sceneDoc = snapshot.docs[sceneNum - 1];
          if (sceneDoc) {
            await updateDoc(sceneDoc.ref, { location: newLocation });
            message = `Updated location for Scene ${sceneNum}`;
          } else {
            message = `Scene ${sceneNum} not found`;
          }
        } else if (lowerText.includes('change genre to')) {
          const genre = lowerText.split('change genre to')[1].trim();
          await updateDoc(doc(db, 'filmProjects', projectId), { genre });
          message = `Genre updated to ${genre}`;
        } else if (lowerText.includes('set director to')) {
          const director = lowerText.split('set director to')[1].trim();
          await updateDoc(doc(db, 'filmProjects', projectId), { director });
          message = `Director set to ${director}`;
        } else if (lowerText.includes('add scene')) {
          const sceneTitle = lowerText.split('add scene')[1].trim() || 'New Scene';
          const scenesRef = collection(db, `filmProjects/${projectId}/scenes`);
          const snapshot = await getDocs(query(scenesRef, orderBy('order', 'desc'), limit(1)));
          const lastOrder = snapshot.empty ? -1 : snapshot.docs[0].data().order;
          await addDoc(scenesRef, {
            projectId,
            title: sceneTitle,
            order: lastOrder + 1,
            status: 'pending',
            script: '',
            visualPrompt: '',
            location: '',
            characterIds: [],
          });
          message = `Added new scene: ${sceneTitle}`;
        } else if (lowerText.includes('add') && lowerText.includes('to scene')) {
          const parts = lowerText.split('add')[1].split('to scene');
          const charName = parts[0].trim();
          const sceneNum = parseInt(parts[1].trim(), 10);
          const charsSnap = await getDocs(collection(db, `filmProjects/${projectId}/characters`));
          const character = charsSnap.docs.find((d) => d.data().name.toLowerCase() === charName);
          if (character) {
            const scenesSnap = await getDocs(query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')));
            const sceneDoc = scenesSnap.docs[sceneNum - 1];
            if (sceneDoc) {
              const currentIds = sceneDoc.data().characterIds || [];
              if (!currentIds.includes(character.id)) {
                await updateDoc(sceneDoc.ref, { characterIds: [...currentIds, character.id] });
                message = `Added ${character.data().name} to Scene ${sceneNum}`;
              } else {
                message = `${character.data().name} is already in Scene ${sceneNum}`;
              }
            } else {
              message = `Scene ${sceneNum} not found`;
            }
          } else {
            message = `Character "${charName}" not found`;
          }
        } else if (lowerText.includes('remove') && lowerText.includes('from scene')) {
          const parts = lowerText.split('remove')[1].split('from scene');
          const charName = parts[0].trim();
          const sceneNum = parseInt(parts[1].trim(), 10);
          const charsSnap = await getDocs(collection(db, `filmProjects/${projectId}/characters`));
          const character = charsSnap.docs.find((d) => d.data().name.toLowerCase() === charName);
          if (character) {
            const scenesSnap = await getDocs(query(collection(db, `filmProjects/${projectId}/scenes`), orderBy('order')));
            const sceneDoc = scenesSnap.docs[sceneNum - 1];
            if (sceneDoc) {
              const currentIds = sceneDoc.data().characterIds || [];
              await updateDoc(sceneDoc.ref, {
                characterIds: currentIds.filter((id: string) => id !== character.id),
              });
              message = `Removed ${character.data().name} from Scene ${sceneNum}`;
            } else {
              message = `Scene ${sceneNum} not found`;
            }
          } else {
            message = `Character "${charName}" not found`;
          }
        } else if (lowerText.includes('change quality to')) {
          const quality = lowerText.split('change quality to')[1].trim();
          const validQualities = ['480p', '720p', '1080p', '4k'];
          if (validQualities.includes(quality)) {
            await updateDoc(doc(db, 'filmProjects', projectId), { quality });
            message = `Quality set to ${quality}`;
          } else {
            message = `Invalid quality: ${quality}`;
          }
        } else if (lowerText.includes('change aspect ratio to')) {
          const ratio = lowerText.split('change aspect ratio to')[1].trim().replace(' ', ':');
          const validRatios = ['16:9', '9:16', '1:1', '21:9'];
          if (validRatios.includes(ratio)) {
            await updateDoc(doc(db, 'filmProjects', projectId), { aspectRatio: ratio });
            message = `Aspect ratio set to ${ratio}`;
          } else {
            message = `Invalid aspect ratio: ${ratio}`;
          }
        } else {
          message = "Command not recognized. Try 'Add scene Intro' or 'Change genre to noir'.";
        }

        setFeedback(message);
        if (onCommandExecuted) onCommandExecuted(message);
        setTranscript('');
        setTimeout(() => setFeedback(null), 3500);
      } catch (err) {
        console.error('Voice Command Error:', err);
        setFeedback('Error executing voice command.');
      } finally {
        setIsProcessing(false);
      }
    },
    [projectId, onCommandExecuted]
  );

  useEffect(() => {
    if (transcript && !isListening) {
      processCommand(transcript);
    }
  }, [isListening, transcript, processCommand]);

  return (
    <div className="fixed bottom-6 left-6 z-40 flex flex-col items-start gap-3 print:hidden">
      <AnimatePresence>
        {micBlocked && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="bg-[#111114] border border-red-500/40 rounded-xl p-4 w-80 shadow-2xl space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Microphone blocked
              </div>
              <button
                type="button"
                onClick={() => setMicBlocked(false)}
                aria-label="Dismiss microphone instructions"
                className="p-1 text-zinc-500 hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Browser denied microphone access. To enable Director Voice Control:
            </p>
            <ol className="text-[11px] text-zinc-400 list-decimal pl-4 space-y-1">
              <li>Click the lock or site-settings icon in the address bar.</li>
              <li>Set Microphone permission to <strong className="text-zinc-200">Allow</strong>.</li>
              <li>Reload the page or click the microphone button again.</li>
            </ol>
          </motion.div>
        )}

        {showHelp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="bg-[#111114] border border-zinc-800 rounded-xl p-5 w-80 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-100">Voice Commands</h3>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Close voice command help"
                className="p-1 text-zinc-500 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {commands.map((c, i) => (
                <div key={i} className="space-y-0.5">
                  <p className="text-[11px] font-mono text-emerald-400">{c.cmd}</p>
                  <p className="text-[11px] text-zinc-400">{c.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {(transcript || feedback || isListening) && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="bg-[#111114] border border-zinc-800 rounded-xl p-4 w-72 shadow-2xl space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Command className="w-3.5 h-3.5 text-emerald-400" />
                Director Voice
              </span>
              {isListening && <span className="text-emerald-400 font-medium">Listening</span>}
            </div>

            {feedback ? (
              <p className="text-xs font-medium text-emerald-400">{feedback}</p>
            ) : transcript ? (
              <p className="text-xs text-zinc-200 italic">&quot;{transcript}&quot;</p>
            ) : (
              <p className="text-xs text-zinc-500">Speak a command (e.g. &quot;Add scene Intro&quot;)</p>
            )}

            {isProcessing && (
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Executing...
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleListening}
          aria-label={isListening ? 'Stop voice control' : 'Start voice control'}
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shadow-lg transition-colors ${
            isListening
              ? 'bg-red-600 border-red-500 text-white'
              : 'bg-[#111114] border-zinc-800 text-zinc-200 hover:border-zinc-700'
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setShowHelp(!showHelp)}
          aria-label="Show voice commands"
          className="w-11 h-11 rounded-xl bg-[#111114] border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors"
        >
          <Command className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
