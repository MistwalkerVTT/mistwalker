import React from 'react';
import {
  Box,
  CloudFog,
  Database,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Lock,
  Mountain,
  MousePointerClick,
  Shield,
  Sparkles,
  Users,
  Wind,
} from 'lucide-react';
import {
  applyWorkflowStage,
  MAP_MAKER_LAYER_ORDER,
  soloMapMakerLayer,
  toggleLayerSelectable,
  toggleLayerVisible,
  type MapMakerLayerId,
  type MapMakerLayersState,
  type MapMakerWorkflowStage,
} from './mapMakerLayers';
import type { AssetDatabaseCategory } from './assetDatabase';

export interface MapMakerLayersPanelProps {
  layers: MapMakerLayersState;
  onChange: (next: MapMakerLayersState) => void;
  onOpenAssetDatabase?: (category: AssetDatabaseCategory) => void;
  compact?: boolean;
}

const LAYER_ICONS: Record<MapMakerLayerId, React.ReactNode> = {
  walls: <Shield className="w-3.5 h-3.5 text-amber-400" />,
  objects: <Box className="w-3.5 h-3.5 text-sky-400" />,
  effects: <Flame className="w-3.5 h-3.5 text-orange-400" />,
  tokens: <Users className="w-3.5 h-3.5 text-emerald-400" />,
  scenery: <Mountain className="w-3.5 h-3.5 text-teal-400" />,
  particles: <Wind className="w-3.5 h-3.5 text-purple-300" />,
  fog: <CloudFog className="w-3.5 h-3.5 text-slate-300" />,
};

const WORKFLOW_STAGES: Array<{
  id: MapMakerWorkflowStage;
  label: string;
  hint: string;
}> = [
  { id: 'walls_only', label: '1.Wall', hint: 'Hide objects, effects, tokens, scenery, particles & fog; work only on walls' },
  { id: 'objects', label: '2.Obj', hint: 'Keep walls visible (locked); populate 3D objects' },
  { id: 'effects', label: '3.FX', hint: 'Lock walls & objects; add effects & atmosphere' },
  { id: 'full_scene', label: '4.All', hint: 'Show & unlock all layers including 3D tokens' },
];

export const MapMakerLayersPanel: React.FC<MapMakerLayersPanelProps> = ({
  layers,
  onChange,
  onOpenAssetDatabase,
  compact = false,
}) => {
  const activeStage: MapMakerWorkflowStage | null =
    layers.walls.visible && !layers.objects.visible && !layers.effects.visible && !layers.tokens.visible
      ? 'walls_only'
      : layers.walls.visible &&
          !layers.walls.selectable &&
          layers.objects.visible &&
          layers.objects.selectable &&
          !layers.effects.visible &&
          !layers.tokens.visible
        ? 'objects'
        : layers.walls.visible &&
            layers.objects.visible &&
            !layers.objects.selectable &&
            layers.effects.visible &&
            layers.effects.selectable &&
            !layers.tokens.visible
          ? 'effects'
          : layers.walls.visible &&
              layers.objects.visible &&
              layers.effects.visible &&
              layers.tokens.visible &&
              layers.tokens.selectable
            ? 'full_scene'
            : null;

  return (
    <div
      className={`rounded-xl bg-zinc-950/92 border border-zinc-700/80 backdrop-blur-md shadow-2xl text-zinc-100 ${
        compact ? 'p-2.5 w-64' : 'p-3 w-full'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <Layers className="w-3.5 h-3.5" />
          3D Map Maker Layers
        </div>
        {onOpenAssetDatabase && (
          <button
            onClick={() => onOpenAssetDatabase('objects')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-400/50 text-[10px] font-semibold text-indigo-200 transition"
            title="Open searchable 3D Asset Database (Walls, Objects, Effects, Tokens)"
          >
            <Database className="w-3 h-3" />
            Database
          </button>
        )}
      </div>

      {/* 4-Step Progressive Workflow Strip */}
      <div className="grid grid-cols-4 gap-1 mb-2.5">
        {WORKFLOW_STAGES.map((st) => {
          const isActive = activeStage === st.id;
          return (
            <button
              key={st.id}
              onClick={() => onChange(applyWorkflowStage(layers, st.id))}
              title={st.hint}
              className={`px-1.5 py-1 rounded-md text-[10px] font-semibold border transition text-center truncate ${
                isActive
                  ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                  : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      {/* Per-Layer Controls: Visible + Selectable/Locked + Solo + Browse */}
      <div className="space-y-1">
        {MAP_MAKER_LAYER_ORDER.map((id) => {
          const layer = layers[id];
          return (
            <div
              key={id}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border transition ${
                layer.visible
                  ? layer.selectable
                    ? 'bg-zinc-900/90 border-zinc-700/80'
                    : 'bg-zinc-900/50 border-zinc-800/70 opacity-85'
                  : 'bg-zinc-950/60 border-zinc-900 opacity-50'
              }`}
            >
              <span className="shrink-0">{LAYER_ICONS[id]}</span>
              <span className="text-xs font-medium flex-1 truncate">{layer.shortLabel}</span>

              {/* Visibility Toggle */}
              <button
                onClick={() => onChange(toggleLayerVisible(layers, id))}
                className={`p-1 rounded transition ${
                  layer.visible
                    ? 'text-emerald-300 hover:bg-zinc-800'
                    : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
                }`}
                title={layer.visible ? `Hide ${layer.label}` : `Show ${layer.label}`}
              >
                {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>

              {/* Selectable / Lock Toggle */}
              <button
                onClick={() => onChange(toggleLayerSelectable(layers, id))}
                className={`p-1 rounded transition ${
                  layer.selectable
                    ? 'text-sky-300 hover:bg-zinc-800'
                    : 'text-amber-400/70 hover:bg-zinc-800'
                }`}
                title={
                  layer.selectable
                    ? `${layer.label} is selectable (click to lock)`
                    : `${layer.label} is locked/unselectable (click to unlock)`
                }
              >
                {layer.selectable ? (
                  <MousePointerClick className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Solo Button */}
              <button
                onClick={() => onChange(soloMapMakerLayer(layers, id))}
                className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-amber-500/25 text-[9px] font-bold uppercase tracking-wider text-zinc-300 hover:text-amber-200 transition"
                title={`Solo ${layer.label} (hide & lock all other layers)`}
              >
                Solo
              </button>

              {/* Jump to Category in Asset Database (for interactive asset layers) */}
              {onOpenAssetDatabase && id !== 'scenery' && id !== 'particles' && id !== 'fog' && (
                <button
                  onClick={() => onOpenAssetDatabase(id)}
                  className="p-1 rounded text-zinc-400 hover:text-indigo-300 hover:bg-zinc-800 transition"
                  title={`Browse ${layer.label} in Asset Database`}
                >
                  <Sparkles className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
