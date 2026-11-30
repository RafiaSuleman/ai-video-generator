'use client';

import React, { useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Download,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface CustomVideoPlayerProps {
  src: string;
  title: string;
}

export default function CustomVideoPlayer({ src, title }: CustomVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLooping, setIsLooping] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play();
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const cycleSpeed = () => {
    const speeds = [0.5, 1, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const formatTime = (sec: number) => {
    if (!isFinite(sec)) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    const safeName = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${safeName || 'ai-video'}.webm`;
    a.click();
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-xl"
    >
      {/* Video Display */}
      <div
        onClick={togglePlay}
        className="relative flex aspect-video w-full cursor-pointer items-center justify-center bg-black"
      >
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop={isLooping}
          muted={isMuted}
          playsInline
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setIsPlaying(false)}
          className="h-full w-full object-contain"
        />

        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </div>
          </div>
        )}
      </div>

      {/* Custom Controls */}
      <div className="flex flex-col gap-3 border-t border-zinc-800 bg-zinc-900/95 px-4 py-3">
        {/* Scrubber */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-zinc-400">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.01}
            value={currentTime}
            onChange={handleSeek}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-zinc-700 accent-violet-500"
          />
          <span className="font-mono text-xs text-zinc-400">{formatTime(duration)}</span>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="rounded-lg bg-zinc-800 p-2 text-zinc-100 transition hover:bg-violet-600"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = 0;
              }}
              className="rounded-lg bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700"
              title="Restart"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="rounded-lg bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsLooping(!isLooping)}
              className={`rounded-lg p-2 transition ${
                isLooping
                  ? 'bg-violet-600/20 text-violet-300 ring-1 ring-violet-500/40'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
              title="Toggle Loop"
            >
              <Repeat className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              className="rounded-lg bg-zinc-800 px-2.5 py-1.5 font-mono text-xs text-zinc-200 transition hover:bg-zinc-700"
              title="Playback Speed"
            >
              {playbackRate}x
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700"
              title="Fullscreen"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" />
              Export WebM
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}