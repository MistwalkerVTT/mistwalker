import React from 'react';
import {
  Bot,
  Crown,
  Eye,
  EyeOff,
  Footprints,
  Heart,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  BlueprintAbility,
  BlueprintInteractable,
  BlueprintZone,
} from './dungeonBlueprint';
import type { RuntimeCombatant } from './autonomousEngine3D';
import type { CameraPresetMode } from './cameraDirector3D';

export type PlayAuthorityMode = 'autonomous' | 'live_dm';
export type ViewPerspectiveMode = 'player' | 'dm';
export type HeroActionMode = 'move' | 'ability';

export interface AutonomousRpgHudProps {
  playMode: PlayAuthorityMode;
  onTogglePlayMode: (next: PlayAuthorityMode) => void;
  viewPerspective: ViewPerspectiveMode;
  onToggleViewPerspective: (next: ViewPerspectiveMode) => void;
  dungeonTitle: string;
  currentZone: BlueprintZone | null;
  inCombat: boolean;
  roundNumber: number;
  combatants: RuntimeCombatant[];
  activeCombatantId: string | null;
  heroActionMode: HeroActionMode;
  selectedAbilityId: string | null;
  onSelectMoveMode: () => void;
  onSelectAbility: (ability: BlueprintAbility) => void;
  onDash: () => void;
  onUsePotion: () => void;
  onEndTurn: () => void;
  onRunAiTurnNow: () => void;
  onShortRest: () => void;
  onFocusCombatant: (id: string) => void;
  nearbyInteractable: BlueprintInteractable | null;
  nearbyDoorLabel: string | null;
  onInteract: () => void;
  gold: number;
  potions: number;
  narrationToast: { title: string; text: string } | null;
  onDismissNarration: () => void;
  combatLog: string[];
  fogEnabled: boolean;
  onToggleFog: () => void;
  audioMuted: boolean;
  onToggleAudio: () => void;
  cameraPreset: CameraPresetMode;
  onSelectCameraPreset: (preset: CameraPresetMode) => void;
  outcome: 'playing' | 'victory' | 'defeat';
  onRestartDungeon: () => void;
}

