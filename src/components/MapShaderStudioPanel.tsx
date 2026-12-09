import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Plus,
  Trash2,
  Crosshair,
  RotateCcw,
  Wand2,
  Waves,
  Stars,
  Eye,
  EyeOff,
  Loader2,
  CloudLightning,
  CloudRain,
} from 'lucide-react';
import type {
  MapShaderFeature,
  MapShaderFeatureType,
  MapShaderPreset,
} from '../data/mapShaderPresets';

export interface MapShaderStudioPanelProps {
  isOpen: boolean;
  onClose: () => void;
  enabled: boolean;
  onToggleEnabled: () => void;
  preset: MapShaderPreset | null;
  builtInPreset: MapShaderPreset | null;
  onChangePreset: (next: MapShaderPreset | null) => void;
  pickingFeatureId: string | null;
  onStartPickPosition: (featureId: string | null) => void;
  onAiAutoAnimate: () => Promise<void>;
  isAiAnalyzing: boolean;
}

const FEATURE_TEMPLATES: {
  type: MapShaderFeatureType;
  label: string;
  shortLabel: string;
  color: string;
  radius: number;
  opacity: number;
  speed: number;
  intensity: number;
}[] = [
  { type: 'pulse_glow', label: 'Pulse Glow', shortLabel: '+ Pulse', color: '#ff2a5f', radius: 4.5, opacity: 0.85, speed: 0.8, intensity: 1.05 },
  { type: 'shimmer', label: 'Orb Shimmer', shortLabel: '+ Shimmer', color: '#bae6fd', radius: 4.0, opacity: 0.85, speed: 0.85, intensity: 1.0 },
  { type: 'water', label: 'Water Pool', shortLabel: '+ Water', color: '#38bdf8', radius: 4.5, opacity: 0.85, speed: 0.8, intensity: 1.0 },
  { type: 'fog', label: 'Subtle Mist', shortLabel: '+ Fog', color: '#94a3b8', radius: 12.0, opacity: 0.24, speed: 0.55, intensity: 0.75 },
  { type: 'glint', label: 'Treasure Glint', shortLabel: '+ Glint', color: '#fef08a', radius: 2.4, opacity: 0.9, speed: 0.85, intensity: 1.0 },
  { type: 'cloud_sheen', label: 'Skylight Drift', shortLabel: '+ Cloud', color: '#e0f2fe', radius: 14.0, opacity: 0.6, speed: 0.45, intensity: 0.85 },
];

function ensureEditablePreset(preset: MapShaderPreset | null): MapShaderPreset {
  if (preset) {
    return {
      ...preset,
      features: preset.features.map((f) => ({ ...f })),
    };
  }
  return {
    id: `custom-shader-${Date.now()}`,
    name: 'Custom Subtle Shader',
    spores: true,
    globalWater: false,
    globalAstral: false,
    features: [],
  };
}

