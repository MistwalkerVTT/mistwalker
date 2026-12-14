import {
  compileCampaignMapToBlueprint,
  type DeclarativeCampaignMapSpec,
} from './blueprintCompiler';
import { CRIMSON_KEEP_MAP_SPECS } from './crimsonKeepBlueprints';
import type { Dungeon3DBlueprint } from './dungeonBlueprint';

type ExtraWallEntry = NonNullable<DeclarativeCampaignMapSpec['extraWalls']>[number];

/** Builds a continuous, gap-free wall polyline sharing exact corner vertices. */
function wallChain(
  prefix: string,
  materialId: string,
  points: Array<[number, number]>,
  closed = false
): ExtraWallEntry[] {
  const out: ExtraWallEntry[] = [];
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const [gx1, gz1] = points[i];
    const [gx2, gz2] = points[(i + 1) % points.length];
    if (Math.hypot(gx2 - gx1, gz2 - gz1) < 0.05) continue;
    out.push({ id: `${prefix}_${i}`, gx1, gz1, gx2, gz2, materialId });
  }
  return out;
}

export const CAMPAIGN_MAP_SPECS: DeclarativeCampaignMapSpec[] = [
  ...CRIMSON_KEEP_MAP_SPECS,
  // ===========================================================================
  // Vecna Ch. 7 — Tomb of Wayward Souls: Section 1 (Portal, Crypt & Pillar Hall)
  // ===========================================================================
  {
    id: 'vecna-ch7-sec1-sanctum',
    campaign: 'vecna-eve-of-ruin',
    chapterLabel: 'Vecna • Ch. 7 (Sec 1)',
    title: 'Tomb of Wayward Souls — Section 1 (Portal & Pillar Hall)',
    subtitle: 'Overgrown Portal • Blue Crypt • Red Crystal Alcove • Prism Chamber • Four-Pillar Hall',
    gridW: 32,
    gridH: 18,
    mapUrl: '/assets/dungeon3d/prototypes/vecna_ch7/sec1_floor_clean.jpg',
    backdropTheme: 'cavern',
    reliefScale: 0.24,
    waterMode: 'off',
    waterLevel: -0.5,
    heroSpawn: { gx: 10, gz: 13, zoneId: 'sec1_pillar_hall' },
    rooms: [
      {
        id: 'sec1_pillar_hall',
        name: 'Four-Pillar Ruined Hall',
        gx: 6,
        gz: 9,
        w: 9,
        h: 8,
        floorMat: 'moss',
        wallMat: 'tomb_mossy_masonry',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Four weathered beveled pillars stand amid mossy cracked flagstones and scattered bones, flanked by a curved ribbed retaining wall.',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 'sec1_portal_sanctum',
        name: 'Overgrown Portal Sanctum',
        gx: 9,
        gz: 2,
        w: 14,
        h: 7,
        floorMat: 'moss',
        wallMat: 'tomb_portal_overgrown',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Vines spill over a carved circular stone portal humming with cold teal energy between two burning braziers.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 'sec1_prism_chamber',
        name: 'Prism Altar Chamber',
        gx: 24,
        gz: 2,
        w: 6,
        h: 6,
        floorMat: 'stone',
        wallMat: 'tomb_prism_temple',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'A glowing triangular crystal prism rests atop concentric stone rings, radiating warm amber light.',
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 'sec1_blue_crypt',
        name: 'Cobwebbed Blue Crypt',
        gx: 1,
        gz: 2,
        w: 7,
        h: 6,
        floorMat: 'crypt',
        wallMat: 'tomb_blue_crypt',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Cold blue mist clings to cobweb-draped flagstones leading toward a stepped stone sarcophagus dais.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 'sec1_red_alcove',
        name: 'Crimson Crystal Alcove',
        gx: 1,
        gz: 10,
        w: 4,
        h: 7,
        floorMat: 'volcanic',
        wallMat: 'tomb_crimson_cavern',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'A pulsing red crystal mounted on a carved plinth bathes this narrow fissure in blood-red light.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 'sec1_bone_corridor',
        name: 'Bone-Strewn Hallway',
        gx: 15,
        gz: 10,
        w: 6,
        h: 7,
        floorMat: 'stone',
        wallMat: 'tomb_bone_crypt_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Shattered skeletons and crumbled mortar choke the passage between the Four-Pillar Hall and the outer jungle ruins.',
        ambientMood: 'catacomb',
        discovered: true,
      },
    ],
    portals: [],
    extraWalls: [
      // T13: Blue Crypt (top-left) — closed 4-corner polyline
      ...wallChain('s1_bc', 'tomb_blue_crypt', [
        [1.5, 1.8],
        [7.9, 1.8],
        [6.8, 7.4],
        [1.5, 7.4],
      ], true),
      // T15: Crimson Crystal Alcove (bottom-left) — closed 4-corner polyline
      ...wallChain('s1_rc', 'tomb_crimson_cavern', [
        [1.4, 9.7],
        [4.6, 9.7],
        [4.6, 16.9],
        [1.4, 16.9],
      ], true),
      // T14: Four-Pillar Hall (bottom-left/center) — continuous ribbed west + mossy N/E/S polylines
      ...wallChain('s1_ph_rib', 'tomb_ribbed_wall', [
        [9.1, 9.0],
        [6.3, 10.6],
        [6.3, 15.2],
        [7.8, 16.7],
      ]),
      ...wallChain('s1_ph_south', 'tomb_mossy_masonry', [
        [7.8, 16.7],
        [13.5, 16.7],
        [14.5, 15.6],
        [14.5, 13.0],
        [15.5, 13.0],
      ]),
      ...wallChain('s1_ph_north', 'tomb_mossy_masonry', [
        [10.8, 8.3],
        [10.8, 9.5],
        [13.6, 9.5],
        [14.5, 11.1],
        [15.5, 11.1],
      ]),
      // T10: Bone-Strewn Hallway (bottom-center) — joined flush to T14 doorway jambs
      ...wallChain('s1_bh_top', 'tomb_bone_crypt_wall', [
        [15.5, 11.1],
        [15.5, 9.5],
        [20.4, 9.5],
        [20.4, 16.7],
      ]),
      ...wallChain('s1_bh_bot', 'tomb_bone_crypt_wall', [
        [15.5, 13.0],
        [15.5, 16.7],
        [20.4, 16.7],
      ]),
      // T12: Overgrown Portal Sanctum (top-center) — continuous perimeter joined to T14 & T11
      ...wallChain('s1_ps_outer', 'tomb_portal_overgrown', [
        [9.1, 9.0],
        [9.1, 5.2],
        [12.2, 2.1],
        [22.4, 2.1],
        [23.2, 3.4],
        [23.2, 7.7],
        [24.7, 7.7],
      ]),
      ...wallChain('s1_ps_south', 'tomb_portal_overgrown', [
        [10.8, 8.3],
        [21.7, 8.3],
        [21.7, 9.0],
      ]),
      // T11: Prism Altar Chamber (top-right) — continuous perimeter joined flush to T12 corridor
      ...wallChain('s1_pr_outer', 'tomb_prism_temple', [
        [24.7, 7.7],
        [24.7, 1.8],
        [29.6, 1.8],
        [29.6, 7.3],
        [26.2, 7.3],
        [26.2, 9.0],
        [21.7, 9.0],
      ]),
    ],
    props: [
      { id: 's1_pillar_nw', type: 'beveled_pillar', gx: 8.2, gz: 11.0, materialId: 'pillar_tomb_beveled' },
      { id: 's1_pillar_ne', type: 'beveled_pillar', gx: 11.9, gz: 11.0, materialId: 'pillar_tomb_beveled' },
      { id: 's1_pillar_sw', type: 'beveled_pillar', gx: 8.2, gz: 13.7, materialId: 'pillar_tomb_beveled' },
      { id: 's1_pillar_se', type: 'beveled_pillar', gx: 11.9, gz: 13.7, materialId: 'pillar_tomb_beveled' },
      { id: 's1_prism', type: 'prism_altar', gx: 26.5, gz: 4.7 },
      { id: 's1_red_crystal', type: 'red_crystal_pedestal', gx: 2.4, gz: 11.5 },
      { id: 's1_portal_brazier_l', type: 'torch', gx: 12.7, gz: 7.2 },
      { id: 's1_portal_brazier_r', type: 'torch', gx: 18.3, gz: 7.2 },
      { id: 's1_bones_1', type: 'bone_pile', gx: 18.4, gz: 12.6, scale: 0.95 },
      { id: 's1_bones_2', type: 'bone_pile', gx: 10.6, gz: 10.4, scale: 0.8 },
    ],
    enemies: [],
  },
  // ===========================================================================
  // Vecna Ch. 7 — Tomb of Wayward Souls: Section 2 (Music Hall, Serpent & Acid)
  // ===========================================================================
  {
    id: 'vecna-ch7-sec2-serpent',
    campaign: 'vecna-eve-of-ruin',
    chapterLabel: 'Vecna • Ch. 7 (Sec 2)',
    title: 'Tomb of Wayward Souls — Section 2 (Music Hall & Serpent Chamber)',
    subtitle: 'Hall of Musical Instruments • Serpent Relief Chamber • Acid Chasm • Crystal Octagon',
    gridW: 32,
    gridH: 18,
    mapUrl: '/assets/dungeon3d/prototypes/vecna_ch7/sec2_floor_clean.jpg',
    backdropTheme: 'cavern',
    reliefScale: 0.25,
    waterMode: 'off',
    waterLevel: -0.5,
    heroSpawn: { gx: 18, gz: 6, zoneId: 'sec2_serpent_chamber' },
    rooms: [
      {
        id: 'sec2_music_hall',
        name: 'Hall of Musical Instruments',
        gx: 0,
        gz: 7,
        w: 11,
        h: 4,
        floorMat: 'crypt',
        wallMat: 'tomb_purple_alcove',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Violet lantern light glints off eight carved alcoves holding silent ancient instruments along a dusty stone hall.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 'sec2_serpent_chamber',
        name: 'Serpent Relief Chamber',
        gx: 13,
        gz: 3,
        w: 11,
        h: 7,
        floorMat: 'moss',
        wallMat: 'tomb_serpent_stone',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Emerald braziers illuminate a multi-armed serpent relief carved into the circular flagstones of this damp chamber.',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 'sec2_acid_chasm',
        name: 'Glowing Acid Chasm & Bridge',
        gx: 26,
        gz: 4,
        w: 4,
        h: 13,
        floorMat: 'acid',
        wallMat: 'tomb_acid_chasm_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'A narrow cracked stone bridge spans a boiling green chasm emitting acrid vapor.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 'sec2_crystal_octagon',
        name: 'Octagonal Crystal Mirror Room',
        gx: 17,
        gz: 11,
        w: 4,
        h: 5,
        floorMat: 'crystal',
        wallMat: 'tomb_crystal_octagon_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Faceted gems ring an octagonal alcove facing a pale green mirrored basin.',
        ambientMood: 'crypt',
        discovered: true,
      },
    ],
    portals: [],
    extraWalls: [
      // T18-T19: Purple Music Hall (left) — sealed U-shaped polyline into corridor bend
      ...wallChain('s2_mh_outer', 'tomb_purple_alcove', [
        [11.1, 8.3],
        [9.0, 8.3],
        [9.0, 7.3],
        [0.2, 7.3],
        [0.2, 10.8],
        [12.6, 10.8],
      ]),
      // T17: Serpent Chamber (top-center) — continuous outer & inner polylines joined to Music Hall & Acid Chasm
      ...wallChain('s2_sc_north', 'tomb_serpent_stone', [
        [11.1, 8.3],
        [11.1, 4.0],
        [14.5, 2.6],
        [23.4, 2.6],
        [23.4, 3.4],
      ]),
      ...wallChain('s2_sc_south', 'tomb_serpent_stone', [
        [12.6, 10.8],
        [12.6, 5.5],
        [13.7, 5.5],
        [13.7, 9.7],
        [23.9, 9.7],
        [23.9, 5.3],
        [26.6, 5.3],
      ]),
      // T16: Acid Chasm (right) — continuous outer and inner retaining walls joined to T17 & T6
      ...wallChain('s2_ac_outer', 'tomb_acid_chasm_wall', [
        [23.4, 3.4],
        [29.9, 3.4],
        [29.9, 16.9],
        [19.3, 16.9],
        [19.3, 15.5],
      ]),
      ...wallChain('s2_ac_inner', 'tomb_acid_chasm_wall', [
        [26.6, 5.3],
        [26.6, 15.5],
        [19.3, 15.5],
      ]),
      // T6-T7: Octagonal Crystal Hub (bottom-center) — full octagonal enclosure with south corridor opening
      ...wallChain('s2_oc_left', 'tomb_crystal_octagon_wall', [
        [18.3, 16.9],
        [18.3, 14.3],
        [17.1, 13.1],
        [17.1, 11.7],
        [17.8, 10.9],
        [19.7, 10.9],
        [20.5, 11.7],
        [20.5, 13.1],
        [19.3, 14.3],
        [19.3, 15.5],
      ]),
    ],
    props: [
      { id: 's2_inst_horn', type: 'horn', gx: 1.5, gz: 7.4 },
      { id: 's2_inst_mandolin', type: 'canaith_mandolin', gx: 5.7, gz: 7.4 },
      { id: 's2_inst_flute', type: 'flute', gx: 7.8, gz: 7.4 },
      { id: 's2_inst_bagpipes', type: 'bagpipes', gx: 5.7, gz: 9.7 },
      { id: 's2_brazier_serp_l', type: 'green_brazier', gx: 14.7, gz: 8.6 },
      { id: 's2_brazier_serp_r', type: 'green_brazier', gx: 21.9, gz: 8.6 },
      { id: 's2_brazier_acid_nw', type: 'green_brazier', gx: 25.9, gz: 3.3 },
      { id: 's2_brazier_acid_ne', type: 'green_brazier', gx: 29.0, gz: 3.3 },
      { id: 's2_brazier_acid_sw', type: 'green_brazier', gx: 25.9, gz: 16.0 },
      { id: 's2_brazier_acid_se', type: 'green_brazier', gx: 29.0, gz: 16.0 },
    ],
    enemies: [],
  },
  // ===========================================================================
  // Vecna Ch. 7 — Tomb of Wayward Souls: Section 3 (Entrance, Devil Chasm & Sanctum)
  // ===========================================================================
  {
    id: 'vecna-ch7-sec3-entrance',
    campaign: 'vecna-eve-of-ruin',
    chapterLabel: 'Vecna • Ch. 7 (Sec 3)',
    title: 'Tomb of Wayward Souls — Section 3 (Entrance & Devil-Face Chasm)',
    subtitle: 'Jungle Entrance • Six-Brazier Room • Devil-Face Chasm • Symbol Cavern • Green Sanctum',
    gridW: 32,
    gridH: 18,
    mapUrl: '/assets/dungeon3d/prototypes/vecna_ch7/sec3_floor_clean.jpg',
    backdropTheme: 'forest',
    reliefScale: 0.28,
    waterMode: 'off',
    waterLevel: -0.5,
    heroSpawn: { gx: 27, gz: 10, zoneId: 'sec3_entrance_hall' },
    rooms: [
      {
        id: 'sec3_entrance_hall',
        name: 'Mossy Tomb Entrance',
        gx: 25,
        gz: 1,
        w: 5,
        h: 7,
        floorMat: 'moss',
        wallMat: 'tomb_entrance_moss',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Dense jungle brush gives way to a mossy green-lit stone threshold descending into Acererak’s tomb.',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 'sec3_brazier_room',
        name: 'Six-Brazier Chamber',
        gx: 15,
        gz: 13,
        w: 6,
        h: 4,
        floorMat: 'stone',
        wallMat: 'tomb_brazier_ashlar',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Six roaring iron braziers cast flickering shadows across this square antechamber.',
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 'sec3_devil_chasm',
        name: 'Devil-Face Chasm & Plank Bridge',
        gx: 14,
        gz: 2,
        w: 9,
        h: 9,
        floorMat: 'obsidian',
        wallMat: 'tomb_chasm_masonry',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Crossed timber beams bridge a yawning abyss beneath a massive carved green-eyed demon visage.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 'sec3_green_sanctum',
        name: 'Circular Green Sanctum',
        gx: 3,
        gz: 2,
        w: 9,
        h: 9,
        floorMat: 'runic',
        wallMat: 'tomb_green_sanctum_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'A luminous emerald focal orb pulses at the center of concentric carved rings flanked by four cardinal alcoves.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 'sec3_barrel_cavern',
        name: 'Symbol-Barrel Cavern',
        gx: 4,
        gz: 13,
        w: 10,
        h: 4,
        floorMat: 'wood',
        wallMat: 'tomb_cavern_timber',
        openSides: ['n', 's', 'e', 'w'],
        narration:
          'Splintered timber planks wind past six arcane barrels marked with glowing geometric runes.',
        ambientMood: 'catacomb',
        discovered: true,
      },
    ],
    portals: [],
    extraWalls: [
      // T1: Mossy Tomb Entrance Hall (top-right) — continuous U-shaped enclosure opening south to clearing
      ...wallChain('s3_eh', 'tomb_entrance_moss', [
        [25.6, 7.8],
        [25.6, 1.2],
        [30.0, 1.2],
        [30.0, 7.8],
      ]),
      // T2: Six-Brazier Chamber (bottom-center) — complete 4-sided enclosure with east doorway to clearing
      ...wallChain('s3_br', 'tomb_brazier_ashlar', [
        [20.5, 14.3],
        [20.5, 13.1],
        [15.7, 13.1],
        [15.7, 17.0],
        [20.5, 17.0],
        [20.5, 15.8],
      ]),
      // T3-T4: Diagonal Devil-Face Chasm (center) — complete apse + side retaining walls
      ...wallChain('s3_dc', 'tomb_chasm_masonry', [
        [20.5, 11.4],
        [13.6, 4.5],
        [15.0, 2.3],
        [17.2, 1.4],
        [24.1, 8.1],
      ]),
      // T8: Circular Green Sanctum (top-left) — full 12-vertex continuous perimeter around all 4 alcoves
      ...wallChain('s3_gs_nw', 'tomb_green_sanctum_wall', [
        [3.5, 5.7],
        [5.0, 4.2],
        [7.0, 2.8],
        [7.0, 1.7],
        [8.8, 1.7],
        [8.8, 2.8],
        [10.1, 2.8],
        [10.1, 0.2],
      ]),
      ...wallChain('s3_gs_ne', 'tomb_green_sanctum_wall', [
        [11.3, 0.2],
        [11.3, 4.2],
        [12.3, 5.7],
        [12.3, 7.1],
        [11.3, 8.2],
        [10.5, 9.6],
      ]),
      ...wallChain('s3_gs_sw', 'tomb_green_sanctum_wall', [
        [3.5, 5.7],
        [3.5, 7.3],
        [5.0, 8.8],
        [6.8, 10.1],
        [6.8, 11.1],
        [8.7, 11.1],
        [8.7, 10.1],
      ]),
      // T5: Symbol-Barrel Cavern (bottom-left) — continuous sealed cavern loop around barrels
      ...wallChain('s3_bc', 'tomb_cavern_timber', [
        [10.6, 13.8],
        [3.7, 13.4],
        [3.2, 14.9],
        [3.7, 16.5],
        [12.8, 16.5],
        [14.0, 14.4],
      ]),
    ],
    props: [
      // Six-Brazier Chamber (2 rows of 3)
      { id: 's3_b_1', type: 'torch', gx: 16.4, gz: 13.7 },
      { id: 's3_b_2', type: 'torch', gx: 17.4, gz: 13.7 },
      { id: 's3_b_3', type: 'torch', gx: 18.4, gz: 13.7 },
      { id: 's3_b_4', type: 'torch', gx: 16.4, gz: 15.1 },
      { id: 's3_b_5', type: 'torch', gx: 17.4, gz: 15.1 },
      { id: 's3_b_6', type: 'torch', gx: 18.4, gz: 15.1 },
      // Devil-Face Chasm corner braziers
      { id: 's3_dc_b1', type: 'torch', gx: 13.7, gz: 3.4 },
      { id: 's3_dc_b2', type: 'torch', gx: 16.1, gz: 1.2 },
      { id: 's3_dc_b3', type: 'torch', gx: 22.6, gz: 7.5 },
      { id: 's3_dc_b4', type: 'torch', gx: 20.0, gz: 10.2 },
      // Circular Green Sanctum central emerald light
      { id: 's3_gs_core', type: 'green_brazier', gx: 7.4, gz: 6.0 },
    ],
    enemies: [],
  },

  // ===========================================================================
  // Vecna Ch. 7 — Map 7.4: T22 Vortex Bridge Puzzle (True 3D Suspended Span)
  // ===========================================================================
  {
    id: 'veor-ch7-vortex-bridge',
    campaign: 'vecna-eve-of-ruin',
    chapterLabel: 'Vecna • Ch. 7 (T22)',
    title: 'Map 7.4: T22 Vortex Bridge Puzzle (3D Abyss)',
    subtitle: '15 ft Suspended Eight-Schools Rune Bridge over Live Gravity Vortex',
    gridW: 22,
    gridH: 20,
    mapUrl: '/assets/dungeon3d/prototypes/vecna_ch7/t22_vortex_abyss.jpg',
    backdropTheme: 'astral',
    biomeId: 'crypt_vault',
    disableFogOfWar: true,
    reliefScale: 0.25,
    waterMode: 'off',
    waterLevel: -0.5,
    heroSpawn: { gx: 2, gz: 9.5, zoneId: 'vortex_west_ledge', elevationFt: 15 },
    rooms: [
      {
        id: 'vortex_west_ledge',
        name: 'West Entry Ledge (Concealed Clue)',
        gx: 0,
        gz: 6,
        w: 4,
        h: 8,
        floorMat: 'stone',
        wallMat: 'tomb_chasm_masonry',
        openSides: ['e'],
        narration:
          'A dull roar fills this hexagonal chamber. A suspended bridge of engraved, colored limestone tiles spans a churning pitch-black gravity vortex 60 feet below. Flying speed is reduced to 0.',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 'vortex_bridge_span',
        name: 'T22: Suspended Vortex Bridge of Eight Schools',
        gx: 4,
        gz: 7,
        w: 14,
        h: 6,
        floorMat: 'stone',
        wallMat: 'tomb_chasm_masonry',
        openSides: ['n', 's', 'w', 'e'],
        narration:
          'Only Evocation (crimson red) and Transmutation (amber orange) tiles hold weight; stepping on any decoy school shatters the tile into the abyss for 8d8 force damage.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 'vortex_east_ledge',
        name: 'East Ledge (Toward T23 Arcane Laboratory)',
        gx: 18,
        gz: 6,
        w: 4,
        h: 8,
        floorMat: 'stone',
        wallMat: 'tomb_chasm_masonry',
        openSides: ['w'],
        narration:
          'Beyond the far cliff ledge, Acererak’s tall glass simulacrum cylinders glow faintly inside the Arcane Laboratory.',
        ambientMood: 'catacomb',
        discovered: true,
      },
    ],
    portals: [],
    platforms: [
      {
        id: 'vortex_plat_west',
        label: 'West Entry Cliff Ledge (15 ft)',
        gx: 0,
        gz: 6,
        widthSquares: 4,
        depthSquares: 8,
        elevationFt: 15,
        style: 'stone_dais',
      },
      {
        id: 'vortex_plat_bridge',
        label: 'T22: Suspended Eight-Schools Rune Tile Bridge (15 ft)',
        gx: 4,
        gz: 8,
        widthSquares: 14,
        depthSquares: 4,
        elevationFt: 15,
        style: 'rune_tile_bridge',
        vortexBelow: true,
        tileTextureUrl: '/assets/dungeon3d/prototypes/vecna_ch7/t22_bridge_tiles.jpg',
        tileCols: 14,
        tileRows: 4,
        safeTiles: [
          [8, 0], [9, 0], [10, 0],
          [2, 1], [3, 1], [4, 1], [7, 1], [8, 1], [11, 1],
          [0, 2], [1, 2], [4, 2], [7, 2], [12, 2], [13, 2],
          [5, 3], [6, 3], [7, 3],
        ],
      },
      {
        id: 'vortex_plat_east',
        label: 'East Cliff Ledge (15 ft)',
        gx: 18,
        gz: 6,
        widthSquares: 4,
        depthSquares: 8,
        elevationFt: 15,
        style: 'stone_dais',
      },
    ],
    props: [
      { id: 'vortex_brazier_w1', type: 'green_brazier', gx: 1.5, gz: 7 },
      { id: 'vortex_brazier_w2', type: 'green_brazier', gx: 1.5, gz: 13 },
      { id: 'vortex_brazier_w3', type: 'green_brazier', gx: 3.5, gz: 7.4 },
      { id: 'vortex_brazier_w4', type: 'green_brazier', gx: 3.5, gz: 12.6 },
      { id: 'vortex_brazier_e1', type: 'green_brazier', gx: 18.5, gz: 7.4 },
      { id: 'vortex_brazier_e2', type: 'green_brazier', gx: 18.5, gz: 12.6 },
      { id: 'vortex_brazier_e3', type: 'green_brazier', gx: 20.5, gz: 7 },
      { id: 'vortex_brazier_e4', type: 'green_brazier', gx: 20.5, gz: 13 },
      { id: 'vortex_cyl_preview', type: 'simulacrum_cylinder', gx: 20, gz: 10 },
    ],
    interactables: [
      {
        id: 'vortex_int_clue',
        type: 'shrine',
        label: 'Invisible Inscription (See Invisibility): "The vortex eats all magic, save for that from which it was born."',
        gx: 3,
        gz: 10,
        rewardBuff: 'Evocation (Red) & Transmutation (Orange) Safe Path Revealed',
      },
    ],
    enemies: [],
  },
];

