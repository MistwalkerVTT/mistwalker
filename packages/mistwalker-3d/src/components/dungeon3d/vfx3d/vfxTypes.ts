/**
 * Core types for the MistWalker 3D Hybrid VFX & Mini Choreography Engine.
 */

export type VfxQualityTier = 'low' | 'medium' | 'high';

export type VfxArchetype3D =
  | 'volumetric_explosion'   // Fireball, Fire Storm, Sunburst, Shatter, Circle of Death, Ice Storm
  | 'energy_beam'            // Eldritch Blast, Disintegrate, Sunbeam, Finger of Death, Warding Bond
  | 'procedural_lightning'   // Lightning Bolt, Chain Lightning, Call Lightning, Lightning Launcher
  | 'vertical_pillar'        // Flame Strike, Moonbeam, Sacred Flame, Revivify, Banishment, Hellish Rebuke
  | 'volumetric_cone'        // Cone of Cold, Thunderwave, Burning Hands
  | 'homing_projectile'      // Magic Missile, Scorching Ray, Fire Bolt, Ray of Frost, Chromatic Orb, Starry Wisp, Arrows/Bolts/Javelins/Axes
  | 'fresnel_dome'           // Shield, Shield of Faith, Mage Armor, Wall of Force, Sanctuary, Armor of Agathys, Hunger of Hadar, Darkness, Silence, Holy Aura
  | 'slash_ribbon'           // Melee weapons, Smites, Booming Blade, Sneak Attack, Flurry of Blows, Crimson Rite, Moon Bear Claws, Thunder Gauntlets
  | 'orbiting_construct'     // Spirit Guardians, Crown of Stars, Mirror Image, Spiritual Weapon, Dancing Lights, Guardian of Faith, Book of Exalted Deeds Halo
  | 'rising_heal_aura'       // Cure Wounds, Healing Word, Heal, Mass Cure Wounds, Lay on Hands, Restoration, Devotee's Censer Incense, Heroes' Feast
  | 'two_phase_teleport'     // Misty Step, Dimension Door, Thunder Step, Vortex Warp, Teleport, Cloud's Jaunt
  | 'ground_video_decal';    // Hypnotic Pattern, Web, Entangle, Fog Cloud, Blade Barrier, Wall of Fire, Faerie Fire, Stone Shape, all 18 Condition Rings

export type MiniChoreographyKind =
  | 'none'
  | 'melee_lunge'
  | 'heavy_cleave'
  | 'rapid_flurry'
  | 'ranged_shot'
  | 'spell_cast'
  | 'teleport_blink'
  | 'scale_enlarge'
  | 'scale_wildshape'
  | 'buff_pulse';

export type VfxSoundCue =
  | 'fire_explosion'
  | 'lightning_crack'
  | 'energy_beam'
  | 'holy_chime'
  | 'heal_shimmer'
  | 'slash_steel'
  | 'heavy_impact'
  | 'arrow_whoosh'
  | 'thunder_boom'
  | 'ice_shatter'
  | 'necrotic_pulse'
  | 'arcane_shield'
  | 'teleport_blink'
  | 'psychic_wave';

export interface VfxRecipe3D {
  id: string;
  label: string;
  archetype: VfxArchetype3D;
  primaryColor: string;
  secondaryColor: string;
  /** Optional tertiary accent (e.g. hot core or edge highlight) */
  coreColor?: string;
  /** Default radius or length in D&D feet (1 square = 5 ft) */
  defaultSizeFt: number;
  /** Duration in milliseconds for one-shot effects */
  durationMs: number;
  /** True for persistent auras, domes, floor zones, condition rings */
  isPersistent?: boolean;
  /** Optional 3.0 /jb2a/*.webm asset for hybrid VideoTexture ground decals or rings */
  videoUrl?: string;
  /** Particle burst count at high quality */
  particleCount?: number;
  /** Dynamic PointLight intensity (0 = none) */
  lightIntensity?: number;
  /** Camera impact shake intensity (0 = none, 0.05..0.35) */
  shakeIntensity?: number;
  /** Number of projectiles / slashes / orbiting constructs / lightning forks */
  multiCount?: number;
  /** Visual sub-variant tweaks */
  variant?:
    | 'default'
    | 'void_tentacles'
    | 'hex_barrier'
    | 'ice_crystal'
    | 'fire_wall'
    | 'blade_wall'
    | 'cross_slash'
    | 'triple_claw'
    | 'sky_bolt'
    | 'chain_bolt'
    | 'arrow'
    | 'axe_spin'
    | 'star_motes'
    | 'halo'
    | 'spectral_weapon'
    | 'mirror_clones'
    | 'spectral_chains'
    | 'incense_cloud'
    | 'darkness_dome'
    | 'entangle_vines'
    | 'web_lattice'
    | 'spirit_valkyries'
    | 'hypnotic_ribbons'
    | 'icicle_barrage'
    | 'volumetric_fog'
    | 'planar_rift'
    | 'counterspell_shatter'
    | 'hunters_mark'
    | 'hex_curse'
    | 'hunger_abyss'
    | 'haste_vortex'
    | 'rage_fissure'
    | 'sunburst_rays'
    | 'revivify_helix';
  /** Mini choreography triggered on caster and/or target */
  casterAnim?: MiniChoreographyKind;
  targetRecoil?: boolean;
  /** Sandbox WebAudio cue */
  soundCue?: VfxSoundCue;
  /** Alias tags for automatic lookup from MistWalker 3.0 spell/attack/feature names */
  aliases: string[];
}

export interface HeroKitEntry {
  name: string;
  category: 'attack' | 'spell' | 'feature';
  recipeId: string;
  note?: string;
}

export interface HeroKitProfile {
  id: string;
  name: string;
  shortName: string;
  classLevel: string;
  campaign: 'Keys from the Golden Vault' | 'Vecna: Eve of Ruin';
  accentColor: string;
  kit: HeroKitEntry[];
}

export interface QualityBudget {
  particleScale: number;
  maxDynamicLights: number;
  bloomEnabled: boolean;
  shakeEnabled: boolean;
}

export const QUALITY_BUDGETS: Record<VfxQualityTier, QualityBudget> = {
  low: {
    particleScale: 0.25,
    maxDynamicLights: 0,
    bloomEnabled: false,
    shakeEnabled: false,
  },
  medium: {
    particleScale: 0.6,
    maxDynamicLights: 2,
    bloomEnabled: false,
    shakeEnabled: true,
  },
  high: {
    particleScale: 1.0,
    maxDynamicLights: 4,
    bloomEnabled: true,
    shakeEnabled: true,
  },
};
