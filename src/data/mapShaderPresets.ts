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
  /** Enable chroma-keyed Astral Sea purple nebula drift & twinkling starfield */
  globalAstral?: boolean;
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

export const OSMORTON_FOUR_DECKS_SHADER_PRESET: MapShaderPreset = {
  id: 'osmorton-four-decks',
  name: 'The Osmorton — Ocean & Lanterns (Subtle WebGL2)',
  spores: false,
  globalWater: true,
  features: [
    {
      id: 'osm-lantern-hold',
      label: 'Hold Oil Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 25.5,
      y: 22.0,
      radius: 3.2,
      aspect: 1.0,
      color: '#f59e0b',
      intensity: 0.95,
      speed: 0.9,
      opacity: 0.72,
    },
    {
      id: 'osm-lantern-mess',
      label: 'Mess Hall Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 72.5,
      y: 20.5,
      radius: 3.6,
      aspect: 1.0,
      color: '#fbbf24',
      intensity: 1.05,
      speed: 0.85,
      opacity: 0.78,
    },
    {
      id: 'osm-lantern-lower-aft',
      label: 'Lower Hall Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 58.8,
      y: 40.5,
      radius: 3.2,
      aspect: 1.0,
      color: '#f59e0b',
      intensity: 0.9,
      speed: 0.85,
      opacity: 0.72,
    },
    {
      id: 'osm-lantern-main-port',
      label: 'Main Deck Port Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 24.5,
      y: 55.5,
      radius: 3.6,
      aspect: 1.0,
      color: '#fbbf24',
      intensity: 1.0,
      speed: 0.9,
      opacity: 0.75,
    },
    {
      id: 'osm-lantern-main-stbd',
      label: 'Main Deck Starboard Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 24.5,
      y: 81.2,
      radius: 3.6,
      aspect: 1.0,
      color: '#fbbf24',
      intensity: 1.0,
      speed: 0.9,
      opacity: 0.75,
    },
    {
      id: 'osm-lantern-helm',
      label: 'Quarterdeck Stern Lantern',
      type: 'pulse_glow',
      enabled: true,
      x: 54.5,
      y: 76.5,
      radius: 3.6,
      aspect: 1.0,
      color: '#fbbf24',
      intensity: 1.05,
      speed: 0.85,
      opacity: 0.78,
    },
    {
      id: 'osm-main-cloud-sheen',
      label: 'Open Deck Sea Cloud Drift',
      type: 'cloud_sheen',
      enabled: true,
      x: 23.0,
      y: 68.5,
      radius: 14.0,
      aspect: 1.45,
      color: '#bae6fd',
      intensity: 0.65,
      speed: 0.4,
      opacity: 0.45,
    },
  ],
};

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
    if (url.includes('osmorton_four_decks.jpg')) {
      return OSMORTON_FOUR_DECKS_SHADER_PRESET;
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
