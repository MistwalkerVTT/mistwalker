import { DOOR_MATERIALS, WALL_MATERIALS } from '../materialCatalog';
import { DUNGEON_PACK_PROPS, type DungeonPackPropType, type PropType } from '../props3d';
import { VFX_RECIPES_3D } from '../vfx3d/vfxCharacterCatalog';
import { JB2A_2D_SPELL_BRIDGE } from '../vfx3d/jb2aSpellBridge3D';
import { BUILTIN_MINIS_3D, type BuiltInMini3DEntry } from '../../../data/models3dManifest';
import {
  MISTWALKER_2D_TOKEN_STANDEES,
  type Token2DStandeeEntry,
} from '../../../data/tokens2dCatalog';
import type { WallForgeLibraryEntry } from '../wallForge/wallForgeTypes';

export type AssetDatabaseCategory = 'walls' | 'objects' | 'effects' | 'tokens';

export interface AssetDatabaseItem {
  id: string;
  category: AssetDatabaseCategory;
  subCategory: string;
  label: string;
  description: string;
  tags: string[];
  /** Direct image thumbnail URL (PBR diffuse, Nano Banana concept, etc.) if available. */
  thumbnailUrl?: string;
  /** GLB model URL for lazy offscreen 3D studio thumbnail rendering. */
  glbUrl?: string;
  /** Primary & secondary swatch colors for procedural/effect preview cards. */
  primaryColor?: string;
  secondaryColor?: string;
  /** Concrete payload used when the user selects/places this item in the 3D Map Maker. */
  payload:
    | { kind: 'wall_material'; materialId: string; isDoor: boolean }
    | { kind: 'forged_wall'; entry: WallForgeLibraryEntry }
    | { kind: 'prop'; propType: PropType; footprintSquares?: number }
    | { kind: 'vfx_spell'; recipeId: string; defaultSizeFt: number; videoUrl?: string; isPersistent?: boolean }
    | { kind: 'env_effect'; envType: 'water' | 'lava' | 'arcane' | 'mist' | 'torch' | 'green_brazier' }
    | { kind: 'token_mini'; mini: BuiltInMini3DEntry }
    | { kind: 'token_standee_2d'; standee: Token2DStandeeEntry };
}

function classifyPropSubCategory(key: string): string {
  if (/tree|fern|bush|moss|root|stump|branch|cliff|cave|crag|boulder|rock/.test(key)) {
    return 'Nature & Cliffs';
  }
  if (/tavern|barrel|keg|crate|table|chair|armchair|bed|cabinet|mirror|chandelier|candelabra|goblet|chess|banquet|bookshelf|tome|alchemy|lantern/.test(key)) {
    return 'Tavern & Gothic';
  }
  if (/trap|grate|fire_pit|torch|brazier|summoning|sphere|grave/.test(key)) {
    return 'Lighting & Traps';
  }
  if (/great_blue|emerald_wave|triangular_altar|control_obelisk|simulacrum|pirate_ship|mandolin|flute|horn|bagpipes|lute/.test(key)) {
    return 'Campaign Setpieces';
  }
  return 'Dungeon Props';
}

