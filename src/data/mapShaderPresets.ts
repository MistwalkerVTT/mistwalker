export type MapShaderFeatureType = 'pulse_glow' | 'shimmer' | 'water' | 'fog' | 'glint' | 'cloud_sheen';

export interface MapShaderFeature {
  id: string;
  label: string;
  type: MapShaderFeatureType;
  enabled: boolean;
  /** Normalized X coordinate (0-100%) */
  x: number;
  /** Normalized Y coordinate (0-100%) */
  y: number;
  /** Normalized radius relative to min(width, height) (0-100%) */
  radius: number;
  /** Horizontal stretch multiplier (1.0 = circle, >1 = wider oval, <1 = taller oval) */
  aspect?: number;
  /** Hex color string */
  color: string;
  intensity: number;
  speed: number;
  opacity: number;
}

export interface MapShaderPreset {
  id: string;
  name: string;
  spores: boolean;
  /** Enable chroma-keyed global ocean/moat water ripples & Voronoi caustics */
  globalWater?: boolean;
  /** Global water animation speed multiplier (default 1.0; <1 calm, >1 choppy/stormy) */
  globalWaterSpeed?: number;
  /** Global water ripple & caustic amplitude multiplier (default 1.0; <1 calm, >1 rough/stormy) */
  globalWaterIntensity?: number;
  /** Exclude Coastal Keep's central rotunda circle from globalWater chroma-key */
  excludeCenterRotunda?: boolean;
  /** Enable chroma-keyed Astral Sea purple nebula drift & twinkling starfield */
  globalAstral?: boolean;
  /** Procedural storm lightning flash intensity (0 = off, 0.25 = distant sheet flash, 0.9+ = full tempest) */
  stormLightning?: number;
  /** Procedural diagonal wind-driven rain streaks in Layer 1 (0 = off, 0.2..1.0 = drizzle to gale) */
  rainIntensity?: number;
  /** Optional subtle atmospheric mood tint hex applied before additive lantern glows */
  ambientTint?: string;
  /** Strength of ambientTint blend (0..0.5, default 0) */
  ambientTintStrength?: number;
  features: MapShaderFeature[];
}

export const THREE_MOONS_DUNGEON_SHADER_PRESET: MapShaderPreset = {
  id: 'three-moons-dungeon',
  name: 'Three Moons Dungeon (Subtle WebGL2)',
  spores: true,
  globalWater: false,
  features: [
    {
      id: 'red-room-pulse',
      label: 'Red Chamber Glow',
      type: 'pulse_glow',
      enabled: true,
      x: 28.1,
      y: 12.6,
      radius: 4.3,
      aspect: 1.55,
      color: '#ff2a5f',
      intensity: 1.15,
      speed: 0.8,
      opacity: 0.9,
    },
    {
      id: 'central-orb-shimmer',
      label: 'Central Orb Refraction',
      type: 'shimmer',
      enabled: true,
      x: 26.0,
      y: 45.8,
      radius: 5.5,
      aspect: 1.0,
      color: '#bae6fd',
      intensity: 1.0,
      speed: 0.85,
      opacity: 0.95,
    },
    {
      id: 'spring-water',
      label: 'Top-Left Spring Caustics',
      type: 'water',
      enabled: true,
      x: 11.0,
      y: 15.8,
      radius: 4.5,
      aspect: 1.0,
      color: '#38bdf8',
      intensity: 1.0,
      speed: 0.8,
      opacity: 0.85,
    },
    {
      id: 'gold-gate-seal',
      label: 'Golden Gate Seal',
      type: 'pulse_glow',
      enabled: true,
      x: 73.6,
      y: 35.5,
      radius: 2.3,
      aspect: 1.0,
      color: '#fbbf24',
      intensity: 1.0,
      speed: 0.65,
      opacity: 0.8,
    },
    {
      id: 'chest-glint',
      label: 'Treasure Chest Glint',
      type: 'glint',
      enabled: true,
      x: 25.0,
      y: 88.2,
      radius: 2.8,
      aspect: 1.0,
      color: '#fef08a',
      intensity: 1.0,
      speed: 0.85,
      opacity: 0.9,
    },
    {
      id: 'shrine-aura',
      label: 'Six-Pillar Shrine Aura',
      type: 'pulse_glow',
      enabled: true,
      x: 54.0,
      y: 73.5,
      radius: 6.5,
      aspect: 1.45,
      color: '#60a5fa',
      intensity: 0.75,
      speed: 0.45,
      opacity: 0.55,
    },
    {
      id: 'gorge-mist',
      label: 'Entrance Gorge Mist',
      type: 'fog',
      enabled: true,
      x: 74.0,
      y: 78.0,
      radius: 16.0,
      aspect: 0.65,
      color: '#94a3b8',
      intensity: 0.7,
      speed: 0.55,
      opacity: 0.22,
    },
  ],
};

