import React, { useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  Flame,
  Grid,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Swords,
  Target,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HERO_KIT_PROFILES, VFX_RECIPES_3D } from './vfx3d/vfxCharacterCatalog';
import type { HeroKitProfile, MiniChoreographyKind, VfxArchetype3D } from './vfx3d/vfxTypes';
import type { CombatHitOutcome } from './vfx3d/vfxMiniAnimator';
import type { TestZoneTheme } from './testZone3D';

export interface TestZoneTargetPreset {
  id: string;
  label: string;
  queryName: string;
  color: string;
  sizeSquares?: number;
}

export const TEST_ZONE_TARGETS: TestZoneTargetPreset[] = [
  { id: 'gargoyle', label: 'Gargoyle Sentinel', queryName: 'gargoyle', color: '#ef4444', sizeSquares: 1 },
  { id: 'pit_fiend', label: 'Pit Fiend (Large)', queryName: 'pit fiend', color: '#dc2626', sizeSquares: 2 },
  { id: 'commander', label: 'Warband Commander', queryName: 'warband commander', color: '#f97316', sizeSquares: 1 },
  { id: 'halberdier', label: 'Warband Halberdier', queryName: 'warband halberdier', color: '#ea580c', sizeSquares: 1 },
  { id: 'manticore', label: 'Manticore (Large)', queryName: 'manticore', color: '#b91c1c', sizeSquares: 2 },
  { id: 'phoenix', label: 'Phoenix (Large)', queryName: 'phoenix', color: '#f59e0b', sizeSquares: 2 },
  { id: 'stavros_dummy', label: 'Stavros (Hero)', queryName: 'stavros', color: '#60a5fa', sizeSquares: 1 },
];

const CASTER_ANIMS: Array<{ kind: MiniChoreographyKind; label: string; desc: string }> = [
  { kind: 'melee_lunge', label: 'Melee Lunge', desc: 'Wind-up + forward strike' },
  { kind: 'heavy_cleave', label: 'Heavy Cleave', desc: 'High arc + heavy smash' },
  { kind: 'rapid_flurry', label: 'Rapid Flurry', desc: 'Multi-strike combo' },
  { kind: 'ranged_shot', label: 'Ranged Shot', desc: 'Draw, lean & recoil' },
  { kind: 'spell_cast', label: 'Spell Cast', desc: 'Levitate + emissive channel' },
  { kind: 'teleport_blink', label: 'Teleport Blink', desc: 'Phase out & reappear' },
  { kind: 'scale_enlarge', label: 'Scale Enlarge', desc: 'Growth surge pulse' },
  { kind: 'scale_wildshape', label: 'Wild Shape', desc: 'Morph spin & scale' },
  { kind: 'buff_pulse', label: 'Buff Pulse', desc: 'Aura hop + glow' },
];

