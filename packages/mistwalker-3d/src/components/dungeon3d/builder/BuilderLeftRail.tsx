import React, { useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronRight,
  DoorOpen,
  Eraser,
  EyeOff,
  FolderOpen,
  Grid,
  Layers,
  Mountain,
  MousePointer,
  Paintbrush,
  Pencil,
  RotateCcw,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CAMPAIGN_MAP_SPECS } from '../campaignBlueprintsData';
import type { WallDisplayMode } from '../wallExtruder';
import { TILE_MATERIALS, type TileMaterialId } from '../tileMapEngine';
import type { MapMakerLayersState } from '../mapMaker/mapMakerLayers';
import { MapMakerLayersPanel } from '../mapMaker/MapMakerLayersPanel';
import type { AssetDatabaseCategory } from '../mapMaker/assetDatabase';

export interface BuilderLeftRailProps {
  sceneMapUrl: string | null;
  floorMode: 'tiles' | 'map_relief';
  onFloorModeChange: (mode: 'tiles' | 'map_relief') => void;
  reliefScale: number;
  onReliefScaleChange: (scale: number) => void;
  selectedCampaignId: string;
  testZonePresetId: string;
  onSelectCampaign: (id: string) => void;
  onOpenScenePicker: () => void;
  onGenDungeon: () => void;
  onGenCavern: () => void;
  onResetStarter: () => void;
  onClearAll: () => void;
  // Build Tools & View
  tool: string;
  onSelectTool: (tool: string) => void;
  wallCount: number;
  tileCount: number;
  autoWallEnabled: boolean;
  onAutoWallChange: (enabled: boolean) => void;
  snapToGrid: boolean;
  onSnapToGridChange: (snap: boolean) => void;
  brushSize: 1 | 3;
  onBrushSizeChange: (size: 1 | 3) => void;
  activeTileMat: TileMaterialId;
  onSelectTileMat: (mat: TileMaterialId) => void;
  displayMode: WallDisplayMode;
  onDisplayModeChange: (mode: WallDisplayMode) => void;
  wallFadeEnabled: boolean;
  onWallFadeChange: (enabled: boolean) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onResetCamera: () => void;
  // Layers
  mapLayers: MapMakerLayersState;
  onMapLayersChange: (next: MapMakerLayersState) => void;
  onOpenAssetCategory: (cat: AssetDatabaseCategory) => void;
}

/**
 * Streamlined 3-section Builder Left Rail:
 * 1. Scene & Floor (MistWalker Scene Picker, 18 Campaign Maps, Map Art / 3D Tiles, Relief)
 * 2. Build Tools & View (Orbit/Select, Draw Walls/Doors/Windows, Tile Painter, Display/Grid/Cam)
 * 3. 3D Map Maker Layers (Dedicated 7-layer stack with Eye, Lock, Solo & Stage presets)
 *
 * All asset browsing, wall forging, token/prop inspection, and FX controls live in the
 * unified Right Studio Inspector (`Add | Walls | Scene | FX`) with zero duplication.
 */