export const COASTAL_KEEP_SHADER_PRESET: MapShaderPreset = {
  id: 'coastal-keep',
  name: 'Coastal Keep (Subtle WebGL2)',
  spores: true,
  globalWater: true,
  excludeCenterRotunda: true,
  features: [
    {
      id: 'keep-star-sigil',
      label: 'Arcane Star Sigil (SE Tower)',
      type: 'pulse_glow',
      enabled: true,
      x: 68.5,
      y: 68.5,
      radius: 4.8,
      aspect: 1.0,
      color: '#38bdf8',
      intensity: 1.25,
      speed: 0.85,
      opacity: 0.9,
    },
    {
      id: 'keep-sigil-shimmer',
      label: 'Sigil Rune Shimmer',
      type: 'shimmer',
      enabled: true,
      x: 68.5,
      y: 68.5,
      radius: 3.4,
      aspect: 1.0,
      color: '#bae6fd',
      intensity: 0.85,
      speed: 0.75,
      opacity: 0.75,
    },
    {
      id: 'keep-orrery',
      label: 'Celestial Orrery (NE Tower)',
      type: 'shimmer',
      enabled: true,
      x: 67.5,
      y: 21.8,
      radius: 2.2,
      aspect: 1.0,
      color: '#7dd3fc',
      intensity: 1.15,
      speed: 0.9,
      opacity: 0.95,
    },
    {
      id: 'keep-orrery-glint',
      label: 'Orrery Crystal Glint',
      type: 'glint',
      enabled: true,
      x: 67.5,
      y: 21.8,
      radius: 2.0,
      aspect: 1.0,
      color: '#fef08a',
      intensity: 1.0,
      speed: 0.9,
      opacity: 0.85,
    },
    {
      id: 'keep-rotunda-sheen',
      label: 'Rotunda Skylight Drift',
      type: 'cloud_sheen',
      enabled: true,
      x: 52.3,
      y: 48.2,
      radius: 14.8,
      aspect: 1.0,
      color: '#e0f2fe',
      intensity: 0.85,
      speed: 0.45,
      opacity: 0.65,
    },
    {
      id: 'keep-void-pit',
      label: 'Abyssal Pit Aura (SE)',
      type: 'pulse_glow',
      enabled: true,
      x: 87.8,
      y: 88.2,
      radius: 3.4,
      aspect: 1.0,
      color: '#818cf8',
      intensity: 0.95,
      speed: 0.55,
      opacity: 0.75,
    },
    {
      id: 'keep-throne-dais',
      label: 'Red Throne Torchlight',
      type: 'pulse_glow',
      enabled: true,
      x: 35.8,
      y: 6.5,
      radius: 2.8,
      aspect: 1.0,
      color: '#f59e0b',
      intensity: 0.85,
      speed: 1.15,
      opacity: 0.6,
    },
  ],
};

export interface SceneShaderMatchInfo {
  sceneTitle?: string | null;
  mapUrl?: string | null;
  chapterTitle?: string | null;
}