// ===========================================================================
// Unified Stitched Map: Vecna Ch. 7 — Full Tomb of Wayward Souls (T1–T27 True North)
// Composes Sections 1–3 + T19–T27 via exact rigid transforms matching tomb_full_t1_t27_floor.jpg
// ===========================================================================
function buildUnifiedTombT1T27Spec(): DeclarativeCampaignMapSpec {
  const sec1 = CAMPAIGN_MAP_SPECS.find((s) => s.id === 'vecna-ch7-sec1-sanctum')!;
  const sec2 = CAMPAIGN_MAP_SPECS.find((s) => s.id === 'vecna-ch7-sec2-serpent')!;
  const sec3 = CAMPAIGN_MAP_SPECS.find((s) => s.id === 'vecna-ch7-sec3-entrance')!;

  const r2 = (n: number) => Math.round(n * 100) / 100;
  // Exact 48x64 grid transforms matching tomb_full_t1_t27_floor.jpg (3072x4096 @ 64px/sq)
  const xformSec1 = (gx: number, gz: number) => ({
    gx: r2(7.0 + (1 - gz / 18) * 18.0),
    gz: r2(17.0 + (gx / 32) * 32.0),
  });
  const xformSec2 = (gx: number, gz: number) => ({
    gx: r2(27.5 + (1 - gz / 18) * 18.0),
    gz: r2(31.0 + (gx / 32) * 32.0),
  });
  const xformSec3 = (gx: number, gz: number) => ({
    gx: r2(1.0 + (1 - gx / 32) * 28.0),
    gz: r2(47.25 + (gz / 18) * 15.75),
  });

  const mapWalls = (
    spec: DeclarativeCampaignMapSpec,
    prefix: string,
    fn: (gx: number, gz: number) => { gx: number; gz: number }
  ) =>
    (spec.extraWalls || []).map((w) => {
      const p1 = fn(w.gx1, w.gz1);
      const p2 = fn(w.gx2, w.gz2);
      return { ...w, id: `${prefix}_${w.id}`, gx1: p1.gx, gz1: p1.gz, gx2: p2.gx, gz2: p2.gz };
    });

  const mapProps = (
    spec: DeclarativeCampaignMapSpec,
    prefix: string,
    fn: (gx: number, gz: number) => { gx: number; gz: number }
  ) =>
    (spec.props || []).map((p) => {
      const c = fn(p.gx + 0.5, p.gz + 0.5);
      return { ...p, id: `${prefix}_${p.id}`, gx: r2(c.gx - 0.5), gz: r2(c.gz - 0.5) };
    });

  return {
    id: 'vecna-ch7-tomb-unified',
    campaign: 'vecna-eve-of-ruin',
    chapterLabel: 'Vecna • Ch. 7 (Full T1–T27)',
    title: 'Tomb of Wayward Souls — Full Unified Dungeon (T1–T27)',
    subtitle: 'Complete True-North Map • 20 Per-Room PBR Wall Sets • PDF Doors, Secret Doors & Portals',
    gridW: 48,
    gridH: 64,
    mapUrl: '/assets/dungeon3d/campaigns/vecna_ch7_tomb_unified_floor.jpg',
    backdropTheme: 'forest',
    reliefScale: 0.24,
    waterMode: 'off',
    waterLevel: -0.5,
    heroSpawn: { gx: 5, gz: 57, zoneId: 't1_entrance' },
    rooms: [
      {
        id: 't1_entrance',
        name: 'T1: False Entrance (Explosion Trap)',
        gx: 2,
        gz: 48,
        w: 5,
        h: 7,
        floorMat: 'moss',
        wallMat: 'tomb_entrance_moss',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'This wide corridor ends at two false stone doors; the archaeologists posted symbols for "danger" and "fire."',
        dmNotes: 'Explosion Trap (DC 18 Investigation to spot runes, DC 18 Dispel/Thieves\' Tools). Opening the false doors triggers a 20-ft fireball blast (8d6 fire, DC 17 DEX save).',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't2_braziers',
        name: 'T2: False Entrance (Arrow Trap)',
        gx: 10,
        gz: 58,
        w: 5,
        h: 4,
        floorMat: 'stone',
        wallMat: 'tomb_brazier_ashlar',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Pockmarked walls hide spring-loaded arrows. Scrawled on the fake doors: "the blue one craves your magic."',
        dmNotes: 'Pressure-plate Arrow Trap (DC 17 Perception): +9 to hit, 4d6 piercing. Clue points to feeding spell slots to the Great Blue Devil in T4.',
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 't3_t4_devil_chasm',
        name: 'T3–T4: Tomb Entrance & Great Blue Devil',
        gx: 8,
        gz: 49,
        w: 9,
        h: 8,
        floorMat: 'obsidian',
        wallMat: 'tomb_chasm_masonry',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'A wooden plank spans a 10-ft spike pit (hidden door to T5 below) toward the azure Great Blue Devil mosaic.',
        dmNotes: 'T3 Spike Pit (20 ft deep, 4d6 piercing + 2d6 bludgeoning; hidden door in NE pit wall to T5, DC 18 Perception). T4 Great Blue Devil: mouth is a one-way portal to T14; casting 6+ total spell slot levels into the mosaic unlocks the Devil\'s Door to T6.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 't5_barrels',
        name: 'T5: Cave of Seven Casks',
        gx: 15,
        gz: 58,
        w: 10,
        h: 4,
        floorMat: 'wood',
        wallMat: 'tomb_cavern_timber',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Seven symbol-marked casks line crooked floorboards over a basement tunnel to T8 (Red Square = Gaseous Form).',
        dmNotes: 'Seven Casks puzzle: Red Square cask grants Gaseous Form to seep through floorboard cracks into the dirt tunnel leading to T8. Other casks deal poison/acid or polymorph effects.',
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't8_nexus',
        name: 'T8: Room of Myriad Archways',
        gx: 18,
        gz: 49,
        w: 9,
        h: 8,
        floorMat: 'runic',
        wallMat: 'tomb_green_sanctum_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Eight stone archways ring this misty nexus: 4 physical tunnels (T5, T7, T9, T11) and 4 one-way portals (T3, T14, T20a, T20b).',
        dmNotes: 'Four cardinal archways are one-way glowing portals: North → T3 Entrance, South → T14 Juggernaut Arena, East → T20a Void Closet (Sphere of Annihilation!), West → T20b Void Closet (Sphere of Annihilation!).',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't9_t10_bones',
        name: 'T9–T10: Forest Mirage & Crushing Room',
        gx: 8,
        gz: 32,
        w: 7,
        h: 14,
        floorMat: 'stone',
        wallMat: 'tomb_bone_crypt_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Abalahin the treant’s illusory glade (T9) opens north into a 20-ft crushing-ceiling trap hall (T10).',
        dmNotes: 'T9 Forest Mirage: Abalahin (Treant) guards an illusory woodland with Will-o\'-Wisps and Poisonous Snakes. T10 Crushing Room: ceiling drops when creatures pass the midpoint (DC 18 DEX save or 6d10 bludgeoning).',
        trayMonsters: ['Treant', '2x Will-o\'-Wisp', 'Swarm of Poisonous Snakes'],
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't14_pillars',
        name: 'T14: Juggernaut Arena',
        gx: 8,
        gz: 23,
        w: 8,
        h: 9,
        floorMat: 'moss',
        wallMat: 'tomb_mossy_masonry',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Two rolling granite juggernauts prowl between obsidian pillars; a hidden door in the north wall conceals T15.',
        dmNotes: 'Two Granite Juggernauts activate when anyone enters the arena (or emerges from the T4/T8 portal). Destroying the red crystal in T15 disables both juggernauts. Hidden door in north wall (DC 18 Perception) leads to T15.',
        trayMonsters: ['2x Granite Juggernaut'],
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't15_crimson',
        name: 'T15: Juggernaut Control Room',
        gx: 8,
        gz: 18,
        w: 7,
        h: 4,
        floorMat: 'volcanic',
        wallMat: 'tomb_crimson_cavern',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Concealed behind a hidden door, a runed triangular stone topped with a pulsing red diamond powers T14’s juggernauts.',
        dmNotes: 'Red Diamond Control Crystal (AC 15, 30 HP, immune to poison/psychic): shattering it immediately deactivates the Granite Juggernauts in T14.',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 't12_portal',
        name: 'T12: Room of Respite',
        gx: 16,
        gz: 26,
        w: 7,
        h: 14,
        floorMat: 'moss',
        wallMat: 'tomb_portal_overgrown',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'A safe sanctuary with a healing fountain (6d6 HP); a hidden door at the north end conceals T13.',
        dmNotes: 'Safe short-rest sanctuary. Drinking from the glowing fountain restores 6d6 HP once per creature per day. Hidden door in the north wall (DC 17 Perception) leads to T13.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't13_crypt',
        name: 'T13: Celestial Sky Mirage',
        gx: 17,
        gz: 18,
        w: 6,
        h: 7,
        floorMat: 'crypt',
        wallMat: 'tomb_blue_crypt',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Concealed by a hidden door, an illusory starry night sky hides a trapped black box holding the Ring of Golden Stars.',
        dmNotes: 'Trapped black stone box (DC 19 Investigation/Thieves\' Tools): opening without disarming triggers a Psychic Lance backlash (6d6 psychic, DC 17 INT save). Contains Ring of Golden Stars.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't11_prism',
        name: 'T11: Strange Altar',
        gx: 17,
        gz: 41,
        w: 6,
        h: 6,
        floorMat: 'stone',
        wallMat: 'tomb_prism_temple',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'A triangular altar holds gold, silver, and lead chests; removing treasure without equal payment triggers its curse.',
        dmNotes: 'Triangular Prism Altar: taking items without leaving equal value curses the thief (disadvantage on saves until Remove Curse or payment returned).',
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 't6_t7_octagon',
        name: 'T6–T7: Hall of Gemstones & Skeleton Closet',
        gx: 28,
        gz: 47,
        w: 6,
        h: 5,
        floorMat: 'crystal',
        wallMat: 'tomb_crystal_octagon_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Prying the true emerald into the wave statue unlocks the south door to T16; a hidden door in T7 links back to T8.',
        dmNotes: 'T6 Gemstone Puzzle: socket the real emerald into the wave statue to unlock the gold south door to T16. T7 Skeleton Closet has a hidden west door (DC 17 Perception) returning to T8.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't16_acid',
        name: 'T16: Acid Pit Crossing',
        gx: 28,
        gz: 56,
        w: 14,
        h: 5,
        floorMat: 'acid',
        wallMat: 'tomb_acid_chasm_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Gust nozzles blast across a 3-ft stone bridge spanning a 10-ft pit of boiling green acid.',
        dmNotes: 'Acid Pit Hazard: Wind nozzles trigger on the bridge (DC 17 STR save or pushed into the boiling acid pit: 6d10 acid damage at start of turn).',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 't17_serpent',
        name: 'T17: Jade Serpent Guardians’ Chamber',
        gx: 35,
        gz: 44,
        w: 8,
        h: 11,
        floorMat: 'moss',
        wallMat: 'tomb_serpent_stone',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'A six-armed jade marilith statue and two cobra statues guard the sacred Sword of Sharpness.',
        dmNotes: 'Disturbing the Sword of Sharpness animates the Jade Marilith construct and two Jade Spirit Nagas (cobras). Deploy from tray when the party touches the dais.',
        trayMonsters: ['Marilith', '2x Spirit Naga'],
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't18_music',
        name: 'T18: Hall of Discordance',
        gx: 34,
        gz: 31,
        w: 5,
        h: 11,
        floorMat: 'crypt',
        wallMat: 'tomb_purple_alcove',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Eight musical instruments lead north to the locked Mask Door ("Pay the toll, in blood or in song") into T19.',
        dmNotes: 'Mask Door Puzzle: DC 20 Performance on one of the instruments OR place hands inside both bronze masks (takes 4d10 slashing damage) to unlock the north door into T19.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't19_library',
        name: 'T19: Library & T20a/T20b Void Closets',
        gx: 30,
        gz: 28,
        w: 14,
        h: 5,
        floorMat: 'wood',
        wallMat: 'tomb_library_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Five skeletal golem guardians watch shelves holding the Manual of Bodily Health and the Draconic key clue. Two locked Void Closets flank the south corners.',
        dmNotes: 'Skeletal Warrior Statues animate if books are stolen without speaking the passphrase. T20a & T20b Void Closets (locked DC 15 Sleight of Hand / Knock) each contain a Sphere of Annihilation.',
        trayMonsters: ['5x Skeletal Warrior Statue', 'Stone Golem'],
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 't21_mirage',
        name: 'T21: Phantasmal Mirage',
        gx: 30,
        gz: 17,
        w: 5,
        h: 11,
        floorMat: 'crypt',
        wallMat: 'tomb_blue_crypt',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Undispellable magical darkness and eerie whispers hide an abandoned study along the western bypass.',
        dmNotes: 'Undispellable magical darkness fills this corridor (Truesight or Devil\'s Sight pierces it). Safe bypass around the T22 Vortex Bridge.',
        ambientMood: 'crypt',
        discovered: true,
      },
      {
        id: 't22_vortex',
        name: 'T22: Vortex Bridge of Eight Schools',
        gx: 37,
        gz: 20,
        w: 7,
        h: 8,
        floorMat: 'runic',
        wallMat: 'tomb_vortex_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Only Evocation (red) and Transmutation (orange) tiles hold weight above the churning 60-ft gravity vortex.',
        dmNotes: 'Vortex Bridge Puzzle: Only Evocation (red) and Transmutation (orange) runes support weight. Stepping on any other school pulls the creature into the 60-ft gravity vortex (6d6 force damage, DC 18 DEX save to catch the ledge).',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 't23_lab',
        name: 'T23: Arcane Laboratory',
        gx: 32,
        gz: 23,
        w: 5,
        h: 5,
        floorMat: 'volcanic',
        wallMat: 'tomb_arcane_lab_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Three tall glass simulacrum cylinders glow crimson beside a trapped desk holding a rose quartz Crystal Ball and Acererak’s notes.',
        dmNotes: 'Arcane Lab: Contains rose quartz Crystal Ball and Acererak\'s simulacrum notes explaining Rerak\'s flaw. Desk drawer is warded with Glyph of Warding (5d8 thunder, DC 18 DEX).',
        ambientMood: 'boss',
        discovered: true,
      },
      {
        id: 't24_trench',
        name: 'T24: Underwater Trench Mirage',
        gx: 39,
        gz: 16,
        w: 5,
        h: 4,
        floorMat: 'acid',
        wallMat: 'tomb_entrance_moss',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'An illusory deep-ocean trench with a hostile giant shark guards the northeast turn toward T25.',
        dmNotes: 'Illusory underwater trench (DC 18 Investigation to see through). A Giant Shark attacks creatures crossing the chamber.',
        trayMonsters: ['Giant Shark'],
        ambientMood: 'catacomb',
        discovered: true,
      },
      {
        id: 't25_crypt_doors',
        name: 'T25: Crypt Doors Antechamber',
        gx: 34,
        gz: 11,
        w: 6,
        h: 5,
        floorMat: 'stone',
        wallMat: 'tomb_rerak_crypt_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Massive platinum-ringed double doors unlock when aligned to spell "die" in Draconic (or trigger a knockout-gas trap).',
        dmNotes: 'Draconic Combination Door: Align rings to spell "die" in Draconic (clue in T19 Library) or DC 25 Sleight of Hand / Knock. Forcing triggers Knockout Gas (DC 18 CON save or unconscious 1 minute).',
        ambientMood: 'normal',
        discovered: true,
      },
      {
        id: 't26_rerak_crypt',
        name: 'T26: Rerak’s Crypt',
        gx: 31,
        gz: 5,
        w: 12,
        h: 6,
        floorMat: 'moss',
        wallMat: 'tomb_rerak_crypt_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Six pedestals of false treasures ring a black throne where Rerak, Acererak’s resentful false lich simulacrum, awaits.',
        dmNotes: 'BOSS ENCOUNTER: Rerak (False Lich) carries the platinum skeleton key to T27. Uses Power Word Kill, Finger of Death, Disintegrate, Cloudkill, Globe of Invulnerability, and Paralyzing Touch.',
        trayMonsters: ['Rerak'],
        ambientMood: 'boss',
        isBossRoom: true,
        discovered: true,
      },
      {
        id: 't27_vault',
        name: 'T27: Crypt Vault (Sixth Rod Piece)',
        gx: 34,
        gz: 1,
        w: 5,
        h: 4,
        floorMat: 'stone',
        wallMat: 'tomb_rerak_crypt_wall',
        openSides: ['n', 's', 'e', 'w'],
        narration: 'Behind Rerak’s platinum door lies the sixth piece of the Rod of Seven Parts draped in a Robe of Stars, with a locked exit tunnel north.',
        dmNotes: 'Reward Vault: Sixth Piece of the Rod of Seven Parts + Robe of Stars. Unlocked with Rerak\'s platinum skeleton key; northern exit leads out of the Tomb.',
        ambientMood: 'normal',
        discovered: true,
      },
    ],
    portals: [],
    extraWalls: [
      ...mapWalls(sec3, 'u3', xformSec3),
      ...mapWalls(sec1, 'u1', xformSec1),
      ...mapWalls(sec2, 'u2', xformSec2),

      // --- Stitch-seam physical tunnel connectors (T8->T11, T8->T6/T7) ---
      ...wallChain('u_seam_t8_t11_w', 'tomb_green_sanctum_wall', [[19.11, 47.43], [19.11, 46.6]]),
      ...wallChain('u_seam_t8_t11_e', 'tomb_green_sanctum_wall', [[20.16, 47.43], [20.16, 46.6]]),
      ...wallChain('u_seam_t8_t6_n', 'tomb_crystal_octagon_wall', [[25.94, 52.24], [28.6, 49.3]]),
      ...wallChain('u_seam_t8_t6_s', 'tomb_crystal_octagon_wall', [[25.94, 53.64], [28.6, 50.3]]),

      // --- T19 Library + T20a/T20b Void Closets (z: 27..33, x: 30..44) ---
      ...wallChain('u_t19_south_w', 'tomb_library_wall', [[36.0, 32.8], [30.5, 32.8], [30.5, 28.4], [32.2, 28.4]]),
      ...wallChain('u_t19_south_e', 'tomb_library_wall', [[38.4, 32.8], [44.2, 32.8], [44.2, 28.4], [42.0, 28.4]]),
      ...wallChain('u_t19_north_mid', 'tomb_library_wall', [[33.4, 28.4], [39.5, 28.4]]),

      // --- T21 Phantasmal Mirage West Bypass (x: 30.5..34.8, z: 16.5..28.4) ---
      ...wallChain('u_t21_outer', 'tomb_blue_crypt', [[30.5, 28.4], [30.5, 16.5], [36.0, 16.5]]),
      ...wallChain('u_t21_inner', 'tomb_blue_crypt', [[32.2, 28.4], [32.2, 26.8]]),
      ...wallChain('u_t21_inner_top', 'tomb_blue_crypt', [[34.6, 22.8], [34.6, 18.2], [39.2, 18.2]]),

      // --- T23 Arcane Laboratory (red octagonal room, x: 32.2..37.0, z: 22.8..27.4) ---
      ...wallChain('u_t23_lab', 'tomb_arcane_lab_wall', [
        [36.5, 26.4], [35.4, 27.4], [33.2, 27.4], [32.2, 26.2],
        [32.2, 24.0], [33.4, 22.8], [35.8, 22.8], [36.5, 24.4],
      ]),

      // --- T22 Vortex Bridge (hexagonal arcane chamber, x: 36.8..44.2, z: 19.6..28.4) ---
      ...wallChain('u_t22_west', 'tomb_vortex_wall', [[39.5, 28.4], [37.4, 26.6], [37.4, 21.4], [39.2, 19.6]]),
      ...wallChain('u_t22_east', 'tomb_vortex_wall', [[42.0, 28.4], [44.0, 26.6], [44.0, 21.4], [42.4, 19.6]]),

      // --- T24 Underwater Trench Mirage (x: 39.2..44.4, z: 16.2..19.6) ---
      ...wallChain('u_t24_outer', 'tomb_entrance_moss', [[42.4, 19.6], [44.4, 19.6], [44.4, 16.2], [38.2, 16.2]]),

      // --- T25 Crypt Doors Antechamber (x: 34.4..39.8, z: 10.9..16.5) ---
      ...wallChain('u_t25_west', 'tomb_rerak_crypt_wall', [[36.0, 16.5], [36.0, 14.4], [34.4, 13.0], [34.4, 11.2], [36.2, 11.2], [36.2, 10.9]]),
      ...wallChain('u_t25_east', 'tomb_rerak_crypt_wall', [[38.2, 16.2], [38.2, 14.4], [39.8, 13.0], [39.8, 11.2], [38.0, 11.2], [38.0, 10.9]]),

      // --- T26 Rerak's Hexagonal Crypt (x: 31.2..43.0, z: 5.0..10.9) ---
      ...wallChain('u_t26_west', 'tomb_rerak_crypt_wall', [
        [36.2, 10.9], [36.2, 10.6], [33.2, 10.6], [31.2, 7.9], [33.2, 5.2], [36.2, 5.2], [36.2, 5.0],
      ]),
      ...wallChain('u_t26_east', 'tomb_rerak_crypt_wall', [
        [38.0, 10.9], [38.0, 10.6], [41.0, 10.6], [43.0, 7.9], [41.0, 5.2], [38.0, 5.2], [38.0, 5.0],
      ]),

      // --- T27 Crypt Vault & Exit Tunnel (x: 34.5..39.7, z: 0.8..5.0) ---
      ...wallChain('u_t27_west', 'tomb_rerak_crypt_wall', [[36.2, 5.0], [36.2, 4.8], [34.5, 4.8], [34.5, 1.8], [36.4, 1.8], [36.4, 0.8]]),
      ...wallChain('u_t27_east', 'tomb_rerak_crypt_wall', [[38.0, 5.0], [38.0, 4.8], [39.7, 4.8], [39.7, 1.8], [37.8, 1.8], [37.8, 0.8]]),

      // =========================================================================
      // PDF INTERACTIVE HIDDEN DOORS & LOCKED PUZZLE DOORS (Bridging All Gaps)
      // =========================================================================
      // Hidden Door: T14 (Juggernaut Arena) <-> T15 (Red Control Room)
      { id: 'door_secret_t14_t15', gx1: 10.6, gz1: 22.8, gx2: 12.2, gz2: 22.8, materialId: 'door_stone', wallType: 'secret_door', doorState: 'closed' },
      // Hidden Door: T12 (Room of Respite) <-> T13 (Blue Celestial Sky Mirage)
      { id: 'door_secret_t12_t13', gx1: 19.6, gz1: 25.0, gx2: 21.2, gz2: 25.0, materialId: 'door_stone', wallType: 'secret_door', doorState: 'closed' },
      // Hidden Door: T3 (Spike Pit NE wall) -> T5 (Cave of Seven Casks)
      { id: 'door_secret_t3_t5', gx1: 14.5, gz1: 54.0, gx2: 15.6, gz2: 55.1, materialId: 'door_stone', wallType: 'secret_door', doorState: 'closed' },
      // Hidden Door: T7 (Skeleton Closet) <-> T8 (Room of Myriad Archways SE)
      { id: 'door_secret_t7_t8', gx1: 27.6, gz1: 49.4, gx2: 27.6, gz2: 50.8, materialId: 'door_stone', wallType: 'secret_door', doorState: 'closed' },
      // Locked Puzzle Door: T4 (Great Blue Devil — 6 spell slot levels) -> T6
      { id: 'door_locked_t4_t6', gx1: 16.4, gz1: 50.4, gx2: 17.6, gz2: 51.6, materialId: 'door_arcane', wallType: 'door', doorState: 'locked' },
      // Locked Puzzle Door: T6 (Emerald Wave Statue) -> T16 (Acid Pit)
      { id: 'door_locked_t6_t16', gx1: 29.0, gz1: 51.2, gx2: 30.8, gz2: 51.2, materialId: 'door_gold', wallType: 'door', doorState: 'locked' },
      // Locked Mask Door: T18 (Purple Music Hall — "Pay the toll, in blood or in song") -> T19 (Library)
      { id: 'door_locked_t18_t19', gx1: 36.0, gz1: 32.8, gx2: 38.4, gz2: 32.8, materialId: 'door_gold', wallType: 'door', doorState: 'locked' },
      // Locked Void Closets: T19 -> T20a & T20b (DC 15 Sleight of Hand / Knock)
      { id: 'door_locked_t20a', gx1: 31.2, gz1: 32.8, gx2: 32.6, gz2: 32.8, materialId: 'door_iron', wallType: 'door', doorState: 'locked' },
      { id: 'door_locked_t20b', gx1: 41.4, gz1: 32.8, gx2: 42.8, gz2: 32.8, materialId: 'door_iron', wallType: 'door', doorState: 'locked' },
      // Locked Draconic Combination Double Door: T25 -> T26 (Rerak's Crypt)
      { id: 'door_locked_t25_t26', gx1: 36.2, gz1: 10.9, gx2: 38.0, gz2: 10.9, materialId: 'door_gold', wallType: 'door', doorState: 'locked' },
      // Locked Platinum Vault Door: T26 -> T27 (requires Rerak's platinum skeleton key)
      { id: 'door_locked_t26_t27', gx1: 36.2, gz1: 5.0, gx2: 38.0, gz2: 5.0, materialId: 'door_arcane', wallType: 'door', doorState: 'locked' },
      // Locked Platinum Exit Door: T27 -> Beach Tunnel
      { id: 'door_locked_t27_exit', gx1: 36.4, gz1: 1.8, gx2: 37.8, gz2: 1.8, materialId: 'door_arcane', wallType: 'door', doorState: 'locked' },
    ],
    props: [
      ...mapProps(sec3, 'u3', xformSec3),
      ...mapProps(sec1, 'u1', xformSec1),
      ...mapProps(sec2, 'u2', xformSec2),
      // T19-T27 atmospheric lighting & hero props
      { id: 'u_t19_torch_w', type: 'torch', gx: 33.4, gz: 29.8 },
      { id: 'u_t19_torch_e', type: 'torch', gx: 40.8, gz: 29.8 },
      { id: 'u_t22_brazier_sw', type: 'green_brazier', gx: 38.0, gz: 26.2 },
      { id: 'u_t22_brazier_se', type: 'green_brazier', gx: 43.2, gz: 26.2 },
      { id: 'u_t22_brazier_nw', type: 'green_brazier', gx: 38.0, gz: 21.2 },
      { id: 'u_t22_brazier_ne', type: 'green_brazier', gx: 43.2, gz: 21.2 },
      { id: 'u_t25_brazier_w', type: 'torch', gx: 35.0, gz: 12.0 },
      { id: 'u_t25_brazier_e', type: 'torch', gx: 39.0, gz: 12.0 },
      { id: 'u_t26_brazier_w', type: 'green_brazier', gx: 35.4, gz: 8.4 },
      { id: 'u_t26_brazier_e', type: 'green_brazier', gx: 38.8, gz: 8.4 },
      { id: 'u_t27_chest', type: 'treasure_chest', gx: 37.1, gz: 3.1 },
    ],
    animatedFeatures: [
      // Keep only the 3 core environmental hazards (Boiling Acid Pit, Gravity Vortex, Underwater Trench)
      {
        id: 'ch7_af_t16_acid_pit',
        type: 'toxic',
        gx: 35.0,
        gz: 58.5,
        radiusSq: 5.5,
        polygonGrid: [
          [29.2, 56.4],
          [40.8, 56.4],
          [40.8, 60.6],
          [29.2, 60.6],
        ],
        intensity: 1.35,
        speed: 1.15,
        opacity: 0.72,
        color: '#22c55e',
        label: 'T16 Boiling Acid Pit',
      },
      {
        id: 'ch7_af_t22_gravity_vortex',
        type: 'arcane',
        gx: 40.7,
        gz: 24.0,
        radiusSq: 3.1,
        intensity: 1.6,
        speed: 1.8,
        opacity: 0.82,
        color: '#a855f7',
        label: 'T22 Gravity Vortex',
      },
      {
        id: 'ch7_af_t24_trench_water',
        type: 'water',
        gx: 41.5,
        gz: 17.9,
        radiusSq: 2.3,
        polygonGrid: [
          [38.5, 16.3],
          [44.3, 16.3],
          [44.3, 19.5],
          [38.5, 19.5],
        ],
        intensity: 1.2,
        speed: 1.0,
        opacity: 0.72,
        color: '#0284c7',
        label: 'T24 Underwater Trench Mirage',
      },
    ],
    interactables: [
      { id: 'int_t4_mouth_portal', type: 'shrine', label: 'T4 Great Blue Devil Mouth — One-Way Portal to T14 (Juggernaut Arena). Feed 6+ spell levels to unlock Devil’s Door to T6.', gx: 15.5, gz: 50.8 },
      { id: 'int_t5_casks', type: 'shrine', label: 'T5 Seven Casks — Drink Red Square (Gaseous Form) to seep through floorboard cracks into the dirt tunnel to T8.', gx: 22.0, gz: 60.5 },
      { id: 'int_t8_portal_n', type: 'shrine', label: 'T8 North Archway — One-Way Portal back to T3 (Tomb Entrance).', gx: 21.8, gz: 49.4 },
      { id: 'int_t8_portal_s', type: 'shrine', label: 'T8 South Archway — One-Way Portal to T14 (Juggernaut Arena).', gx: 21.8, gz: 56.2 },
      { id: 'int_t8_portal_e', type: 'shrine', label: 'T8 East Archway — One-Way Portal to T20a (Void Closet — Sphere of Annihilation!).', gx: 25.4, gz: 52.8 },
      { id: 'int_t8_portal_w', type: 'shrine', label: 'T8 West Archway — One-Way Portal to T20b (Void Closet — Sphere of Annihilation!).', gx: 18.2, gz: 52.8 },
      { id: 'int_t18_mask_door', type: 'shrine', label: 'T18 Mask Door — "Pay the toll, in blood or in song." (DC 20 Performance on an instrument, or place arms in both masks).', gx: 37.2, gz: 33.4 },
      { id: 'int_t22_vortex_clue', type: 'shrine', label: 'T22 Vortex Bridge (See Invisibility): "The vortex eats all magic, save for that from which it was born." (Evocation Red & Transmutation Orange).', gx: 40.6, gz: 27.6 },
      { id: 'int_t25_crypt_doors', type: 'shrine', label: 'T25 Draconic Crypt Doors — Align three platinum rings to spell "die" in Draconic (or DC 25 Sleight of Hand / Knock; triggers Knockout Gas if forced).', gx: 37.1, gz: 11.8 },
      { id: 'int_t27_rod_piece', type: 'shrine', label: 'T27 Crypt Vault — Sixth Piece of the Rod of Seven Parts & Robe of Stars (unlocked with Rerak’s platinum skeleton key).', gx: 37.1, gz: 3.4 },
    ],
    enemies: [],
  };
}

CAMPAIGN_MAP_SPECS.push(buildUnifiedTombT1T27Spec());

export function getCampaignBlueprintById(
  id: string,
  cellPx = 64
): Dungeon3DBlueprint | null {
  const spec = CAMPAIGN_MAP_SPECS.find((s) => s.id === id);
  if (!spec) return null;
  return compileCampaignMapToBlueprint(spec, cellPx);
}
