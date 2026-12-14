import type { WallSegment, WallType } from '../../contract';
import type { Dungeon3DBlueprint } from './dungeonBlueprint';
import type { DungeonProp } from './props3d';

export const SUNKEN_CITADEL_MAP_URL = '/assets/dungeon3d/base_map_sunken_citadel_48x32.png';

/**
 * Flagship 48x32 (240x160 ft) 6-Room Playable 3D Dungeon Blueprint:
 * "The Sunken Citadel of the Pale Moon"
 *
 * Features looping tactical paths, a subterranean river crossed by 3D timber bridges,
 * a 10ft elevated archer balcony, a secret wall into the Sealed Vault, and a
 * multi-phase Sanctum Boss Arena.
 */
export function createSunkenCitadelBlueprint(cellPx = 64): Dungeon3DBlueprint {
  const seg = (
    id: string,
    gx1: number,
    gy1: number,
    gx2: number,
    gy2: number,
    materialId: string,
    wallType: WallType = 'normal',
    doorState?: 'open' | 'closed' | 'locked'
  ): WallSegment => ({
    id,
    p1: { x: Math.round(gx1 * cellPx), y: Math.round(gy1 * cellPx) },
    p2: { x: Math.round(gx2 * cellPx), y: Math.round(gy2 * cellPx) },
    wallType,
    ...(doorState ? { doorState } : {}),
    materialId,
  });

  const walls: WallSegment[] = [
    // 1. South Gatehouse (ashlar_stone)
    seg('sc_gate_w', 17.85, 25.4, 17.85, 30.6, 'ashlar_stone'),
    seg('sc_gate_e', 30.15, 25.4, 30.15, 30.6, 'ashlar_stone'),
    seg('sc_gate_s_w', 17.85, 30.6, 22.65, 30.6, 'ashlar_stone'),
    seg('sc_gate_s_e', 25.35, 30.6, 30.15, 30.6, 'ashlar_stone'),
    seg('sc_gate_entry_w', 22.65, 30.6, 22.65, 32.0, 'ashlar_stone'),
    seg('sc_gate_entry_e', 25.35, 30.6, 25.35, 32.0, 'ashlar_stone'),
    seg('sc_gate_n_w', 17.85, 25.4, 22.65, 25.4, 'ashlar_stone'),
    seg('sc_gate_n_e', 25.35, 25.4, 30.15, 25.4, 'ashlar_stone'),
    seg('sc_gate_neck_w', 22.65, 23.95, 22.65, 25.4, 'ashlar_stone'),
    seg('sc_gate_neck_e', 25.35, 23.95, 25.35, 25.4, 'ashlar_stone'),
    seg('sc_door_portcullis', 22.65, 24.4, 25.35, 24.4, 'door_portcullis', 'door', 'closed'),

    // 2. Flooded Catacombs retaining walls (ashlar_stone)
    seg('sc_cata_s_w', 6.4, 23.95, 22.65, 23.95, 'ashlar_stone'),
    seg('sc_cata_s_e', 25.35, 23.95, 45.6, 23.95, 'ashlar_stone'),
    seg('sc_cata_n_w', 9.2, 17.1, 22.65, 17.1, 'ashlar_stone'),
    seg('sc_cata_n_e', 25.35, 17.1, 33.4, 17.1, 'ashlar_stone'),
    seg('sc_sanctum_neck_w', 22.65, 15.65, 22.65, 17.1, 'crypt_marble'),
    seg('sc_sanctum_neck_e', 25.35, 15.65, 25.35, 17.1, 'crypt_marble'),
    seg('sc_door_sanctum_s', 22.65, 16.0, 25.35, 16.0, 'door_stone', 'door', 'closed'),

    // 3. West Overgrown Ossuary (mossy_brick)
    seg('sc_oss_w', 1.4, 6.2, 1.4, 15.9, 'mossy_brick'),
    seg('sc_oss_n', 1.4, 6.2, 12.8, 6.2, 'mossy_brick'),
    seg('sc_oss_n_cor', 12.8, 6.8, 16.2, 6.8, 'mossy_brick'),
    seg('sc_oss_s_w', 1.4, 15.9, 7.1, 15.9, 'mossy_brick'),
    seg('sc_oss_s_e', 9.2, 15.9, 12.8, 15.9, 'mossy_brick'),
    seg('sc_oss_e_lo', 12.8, 9.45, 12.8, 15.9, 'mossy_brick'),
    seg('sc_oss_e_cor', 12.8, 9.45, 16.2, 9.45, 'mossy_brick'),
    seg('sc_door_oss_s', 7.1, 15.9, 9.2, 15.9, 'door_stone', 'door', 'open'),
    seg('sc_door_oss_e', 16.2, 6.8, 16.2, 9.45, 'door_stone', 'door', 'closed'),

    // 4. Grand Sunken Sanctum Boss Arena (crypt_marble)
    seg('sc_sanc_n', 16.2, 1.45, 31.8, 1.45, 'crypt_marble'),
    seg('sc_sanc_w_hi', 16.2, 1.45, 16.2, 6.8, 'crypt_marble'),
    seg('sc_sanc_w_lo', 16.2, 9.45, 16.2, 13.0, 'crypt_marble'),
    seg('sc_sanc_sw', 16.2, 13.0, 18.85, 15.65, 'crypt_marble'),
    seg('sc_sanc_s_w', 18.85, 15.65, 22.65, 15.65, 'crypt_marble'),
    seg('sc_sanc_s_e', 25.35, 15.65, 29.15, 15.65, 'crypt_marble'),
    seg('sc_sanc_se', 29.15, 15.65, 31.8, 13.0, 'crypt_marble'),
    seg('sc_sanc_e_lo', 31.8, 9.45, 31.8, 13.0, 'crypt_marble'),
    seg('sc_sanc_e_mid', 31.8, 5.2, 31.8, 6.8, 'crypt_marble'),
    seg('sc_sanc_e_hi', 31.8, 1.45, 31.8, 3.6, 'crypt_marble'),
    seg('sc_door_sanctum_e', 31.8, 6.8, 31.8, 9.45, 'door_oak', 'door', 'closed'),
    // Secret passage wall between Sanctum NE and Sealed Vault!
    seg('sc_secret_vault_wall', 31.8, 3.6, 31.8, 5.2, 'crypt_marble', 'secret_door', 'closed'),

    // 5. East Warband Barracks & 10ft Overlook (timber_plaster)
    seg('sc_bar_n_w', 31.8, 6.8, 37.85, 6.8, 'timber_plaster'),
    seg('sc_bar_n_step', 37.85, 6.8, 37.85, 9.45, 'timber_plaster'),
    seg('sc_bar_n_mid', 37.85, 9.45, 42.3, 9.45, 'timber_plaster'),
    seg('sc_bar_n_e', 43.9, 9.45, 46.6, 9.45, 'timber_plaster'),
    seg('sc_bar_e', 46.6, 9.45, 46.6, 19.05, 'timber_plaster'),
    seg('sc_bar_s_e', 42.0, 19.05, 46.6, 19.05, 'timber_plaster'),
    seg('sc_bar_s_w', 33.4, 19.05, 39.8, 19.05, 'timber_plaster'),
    seg('sc_bar_w', 33.4, 9.45, 33.4, 17.1, 'timber_plaster'),
    seg('sc_bar_w_jog', 31.8, 9.45, 33.4, 9.45, 'timber_plaster'),
    seg('sc_door_bar_s', 39.8, 19.05, 42.0, 19.05, 'door_oak', 'door', 'open'),

    // 6. North-East Sealed Vault & Secret Corridor (ashlar_stone + iron vault door)
    seg('sc_sec_cor_n', 31.8, 3.6, 40.2, 3.6, 'ashlar_stone'),
    seg('sc_sec_cor_s', 31.8, 5.2, 40.2, 5.2, 'ashlar_stone'),
    seg('sc_vault_w_hi', 40.2, 1.45, 40.2, 3.6, 'ashlar_stone'),
    seg('sc_vault_w_lo', 40.2, 5.2, 40.2, 6.8, 'ashlar_stone'),
    seg('sc_vault_n', 40.2, 1.45, 46.2, 1.45, 'ashlar_stone'),
    seg('sc_vault_e', 46.2, 1.45, 46.2, 6.8, 'ashlar_stone'),
    seg('sc_vault_s_w', 40.2, 6.8, 42.3, 6.8, 'ashlar_stone'),
    seg('sc_vault_s_e', 43.9, 6.8, 46.2, 6.8, 'ashlar_stone'),
    seg('sc_vault_neck_w', 42.3, 6.8, 42.3, 9.45, 'ashlar_stone'),
    seg('sc_vault_neck_e', 43.9, 6.8, 43.9, 9.45, 'ashlar_stone'),
    seg('sc_door_vault_iron', 42.3, 7.6, 43.9, 7.6, 'door_iron', 'door', 'locked'),
  ];

  // True 3D Architectural Platforms (Two Wooden Bridges + 10ft Eastern Archer Balcony!)
  const platforms = [
    {
      id: 'plat_bridge_west',
      label: 'West Catacomb Bridge',
      gx: 7.2,
      gz: 18.8,
      widthSquares: 2.0,
      depthSquares: 3.8,
      elevationFt: 3,
      style: 'timber_bridge' as const,
      hasRailings: true,
    },
    {
      id: 'plat_bridge_east',
      label: 'East Barracks Bridge',
      gx: 39.8,
      gz: 18.8,
      widthSquares: 2.0,
      depthSquares: 3.8,
      elevationFt: 3,
      style: 'timber_bridge' as const,
      hasRailings: true,
    },
    {
      id: 'plat_barracks_balcony',
      label: 'Warband Archer Overlook (10 ft)',
      gx: 43.8,
      gz: 9.7,
      widthSquares: 2.5,
      depthSquares: 9.1,
      elevationFt: 10,
      style: 'stone_balcony' as const,
      hasRailings: false,
    },
  ];

  const props: DungeonProp[] = [
    // Grand Sunken Sanctum Dais: Altar + 4 Marble Cover Pillars + Flanking Torches
    { id: 'sc_prop_altar', type: 'altar', gx: 23.5, gz: 7.6 },
    { id: 'sc_prop_pil_nw', type: 'pillar', gx: 21.0, gz: 5.3, materialId: 'pillar_marble' },
    { id: 'sc_prop_pil_ne', type: 'pillar', gx: 26.0, gz: 5.3, materialId: 'pillar_marble' },
    { id: 'sc_prop_pil_sw', type: 'pillar', gx: 21.0, gz: 9.9, materialId: 'pillar_marble' },
    { id: 'sc_prop_pil_se', type: 'pillar', gx: 26.0, gz: 9.9, materialId: 'pillar_marble' },
    { id: 'sc_torch_sanc_s1', type: 'torch', gx: 21.2, gz: 14.5 },
    { id: 'sc_torch_sanc_s2', type: 'torch', gx: 25.8, gz: 14.5 },
    { id: 'sc_torch_sanc_n1', type: 'torch', gx: 18.5, gz: 2.3 },
    { id: 'sc_torch_sanc_n2', type: 'torch', gx: 28.5, gz: 2.3 },

    // South Gatehouse & Catacombs Torches
    { id: 'sc_torch_gate_w', type: 'torch', gx: 19.2, gz: 26.2 },
    { id: 'sc_torch_gate_e', type: 'torch', gx: 28.0, gz: 26.2 },
    { id: 'sc_torch_cata_w', type: 'torch', gx: 10.5, gz: 17.6 },
    { id: 'sc_torch_cata_e', type: 'torch', gx: 32.0, gz: 17.6 },

    // West Overgrown Ossuary
    { id: 'sc_bones_1', type: 'bone_pile', gx: 3.0, gz: 7.5 },
    { id: 'sc_bones_2', type: 'bone_pile', gx: 3.2, gz: 13.8 },
    { id: 'sc_bones_3', type: 'bone_pile', gx: 10.5, gz: 14.2 },
    { id: 'sc_oss_chest', type: 'chest', gx: 2.4, gz: 10.8 },

    // East Warband Barracks
    { id: 'sc_torch_bar_1', type: 'torch', gx: 34.8, gz: 10.2 },
    { id: 'sc_torch_bar_2', type: 'torch', gx: 42.5, gz: 17.8 },
    { id: 'sc_bar_chest', type: 'chest', gx: 34.4, gz: 7.6 },

    // North-East Sealed Vault (Treasure + Loot + Mimic Trap!)
    { id: 'sc_vault_chest', type: 'treasure_chest', gx: 44.5, gz: 2.5 },
    { id: 'sc_vault_loot', type: 'loot_pile', gx: 42.8, gz: 2.4 },
    { id: 'sc_vault_mimic', type: 'mimic_chest', gx: 44.6, gz: 5.4 },
  ];

  const zones = [
    {
      id: 'zone_gatehouse',
      name: '1. South Gatehouse',
      gx: 17.8,
      gz: 25.4,
      widthSquares: 12.4,
      depthSquares: 5.4,
      narration:
        'Cold mist drifts through the iron portcullis ahead. Beyond the gatehouse, the rush of subterranean water echoes through the Sunken Citadel.',
      ambientMood: 'normal' as const,
      discovered: true,
    },
    {
      id: 'zone_catacombs',
      name: '2. The Flooded Catacombs',
      gx: 5.5,
      gz: 17.0,
      widthSquares: 40.5,
      depthSquares: 7.2,
      narration:
        'A black underground river splits the citadel in two. Two weathered timber bridges span the rushing dark water — and stone wings twitch along the ledges.',
      ambientMood: 'catacomb' as const,
    },
    {
      id: 'zone_ossuary',
      name: '3. Overgrown Ossuary',
      gx: 1.4,
      gz: 6.2,
      widthSquares: 14.8,
      depthSquares: 9.7,
      narration:
        'Emerald moss climbs the damp crypt bricks. Scattered bones litter the flagstones, and a heavy stone doorway leads east toward the central sanctum.',
      ambientMood: 'crypt' as const,
    },
    {
      id: 'zone_barracks',
      name: '4. Warband Barracks & Overlook',
      gx: 31.8,
      gz: 6.8,
      widthSquares: 14.8,
      depthSquares: 12.3,
      narration:
        'Armored mercenaries hold this timbered hall. Crossbowmen watch from the 10-foot stone balcony along the eastern wall, commanding the floor below.',
      ambientMood: 'barracks' as const,
    },
    {
      id: 'zone_sanctum',
      name: '5. Grand Sunken Sanctum',
      gx: 16.2,
      gz: 1.45,
      widthSquares: 15.6,
      depthSquares: 14.2,
      narration:
        'A vast blue-slate vault surrounds a sunken moat. At its heart rises a pale limestone dais crowned by four marble pillars and an ancient altar — guarded by the Citadel Warden.',
      ambientMood: 'boss' as const,
      isBossRoom: true,
    },
    {
      id: 'zone_vault',
      name: '6. The Sealed Vault',
      gx: 40.2,
      gz: 1.45,
      widthSquares: 6.0,
      depthSquares: 5.4,
      narration:
        'Gold gleams in the torchlight behind reinforced stone — yet one of the ironbound chests breathes with a faint, hungry rasp.',
      ambientMood: 'crypt' as const,
    },
  ];

  const interactables = [
    {
      id: 'int_portcullis_lever',
      type: 'lever' as const,
      label: 'Pull Gatehouse Portcullis Lever',
      gx: 21.5,
      gz: 26.2,
      targetWallId: 'sc_door_portcullis',
    },
    {
      id: 'int_secret_vault',
      type: 'secret_wall' as const,
      label: 'Inspect Cracked Lunar Relief (Secret Passage)',
      gx: 30.8,
      gz: 4.4,
      targetWallId: 'sc_secret_vault_wall',
      dcPerception: 12,
    },
    {
      id: 'int_oss_chest',
      type: 'chest' as const,
      label: 'Open Ossuary Reliquary',
      gx: 2.4,
      gz: 10.8,
      rewardGold: 75,
      rewardPotions: 2,
    },
    {
      id: 'int_vault_chest',
      type: 'chest' as const,
      label: 'Claim Citadel Treasury Chest',
      gx: 44.5,
      gz: 2.5,
      rewardGold: 350,
      rewardPotions: 2,
      rewardBuff: 'Moonblade Blessing (+2 Damage)',
    },
    {
      id: 'int_vault_mimic',
      type: 'mimic' as const,
      label: 'Inspect Suspicious Chest',
      gx: 44.6,
      gz: 5.4,
    },
  ];

  const combatants = [
    // Party Heroes (South Gatehouse)
    {
      id: 'hero_stavros',
      name: 'Stavros',
      team: 'hero' as const,
      role: 'hero' as const,
      gx: 22.5,
      gz: 28.0,
      maxHp: 48,
      ac: 18,
      speedFt: 30,
      initiativeBonus: 2,
      visionRangeFt: 65,
      color: '#38bdf8',
      modelUrl: '/assets/models3d/Stavros.glb',
      zoneId: 'zone_gatehouse',
      abilities: [
        {
          id: 'stavros_cleave',
          name: 'Radiant Cleave',
          rangeFt: 5,
          damageDice: '1d10+4',
          attackBonus: 6,
          damageType: 'radiant' as const,
          vfxRecipeId: 'stavros_radiant_cleave',
        },
        {
          id: 'stavros_bolt',
          name: 'Sacred Lance',
          rangeFt: 45,
          damageDice: '1d8+3',
          attackBonus: 5,
          damageType: 'radiant' as const,
          vfxRecipeId: 'stavros_sacred_bolt',
        },
        {
          id: 'stavros_heal',
          name: 'Lay on Hands',
          rangeFt: 10,
          damageDice: '0',
          attackBonus: 0,
          healDice: '2d6+4',
          cooldownTurns: 2,
        },
      ],
    },
    {
      id: 'hero_explorer',
      name: 'Kaelen (Ranger)',
      team: 'hero' as const,
      role: 'hero' as const,
      gx: 25.0,
      gz: 28.0,
      maxHp: 38,
      ac: 16,
      speedFt: 35,
      initiativeBonus: 4,
      visionRangeFt: 75,
      color: '#34d399',
      modelUrl: '/assets/models3d/Hero_Forge_Explorer_Demo.glb',
      zoneId: 'zone_gatehouse',
      abilities: [
        {
          id: 'kaelen_longbow',
          name: 'Storm Arrow',
          rangeFt: 60,
          damageDice: '1d8+4',
          attackBonus: 7,
          damageType: 'lightning' as const,
        },
        {
          id: 'kaelen_daggers',
          name: 'Twin Blades',
          rangeFt: 5,
          damageDice: '2d6+3',
          attackBonus: 6,
          damageType: 'slashing' as const,
        },
      ],
    },

    // Encounter 1: Flooded Catacombs Gargoyles
    {
      id: 'enemy_gargoyle_lurker',
      name: 'Catacomb Lurker',
      team: 'enemy' as const,
      role: 'melee' as const,
      gx: 14.5,
      gz: 17.8,
      maxHp: 26,
      ac: 14,
      speedFt: 30,
      initiativeBonus: 2,
      color: '#ef4444',
      modelUrl: '/assets/models3d/gargoyles_the_lurker_no_base.glb',
      zoneId: 'zone_catacombs',
      abilities: [
        {
          id: 'garg_claws',
          name: 'Stone Claws',
          rangeFt: 5,
          damageDice: '1d8+3',
          attackBonus: 5,
          damageType: 'slashing' as const,
        },
      ],
    },
    {
      id: 'enemy_gargoyle_sentinel',
      name: 'Bridge Sentinel',
      team: 'enemy' as const,
      role: 'melee' as const,
      gx: 31.0,
      gz: 17.8,
      maxHp: 30,
      ac: 15,
      speedFt: 30,
      initiativeBonus: 1,
      color: '#ef4444',
      modelUrl: '/assets/models3d/gargoyles_the_sentinel_no_base.glb',
      zoneId: 'zone_catacombs',
      abilities: [
        {
          id: 'garg_slam',
          name: 'Granite Slam',
          rangeFt: 5,
          damageDice: '1d10+3',
          attackBonus: 5,
          damageType: 'slashing' as const,
        },
      ],
    },

    // Encounter 2: West Overgrown Ossuary
    {
      id: 'enemy_oss_brute',
      name: 'Mossbound Brute',
      team: 'enemy' as const,
      role: 'melee' as const,
      gx: 6.8,
      gz: 9.8,
      maxHp: 34,
      ac: 14,
      speedFt: 25,
      initiativeBonus: 0,
      color: '#ef4444',
      modelUrl: '/assets/models3d/gargoyles_the_brute_no_base.glb',
      zoneId: 'zone_ossuary',
      abilities: [
        {
          id: 'brute_smash',
          name: 'Crushing Fist',
          rangeFt: 5,
          damageDice: '2d6+3',
          attackBonus: 5,
          damageType: 'slashing' as const,
        },
      ],
    },

    // Encounter 3: East Warband Barracks & 10ft Overlook
    {
      id: 'enemy_wb_commander',
      name: 'Warband Commander',
      team: 'enemy' as const,
      role: 'melee' as const,
      gx: 37.5,
      gz: 12.5,
      maxHp: 38,
      ac: 16,
      speedFt: 30,
      initiativeBonus: 2,
      color: '#f97316',
      modelUrl: '/assets/models3d/warband_commander_no_base.glb',
      zoneId: 'zone_barracks',
      abilities: [
        {
          id: 'cmd_greatsword',
          name: 'Commander Cleave',
          rangeFt: 5,
          damageDice: '2d6+3',
          attackBonus: 6,
          damageType: 'slashing' as const,
        },
      ],
    },
    {
      id: 'enemy_wb_shield',
      name: 'Heavy Shield Bearer',
      team: 'enemy' as const,
      role: 'melee' as const,
      gx: 39.2,
      gz: 15.8,
      maxHp: 32,
      ac: 17,
      speedFt: 25,
      initiativeBonus: 0,
      color: '#ef4444',
      modelUrl: '/assets/models3d/warband_heavy_shield_bearer_no_base.glb',
      zoneId: 'zone_barracks',
      abilities: [
        {
          id: 'shield_bash',
          name: 'Iron Bash',
          rangeFt: 5,
          damageDice: '1d8+2',
          attackBonus: 5,
          damageType: 'slashing' as const,
        },
      ],
    },
    {
      id: 'enemy_wb_crossbow_1',
      name: 'Overlook Marksman',
      team: 'enemy' as const,
      role: 'ranged' as const,
      gx: 44.6,
      gz: 12.2,
      elevationFt: 10, // Perched on the 10ft Archer Overlook!
      maxHp: 22,
      ac: 13,
      speedFt: 30,
      initiativeBonus: 3,
      color: '#f43f5e',
      modelUrl: '/assets/models3d/warband_crossbowman_no_base.glb',
      zoneId: 'zone_barracks',
      abilities: [
        {
          id: 'xbow_shot',
          name: 'Heavy Crossbow',
          rangeFt: 60,
          damageDice: '1d10+2',
          attackBonus: 5,
          damageType: 'piercing' as const,
        },
      ],
    },
    {
      id: 'enemy_wb_crossbow_2',
      name: 'Overlook Sniper',
      team: 'enemy' as const,
      role: 'ranged' as const,
      gx: 44.6,
      gz: 16.2,
      elevationFt: 10,
      maxHp: 22,
      ac: 13,
      speedFt: 30,
      initiativeBonus: 3,
      color: '#f43f5e',
      modelUrl: '/assets/models3d/warband_crossbowman_no_base.glb',
      zoneId: 'zone_barracks',
      abilities: [
        {
          id: 'xbow_shot_2',
          name: 'Heavy Crossbow',
          rangeFt: 60,
          damageDice: '1d10+2',
          attackBonus: 5,
          damageType: 'piercing' as const,
        },
      ],
    },

    // Encounter 4: Grand Sunken Sanctum Boss!
    {
      id: 'boss_malakor',
      name: 'Malakor, Citadel Warden',
      team: 'enemy' as const,
      role: 'boss' as const,
      gx: 23.5,
      gz: 6.2,
      sizeSquares: 2,
      maxHp: 96,
      ac: 17,
      speedFt: 35,
      initiativeBonus: 3,
      color: '#dc2626',
      modelUrl: '/assets/models3d/Pit Fiend.glb',
      zoneId: 'zone_sanctum',
      abilities: [
        {
          id: 'malakor_rend',
          name: 'Infernal Halberd',
          rangeFt: 10,
          damageDice: '2d8+5',
          attackBonus: 7,
          damageType: 'slashing' as const,
        },
        {
          id: 'malakor_hellfire',
          name: 'Pale Moon Cataclysm',
          rangeFt: 45,
          damageDice: '2d8+4',
          attackBonus: 6,
          aoeRadiusFt: 10,
          damageType: 'fire' as const,
          cooldownTurns: 2,
        },
      ],
    },
  ];

  return {
    id: 'sunken-citadel',
    title: 'The Sunken Citadel of the Pale Moon',
    subtitle: '48×32 Full Playable 3D Dungeon • 6 Rooms • Autonomous RPG + Live DM',
    gridW: 48,
    gridH: 32,
    cellPx,
    mapUrl: SUNKEN_CITADEL_MAP_URL,
    reliefScale: 0.78,
    waterMode: 'water',
    waterLevel: 0.2,
    moodLighting: false,
    walls,
    platforms,
    props,
    zones,
    interactables,
    combatants,
  };
}