export function buildAssetDatabase(
  forgedWallLibrary: WallForgeLibraryEntry[] = []
): AssetDatabaseItem[] {
  const items: AssetDatabaseItem[] = [];

  // 1. WALLS: Forged 3D GLB Walls from Wall Forge Library
  for (const entry of forgedWallLibrary) {
    items.push({
      id: `forged_wall_${entry.slug}`,
      category: 'walls',
      subCategory: 'Forged 3D Walls (.GLB)',
      label: entry.title || entry.slug,
      description: `Forged 3D wall (${entry.material || entry.source})`,
      tags: ['forged', 'glb', '3d wall', entry.material || '', ...(entry.features || [])].filter(Boolean),
      thumbnailUrl: entry.conceptImageUrl || entry.sourceStripUrl,
      glbUrl: entry.glbUrl,
      primaryColor: '#d97706',
      payload: { kind: 'forged_wall', entry },
    });
  }

  // 1b. WALLS: PBR Wall Materials
  for (const mat of WALL_MATERIALS) {
    items.push({
      id: `wall_mat_${mat.id}`,
      category: 'walls',
      subCategory: 'Wall Materials (PBR)',
      label: mat.label,
      description: mat.pbrSet ? `2K CC0 PBR (${mat.pbrSet.id})` : `Procedural ${mat.pattern}`,
      tags: ['wall', 'material', mat.id, mat.pattern, mat.pbrSet?.id || ''].filter(Boolean),
      thumbnailUrl: mat.pbrSet
        ? `/assets/dungeon3d/pbr/${mat.pbrSet.id}/diff.jpg`
        : mat.textureUrl,
      primaryColor: mat.swatch,
      payload: { kind: 'wall_material', materialId: mat.id, isDoor: false },
    });
  }

  // 1c. WALLS: Door Materials
  for (const door of DOOR_MATERIALS) {
    items.push({
      id: `door_mat_${door.id}`,
      category: 'walls',
      subCategory: 'Door Materials',
      label: door.label,
      description: `Door style (${door.pattern})`,
      tags: ['door', 'wall', 'portal', door.id, door.pattern],
      thumbnailUrl: door.pbrSet
        ? `/assets/dungeon3d/pbr/${door.pbrSet.id}/diff.jpg`
        : door.textureUrl,
      primaryColor: door.swatch,
      payload: { kind: 'wall_material', materialId: door.id, isDoor: true },
    });
  }

  // 2. OBJECTS: Procedural Core Dungeon Props
  const proceduralProps: Array<{
    type: PropType;
    label: string;
    subCategory: string;
    color: string;
    desc: string;
    tags: string[];
  }> = [
    {
      type: 'torch',
      label: 'Wall Torch Sconce',
      subCategory: 'Lighting & Traps',
      color: '#f59e0b',
      desc: 'Flickering dungeon torch with dynamic warm point light',
      tags: ['torch', 'light', 'fire', 'sconce'],
    },
    {
      type: 'green_brazier',
      label: 'Emerald Flame Brazier',
      subCategory: 'Lighting & Traps',
      color: '#10b981',
      desc: 'Arcane green-flame standing brazier with eerie glow',
      tags: ['brazier', 'green', 'flame', 'light', 'necrotic'],
    },
    {
      type: 'pillar',
      label: 'Stone Pillar',
      subCategory: 'Dungeon Props',
      color: '#64748b',
      desc: 'Architectural carved stone support column',
      tags: ['pillar', 'column', 'stone', 'architecture'],
    },
    {
      type: 'beveled_pillar',
      label: 'Beveled Crypt Column',
      subCategory: 'Dungeon Props',
      color: '#475569',
      desc: 'Octagonal beveled dungeon/temple pillar',
      tags: ['pillar', 'column', 'crypt', 'temple'],
    },
    {
      type: 'prism_altar',
      label: 'Arcane Prism Altar',
      subCategory: 'Dungeon Props',
      color: '#8b5cf6',
      desc: 'Glowing crystalline ritual pedestal',
      tags: ['altar', 'prism', 'arcane', 'crystal'],
    },
    {
      type: 'red_crystal_pedestal',
      label: 'Crimson Crystal Pedestal',
      subCategory: 'Dungeon Props',
      color: '#ef4444',
      desc: 'Infernal red crystal obelisk on stone plinth',
      tags: ['crystal', 'red', 'pedestal', 'infernal'],
    },
    {
      type: 'chest',
      label: 'Ironbound Chest',
      subCategory: 'Dungeon Props',
      color: '#b45309',
      desc: 'Classic wooden & iron dungeon treasure chest',
      tags: ['chest', 'loot', 'treasure'],
    },
  ];

  for (const p of proceduralProps) {
    items.push({
      id: `prop_proc_${p.type}`,
      category: 'objects',
      subCategory: p.subCategory,
      label: p.label,
      description: p.desc,
      tags: p.tags,
      primaryColor: p.color,
      payload: { kind: 'prop', propType: p.type, footprintSquares: 1 },
    });
  }

  // 2b. OBJECTS: Sculpted 3D GLB Props from DUNGEON_PACK_PROPS
  for (const [key, spec] of Object.entries(DUNGEON_PACK_PROPS) as Array<
    [DungeonPackPropType, { label: string; url: string; footprintSquares: number }]
  >) {
    const subCategory = classifyPropSubCategory(key);
    items.push({
      id: `prop_glb_${key}`,
      category: 'objects',
      subCategory,
      label: spec.label,
      description: `3D Sculpted GLB · ${spec.footprintSquares.toFixed(1)} sq footprint`,
      tags: [key.replace(/_/g, ' '), spec.label.toLowerCase(), subCategory.toLowerCase(), 'glb', 'prop'],
      glbUrl: spec.url,
      primaryColor: '#94a3b8',
      payload: { kind: 'prop', propType: key, footprintSquares: spec.footprintSquares },
    });
  }

  // 3. EFFECTS: Persistent Environmental Effects
  const envEffects: Array<{
    id: string;
    envType: 'water' | 'lava' | 'arcane' | 'mist' | 'torch' | 'green_brazier';
    label: string;
    desc: string;
    primary: string;
    secondary: string;
    tags: string[];
  }> = [
    {
      id: 'env_water',
      envType: 'water',
      label: 'Animated Water Plane',
      desc: 'Reflective rippling dungeon water surface across low terrain',
      primary: '#0284c7',
      secondary: '#0f172a',
      tags: ['water', 'river', 'flood', 'surface', 'environment'],
    },
    {
      id: 'env_lava',
      envType: 'lava',
      label: 'Molten Lava Surface',
      desc: 'Glowing animated magma plane with heat shimmer',
      primary: '#ea580c',
      secondary: '#7f1d1d',
      tags: ['lava', 'magma', 'fire', 'hazard', 'environment'],
    },
    {
      id: 'env_arcane',
      envType: 'arcane',
      label: 'Arcane Ether Surface',
      desc: 'Swirling violet astral energy plane',
      primary: '#7c3aed',
      secondary: '#1e1b4b',
      tags: ['arcane', 'magic', 'astral', 'portal', 'environment'],
    },
    {
      id: 'env_mist',
      envType: 'mist',
      label: 'Rolling Ground Mist',
      desc: 'Drifting volumetric dungeon floor fog',
      primary: '#94a3b8',
      secondary: '#1e293b',
      tags: ['mist', 'fog', 'atmosphere', 'spooky', 'environment'],
    },
    {
      id: 'env_torch_flame',
      envType: 'torch',
      label: 'Place Torch Flame',
      desc: 'Click map to place a live flickering fire torch light',
      primary: '#f59e0b',
      secondary: '#9a3412',
      tags: ['torch', 'fire', 'light', 'flame'],
    },
    {
      id: 'env_green_brazier',
      envType: 'green_brazier',
      label: 'Place Necrotic Brazier',
      desc: 'Click map to place a glowing emerald-flame brazier',
      primary: '#10b981',
      secondary: '#064e3b',
      tags: ['brazier', 'green', 'necrotic', 'light', 'flame'],
    },
  ];

  for (const e of envEffects) {
    items.push({
      id: e.id,
      category: 'effects',
      subCategory: 'Environment & Lighting',
      label: e.label,
      description: e.desc,
      tags: e.tags,
      primaryColor: e.primary,
      secondaryColor: e.secondary,
      payload: { kind: 'env_effect', envType: e.envType },
    });
  }

  // 3b. EFFECTS: 3D Spell & Combat VFX from VFX_RECIPES_3D
  const seenSpellKeys = new Set<string>();
  for (const recipe of VFX_RECIPES_3D) {
    seenSpellKeys.add(recipe.id.toLowerCase());
    seenSpellKeys.add(recipe.label.toLowerCase());
    const sub = recipe.archetype
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    items.push({
      id: `vfx_${recipe.id}`,
      category: 'effects',
      subCategory: sub,
      label: recipe.label,
      description: `${sub} · ${recipe.defaultSizeFt || 15} ft radius`,
      tags: [recipe.id, recipe.label.toLowerCase(), recipe.archetype, ...(recipe.aliases || [])],
      primaryColor: recipe.primaryColor,
      secondaryColor: recipe.secondaryColor,
      payload: {
        kind: 'vfx_spell',
        recipeId: recipe.id,
        defaultSizeFt: recipe.defaultSizeFt || 15,
        videoUrl: recipe.videoUrl,
        isPersistent: recipe.isPersistent,
      },
    });
  }

  // 3c. EFFECTS: All remaining MistWalker 2D JB2A Spells & Martial Attacks (100% 2D -> 3D parity)
  for (const jb of JB2A_2D_SPELL_BRIDGE) {
    if (seenSpellKeys.has(jb.id.toLowerCase()) || seenSpellKeys.has(jb.name.toLowerCase())) continue;
    seenSpellKeys.add(jb.id.toLowerCase());
    const schoolLabel = jb.school.charAt(0).toUpperCase() + jb.school.slice(1);
    items.push({
      id: `vfx2d_${jb.id}`,
      category: 'effects',
      subCategory: `2D Spells (${schoolLabel})`,
      label: jb.name,
      description: `${jb.label} · 3D + JB2A Hybrid`,
      tags: [jb.id, jb.name.toLowerCase(), jb.school, jb.paradigm, '2d', 'jb2a', ...jb.tags],
      thumbnailUrl: jb.thumb || undefined,
      primaryColor: jb.color,
      secondaryColor: '#0f172a',
      payload: {
        kind: 'vfx_spell',
        recipeId: jb.id,
        defaultSizeFt: jb.defaultSizeFt || 15,
        videoUrl: jb.webm || undefined,
        isPersistent: jb.isPersistent,
      },
    });
  }

  // 4. TOKENS: 3D Miniatures from BUILTIN_MINIS_3D
  for (const mini of BUILTIN_MINIS_3D) {
    const isBoss = /dragon|tiamat|kraken|vecna|kas|pit fiend|miska|beholder|golem|demon/i.test(
      `${mini.label} ${(mini.aliases || []).join(' ')}`
    );
    const subCategory =
      mini.category === 'hero'
        ? 'Player Heroes'
        : isBoss
          ? 'Bosses & Dragons'
          : mini.category === 'npc'
            ? 'NPCs & Allies'
            : 'Monsters';
    items.push({
      id: `token_${mini.id}`,
      category: 'tokens',
      subCategory,
      label: mini.label,
      description: mini.targetHeightFt
        ? `3D Mini (${mini.targetHeightFt.toFixed(1)} ft tall)`
        : `3D ${mini.category} miniature`,
      tags: [mini.id, mini.label.toLowerCase(), mini.category, ...(mini.aliases || [])],
      glbUrl: mini.url,
      primaryColor: mini.baseColor || '#60a5fa',
      payload: { kind: 'token_mini', mini },
    });
  }

  // 4b. TOKENS: All 57 MistWalker 2D Token Portraits as Instant Tabletop Standees
  for (const st of MISTWALKER_2D_TOKEN_STANDEES) {
    items.push({
      id: st.id,
      category: 'tokens',
      subCategory: `2D Standees (${st.category})`,
      label: st.label,
      description: `2D Tabletop Stand-Up (${st.sizeSquares}×${st.sizeSquares})`,
      tags: [st.slug, st.label.toLowerCase(), 'standee', '2d', 'paper', st.category.toLowerCase()],
      thumbnailUrl: st.avatarUrl,
      primaryColor: st.color,
      payload: { kind: 'token_standee_2d', standee: st },
    });
  }

  return items;
}

export function filterAssetDatabase(
  items: AssetDatabaseItem[],
  category: AssetDatabaseCategory,
  query: string,
  subCategory = 'ALL'
): AssetDatabaseItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (item.category !== category) return false;
    if (subCategory !== 'ALL' && item.subCategory !== subCategory) return false;
    if (!q) return true;
    const hay = `${item.label} ${item.subCategory} ${item.description} ${item.tags.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}
