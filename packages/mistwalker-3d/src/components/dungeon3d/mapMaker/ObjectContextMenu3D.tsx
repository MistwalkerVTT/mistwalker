import React, { useEffect, useRef } from 'react';
import {
  Copy,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';

export interface ContextMenuTarget3D {
  kind: 'prop' | 'mini';
  id: string;
  label: string;
  screenX: number;
  screenY: number;
}

export interface ObjectContextMenu3DProps {
  target: ContextMenuTarget3D | null;
  onClose: () => void;
  onRotate: (target: ContextMenuTarget3D, deltaRad: number) => void;
  onScale: (target: ContextMenuTarget3D, factor: number) => void;
  onDuplicate?: (target: ContextMenuTarget3D) => void;
  onDelete: (target: ContextMenuTarget3D) => void;
}

export const ObjectContextMenu3D: React.FC<ObjectContextMenu3DProps> = ({
  target,
  onClose,
  onRotate,
  onScale,
  onDuplicate,
  onDelete,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [target, onClose]);

  if (!target) return null;

  // Keep menu comfortably inside viewport bounds
  const menuW = 212;
  const menuH = 220;
  const left =
    typeof window !== 'undefined'
      ? Math.max(8, Math.min(window.innerWidth - menuW - 8, target.screenX))
      : target.screenX;
  const top =
    typeof window !== 'undefined'
      ? Math.max(8, Math.min(window.innerHeight - menuH - 8, target.screenY))
      : target.screenY;

  return (
    <div
      ref={menuRef}
      style={{ left, top }}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-[130] w-[212px] rounded-xl bg-zinc-950/95 border border-zinc-700/90 shadow-2xl backdrop-blur-md p-2 text-zinc-100 space-y-1.5"
    >
      <div className="flex items-center justify-between px-1.5 pb-1 border-b border-zinc-800">
        <div className="min-w-0">
          <div className="text-xs font-bold text-amber-300 truncate">{target.label}</div>
          <div className="text-[9px] uppercase tracking-wider text-zinc-400">
            {target.kind === 'prop' ? '3D Object / Prop' : '3D Miniature / Model'}
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Rotate Controls */}
      <div className="space-y-1">
        <div className="px-1 text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">
          Rotate
        </div>
        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => onRotate(target, -Math.PI / 4)}
            className="flex items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg bg-zinc-900 hover:bg-amber-500/20 border border-zinc-800 hover:border-amber-400/50 text-[11px] font-medium transition"
            title="Rotate 45° counter-clockwise"
          >
            <RotateCcw className="w-3 h-3" />
            -45°
          </button>
          <button
            onClick={() => onRotate(target, Math.PI / 4)}
            className="flex items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg bg-zinc-900 hover:bg-amber-500/20 border border-zinc-800 hover:border-amber-400/50 text-[11px] font-medium transition"
            title="Rotate 45° clockwise"
          >
            <RotateCw className="w-3 h-3" />
            +45°
          </button>
          <button
            onClick={() => onRotate(target, Math.PI / 2)}
            className="flex items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg bg-zinc-900 hover:bg-amber-500/20 border border-zinc-800 hover:border-amber-400/50 text-[11px] font-medium transition"
            title="Rotate 90° clockwise"
          >
            +90°
          </button>
        </div>
      </div>

      {/* Scale Controls */}
      <div className="space-y-1">
        <div className="px-1 text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">
          Scale
        </div>
        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => onScale(target, 0.85)}
            className="flex items-center justify-center gap-0.5 py-1 px-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px]"
          >
            <Minimize2 className="w-3 h-3" />
            -15%
          </button>
          <button
            onClick={() => onScale(target, 0)}
            className="py-1 px-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px]"
            title="Reset scale to 1.0x"
          >
            1.0x
          </button>
          <button
            onClick={() => onScale(target, 1.15)}
            className="flex items-center justify-center gap-0.5 py-1 px-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px]"
          >
            <Maximize2 className="w-3 h-3" />
            +15%
          </button>
        </div>
      </div>

      {/* Duplicate & Delete */}
      <div className="pt-1 border-t border-zinc-800 flex items-center gap-1.5">
        {onDuplicate && target.kind === 'prop' && (
          <button
            onClick={() => {
              onDuplicate(target);
              onClose();
            }}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-zinc-900 hover:bg-sky-500/20 border border-zinc-800 hover:border-sky-400/50 text-sky-200 text-xs font-medium transition"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy
          </button>
        )}
        <button
          onClick={() => {
            onDelete(target);
            onClose();
          }}
          className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-rose-950/70 hover:bg-rose-600 border border-rose-500/50 text-rose-200 hover:text-white text-xs font-semibold transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
};
