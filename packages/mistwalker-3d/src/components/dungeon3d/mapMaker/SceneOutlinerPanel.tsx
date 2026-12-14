import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Box,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  FlipHorizontal2,
  Lock,
  Mountain,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Users,
  Waves,
  Wind,
} from 'lucide-react';
import type { DungeonProp } from '../props3d';
import type { WaterSurfaceMode } from '../waterPlane3D';
import type { MapFrameStyle } from '../prototypeV2/biomeBackdropV2';
import type { StandeeStyle3D } from '../mini3dLoader';
import type { SceneEffectsConfig } from './mapMakerLayers';

export type SpellRenderMode3D = 'hybrid_3d' | 'jb2a_projected' | 'volumetric_only';

export interface OutlinerMiniSummary {
  id: string;
  name: string;
  gridX: number;
  gridZ: number;
  yOffset: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  visible: boolean;
}

export interface SceneOutlinerPanelProps {
  mode: 'outliner' | 'fx';
  propsList: DungeonProp[];
  minis: OutlinerMiniSummary[];
  selectedEntity: { kind: 'prop' | 'mini'; id: string; label: string } | null;
  hiddenPropIds: Set<string>;
  onSelectEntity: (entity: { kind: 'prop' | 'mini'; id: string; label: string } | null) => void;
  onFocusEntity: (entity: { kind: 'prop' | 'mini'; id: string }) => void;
  onTogglePropHidden: (propId: string) => void;
  onUpdateProp: (propId: string, patch: Partial<DungeonProp>) => void;
  onDeleteProp: (propId: string) => void;
  onUpdateMini: (
    miniId: string,
    patch: {
      visible?: boolean;
      yOffset?: number;
      rotationX?: number;
      rotationY?: number;
      rotationZ?: number;
      scale?: number;
      scaleX?: number;
      scaleY?: number;
      scaleZ?: number;
      gridX?: number;
      gridZ?: number;
    }
  ) => void;
  onDeleteMini: (miniId: string) => void;
  // Granular FX & Atmosphere controls
  effectsConfig: SceneEffectsConfig;
  onEffectsConfigChange: (next: SceneEffectsConfig) => void;
  waterMode: WaterSurfaceMode;
  waterLevel: number;
  onWaterModeChange: (mode: WaterSurfaceMode) => void;
  onWaterLevelChange: (level: number) => void;
  edgeFrameStyle: MapFrameStyle;
  onEdgeFrameStyleChange: (style: MapFrameStyle) => void;
  standeeStyle?: StandeeStyle3D;
  onStandeeStyleChange?: (style: StandeeStyle3D) => void;
  spellRenderMode?: SpellRenderMode3D;
  onSpellRenderModeChange?: (mode: SpellRenderMode3D) => void;
  onImportMiniFiles?: (files: FileList) => void;
}

