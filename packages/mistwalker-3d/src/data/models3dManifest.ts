import type { Model3DRef } from '../contract';
import {
  ALL_CAMPAIGN_MINIS_3D,
  type BuiltInMini3DEntry,
} from './campaigns';

export type { BuiltInMini3DEntry, MiniQualityTier } from './campaigns';

export const CORE_BUILTIN_MINIS_3D: BuiltInMini3DEntry[] = [
  // Core Campaign Heroes
  {
    id: 'mini_stavros',
    label: 'Stavros',
    category: 'hero',
    url: '/assets/models3d/Stavros.glb',
    format: 'glb',
    baseColor: '#60a5fa',
    targetHeightFt: 4.83, // 4'10" tall Hill Dwarf
    aliases: ['stavros', 'stavros thurston', 'dnd dwarf mini', 'dwarf'],
  },
  {
    id: 'mini_explorer_demo',
    label: 'Hero Forge Explorer',
    category: 'hero',
    url: '/assets/models3d/Hero_Forge_Explorer_Demo.glb',
    format: 'glb',
    baseColor: '#38bdf8',
    aliases: ['hero forge explorer', 'explorer'],
  },
  {
    id: 'mini_burmi',
    label: 'Burmi',
    category: 'hero',
    url: '/assets/models3d/Burmi.glb',
    format: 'glb',
    baseColor: '#34d399',
    targetHeightFt: 7.0, // 7'0" Half-Orc (DDB sheet)
    aliases: ['burmi'],
  },
  {
    id: 'mini_etho',
    label: 'Etho',
    category: 'hero',
    url: '/assets/models3d/Etho%20Copy.glb',
    format: 'glb',
    baseColor: '#a78bfa',
    targetHeightFt: 6.17, // 6'2" High Elf (DDB sheet)
    aliases: ['etho', 'etho corvellion'],
  },
  {
    id: 'mini_noctua',
    label: 'Noctua Shadowclaw',
    category: 'hero',
    url: '/assets/models3d/Noctua%20Shadowclaw.glb',
    format: 'glb',
    baseColor: '#818cf8',
    targetHeightFt: 4.0, // 4'0" Owlin (DDB sheet)
    aliases: ['noctua', 'noctua shadowclaw'],
  },
  {
    id: 'mini_noctua_crossbows',
    label: 'Noctua (Hand Crossbows)',
    category: 'hero',
    url: '/assets/models3d/Noctua%20Shadowclaw%20handcrossbows.glb',
    format: 'glb',
    baseColor: '#818cf8',
    targetHeightFt: 4.0, // 4'0" Owlin (DDB sheet)
    aliases: ['noctua handcrossbows'],
  },
  {
    id: 'mini_rowan',
    label: 'Rowan Zett',
    category: 'hero',
    url: '/assets/models3d/Rowan%20Zett.glb',
    format: 'glb',
    baseColor: '#f472b6',
    targetHeightFt: 5.92, // 5'11" Human (DDB sheet PDF)
    aliases: ['rowan', 'rowan zett'],
  },
  {
    id: 'mini_seadoo',
    label: 'Seadoo',
    category: 'hero',
    url: '/assets/models3d/Seadoo.glb',
    format: 'glb',
    baseColor: '#22d3ee',
    aliases: ['seadoo'],
  },
  {
    id: 'mini_zaltan',
    label: 'Zaltan',
    category: 'hero',
    url: '/assets/models3d/Zaltan.glb',
    format: 'glb',
    baseColor: '#fbbf24',
    targetHeightFt: 6.08, // 6'1" Tiefling (DDB sheet)
    aliases: ['zaltan', 'zal-tan'],
  },
  {
    id: 'mini_aggie',
    label: 'Aggie',
    category: 'hero',
    url: '/assets/models3d/Aggie.glb',
    format: 'glb',
    baseColor: '#fb7185',
    targetHeightFt: 3.67, // 3'8" Rock Gnome (DDB sheet PDF)
    aliases: ['aggie', 'aggapanthus'],
  },
  {
    id: 'mini_varrak',
    label: 'Varrak',
    category: 'hero',
    url: '/assets/models3d/Varrak.glb',
    format: 'glb',
    baseColor: '#2dd4bf',
    targetHeightFt: 8.0, // 8'0" Goliath (DDB sheet PDF)
    aliases: ['varrak'],
  },
  {
    id: 'mini_arameng',
    label: 'Arameng of Rosslandia',
    category: 'hero',
    url: '/assets/models3d/Arameng.glb',
    format: 'glb',
    baseColor: '#a855f7',
    targetHeightFt: 5.92, // 5'11" Drow (DDB sheet)
    aliases: ['arameng', 'arameng of rosslandia'],
  },
  {
    id: 'mini_aziza',
    label: 'Aziza',
    category: 'hero',
    url: '/assets/models3d/Aziza.glb',
    format: 'glb',
    baseColor: '#10b981',
    targetHeightFt: 5.75, // 5'9" Human (DDB sheet)
    aliases: ['aziza'],
  },
  {
    id: 'mini_gaiah',
    label: "G'aiah",
    category: 'hero',
    url: '/assets/models3d/Gaiah.glb',
    format: 'glb',
    baseColor: '#f59e0b',
    targetHeightFt: 5.58, // 5'7" Wood Elf (DDB sheet)
    aliases: ["g'aiah", 'gaiah'],
  },
  // Monsters & Warband (Colored GLB)
  {
    id: 'mini_pit_fiend',
    label: 'Pit Fiend',
    category: 'monster',
    url: '/assets/models3d/Pit%20Fiend.glb',
    format: 'glb',
    baseColor: '#dc2626',
    defaultSizeSquares: 2,
    aliases: ['pit fiend'],
  },
  {
    id: 'mini_manticore',
    label: 'Manticore',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_manticore_no_base.glb',
    format: 'glb',
    baseColor: '#ef4444',
    defaultSizeSquares: 2,
    aliases: ['manticore'],
  },
  {
    id: 'mini_harpy',
    label: 'Harpy',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_harpy_no_base.glb',
    format: 'glb',
    baseColor: '#f87171',
    aliases: ['harpy'],
  },
  {
    id: 'mini_hippogryph',
    label: 'Hippogriff',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_hippogryph_no_base.glb',
    format: 'glb',
    baseColor: '#fb923c',
    defaultSizeSquares: 2,
    aliases: ['hippogriff', 'hippogryph'],
  },
  {
    id: 'mini_hippocamp',
    label: 'Hippocamp',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_hippocamp_no_base.glb',
    format: 'glb',
    baseColor: '#38bdf8',
    defaultSizeSquares: 2,
    aliases: ['hippocamp'],
  },
  {
    id: 'mini_phoenix',
    label: 'Phoenix',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_phoenix_no_base.glb',
    format: 'glb',
    baseColor: '#f97316',
    defaultSizeSquares: 2,
    aliases: ['phoenix'],
  },
  // Gargoyles (Colored GLB)
  {
    id: 'mini_gargoyle_ancient',
    label: 'Gargoyle (The Ancient)',
    category: 'monster',
    url: '/assets/models3d/gargoyles_the_ancient_no_base.glb',
    format: 'glb',
    baseColor: '#94a3b8',
    aliases: ['the ancient', 'ancient gargoyle'],
  },
  {
    id: 'mini_gargoyle_broken',
    label: 'Gargoyle (The Broken)',
    category: 'monster',
    url: '/assets/models3d/gargoyles_the_broken_no_base.glb',
    format: 'glb',
    baseColor: '#94a3b8',
    aliases: ['the broken', 'broken gargoyle'],
  },
  {
    id: 'mini_gargoyle_brute',
    label: 'Gargoyle (The Brute)',
    category: 'monster',
    url: '/assets/models3d/gargoyles_the_brute_no_base.glb',
    format: 'glb',
    baseColor: '#94a3b8',
    aliases: ['the brute', 'brute gargoyle'],
  },
  {
    id: 'mini_gargoyle_lurker',
    label: 'Gargoyle (The Lurker)',
    category: 'monster',
    url: '/assets/models3d/gargoyles_the_lurker_no_base.glb',
    format: 'glb',
    baseColor: '#94a3b8',
    aliases: ['the lurker', 'lurker gargoyle'],
  },
  {
    id: 'mini_gargoyle_sentinel',
    label: 'Gargoyle (The Sentinel)',
    category: 'monster',
    url: '/assets/models3d/gargoyles_the_sentinel_no_base.glb',
    format: 'glb',
    baseColor: '#94a3b8',
    aliases: ['the sentinel', 'sentinel gargoyle', 'gargoyle'],
  },
  // Warband NPCs (Colored GLB)
  {
    id: 'mini_warband_commander',
    label: 'Warband Commander',
    category: 'npc',
    url: '/assets/models3d/warband_commander_no_base.glb',
    format: 'glb',
    baseColor: '#dc2626',
    aliases: ['warband commander', 'commander', 'captain', 'bandit captain'],
  },
  {
    id: 'mini_warband_crossbowman',
    label: 'Warband Crossbowman',
    category: 'npc',
    url: '/assets/models3d/warband_crossbowman_no_base.glb',
    format: 'glb',
    baseColor: '#dc2626',
    aliases: ['warband crossbowman', 'crossbowman', 'archer', 'scout'],
  },
  {
    id: 'mini_warband_halberdier',
    label: 'Warband Halberdier',
    category: 'npc',
    url: '/assets/models3d/warband_halberdier_no_base.glb',
    format: 'glb',
    baseColor: '#dc2626',
    aliases: ['warband halberdier', 'halberdier', 'guard', 'veteran'],
  },
  {
    id: 'mini_warband_shield_bearer',
    label: 'Shield Bearer',
    category: 'npc',
    url: '/assets/models3d/warband_heavy_shield_bearer_no_base.glb',
    format: 'glb',
    baseColor: '#dc2626',
    aliases: ['shield bearer', 'heavy shield bearer', 'knight'],
  },
  {
    id: 'mini_warband_standard_bearer',
    label: 'Standard Bearer',
    category: 'npc',
    url: '/assets/models3d/warband_standard_bearer_no_base.glb',
    format: 'glb',
    baseColor: '#dc2626',
    aliases: ['standard bearer', 'banner'],
  },
  // Dungeon Set Props & Mimic (Colored GLB)
  {
    id: 'mini_mimic_chest',
    label: 'Mimic Chest',
    category: 'monster',
    url: '/assets/models3d/dungeonset_mimic_chest_no_base.glb',
    format: 'glb',
    baseColor: '#a855f7',
    aliases: ['mimic chest', 'mimic'],
  },
  {
    id: 'mini_treasure_chest',
    label: 'Treasure Chest',
    category: 'npc',
    url: '/assets/models3d/dungeonset_treasure_chest_no_base.glb',
    format: 'glb',
    baseColor: '#f59e0b',
    aliases: ['treasure chest', 'chest'],
  },
  {
    id: 'mini_altar',
    label: 'Dungeon Altar',
    category: 'npc',
    url: '/assets/models3d/dungeonset_altar_no_base.glb',
    format: 'glb',
    baseColor: '#a1a1aa',
    aliases: ['altar', 'shrine'],
  },
  {
    id: 'mini_bone_pile',
    label: 'Bone Pile',
    category: 'npc',
    url: '/assets/models3d/dungeonset_bone_pile_no_base.glb',
    format: 'glb',
    baseColor: '#e4e4e7',
    aliases: ['bone pile', 'bones'],
  },
  {
    id: 'mini_loot_pile',
    label: 'Loot Pile',
    category: 'npc',
    url: '/assets/models3d/dungeonset_loot_pile_no_base.glb',
    format: 'glb',
    baseColor: '#fbbf24',
    aliases: ['loot pile', 'treasure pile', 'gold pile'],
  },

  // =========================================================================
  // Tier 1 ($0 Smart Reuse): 2D MistWalker Token -> Existing 3D .GLB Mapping
  // Maps ~44 MistWalker 2D monsters, polymorphs & NPCs to sculpted 3D meshes
  // already in /assets/models3d (with tailored scale & material tints).
  // =========================================================================
  {
    id: 'mini_2d_abalahin_treant',
    label: 'Abalahin Treant',
    category: 'monster',
    url: '/assets/models3d/treant.glb',
    format: 'glb',
    baseColor: '#15803d',
    targetHeightFt: 14,
    aliases: ['abalahin treant', 'abalahin_treant', 'treant', 'awakened tree'],
  },
  {
    id: 'mini_2d_jade_marilith',
    label: 'Jade Marilith',
    category: 'monster',
    url: '/assets/models3d/marilith.glb',
    format: 'glb',
    baseColor: '#10b981',
    materialTint: '#34d399',
    targetHeightFt: 10,
    aliases: ['jade marilith', 'jade_marilith'],
  },
  {
    id: 'mini_2d_jade_cobra',
    label: 'Jade Cobra',
    category: 'monster',
    url: '/assets/models3d/spirit_naga.glb',
    format: 'glb',
    baseColor: '#10b981',
    materialTint: '#10b981',
    scaleOverride: 0.85,
    aliases: ['jade cobra', 'jade_cobra', 'giant constrictor snake', 'giant_constrictor_snake', 'constrictor snake', 'giant poisonous snake'],
  },
  {
    id: 'mini_2d_spined_devil',
    label: 'Spined Devil',
    category: 'monster',
    url: '/assets/models3d/barbed_devil.glb',
    format: 'glb',
    baseColor: '#dc2626',
    materialTint: '#ef4444',
    scaleOverride: 0.72,
    aliases: ['spined devil', 'spined_devil'],
  },
  {
    id: 'mini_2d_blood_ooze',
    label: 'Infected Blood Ooze',
    category: 'monster',
    url: '/assets/models3d/water_elemental.glb',
    format: 'glb',
    baseColor: '#991b1b',
    materialTint: '#b91c1c',
    opacity: 0.88,
    emissiveColor: '#7f1d1d',
    emissiveIntensity: 0.35,
    aliases: ['infected blood ooze', 'infected_blood_ooze', 'lesser infected blood ooze', 'lesser_infected_blood_ooze', 'blood ooze', 'black pudding', 'ochre jelly', 'gelatinous cube', 'ooze'],
  },
  {
    id: 'mini_2d_infected_sailor',
    label: 'Infected Sailor',
    category: 'monster',
    url: '/assets/models3d/zombie.glb',
    format: 'glb',
    baseColor: '#b91c1c',
    materialTint: '#fca5a5',
    aliases: ['infected sailor', 'infected_sailor', 'daniella mutated', 'daniella_mutated', 'gunnar mutated', 'gunnar_mutated', 'thomas mutated', 'thomas_mutated', 'mutated'],
  },
  {
    id: 'mini_2d_giant_eagle',
    label: 'Giant Eagle',
    category: 'monster',
    url: '/assets/models3d/mythicalmonsters2_hippogryph_no_base.glb',
    format: 'glb',
    baseColor: '#b45309',
    materialTint: '#d97706',
    idleMotion: 'hover',
    aliases: ['giant eagle', 'giant_eagle', 'rum ws giant eagle', 'rum_ws_giant_eagle', 'eagle', 'giant owl', 'roc'],
  },
  {
    id: 'mini_2d_octopus',
    label: 'Giant Octopus',
    category: 'monster',
    url: '/assets/models3d/kraken.glb',
    format: 'glb',
    baseColor: '#7c3aed',
    materialTint: '#a855f7',
    scaleOverride: 0.65,
    aliases: ['octopus', 'giant octopus', 'rum ws octopus', 'rum_ws_octopus'],
  },
  {
    id: 'mini_2d_reef_shark',
    label: 'Reef Shark',
    category: 'monster',
    url: '/assets/models3d/giant_shark.glb',
    format: 'glb',
    baseColor: '#0284c7',
    scaleOverride: 0.72,
    aliases: ['reef shark', 'rum ws reef shark', 'rum_ws_reef_shark', 'hunter shark', 'shark'],
  },
  {
    id: 'mini_2d_sahuagin',
    label: 'Sahuagin Warrior',
    category: 'monster',
    url: '/assets/models3d/warband_halberdier_no_base.glb',
    format: 'glb',
    baseColor: '#0f766e',
    materialTint: '#14b8a6',
    aliases: ['sahuagin', 'sahuagin warrior', 'sahuagin baron', 'merfolk', 'kuo-toa', 'lizardfolk'],
  },
  {
    id: 'mini_2d_sahuagin_priestess',
    label: 'Sahuagin Priestess',
    category: 'monster',
    url: '/assets/models3d/drow_mage.glb',
    format: 'glb',
    baseColor: '#0d9488',
    materialTint: '#2dd4bf',
    aliases: ['sahuagin priestess', 'sahuagin_priestess', 'sea hag'],
  },
  {
    id: 'mini_2d_skeletal_statue',
    label: 'Skeletal Statue',
    category: 'monster',
    url: '/assets/models3d/skeletal_warrior_statue.glb',
    format: 'glb',
    baseColor: '#cbd5e1',
    aliases: ['skeletal statue', 'skeletal_statue', 'skeleton', 'skeleton warrior'],
  },
  {
    id: 'mini_2d_rerak_false_lich',
    label: 'Rerak False Lich',
    category: 'monster',
    url: '/assets/models3d/false_lich_rerak.glb',
    format: 'glb',
    baseColor: '#a855f7',
    aliases: ['rerak false lich', 'rerak_false_lich', 'false lich', 'lich'],
  },
  {
    id: 'mini_2d_npc_commoner_f',
    label: 'Townsfolk / Noble (F)',
    category: 'npc',
    url: '/assets/models3d/archaeologist_commoner_f.glb',
    format: 'glb',
    baseColor: '#f59e0b',
    aliases: [
      'alana mithraisel', 'alana_mithraisel',
      'daniella drustran', 'daniella_drustran',
      'kalinas drustran', 'kalinas_drustran',
      'persephone marigold dawnblossom', 'persephone_marigold_dawnblossom',
      'commoner', 'noble', 'villager',
    ],
  },
  {
    id: 'mini_2d_npc_commoner_m',
    label: 'Townsfolk / Investigator (M)',
    category: 'npc',
    url: '/assets/models3d/archaeologist_commoner_m.glb',
    format: 'glb',
    baseColor: '#60a5fa',
    aliases: [
      'bracken merryweather', 'bracken_merryweather',
      'detective gadgmoid', 'detective_gadgmoid',
      'farsi stonecutter', 'farsi_stonecutter',
      'gunnar torrund', 'gunnar_torrund',
      'ipax', 'oil survivor', 'oil_survivor',
      'thomas regania', 'thomas_regania',
      'william torrund', 'william_torrund',
      'wulken haverstaad', 'wulken_haverstaad',
      'archaeologist', 'investigator', 'guard', 'bandit', 'cultist',
    ],
  },

];