export const ISLE_OF_SERPENTS_LAGOON_SHADER_PRESET: MapShaderPreset = {
  id: 'isle-of-serpents-lagoon',
  name: 'Isle of Serpents Lagoon (Coastal Water)',
  spores: false,
  globalWater: true,
  features: [
    {
      id: 'lagoon-deep-shimmer',
      label: 'Deep Lagoon Shimmer',
      type: 'water',
      enabled: true,
      x: 50,
      y: 72,
      radius: 36,
      aspect: 1.5,
      color: '#0ea5e9',
      intensity: 0.9,
      speed: 0.65,
      opacity: 0.75,
    },
    {
      id: 'sigil-portal-glow',
      label: 'Cliffside Sigil Portal',
      type: 'pulse_glow',
      enabled: true,
      x: 62,
      y: 18,
      radius: 4.5,
      aspect: 1.0,
      color: '#a855f7',
      intensity: 1.0,
      speed: 0.75,
      opacity: 0.7,
    }
  ]
};

export const TOMB_OF_WAYWARD_SOULS_SHADER_PRESET: MapShaderPreset = {
  id: 'tomb-of-wayward-souls',
  name: 'Tomb of Wayward Souls (Green Sconces)',
  spores: true,
  globalWater: false,
  features: [
    {
      id: 't4-blue-devil-aura',
      label: 'Great Blue Devil Mouth Portal',
      type: 'pulse_glow',
      enabled: true,
      x: 34.5,
      y: 80.5,
      radius: 3.5,
      aspect: 1.0,
      color: '#38bdf8',
      intensity: 1.1,
      speed: 0.85,
      opacity: 0.85,
    },
    {
      id: 't9-forest-mirage-wisps',
      label: 'Forest of Spirits Mirage',
      type: 'shimmer',
      enabled: true,
      x: 18.0,
      y: 45.0,
      radius: 6.5,
      aspect: 1.0,
      color: '#4ade80',
      intensity: 0.9,
      speed: 0.7,
      opacity: 0.75,
    },
    {
      id: 't16-acid-pit',
      label: 'Acid Pit Fumes',
      type: 'pulse_glow',
      enabled: true,
      x: 52.0,
      y: 86.0,
      radius: 5.0,
      aspect: 1.3,
      color: '#84cc16',
      intensity: 0.95,
      speed: 0.6,
      opacity: 0.75,
    },
    {
      id: 't22-vortex-bridge',
      label: 'Gravity Vortex Churn',
      type: 'shimmer',
      enabled: true,
      x: 84.0,
      y: 41.0,
      radius: 5.5,
      aspect: 0.7,
      color: '#a855f7',
      intensity: 1.05,
      speed: 0.9,
      opacity: 0.85,
    },
    {
      id: 't26-rerak-throne',
      label: 'Rerak Crypt Necrotic Glow',
      type: 'pulse_glow',
      enabled: true,
      x: 58.0,
      y: 16.0,
      radius: 6.0,
      aspect: 1.4,
      color: '#22c55e',
      intensity: 0.85,
      speed: 0.55,
      opacity: 0.7,
    }
  ]
};

