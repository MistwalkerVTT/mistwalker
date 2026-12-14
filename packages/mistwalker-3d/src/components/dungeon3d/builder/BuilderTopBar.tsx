import React from 'react';
import {
  Check,
  FolderOpen,
  Hammer,
  HelpCircle,
  Layers,
  Play,
  Redo2,
  Save,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CameraPresetMode } from '../cameraDirector3D';
import type { SavedBuilderMapFile } from '../mapMaker/builderMapStorage';

export interface BuilderTopBarProps {
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onSaveMap: () => void;
  justSaved?: boolean;
  onLoadMapFile: (file: File) => void;
  onToggleHelp: () => void;
  workspaceMode: 'builder' | 'play';
  onSwitchMode: (mode: 'builder' | 'play') => void;
  showRestoreMapFloor: boolean;
  onRestoreMapFloor: () => void;
  cameraPreset: CameraPresetMode;
  onSelectCameraPreset: (preset: CameraPresetMode) => void;
  onFitMap?: () => void;
  audioMuted: boolean;
  onToggleAudioMuted: () => void;
  assetDockOpen: boolean;
  onOpenAssetDock: () => void;
  savedDraftOffer: SavedBuilderMapFile | null;
  onRestoreDraft: (draft: SavedBuilderMapFile) => void;
  onDismissDraft: () => void;
}

export const BuilderTopBar: React.FC<BuilderTopBarProps> = ({
  canUndo,
  canRedo,
  undoCount,
  onUndo,
  onRedo,
  onSaveMap,
  justSaved = false,
  onLoadMapFile,
  onToggleHelp,
  workspaceMode,
  onSwitchMode,
  showRestoreMapFloor,
  onRestoreMapFloor,
  cameraPreset,
  onSelectCameraPreset,
  onFitMap,
  audioMuted,
  onToggleAudioMuted,
  assetDockOpen,
  onOpenAssetDock,
  savedDraftOffer,
  onRestoreDraft,
  onDismissDraft,
}) => {
  return (
    <div className="pointer-events-none absolute top-0 left-0 right-0 z-40 flex flex-col">
      <div className="pointer-events-auto flex items-center justify-between gap-2 px-3 py-2 bg-zinc-950/90 border-b border-zinc-800/90 backdrop-blur-md shadow-lg">
        {/* Left: Undo / Redo / Save / Load / Help */}
        <div className="flex items-center gap-1 text-[11px]">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-zinc-200 hover:bg-zinc-800 disabled:opacity-35 transition"
            title="Undo last change (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
            {undoCount > 0 && <span className="text-[9px] text-zinc-400">{undoCount}</span>}
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-zinc-200 hover:bg-zinc-800 disabled:opacity-35 transition"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-zinc-800 mx-0.5" />
          <button
            onClick={onSaveMap}
            className={`w-[66px] justify-center flex items-center gap-1 px-2 py-1 rounded-md font-medium transition ${
              justSaved
                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                : 'text-emerald-300 hover:bg-emerald-500/15 border border-transparent'
            }`}
            title="Save changes directly to current map file (Ctrl+S)"
          >
            {justSaved ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Save className="w-3.5 h-3.5 shrink-0" />}
            <span>{justSaved ? 'Saved' : 'Save'}</span>
          </button>
          <label
            className="flex items-center gap-1 px-2 py-1 rounded-md text-sky-300 hover:bg-sky-500/15 font-medium cursor-pointer transition"
            title="Load saved 3D map file (.mw3d.json)"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Load
            <input
              type="file"
              accept=".json,.mw3d.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onLoadMapFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <button
            onClick={onToggleHelp}
            className="p-1 rounded-md text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 transition"
            title="Builder Controls & Shortcuts"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Builder Mode | Play Mode */}
        <div className="flex items-center gap-1 p-0.5 rounded-full bg-zinc-900 border border-zinc-700/80 text-xs font-bold">
          <button
            onClick={() => onSwitchMode('builder')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition ${
              workspaceMode === 'builder'
                ? 'bg-amber-500 text-zinc-950 shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            Builder Mode
          </button>
          <button
            onClick={() => onSwitchMode('play')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition ${
              workspaceMode === 'play'
                ? 'bg-emerald-500 text-zinc-950 shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            Play Mode
          </button>
        </div>

        {/* Right: Quick Floor Restore + Camera Presets + SFX + Inspector Toggle */}
        <div className="flex items-center gap-1.5 text-[11px]">
          {showRestoreMapFloor && (
            <button
              onClick={onRestoreMapFloor}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 font-semibold transition"
              title="Restore the 2D battlemap floor image"
            >
              <Layers className="w-3.5 h-3.5" />
              Show Map Floor
            </button>
          )}
          <div className="flex items-center gap-0.5 bg-zinc-900 p-0.5 rounded-md border border-zinc-800">
            {(
              [
                ['isometric', 'Iso'],
                ['dramatic', 'Hero'],
                ['topdown', 'Top'],
              ] as Array<[CameraPresetMode, string]>
            ).map(([preset, label]) => (
              <button
                key={preset}
                onClick={() => onSelectCameraPreset(preset)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                  cameraPreset === preset
                    ? 'bg-amber-500 text-zinc-950 font-bold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
            {onFitMap && (
              <button
                onClick={onFitMap}
                className="px-2 py-0.5 rounded text-[10px] font-medium text-sky-300 hover:text-white hover:bg-zinc-800 transition"
                title="Frame entire dungeon map (Shortcut: H)"
              >
                Fit
              </button>
            )}
          </div>
          <button
            onClick={onToggleAudioMuted}
            className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-medium transition ${
              !audioMuted
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title={audioMuted ? 'Unmute Builder SFX' : 'Mute Builder SFX'}
          >
            {audioMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            {audioMuted ? 'Off' : 'On'}
          </button>
          {!assetDockOpen && (
            <button
              onClick={onOpenAssetDock}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-amber-400/50 text-amber-200 font-semibold transition"
              title="Open 3D Studio Inspector"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Inspector
            </button>
          )}
        </div>
      </div>

      {/* Draft Restore Banner cleanly below the top header bar */}
      {savedDraftOffer && (
        <div className="px-3 pt-2 flex items-center">
          <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/95 border border-amber-500/60 text-amber-100 text-[11px] shadow-xl backdrop-blur-md">
            <span className="truncate max-w-[260px]">Draft: {savedDraftOffer.sceneTitle}</span>
            <button
              onClick={() => onRestoreDraft(savedDraftOffer)}
              className="px-2 py-0.5 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold"
            >
              Restore
            </button>
            <button onClick={onDismissDraft} className="text-amber-300/70 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