const TARGET_OUTCOMES: Array<{ outcome: CombatHitOutcome; label: string; badgeClass: string }> = [
  { outcome: 'hit', label: 'Hit Recoil', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-500/40' },
  { outcome: 'crit', label: 'Critical Hit', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-500/40' },
  { outcome: 'miss', label: 'Miss (Dodge)', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-500/40' },
  { outcome: 'block', label: 'Block (Brace)', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' },
  { outcome: 'kill', label: 'Kill (Topple)', badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-500/40' },
];

const ARCHETYPE_OPTIONS: Array<{ value: 'all' | VfxArchetype3D; label: string }> = [
  { value: 'all', label: 'All Archetypes' },
  { value: 'volumetric_explosion', label: 'Explosions & AoE' },
  { value: 'energy_beam', label: 'Energy Beams' },
  { value: 'procedural_lightning', label: 'Lightning' },
  { value: 'vertical_pillar', label: 'Vertical Pillars' },
  { value: 'volumetric_cone', label: 'Cones' },
  { value: 'homing_projectile', label: 'Projectiles' },
  { value: 'slash_ribbon', label: 'Melee Slashes' },
  { value: 'fresnel_dome', label: 'Shields & Domes' },
  { value: 'orbiting_construct', label: 'Orbiting Constructs' },
  { value: 'rising_heal_aura', label: 'Healing & Buff Auras' },
  { value: 'two_phase_teleport', label: 'Teleports' },
  { value: 'ground_video_decal', label: 'Ground Zones & Conditions' },
];

export interface TestZonePanelProps {
  selectedHeroId: string;
  onSelectHeroId: (heroId: string) => void;
  selectedTargetId: string;
  onSelectTargetId: (targetId: string) => void;
  distanceFt: number;
  onChangeDistanceFt: (ft: number) => void;
  hitOutcome: CombatHitOutcome;
  onChangeHitOutcome: (outcome: CombatHitOutcome) => void;
  vfxSoundOn: boolean;
  onToggleSound: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showRangeRings: boolean;
  onToggleRangeRings: () => void;
  theme: TestZoneTheme;
  onToggleTheme: () => void;
  onRespawnPair: () => void;
  onResetCamera: () => void;
  onClearVfx: () => void;
  onTriggerVfx: (recipeId: string, label: string, outcome: CombatHitOutcome) => void;
  onTriggerCasterAnim: (kind: MiniChoreographyKind) => void;
  onTriggerTargetOutcome: (outcome: CombatHitOutcome) => void;
  onTriggerKinematics: (action: 'walk_roundtrip' | 'lunge' | 'recoil' | 'hitstop' | 'reset_pose') => void;
}

export const TestZonePanel: React.FC<TestZonePanelProps> = ({
  selectedHeroId,
  onSelectHeroId,
  selectedTargetId,
  onSelectTargetId,
  distanceFt,
  onChangeDistanceFt,
  hitOutcome,
  onChangeHitOutcome,
  vfxSoundOn,
  onToggleSound,
  showGrid,
  onToggleGrid,
  showRangeRings,
  onToggleRangeRings,
  theme,
  onToggleTheme,
  onRespawnPair,
  onResetCamera,
  onClearVfx,
  onTriggerVfx,
  onTriggerCasterAnim,
  onTriggerTargetOutcome,
  onTriggerKinematics,
}) => {
  const [activeTab, setActiveTab] = useState<'spells' | 'animations'>('spells');
  const [spellSource, setSpellSource] = useState<'hero_kit' | 'all_recipes'>('hero_kit');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [archetypeFilter, setArchetypeFilter] = useState<'all' | VfxArchetype3D>('all');

  const selectedHero: HeroKitProfile = useMemo(
    () => HERO_KIT_PROFILES.find((h) => h.id === selectedHeroId) || HERO_KIT_PROFILES[0],
    [selectedHeroId]
  );

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return VFX_RECIPES_3D.filter((r) => {
      if (archetypeFilter !== 'all' && r.archetype !== archetypeFilter) return false;
      if (!q) return true;
      return (
        r.label.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.archetype.toLowerCase().includes(q) ||
        r.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [recipeSearch, archetypeFilter]);

  return (
    <div className="pointer-events-auto absolute top-3 right-3 bottom-3 w-[340px] max-w-[calc(100vw-24px)] z-30 flex flex-col bg-zinc-950/94 backdrop-blur-md border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-zinc-800 bg-gradient-to-r from-cyan-950/60 via-zinc-950 to-zinc-950 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 truncate">
              Blank Test Zone
            </div>
            <div className="text-[10px] text-zinc-400 truncate">
              Zero-variable stage for animations &amp; spells
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onToggleSound}
            title={vfxSoundOn ? 'Mute test SFX' : 'Enable test SFX'}
            className={`p-1.5 rounded-lg border text-xs transition ${
              vfxSoundOn
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400'
            }`}
          >
            {vfxSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClearVfx}
            title="Clear all active VFX"
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Actors & Spacing Controls */}
      <div className="p-3 border-b border-zinc-800 space-y-2 bg-zinc-900/40">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Caster Hero
            </label>
            <select
              value={selectedHeroId}
              onChange={(e) => onSelectHeroId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            >
              <optgroup label="Vecna: Eve of Ruin">
                {HERO_KIT_PROFILES.filter((h) => h.campaign === 'Vecna: Eve of Ruin').map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.shortName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Keys from the Golden Vault">
                {HERO_KIT_PROFILES.filter((h) => h.campaign === 'Keys from the Golden Vault').map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.shortName}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Target Dummy
            </label>
            <select
              value={selectedTargetId}
              onChange={(e) => onSelectTargetId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            >
              {TEST_ZONE_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-0.5">
              <span>Spacing</span>
              <span className="font-mono text-cyan-300">
                {distanceFt} ft ({distanceFt / 5} sq)
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={distanceFt}
              onChange={(e) => onChangeDistanceFt(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer h-1.5"
            />
          </div>
          <button
            onClick={onRespawnPair}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-[11px] font-semibold flex items-center gap-1 shrink-0 transition"
            title="Respawn & reset Caster + Target positions"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 border-b border-zinc-800 bg-zinc-950">
        <button
          onClick={() => setActiveTab('spells')}
          className={`py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'spells'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          Spells &amp; VFX
        </button>
        <button
          onClick={() => setActiveTab('animations')}
          className={`py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'animations'
              ? 'border-amber-400 text-amber-300 bg-amber-500/10'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Animations
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'spells' ? (
          <>
            {/* Combat Outcome selector */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Simulated Outcome
              </div>
              <div className="grid grid-cols-5 gap-1">
                {(['hit', 'crit', 'miss', 'block', 'kill'] as CombatHitOutcome[]).map((o) => (
                  <button
                    key={o}
                    onClick={() => onChangeHitOutcome(o)}
                    className={`py-1 rounded text-[10px] font-bold uppercase border transition ${
                      hitOutcome === o
                        ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Kit vs All Recipes toggle */}
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-zinc-900 border border-zinc-800">
              <button
                onClick={() => setSpellSource('hero_kit')}
                className={`py-1 rounded-md text-[11px] font-semibold transition ${
                  spellSource === 'hero_kit'
                    ? 'bg-cyan-500/25 text-cyan-200'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {selectedHero.shortName} Kit ({selectedHero.kit.length})
              </button>
              <button
                onClick={() => setSpellSource('all_recipes')}
                className={`py-1 rounded-md text-[11px] font-semibold transition ${
                  spellSource === 'all_recipes'
                    ? 'bg-cyan-500/25 text-cyan-200'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All Spells ({VFX_RECIPES_3D.length})
              </button>
            </div>

            {spellSource === 'hero_kit' ? (
              <div className="space-y-1.5">
                {selectedHero.kit.map((item, idx) => (
                  <button
                    key={`${item.name}_${idx}`}
                    onClick={() => onTriggerVfx(item.recipeId, item.name, hitOutcome)}
                    className="w-full text-left px-2.5 py-2 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-400/50 transition flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-100 truncate group-hover:text-cyan-200">
                        {item.name}
                      </div>
                      {item.note && (
                        <div className="text-[10px] text-zinc-500 truncate">{item.note}</div>
                      )}
                    </div>
                    <span
                      className={`text-[10px] uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        item.category === 'attack'
                          ? 'bg-rose-500/20 text-rose-300'
                          : item.category === 'feature'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {item.category}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="Search spell or VFX recipe..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <select
                  value={archetypeFilter}
                  onChange={(e) => setArchetypeFilter(e.target.value as 'all' | VfxArchetype3D)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-cyan-400"
                >
                  {ARCHETYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="space-y-1.5">
                  {filteredRecipes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => onTriggerVfx(r.id, r.label, hitOutcome)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-400/50 transition flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: r.primaryColor }}
                        />
                        <span className="text-xs text-zinc-100 truncate">{r.label}</span>
                      </div>
                      <span className="text-[10px] text-zinc-400 font-mono shrink-0">
                        {r.defaultSizeFt}ft
                      </span>
                    </button>
                  ))}
                  {filteredRecipes.length === 0 && (
                    <div className="text-center py-6 text-xs text-zinc-500">
                      No matching VFX recipes.
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Caster Choreography */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Swords className="w-3 h-3" />
                Caster Choreography ({selectedHero.shortName})
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CASTER_ANIMS.map((a) => (
                  <button
                    key={a.kind}
                    onClick={() => onTriggerCasterAnim(a.kind)}
                    className="text-left px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 transition"
                  >
                    <div className="text-[11px] font-semibold text-zinc-100 flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                      <span className="truncate">{a.label}</span>
                    </div>
                    <div className="text-[9px] text-zinc-500 truncate">{a.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Target Reactions */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                <Target className="w-3 h-3" />
                Target Reactions
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TARGET_OUTCOMES.map((t) => (
                  <button
                    key={t.outcome}
                    onClick={() => onTriggerTargetOutcome(t.outcome)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition hover:brightness-125 ${t.badgeClass}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Kinematics & Locomotion */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Activity className="w-3 h-3" />
                Locomotion &amp; Kinematics
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => onTriggerKinematics('walk_roundtrip')}
                  className="col-span-2 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold transition"
                >
                  Walk Cycle (Approach &amp; Return)
                </button>
                <button
                  onClick={() => onTriggerKinematics('lunge')}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-medium transition"
                >
                  Kinematics Lunge
                </button>
                <button
                  onClick={() => onTriggerKinematics('recoil')}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-medium transition"
                >
                  Kinematics Recoil
                </button>
                <button
                  onClick={() => onTriggerKinematics('hitstop')}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-medium transition"
                >
                  Hitstop Freeze
                </button>
                <button
                  onClick={() => onTriggerKinematics('reset_pose')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-[11px] font-semibold transition"
                >
                  Revive / Reset Pose
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Stage Footer Controls */}
      <div className="p-2.5 border-t border-zinc-800 bg-zinc-950/90 grid grid-cols-4 gap-1.5">
        <button
          onClick={onToggleGrid}
          className={`py-1.5 px-1 rounded-lg border text-[10px] font-semibold flex flex-col items-center gap-0.5 transition ${
            showGrid
              ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
          }`}
          title="Toggle 5 ft tactical grid"
        >
          <Grid className="w-3.5 h-3.5" />
          <span>5ft Grid</span>
        </button>
        <button
          onClick={onToggleRangeRings}
          className={`py-1.5 px-1 rounded-lg border text-[10px] font-semibold flex flex-col items-center gap-0.5 transition ${
            showRangeRings
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
          }`}
          title="Toggle 10 / 20 / 30 ft AoE measurement rings"
        >
          <Target className="w-3.5 h-3.5" />
          <span>AoE Rings</span>
        </button>
        <button
          onClick={onToggleTheme}
          className="py-1.5 px-1 rounded-lg border bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 text-[10px] font-semibold flex flex-col items-center gap-0.5 transition"
          title="Toggle Dark Studio vs Neutral Lit studio backdrop"
        >
          <Sun className="w-3.5 h-3.5 text-amber-300" />
          <span>{theme === 'dark_studio' ? 'Dark' : 'Lit'}</span>
        </button>
        <button
          onClick={onResetCamera}
          className="py-1.5 px-1 rounded-lg border bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 text-[10px] font-semibold flex flex-col items-center gap-0.5 transition"
          title="Reframe camera on Caster & Target"
        >
          <Camera className="w-3.5 h-3.5 text-cyan-300" />
          <span>Camera</span>
        </button>
      </div>
    </div>
  );
};