export const NAUTILOID_SHADER_PRESET: MapShaderPreset = {
  id: 'nautiloid-spelljammer',
  name: 'Nautiloid (Astral Sea & Psionic Glow)',
  spores: true,
  globalWater: false,
  globalAstral: true,
  features: [
    {
      id: 'nautiloid-brine-pool-water',
      label: 'Cargo Deck Brine Pool Caustics',
      type: 'water',
      enabled: true,
      x: 55.4,
      y: 52.1,
      radius: 2.7,
      aspect: 1.0,
      color: '#67e8f9',
      intensity: 1.15,
      speed: 0.8,
      opacity: 0.95,
    },
    {
      id: 'nautiloid-brine-pool-shimmer',
      label: 'Cargo Deck Brine Pool Sheen',
      type: 'shimmer',
      enabled: true,
      x: 55.4,
      y: 52.1,
      radius: 2.6,
      aspect: 1.0,
      color: '#a5f3fc',
      intensity: 0.9,
      speed: 0.75,
      opacity: 0.85,
    },
    {
      id: 'nautiloid-command-helm',
      label: 'Command Deck Spelljamming Helm',
      type: 'pulse_glow',
      enabled: true,
      x: 78.6,
      y: 10.6,
      radius: 2.4,
      aspect: 1.0,
      color: '#c084fc',
      intensity: 1.2,
      speed: 0.9,
      opacity: 0.9,
    },
    {
      id: 'nautiloid-command-tank',
      label: 'Command Deck Bow Tank',
      type: 'shimmer',
      enabled: true,
      x: 92.2,
      y: 9.8,
      radius: 1.8,
      aspect: 1.0,
      color: '#67e8f9',
      intensity: 0.95,
      speed: 0.85,
      opacity: 0.85,
    },
    {
      id: 'nautiloid-observation-helm',
      label: 'Observation Deck Psionic Console',
      type: 'pulse_glow',
      enabled: true,
      x: 93.4,
      y: 27.6,
      radius: 2.2,
      aspect: 1.0,
      color: '#818cf8',
      intensity: 1.05,
      speed: 0.7,
      opacity: 0.85,
    },
    {
      id: 'nautiloid-battle-deck-tank',
      label: 'Battle Deck Cyan Tank',
      type: 'water',
      enabled: true,
      x: 36.1,
      y: 32.5,
      radius: 1.6,
      aspect: 1.0,
      color: '#67e8f9',
      intensity: 1.0,
      speed: 0.8,
      opacity: 0.9,
    },
    {
      id: 'nautiloid-upper-orb',
      label: 'Upper Deck Psionic Orb',
      type: 'pulse_glow',
      enabled: true,
      x: 44.8,
      y: 12.6,
      radius: 1.9,
      aspect: 1.0,
      color: '#5eead4',
      intensity: 1.0,
      speed: 0.8,
      opacity: 0.85,
    },
  ],
};

export const OSMORTON_ACT0_OPENER_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act0-opener',
  name: 'Act 0 — The Osmorton at Sea (Stormy Swells & Lightning)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 1.55,
  globalWaterIntensity: 1.45,
  stormLightning: 0.45,
  rainIntensity: 0.35,
  ambientTint: '#162638',
  ambientTintStrength: 0.16,
  features: [
    { id: 'a0-stern-lanterns', label: 'Stern & Cabin Lanterns', type: 'pulse_glow', enabled: true, x: 24.0, y: 42.0, radius: 9.5, aspect: 1.4, color: '#fbbf24', intensity: 1.15, speed: 1.05, opacity: 0.85 },
    { id: 'a0-bow-lantern', label: 'Midship Rail Lantern', type: 'pulse_glow', enabled: true, x: 53.5, y: 53.5, radius: 5.5, aspect: 1.0, color: '#f59e0b', intensity: 1.1, speed: 1.15, opacity: 0.82 },
    { id: 'a0-black-oil-slick', label: 'Dark Oil Slick Ahead', type: 'shimmer', enabled: true, x: 68.0, y: 78.0, radius: 15.0, aspect: 1.9, color: '#0f766e', intensity: 1.0, speed: 0.72, opacity: 0.78 },
    { id: 'a0-storm-clouds', label: 'Brooding Storm Clouds', type: 'cloud_sheen', enabled: true, x: 50.0, y: 18.0, radius: 30.0, aspect: 2.1, color: '#94a3b8', intensity: 0.78, speed: 0.45, opacity: 0.55 },
  ],
};