export const BUILTIN_MINIS_3D: BuiltInMini3DEntry[] = [
  ...CORE_BUILTIN_MINIS_3D,
  ...ALL_CAMPAIGN_MINIS_3D,
];

function entryToModel3DRef(entry: BuiltInMini3DEntry): Model3DRef {
  return {
    assetId: entry.id,
    url: entry.url,
    format: entry.format,
    baseColor: entry.baseColor,
    ...(entry.scaleOverride !== undefined ? { scale: entry.scaleOverride } : {}),
    ...(entry.targetHeightFt !== undefined ? { targetHeightFt: entry.targetHeightFt } : {}),
    ...(entry.rotationOffsetY !== undefined ? { rotationOffsetY: entry.rotationOffsetY } : {}),
    ...(entry.yOffset !== undefined ? { yOffset: entry.yOffset } : {}),
    ...(entry.materialTint !== undefined ? { materialTint: entry.materialTint } : {}),
    ...(entry.opacity !== undefined ? { opacity: entry.opacity } : {}),
    ...(entry.emissiveColor !== undefined ? { emissiveColor: entry.emissiveColor } : {}),
    ...(entry.emissiveIntensity !== undefined ? { emissiveIntensity: entry.emissiveIntensity } : {}),
    ...(entry.idleMotion !== undefined ? { idleMotion: entry.idleMotion } : {}),
  };
}