export const BuilderLeftRail: React.FC<BuilderLeftRailProps> = ({
  sceneMapUrl,
  floorMode,
  onFloorModeChange,
  reliefScale,
  onReliefScaleChange,
  selectedCampaignId,
  testZonePresetId,
  onSelectCampaign,
  onOpenScenePicker,
  onGenDungeon,
  onGenCavern,
  onResetStarter,
  onClearAll,
  tool,
  onSelectTool,
  wallCount,
  tileCount,
  autoWallEnabled,
  onAutoWallChange,
  snapToGrid,
  onSnapToGridChange,
  brushSize,
  onBrushSizeChange,
  activeTileMat,
  onSelectTileMat,
  displayMode,
  onDisplayModeChange,
  wallFadeEnabled,
  onWallFadeChange,
  showGrid,
  onToggleGrid,
  onResetCamera,
  mapLayers,
  onMapLayersChange,
  onOpenAssetCategory,
}) => {
  const [tileToolsOpen, setTileToolsOpen] = useState(floorMode === 'tiles');

  const isTileTool = tool === 'paint_tile' || tool === 'erase_tile';

  return (
    <aside className="w-72 shrink-0 bg-zinc-900/95 border-r border-zinc-800 flex flex-col p-3 gap-2.5 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-amber-400 font-bold text-sm">
            <Box className="w-4 h-4" />
            <span>MistWalker 3D Builder</span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-0.5">Scene • Tools • 7-Layer Stack</p>
        </div>
        <a
          href="?"
          className="text-[10px] px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
        >
          Exit 3D
        </a>
      </div>

      {/* SECTION 1: Scene & Floor */}
      <div className="space-y-2 bg-zinc-950/70 p-2.5 rounded-xl border border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
            1. Scene &amp; Floor
          </span>
          {sceneMapUrl && (
            <div className="flex gap-1">
              <button
                onClick={() => onFloorModeChange('map_relief')}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                  floorMode === 'map_relief'
                    ? 'bg-indigo-500 border-indigo-400 text-white font-bold'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Map Art
              </button>
              <button
                onClick={() => {
                  onFloorModeChange('tiles');
                  setTileToolsOpen(true);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                  floorMode === 'tiles'
                    ? 'bg-amber-500 border-amber-400 text-zinc-950 font-bold'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                3D Tiles
              </button>
            </div>
          )}
        </div>

        <button
          onClick={onOpenScenePicker}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 font-semibold text-xs transition"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Load MistWalker Scene
        </button>

        <select
          value={selectedCampaignId}
          onChange={(e) => {
            if (e.target.value) onSelectCampaign(e.target.value);
          }}
          className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-100 font-medium text-[11px] focus:outline-none focus:ring-1 focus:ring-amber-400"
          title="Load a ready-made 3D campaign map"
        >
          <option value={testZonePresetId}>★ Blank Test Zone (Animations &amp; Spells)</option>
          <option value="sunken-citadel">★ Sunken Citadel of the Pale Moon (48×32)</option>
          <optgroup label="Vecna: Eve of Ruin — Ch. 7 Prototypes">
            {CAMPAIGN_MAP_SPECS.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.chapterLabel.replace('Eve of Ruin • ', '')}] {s.title} ({s.gridW}×{s.gridH})
              </option>
            ))}
          </optgroup>
        </select>

        {sceneMapUrl && floorMode === 'map_relief' && (
          <div className="flex items-center gap-2 text-[11px] text-zinc-300 pt-0.5">
            <span className="whitespace-nowrap text-zinc-400">3D Relief</span>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={reliefScale}
              onChange={(e) => onReliefScaleChange(parseFloat(e.target.value))}
              className="flex-1 accent-sky-400"
            />
            <span className="w-8 text-right font-mono text-sky-300">{reliefScale.toFixed(2)}</span>
          </div>
        )}

        {/* Collapsible Procedural Tile & Board Generators */}
        <div className="pt-1 border-t border-zinc-800/80">
          <button
            onClick={() => setTileToolsOpen((v) => !v)}
            className="w-full flex items-center justify-between text-[10px] text-zinc-400 hover:text-zinc-200 py-0.5"
          >
            <span className="flex items-center gap-1 font-medium">
              {tileToolsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              3D Floor Tiles &amp; Generators ({tileCount})
            </span>
            {isTileTool && <span className="text-amber-300 font-semibold">Active</span>}
          </button>

          {tileToolsOpen && (
            <div className="mt-1.5 space-y-1.5">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onSelectTool('paint_tile')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded text-[11px] border ${
                    tool === 'paint_tile'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Paintbrush className="w-3 h-3" />
                  Paint
                </button>
                <button
                  onClick={() => onSelectTool('erase_tile')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded text-[11px] border ${
                    tool === 'erase_tile'
                      ? 'bg-red-500/20 border-red-400 text-red-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Eraser className="w-3 h-3" />
                  Erase
                </button>
                <button
                  onClick={() => onBrushSizeChange(brushSize === 1 ? 3 : 1)}
                  className="px-2 py-1 rounded text-[10px] font-mono bg-zinc-900 border border-zinc-700 text-amber-300"
                  title="Toggle 1×1 or 3×3 tile brush"
                >
                  {brushSize}×{brushSize}
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {(Object.keys(TILE_MATERIALS) as TileMaterialId[]).map((matId) => {
                  const cfg = TILE_MATERIALS[matId];
                  const active = activeTileMat === matId;
                  return (
                    <button
                      key={matId}
                      onClick={() => {
                        onSelectTileMat(matId);
                        onSelectTool('paint_tile');
                      }}
                      className={`text-[10px] px-1.5 py-0.5 rounded border transition ${
                        active
                          ? 'bg-amber-500 border-amber-400 text-zinc-950 font-bold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  onClick={onGenDungeon}
                  className="flex items-center justify-center gap-1 py-1 rounded bg-amber-500/90 hover:bg-amber-400 text-zinc-950 font-bold text-[11px]"
                >
                  <Wand2 className="w-3 h-3" />
                  Gen Dungeon
                </button>
                <button
                  onClick={onGenCavern}
                  className="flex items-center justify-center gap-1 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-bold text-[11px]"
                >
                  <Mountain className="w-3 h-3" />
                  Gen Cavern
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] pt-0.5">
                <button onClick={onResetStarter} className="text-zinc-400 hover:text-zinc-200 underline">
                  Reset Starter
                </button>
                <button
                  onClick={onClearAll}
                  className="flex items-center gap-1 text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear Board
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Build Tools & View */}
      <div className="space-y-2 bg-zinc-950/70 p-2.5 rounded-xl border border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
            2. Build Tools ({wallCount} walls)
          </span>
          <label className="flex items-center gap-1 text-[10px] text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={snapToGrid}
              onChange={(e) => onSnapToGridChange(e.target.checked)}
              className="accent-amber-500"
            />
            Snap 5ft
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {[
            { id: 'orbit', label: 'Select / Orbit', icon: MousePointer },
            { id: 'draw_wall', label: 'Draw Wall', icon: Pencil },
            { id: 'draw_door', label: 'Draw Door', icon: DoorOpen },
            { id: 'draw_secret_door', label: 'Secret Door', icon: EyeOff },
            { id: 'draw_window', label: 'Draw Window', icon: Layers },
          ].map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTool(item.id)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Wall Display Mode + Grid / Wall Fade / Reset Cam */}
        <div className="pt-1.5 border-t border-zinc-800/80 space-y-1.5">
          <div className="grid grid-cols-3 gap-1">
            {(['full', 'cutaway', 'wireframe'] as WallDisplayMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => onDisplayModeChange(mode)}
                className={`py-1 rounded text-[10px] font-medium capitalize border ${
                  displayMode === mode
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 text-[10px]">
            <button
              onClick={onToggleGrid}
              className={`flex-1 flex items-center justify-center gap-1 py-1 rounded border ${
                showGrid
                  ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <Grid className="w-3 h-3" />
              Grid
            </button>
            <button
              onClick={() => onWallFadeChange(!wallFadeEnabled)}
              className={`flex-1 py-1 rounded border ${
                wallFadeEnabled
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
              title="Fade walls between camera and target"
            >
              Wall Fade
            </button>
            <button
              onClick={onResetCamera}
              className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300"
              title="Reset camera (Space)"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {floorMode === 'tiles' && (
            <label className="flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoWallEnabled}
                onChange={(e) => onAutoWallChange(e.target.checked)}
                className="accent-amber-500"
              />
              Auto-Wall around painted 3D tiles
            </label>
          )}
        </div>
      </div>

      {/* SECTION 3: Dedicated 7-Layer Stack */}
      <MapMakerLayersPanel
        layers={mapLayers}
        onChange={onMapLayersChange}
        onOpenAssetDatabase={onOpenAssetCategory}
      />
    </aside>
  );
};