export const OSMORTON_ACT1_VOYAGE_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act1-voyage',
  name: 'Act I — Fair Skies & Calm Swells (Days 1–2 Morning)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 0.72,
  globalWaterIntensity: 0.75,
  stormLightning: 0,
  rainIntensity: 0,
  features: [
    { id: 'a1-sunlit-breeze', label: 'Sunlit Main Deck Breeze', type: 'cloud_sheen', enabled: true, x: 23.0, y: 68.5, radius: 15.0, aspect: 1.5, color: '#e0f2fe', intensity: 0.78, speed: 0.42, opacity: 0.52 },
    { id: 'a1-quarter-sunlight', label: 'Quarterdeck Sun Drift', type: 'cloud_sheen', enabled: true, x: 74.0, y: 68.5, radius: 14.0, aspect: 1.4, color: '#fef9c3', intensity: 0.6, speed: 0.38, opacity: 0.42 },
    { id: 'a1-whale-spray', label: 'Whale Breach Ocean Spray', type: 'shimmer', enabled: true, x: 24.0, y: 49.0, radius: 7.0, aspect: 1.6, color: '#7dd3fc', intensity: 0.9, speed: 0.85, opacity: 0.72 },
    { id: 'a1-debris-slick', label: 'Drifting Oil Slick (Starboard)', type: 'shimmer', enabled: true, x: 18.0, y: 87.5, radius: 5.5, aspect: 1.7, color: '#0f766e', intensity: 0.75, speed: 0.55, opacity: 0.62 },
    { id: 'a1-compass-glint', label: 'Brass Compass Sunlight Glint', type: 'glint', enabled: true, x: 6.8, y: 8.5, radius: 2.5, aspect: 1.0, color: '#fef08a', intensity: 1.05, speed: 0.7, opacity: 0.88 },
    { id: 'a1-lantern-hold', label: 'Hold Oil Lantern', type: 'pulse_glow', enabled: true, x: 25.5, y: 22.0, radius: 3.0, aspect: 1.0, color: '#f59e0b', intensity: 0.78, speed: 0.72, opacity: 0.65 },
    { id: 'a1-lantern-mess', label: 'Mess Hall Lantern', type: 'pulse_glow', enabled: true, x: 72.5, y: 20.5, radius: 3.4, aspect: 1.0, color: '#fbbf24', intensity: 0.82, speed: 0.72, opacity: 0.68 },
  ],
};

export const OSMORTON_ACT2_SEARCH_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act2-search',
  name: 'Act II — Reef Chop & Overcast Swells (Day 2 Lunch)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 1.28,
  globalWaterIntensity: 1.25,
  stormLightning: 0,
  rainIntensity: 0,
  ambientTint: '#64748b',
  ambientTintStrength: 0.14,
  features: [
    { id: 'a2-overcast-drift', label: 'Gathering Overcast Shadows', type: 'cloud_sheen', enabled: true, x: 48.0, y: 52.0, radius: 26.0, aspect: 1.7, color: '#94a3b8', intensity: 0.65, speed: 0.52, opacity: 0.36 },
    { id: 'a2-reef-chop-port', label: 'Shallow Reef Chop (Port)', type: 'water', enabled: true, x: 25.0, y: 50.0, radius: 8.5, aspect: 2.0, color: '#38bdf8', intensity: 0.95, speed: 1.15, opacity: 0.72 },
    { id: 'a2-hold-lantern', label: 'Flickering Hold Lantern', type: 'pulse_glow', enabled: true, x: 25.5, y: 22.0, radius: 3.6, aspect: 1.0, color: '#f59e0b', intensity: 1.05, speed: 1.15, opacity: 0.8 },
    { id: 'a2-hold-shadows', label: 'Fore Hold Shadows', type: 'fog', enabled: true, x: 40.0, y: 31.5, radius: 7.5, aspect: 1.2, color: '#475569', intensity: 0.72, speed: 0.42, opacity: 0.24 },
    { id: 'a2-lantern-mess', label: 'Mess Hall Lantern', type: 'pulse_glow', enabled: true, x: 72.5, y: 20.5, radius: 3.6, aspect: 1.0, color: '#fbbf24', intensity: 1.0, speed: 1.1, opacity: 0.76 },
    { id: 'a2-lantern-hall', label: 'Lower Hallway Lantern', type: 'pulse_glow', enabled: true, x: 58.8, y: 40.5, radius: 3.4, aspect: 1.0, color: '#f97316', intensity: 1.1, speed: 1.25, opacity: 0.78 },
  ],
};

