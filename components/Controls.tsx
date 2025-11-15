"use client";

import { useRef, useState } from 'react';
import { useStudioStore } from '../lib/store';
import { useShallow } from 'zustand/react/shallow';
import clsx from 'clsx';
import { startPlaybackWithAnalyser, stopPlayback } from '../lib/audio';
import { recordCanvasWithAudioToMp4 } from '../lib/ffmpeg';

const DEFAULT_RPM_AVATARS = [
  'https://models.readyplayer.me/65dfe47ea908f1dd1c0d2e5d.glb',
  'https://models.readyplayer.me/61dcf5f2f3a54b000bfe4b32.glb',
  'https://models.readyplayer.me/63b5a2b6a9cd6a0012b7cdef.glb'
];

const OPENAI_VOICES = [
  { id: 'alloy', name: 'Alloy' },
  { id: 'verse', name: 'Verse' },
  { id: 'aria', name: 'Aria' },
  { id: 'coral', name: 'Coral' }
];

export function Controls({ canvasSelector }: { canvasSelector: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const {
    setSelectedAvatarUrl,
    setBackgroundImage,
    setEmotion,
    setAnalyser,
    setAudioElement,
    emotion,
    selectedAvatarUrl,
    audioElement,
    ttsVoice,
    setTtsVoice,
    setCurrentAudioBlob
  } = useStudioStore(useShallow((s) => ({
    setSelectedAvatarUrl: s.setSelectedAvatarUrl,
    setBackgroundImage: s.setBackgroundImage,
    setEmotion: s.setEmotion,
    setAnalyser: s.setAnalyser,
    setAudioElement: s.setAudioElement,
    emotion: s.emotion,
    selectedAvatarUrl: s.selectedAvatarUrl,
    audioElement: s.audioElement,
    ttsVoice: s.ttsVoice,
    setTtsVoice: s.setTtsVoice,
    setCurrentAudioBlob: s.setCurrentAudioBlob,
  })));

  const [text, setText] = useState("Hi! I'm your AI avatar. Let's talk.");

  const handleSelectAvatar = (url: string) => setSelectedAvatarUrl(url);
  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setBackgroundImage(reader.result as string);
    reader.readAsDataURL(f);
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('audio', f);
      form.append('voice', ttsVoice);
      const res = await fetch('/api/convert', { method: 'POST', body: form });
      if (!res.ok) throw new Error('convert failed');
      const blob = await res.blob();
      await playBlob(blob);
    } catch (e) {
      console.error(e);
      alert('Audio conversion failed');
    } finally {
      setLoading(false);
    }
  };

  const playBlob = async (blob: Blob) => {
    setCurrentAudioBlob(blob);
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    setAudioElement(audio);
    const analyser = await startPlaybackWithAnalyser(audio);
    setAnalyser(analyser);
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: ttsVoice, emotion })
      });
      if (!res.ok) throw new Error('tts failed');
      const blob = await res.blob();
      await playBlob(blob);
    } catch (e) {
      console.error(e);
      alert('TTS failed');
    } finally {
      setLoading(false);
    }
  };

  const handleStop = () => {
    stopPlayback(audioElement);
  };

  const handleExport = async () => {
    if (!audioElement) {
      alert('Generate or upload audio first.');
      return;
    }
    setLoading(true);
    try {
      const mp4 = await recordCanvasWithAudioToMp4(canvasSelector, audioElement);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(mp4);
      a.download = 'avatar.mp4';
      a.click();
    } catch (e) {
      console.error(e);
      alert('Export failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2 space-y-3">
        <div className="flex gap-2">
          {DEFAULT_RPM_AVATARS.map((u) => (
            <button key={u} className={clsx('button text-xs', selectedAvatarUrl === u && 'ring-1 ring-accent')}
              onClick={() => handleSelectAvatar(u)}>
              Ready Player Me #{u.slice(-4)}
            </button>
          ))}
          <button className="button text-xs" onClick={() => fileInputRef.current?.click()}>Background Image</button>
          <input type="file" accept="image/*" hidden ref={fileInputRef} onChange={handleUploadImage} />
        </div>

        <div className="space-y-2">
          <label className="text-xs text-gray-400">Text</label>
          <textarea className="input h-24" value={text} onChange={(e) => setText(e.target.value)} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-gray-400">Emotion</label>
            <select className="select mt-1" value={emotion} onChange={(e) => setEmotion(e.target.value as any)}>
              <option value="neutral">Neutral</option>
              <option value="happy">Happy</option>
              <option value="sad">Sad</option>
              <option value="angry">Angry</option>
              <option value="surprised">Surprised</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400">Voice</label>
            <select className="select mt-1" value={ttsVoice} onChange={(e) => setTtsVoice(e.target.value)}>
              {OPENAI_VOICES.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400">Audio</label>
            <div className="flex gap-2 mt-1">
              <button onClick={() => audioInputRef.current?.click()} className="button w-full">Upload</button>
              <input hidden ref={audioInputRef} type="file" accept="audio/*" onChange={handleAudioUpload} />
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleGenerate} className="button">Generate Speech</button>
          <button onClick={handleGenerate} className="button">Regenerate</button>
          <button onClick={handleStop} className="button">Stop</button>
          <button onClick={handleExport} className={clsx('button', loading && 'opacity-60 pointer-events-none')}>
            {loading ? 'Processing?' : 'Export MP4'}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs text-gray-400">Custom Avatar URL (GLB)</div>
        <input className="input" placeholder="https://models.readyplayer.me/....glb"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSelectAvatar((e.target as HTMLInputElement).value);
          }} />
        <div className="text-xs text-gray-500">Tip: Use Ready Player Me GLB URLs.</div>
      </div>
    </div>
  );
}
