'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Layers,
  Clapperboard,
  Film,
} from 'lucide-react';
import CustomVideoPlayer from '@/components/customVideoPlayer';
import { renderStoryboardToVideo } from '@/lib/videoRenderer';

type FSMState =
  | 'IDLE'
  | 'GENERATING_STORYBOARD'
  | 'RENDERING_VIDEO'
  | 'ENCODING_VIDEO'
  | 'COMPLETED'
  | 'ERROR';

interface StylePreset {
  id: string;
  label: string;
  tag: string;
}

const STYLE_PRESETS: StylePreset[] = [
  { id: 'cinematic', label: 'Cinematic Film', tag: '35mm' },
  { id: 'cyberpunk', label: 'Cyberpunk Neon', tag: 'Sci-Fi' },
  { id: 'anime', label: 'Studio Anime', tag: '2D' },
  { id: 'unreal', label: '3D Unreal Render', tag: 'CG' },
];

const FSM_STEPS: { state: FSMState; title: string }[] = [
  { state: 'GENERATING_STORYBOARD', title: 'Groq Storyboard & Prompt Planning' },
  { state: 'RENDERING_VIDEO', title: 'Canvas Scene & Motion Rendering' },
  { state: 'ENCODING_VIDEO', title: 'WebM Video Encoding' },
  { state: 'COMPLETED', title: 'Video Ready for Preview & Export' },
];

export default function HomePage() {
  const [prompt, setPrompt] = useState(
    'A lone astronaut walking across glowing dunes at sunset'
  );
  const [selectedStyle, setSelectedStyle] = useState<StylePreset>(STYLE_PRESETS[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [durationSec, setDurationSec] = useState<number>(6);

  // Finite State Machine
  const [fsmState, setFsmState] = useState<FSMState>('IDLE');
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Storyboard & Video output
  const [title, setTitle] = useState<string>('');
  const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
  const [shots, setShots] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const isBusy =
    fsmState === 'GENERATING_STORYBOARD' ||
    fsmState === 'RENDERING_VIDEO' ||
    fsmState === 'ENCODING_VIDEO';

  const handleGenerate = async () => {
    if (!prompt.trim() || isBusy) return;

    setErrorMsg('');
    setVideoUrl(null);
    setProgress(15);
    setFsmState('GENERATING_STORYBOARD');

    try {
      // 1. Fetch storyboard & AI frame prompts/URLs from Groq API route
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style: selectedStyle.label,
          aspectRatio,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Storyboard generation failed');
      }

      const generatedTitle: string = data.title || 'AI Generated Video';
      const generatedEnhanced: string = data.enhancedPrompt || prompt;
      const generatedShots: string[] =
        Array.isArray(data.shots) && data.shots.length > 0 ? data.shots : [prompt];
      const generatedFrames: string[] = Array.isArray(data.frames) ? data.frames : [];

      setTitle(generatedTitle);
      setEnhancedPrompt(generatedEnhanced);
      setShots(generatedShots);

      // 2. Render & encode video on client canvas using AI images + motion
      setFsmState('RENDERING_VIDEO');
      setProgress(45);

      const compiledUrl = await renderStoryboardToVideo({
        title: generatedTitle,
        styleId: selectedStyle.id,
        shots: generatedShots,
        frames: generatedFrames,
        aspectRatio,
        durationSec,
        onProgress: (pct) => {
          if (pct >= 65) {
            setFsmState('ENCODING_VIDEO');
          }
          setProgress(45 + Math.round(pct * 0.55));
        },
      });

      setVideoUrl(compiledUrl);
      setProgress(100);
      setFsmState('COMPLETED');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong');
      setFsmState('ERROR');
    }
  };

  const getStepStatus = (target: FSMState) => {
    const order: FSMState[] = [
      'IDLE',
      'GENERATING_STORYBOARD',
      'RENDERING_VIDEO',
      'ENCODING_VIDEO',
      'COMPLETED',
    ];
    const currentIdx = order.indexOf(fsmState);
    const targetIdx = order.indexOf(target);

    if (fsmState === 'ERROR') return 'error';
    if (fsmState === 'COMPLETED' || currentIdx > targetIdx) return 'done';
    if (currentIdx === targetIdx) return 'active';
    return 'pending';
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600">
              <Clapperboard className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold">AI Video Generator</h1>
              <p className="text-xs text-zinc-400">Next.js + Tailwind + Groq + Canvas</p>
            </div>
          </div>

          <div className="rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 font-mono text-xs text-violet-400">
            {fsmState}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-12">
        {/* Controls Column */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Wand2 className="h-4 w-4 text-violet-400" />
              Prompt
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none"
              placeholder="Enter video scene prompt..."
            />

            {/* Style Presets */}
            <div className="mt-5">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Layers className="h-4 w-4 text-violet-400" />
                Style Preset
              </label>
              <div className="grid grid-cols-2 gap-2">
                {STYLE_PRESETS.map((preset) => {
                  const active = selectedStyle.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedStyle(preset)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                        active
                          ? 'border-violet-500 bg-violet-600/20 text-violet-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <span className="font-medium">{preset.label}</span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px]">
                        {preset.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aspect Ratio & Duration */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-400">
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['16:9', '9:16', '1:1'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspectRatio(ratio)}
                      className={`rounded-lg border py-1.5 font-mono text-xs transition ${
                        aspectRatio === ratio
                          ? 'border-violet-500 bg-violet-600/20 text-violet-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-400">
                  Duration ({durationSec}s)
                </label>
                <select
                  value={durationSec}
                  onChange={(e) => setDurationSec(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 focus:border-violet-500 focus:outline-none"
                >
                  <option value={4}>4 Seconds</option>
                  <option value={6}>6 Seconds</option>
                  <option value={9}>9 Seconds</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isBusy || !prompt.trim()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing ({progress}%)
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Video
                </>
              )}
            </button>
          </div>

          {/* Progress & State Machine Panel */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300">Generation Progress</span>
              <span className="font-mono text-violet-400">{progress}%</span>
            </div>

            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full bg-violet-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="space-y-2">
              {FSM_STEPS.map((step) => {
                const status = getStepStatus(step.state);
                return (
                  <div
                    key={step.state}
                    className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-xs"
                  >
                    <span
                      className={
                        status === 'active'
                          ? 'font-semibold text-violet-300'
                          : status === 'done'
                          ? 'text-emerald-400'
                          : 'text-zinc-500'
                      }
                    >
                      {step.title}
                    </span>
                    {status === 'active' && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
                    )}
                    {status === 'done' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>
                );
              })}
            </div>

            {fsmState === 'ERROR' && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </section>

        {/* Output Column */}
        <section className="space-y-6 lg:col-span-7">
          {videoUrl ? (
            <>
              <CustomVideoPlayer key={videoUrl} src={videoUrl} title={title} />

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                <span className="rounded bg-violet-600/20 px-2 py-0.5 font-mono text-[11px] text-violet-300">
                  {selectedStyle.label} • {aspectRatio} • {durationSec}s
                </span>
                <h2 className="mt-2 text-base font-bold text-white">{title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{enhancedPrompt}</p>

                <div className="mt-4 space-y-2.5">
                  {shots.map((shot, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"
                    >
                      <div className="font-mono text-[11px] text-violet-400">
                        SHOT 0{idx + 1}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-200">{shot}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-105 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center">
              <Film className="h-8 w-8 text-zinc-600" />
              <p className="mt-3 text-xs text-zinc-500">
                Prompt likh kar <span className="text-violet-400">Generate Video</span> par click karein — video yahan play aur export hoga.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}