export const SceneOutlinerPanel: React.FC<SceneOutlinerPanelProps> = ({
  mode,
  propsList,
  minis,
  selectedEntity,
  hiddenPropIds,
  onSelectEntity,
  onFocusEntity,
  onTogglePropHidden,
  onUpdateProp,
  onDeleteProp,
  onUpdateMini,
  onDeleteMini,
  effectsConfig,
  onEffectsConfigChange,
  waterMode,
  waterLevel,
  onWaterModeChange,
  onWaterLevelChange,
  edgeFrameStyle,
  onEdgeFrameStyleChange,
  standeeStyle = 'sculpted_relief',
  onStandeeStyleChange,
  spellRenderMode = 'hybrid_3d',
  onSpellRenderModeChange,
  onImportMiniFiles,
}) => {
  const [query, setQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'objects' | 'tokens' | 'lights'>('all');
  const [uniformScaleLocked, setUniformScaleLocked] = useState(true);

  const isLightProp = (t: string) => t === 'torch' || t === 'green_brazier' || t === 'stone_fire_pit';

  const filteredProps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return propsList.filter((p) => {
      if (filterKind === 'tokens') return false;
      if (filterKind === 'lights' && !isLightProp(p.type)) return false;
      if (filterKind === 'objects' && isLightProp(p.type)) return false;
      if (!q) return true;
      return `${p.type} ${p.id}`.toLowerCase().includes(q);
    });
  }, [propsList, query, filterKind]);

  const filteredMinis = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (filterKind === 'objects' || filterKind === 'lights') return [];
    return minis.filter((m) => (!q ? true : m.name.toLowerCase().includes(q)));
  }, [minis, query, filterKind]);

  if (mode === 'fx') {
    const setFx = (patch: Partial<SceneEffectsConfig>) =>
      onEffectsConfigChange({ ...effectsConfig, ...patch });

    return (
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs text-zinc-100">
        {/* Outer Scenery & Edge Frame */}
        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-teal-300 flex items-center gap-1.5">
              <Mountain className="w-3.5 h-3.5" />
              Outer Scenery &amp; Sky
            </span>
            <button
              onClick={() => setFx({ showOuterScenery: !effectsConfig.showOuterScenery })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                effectsConfig.showOuterScenery
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {effectsConfig.showOuterScenery ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(['world', 'plinth', 'abyss', 'none'] as MapFrameStyle[]).map((st) => (
              <button
                key={st}
                onClick={() => onEdgeFrameStyleChange(st)}
                className={`py-1 rounded text-[10px] font-medium border capitalize ${
                  edgeFrameStyle === st
                    ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {st === 'none' ? 'Off' : st}
              </button>
            ))}
          </div>
        </div>

        {/* Floating Dust Particles & Auto Room Dressing */}
        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-purple-300 flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5" />
              Floating Dust / Embers
            </span>
            <button
              onClick={() => setFx({ showDustParticles: !effectsConfig.showDustParticles })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                effectsConfig.showDustParticles
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {effectsConfig.showDustParticles ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-zinc-800/80">
            <span className="font-semibold text-sky-300 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" />
              Auto Room Dressing
            </span>
            <button
              onClick={() => setFx({ showAutoDressing: !effectsConfig.showAutoDressing })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                effectsConfig.showAutoDressing
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {effectsConfig.showAutoDressing ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Ground Mist & Distance Fog */}
        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              Rolling Ground Mist
            </span>
            <button
              onClick={() => setFx({ showGroundMist: !effectsConfig.showGroundMist })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                effectsConfig.showGroundMist
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {effectsConfig.showGroundMist ? 'ON' : 'OFF'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-[10px] text-zinc-400">
            <span className="w-20">Mist Opacity</span>
            <input
              type="range"
              min={0}
              max={0.65}
              step={0.02}
              value={effectsConfig.groundMistOpacity}
              onChange={(e) => setFx({ groundMistOpacity: Number(e.target.value) })}
              className="flex-1 accent-sky-400"
            />
            <span className="w-8 text-right text-zinc-200">
              {Math.round(effectsConfig.groundMistOpacity * 100)}%
            </span>
          </label>
          <label className="flex items-center gap-2 text-[10px] text-zinc-400">
            <span className="w-20">Scene Fog</span>
            <input
              type="range"
              min={0}
              max={0.04}
              step={0.002}
              value={effectsConfig.fogDensity}
              onChange={(e) => setFx({ fogDensity: Number(e.target.value) })}
              className="flex-1 accent-sky-400"
            />
            <span className="w-8 text-right text-zinc-200">
              {Math.round((effectsConfig.fogDensity / 0.04) * 100)}%
            </span>
          </label>
        </div>

        {/* Torch Flames & Dynamic Lights */}
        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-orange-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Torch Flames &amp; Lights
            </span>
            <button
              onClick={() => setFx({ showTorchFlames: !effectsConfig.showTorchFlames })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                effectsConfig.showTorchFlames
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {effectsConfig.showTorchFlames ? 'ON' : 'OFF'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-[10px] text-zinc-400">
            <span className="w-20">Brightness</span>
            <input
              type="range"
              min={0}
              max={2.2}
              step={0.1}
              value={effectsConfig.torchIntensity}
              onChange={(e) => setFx({ torchIntensity: Number(e.target.value) })}
              className="flex-1 accent-orange-400"
            />
            <span className="w-8 text-right text-zinc-200">
              {Math.round(effectsConfig.torchIntensity * 100)}%
            </span>
          </label>
        </div>

        {/* Water / Lava / Arcane Surface */}
        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-2">
          <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
            <Waves className="w-3.5 h-3.5" />
            Animated Floor Liquid / Hazard
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(['off', 'water', 'lava', 'arcane'] as WaterSurfaceMode[]).map((m) => (
              <button
                key={m}
                onClick={() => onWaterModeChange(m)}
                className={`py-1 rounded text-[10px] font-semibold capitalize border ${
                  waterMode === m
                    ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {waterMode !== 'off' && (
            <label className="flex items-center gap-2 text-[10px] text-zinc-400">
              <span className="w-20">Level</span>
              <input
                type="range"
                min={0.02}
                max={0.8}
                step={0.02}
                value={waterLevel}
                onChange={(e) => onWaterLevelChange(Number(e.target.value))}
                className="flex-1 accent-cyan-400"
              />
              <span className="w-8 text-right text-zinc-200">{waterLevel.toFixed(2)}</span>
            </label>
          )}
        </div>

        {/* 2D <-> 3D Fallback & Parity Styles (Never Blank Space) */}
        {(onStandeeStyleChange || onSpellRenderModeChange) && (
          <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-indigo-500/35 space-y-2">
            <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              2D ↔ 3D Token &amp; Spell Style
            </div>
            {onStandeeStyleChange && (
              <div className="space-y-1">
                <div className="text-[9px] uppercase tracking-wider text-zinc-400">
                  2D Token Stand-Up Style
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      ['sculpted_relief', '2.5D Relief'],
                      ['paper_standee', 'Paper Card'],
                      ['acrylic_medallion', 'Medallion'],
                      ['flat_pog', 'Flat Coin'],
                    ] as Array<[StandeeStyle3D, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => onStandeeStyleChange(id)}
                      className={`py-1 px-1 rounded text-[10px] font-semibold border ${
                        standeeStyle === id
                          ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {onSpellRenderModeChange && (
              <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                <div className="text-[9px] uppercase tracking-wider text-zinc-400">
                  2D Spell Render Mode
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['hybrid_3d', '3D + JB2A'],
                      ['jb2a_projected', '2D JB2A'],
                      ['volumetric_only', 'Pure 3D'],
                    ] as Array<[SpellRenderMode3D, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => onSpellRenderModeChange(id)}
                      className={`py-1 px-1 rounded text-[10px] font-semibold border ${
                        spellRenderMode === id
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // OUTLINER MODE: Live searchable list of EVERY Object, Character Token, and Light + Per-Item Inspector
  const selectedProp =
    selectedEntity?.kind === 'prop' ? propsList.find((p) => p.id === selectedEntity.id) || null : null;
  const selectedMini =
    selectedEntity?.kind === 'mini' ? minis.find((m) => m.id === selectedEntity.id) || null : null;

  return (
    <div className="flex-1 flex flex-col overflow-hidden text-zinc-100">
      {/* Search + Kind Filter */}
      <div className="p-2 border-b border-zinc-800 space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scene objects & tokens..."
            className="w-full pl-8 pr-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-100"
          />
        </div>
        <div className="grid grid-cols-4 gap-1 text-[10px]">
          {(
            [
              ['all', `All (${propsList.length + minis.length})`],
              ['objects', 'Objects'],
              ['tokens', `Tokens (${minis.length})`],
              ['lights', 'Lights'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilterKind(id)}
              className={`py-1 px-1 rounded border font-medium truncate ${
                filterKind === id
                  ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {onImportMiniFiles && (
          <label className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/45 text-emerald-200 text-[11px] font-semibold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5" />
            Import 3D Mini (.GLB / .STL)
            <input
              type="file"
              accept=".stl,.glb,.gltf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportMiniFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
          </label>
        )}
      </div>

      {/* Scrollable Scene List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredMinis.map((m) => {
          const isSel = selectedEntity?.kind === 'mini' && selectedEntity.id === m.id;
          return (
            <div
              key={m.id}
              onClick={() => onSelectEntity({ kind: 'mini', id: m.id, label: m.name })}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] transition ${
                isSel
                  ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-100'
                  : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:bg-zinc-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="flex-1 truncate font-medium">{m.name}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusEntity({ kind: 'mini', id: m.id });
                }}
                className="p-0.5 text-zinc-400 hover:text-amber-300"
                title="Focus camera"
              >
                <Crosshair className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateMini(m.id, { visible: !m.visible });
                }}
                className={`p-0.5 ${m.visible ? 'text-emerald-300' : 'text-zinc-500'}`}
                title={m.visible ? 'Hide token' : 'Show token'}
              >
                {m.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteMini(m.id);
                }}
                className="p-0.5 text-zinc-500 hover:text-rose-400"
                title="Delete token"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        {filteredProps.map((p) => {
          const isSel = selectedEntity?.kind === 'prop' && selectedEntity.id === p.id;
          const isHidden = hiddenPropIds.has(p.id);
          const label = p.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          return (
            <div
              key={p.id}
              onClick={() => onSelectEntity({ kind: 'prop', id: p.id, label })}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] transition ${
                isSel
                  ? 'bg-amber-950/50 border-amber-400/60 text-amber-100'
                  : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:bg-zinc-900'
              } ${isHidden ? 'opacity-50' : ''}`}
            >
              {isLightProp(p.type) ? (
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              ) : (
                <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              )}
              <span className="flex-1 truncate font-medium">
                {label} <span className="text-[9px] text-zinc-500">({p.gx},{p.gz})</span>
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusEntity({ kind: 'prop', id: p.id });
                }}
                className="p-0.5 text-zinc-400 hover:text-amber-300"
                title="Focus camera"
              >
                <Crosshair className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePropHidden(p.id);
                }}
                className={`p-0.5 ${!isHidden ? 'text-emerald-300' : 'text-zinc-500'}`}
                title={isHidden ? 'Show object' : 'Hide object'}
              >
                {!isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteProp(p.id);
                }}
                className="p-0.5 text-zinc-500 hover:text-rose-400"
                title="Delete object"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Pinned Per-Item Inspector for Selected Prop or Character Token */}
      {(selectedProp || selectedMini) && (
        <div className="p-2.5 border-t border-zinc-800 bg-zinc-950/95 space-y-2 text-[10px] max-h-[48%] overflow-y-auto">
          <div className="flex items-center justify-between font-bold text-amber-300">
            <span className="truncate">
              Transform: {selectedMini ? selectedMini.name : selectedEntity?.label}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  selectedMini
                    ? onUpdateMini(selectedMini.id, {
                        rotationX: 0,
                        rotationY: 0,
                        rotationZ: 0,
                        scaleX: 1,
                        scaleY: 1,
                        scaleZ: 1,
                        yOffset: 0,
                      })
                    : selectedProp &&
                      onUpdateProp(selectedProp.id, {
                        rotationX: 0,
                        rotationY: 0,
                        rotationZ: 0,
                        scale: 1,
                        scaleX: undefined,
                        scaleY: undefined,
                        scaleZ: undefined,
                        mirrorX: false,
                        mirrorZ: false,
                        yOffset: 0,
                      })
                }
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                title="Reset rotation, stretch, mirror & height"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Reset
              </button>
              <button
                onClick={() =>
                  selectedMini
                    ? onUpdateMini(selectedMini.id, { rotationY: selectedMini.rotationY + Math.PI / 4 })
                    : selectedProp &&
                      onUpdateProp(selectedProp.id, { rotationY: (selectedProp.rotationY || 0) + Math.PI / 4 })
                }
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                <RotateCw className="w-2.5 h-2.5" />
                +45°
              </button>
            </div>
          </div>

          {selectedProp && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex items-center justify-between gap-1 bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
                  <span className="text-zinc-400">X</span>
                  <input
                    type="number"
                    step={0.25}
                    value={Number(selectedProp.gx.toFixed(2))}
                    onChange={(e) => onUpdateProp(selectedProp.id, { gx: Number(e.target.value) })}
                    className="w-14 bg-transparent text-right text-zinc-100 focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between gap-1 bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
                  <span className="text-zinc-400">Z</span>
                  <input
                    type="number"
                    step={0.25}
                    value={Number(selectedProp.gz.toFixed(2))}
                    onChange={(e) => onUpdateProp(selectedProp.id, { gz: Number(e.target.value) })}
                    className="w-14 bg-transparent text-right text-zinc-100 focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="flex-1 flex items-center gap-2 text-zinc-300">
                  <span className="w-14">Height Y</span>
                  <input
                    type="range"
                    min={-1.5}
                    max={6}
                    step={0.1}
                    value={selectedProp.yOffset ?? 0}
                    onChange={(e) => onUpdateProp(selectedProp.id, { yOffset: Number(e.target.value) })}
                    className="flex-1 accent-emerald-400"
                  />
                  <span className="w-8 text-right font-mono">{(selectedProp.yOffset ?? 0).toFixed(1)}</span>
                </label>
                <button
                  onClick={() => onUpdateProp(selectedProp.id, { yOffset: 0 })}
                  className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-300"
                  title="Drop to floor (Y = 0)"
                >
                  <ArrowDownToLine className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-400">
                  <span>3-Axis Rotation</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => onUpdateProp(selectedProp.id, { rotationX: Math.PI / 2 })}
                      className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
                    >
                      Lay Flat
                    </button>
                    <button
                      onClick={() => onUpdateProp(selectedProp.id, { rotationX: 0, rotationZ: 0 })}
                      className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
                    >
                      Stand
                    </button>
                  </div>
                </div>
                {(
                  [
                    ['Horiz (Y)', 'rotationY', selectedProp.rotationY || 0],
                    ['Tilt (X)', 'rotationX', selectedProp.rotationX || 0],
                    ['Roll (Z)', 'rotationZ', selectedProp.rotationZ || 0],
                  ] as const
                ).map(([label, key, rad]) => {
                  const deg = Math.round((((rad * 180) / Math.PI) % 360 + 360) % 360);
                  return (
                    <label key={key} className="flex items-center gap-2 text-zinc-300">
                      <span className="w-14">{label}</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={deg}
                        onChange={(e) =>
                          onUpdateProp(selectedProp.id, { [key]: (Number(e.target.value) * Math.PI) / 180 })
                        }
                        className="flex-1 accent-amber-500"
                      />
                      <span className="w-8 text-right font-mono">{deg}°</span>
                    </label>
                  );
                })}
              </div>

              <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-400">
                  <span>Size &amp; Stretch</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setUniformScaleLocked((v) => !v)}
                      className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded border ${
                        uniformScaleLocked
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                          : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      }`}
                      title="Lock uniform size or unlock X/Y/Z stretching"
                    >
                      {uniformScaleLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                      {uniformScaleLocked ? 'Uniform' : 'Stretch'}
                    </button>
                    <button
                      onClick={() => onUpdateProp(selectedProp.id, { mirrorX: !selectedProp.mirrorX })}
                      className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded border ${
                        selectedProp.mirrorX
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      }`}
                      title="Mirror horizontally (X)"
                    >
                      <FlipHorizontal2 className="w-2.5 h-2.5" />
                      Flip
                    </button>
                  </div>
                </div>

                {uniformScaleLocked ? (
                  <label className="flex items-center gap-2 text-zinc-300">
                    <span className="w-14">Size</span>
                    <input
                      type="range"
                      min={0.2}
                      max={6}
                      step={0.05}
                      value={selectedProp.scale ?? selectedProp.scaleX ?? 1}
                      onChange={(e) => {
                        const s = Number(e.target.value);
                        onUpdateProp(selectedProp.id, { scale: s, scaleX: s, scaleY: s, scaleZ: s });
                      }}
                      className="flex-1 accent-amber-500"
                    />
                    <span className="w-9 text-right font-mono">
                      {(selectedProp.scale ?? selectedProp.scaleX ?? 1).toFixed(2)}x
                    </span>
                  </label>
                ) : (
                  (
                    [
                      ['Width X', 'scaleX', selectedProp.scaleX ?? selectedProp.scale ?? 1],
                      ['Height Y', 'scaleY', selectedProp.scaleY ?? selectedProp.scale ?? 1],
                      ['Depth Z', 'scaleZ', selectedProp.scaleZ ?? selectedProp.scale ?? 1],
                    ] as const
                  ).map(([label, key, val]) => (
                    <label key={key} className="flex items-center gap-2 text-zinc-300">
                      <span className="w-14">{label}</span>
                      <input
                        type="range"
                        min={0.2}
                        max={6}
                        step={0.05}
                        value={val}
                        onChange={(e) => onUpdateProp(selectedProp.id, { [key]: Number(e.target.value) })}
                        className="flex-1 accent-sky-400"
                      />
                      <span className="w-9 text-right font-mono">{val.toFixed(2)}x</span>
                    </label>
                  ))
                )}
              </div>
            </>
          )}

          {selectedMini && (
            <>
              <label className="flex items-center gap-2 text-zinc-300">
                <span className="w-14">Fly / Y</span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={0.25}
                  value={selectedMini.yOffset}
                  onChange={(e) => onUpdateMini(selectedMini.id, { yOffset: Number(e.target.value) })}
                  className="flex-1 accent-emerald-400"
                />
                <span className="w-9 text-right">{(selectedMini.yOffset * 5).toFixed(0)}ft</span>
              </label>
              {(
                [
                  ['Horiz (Y)', 'rotationY', selectedMini.rotationY],
                  ['Tilt (X)', 'rotationX', selectedMini.rotationX],
                  ['Roll (Z)', 'rotationZ', selectedMini.rotationZ],
                ] as const
              ).map(([label, key, rad]) => {
                const deg = Math.round((((rad * 180) / Math.PI) % 360 + 360) % 360);
                return (
                  <label key={key} className="flex items-center gap-2 text-zinc-300">
                    <span className="w-14">{label}</span>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={deg}
                      onChange={(e) =>
                        onUpdateMini(selectedMini.id, { [key]: (Number(e.target.value) * Math.PI) / 180 })
                      }
                      className="flex-1 accent-emerald-400"
                    />
                    <span className="w-8 text-right font-mono">{deg}°</span>
                  </label>
                );
              })}
              <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-400 pt-1 border-t border-zinc-800/80">
                <span>Size &amp; Stretch</span>
                <button
                  onClick={() => setUniformScaleLocked((v) => !v)}
                  className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded border ${
                    uniformScaleLocked
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  }`}
                >
                  {uniformScaleLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                  {uniformScaleLocked ? 'Uniform' : 'Stretch'}
                </button>
              </div>
              {uniformScaleLocked ? (
                <label className="flex items-center gap-2 text-zinc-300">
                  <span className="w-14">Size</span>
                  <input
                    type="range"
                    min={0.35}
                    max={4.5}
                    step={0.05}
                    value={selectedMini.scaleX}
                    onChange={(e) => onUpdateMini(selectedMini.id, { scale: Number(e.target.value) })}
                    className="flex-1 accent-emerald-400"
                  />
                  <span className="w-9 text-right font-mono">{selectedMini.scaleX.toFixed(2)}x</span>
                </label>
              ) : (
                (
                  [
                    ['Width X', 'scaleX', selectedMini.scaleX],
                    ['Height Y', 'scaleY', selectedMini.scaleY],
                    ['Depth Z', 'scaleZ', selectedMini.scaleZ],
                  ] as const
                ).map(([label, key, val]) => (
                  <label key={key} className="flex items-center gap-2 text-zinc-300">
                    <span className="w-14">{label}</span>
                    <input
                      type="range"
                      min={0.35}
                      max={4.5}
                      step={0.05}
                      value={val}
                      onChange={(e) => onUpdateMini(selectedMini.id, { [key]: Number(e.target.value) })}
                      className="flex-1 accent-sky-400"
                    />
                    <span className="w-9 text-right font-mono">{val.toFixed(2)}x</span>
                  </label>
                ))
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
