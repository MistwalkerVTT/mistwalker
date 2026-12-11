import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Volume1, Volume2, VolumeX } from 'lucide-react';

interface PlayerVolumeDialProps {
  volume: number; // 0.0 - 1.0
  isMuted: boolean;
  onChangeVolume: (nextVolume: number) => void;
  onToggleMute: () => void;
  compact?: boolean;
}

const DEFAULT_VOLUME = 0.5;

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

const VolumeSliderBar: React.FC<{
  volume: number;
  isMuted: boolean;
  onChangeVolume: (next: number) => void;
  onToggleMute: () => void;
}> = ({ volume, isMuted, onChangeVolume, onToggleMute }) => {
  const sliderWrapRef = useRef<HTMLDivElement | null>(null);
  const effectiveVol = isMuted ? 0 : clamp01(volume);
  const pct = Math.round(effectiveVol * 100);

  // Non-passive wheel listener so scrolling over the slider never zooms the battlemap
  useEffect(() => {
    const el = sliderWrapRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      const base = isMuted ? 0 : volume;
      onChangeVolume(clamp01(Math.round((base + delta) * 100) / 100));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [volume, isMuted, onChangeVolume]);

  return (
    <div
      ref={sliderWrapRef}
      className="relative w-full flex items-center py-1 select-none"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onChangeVolume(DEFAULT_VOLUME);
      }}
      onKeyDown={(e) => {
        if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          onToggleMute();
        }
      }}
      title="Drag or scroll to adjust volume • Double-click to reset (50%)"
    >
      <div className="relative w-full h-2 rounded-full bg-zinc-800 overflow-hidden pointer-events-none">
        <div
          className={`h-full rounded-full transition-[width] duration-75 ${
            isMuted || effectiveVol <= 0.005 ? 'bg-zinc-600' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-label="Player master volume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={isMuted ? 'Muted' : `${pct}%`}
        onChange={(e) => {
          e.stopPropagation();
          onChangeVolume(clamp01(Number(e.target.value) / 100));
        }}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div
        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border shadow pointer-events-none transition-[left] duration-75 ${
          isMuted || effectiveVol <= 0.005
            ? 'bg-zinc-400 border-zinc-600'
            : 'bg-white border-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
        }`}
        style={{ left: `${pct}%` }}
      />
    </div>
  );
};

export const PlayerVolumeDial: React.FC<PlayerVolumeDialProps> = ({
  volume,
  isMuted,
  onChangeVolume,
  onToggleMute,
  compact = false,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<{ left: number; top: number } | null>(null);
  const compactContainerRef = useRef<HTMLDivElement | null>(null);
  const compactBtnRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const effectiveVol = isMuted ? 0 : clamp01(volume);
  const pct = Math.round(effectiveVol * 100);
  const VolumeIcon = isMuted || effectiveVol <= 0.005 ? VolumeX : effectiveVol < 0.5 ? Volume1 : Volume2;

  // Close popover on outside click
  useEffect(() => {
    if (!popoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        compactContainerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setPopoverOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [popoverOpen]);

  // Allow mouse wheel right on the compact icon button too
  useEffect(() => {
    if (!compact) return;
    const el = compactBtnRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      const base = isMuted ? 0 : volume;
      onChangeVolume(clamp01(Math.round((base + delta) * 100) / 100));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [compact, volume, isMuted, onChangeVolume]);

  if (compact) {
    return (
      <div ref={compactContainerRef} className="relative w-full">
        <button
          ref={compactBtnRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!popoverOpen && compactBtnRef.current) {
              const rect = compactBtnRef.current.getBoundingClientRect();
              const popoverHeight = 112;
              const clampedTop = Math.max(
                12,
                Math.min(window.innerHeight - popoverHeight - 12, rect.bottom - popoverHeight)
              );
              setPopoverCoords({ left: rect.right + 10, top: clampedTop });
            }
            setPopoverOpen((prev) => !prev);
          }}
          className={`relative w-full py-2 px-1.5 flex flex-col items-center justify-center gap-1 rounded-xl transition-all cursor-pointer border ${
            isMuted || effectiveVol <= 0.005
              ? 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              : 'bg-emerald-950/30 border-emerald-800/40 text-emerald-400 hover:text-emerald-300'
          }`}
          title={isMuted ? 'Volume: Muted (Click for slider, scroll to adjust)' : `Volume: ${pct}% (Click for slider, scroll to adjust)`}
        >
          <VolumeIcon className="w-4 h-4" />
          <div className="w-6 h-1 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${isMuted || effectiveVol <= 0.005 ? 'bg-zinc-600' : 'bg-emerald-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </button>

        {popoverOpen && popoverCoords && typeof document !== 'undefined' && createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            style={{ left: popoverCoords.left, top: popoverCoords.top }}
            className="fixed z-[120] bg-zinc-950/95 backdrop-blur-xl border border-zinc-700/80 rounded-2xl p-3 shadow-2xl flex flex-col gap-2.5 w-[190px] animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between w-full gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                Volume
              </span>
              <span
                className={`text-[11px] font-mono font-bold tabular-nums ${
                  isMuted || effectiveVol <= 0.005 ? 'text-zinc-500' : 'text-emerald-400'
                }`}
              >
                {isMuted ? 'MUTED' : `${pct}%`}
              </span>
            </div>

            <VolumeSliderBar
              volume={volume}
              isMuted={isMuted}
              onChangeVolume={onChangeVolume}
              onToggleMute={onToggleMute}
            />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              className={`w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                  : 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300 hover:bg-emerald-950/70'
              }`}
            >
              <VolumeIcon className="w-3.5 h-3.5" />
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>
          </div>,
          document.body
        )}
      </div>
    );
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`w-full rounded-xl border p-2.5 transition-colors flex flex-col gap-2 ${
        isMuted || effectiveVol <= 0.005
          ? 'bg-zinc-900/60 border-zinc-800'
          : 'bg-emerald-950/25 border-emerald-800/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          className={`flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            isMuted || effectiveVol <= 0.005 ? 'text-zinc-400 hover:text-white' : 'text-emerald-300 hover:text-emerald-200'
          }`}
          title={isMuted ? 'Unmute all player audio' : 'Mute all player audio'}
        >
          <VolumeIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{isMuted ? 'Muted' : 'Volume'}</span>
        </button>
        <span
          className={`text-[11px] font-mono font-bold tabular-nums ${
            isMuted || effectiveVol <= 0.005 ? 'text-zinc-500' : 'text-emerald-400'
          }`}
        >
          {isMuted ? '0%' : `${pct}%`}
        </span>
      </div>

      <VolumeSliderBar
        volume={volume}
        isMuted={isMuted}
        onChangeVolume={onChangeVolume}
        onToggleMute={onToggleMute}
      />
    </div>
  );
};