export const OSMORTON_ACT3_THOMAS_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act3-thomas',
  name: 'Act III — Building Squall & Distant Lightning (Day 2 Afternoon)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 1.62,
  globalWaterIntensity: 1.55,
  stormLightning: 0.36,
  rainIntensity: 0.18,
  ambientTint: '#1e293b',
  ambientTintStrength: 0.22,
  features: [
    { id: 'a3-squall-surf-port', label: 'Rising Squall Swells (Port)', type: 'water', enabled: true, x: 23.0, y: 50.5, radius: 9.0, aspect: 2.1, color: '#0ea5e9', intensity: 1.1, speed: 1.35, opacity: 0.78 },
    { id: 'a3-squall-surf-stbd', label: 'Rising Squall Swells (Stbd)', type: 'water', enabled: true, x: 23.0, y: 86.0, radius: 9.0, aspect: 2.1, color: '#0ea5e9', intensity: 1.1, speed: 1.35, opacity: 0.78 },
    { id: 'a3-lantern-mess', label: 'Agitated Mess Hall Lantern', type: 'pulse_glow', enabled: true, x: 72.5, y: 20.5, radius: 4.0, aspect: 1.0, color: '#f97316', intensity: 1.2, speed: 1.45, opacity: 0.85 },
    { id: 'a3-mess-crimson', label: 'Dark Mess Hall Tension', type: 'pulse_glow', enabled: true, x: 72.5, y: 27.0, radius: 5.5, aspect: 1.2, color: '#991b1b', intensity: 0.72, speed: 1.1, opacity: 0.45 },
    { id: 'a3-lantern-lower-aft', label: 'Lower Hall Lantern', type: 'pulse_glow', enabled: true, x: 58.8, y: 40.5, radius: 3.6, aspect: 1.0, color: '#f59e0b', intensity: 1.05, speed: 1.25, opacity: 0.78 },
    { id: 'a3-lantern-helm', label: 'Quarterdeck Lantern', type: 'pulse_glow', enabled: true, x: 54.5, y: 74.5, radius: 3.8, aspect: 1.0, color: '#fbbf24', intensity: 1.05, speed: 1.15, opacity: 0.78 },
  ],
};

