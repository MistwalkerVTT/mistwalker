import React, { useMemo } from 'react';
import { Eye, Flame, RotateCcw, Sun, Moon, ShieldAlert } from 'lucide-react';
import {
  VisionConfig,
  RoomAnnotation,
  SceneLightLevel,
  CarriedLightType,
  TokenVisionCondition,
  TokenVisionScopeOverride,
  isMonsterToken
} from '../types';
import type { Character } from '../types/character';
import { resolveEffectiveTokenVision, CARRIED_LIGHT_PRESETS } from '../lib/characterVision';

interface PartyVisionManagerPanelProps {
  tokens: any[];
  characters?: Character[];
  roomAnnotations?: RoomAnnotation[];
  mapDimensions?: { width: number; height: number };
  gridSize: number;
  visionConfig: VisionConfig;
  selectedTokenIds: string[];
  onUpdateTokenVision: (tokenId: string, updates: Record<string, any>) => void;
  onPreviewToken?: (tokenId: string) => void;
  onResetAllOverrides?: () => void;
}

export const PartyVisionManagerPanel: React.FC<PartyVisionManagerPanelProps> = ({
  tokens,
  characters,
  roomAnnotations,
  mapDimensions,
  gridSize,
  visionConfig,
  selectedTokenIds,
  onUpdateTokenVision,
  onPreviewToken,
  onResetAllOverrides
}) => {
  const playerTokens = useMemo(() => {
    return tokens.filter((t) => {
      if ((t as any).isCondition) return false;
      const isAlly = t.category === 'ally' || !!(t as any).allyId;
      const isMonster = !isAlly && (isMonsterToken(t) || t.isMonster === true || t.category === 'monster' || t.isPlayer === false);
      return !isMonster;
    });
  }, [tokens]);

  const hasAnyOverride = useMemo(() => {
    return playerTokens.some((t) =>
      (t.lightLevelOverride && t.lightLevelOverride !== 'inherit') ||
      (typeof t.visionRadiusOverride === 'number' && t.visionRadiusOverride > 0) ||
      (t.visionCondition && t.visionCondition !== 'normal') ||
      (t.visionScopeOverride && t.visionScopeOverride !== 'inherit')
    );
  }, [playerTokens]);

  if (playerTokens.length === 0) {
    return (
      <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800 text-[10px] font-mono text-zinc-500 text-center">
        No player tokens on map yet. Drop heroes onto the map to manage per-player vision &amp; lighting.
      </div>
    );
  }

  return (
    <div id="party-vision-manager-panel" className="flex flex-col gap-2 pt-2 border-t border-zinc-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase font-bold font-mono text-zinc-300">Party Vision Manager</span>
          <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 text-[9px] font-mono font-bold">
            {playerTokens.length}
          </span>
        </div>
        {hasAnyOverride && onResetAllOverrides && (
          <button
            id="btn-reset-all-vision-overrides"
            type="button"
            onClick={onResetAllOverrides}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[9px] font-mono text-amber-300 cursor-pointer transition-colors"
            title="Clear all per-player light, blind, and vision overrides back to Auto / Character Sheet"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset All</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-0.5">
        {playerTokens.map((t) => {
          const useSheet = visionConfig.visionMode === 'individual' || t.visionScopeOverride === 'individual';
          const eff = resolveEffectiveTokenVision({
            token: t,
            characters,
            visionConfig,
            roomAnnotations,
            mapDimensions,
            gridSize,
            useCharacterSheet: useSheet
          });

          const isPreviewingThis = Boolean(visionConfig.dmPreviewMode && selectedTokenIds[0] === t.id);
          const lightOverride: 'inherit' | SceneLightLevel = t.lightLevelOverride || 'inherit';
          const visionCond: TokenVisionCondition = eff.visionCondition;
          const scopeOverride: TokenVisionScopeOverride = t.visionScopeOverride || 'inherit';

          return (
            <div
              key={t.id}
              className={`p-2 rounded-xl border transition-all flex flex-col gap-1.5 ${
                isPreviewingThis
                  ? 'bg-amber-950/30 border-amber-500/60 shadow-sm'
                  : visionCond === 'blinded' || visionCond === 'magical_darkness'
                    ? 'bg-rose-950/25 border-rose-500/40'
                    : 'bg-zinc-950/70 border-zinc-800'
              }`}
            >
              {/* Row 1: Name, Effective Sight Pill, Room Tag & DM Preview Button */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-zinc-100 truncate font-mono" title={t.name}>
                    {t.name}
                  </span>
                  {eff.roomLabel && (
                    <span
                      className="px-1 py-0.2 rounded bg-zinc-800 text-[8px] font-mono text-zinc-300 truncate max-w-[70px]"
                      title={`Auto-detected room lighting from ${eff.roomLabel}`}
                    >
                      {eff.roomLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                      visionCond === 'blinded'
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                        : eff.carriedLightActive
                          ? 'bg-orange-500/20 border-orange-500/40 text-orange-200'
                          : eff.lightLevel === 'bright'
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                            : 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200'
                    }`}
                    title={`${eff.baseLabel} • ${eff.lightLevel} (${eff.lightSource})${eff.carriedLightActive ? ` • ${eff.carriedLight.label}` : ''}`}
                  >
                    {eff.displayRadiusFt}ft{eff.carriedLightActive ? ` ${eff.carriedLight.emoji}` : visionCond === 'blinded' ? ' 🙈' : ''}
                  </span>
                  {onPreviewToken && (
                    <button
                      type="button"
                      onClick={() => onPreviewToken(t.id)}
                      className={`p-1 rounded-md border transition-all cursor-pointer ${
                        isPreviewingThis
                          ? 'bg-amber-500 text-zinc-950 border-amber-400'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-amber-300 border-zinc-700'
                      }`}
                      title={isPreviewingThis ? 'Exit DM Player Preview' : `Preview map exactly as ${t.name} sees it`}
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Local Light Override (Auto / Bright / Dim / Dark) */}
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-mono uppercase text-zinc-500 w-9 shrink-0">Light:</span>
                <div className="grid grid-cols-4 gap-0.5 flex-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                  {([
                    { id: 'inherit', label: 'Auto' },
                    { id: 'bright', label: '☀️' },
                    { id: 'dim', label: '🌆' },
                    { id: 'darkness', label: '🌑' }
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateTokenVision(t.id, { lightLevelOverride: opt.id })}
                      className={`py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                        lightOverride === opt.id
                          ? opt.id === 'bright'
                            ? 'bg-amber-500/30 text-amber-200'
                            : opt.id === 'dim'
                              ? 'bg-orange-500/30 text-orange-200'
                              : opt.id === 'darkness'
                                ? 'bg-indigo-500/35 text-indigo-200'
                                : 'bg-zinc-700 text-white'
                          : 'text-zinc-500 hover:text-zinc-200'
                      }`}
                      title={
                        opt.id === 'inherit'
                          ? 'Follow Room Zone or Global Map Light'
                          : `Override ${t.name}'s local light to ${opt.id}`
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 3: Carried Light Source */}
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-mono uppercase text-zinc-500 w-9 shrink-0">Gear:</span>
                <div className="grid grid-cols-6 gap-0.5 flex-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                  {(['none', 'candle', 'torch', 'lantern', 'light_spell', 'daylight_spell'] as CarriedLightType[]).map((lid) => {
                    const p = CARRIED_LIGHT_PRESETS[lid];
                    const active = eff.carriedLight.id === lid;
                    return (
                      <button
                        key={lid}
                        type="button"
                        onClick={() =>
                          onUpdateTokenVision(t.id, {
                            carriedLight: lid,
                            torchLit: lid === 'torch'
                          })
                        }
                        className={`py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                          active
                            ? lid === 'none'
                              ? 'bg-zinc-700 text-white'
                              : 'bg-orange-500/30 text-orange-100'
                            : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                        title={p.label}
                      >
                        {p.emoji || 'Off'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Sight Override / Blinded / Solo Scope */}
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-mono uppercase text-zinc-500 w-9 shrink-0">Sight:</span>
                <div className="grid grid-cols-5 gap-0.5 flex-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onUpdateTokenVision(t.id, { visionCondition: 'normal', visionRadiusOverride: null })}
                    className={`py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer ${
                      visionCond === 'normal' && !t.visionRadiusOverride
                        ? 'bg-teal-500/25 text-teal-200'
                        : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                    title="Use Character Sheet sight distance"
                  >
                    Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTokenVision(t.id, { visionCondition: visionCond === 'blinded' ? 'normal' : 'blinded' })}
                    className={`py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer ${
                      visionCond === 'blinded'
                        ? 'bg-rose-500/35 text-rose-200'
                        : 'text-zinc-500 hover:text-rose-300'
                    }`}
                    title="Blinded: caps sight to 5 ft regardless of light or darkvision"
                  >
                    Blind
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTokenVision(t.id, {
                        visionCondition: visionCond === 'magical_darkness' ? 'normal' : 'magical_darkness'
                      })
                    }
                    className={`py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer ${
                      visionCond === 'magical_darkness'
                        ? 'bg-purple-500/35 text-purple-200'
                        : 'text-zinc-500 hover:text-purple-300'
                    }`}
                    title="Magical Darkness: blocks normal darkvision & torches (only Truesight/Blindsight/Devil's Sight/Daylight pierces)"
                  >
                    MagDk
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTokenVision(t.id, {
                        visionCondition: 'normal',
                        visionRadiusOverride: t.visionRadiusOverride === 60 ? 120 : 60
                      })
                    }
                    className={`py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer ${
                      visionCond === 'normal' && typeof t.visionRadiusOverride === 'number' && t.visionRadiusOverride > 0
                        ? 'bg-blue-500/30 text-blue-200'
                        : 'text-zinc-500 hover:text-blue-200'
                    }`}
                    title="Click to cycle temporary sight override (60 ft Darkvision spell → 120 ft Superior/Truesight)"
                  >
                    {t.visionRadiusOverride ? `${t.visionRadiusOverride}ft` : '60/120'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTokenVision(t.id, {
                        visionScopeOverride: scopeOverride === 'individual' ? 'inherit' : 'individual'
                      })
                    }
                    className={`py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer ${
                      scopeOverride === 'individual'
                        ? 'bg-indigo-500/35 text-indigo-200'
                        : 'text-zinc-500 hover:text-indigo-200'
                    }`}
                    title="Solo Scope: isolate just this scouting player into Individual Vision even when the party is in Shared mode"
                  >
                    {scopeOverride === 'individual' ? 'Solo' : 'Auto'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