export const MapShaderStudioPanel: React.FC<MapShaderStudioPanelProps> = ({
  isOpen,
  onClose,
  enabled,
  onToggleEnabled,
  preset,
  builtInPreset,
  onChangePreset,
  pickingFeatureId,
  onStartPickPosition,
  onAiAutoAnimate,
  isAiAnalyzing,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const features = preset?.features || [];
  const activeSelectedId =
    selectedId && features.some((f) => f.id === selectedId)
      ? selectedId
      : features[0]?.id || null;

  const updatePreset = (updater: (cur: MapShaderPreset) => MapShaderPreset) => {
    const base = ensureEditablePreset(preset);
    onChangePreset(updater(base));
  };

  const handleAddFeature = (tpl: (typeof FEATURE_TEMPLATES)[number]) => {
    const newFeat: MapShaderFeature = {
      id: `${tpl.type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: tpl.label,
      type: tpl.type,
      enabled: true,
      x: 50,
      y: 50,
      radius: tpl.radius,
      aspect: 1.0,
      color: tpl.color,
      intensity: tpl.intensity,
      speed: tpl.speed,
      opacity: tpl.opacity,
    };
    updatePreset((cur) => ({
      ...cur,
      features: [...cur.features.slice(0, 15), newFeat],
    }));
    setSelectedId(newFeat.id);
    onStartPickPosition(newFeat.id);
  };

  const handleUpdateFeature = (id: string, patch: Partial<MapShaderFeature>) => {
    updatePreset((cur) => ({
      ...cur,
      features: cur.features.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleDeleteFeature = (id: string) => {
    if (pickingFeatureId === id) onStartPickPosition(null);
    updatePreset((cur) => ({
      ...cur,
      features: cur.features.filter((f) => f.id !== id),
    }));
  };

  return (
    <div
      className="absolute top-14 right-3 z-40 w-[330px] max-h-[calc(100vh-110px)] bg-zinc-950/92 border border-sky-500/35 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl flex flex-col overflow-hidden text-zinc-100 select-none"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-zinc-800/90 flex items-center justify-between bg-gradient-to-r from-sky-950/60 via-zinc-950/80 to-zinc-950/80">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="truncate">
            <div className="text-xs font-bold tracking-wide text-sky-100 truncate">
              Map Animation Studio
            </div>
            <div className="text-[10px] text-zinc-400 truncate">
              {preset?.name || 'WebGL2 Pixel-Aware Shader'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleEnabled}
            title="Toggle WebGL2 Subtle Map Shader (synced to Player View)"
            className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold border transition-colors ${
              enabled
                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400'
            }`}
          >
            {enabled ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              onStartPickPosition(null);
              onClose();
            }}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors"
            title="Close Studio"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 1-Click AI Auto-Animate */}
      <div className="p-3 border-b border-zinc-800/80 space-y-2.5 bg-zinc-900/40">
        <button
          type="button"
          disabled={isAiAnalyzing}
          onClick={onAiAutoAnimate}
          className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-60 text-white text-xs font-semibold shadow-lg shadow-sky-950/50 flex items-center justify-center gap-2 transition-all"
        >
          {isAiAnalyzing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing Battlemap...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5" />
              <span>AI Auto-Animate This Map</span>
            </>
          )}
        </button>

        {/* Global Chroma-Key & Atmosphere Toggles */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() =>
              updatePreset((cur) => ({ ...cur, globalWater: !cur.globalWater }))
            }
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-medium flex flex-col items-center gap-1 transition-all ${
              preset?.globalWater
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
            title="Chroma-key cyan/blue oceans, rivers & moats with dry-stone shoreline protection"
          >
            <Waves className="w-3.5 h-3.5" />
            <span>Water Key</span>
          </button>

          <button
            type="button"
            onClick={() =>
              updatePreset((cur) => ({ ...cur, globalAstral: !cur.globalAstral }))
            }
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-medium flex flex-col items-center gap-1 transition-all ${
              preset?.globalAstral
                ? 'bg-purple-500/20 border-purple-400/60 text-purple-200'
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
            title="Chroma-key purple/magenta Astral Sea nebula & twinkling starfield"
          >
            <Stars className="w-3.5 h-3.5" />
            <span>Astral Sea</span>
          </button>

          <button
            type="button"
            onClick={() =>
              updatePreset((cur) => ({ ...cur, spores: !cur.spores }))
            }
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-medium flex flex-col items-center gap-1 transition-all ${
              preset?.spores
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
            title="Subtle floating bokeh dust motes / stardust"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dust Motes</span>
          </button>
        </div>

        {/* Dynamic Sea State & Storm Atmosphere Sliders */}
        <div className="space-y-1.5 pt-1 border-t border-zinc-800/70">
          {preset?.globalWater && (
            <label className="flex items-center gap-2 text-[10px] text-zinc-300">
              <Waves className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="w-16 shrink-0 text-zinc-400">Sea Chop</span>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={preset.globalWaterIntensity ?? 1.0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updatePreset((cur) => ({
                    ...cur,
                    globalWaterSpeed: val,
                    globalWaterIntensity: val,
                  }));
                }}
                className="flex-1 accent-cyan-400 h-1"
              />
              <span className="w-8 text-right font-mono text-[9px] text-cyan-300">
                {(preset.globalWaterIntensity ?? 1.0).toFixed(1)}x
              </span>
            </label>
          )}

          <label className="flex items-center gap-2 text-[10px] text-zinc-300">
            <CloudLightning className="w-3 h-3 text-sky-300 shrink-0" />
            <span className="w-16 shrink-0 text-zinc-400">Lightning</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={preset?.stormLightning ?? 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                updatePreset((cur) => ({ ...cur, stormLightning: val }));
              }}
              className="flex-1 accent-sky-400 h-1"
            />
            <span className="w-8 text-right font-mono text-[9px] text-sky-300">
              {Math.round((preset?.stormLightning ?? 0) * 100)}%
            </span>
          </label>

          <label className="flex items-center gap-2 text-[10px] text-zinc-300">
            <CloudRain className="w-3 h-3 text-indigo-300 shrink-0" />
            <span className="w-16 shrink-0 text-zinc-400">Storm Rain</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={preset?.rainIntensity ?? 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                updatePreset((cur) => ({ ...cur, rainIntensity: val }));
              }}
              className="flex-1 accent-indigo-400 h-1"
            />
            <span className="w-8 text-right font-mono text-[9px] text-indigo-300">
              {Math.round((preset?.rainIntensity ?? 0) * 100)}%
            </span>
          </label>
        </div>
      </div>

      {/* Add Zone Palette */}
      <div className="px-3 py-2 border-b border-zinc-800/80 flex flex-wrap gap-1">
        {FEATURE_TEMPLATES.map((tpl) => (
          <button
            key={tpl.type}
            type="button"
            onClick={() => handleAddFeature(tpl)}
            disabled={features.length >= 16}
            className="px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-sky-500/50 text-[10px] font-medium text-zinc-200 flex items-center gap-1 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-2.5 h-2.5 text-sky-400" />
            <span>{tpl.shortLabel.replace('+ ', '')}</span>
          </button>
        ))}
      </div>

      {/* Picking banner */}
      {pickingFeatureId && (
        <div className="px-3 py-1.5 bg-sky-500/20 border-b border-sky-400/40 text-[11px] text-sky-200 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium">
            <Crosshair className="w-3.5 h-3.5 animate-pulse" />
            Click anywhere on the map to place zone
          </span>
          <button
            type="button"
            onClick={() => onStartPickPosition(null)}
            className="text-[10px] underline text-sky-300 hover:text-white"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Feature List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 min-h-[120px]">
        {features.length === 0 ? (
          <div className="text-center py-6 px-3 text-[11px] text-zinc-500">
            No focal zones yet. Click <strong className="text-sky-300">AI Auto-Animate</strong> or add a zone above.
          </div>
        ) : (
          features.map((feat) => {
            const isSel = feat.id === activeSelectedId;
            const isPicking = pickingFeatureId === feat.id;
            return (
              <div
                key={feat.id}
                onClick={() => setSelectedId(feat.id)}
                className={`rounded-xl border p-2.5 transition-all cursor-pointer ${
                  isSel
                    ? 'bg-zinc-900/95 border-sky-500/60 shadow-[0_0_0_1px_rgba(56,189,248,0.2)]'
                    : 'bg-zinc-900/50 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: feat.color }}
                    />
                    <span className="text-[11px] font-semibold text-zinc-100 truncate">
                      {feat.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
                      {feat.type}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUpdateFeature(feat.id, { enabled: !feat.enabled });
                      }}
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
                      title={feat.enabled ? 'Hide zone' : 'Show zone'}
                    >
                      {feat.enabled ? <Eye className="w-3 h-3 text-sky-400" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {isSel && (
                  <div
                    className="mt-2.5 pt-2.5 border-t border-zinc-800 space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartPickPosition(isPicking ? null : feat.id)}
                        className={`flex-1 py-1 px-2 rounded-lg border text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                          isPicking
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-sky-500/60'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>{isPicking ? 'Click Map Now...' : `Pick Position (${feat.x}%, ${feat.y}%)`}</span>
                      </button>
                      <input
                        type="color"
                        value={feat.color}
                        onChange={(e) => handleUpdateFeature(feat.id, { color: e.target.value })}
                        className="w-7 h-7 rounded-md bg-transparent border border-zinc-700 cursor-pointer"
                        title="Effect Color"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteFeature(feat.id)}
                        className="p-1.5 rounded-lg border border-zinc-800 text-red-400 hover:bg-red-500/15 hover:border-red-500/40"
                        title="Delete Zone"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[10px] text-zinc-400">
                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span>Radius</span>
                          <span className="font-mono text-zinc-200">{feat.radius}%</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="25"
                          step="0.2"
                          value={feat.radius}
                          onChange={(e) => handleUpdateFeature(feat.id, { radius: parseFloat(e.target.value) })}
                          className="w-full accent-sky-400"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span>Aspect W/H</span>
                          <span className="font-mono text-zinc-200">{(feat.aspect || 1).toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min="0.4"
                          max="2.5"
                          step="0.05"
                          value={feat.aspect || 1}
                          onChange={(e) => handleUpdateFeature(feat.id, { aspect: parseFloat(e.target.value) })}
                          className="w-full accent-sky-400"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span>Opacity</span>
                          <span className="font-mono text-zinc-200">{feat.opacity.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min="0.08"
                          max="1"
                          step="0.02"
                          value={feat.opacity}
                          onChange={(e) => handleUpdateFeature(feat.id, { opacity: parseFloat(e.target.value) })}
                          className="w-full accent-sky-400"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span>Speed</span>
                          <span className="font-mono text-zinc-200">{feat.speed.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.2"
                          max="2.0"
                          step="0.05"
                          value={feat.speed}
                          onChange={(e) => handleUpdateFeature(feat.id, { speed: parseFloat(e.target.value) })}
                          className="w-full accent-sky-400"
                        />
                      </label>

                      <label className="col-span-2 space-y-0.5">
                        <div className="flex justify-between">
                          <span>Intensity</span>
                          <span className="font-mono text-zinc-200">{feat.intensity.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min="0.2"
                          max="1.8"
                          step="0.05"
                          value={feat.intensity}
                          onChange={(e) => handleUpdateFeature(feat.id, { intensity: parseFloat(e.target.value) })}
                          className="w-full accent-sky-400"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-3 py-2 border-t border-zinc-800/90 bg-zinc-950/90 flex items-center justify-between gap-2">
        {builtInPreset ? (
          <button
            type="button"
            onClick={() => {
              onStartPickPosition(null);
              onChangePreset(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-medium text-zinc-300 flex items-center gap-1"
            title="Restore built-in calibrated preset"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Preset</span>
          </button>
        ) : (
          <span className="text-[10px] text-zinc-500">Auto-synced to players</span>
        )}
        <button
          type="button"
          onClick={() => {
            onStartPickPosition(null);
            onChangePreset({
              id: `empty-${Date.now()}`,
              name: 'Custom Subtle Shader',
              spores: false,
              globalWater: false,
              globalAstral: false,
              features: [],
            });
          }}
          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-red-950/50 border border-zinc-800 hover:border-red-500/40 text-[10px] font-medium text-zinc-400 hover:text-red-300"
        >
          Clear All
        </button>
      </div>
    </div>
  );
};