export const AutonomousRpgHud: React.FC<AutonomousRpgHudProps> = ({
  playMode,
  onTogglePlayMode,
  viewPerspective,
  onToggleViewPerspective,
  dungeonTitle,
  currentZone,
  inCombat,
  roundNumber,
  combatants,
  activeCombatantId,
  heroActionMode,
  selectedAbilityId,
  onSelectMoveMode,
  onSelectAbility,
  onDash,
  onUsePotion,
  onEndTurn,
  onRunAiTurnNow,
  onShortRest,
  onFocusCombatant,
  nearbyInteractable,
  nearbyDoorLabel,
  onInteract,
  gold,
  potions,
  narrationToast,
  onDismissNarration,
  combatLog,
  fogEnabled,
  onToggleFog,
  audioMuted,
  onToggleAudio,
  cameraPreset,
  onSelectCameraPreset,
  outcome,
  onRestartDungeon,
}) => {
  const activeCombatant =
    combatants.find((c) => c.id === activeCombatantId) ||
    combatants.find((c) => c.team === 'hero' && c.alive) ||
    null;

  const initiativeOrder = combatants
    .filter((c) => c.alive && (c.team === 'hero' || c.alerted))
    .sort((a, b) => b.initiative - a.initiative);

  const isHeroTurn = !inCombat || activeCombatant?.team === 'hero';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 select-none">
      {/* TOP BAR: Authority Toggle + Initiative Strip + Utility Controls */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Mode Toggle + Player/DM View Toggle + Room & Resources */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-xl bg-zinc-950/90 border border-zinc-700/80 p-1 shadow-xl backdrop-blur-md">
              <button
                onClick={() => onToggleViewPerspective('player')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  viewPerspective === 'player'
                    ? 'bg-emerald-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
                title="Player View: strict Fog of War hides unexplored rooms, walls, props, and enemies"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Player View
              </button>
              <button
                onClick={() => onToggleViewPerspective('dm')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  viewPerspective === 'dm'
                    ? 'bg-amber-400 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
                title="DM View: full map overview with all rooms, props, and enemies revealed"
              >
                <Eye className="w-3.5 h-3.5" />
                DM View
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-zinc-950/90 border border-zinc-700/80 p-1 shadow-xl backdrop-blur-md">
              <button
                onClick={() => onTogglePlayMode('autonomous')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  playMode === 'autonomous'
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                Autonomous RPG
              </button>
              <button
                onClick={() => onTogglePlayMode('live_dm')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  playMode === 'live_dm'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                Live DM
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-zinc-950/85 border border-zinc-800 px-3 py-1.5 text-xs shadow-lg backdrop-blur-md">
            <span className="font-bold text-amber-300">
              {currentZone?.name || dungeonTitle}
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-yellow-300 font-mono font-bold">{gold} gp</span>
            <span className="text-emerald-300 font-mono font-bold">{potions} Potions</span>
          </div>
        </div>

        {/* Top-Center: Initiative Strip (Combat) or Exploration Banner */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-xl">
          {inCombat ? (
            <div className="flex items-center gap-1.5 rounded-2xl bg-zinc-950/90 border border-red-500/40 px-3 py-1.5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-1 pr-2 border-r border-zinc-800">
                <Swords className="w-3.5 h-3.5 text-red-400" />
                <span className="text-[11px] font-mono uppercase text-red-300 font-bold">
                  Rd {roundNumber}
                </span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-md">
                {initiativeOrder.map((c) => {
                  const isAct = c.id === activeCombatant?.id;
                  const hpPct = Math.max(0, Math.round((c.hp / c.maxHp) * 100));
                  return (
                    <button
                      key={c.id}
                      onClick={() => onFocusCombatant(c.id)}
                      className={`relative flex flex-col items-start px-2 py-1 rounded-lg border text-left transition min-w-[74px] ${
                        isAct
                          ? c.team === 'hero'
                            ? 'bg-sky-500/25 border-sky-400 text-white scale-105'
                            : 'bg-red-500/25 border-red-400 text-white scale-105'
                          : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      <span className="text-[10px] font-bold truncate max-w-[78px]">
                        {c.name.split(' ')[0]}
                      </span>
                      <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mt-0.5">
                        <div
                          className={c.team === 'hero' ? 'h-full bg-emerald-400' : 'h-full bg-red-500'}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              {playMode === 'live_dm' && activeCombatant?.team === 'enemy' && (
                <button
                  onClick={onRunAiTurnNow}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[11px] whitespace-nowrap"
                >
                  AI Run Turn
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-full bg-zinc-950/85 border border-cyan-500/40 px-4 py-1.5 text-xs text-cyan-200 shadow-lg backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">Exploration Mode</span>
              <span className="text-zinc-500">•</span>
              <span className="text-zinc-300">Click floor to walk • [E] Open doors &amp; loot</span>
            </div>
          )}

          {/* Room Narration / Boss Phase Toast */}
          {narrationToast && (
            <div
              onClick={onDismissNarration}
              className="cursor-pointer rounded-xl bg-zinc-950/92 border border-amber-400/50 px-4 py-2.5 text-center shadow-2xl backdrop-blur-md max-w-lg animate-fade-in"
            >
              <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                {narrationToast.title}
              </div>
              <p className="text-xs text-zinc-200 mt-0.5 leading-relaxed">{narrationToast.text}</p>
            </div>
          )}
        </div>

        {/* Top-Right: Camera Presets + FoW + Audio + Short Rest */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-zinc-950/90 border border-zinc-800 p-1.5 shadow-xl backdrop-blur-md">
          {([
            ['isometric', 'Iso'],
            ['dramatic', 'Hero'],
            ['topdown', 'Top'],
          ] as Array<[CameraPresetMode, string]>).map(([preset, label]) => (
            <button
              key={preset}
              onClick={() => onSelectCameraPreset(preset)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                cameraPreset === preset
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
              }`}
            >
              {label}
            </button>
          ))}
          <div className="w-px h-4 bg-zinc-800 mx-0.5" />
          <button
            onClick={onToggleFog}
            title="Toggle 3D Fog of War"
            className={`p-1.5 rounded-lg border text-xs transition ${
              fogEnabled
                ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-200'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
            }`}
          >
            {fogEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onToggleAudio}
            title="Toggle Spatial WebAudio"
            className={`p-1.5 rounded-lg border text-xs transition ${
              !audioMuted
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
            }`}
          >
            {!audioMuted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          {!inCombat && (
            <button
              onClick={onShortRest}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold"
            >
              Short Rest
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM AREA: Combat Log (Left) + BG3-Style Hotbar (Center) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Compact Story & Combat Log */}
        <div className="pointer-events-auto w-72 rounded-xl bg-zinc-950/80 border border-zinc-800/90 p-2.5 shadow-xl backdrop-blur-md">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
            Chronicle &amp; Combat Log
          </div>
          <div className="space-y-1 max-h-24 overflow-y-auto text-[11px] text-zinc-300 leading-snug">
            {combatLog.slice(-5).map((entry, idx) => (
              <div key={idx} className="border-l-2 border-zinc-700 pl-2">
                {entry}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom-Center: Interact Prompt + BG3 Hotbar */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          {(nearbyInteractable || nearbyDoorLabel) && (
            <button
              onClick={onInteract}
              className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs shadow-lg shadow-amber-500/25 animate-bounce"
            >
              <span className="px-1.5 py-0.5 rounded bg-zinc-950/20 font-mono text-[10px]">E</span>
              <span>{nearbyInteractable ? nearbyInteractable.label : nearbyDoorLabel}</span>
            </button>
          )}

          {activeCombatant && (
            <div className="flex items-center gap-3 rounded-2xl bg-zinc-950/92 border border-zinc-700/80 px-4 py-2.5 shadow-2xl backdrop-blur-md">
              {/* Hero / Active Unit Status */}
              <div className="flex flex-col min-w-[130px] pr-3 border-r border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-white truncate">
                    {activeCombatant.name}
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] font-mono text-sky-300 bg-sky-500/15 px-1.5 py-0.5 rounded">
                    <Shield className="w-2.5 h-2.5" />
                    {activeCombatant.ac}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <Heart className="w-3 h-3 text-emerald-400 shrink-0" />
                  <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                      style={{
                        width: `${Math.max(0, Math.round((activeCombatant.hp / activeCombatant.maxHp) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-zinc-300">
                    {activeCombatant.hp}/{activeCombatant.maxHp}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-zinc-400 mt-1">
                  <span className="flex items-center gap-1">
                    <Footprints className="w-3 h-3 text-cyan-400" />
                    {inCombat ? `${activeCombatant.remainingMoveFt} ft` : 'Free Roam'}
                  </span>
                  <span className={activeCombatant.actionUsed && inCombat ? 'text-zinc-600' : 'text-amber-300'}>
                    {inCombat ? (activeCombatant.actionUsed ? 'Action Used' : 'Action Ready') : 'Ready'}
                  </span>
                </div>
              </div>

              {/* Action Hotbar Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onSelectMoveMode}
                  disabled={!isHeroTurn && playMode === 'autonomous'}
                  className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                    heroActionMode === 'move'
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Footprints className="w-4 h-4 mb-0.5" />
                  <span>Move</span>
                </button>

                {activeCombatant.abilities.map((ab, idx) => {
                  const cd = activeCombatant.cooldowns[ab.id] || 0;
                  const active = heroActionMode === 'ability' && selectedAbilityId === ab.id;
                  const disabled =
                    (inCombat && activeCombatant.actionUsed) ||
                    cd > 0 ||
                    (!isHeroTurn && playMode === 'autonomous');
                  return (
                    <button
                      key={ab.id}
                      onClick={() => onSelectAbility(ab)}
                      disabled={disabled}
                      className={`relative flex flex-col items-center justify-center px-3 py-1.5 rounded-xl border text-[11px] font-bold transition disabled:opacity-40 ${
                        active
                          ? 'bg-amber-500 border-amber-300 text-zinc-950 shadow-md shadow-amber-500/30'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      <span className="absolute top-0.5 left-1.5 text-[9px] font-mono opacity-60">
                        {idx + 2}
                      </span>
                      {ab.healDice ? (
                        <Heart className="w-4 h-4 mb-0.5 text-emerald-400" />
                      ) : ab.rangeFt > 10 ? (
                        <Zap className="w-4 h-4 mb-0.5 text-sky-400" />
                      ) : (
                        <Swords className="w-4 h-4 mb-0.5 text-amber-400" />
                      )}
                      <span className="max-w-[78px] truncate">{ab.name}</span>
                      <span className="text-[9px] font-mono opacity-75">
                        {cd > 0 ? `CD ${cd}` : `${ab.rangeFt}ft`}
                      </span>
                    </button>
                  );
                })}

                <button
                  onClick={onUsePotion}
                  disabled={potions <= 0 || (!isHeroTurn && playMode === 'autonomous')}
                  className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-[11px] font-bold disabled:opacity-35"
                >
                  <Heart className="w-4 h-4 mb-0.5" />
                  <span>Potion ({potions})</span>
                </button>

                {inCombat && (
                  <>
                    <button
                      onClick={onDash}
                      disabled={activeCombatant.actionUsed || (!isHeroTurn && playMode === 'autonomous')}
                      className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[11px] font-bold disabled:opacity-35"
                    >
                      <Footprints className="w-4 h-4 mb-0.5 text-amber-300" />
                      <span>Dash</span>
                    </button>
                    <button
                      onClick={onEndTurn}
                      disabled={!isHeroTurn && playMode === 'autonomous'}
                      className="ml-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-extrabold text-xs shadow-lg disabled:opacity-40"
                    >
                      End Turn
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right: Party Quick-Switch (Exploration) */}
        <div className="pointer-events-auto flex flex-col gap-1 items-end">
          {combatants
            .filter((c) => c.team === 'hero')
            .map((h) => (
              <button
                key={h.id}
                onClick={() => onFocusCombatant(h.id)}
                className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs backdrop-blur-md transition ${
                  h.id === activeCombatant?.id
                    ? 'bg-sky-500/25 border-sky-400 text-white font-bold'
                    : 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: h.alive ? h.color : '#52525b' }}
                />
                <span>{h.name}</span>
                <span className="font-mono text-[10px] text-emerald-300">
                  {h.hp}/{h.maxHp}
                </span>
              </button>
            ))}
        </div>
      </div>

      {/* VICTORY / DEFEAT MODAL */}
      {playMode === 'autonomous' && outcome !== 'playing' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-zinc-900 border border-amber-400/50 p-6 text-center shadow-2xl">
            <div
              className={`text-2xl font-extrabold tracking-tight ${
                outcome === 'victory' ? 'text-amber-300' : 'text-red-400'
              }`}
            >
              {outcome === 'victory'
                ? 'Citadel Conquered!'
                : 'Party Defeated'}
            </div>
            <p className="text-sm text-zinc-300 mt-2">
              {outcome === 'victory'
                ? `Malakor, Warden of the Pale Moon has fallen! Your party claimed ${gold} gold from the Sunken Citadel.`
                : 'The Sunken Citadel has claimed another party. Rally and try a new tactical approach!'}
            </p>
            <div className="flex justify-center gap-3 mt-5">
              <button
                onClick={onRestartDungeon}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm"
              >
                Play Again
              </button>
              <button
                onClick={() => onTogglePlayMode('live_dm')}
                className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-sm"
              >
                Inspect in Live DM
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
