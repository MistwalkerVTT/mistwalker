import React from 'react';
import {
  ArrowDownToLine,
  Copy,
  FlipHorizontal2,
  Magnet,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import type { TransformGizmoMode } from './TransformGizmo3D';

export interface SelectedEntityBar3DProps {
  label: string;
  kind: 'prop' | 'mini';
  gizmoMode: TransformGizmoMode;
  snapEnabled: boolean;
  onChangeGizmoMode: (mode: TransformGizmoMode) => void;
  onToggleSnap: () => void;
  onLayFlat: () => void;
  onStandUp: () => void;
  onMirrorX: () => void;
  onDropToFloor: () => void;
  onDuplicate?: () => void;
  onResetTransform: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/**
 * Floating bottom-center 3D Transform Toolbar shown whenever a prop or 3D miniature is selected.
 * Drives the live 3D TransformControls gizmo (Move / Rotate / Scale & Stretch) plus quick presets.
 */
export const SelectedEntityBar3D: React.FC<SelectedEntityBar3DProps> = ({
  label,
  kind,
  gizmoMode,
  snapEnabled,
  onChangeGizmoMode,
  onToggleSnap,
  onLayFlat,
  onStandUp,
  onMirrorX,
  onDropToFloor,
  onDuplicate,
  onResetTransform,
  onDelete,
  onClose,
}) => {
  return (
    <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-2xl bg-zinc-950/95 border border-amber-400/60 shadow-2xl backdrop-blur-md text-[11px] text-zinc-100 max-w-[94%]">
      <span className="font-bold text-amber-300 max-w-[130px] truncate pr-1" title={label}>
        {label}
      </span>

      {/* Gizmo Mode Switcher: Move (G) | Rotate (E) | Scale/Stretch (S) */}
      <div className="flex items-center gap-0.5 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
        {(
          [
            ['translate', 'Move', 'G', <Move className="w-3 h-3" key="m" />],
            ['rotate', 'Rotate', 'E', <RotateCw className="w-3 h-3" key="r" />],
            ['scale', 'Scale', 'X', <Maximize2 className="w-3 h-3" key="s" />],
          ] as Array<[TransformGizmoMode, string, string, React.ReactNode]>
        ).map(([mode, title, keyHint, icon]) => {
          const active = gizmoMode === mode;
          return (
            <button
              key={mode}
              onClick={() => onChangeGizmoMode(mode)}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                active
                  ? 'bg-amber-500 text-zinc-950 shadow'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
              title={`${title} Gizmo (${keyHint})`}
            >
              {icon}
              {title}
            </button>
          );
        })}
      </div>

      {/* Snap Toggle */}
      <button
        onClick={onToggleSnap}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold transition ${
          snapEnabled
            ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
        }`}
        title="Snap movement (0.5 sq), rotation (15°), and scale (0.1x)"
      >
        <Magnet className="w-3 h-3" />
        Snap
      </button>

      {/* Quick Orientation & Ground Actions */}
      <button
        onClick={onLayFlat}
        className="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-200"
        title="Tilt object 90° to lay flat"
      >
        Lay Flat
      </button>
      <button
        onClick={onStandUp}
        className="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-200"
        title="Reset vertical tilt (stand upright)"
      >
        Stand
      </button>
      {kind === 'prop' && (
        <button
          onClick={onMirrorX}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-200"
          title="Mirror / flip horizontally (X axis)"
        >
          <FlipHorizontal2 className="w-3 h-3 text-amber-300" />
          Flip
        </button>
      )}
      <button
        onClick={onDropToFloor}
        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[10px] font-semibold"
        title="Snap object cleanly onto the 3D floor (Shortcut: F)"
      >
        <ArrowDownToLine className="w-3 h-3" />
        Floor
      </button>

      {kind === 'prop' && onDuplicate && (
        <button
          onClick={onDuplicate}
          className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white"
          title="Duplicate object (Ctrl+D)"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      )}

      <button
        onClick={onResetTransform}
        className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-300"
        title="Reset rotation, scale, and height"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onDelete}
        className="p-1.5 rounded-lg hover:bg-rose-600/30 text-rose-300"
        title="Delete selected (Del)"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white"
        title="Deselect (Esc)"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