/**
 * Resolves a Model3DRef for any SceneToken or Monster:
 * 1. Explicit token.model3d if already assigned.
 * 2. Exact match against BUILTIN_MINIS_3D aliases.
 * 3. Longest substring match against BUILTIN_MINIS_3D aliases (so "death knight" beats "knight").
 * 4. Returns undefined if no 3D mesh matches (mini3dLoader falls back to 2D Standee).
 */
export function resolveModel3DForToken(token: {
  name?: string;
  model3d?: Model3DRef;
}): Model3DRef | undefined {
  if (token.model3d?.url) return token.model3d;
  const norm = (token.name || '').trim().toLowerCase();
  if (!norm) return undefined;

  // Pass 1: Exact alias match
  for (const entry of BUILTIN_MINIS_3D) {
    if (entry.aliases.some((a) => norm === a)) {
      return entryToModel3DRef(entry);
    }
  }

  // Pass 2: Longest substring alias match
  let bestEntry: BuiltInMini3DEntry | undefined;
  let bestLen = 0;
  for (const entry of BUILTIN_MINIS_3D) {
    for (const a of entry.aliases) {
      if (norm.includes(a) && a.length > bestLen) {
        bestEntry = entry;
        bestLen = a.length;
      }
    }
  }

  if (bestEntry) {
    return entryToModel3DRef(bestEntry);
  }
  return undefined;
}