export const OSMORTON_ACT4_SAHUAGIN_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act4-sahuagin',
  name: 'Act IV — Midnight Tempest, Lightning & Churning Surf (Day 2 Night)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 2.25,
  globalWaterIntensity: 2.15,
  stormLightning: 0.92,
  rainIntensity: 0.68,
  ambientTint: '#0c192c',
  ambientTintStrength: 0.34,
  features: [
    { id: 'a4-port-surf', label: 'Port Rail Storm Surf', type: 'water', enabled: true, x: 23.0, y: 50.5, radius: 10.0, aspect: 2.3, color: '#0284c7', intensity: 1.4, speed: 1.75, opacity: 0.9 },
    { id: 'a4-stbd-surf', label: 'Starboard Rail Storm Surf', type: 'water', enabled: true, x: 23.0, y: 86.5, radius: 10.0, aspect: 2.3, color: '#0284c7', intensity: 1.4, speed: 1.75, opacity: 0.9 },
    { id: 'a4-oil-port', label: 'Port Rail Black Oil Churn', type: 'shimmer', enabled: true, x: 22.0, y: 54.5, radius: 5.5, aspect: 1.8, color: '#0f766e', intensity: 0.95, speed: 1.2, opacity: 0.72 },
    { id: 'a4-oil-stbd', label: 'Starboard Rail Black Oil Churn', type: 'shimmer', enabled: true, x: 22.0, y: 81.5, radius: 5.5, aspect: 1.8, color: '#0f766e', intensity: 0.95, speed: 1.2, opacity: 0.72 },
    { id: 'a4-lantern-main-port', label: 'Storm Lantern (Port)', type: 'pulse_glow', enabled: true, x: 24.5, y: 55.5, radius: 4.8, aspect: 1.0, color: '#fbbf24', intensity: 1.35, speed: 1.5, opacity: 0.92 },
    { id: 'a4-lantern-main-stbd', label: 'Storm Lantern (Starboard)', type: 'pulse_glow', enabled: true, x: 24.5, y: 81.2, radius: 4.8, aspect: 1.0, color: '#fbbf24', intensity: 1.35, speed: 1.5, opacity: 0.92 },
    { id: 'a4-lantern-helm', label: 'Quarterdeck Storm Lantern', type: 'pulse_glow', enabled: true, x: 54.5, y: 74.5, radius: 4.8, aspect: 1.0, color: '#fbbf24', intensity: 1.3, speed: 1.4, opacity: 0.9 },
    { id: 'a4-lantern-stern-port', label: 'Quarterdeck Port Lantern', type: 'pulse_glow', enabled: true, x: 54.5, y: 63.5, radius: 4.4, aspect: 1.0, color: '#f59e0b', intensity: 1.2, speed: 1.35, opacity: 0.85 },
  ],
};

export const OSMORTON_ACT5_CLIMAX_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-act5-climax',
  name: 'Act V — Haunted Sea Fog & Deep Swells (Days 3–4 Climax)',
  spores: false,
  globalWater: true,
  globalWaterSpeed: 1.42,
  globalWaterIntensity: 1.48,
  stormLightning: 0.28,
  rainIntensity: 0.14,
  ambientTint: '#163042',
  ambientTintStrength: 0.24,
  features: [
    { id: 'a5-deck-fog', label: 'Creeping Sea Fog (Main Deck)', type: 'fog', enabled: true, x: 23.0, y: 68.5, radius: 15.0, aspect: 1.5, color: '#94a3b8', intensity: 0.76, speed: 0.44, opacity: 0.25 },
    { id: 'a5-quarter-fog', label: 'Creeping Sea Fog (Quarterdeck)', type: 'fog', enabled: true, x: 74.0, y: 68.5, radius: 14.0, aspect: 1.45, color: '#94a3b8', intensity: 0.72, speed: 0.42, opacity: 0.24 },
    { id: 'a5-deep-channel-fog', label: 'Open-Sea Mist Bank', type: 'fog', enabled: true, x: 49.0, y: 49.0, radius: 13.0, aspect: 1.6, color: '#64748b', intensity: 0.68, speed: 0.38, opacity: 0.22 },
    { id: 'a5-helm-beacon', label: 'Quarterdeck Helm Lantern', type: 'pulse_glow', enabled: true, x: 59.5, y: 68.5, radius: 5.0, aspect: 1.0, color: '#fbbf24', intensity: 1.25, speed: 1.05, opacity: 0.88 },
    { id: 'a5-mess-haze', label: 'Eerie Mess Hall Glow', type: 'pulse_glow', enabled: true, x: 71.5, y: 26.5, radius: 5.5, aspect: 1.2, color: '#22c55e', intensity: 0.75, speed: 0.85, opacity: 0.42 },
    { id: 'a5-brig-lantern', label: 'Holding Cell Hall Lantern', type: 'pulse_glow', enabled: true, x: 58.8, y: 40.5, radius: 3.6, aspect: 1.0, color: '#f97316', intensity: 1.05, speed: 1.2, opacity: 0.78 },
  ],
};

export const OSMORTON_FOUR_DECKS_SHADER_PRESET: MapShaderPreset = OSMORTON_ACT1_VOYAGE_SHADER_PRESET;

