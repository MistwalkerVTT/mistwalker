import React, { useState } from 'react';
import {
  DoorOpen,
  Hammer,
  Mountain,
  Palette,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ForgedWall3DAsset, WallSegment, WallType } from '../../../contract';
import { WALL_MATERIALS } from '../materialCatalog';

export type QuickWallOpeningType = 'normal' | 'door' | 'secret_door' | 'window' | 'terrain';
export type QuickWallSurfaceProfile = 'flat' | 'broken_ruin' | 'rocky_crag';

export interface SelectedWallBar3DProps {
  wall: WallSegment | null;
  forgedAsset: ForgedWall3DAsset | null;
  activeMaterialId?: string;
  onChangeOpeningType: (wallId: string, wallType: QuickWallOpeningType) => void;
  onChangeSurfaceProfile: (wallId: string, profile: QuickWallSurfaceProfile) => void;
  onChangeMaterial: (wallId: string, materialId: string) => void;
  onToggleDoor?: (wallId: string) => void;
  onOpenForgeStudio?: (wallId: string) => void;
  onDeleteWall: (wallId: string) => void;
  onClose: () => void;
}

const OPENING_TYPES: Array<{ id: QuickWallOpeningType; label: string }> = [
  { id: 'normal', label: 'Solid' },
  { id: 'door', label: 'Door' },
  { id: 'secret_door', label: 'Secret' },
  { id: 'window', label: 'Window' },
  { id: 'terrain', label: 'Half' },
];

const SURFACE_PROFILES: Array<{ id: QuickWallSurfaceProfile; label: string }> = [
  { id: 'flat', label: 'Flat' },
  { id: 'broken_ruin', label: 'Ruin' },
  { id: 'rocky_crag', label: 'Rocky Crag' },
];

/**
 * Floating bottom-center Wall Type, Shape & Material Thumbnail Picker shown immediately
 * whenever the user clicks any 3D wall in Builder Mode.
 */
export const SelectedWallBar3D: React.FC<SelectedWallBar3DProps> = ({
  wall,
  forgedAsset,
  activeMaterialId,
  onChangeOpeningType,
  onChangeSurfaceProfile,
  onChangeMaterial,
  onToggleDoor,
  onOpenForgeStudio,
  onDeleteWall,
  onClose,
}) => {
  const [showMaterials, setShowMaterials] = useState(false);

  if (!wall) return null;

  const currentType = (wall.wallType || wall.type || 'normal') as WallType;
  const currentProfile: QuickWallSurfaceProfile = forgedAsset?.surfaceProfile || 'flat';
  const currentMat = activeMaterialId || wall.materialId || 'ashlar_stone';
  const isDoor = currentType === 'door' || currentType === 'secret_door';

  return (
    <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2">
      {/* Popover Thumbnail Grid for Wall Materials */}
      {showMaterials && (
        <div className="w-[420px] max-w-[92vw] p-2.5 rounded-2xl bg-zinc-950/96 border border-amber-400/50 shadow-2xl backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              Choose Wall Material
            </span>
            <button
              onClick={() => setShowMaterials(false)}
              className="text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
            {WALL_MATERIALS.map((mat) => {
              const thumbUrl = mat.pbrSet
                ? `/assets/dungeon3d/pbr/${mat.pbrSet.id}/diff.jpg`
                : mat.textureUrl || null;
              const isSelected = currentMat === mat.id;
              return (
                <button
                  key={mat.id}
                  onClick={() => {
                    onChangeMaterial(wall.id, mat.id);
                    setShowMaterials(false);
                  }}
                  className={`flex flex-col gap-1 p-1 rounded-lg border text-left transition ${
                    isSelected
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-bold'
                      : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:border-amber-400/60'
                  }`}
                >
                  <div
                    className="w-full h-10 rounded overflow-hidden border border-black/40"
                    style={{
                      background: `linear-gradient(135deg, ${mat.swatch}cc 0%, #0f172a 100%)`,
                    }}
                  >
                    {thumbUrl && (
                      <img
                        src={thumbUrl}
                        alt={mat.label}
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <span className="text-[9px] truncate">{mat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Compact Wall Type Bar */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-2xl bg-zinc-950/95 border border-amber-400/60 shadow-2xl backdrop-blur-md text-[11px] text-zinc-100">
        <span className="font-bold text-amber-300 flex items-center gap-1 pr-1">
          <Shield className="w-3.5 h-3.5" />
          Wall
        </span>

        {/* Opening / Type Pills */}
        <div className="flex items-center gap-0.5 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
          {OPENING_TYPES.map((t) => {
            const active = currentType === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onChangeOpeningType(wall.id, t.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                  active
                    ? 'bg-amber-500 text-zinc-950 shadow'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 3D Surface Shape Pills */}
        <div className="flex items-center gap-0.5 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
          <Mountain className="w-3 h-3 text-amber-400 mx-1" />
          {SURFACE_PROFILES.map((p) => {
            const active = forgedAsset ? currentProfile === p.id : p.id === 'flat';
            return (
              <button
                key={p.id}
                onClick={() => onChangeSurfaceProfile(wall.id, p.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                  active
                    ? 'bg-emerald-500 text-zinc-950 shadow'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Material Thumbnails Trigger */}
        <button
          onClick={() => setShowMaterials((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold transition ${
            showMaterials
              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-400/60'
          }`}
          title="Pick wall texture/material from thumbnails"
        >
          <Sparkles className="w-3 h-3 text-amber-300" />
          Material
        </button>

        {isDoor && onToggleDoor && (
          <button
            onClick={() => onToggleDoor(wall.id)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-[10px] font-semibold"
            title="Open / Close door"
          >
            <DoorOpen className="w-3 h-3" />
            {wall.doorState === 'open' ? 'Close' : 'Open'}
          </button>
        )}

        {onOpenForgeStudio && (
          <button
            onClick={() => onOpenForgeStudio(wall.id)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[10px] font-semibold"
            title="Open this wall in Live Wall Forge"
          >
            <Hammer className="w-3 h-3" />
            Forge
          </button>
        )}

        <button
          onClick={() => onDeleteWall(wall.id)}
          className="p-1.5 rounded-lg hover:bg-rose-600/30 text-rose-300"
          title="Delete this wall"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white"
          title="Deselect wall (Esc)"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
