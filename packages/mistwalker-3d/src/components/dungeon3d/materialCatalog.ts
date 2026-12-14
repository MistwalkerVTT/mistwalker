import * as THREE from 'three';
import { resolve3DAssetUrl } from './assetUrl3D';

export type MaterialCategory = 'wall' | 'door' | 'pillar';

export interface PbrSetConfig {
  /** Folder name under /assets/dungeon3d/pbr/<id>/ */
  id: string;
  /** Normal map intensity (default 1.35) */
  normalScale?: number;
  /** AO map intensity (default 1.0) */
  aoMapIntensity?: number;
  /** Parallax occlusion depth scale (default 0.022) */
  pomScale?: number;
}

export interface DungeonMaterialDef {
  id: string;
  label: string;
  category: MaterialCategory;
  swatch: string;
  baseColor: number;
  trimColor?: number;
  roughness: number;
  metalness: number;
  bumpScale: number;
  emissive?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  /** Optional 2K CC0 Poly Haven PBR texture set (diff, nor_gl, arm, disp) */
  pbrSet?: PbrSetConfig;
  /** Optional base texture URL; otherwise generated procedurally on canvas */
  textureUrl?: string;
  /** Procedural pattern key when textureUrl is omitted */
  pattern:
    | 'stone_brick'
    | 'timber_plaster'
    | 'mossy_brick'
    | 'crypt_marble'
    | 'cavern_rock'
    | 'obsidian'
    | 'sandstone'
    | 'iron_plate'
    | 'hedge'
    | 'moonstone_slate'
    | 'lunar_rune'
    | 'crimson_sanctum'
    | 'canyon_cliff'
    | 'wood_door'
    | 'iron_door'
    | 'gold_door'
    | 'bone_door'
    | 'portcullis'
    | 'arcane'
    | 'fluted_marble'
    | 'timber_beam';
}