export function isCoastalKeepSceneTitle(title?: string | null): boolean {
  if (!title) return false;
  return /coastal\s*keep|three\s*moons.*(vault|keep|upper|tower)/i.test(title);
}

/**
 * Resolves a WebGL2 subtle map animation preset for the currently loaded battlemap.
 * Checks exact map filenames first so maps in the same chapter never collide.
 */
export function getMapShaderPreset(
  imageFile?: string | null,
  activeSceneInfo?: SceneShaderMatchInfo | null
): MapShaderPreset | null {
  // Never run map shaders on fallback error placeholder SVGs
  if (typeof imageFile === 'string' && imageFile.startsWith('data:image/svg+xml')) {
    return null;
  }

  const urlCandidates = [imageFile, activeSceneInfo?.mapUrl]
    .filter((v): v is string => typeof v === 'string' && v.length > 0);

  // 1. Exact tracked filename matches (highest priority)
  for (const url of urlCandidates) {
    if (url.includes('file-1792161751494-463331435.jpg')) {
      return COASTAL_KEEP_SHADER_PRESET;
    }
    if (url.includes('file-1792161850867-913230359.jpg')) {
      return THREE_MOONS_DUNGEON_SHADER_PRESET;
    }
    if (url.includes('ch7_lagoon.jpg') || url.includes('rd_ch7_lagoon.jpg')) {
      return ISLE_OF_SERPENTS_LAGOON_SHADER_PRESET;
    }
    if (url.includes('ch7_tomb_wayward_souls.webp') || url.includes('Tomb_Light_NoGrid_NoAssets_44x54_100ppi.webp') || url.includes('Tomb_Dark_NoGrid_NoAssets_44x54_100ppi.webp')) {
      return TOMB_OF_WAYWARD_SOULS_SHADER_PRESET;
    }
    if (/nautiloid/i.test(url)) {
      return NAUTILOID_SHADER_PRESET;
    }
    if (url.includes('osmorton_opener.jpg')) {
      return OSMORTON_ACT0_OPENER_SHADER_PRESET;
    }
    if (url.includes('osmorton_four_decks.jpg')) {
      const t = activeSceneInfo?.sceneTitle || '';
      if (/act\s*ii\b|missing\s*gunnar|secret\s*search/i.test(t)) return OSMORTON_ACT2_SEARCH_SHADER_PRESET;
      if (/act\s*iii\b|thomas\s*exposed|parasitic\s*combat/i.test(t)) return OSMORTON_ACT3_THOMAS_SHADER_PRESET;
      if (/act\s*iv\b|sahuagin/i.test(t)) return OSMORTON_ACT4_SAHUAGIN_SHADER_PRESET;
      if (/act\s*v\b|last\s*stand|poison\s*reveal/i.test(t)) return OSMORTON_ACT5_CLIMAX_SHADER_PRESET;
      return OSMORTON_ACT1_VOYAGE_SHADER_PRESET;
    }
  }

  // 2. Scene title fallback (Coastal Keep / Upper Vault checked before generic Three Moons Dungeon)
  const title = activeSceneInfo?.sceneTitle || '';
  if (isCoastalKeepSceneTitle(title)) {
    return COASTAL_KEEP_SHADER_PRESET;
  }
  if (/three\s*moons/i.test(title)) {
    return THREE_MOONS_DUNGEON_SHADER_PRESET;
  }
  if (/isle\s*of\s*serpents\s*lagoon/i.test(title)) {
    return ISLE_OF_SERPENTS_LAGOON_SHADER_PRESET;
  }
  if (/tomb\s*of\s*wayward\s*souls/i.test(title)) {
    return TOMB_OF_WAYWARD_SOULS_SHADER_PRESET;
  }
  if (/nautiloid/i.test(title)) {
    return NAUTILOID_SHADER_PRESET;
  }

  return null;
}