export const WALL_MATERIALS: DungeonMaterialDef[] = [
  {
    id: 'moonstone_slate',
    label: 'Moonstone Slate',
    category: 'wall',
    swatch: '#64748b',
    baseColor: 0xd4dfee,
    trimColor: 0x475569,
    roughness: 0.84,
    metalness: 0.1,
    bumpScale: 0.05,
    pbrSet: { id: 'castle_wall_slates', normalScale: 1.45, aoMapIntensity: 0.9, pomScale: 0.024 },
    pattern: 'moonstone_slate',
  },
  {
    id: 'lunar_rune',
    label: 'Lunar Rune Stone',
    category: 'wall',
    swatch: '#38bdf8',
    baseColor: 0xc2daf2,
    trimColor: 0x3b5272,
    roughness: 0.8,
    metalness: 0.14,
    bumpScale: 0.05,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.36,
    pbrSet: { id: 'castle_wall_slates', normalScale: 1.35, aoMapIntensity: 0.88, pomScale: 0.02 },
    pattern: 'lunar_rune',
  },
  {
    id: 'crimson_sanctum',
    label: 'Crimson Sanctum',
    category: 'wall',
    swatch: '#9d174d',
    baseColor: 0xd194a8,
    trimColor: 0x3f2430,
    roughness: 0.8,
    metalness: 0.16,
    bumpScale: 0.05,
    emissive: 0x881337,
    emissiveIntensity: 0.42,
    pbrSet: { id: 'castle_wall_slates', normalScale: 1.4, aoMapIntensity: 0.9, pomScale: 0.022 },
    pattern: 'crimson_sanctum',
  },
  {
    id: 'canyon_cliff',
    label: 'Jagged Cliff Rock',
    category: 'wall',
    swatch: '#78716c',
    baseColor: 0x9e9489,
    trimColor: 0x3f3a36,
    roughness: 0.96,
    metalness: 0.04,
    bumpScale: 0.095,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.65, aoMapIntensity: 1.2, pomScale: 0.028 },
    pattern: 'canyon_cliff',
  },
  {
    id: 'ashlar_stone',
    label: 'Ashlar Stone',
    category: 'wall',
    swatch: '#64748b',
    baseColor: 0xb2aea6,
    trimColor: 0x3f444c,
    roughness: 0.92,
    metalness: 0.06,
    bumpScale: 0.045,
    pbrSet: { id: 'medieval_blocks_06', normalScale: 1.45, aoMapIntensity: 1.15, pomScale: 0.024 },
    textureUrl: '/assets/dungeon3d/wall_stone.jpg',
    pattern: 'stone_brick',
  },
  {
    id: 'timber_plaster',
    label: 'Timber & Plaster',
    category: 'wall',
    swatch: '#92400e',
    baseColor: 0x9c826a,
    trimColor: 0x3f2716,
    roughness: 0.88,
    metalness: 0.04,
    bumpScale: 0.035,
    pbrSet: { id: 'wood_planks', normalScale: 1.35, aoMapIntensity: 1.1, pomScale: 0.02 },
    pattern: 'timber_plaster',
  },
  {
    id: 'mossy_brick',
    label: 'Mossy Brick',
    category: 'wall',
    swatch: '#4d7c0f',
    baseColor: 0xa6ae9b,
    trimColor: 0x2d3b1e,
    roughness: 0.94,
    metalness: 0.04,
    bumpScale: 0.055,
    pbrSet: { id: 'castle_brick_01', normalScale: 1.5, aoMapIntensity: 1.2, pomScale: 0.025 },
    pattern: 'mossy_brick',
  },
  {
    id: 'crypt_marble',
    label: 'Crypt Marble',
    category: 'wall',
    swatch: '#334155',
    baseColor: 0x7b8799,
    trimColor: 0x1e293b,
    roughness: 0.62,
    metalness: 0.14,
    bumpScale: 0.025,
    pbrSet: { id: 'castle_wall_slates', normalScale: 1.25, aoMapIntensity: 1.1, pomScale: 0.018 },
    pattern: 'crypt_marble',
  },
  {
    id: 'cavern_rock',
    label: 'Cavern Rock',
    category: 'wall',
    swatch: '#57534e',
    baseColor: 0x8d8780,
    trimColor: 0x2f2c29,
    roughness: 0.96,
    metalness: 0.04,
    bumpScale: 0.09,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.65, aoMapIntensity: 1.25, pomScale: 0.028 },
    pattern: 'cavern_rock',
  },
  {
    id: 'obsidian',
    label: 'Obsidian Basalt',
    category: 'wall',
    swatch: '#18181b',
    baseColor: 0x343238,
    trimColor: 0x451a03,
    roughness: 0.45,
    metalness: 0.28,
    bumpScale: 0.06,
    emissive: 0x431407,
    emissiveIntensity: 0.28,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.55, aoMapIntensity: 1.2, pomScale: 0.024 },
    pattern: 'obsidian',
  },
  {
    id: 'sandstone',
    label: 'Sandstone',
    category: 'wall',
    swatch: '#d97706',
    baseColor: 0xb88b5a,
    trimColor: 0x6b4220,
    roughness: 0.92,
    metalness: 0.02,
    bumpScale: 0.045,
    pbrSet: { id: 'medieval_blocks_06', normalScale: 1.4, aoMapIntensity: 1.1, pomScale: 0.022 },
    pattern: 'sandstone',
  },
  {
    id: 'iron_plate',
    label: 'Iron Fortress',
    category: 'wall',
    swatch: '#475569',
    baseColor: 0x90959c,
    trimColor: 0x262b33,
    roughness: 0.65,
    metalness: 0.82,
    bumpScale: 0.04,
    pbrSet: { id: 'rusty_metal', normalScale: 1.35, aoMapIntensity: 1.1, pomScale: 0.015 },
    pattern: 'iron_plate',
  },
  {
    id: 'hedge',
    label: 'Hedge / Brambles',
    category: 'wall',
    swatch: '#15803d',
    baseColor: 0x708564,
    trimColor: 0x164024,
    roughness: 0.96,
    metalness: 0.0,
    bumpScale: 0.08,
    pbrSet: { id: 'castle_brick_01', normalScale: 1.4, aoMapIntensity: 1.2, pomScale: 0.02 },
    pattern: 'hedge',
  },
  {
    id: 'dungeon_stone',
    label: 'Dungeon Masonry',
    category: 'wall',
    swatch: '#52525b',
    baseColor: 0xa6a39d,
    trimColor: 0x2e2e33,
    roughness: 0.92,
    metalness: 0.06,
    bumpScale: 0.05,
    pbrSet: { id: 'stone_block_wall', normalScale: 1.5, aoMapIntensity: 1.2, pomScale: 0.025 },
    textureUrl: '/assets/dungeon3d/wall_dungeon_stone.jpg',
    pattern: 'stone_brick',
  },
  {
    id: 'runic_stone',
    label: 'Runic Stone',
    category: 'wall',
    swatch: '#0ea5e9',
    baseColor: 0x96aec4,
    trimColor: 0x2a3545,
    roughness: 0.84,
    metalness: 0.14,
    bumpScale: 0.05,
    pbrSet: { id: 'stone_block_wall', normalScale: 1.4, aoMapIntensity: 1.15, pomScale: 0.022 },
    textureUrl: '/assets/dungeon3d/stone_runic.jpg',
    pattern: 'lunar_rune',
  },
  {
    id: 'mossy_cobble',
    label: 'Mossy Cobble',
    category: 'wall',
    swatch: '#65a30d',
    baseColor: 0xa4ae99,
    trimColor: 0x2b3b1a,
    roughness: 0.94,
    metalness: 0.04,
    bumpScale: 0.055,
    pbrSet: { id: 'castle_brick_01', normalScale: 1.5, aoMapIntensity: 1.2, pomScale: 0.025 },
    textureUrl: '/assets/dungeon3d/stone_mossy_cobble.jpg',
    pattern: 'mossy_brick',
  },
  {
    id: 'volcanic_rock',
    label: 'Volcanic Basalt',
    category: 'wall',
    swatch: '#27272a',
    baseColor: 0x625f64,
    trimColor: 0x18181b,
    roughness: 0.94,
    metalness: 0.08,
    bumpScale: 0.075,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.65, aoMapIntensity: 1.25, pomScale: 0.028 },
    textureUrl: '/assets/dungeon3d/stone_volcanic_rock.jpg',
    pattern: 'cavern_rock',
  },
  {
    id: 'weathered_wood',
    label: 'Weathered Planks',
    category: 'wall',
    swatch: '#78350f',
    baseColor: 0x967c66,
    trimColor: 0x361c0c,
    roughness: 0.88,
    metalness: 0.04,
    bumpScale: 0.04,
    pbrSet: { id: 'wood_planks', normalScale: 1.4, aoMapIntensity: 1.15, pomScale: 0.02 },
    textureUrl: '/assets/dungeon3d/wood_weathered_planks.jpg',
    pattern: 'timber_plaster',
  },
  {
    id: 'tomb_mossy_masonry',
    label: 'Tomb Carved Masonry',
    category: 'wall',
    swatch: '#8c7a4b',
    baseColor: 0xf5f2ea,
    trimColor: 0x3b3522,
    roughness: 0.85,
    metalness: 0.04,
    bumpScale: 0.06,
    pbrSet: { id: 'tomb_mossy_masonry', normalScale: 1.55, aoMapIntensity: 0.68, pomScale: 0.026 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_ribbed_wall',
    label: 'Tomb Ribbed Relief',
    category: 'wall',
    swatch: '#6b7556',
    baseColor: 0xf2f4ec,
    trimColor: 0x2e3626,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.075,
    pbrSet: { id: 'tomb_ribbed_wall', normalScale: 1.7, aoMapIntensity: 0.72, pomScale: 0.03 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_blue_crypt',
    label: 'Tomb Blue Crypt',
    category: 'wall',
    swatch: '#475569',
    baseColor: 0xeaf0f8,
    trimColor: 0x1e293b,
    roughness: 0.86,
    metalness: 0.05,
    bumpScale: 0.07,
    pbrSet: { id: 'tomb_blue_crypt', normalScale: 1.6, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'cavern_rock',
  },
  {
    id: 'tomb_crimson_cavern',
    label: 'Tomb Crimson Cavern',
    category: 'wall',
    swatch: '#7f1d1d',
    baseColor: 0xf5e8e8,
    trimColor: 0x3b1313,
    roughness: 0.88,
    metalness: 0.06,
    bumpScale: 0.08,
    pbrSet: { id: 'tomb_crimson_cavern', normalScale: 1.65, aoMapIntensity: 0.72, pomScale: 0.028 },
    pattern: 'cavern_rock',
  },
  {
    id: 'tomb_purple_alcove',
    label: 'Tomb Purple Alcove',
    category: 'wall',
    swatch: '#6b4c7a',
    baseColor: 0xf4eef8,
    trimColor: 0x2e1f38,
    roughness: 0.84,
    metalness: 0.06,
    bumpScale: 0.06,
    pbrSet: { id: 'tomb_purple_alcove', normalScale: 1.55, aoMapIntensity: 0.68, pomScale: 0.024 },
    pattern: 'stone_brick',
  },
  {
    id: 'tomb_serpent_stone',
    label: 'Tomb Serpent Stone',
    category: 'wall',
    swatch: '#3f6212',
    baseColor: 0xedf4ea,
    trimColor: 0x1a2e16,
    roughness: 0.86,
    metalness: 0.05,
    bumpScale: 0.065,
    pbrSet: { id: 'tomb_serpent_stone', normalScale: 1.6, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_chasm_masonry',
    label: 'Tomb Chasm Masonry',
    category: 'wall',
    swatch: '#44403c',
    baseColor: 0xf2eee8,
    trimColor: 0x231f1c,
    roughness: 0.88,
    metalness: 0.04,
    bumpScale: 0.068,
    pbrSet: { id: 'tomb_chasm_masonry', normalScale: 1.6, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'stone_brick',
  },
  {
    id: 'tomb_portal_overgrown',
    label: 'Tomb Overgrown Portal',
    category: 'wall',
    swatch: '#4d7c0f',
    baseColor: 0xf0f4e8,
    trimColor: 0x243316,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.075,
    pbrSet: { id: 'tomb_portal_overgrown', normalScale: 1.65, aoMapIntensity: 0.72, pomScale: 0.028 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_prism_temple',
    label: 'Tomb Prism Sandstone',
    category: 'wall',
    swatch: '#b48a4e',
    baseColor: 0xf8f2e4,
    trimColor: 0x453219,
    roughness: 0.84,
    metalness: 0.05,
    bumpScale: 0.062,
    pbrSet: { id: 'tomb_prism_temple', normalScale: 1.55, aoMapIntensity: 0.68, pomScale: 0.024 },
    pattern: 'sandstone',
  },
  {
    id: 'tomb_bone_crypt_wall',
    label: 'Tomb Bone Crypt Ashlar',
    category: 'wall',
    swatch: '#78716c',
    baseColor: 0xf4f2ec,
    trimColor: 0x33302c,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.06,
    pbrSet: { id: 'tomb_bone_crypt_wall', normalScale: 1.55, aoMapIntensity: 0.68, pomScale: 0.024 },
    pattern: 'stone_brick',
  },
  {
    id: 'tomb_acid_chasm_wall',
    label: 'Tomb Acid Chasm Buttress',
    category: 'wall',
    swatch: '#365314',
    baseColor: 0xecf4e8,
    trimColor: 0x1a2815,
    roughness: 0.87,
    metalness: 0.05,
    bumpScale: 0.08,
    pbrSet: { id: 'tomb_acid_chasm_wall', normalScale: 1.72, aoMapIntensity: 0.74, pomScale: 0.03 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_crystal_octagon_wall',
    label: 'Tomb Crystal Octagon',
    category: 'wall',
    swatch: '#475569',
    baseColor: 0xf0f4f8,
    trimColor: 0x1f2530,
    roughness: 0.82,
    metalness: 0.12,
    bumpScale: 0.065,
    pbrSet: { id: 'tomb_crystal_octagon_wall', normalScale: 1.6, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'stone_brick',
  },
  {
    id: 'tomb_entrance_moss',
    label: 'Tomb Entrance Moss',
    category: 'wall',
    swatch: '#3f6212',
    baseColor: 0xedf4e8,
    trimColor: 0x1d2b15,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.072,
    pbrSet: { id: 'tomb_entrance_moss', normalScale: 1.62, aoMapIntensity: 0.72, pomScale: 0.027 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_brazier_ashlar',
    label: 'Tomb Brazier Ashlar',
    category: 'wall',
    swatch: '#a16207',
    baseColor: 0xf7f0e2,
    trimColor: 0x3b2812,
    roughness: 0.84,
    metalness: 0.05,
    bumpScale: 0.058,
    pbrSet: { id: 'tomb_brazier_ashlar', normalScale: 1.52, aoMapIntensity: 0.68, pomScale: 0.024 },
    pattern: 'sandstone',
  },
  {
    id: 'tomb_green_sanctum_wall',
    label: 'Tomb Green Sanctum Relief',
    category: 'wall',
    swatch: '#4d7c0f',
    baseColor: 0xf0f4e6,
    trimColor: 0x263319,
    roughness: 0.86,
    metalness: 0.05,
    bumpScale: 0.07,
    pbrSet: { id: 'tomb_green_sanctum_wall', normalScale: 1.65, aoMapIntensity: 0.72, pomScale: 0.028 },
    pattern: 'mossy_brick',
  },
  {
    id: 'tomb_cavern_timber',
    label: 'Tomb Cavern & Timber',
    category: 'wall',
    swatch: '#57534e',
    baseColor: 0xf0ebe4,
    trimColor: 0x26211c,
    roughness: 0.88,
    metalness: 0.04,
    bumpScale: 0.078,
    pbrSet: { id: 'tomb_cavern_timber', normalScale: 1.68, aoMapIntensity: 0.72, pomScale: 0.028 },
    pattern: 'cavern_rock',
  },
  {
    id: 'tomb_library_wall',
    label: 'Tomb Library Shelves',
    category: 'wall',
    swatch: '#92400e',
    baseColor: 0xf6eee0,
    trimColor: 0x3b2314,
    roughness: 0.84,
    metalness: 0.05,
    bumpScale: 0.062,
    pbrSet: { id: 'tomb_library_wall', normalScale: 1.55, aoMapIntensity: 0.68, pomScale: 0.024 },
    pattern: 'timber_plaster',
  },
  {
    id: 'tomb_vortex_wall',
    label: 'Tomb Vortex Obsidian',
    category: 'wall',
    swatch: '#581c87',
    baseColor: 0xeee8f6,
    trimColor: 0x221433,
    roughness: 0.82,
    metalness: 0.14,
    bumpScale: 0.065,
    pbrSet: { id: 'tomb_vortex_wall', normalScale: 1.6, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'obsidian',
  },
  {
    id: 'tomb_arcane_lab_wall',
    label: 'Tomb Arcane Laboratory',
    category: 'wall',
    swatch: '#991b1b',
    baseColor: 0xf4e8e6,
    trimColor: 0x361614,
    roughness: 0.85,
    metalness: 0.1,
    bumpScale: 0.068,
    pbrSet: { id: 'tomb_arcane_lab_wall', normalScale: 1.62, aoMapIntensity: 0.7, pomScale: 0.026 },
    pattern: 'stone_brick',
  },
  {
    id: 'tomb_rerak_crypt_wall',
    label: 'Rerak Royal Crypt',
    category: 'wall',
    swatch: '#854d0e',
    baseColor: 0xf6f2e2,
    trimColor: 0x2e2a16,
    roughness: 0.84,
    metalness: 0.08,
    bumpScale: 0.072,
    pbrSet: { id: 'tomb_rerak_crypt_wall', normalScale: 1.65, aoMapIntensity: 0.7, pomScale: 0.028 },
    pattern: 'mossy_brick',
  },
];

export const DOOR_MATERIALS: DungeonMaterialDef[] = [
  {
    id: 'door_bone_moon',
    label: 'Carved Bone / Moon',
    category: 'door',
    swatch: '#e7e5e4',
    baseColor: 0xb8b2a8,
    roughness: 0.72,
    metalness: 0.16,
    bumpScale: 0.035,
    pbrSet: { id: 'medieval_blocks_06', normalScale: 1.25, aoMapIntensity: 1.1 },
    pattern: 'bone_door',
  },
  {
    id: 'door_oak',
    label: 'Ironbound Oak',
    category: 'door',
    swatch: '#92400e',
    baseColor: 0x8f7259,
    roughness: 0.84,
    metalness: 0.12,
    bumpScale: 0.035,
    pbrSet: { id: 'wood_planks', normalScale: 1.4, aoMapIntensity: 1.15 },
    pattern: 'wood_door',
  },
  {
    id: 'door_iron',
    label: 'Heavy Iron',
    category: 'door',
    swatch: '#475569',
    baseColor: 0x8b9098,
    roughness: 0.58,
    metalness: 0.82,
    bumpScale: 0.04,
    pbrSet: { id: 'rusty_metal', normalScale: 1.35, aoMapIntensity: 1.15 },
    pattern: 'iron_door',
  },
  {
    id: 'door_portcullis',
    label: 'Iron Portcullis',
    category: 'door',
    swatch: '#1e293b',
    baseColor: 0x2d3540,
    roughness: 0.48,
    metalness: 0.85,
    bumpScale: 0.02,
    pattern: 'portcullis',
  },
  {
    id: 'door_gold',
    label: 'Ornate Temple',
    category: 'door',
    swatch: '#eab308',
    baseColor: 0xb89238,
    roughness: 0.42,
    metalness: 0.78,
    bumpScale: 0.03,
    pbrSet: { id: 'rusty_metal', normalScale: 1.2, aoMapIntensity: 1.1 },
    pattern: 'gold_door',
  },
  {
    id: 'door_arcane',
    label: 'Arcane Barrier',
    category: 'door',
    swatch: '#38bdf8',
    baseColor: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.1,
    bumpScale: 0.01,
    emissive: 0x0284c7,
    emissiveIntensity: 1.45,
    transparent: true,
    opacity: 0.55,
    pattern: 'arcane',
  },
  {
    id: 'door_stone',
    label: 'Stone Slab',
    category: 'door',
    swatch: '#64748b',
    baseColor: 0xa6a39d,
    roughness: 0.92,
    metalness: 0.06,
    bumpScale: 0.045,
    pbrSet: { id: 'stone_block_wall', normalScale: 1.45, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/wall_stone.jpg',
    pattern: 'stone_brick',
  },
  {
    id: 'door_weathered_wood',
    label: 'Weathered Planks',
    category: 'door',
    swatch: '#78350f',
    baseColor: 0x8f755e,
    roughness: 0.86,
    metalness: 0.06,
    bumpScale: 0.04,
    pbrSet: { id: 'wood_planks', normalScale: 1.4, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/wood_weathered_planks.jpg',
    pattern: 'wood_door',
  },
];

export const PILLAR_MATERIALS: DungeonMaterialDef[] = [
  {
    id: 'pillar_stone',
    label: 'Carved Stone',
    category: 'pillar',
    swatch: '#64748b',
    baseColor: 0xb0aca4,
    roughness: 0.9,
    metalness: 0.06,
    bumpScale: 0.04,
    pbrSet: { id: 'medieval_blocks_06', normalScale: 1.4, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/wall_stone.jpg',
    pattern: 'stone_brick',
  },
  {
    id: 'pillar_tomb_beveled',
    label: 'Tomb Mossy Sandstone',
    category: 'pillar',
    swatch: '#9a8450',
    baseColor: 0xf6f0e2,
    roughness: 0.84,
    metalness: 0.04,
    bumpScale: 0.055,
    pbrSet: { id: 'tomb_beveled_pillar', normalScale: 1.48, aoMapIntensity: 0.68, pomScale: 0.022 },
    pattern: 'sandstone',
  },
  {
    id: 'pillar_marble',
    label: 'Fluted Marble',
    category: 'pillar',
    swatch: '#e2e8f0',
    baseColor: 0xaab4c0,
    roughness: 0.52,
    metalness: 0.1,
    bumpScale: 0.03,
    pbrSet: { id: 'castle_wall_slates', normalScale: 1.2, aoMapIntensity: 1.05 },
    pattern: 'fluted_marble',
  },
  {
    id: 'pillar_timber',
    label: 'Timber Beam',
    category: 'pillar',
    swatch: '#78350f',
    baseColor: 0x8f7259,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.035,
    pbrSet: { id: 'wood_planks', normalScale: 1.35, aoMapIntensity: 1.15 },
    pattern: 'timber_beam',
  },
  {
    id: 'pillar_cavern',
    label: 'Stalagmite',
    category: 'pillar',
    swatch: '#57534e',
    baseColor: 0x8a847d,
    roughness: 0.96,
    metalness: 0.04,
    bumpScale: 0.09,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.6, aoMapIntensity: 1.2 },
    pattern: 'cavern_rock',
  },
  {
    id: 'pillar_iron',
    label: 'Iron Column',
    category: 'pillar',
    swatch: '#334155',
    baseColor: 0x8b9098,
    roughness: 0.58,
    metalness: 0.82,
    bumpScale: 0.04,
    pbrSet: { id: 'rusty_metal', normalScale: 1.35, aoMapIntensity: 1.15 },
    pattern: 'iron_plate',
  },
  {
    id: 'pillar_dungeon_stone',
    label: 'Dungeon Masonry',
    category: 'pillar',
    swatch: '#52525b',
    baseColor: 0xa6a39d,
    roughness: 0.92,
    metalness: 0.06,
    bumpScale: 0.045,
    pbrSet: { id: 'stone_block_wall', normalScale: 1.45, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/wall_dungeon_stone.jpg',
    pattern: 'stone_brick',
  },
  {
    id: 'pillar_runic',
    label: 'Runic Column',
    category: 'pillar',
    swatch: '#0ea5e9',
    baseColor: 0x96aec4,
    roughness: 0.82,
    metalness: 0.14,
    bumpScale: 0.045,
    pbrSet: { id: 'stone_block_wall', normalScale: 1.35, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/stone_runic.jpg',
    pattern: 'lunar_rune',
  },
  {
    id: 'pillar_mossy',
    label: 'Mossy Stone',
    category: 'pillar',
    swatch: '#65a30d',
    baseColor: 0xa4ae99,
    roughness: 0.94,
    metalness: 0.04,
    bumpScale: 0.05,
    pbrSet: { id: 'castle_brick_01', normalScale: 1.45, aoMapIntensity: 1.2 },
    textureUrl: '/assets/dungeon3d/stone_mossy_cobble.jpg',
    pattern: 'mossy_brick',
  },
  {
    id: 'pillar_volcanic',
    label: 'Volcanic Basalt',
    category: 'pillar',
    swatch: '#27272a',
    baseColor: 0x625f64,
    roughness: 0.94,
    metalness: 0.08,
    bumpScale: 0.07,
    pbrSet: { id: 'rock_wall_04', normalScale: 1.6, aoMapIntensity: 1.2 },
    textureUrl: '/assets/dungeon3d/stone_volcanic_rock.jpg',
    pattern: 'cavern_rock',
  },
  {
    id: 'pillar_weathered_wood',
    label: 'Weathered Timber',
    category: 'pillar',
    swatch: '#78350f',
    baseColor: 0x8f755e,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.04,
    pbrSet: { id: 'wood_planks', normalScale: 1.4, aoMapIntensity: 1.15 },
    textureUrl: '/assets/dungeon3d/wood_weathered_planks.jpg',
    pattern: 'timber_beam',
  },
];

export const ALL_MATERIALS: DungeonMaterialDef[] = [
  ...WALL_MATERIALS,
  ...DOOR_MATERIALS,
  ...PILLAR_MATERIALS,
];

export function getMaterialDef(id?: string): DungeonMaterialDef {
  return ALL_MATERIALS.find((m) => m.id === id) || WALL_MATERIALS[0];
}

const baseTextureCache = new Map<string, THREE.Texture>();
const scaledTextureCache = new Map<string, THREE.Texture>();
const aiVariantUrls = new Map<string, string[]>();

export function registerAiWallVariants(materialId: string, urls: string[]): void {
  if (urls.length === 0) return;
  aiVariantUrls.set(materialId, urls);
  for (const key of Array.from(baseTextureCache.keys())) {
    if (key.startsWith(`${materialId}_v`)) {
      baseTextureCache.get(key)?.dispose();
      baseTextureCache.delete(key);
    }
  }
  for (const key of Array.from(scaledTextureCache.keys())) {
    if (key.startsWith(`${materialId}_v`)) {
      scaledTextureCache.get(key)?.dispose();
      scaledTextureCache.delete(key);
    }
  }
}

export function clearAiWallVariants(): void {
  aiVariantUrls.clear();
}

function createProceduralCanvasTexture(
  pattern: DungeonMaterialDef['pattern'],
  variant = 0
): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deterministic pseudo-random helper seeded per variant so v0/v1/v2 are distinct
  let seed = 1337 + variant * 7919;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (pattern === 'timber_plaster') {
    ctx.fillStyle = '#d6c7b2';
    ctx.fillRect(0, 0, size, size);
    // Subtle plaster grain
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(rnd() * size, rnd() * size, 3, 3);
    }
    // Dark oak timber frame & cross-beams
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, size, 24);
    ctx.fillRect(0, size - 24, size, 24);
    ctx.fillRect(0, 0, 22, size);
    ctx.fillRect(size - 22, 0, 22, size);
    ctx.fillRect(size / 2 - 10, 0, 20, size);
    ctx.strokeStyle = '#3b2313';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  } else if (pattern === 'mossy_brick' || pattern === 'sandstone' || pattern === 'stone_brick') {
    const bg = pattern === 'sandstone' ? '#785026' : '#1e293b';
    const baseHue = pattern === 'sandstone' ? [196, 138, 72] : [92, 102, 114];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const shade = (rnd() - 0.5) * 24;
        ctx.fillStyle = `rgb(${baseHue[0] + shade}, ${baseHue[1] + shade}, ${baseHue[2] + shade})`;
        ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
        if (pattern === 'mossy_brick' && rnd() > 0.45) {
          ctx.fillStyle = 'rgba(77, 124, 15, 0.55)';
          ctx.beginPath();
          ctx.arc(c * cw + offset + rnd() * cw, r * rh + rnd() * rh, 14 + rnd() * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (pattern === 'crypt_marble') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(rnd() * size, rnd() * size);
      ctx.bezierCurveTo(rnd() * size, rnd() * size, rnd() * size, rnd() * size, rnd() * size, rnd() * size);
      ctx.stroke();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  } else if (pattern === 'cavern_rock' || pattern === 'obsidian') {
    ctx.fillStyle = pattern === 'obsidian' ? '#141418' : '#44403c';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = 10 + rnd() * 26;
      ctx.fillStyle =
        pattern === 'obsidian'
          ? rnd() > 0.85
            ? 'rgba(234, 88, 12, 0.28)'
            : `rgba(39, 39, 42, ${0.2 + rnd() * 0.4})`
          : rnd() > 0.5
            ? 'rgba(120, 113, 108, 0.35)'
            : 'rgba(28, 25, 23, 0.4)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'iron_plate' || pattern === 'iron_door') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);
    if (pattern === 'iron_door') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, size * 0.2, size, 16);
      ctx.fillRect(0, size * 0.75, size, 16);
    }
    // Rivets
    ctx.fillStyle = '#94a3b8';
    for (let x = 20; x < size; x += 48) {
      for (let y = 20; y < size; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'hedge') {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rnd() > 0.5 ? '#166534' : '#22c55e';
      ctx.globalAlpha = 0.35 + rnd() * 0.35;
      ctx.beginPath();
      ctx.arc(rnd() * size, rnd() * size, 8 + rnd() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'wood_door' || pattern === 'timber_beam') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#6b2f0e' : '#854d0e';
      ctx.fillRect(x + 1, 0, 30, size);
    }
    if (pattern === 'wood_door') {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(0, size * 0.22, size, 18);
      ctx.fillRect(0, size * 0.72, size, 18);
    }
  } else if (pattern === 'gold_door') {
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, size - 56, size - 56);
  } else if (pattern === 'moonstone_slate' || pattern === 'lunar_rune' || pattern === 'crimson_sanctum') {
    ctx.fillStyle = '#141821';
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const shade = (rnd() - 0.5) * 18;
        const baseR = pattern === 'crimson_sanctum' ? 54 : 52;
        const baseG = pattern === 'crimson_sanctum' ? 40 : 62;
        const baseB = pattern === 'crimson_sanctum' ? 56 : 78;
        ctx.fillStyle = `rgb(${baseR + shade}, ${baseG + shade}, ${baseB + shade})`;
        ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
        // Subtle silver-blue bevel highlight on top edge
        ctx.fillStyle =
          pattern === 'crimson_sanctum'
            ? 'rgba(244, 63, 94, 0.14)'
            : 'rgba(148, 163, 184, 0.18)';
        ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, 3);
      }
    }
    if (pattern === 'lunar_rune') {
      // Etched pale-cyan crescent moon & glyph band
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 34, 0.4, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size / 2 + 11, size / 2 - 4, 28, 0.6, Math.PI * 1.45);
      ctx.stroke();
    } else if (pattern === 'crimson_sanctum') {
      // Subtle Vecna crimson arcane sigil veins
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(20, size * 0.5);
      ctx.lineTo(size * 0.38, size * 0.38);
      ctx.lineTo(size * 0.5, size * 0.65);
      ctx.lineTo(size * 0.72, size * 0.42);
      ctx.lineTo(size - 20, size * 0.5);
      ctx.stroke();
    }
  } else if (pattern === 'canyon_cliff') {
    ctx.fillStyle = '#443c35';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 65; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const w = 22 + rnd() * 44;
      const h = 14 + rnd() * 26;
      const shade = (rnd() - 0.5) * 32;
      ctx.fillStyle = `rgb(${112 + shade}, ${98 + shade}, ${84 + shade})`;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }
  } else if (pattern === 'bone_door') {
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, size - 20, size - 20);
    // Tarnished brass straps & lunar ring
    ctx.fillStyle = '#a16207';
    ctx.fillRect(0, size * 0.2, size, 16);
    ctx.fillRect(0, size * 0.74, size, 16);
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 26, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pattern === 'fluted_marble') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? 'rgba(148, 163, 184, 0.35)' : 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(x, 0, 12, size);
    }
  } else {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface PbrTextureBundle {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  /** Packed ARM texture: R = AO, G = Roughness, B = Metalness */
  armMap: THREE.Texture | null;
  /** Grayscale displacement/height map for Parallax Occlusion Mapping */
  dispMap: THREE.Texture | null;
  normalScale: number;
  aoMapIntensity: number;
  pomScale: number;
}

const pbrBaseCache = new Map<string, THREE.Texture>();
const pbrScaledCache = new Map<string, THREE.Texture>();
const sharedTexLoader = new THREE.TextureLoader();

let globalMaxAnisotropy = 8;

export function setMaterialMaxAnisotropy(maxAniso: number): void {
  globalMaxAnisotropy = Math.max(1, Math.min(16, Math.round(maxAniso || 8)));
}

function loadCachedPbrChannel(
  url: string,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  offsetX = 0,
  offsetY = 0
): THREE.Texture {
  let base = pbrBaseCache.get(url);
  if (!base) {
    base = sharedTexLoader.load(resolve3DAssetUrl(url));
    base.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    base.wrapS = THREE.RepeatWrapping;
    base.wrapT = THREE.RepeatWrapping;
    base.anisotropy = globalMaxAnisotropy;
    pbrBaseCache.set(url, base);
  }

  const rx = Math.max(0.25, Math.round(repeatX * 4) / 4);
  const ry = Math.max(0.25, Math.round(repeatY * 4) / 4);
  const ox = Math.round(offsetX * 100) / 100;
  const oy = Math.round(offsetY * 100) / 100;

  if (rx === 1 && ry === 1 && ox === 0 && oy === 0) {
    return base;
  }

  const key = `${url}_${rx}x${ry}_${ox}_${oy}`;
  let scaled = pbrScaledCache.get(key);
  if (!scaled) {
    scaled = base.clone();
    scaled.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    scaled.wrapS = THREE.RepeatWrapping;
    scaled.wrapT = THREE.RepeatWrapping;
    scaled.repeat.set(rx, ry);
    scaled.offset.set(ox, oy);
    scaled.anisotropy = globalMaxAnisotropy;
    scaled.needsUpdate = true;
    pbrScaledCache.set(key, scaled);
  }
  return scaled;
}

const VARIANT_UV_OFFSETS: Array<[number, number]> = [
  [0, 0],
  [0.37, 0.19],
  [0.71, 0.53],
];

/**
 * Returns full 2K CC0 PBR maps (Albedo, OpenGL Normal, packed ARM, Displacement)
 * for a DungeonMaterialDef, respecting AI-generated overrides when registered.
 */
export function getMaterialPbrBundle(
  def: DungeonMaterialDef,
  repeatX = 1,
  repeatY = 1,
  variant = 0
): PbrTextureBundle {
  if (typeof window === 'undefined' || def.pattern === 'portcullis' || def.pattern === 'arcane') {
    return {
      map: null,
      normalMap: null,
      armMap: null,
      dispMap: null,
      normalScale: 1.0,
      aoMapIntensity: 1.0,
      pomScale: 0,
    };
  }

  const v = ((variant % 3) + 3) % 3;
  const [ox, oy] = VARIANT_UV_OFFSETS[v];
  const aiUrls = aiVariantUrls.get(def.id);
  const aiUrl = aiUrls && aiUrls.length > 0 ? aiUrls[v % aiUrls.length] : undefined;

  if (def.pbrSet) {
    const baseDir = `/assets/dungeon3d/pbr/${def.pbrSet.id}`;
    const diffUrl = aiUrl || `${baseDir}/diff.jpg`;
    return {
      map: loadCachedPbrChannel(diffUrl, true, repeatX, repeatY, aiUrl ? 0 : ox, aiUrl ? 0 : oy),
      normalMap: loadCachedPbrChannel(`${baseDir}/nor_gl.jpg`, false, repeatX, repeatY, ox, oy),
      armMap: loadCachedPbrChannel(`${baseDir}/arm.jpg`, false, repeatX, repeatY, ox, oy),
      dispMap: loadCachedPbrChannel(`${baseDir}/disp.jpg`, false, repeatX, repeatY, ox, oy),
      normalScale: def.pbrSet.normalScale ?? 1.4,
      aoMapIntensity: def.pbrSet.aoMapIntensity ?? 1.15,
      pomScale: def.pbrSet.pomScale ?? 0.022,
    };
  }

  return {
    map: getMaterialTexture(def, repeatX, repeatY, variant),
    normalMap: null,
    armMap: null,
    dispMap: null,
    normalScale: 1.0,
    aoMapIntensity: 1.0,
    pomScale: 0,
  };
}

const FLOOR_PBR_MAP: Record<string, PbrSetConfig> = {
  stone: { id: 'cobblestone_04', normalScale: 1.45, aoMapIntensity: 1.2, pomScale: 0.02 },
  crypt: { id: 'patterned_cobblestone', normalScale: 1.5, aoMapIntensity: 1.2, pomScale: 0.022 },
  wood: { id: 'wood_planks', normalScale: 1.35, aoMapIntensity: 1.15, pomScale: 0.018 },
};

/**
 * Returns full 2K CC0 PBR maps for dungeon floor tiles (stone, crypt, wood).
 */
export function getFloorPbrBundle(
  tileId: string,
  repeatX = 1,
  repeatY = 1
): PbrTextureBundle | null {
  if (typeof window === 'undefined') return null;
  const cfg = FLOOR_PBR_MAP[tileId];
  if (!cfg) return null;
  const baseDir = `/assets/dungeon3d/pbr/${cfg.id}`;
  return {
    map: loadCachedPbrChannel(`${baseDir}/diff.jpg`, true, repeatX, repeatY, 0, 0),
    normalMap: loadCachedPbrChannel(`${baseDir}/nor_gl.jpg`, false, repeatX, repeatY, 0, 0),
    armMap: loadCachedPbrChannel(`${baseDir}/arm.jpg`, false, repeatX, repeatY, 0, 0),
    dispMap: loadCachedPbrChannel(`${baseDir}/disp.jpg`, false, repeatX, repeatY, 0, 0),
    normalScale: cfg.normalScale ?? 1.4,
    aoMapIntensity: cfg.aoMapIntensity ?? 1.15,
    pomScale: cfg.pomScale ?? 0.02,
  };
}

export function getMaterialTexture(
  def: DungeonMaterialDef,
  repeatX = 1,
  repeatY = 1,
  variant = 0
): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  if (def.pattern === 'portcullis' || def.pattern === 'arcane') return null;

  const v = ((variant % 3) + 3) % 3;
  const aiUrls = aiVariantUrls.get(def.id);
  const aiUrl = aiUrls && aiUrls.length > 0 ? aiUrls[v % aiUrls.length] : undefined;

  if (aiUrl) {
    return loadCachedPbrChannel(aiUrl, true, repeatX, repeatY, 0, 0);
  }
  if (def.pbrSet) {
    const [ox, oy] = VARIANT_UV_OFFSETS[v];
    return loadCachedPbrChannel(
      `/assets/dungeon3d/pbr/${def.pbrSet.id}/diff.jpg`,
      true,
      repeatX,
      repeatY,
      ox,
      oy
    );
  }
  if (def.textureUrl) {
    const [ox, oy] = VARIANT_UV_OFFSETS[v];
    return loadCachedPbrChannel(def.textureUrl, true, repeatX, repeatY, ox, oy);
  }

  const baseKey = `${def.id}_v${v}`;
  let base = baseTextureCache.get(baseKey);
  if (!base) {
    base = createProceduralCanvasTexture(def.pattern, v);
    base.anisotropy = globalMaxAnisotropy;
    baseTextureCache.set(baseKey, base);
  }

  const rx = Math.max(1, Math.round(repeatX));
  const ry = Math.max(1, Math.round(repeatY));
  if (rx === 1 && ry === 1) return base;

  const key = `${baseKey}_${rx}x${ry}`;
  let scaled = scaledTextureCache.get(key);
  if (!scaled) {
    scaled = base.clone();
    scaled.wrapS = THREE.RepeatWrapping;
    scaled.wrapT = THREE.RepeatWrapping;
    scaled.repeat.set(rx, ry);
    scaled.anisotropy = globalMaxAnisotropy;
    scaled.needsUpdate = true;
    scaledTextureCache.set(key, scaled);
  }
  return scaled;
}
