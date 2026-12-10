// AUTO-GENERATED from Mistwalker 3D (vecna-ch7-tomb-unified) via scripts/export-ch7-2d-fallback.mjs
// Do not edit manually — edit campaignBlueprintsData.ts and re-run the exporter to keep 2D & 3D 100% aligned.

import type { Scene, SceneToken } from '../lib/firebase';
import { CHARACTER_TOKEN_IMAGES } from './defaultCharacters';

const HERO_SPAWNS = [
  {
    "id": "vecna-ch7-tomb-unified_hero_stavros",
    "heroKey": "stavros",
    "name": "Stavros",
    "x": 320,
    "y": 3648,
    "size": 1,
    "hp": 58,
    "maxHp": 58,
    "currentHp": 58,
    "ac": 18,
    "speed": 30,
    "visionRadius": 65,
    "color": "#60a5fa",
    "modelUrl": "/assets/models3d/Stavros.glb"
  },
  {
    "id": "vecna-ch7-tomb-unified_hero_rowan",
    "heroKey": "rowan",
    "name": "Rowan Zett",
    "x": 384,
    "y": 3648,
    "size": 1,
    "hp": 46,
    "maxHp": 46,
    "currentHp": 46,
    "ac": 16,
    "speed": 30,
    "visionRadius": 65,
    "color": "#f472b6",
    "modelUrl": "/assets/models3d/Rowan%20Zett.glb"
  },
  {
    "id": "vecna-ch7-tomb-unified_hero_noctua",
    "heroKey": "noctua",
    "name": "Noctua Shadowclaw",
    "x": 320,
    "y": 3712,
    "size": 1,
    "hp": 48,
    "maxHp": 48,
    "currentHp": 48,
    "ac": 17,
    "speed": 35,
    "visionRadius": 75,
    "color": "#818cf8",
    "modelUrl": "/assets/models3d/Noctua%20Shadowclaw%20handcrossbows.glb"
  },
  {
    "id": "vecna-ch7-tomb-unified_hero_zaltan",
    "heroKey": "zaltan",
    "name": "Zaltan",
    "x": 384,
    "y": 3712,
    "size": 1,
    "hp": 44,
    "maxHp": 44,
    "currentHp": 44,
    "ac": 16,
    "speed": 30,
    "visionRadius": 65,
    "color": "#fbbf24",
    "modelUrl": "/assets/models3d/Zaltan.glb"
  }
] as const;

const RAW_SCENE_BASE = {
  "sceneId": "scene-vecna-ch7-tomb-unified",
  "sceneTitle": "Tomb of Wayward Souls — Full Unified Dungeon (T1–T27) (Complete True-North Map • 20 Per-Room PBR Wall Sets • PDF Doors, Secret Doors & Portals)",
  "mapUrl": "/assets/maps/vecna_ch7_tomb_unified_floor.jpg",
  "mapWidth": 3072,
  "mapHeight": 4096,
  "dmNotes": "ADVENTURE: Vecna • Ch. 7 (Full T1–T27) — Tomb of Wayward Souls — Full Unified Dungeon (T1–T27)\nSUBTITLE: Complete True-North Map • 20 Per-Room PBR Wall Sets • PDF Doors, Secret Doors & Portals\nGRID: 48×64 squares (3072×4096 px @ 64px/grid)\n\nROOMS & ENCOUNTER ZONES:\n• T1: False Entrance (Explosion Trap): This wide corridor ends at two false stone doors; the archaeologists posted symbols for \"danger\" and \"fire.\"\n• T2: False Entrance (Arrow Trap): Pockmarked walls hide spring-loaded arrows. Scrawled on the fake doors: \"the blue one craves your magic.\"\n• T3–T4: Tomb Entrance & Great Blue Devil: A wooden plank spans a 10-ft spike pit (hidden door to T5 below) toward the azure Great Blue Devil mosaic.\n• T5: Cave of Seven Casks: Seven symbol-marked casks line crooked floorboards over a basement tunnel to T8 (Red Square = Gaseous Form).\n• T8: Room of Myriad Archways: Eight stone archways ring this misty nexus: 4 physical tunnels (T5, T7, T9, T11) and 4 one-way portals (T3, T14, T20a, T20b).\n• T9–T10: Forest Mirage & Crushing Room: Abalahin the treant’s illusory glade (T9) opens north into a 20-ft crushing-ceiling trap hall (T10).\n• T14: Juggernaut Arena: Two rolling granite juggernauts prowl between obsidian pillars; a hidden door in the north wall conceals T15.\n• T15: Juggernaut Control Room: Concealed behind a hidden door, a runed triangular stone topped with a pulsing red diamond powers T14’s juggernauts.\n• T12: Room of Respite: A safe sanctuary with a healing fountain (6d6 HP); a hidden door at the north end conceals T13.\n• T13: Celestial Sky Mirage: Concealed by a hidden door, an illusory starry night sky hides a trapped black box holding the Ring of Golden Stars.\n• T11: Strange Altar: A triangular altar holds gold, silver, and lead chests; removing treasure without equal payment triggers its curse.\n• T6–T7: Hall of Gemstones & Skeleton Closet: Prying the true emerald into the wave statue unlocks the south door to T16; a hidden door in T7 links back to T8.\n• T16: Acid Pit Crossing: Gust nozzles blast across a 3-ft stone bridge spanning a 10-ft pit of boiling green acid.\n• T17: Jade Serpent Guardians’ Chamber: A six-armed jade marilith statue and two cobra statues guard the sacred Sword of Sharpness.\n• T18: Hall of Discordance: Eight musical instruments lead north to the locked Mask Door (\"Pay the toll, in blood or in song\") into T19.\n• T19: Library & T20a/T20b Void Closets: Five skeletal golem guardians watch shelves holding the Manual of Bodily Health and the Draconic key clue. Two locked Void Closets flank the south corners.\n• T21: Phantasmal Mirage: Undispellable magical darkness and eerie whispers hide an abandoned study along the western bypass.\n• T22: Vortex Bridge of Eight Schools: Only Evocation (red) and Transmutation (orange) tiles hold weight above the churning 60-ft gravity vortex.\n• T23: Arcane Laboratory: Three tall glass simulacrum cylinders glow crimson beside a trapped desk holding a rose quartz Crystal Ball and Acererak’s notes.\n• T24: Underwater Trench Mirage: An illusory deep-ocean trench with a hostile giant shark guards the northeast turn toward T25.\n• T25: Crypt Doors Antechamber: Massive platinum-ringed double doors unlock when aligned to spell \"die\" in Draconic (or trigger a knockout-gas trap).\n• T26: Rerak’s Crypt: Six pedestals of false treasures ring a black throne where Rerak, Acererak’s resentful false lich simulacrum, awaits.\n• T27: Crypt Vault (Sixth Rod Piece): Behind Rerak’s platinum door lies the sixth piece of the Rod of Seven Parts draped in a Robe of Stars, with a locked exit tunnel north.",
  "gridSize": 64,
  "gridOpacity": 0.28,
  "gridVisible": true,
  "isFogVisible": true,
  "walls": [
    {
      "id": "u3_s3_eh_0",
      "p1": {
        "x": 422,
        "y": 3461
      },
      "p2": {
        "x": 422,
        "y": 3091
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u3_s3_eh_1",
      "p1": {
        "x": 422,
        "y": 3091
      },
      "p2": {
        "x": 176,
        "y": 3091
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u3_s3_eh_2",
      "p1": {
        "x": 176,
        "y": 3091
      },
      "p2": {
        "x": 176,
        "y": 3461
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u3_s3_br_0",
      "p1": {
        "x": 708,
        "y": 3825
      },
      "p2": {
        "x": 708,
        "y": 3757
      },
      "wallType": "normal",
      "materialId": "tomb_brazier_ashlar"
    },
    {
      "id": "u3_s3_br_1",
      "p1": {
        "x": 708,
        "y": 3757
      },
      "p2": {
        "x": 977,
        "y": 3757
      },
      "wallType": "normal",
      "materialId": "tomb_brazier_ashlar"
    },
    {
      "id": "u3_s3_br_2",
      "p1": {
        "x": 977,
        "y": 3757
      },
      "p2": {
        "x": 977,
        "y": 3976
      },
      "wallType": "normal",
      "materialId": "tomb_brazier_ashlar"
    },
    {
      "id": "u3_s3_br_3",
      "p1": {
        "x": 977,
        "y": 3976
      },
      "p2": {
        "x": 708,
        "y": 3976
      },
      "wallType": "normal",
      "materialId": "tomb_brazier_ashlar"
    },
    {
      "id": "u3_s3_br_4",
      "p1": {
        "x": 708,
        "y": 3976
      },
      "p2": {
        "x": 708,
        "y": 3909
      },
      "wallType": "normal",
      "materialId": "tomb_brazier_ashlar"
    },
    {
      "id": "u3_s3_dc_0",
      "p1": {
        "x": 708,
        "y": 3663
      },
      "p2": {
        "x": 1094,
        "y": 3276
      },
      "wallType": "normal",
      "materialId": "tomb_chasm_masonry"
    },
    {
      "id": "u3_s3_dc_1",
      "p1": {
        "x": 1094,
        "y": 3276
      },
      "p2": {
        "x": 1016,
        "y": 3153
      },
      "wallType": "normal",
      "materialId": "tomb_chasm_masonry"
    },
    {
      "id": "u3_s3_dc_2",
      "p1": {
        "x": 1016,
        "y": 3153
      },
      "p2": {
        "x": 893,
        "y": 3103
      },
      "wallType": "normal",
      "materialId": "tomb_chasm_masonry"
    },
    {
      "id": "u3_s3_dc_3",
      "p1": {
        "x": 893,
        "y": 3103
      },
      "p2": {
        "x": 506,
        "y": 3478
      },
      "wallType": "normal",
      "materialId": "tomb_chasm_masonry"
    },
    {
      "id": "u3_s3_gs_nw_0",
      "p1": {
        "x": 1660,
        "y": 3343
      },
      "p2": {
        "x": 1576,
        "y": 3260
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_1",
      "p1": {
        "x": 1576,
        "y": 3260
      },
      "p2": {
        "x": 1464,
        "y": 3181
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_2",
      "p1": {
        "x": 1464,
        "y": 3181
      },
      "p2": {
        "x": 1464,
        "y": 3119
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_3",
      "p1": {
        "x": 1464,
        "y": 3119
      },
      "p2": {
        "x": 1363,
        "y": 3119
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_4",
      "p1": {
        "x": 1363,
        "y": 3119
      },
      "p2": {
        "x": 1363,
        "y": 3181
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_5",
      "p1": {
        "x": 1363,
        "y": 3181
      },
      "p2": {
        "x": 1290,
        "y": 3181
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_nw_6",
      "p1": {
        "x": 1290,
        "y": 3181
      },
      "p2": {
        "x": 1290,
        "y": 3036
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_ne_0",
      "p1": {
        "x": 1223,
        "y": 3036
      },
      "p2": {
        "x": 1223,
        "y": 3260
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_ne_1",
      "p1": {
        "x": 1223,
        "y": 3260
      },
      "p2": {
        "x": 1167,
        "y": 3343
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_ne_2",
      "p1": {
        "x": 1167,
        "y": 3343
      },
      "p2": {
        "x": 1167,
        "y": 3421
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_ne_3",
      "p1": {
        "x": 1167,
        "y": 3421
      },
      "p2": {
        "x": 1223,
        "y": 3484
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_ne_4",
      "p1": {
        "x": 1223,
        "y": 3484
      },
      "p2": {
        "x": 1268,
        "y": 3562
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_0",
      "p1": {
        "x": 1660,
        "y": 3343
      },
      "p2": {
        "x": 1660,
        "y": 3433
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_1",
      "p1": {
        "x": 1660,
        "y": 3433
      },
      "p2": {
        "x": 1576,
        "y": 3517
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_2",
      "p1": {
        "x": 1576,
        "y": 3517
      },
      "p2": {
        "x": 1475,
        "y": 3590
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_3",
      "p1": {
        "x": 1475,
        "y": 3590
      },
      "p2": {
        "x": 1475,
        "y": 3645
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_4",
      "p1": {
        "x": 1475,
        "y": 3645
      },
      "p2": {
        "x": 1369,
        "y": 3645
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_gs_sw_5",
      "p1": {
        "x": 1369,
        "y": 3645
      },
      "p2": {
        "x": 1369,
        "y": 3590
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u3_s3_bc_0",
      "p1": {
        "x": 1262,
        "y": 3797
      },
      "p2": {
        "x": 1649,
        "y": 3775
      },
      "wallType": "normal",
      "materialId": "tomb_cavern_timber"
    },
    {
      "id": "u3_s3_bc_1",
      "p1": {
        "x": 1649,
        "y": 3775
      },
      "p2": {
        "x": 1677,
        "y": 3859
      },
      "wallType": "normal",
      "materialId": "tomb_cavern_timber"
    },
    {
      "id": "u3_s3_bc_2",
      "p1": {
        "x": 1677,
        "y": 3859
      },
      "p2": {
        "x": 1649,
        "y": 3948
      },
      "wallType": "normal",
      "materialId": "tomb_cavern_timber"
    },
    {
      "id": "u3_s3_bc_3",
      "p1": {
        "x": 1649,
        "y": 3948
      },
      "p2": {
        "x": 1139,
        "y": 3948
      },
      "wallType": "normal",
      "materialId": "tomb_cavern_timber"
    },
    {
      "id": "u3_s3_bc_4",
      "p1": {
        "x": 1139,
        "y": 3948
      },
      "p2": {
        "x": 1072,
        "y": 3830
      },
      "wallType": "normal",
      "materialId": "tomb_cavern_timber"
    },
    {
      "id": "u1_s1_bc_0",
      "p1": {
        "x": 1485,
        "y": 1184
      },
      "p2": {
        "x": 1485,
        "y": 1594
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u1_s1_bc_1",
      "p1": {
        "x": 1485,
        "y": 1594
      },
      "p2": {
        "x": 1126,
        "y": 1523
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u1_s1_bc_2",
      "p1": {
        "x": 1126,
        "y": 1523
      },
      "p2": {
        "x": 1126,
        "y": 1184
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u1_s1_bc_3",
      "p1": {
        "x": 1126,
        "y": 1184
      },
      "p2": {
        "x": 1485,
        "y": 1184
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u1_s1_rc_0",
      "p1": {
        "x": 979,
        "y": 1178
      },
      "p2": {
        "x": 979,
        "y": 1382
      },
      "wallType": "normal",
      "materialId": "tomb_crimson_cavern"
    },
    {
      "id": "u1_s1_rc_1",
      "p1": {
        "x": 979,
        "y": 1382
      },
      "p2": {
        "x": 518,
        "y": 1382
      },
      "wallType": "normal",
      "materialId": "tomb_crimson_cavern"
    },
    {
      "id": "u1_s1_rc_2",
      "p1": {
        "x": 518,
        "y": 1382
      },
      "p2": {
        "x": 518,
        "y": 1178
      },
      "wallType": "normal",
      "materialId": "tomb_crimson_cavern"
    },
    {
      "id": "u1_s1_rc_3",
      "p1": {
        "x": 518,
        "y": 1178
      },
      "p2": {
        "x": 979,
        "y": 1178
      },
      "wallType": "normal",
      "materialId": "tomb_crimson_cavern"
    },
    {
      "id": "u1_s1_ph_rib_0",
      "p1": {
        "x": 1024,
        "y": 1670
      },
      "p2": {
        "x": 922,
        "y": 1491
      },
      "wallType": "normal",
      "materialId": "tomb_ribbed_wall"
    },
    {
      "id": "u1_s1_ph_rib_1",
      "p1": {
        "x": 922,
        "y": 1491
      },
      "p2": {
        "x": 627,
        "y": 1491
      },
      "wallType": "normal",
      "materialId": "tomb_ribbed_wall"
    },
    {
      "id": "u1_s1_ph_rib_2",
      "p1": {
        "x": 627,
        "y": 1491
      },
      "p2": {
        "x": 531,
        "y": 1587
      },
      "wallType": "normal",
      "materialId": "tomb_ribbed_wall"
    },
    {
      "id": "u1_s1_ph_south_0",
      "p1": {
        "x": 531,
        "y": 1587
      },
      "p2": {
        "x": 531,
        "y": 1952
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_south_1",
      "p1": {
        "x": 531,
        "y": 1952
      },
      "p2": {
        "x": 602,
        "y": 2016
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_south_2",
      "p1": {
        "x": 602,
        "y": 2016
      },
      "p2": {
        "x": 768,
        "y": 2016
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_south_3",
      "p1": {
        "x": 768,
        "y": 2016
      },
      "p2": {
        "x": 768,
        "y": 2080
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_north_0",
      "p1": {
        "x": 1069,
        "y": 1779
      },
      "p2": {
        "x": 992,
        "y": 1779
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_north_1",
      "p1": {
        "x": 992,
        "y": 1779
      },
      "p2": {
        "x": 992,
        "y": 1958
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_north_2",
      "p1": {
        "x": 992,
        "y": 1958
      },
      "p2": {
        "x": 890,
        "y": 2016
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_ph_north_3",
      "p1": {
        "x": 890,
        "y": 2016
      },
      "p2": {
        "x": 890,
        "y": 2080
      },
      "wallType": "normal",
      "materialId": "tomb_mossy_masonry"
    },
    {
      "id": "u1_s1_bh_top_0",
      "p1": {
        "x": 890,
        "y": 2080
      },
      "p2": {
        "x": 992,
        "y": 2080
      },
      "wallType": "normal",
      "materialId": "tomb_bone_crypt_wall"
    },
    {
      "id": "u1_s1_bh_top_1",
      "p1": {
        "x": 992,
        "y": 2080
      },
      "p2": {
        "x": 992,
        "y": 2394
      },
      "wallType": "normal",
      "materialId": "tomb_bone_crypt_wall"
    },
    {
      "id": "u1_s1_bh_top_2",
      "p1": {
        "x": 992,
        "y": 2394
      },
      "p2": {
        "x": 531,
        "y": 2394
      },
      "wallType": "normal",
      "materialId": "tomb_bone_crypt_wall"
    },
    {
      "id": "u1_s1_bh_bot_0",
      "p1": {
        "x": 768,
        "y": 2080
      },
      "p2": {
        "x": 531,
        "y": 2080
      },
      "wallType": "normal",
      "materialId": "tomb_bone_crypt_wall"
    },
    {
      "id": "u1_s1_bh_bot_1",
      "p1": {
        "x": 531,
        "y": 2080
      },
      "p2": {
        "x": 531,
        "y": 2394
      },
      "wallType": "normal",
      "materialId": "tomb_bone_crypt_wall"
    },
    {
      "id": "u1_s1_ps_outer_0",
      "p1": {
        "x": 1024,
        "y": 1670
      },
      "p2": {
        "x": 1267,
        "y": 1670
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_outer_1",
      "p1": {
        "x": 1267,
        "y": 1670
      },
      "p2": {
        "x": 1466,
        "y": 1869
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_outer_2",
      "p1": {
        "x": 1466,
        "y": 1869
      },
      "p2": {
        "x": 1466,
        "y": 2522
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_outer_3",
      "p1": {
        "x": 1466,
        "y": 2522
      },
      "p2": {
        "x": 1382,
        "y": 2573
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_outer_4",
      "p1": {
        "x": 1382,
        "y": 2573
      },
      "p2": {
        "x": 1107,
        "y": 2573
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_outer_5",
      "p1": {
        "x": 1107,
        "y": 2573
      },
      "p2": {
        "x": 1107,
        "y": 2669
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_south_0",
      "p1": {
        "x": 1069,
        "y": 1779
      },
      "p2": {
        "x": 1069,
        "y": 2477
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_ps_south_1",
      "p1": {
        "x": 1069,
        "y": 2477
      },
      "p2": {
        "x": 1024,
        "y": 2477
      },
      "wallType": "normal",
      "materialId": "tomb_portal_overgrown"
    },
    {
      "id": "u1_s1_pr_outer_0",
      "p1": {
        "x": 1107,
        "y": 2669
      },
      "p2": {
        "x": 1485,
        "y": 2669
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u1_s1_pr_outer_1",
      "p1": {
        "x": 1485,
        "y": 2669
      },
      "p2": {
        "x": 1485,
        "y": 2982
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u1_s1_pr_outer_2",
      "p1": {
        "x": 1485,
        "y": 2982
      },
      "p2": {
        "x": 1133,
        "y": 2982
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u1_s1_pr_outer_3",
      "p1": {
        "x": 1133,
        "y": 2982
      },
      "p2": {
        "x": 1133,
        "y": 2765
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u1_s1_pr_outer_4",
      "p1": {
        "x": 1133,
        "y": 2765
      },
      "p2": {
        "x": 1024,
        "y": 2765
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u1_s1_pr_outer_5",
      "p1": {
        "x": 1024,
        "y": 2765
      },
      "p2": {
        "x": 1024,
        "y": 2477
      },
      "wallType": "normal",
      "materialId": "tomb_prism_temple"
    },
    {
      "id": "u2_s2_mh_outer_0",
      "p1": {
        "x": 2381,
        "y": 2694
      },
      "p2": {
        "x": 2381,
        "y": 2560
      },
      "wallType": "normal",
      "materialId": "tomb_purple_alcove"
    },
    {
      "id": "u2_s2_mh_outer_1",
      "p1": {
        "x": 2381,
        "y": 2560
      },
      "p2": {
        "x": 2445,
        "y": 2560
      },
      "wallType": "normal",
      "materialId": "tomb_purple_alcove"
    },
    {
      "id": "u2_s2_mh_outer_2",
      "p1": {
        "x": 2445,
        "y": 2560
      },
      "p2": {
        "x": 2445,
        "y": 1997
      },
      "wallType": "normal",
      "materialId": "tomb_purple_alcove"
    },
    {
      "id": "u2_s2_mh_outer_3",
      "p1": {
        "x": 2445,
        "y": 1997
      },
      "p2": {
        "x": 2221,
        "y": 1997
      },
      "wallType": "normal",
      "materialId": "tomb_purple_alcove"
    },
    {
      "id": "u2_s2_mh_outer_4",
      "p1": {
        "x": 2221,
        "y": 1997
      },
      "p2": {
        "x": 2221,
        "y": 2790
      },
      "wallType": "normal",
      "materialId": "tomb_purple_alcove"
    },
    {
      "id": "u2_s2_sc_north_0",
      "p1": {
        "x": 2381,
        "y": 2694
      },
      "p2": {
        "x": 2656,
        "y": 2694
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_north_1",
      "p1": {
        "x": 2656,
        "y": 2694
      },
      "p2": {
        "x": 2746,
        "y": 2912
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_north_2",
      "p1": {
        "x": 2746,
        "y": 2912
      },
      "p2": {
        "x": 2746,
        "y": 3482
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_north_3",
      "p1": {
        "x": 2746,
        "y": 3482
      },
      "p2": {
        "x": 2694,
        "y": 3482
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_0",
      "p1": {
        "x": 2221,
        "y": 2790
      },
      "p2": {
        "x": 2560,
        "y": 2790
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_1",
      "p1": {
        "x": 2560,
        "y": 2790
      },
      "p2": {
        "x": 2560,
        "y": 2861
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_2",
      "p1": {
        "x": 2560,
        "y": 2861
      },
      "p2": {
        "x": 2291,
        "y": 2861
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_3",
      "p1": {
        "x": 2291,
        "y": 2861
      },
      "p2": {
        "x": 2291,
        "y": 3514
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_4",
      "p1": {
        "x": 2291,
        "y": 3514
      },
      "p2": {
        "x": 2573,
        "y": 3514
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_sc_south_5",
      "p1": {
        "x": 2573,
        "y": 3514
      },
      "p2": {
        "x": 2573,
        "y": 3686
      },
      "wallType": "normal",
      "materialId": "tomb_serpent_stone"
    },
    {
      "id": "u2_s2_ac_outer_0",
      "p1": {
        "x": 2694,
        "y": 3482
      },
      "p2": {
        "x": 2694,
        "y": 3898
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_ac_outer_1",
      "p1": {
        "x": 2694,
        "y": 3898
      },
      "p2": {
        "x": 1830,
        "y": 3898
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_ac_outer_2",
      "p1": {
        "x": 1830,
        "y": 3898
      },
      "p2": {
        "x": 1830,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_ac_outer_3",
      "p1": {
        "x": 1830,
        "y": 3219
      },
      "p2": {
        "x": 1920,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_ac_inner_0",
      "p1": {
        "x": 2573,
        "y": 3686
      },
      "p2": {
        "x": 1920,
        "y": 3686
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_ac_inner_1",
      "p1": {
        "x": 1920,
        "y": 3686
      },
      "p2": {
        "x": 1920,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_acid_chasm_wall"
    },
    {
      "id": "u2_s2_oc_left_0",
      "p1": {
        "x": 1830,
        "y": 3155
      },
      "p2": {
        "x": 1997,
        "y": 3155
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_1",
      "p1": {
        "x": 1997,
        "y": 3155
      },
      "p2": {
        "x": 2074,
        "y": 3078
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_2",
      "p1": {
        "x": 2074,
        "y": 3078
      },
      "p2": {
        "x": 2163,
        "y": 3078
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_3",
      "p1": {
        "x": 2163,
        "y": 3078
      },
      "p2": {
        "x": 2214,
        "y": 3123
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_4",
      "p1": {
        "x": 2214,
        "y": 3123
      },
      "p2": {
        "x": 2214,
        "y": 3245
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_5",
      "p1": {
        "x": 2214,
        "y": 3245
      },
      "p2": {
        "x": 2163,
        "y": 3296
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_6",
      "p1": {
        "x": 2163,
        "y": 3296
      },
      "p2": {
        "x": 2074,
        "y": 3296
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_7",
      "p1": {
        "x": 2074,
        "y": 3296
      },
      "p2": {
        "x": 1997,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u2_s2_oc_left_8",
      "p1": {
        "x": 1997,
        "y": 3219
      },
      "p2": {
        "x": 1920,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u_seam_t8_t11_w_0",
      "p1": {
        "x": 1223,
        "y": 3036
      },
      "p2": {
        "x": 1223,
        "y": 2982
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u_seam_t8_t11_e_0",
      "p1": {
        "x": 1290,
        "y": 3036
      },
      "p2": {
        "x": 1290,
        "y": 2982
      },
      "wallType": "normal",
      "materialId": "tomb_green_sanctum_wall"
    },
    {
      "id": "u_seam_t8_t6_n_0",
      "p1": {
        "x": 1660,
        "y": 3343
      },
      "p2": {
        "x": 1830,
        "y": 3155
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u_seam_t8_t6_s_0",
      "p1": {
        "x": 1660,
        "y": 3433
      },
      "p2": {
        "x": 1830,
        "y": 3219
      },
      "wallType": "normal",
      "materialId": "tomb_crystal_octagon_wall"
    },
    {
      "id": "u_t19_south_w_0",
      "p1": {
        "x": 2304,
        "y": 2099
      },
      "p2": {
        "x": 1952,
        "y": 2099
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_south_w_1",
      "p1": {
        "x": 1952,
        "y": 2099
      },
      "p2": {
        "x": 1952,
        "y": 1818
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_south_w_2",
      "p1": {
        "x": 1952,
        "y": 1818
      },
      "p2": {
        "x": 2061,
        "y": 1818
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_south_e_0",
      "p1": {
        "x": 2458,
        "y": 2099
      },
      "p2": {
        "x": 2829,
        "y": 2099
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_south_e_1",
      "p1": {
        "x": 2829,
        "y": 2099
      },
      "p2": {
        "x": 2829,
        "y": 1818
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_south_e_2",
      "p1": {
        "x": 2829,
        "y": 1818
      },
      "p2": {
        "x": 2688,
        "y": 1818
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t19_north_mid_0",
      "p1": {
        "x": 2138,
        "y": 1818
      },
      "p2": {
        "x": 2528,
        "y": 1818
      },
      "wallType": "normal",
      "materialId": "tomb_library_wall"
    },
    {
      "id": "u_t21_outer_0",
      "p1": {
        "x": 1952,
        "y": 1818
      },
      "p2": {
        "x": 1952,
        "y": 1056
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u_t21_outer_1",
      "p1": {
        "x": 1952,
        "y": 1056
      },
      "p2": {
        "x": 2304,
        "y": 1056
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u_t21_inner_0",
      "p1": {
        "x": 2061,
        "y": 1818
      },
      "p2": {
        "x": 2061,
        "y": 1715
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u_t21_inner_top_0",
      "p1": {
        "x": 2214,
        "y": 1459
      },
      "p2": {
        "x": 2214,
        "y": 1165
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u_t21_inner_top_1",
      "p1": {
        "x": 2214,
        "y": 1165
      },
      "p2": {
        "x": 2509,
        "y": 1165
      },
      "wallType": "normal",
      "materialId": "tomb_blue_crypt"
    },
    {
      "id": "u_t23_lab_0",
      "p1": {
        "x": 2336,
        "y": 1690
      },
      "p2": {
        "x": 2266,
        "y": 1754
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_1",
      "p1": {
        "x": 2266,
        "y": 1754
      },
      "p2": {
        "x": 2125,
        "y": 1754
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_2",
      "p1": {
        "x": 2125,
        "y": 1754
      },
      "p2": {
        "x": 2061,
        "y": 1677
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_3",
      "p1": {
        "x": 2061,
        "y": 1677
      },
      "p2": {
        "x": 2061,
        "y": 1536
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_4",
      "p1": {
        "x": 2061,
        "y": 1536
      },
      "p2": {
        "x": 2138,
        "y": 1459
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_5",
      "p1": {
        "x": 2138,
        "y": 1459
      },
      "p2": {
        "x": 2291,
        "y": 1459
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t23_lab_6",
      "p1": {
        "x": 2291,
        "y": 1459
      },
      "p2": {
        "x": 2336,
        "y": 1562
      },
      "wallType": "normal",
      "materialId": "tomb_arcane_lab_wall"
    },
    {
      "id": "u_t22_west_0",
      "p1": {
        "x": 2528,
        "y": 1818
      },
      "p2": {
        "x": 2394,
        "y": 1702
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t22_west_1",
      "p1": {
        "x": 2394,
        "y": 1702
      },
      "p2": {
        "x": 2394,
        "y": 1370
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t22_west_2",
      "p1": {
        "x": 2394,
        "y": 1370
      },
      "p2": {
        "x": 2509,
        "y": 1254
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t22_east_0",
      "p1": {
        "x": 2688,
        "y": 1818
      },
      "p2": {
        "x": 2816,
        "y": 1702
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t22_east_1",
      "p1": {
        "x": 2816,
        "y": 1702
      },
      "p2": {
        "x": 2816,
        "y": 1370
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t22_east_2",
      "p1": {
        "x": 2816,
        "y": 1370
      },
      "p2": {
        "x": 2714,
        "y": 1254
      },
      "wallType": "normal",
      "materialId": "tomb_vortex_wall"
    },
    {
      "id": "u_t24_outer_0",
      "p1": {
        "x": 2714,
        "y": 1254
      },
      "p2": {
        "x": 2842,
        "y": 1254
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u_t24_outer_1",
      "p1": {
        "x": 2842,
        "y": 1254
      },
      "p2": {
        "x": 2842,
        "y": 1037
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u_t24_outer_2",
      "p1": {
        "x": 2842,
        "y": 1037
      },
      "p2": {
        "x": 2445,
        "y": 1037
      },
      "wallType": "normal",
      "materialId": "tomb_entrance_moss"
    },
    {
      "id": "u_t25_west_0",
      "p1": {
        "x": 2304,
        "y": 1056
      },
      "p2": {
        "x": 2304,
        "y": 922
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_west_1",
      "p1": {
        "x": 2304,
        "y": 922
      },
      "p2": {
        "x": 2202,
        "y": 832
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_west_2",
      "p1": {
        "x": 2202,
        "y": 832
      },
      "p2": {
        "x": 2202,
        "y": 717
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_west_3",
      "p1": {
        "x": 2202,
        "y": 717
      },
      "p2": {
        "x": 2317,
        "y": 717
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_west_4",
      "p1": {
        "x": 2317,
        "y": 717
      },
      "p2": {
        "x": 2317,
        "y": 698
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_east_0",
      "p1": {
        "x": 2445,
        "y": 1037
      },
      "p2": {
        "x": 2445,
        "y": 922
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_east_1",
      "p1": {
        "x": 2445,
        "y": 922
      },
      "p2": {
        "x": 2547,
        "y": 832
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_east_2",
      "p1": {
        "x": 2547,
        "y": 832
      },
      "p2": {
        "x": 2547,
        "y": 717
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_east_3",
      "p1": {
        "x": 2547,
        "y": 717
      },
      "p2": {
        "x": 2432,
        "y": 717
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t25_east_4",
      "p1": {
        "x": 2432,
        "y": 717
      },
      "p2": {
        "x": 2432,
        "y": 698
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_0",
      "p1": {
        "x": 2317,
        "y": 698
      },
      "p2": {
        "x": 2317,
        "y": 678
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_1",
      "p1": {
        "x": 2317,
        "y": 678
      },
      "p2": {
        "x": 2125,
        "y": 678
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_2",
      "p1": {
        "x": 2125,
        "y": 678
      },
      "p2": {
        "x": 1997,
        "y": 506
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_3",
      "p1": {
        "x": 1997,
        "y": 506
      },
      "p2": {
        "x": 2125,
        "y": 333
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_4",
      "p1": {
        "x": 2125,
        "y": 333
      },
      "p2": {
        "x": 2317,
        "y": 333
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_west_5",
      "p1": {
        "x": 2317,
        "y": 333
      },
      "p2": {
        "x": 2317,
        "y": 320
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_0",
      "p1": {
        "x": 2432,
        "y": 698
      },
      "p2": {
        "x": 2432,
        "y": 678
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_1",
      "p1": {
        "x": 2432,
        "y": 678
      },
      "p2": {
        "x": 2624,
        "y": 678
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_2",
      "p1": {
        "x": 2624,
        "y": 678
      },
      "p2": {
        "x": 2752,
        "y": 506
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_3",
      "p1": {
        "x": 2752,
        "y": 506
      },
      "p2": {
        "x": 2624,
        "y": 333
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_4",
      "p1": {
        "x": 2624,
        "y": 333
      },
      "p2": {
        "x": 2432,
        "y": 333
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t26_east_5",
      "p1": {
        "x": 2432,
        "y": 333
      },
      "p2": {
        "x": 2432,
        "y": 320
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_west_0",
      "p1": {
        "x": 2317,
        "y": 320
      },
      "p2": {
        "x": 2317,
        "y": 307
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_west_1",
      "p1": {
        "x": 2317,
        "y": 307
      },
      "p2": {
        "x": 2208,
        "y": 307
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_west_2",
      "p1": {
        "x": 2208,
        "y": 307
      },
      "p2": {
        "x": 2208,
        "y": 115
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_west_3",
      "p1": {
        "x": 2208,
        "y": 115
      },
      "p2": {
        "x": 2330,
        "y": 115
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_west_4",
      "p1": {
        "x": 2330,
        "y": 115
      },
      "p2": {
        "x": 2330,
        "y": 51
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_east_0",
      "p1": {
        "x": 2432,
        "y": 320
      },
      "p2": {
        "x": 2432,
        "y": 307
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_east_1",
      "p1": {
        "x": 2432,
        "y": 307
      },
      "p2": {
        "x": 2541,
        "y": 307
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_east_2",
      "p1": {
        "x": 2541,
        "y": 307
      },
      "p2": {
        "x": 2541,
        "y": 115
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_east_3",
      "p1": {
        "x": 2541,
        "y": 115
      },
      "p2": {
        "x": 2419,
        "y": 115
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "u_t27_east_4",
      "p1": {
        "x": 2419,
        "y": 115
      },
      "p2": {
        "x": 2419,
        "y": 51
      },
      "wallType": "normal",
      "materialId": "tomb_rerak_crypt_wall"
    },
    {
      "id": "door_secret_t14_t15",
      "p1": {
        "x": 678,
        "y": 1459
      },
      "p2": {
        "x": 781,
        "y": 1459
      },
      "wallType": "secret_door",
      "doorState": "closed",
      "materialId": "door_stone"
    },
    {
      "id": "door_secret_t12_t13",
      "p1": {
        "x": 1254,
        "y": 1600
      },
      "p2": {
        "x": 1357,
        "y": 1600
      },
      "wallType": "secret_door",
      "doorState": "closed",
      "materialId": "door_stone"
    },
    {
      "id": "door_secret_t3_t5",
      "p1": {
        "x": 928,
        "y": 3456
      },
      "p2": {
        "x": 998,
        "y": 3526
      },
      "wallType": "secret_door",
      "doorState": "closed",
      "materialId": "door_stone"
    },
    {
      "id": "door_secret_t7_t8",
      "p1": {
        "x": 1766,
        "y": 3162
      },
      "p2": {
        "x": 1766,
        "y": 3251
      },
      "wallType": "secret_door",
      "doorState": "closed",
      "materialId": "door_stone"
    },
    {
      "id": "door_locked_t4_t6",
      "p1": {
        "x": 1050,
        "y": 3226
      },
      "p2": {
        "x": 1126,
        "y": 3302
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_arcane"
    },
    {
      "id": "door_locked_t6_t16",
      "p1": {
        "x": 1856,
        "y": 3277
      },
      "p2": {
        "x": 1971,
        "y": 3277
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_gold"
    },
    {
      "id": "door_locked_t18_t19",
      "p1": {
        "x": 2304,
        "y": 2099
      },
      "p2": {
        "x": 2458,
        "y": 2099
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_gold"
    },
    {
      "id": "door_locked_t20a",
      "p1": {
        "x": 1997,
        "y": 2099
      },
      "p2": {
        "x": 2086,
        "y": 2099
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_iron"
    },
    {
      "id": "door_locked_t20b",
      "p1": {
        "x": 2650,
        "y": 2099
      },
      "p2": {
        "x": 2739,
        "y": 2099
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_iron"
    },
    {
      "id": "door_locked_t25_t26",
      "p1": {
        "x": 2317,
        "y": 698
      },
      "p2": {
        "x": 2432,
        "y": 698
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_gold"
    },
    {
      "id": "door_locked_t26_t27",
      "p1": {
        "x": 2317,
        "y": 320
      },
      "p2": {
        "x": 2432,
        "y": 320
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_arcane"
    },
    {
      "id": "door_locked_t27_exit",
      "p1": {
        "x": 2330,
        "y": 115
      },
      "p2": {
        "x": 2419,
        "y": 115
      },
      "wallType": "door",
      "doorState": "locked",
      "materialId": "door_arcane"
    }
  ],
  "visionConfig": {
    "enabled": true,
    "explorationMemory": true,
    "darknessOpacity": 0.85,
    "dimVisionOpacity": 0.4,
    "ambientLight": false,
    "dmPreviewMode": true,
    "showDoorBadges": true
  },
  "roomAnnotations": [
    {
      "id": "zone_vecna-ch7-tomb-unified_t1_entrance",
      "type": "room",
      "label": "T1 - False Entrance (Explosion Trap)",
      "roomNumber": "T1",
      "roomName": "False Entrance (Explosion Trap)",
      "bounds": {
        "x": 4.167,
        "y": 75,
        "width": 10.417,
        "height": 10.938
      },
      "polygonPoints": [
        4.167,
        75,
        14.584,
        75,
        14.584,
        85.938,
        4.167,
        85.938
      ],
      "boxedText": "This wide corridor ends at two false stone doors; the archaeologists posted symbols for \"danger\" and \"fire.\"",
      "dmNotes": "Explosion Trap (DC 18 Investigation to spot runes, DC 18 Dispel/Thieves' Tools). Opening the false doors triggers a 20-ft fireball blast (8d6 fire, DC 17 DEX save).\n\nArchitecture: moss floor, tomb_entrance_moss walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t2_braziers",
      "type": "room",
      "label": "T2 - False Entrance (Arrow Trap)",
      "roomNumber": "T2",
      "roomName": "False Entrance (Arrow Trap)",
      "bounds": {
        "x": 20.833,
        "y": 90.625,
        "width": 10.417,
        "height": 6.25
      },
      "polygonPoints": [
        20.833,
        90.625,
        31.25,
        90.625,
        31.25,
        96.875,
        20.833,
        96.875
      ],
      "boxedText": "Pockmarked walls hide spring-loaded arrows. Scrawled on the fake doors: \"the blue one craves your magic.\"",
      "dmNotes": "Pressure-plate Arrow Trap (DC 17 Perception): +9 to hit, 4d6 piercing. Clue points to feeding spell slots to the Great Blue Devil in T4.\n\nArchitecture: stone floor, tomb_brazier_ashlar walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t3_t4_devil_chasm",
      "type": "room",
      "label": "T3–T4 - Tomb Entrance & Great Blue Devil",
      "roomNumber": "T3–T4",
      "roomName": "Tomb Entrance & Great Blue Devil",
      "bounds": {
        "x": 16.667,
        "y": 76.563,
        "width": 18.75,
        "height": 12.5
      },
      "polygonPoints": [
        16.667,
        76.563,
        35.417,
        76.563,
        35.417,
        89.063,
        16.667,
        89.063
      ],
      "boxedText": "A wooden plank spans a 10-ft spike pit (hidden door to T5 below) toward the azure Great Blue Devil mosaic.",
      "dmNotes": "T3 Spike Pit (20 ft deep, 4d6 piercing + 2d6 bludgeoning; hidden door in NE pit wall to T5, DC 18 Perception). T4 Great Blue Devil: mouth is a one-way portal to T14; casting 6+ total spell slot levels into the mosaic unlocks the Devil's Door to T6.\n\nPoints of Interest / Secrets:\n• T4 Great Blue Devil Mouth — One-Way Portal to T14 (Juggernaut Arena). Feed 6+ spell levels to unlock Devil’s Door to T6.\n\nArchitecture: obsidian floor, tomb_chasm_masonry walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t5_barrels",
      "type": "room",
      "label": "T5 - Cave of Seven Casks",
      "roomNumber": "T5",
      "roomName": "Cave of Seven Casks",
      "bounds": {
        "x": 31.25,
        "y": 90.625,
        "width": 20.833,
        "height": 6.25
      },
      "polygonPoints": [
        31.25,
        90.625,
        52.083,
        90.625,
        52.083,
        96.875,
        31.25,
        96.875
      ],
      "boxedText": "Seven symbol-marked casks line crooked floorboards over a basement tunnel to T8 (Red Square = Gaseous Form).",
      "dmNotes": "Seven Casks puzzle: Red Square cask grants Gaseous Form to seep through floorboard cracks into the dirt tunnel leading to T8. Other casks deal poison/acid or polymorph effects.\n\nPoints of Interest / Secrets:\n• T5 Seven Casks — Drink Red Square (Gaseous Form) to seep through floorboard cracks into the dirt tunnel to T8.\n\nArchitecture: wood floor, tomb_cavern_timber walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t8_nexus",
      "type": "room",
      "label": "T8 - Room of Myriad Archways",
      "roomNumber": "T8",
      "roomName": "Room of Myriad Archways",
      "bounds": {
        "x": 37.5,
        "y": 76.563,
        "width": 18.75,
        "height": 12.5
      },
      "polygonPoints": [
        37.5,
        76.563,
        56.25,
        76.563,
        56.25,
        89.063,
        37.5,
        89.063
      ],
      "boxedText": "Eight stone archways ring this misty nexus: 4 physical tunnels (T5, T7, T9, T11) and 4 one-way portals (T3, T14, T20a, T20b).",
      "dmNotes": "Four cardinal archways are one-way glowing portals: North → T3 Entrance, South → T14 Juggernaut Arena, East → T20a Void Closet (Sphere of Annihilation!), West → T20b Void Closet (Sphere of Annihilation!).\n\nPoints of Interest / Secrets:\n• T8 North Archway — One-Way Portal back to T3 (Tomb Entrance).\n• T8 South Archway — One-Way Portal to T14 (Juggernaut Arena).\n• T8 East Archway — One-Way Portal to T20a (Void Closet — Sphere of Annihilation!).\n• T8 West Archway — One-Way Portal to T20b (Void Closet — Sphere of Annihilation!).\n\nArchitecture: runic floor, tomb_green_sanctum_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t9_t10_bones",
      "type": "room",
      "label": "T9–T10 - Forest Mirage & Crushing Room",
      "roomNumber": "T9–T10",
      "roomName": "Forest Mirage & Crushing Room",
      "bounds": {
        "x": 16.667,
        "y": 50,
        "width": 14.583,
        "height": 21.875
      },
      "polygonPoints": [
        16.667,
        50,
        31.25,
        50,
        31.25,
        71.875,
        16.667,
        71.875
      ],
      "boxedText": "Abalahin the treant’s illusory glade (T9) opens north into a 20-ft crushing-ceiling trap hall (T10).",
      "dmNotes": "T9 Forest Mirage: Abalahin (Treant) guards an illusory woodland with Will-o'-Wisps and Poisonous Snakes. T10 Crushing Room: ceiling drops when creatures pass the midpoint (DC 18 DEX save or 6d10 bludgeoning).\n\nEncounter Tray: Treant, 2x Will-o'-Wisp, Swarm of Poisonous Snakes.\n\nArchitecture: stone floor, tomb_bone_crypt_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "Treant",
        "2x Will-o'-Wisp",
        "Swarm of Poisonous Snakes"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t14_pillars",
      "type": "room",
      "label": "T14 - Juggernaut Arena",
      "roomNumber": "T14",
      "roomName": "Juggernaut Arena",
      "bounds": {
        "x": 16.667,
        "y": 35.938,
        "width": 16.667,
        "height": 14.063
      },
      "polygonPoints": [
        16.667,
        35.938,
        33.334,
        35.938,
        33.334,
        50.001,
        16.667,
        50.001
      ],
      "boxedText": "Two rolling granite juggernauts prowl between obsidian pillars; a hidden door in the north wall conceals T15.",
      "dmNotes": "Two Granite Juggernauts activate when anyone enters the arena (or emerges from the T4/T8 portal). Destroying the red crystal in T15 disables both juggernauts. Hidden door in north wall (DC 18 Perception) leads to T15.\n\nEncounter Tray: 2x Granite Juggernaut.\n\nArchitecture: moss floor, tomb_mossy_masonry walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "2x Granite Juggernaut"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t15_crimson",
      "type": "room",
      "label": "T15 - Juggernaut Control Room",
      "roomNumber": "T15",
      "roomName": "Juggernaut Control Room",
      "bounds": {
        "x": 16.667,
        "y": 28.125,
        "width": 14.583,
        "height": 6.25
      },
      "polygonPoints": [
        16.667,
        28.125,
        31.25,
        28.125,
        31.25,
        34.375,
        16.667,
        34.375
      ],
      "boxedText": "Concealed behind a hidden door, a runed triangular stone topped with a pulsing red diamond powers T14’s juggernauts.",
      "dmNotes": "Red Diamond Control Crystal (AC 15, 30 HP, immune to poison/psychic): shattering it immediately deactivates the Granite Juggernauts in T14.\n\nArchitecture: volcanic floor, tomb_crimson_cavern walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t12_portal",
      "type": "room",
      "label": "T12 - Room of Respite",
      "roomNumber": "T12",
      "roomName": "Room of Respite",
      "bounds": {
        "x": 33.333,
        "y": 40.625,
        "width": 14.583,
        "height": 21.875
      },
      "polygonPoints": [
        33.333,
        40.625,
        47.916,
        40.625,
        47.916,
        62.5,
        33.333,
        62.5
      ],
      "boxedText": "A safe sanctuary with a healing fountain (6d6 HP); a hidden door at the north end conceals T13.",
      "dmNotes": "Safe short-rest sanctuary. Drinking from the glowing fountain restores 6d6 HP once per creature per day. Hidden door in the north wall (DC 17 Perception) leads to T13.\n\nArchitecture: moss floor, tomb_portal_overgrown walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t13_crypt",
      "type": "room",
      "label": "T13 - Celestial Sky Mirage",
      "roomNumber": "T13",
      "roomName": "Celestial Sky Mirage",
      "bounds": {
        "x": 35.417,
        "y": 28.125,
        "width": 12.5,
        "height": 10.938
      },
      "polygonPoints": [
        35.417,
        28.125,
        47.917,
        28.125,
        47.917,
        39.063,
        35.417,
        39.063
      ],
      "boxedText": "Concealed by a hidden door, an illusory starry night sky hides a trapped black box holding the Ring of Golden Stars.",
      "dmNotes": "Trapped black stone box (DC 19 Investigation/Thieves' Tools): opening without disarming triggers a Psychic Lance backlash (6d6 psychic, DC 17 INT save). Contains Ring of Golden Stars.\n\nArchitecture: crypt floor, tomb_blue_crypt walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t11_prism",
      "type": "room",
      "label": "T11 - Strange Altar",
      "roomNumber": "T11",
      "roomName": "Strange Altar",
      "bounds": {
        "x": 35.417,
        "y": 64.063,
        "width": 12.5,
        "height": 9.375
      },
      "polygonPoints": [
        35.417,
        64.063,
        47.917,
        64.063,
        47.917,
        73.438,
        35.417,
        73.438
      ],
      "boxedText": "A triangular altar holds gold, silver, and lead chests; removing treasure without equal payment triggers its curse.",
      "dmNotes": "Triangular Prism Altar: taking items without leaving equal value curses the thief (disadvantage on saves until Remove Curse or payment returned).\n\nArchitecture: stone floor, tomb_prism_temple walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t6_t7_octagon",
      "type": "room",
      "label": "T6–T7 - Hall of Gemstones & Skeleton Closet",
      "roomNumber": "T6–T7",
      "roomName": "Hall of Gemstones & Skeleton Closet",
      "bounds": {
        "x": 58.333,
        "y": 73.438,
        "width": 12.5,
        "height": 7.813
      },
      "polygonPoints": [
        58.333,
        73.438,
        70.833,
        73.438,
        70.833,
        81.251,
        58.333,
        81.251
      ],
      "boxedText": "Prying the true emerald into the wave statue unlocks the south door to T16; a hidden door in T7 links back to T8.",
      "dmNotes": "T6 Gemstone Puzzle: socket the real emerald into the wave statue to unlock the gold south door to T16. T7 Skeleton Closet has a hidden west door (DC 17 Perception) returning to T8.\n\nArchitecture: crystal floor, tomb_crystal_octagon_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t16_acid",
      "type": "room",
      "label": "T16 - Acid Pit Crossing",
      "roomNumber": "T16",
      "roomName": "Acid Pit Crossing",
      "bounds": {
        "x": 58.333,
        "y": 87.5,
        "width": 29.167,
        "height": 7.813
      },
      "polygonPoints": [
        58.333,
        87.5,
        87.5,
        87.5,
        87.5,
        95.313,
        58.333,
        95.313
      ],
      "boxedText": "Gust nozzles blast across a 3-ft stone bridge spanning a 10-ft pit of boiling green acid.",
      "dmNotes": "Acid Pit Hazard: Wind nozzles trigger on the bridge (DC 17 STR save or pushed into the boiling acid pit: 6d10 acid damage at start of turn).\n\nArchitecture: acid floor, tomb_acid_chasm_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t17_serpent",
      "type": "room",
      "label": "T17 - Jade Serpent Guardians’ Chamber",
      "roomNumber": "T17",
      "roomName": "Jade Serpent Guardians’ Chamber",
      "bounds": {
        "x": 72.917,
        "y": 68.75,
        "width": 16.667,
        "height": 17.188
      },
      "polygonPoints": [
        72.917,
        68.75,
        89.584,
        68.75,
        89.584,
        85.938,
        72.917,
        85.938
      ],
      "boxedText": "A six-armed jade marilith statue and two cobra statues guard the sacred Sword of Sharpness.",
      "dmNotes": "Disturbing the Sword of Sharpness animates the Jade Marilith construct and two Jade Spirit Nagas (cobras). Deploy from tray when the party touches the dais.\n\nEncounter Tray: Marilith, 2x Spirit Naga.\n\nArchitecture: moss floor, tomb_serpent_stone walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "Marilith",
        "2x Spirit Naga"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t18_music",
      "type": "room",
      "label": "T18 - Hall of Discordance",
      "roomNumber": "T18",
      "roomName": "Hall of Discordance",
      "bounds": {
        "x": 70.833,
        "y": 48.438,
        "width": 10.417,
        "height": 17.188
      },
      "polygonPoints": [
        70.833,
        48.438,
        81.25,
        48.438,
        81.25,
        65.626,
        70.833,
        65.626
      ],
      "boxedText": "Eight musical instruments lead north to the locked Mask Door (\"Pay the toll, in blood or in song\") into T19.",
      "dmNotes": "Mask Door Puzzle: DC 20 Performance on one of the instruments OR place hands inside both bronze masks (takes 4d10 slashing damage) to unlock the north door into T19.\n\nPoints of Interest / Secrets:\n• T18 Mask Door — \"Pay the toll, in blood or in song.\" (DC 20 Performance on an instrument, or place arms in both masks).\n\nArchitecture: crypt floor, tomb_purple_alcove walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t19_library",
      "type": "room",
      "label": "T19 - Library & T20a/T20b Void Closets",
      "roomNumber": "T19",
      "roomName": "Library & T20a/T20b Void Closets",
      "bounds": {
        "x": 62.5,
        "y": 43.75,
        "width": 29.167,
        "height": 7.813
      },
      "polygonPoints": [
        62.5,
        43.75,
        91.667,
        43.75,
        91.667,
        51.563,
        62.5,
        51.563
      ],
      "boxedText": "Five skeletal golem guardians watch shelves holding the Manual of Bodily Health and the Draconic key clue. Two locked Void Closets flank the south corners.",
      "dmNotes": "Skeletal Warrior Statues animate if books are stolen without speaking the passphrase. T20a & T20b Void Closets (locked DC 15 Sleight of Hand / Knock) each contain a Sphere of Annihilation.\n\nEncounter Tray: 5x Skeletal Warrior Statue, Stone Golem.\n\nPoints of Interest / Secrets:\n• T18 Mask Door — \"Pay the toll, in blood or in song.\" (DC 20 Performance on an instrument, or place arms in both masks).\n• T22 Vortex Bridge (See Invisibility): \"The vortex eats all magic, save for that from which it was born.\" (Evocation Red & Transmutation Orange).\n\nArchitecture: wood floor, tomb_library_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "5x Skeletal Warrior Statue",
        "Stone Golem"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t21_mirage",
      "type": "room",
      "label": "T21 - Phantasmal Mirage",
      "roomNumber": "T21",
      "roomName": "Phantasmal Mirage",
      "bounds": {
        "x": 62.5,
        "y": 26.563,
        "width": 10.417,
        "height": 17.188
      },
      "polygonPoints": [
        62.5,
        26.563,
        72.917,
        26.563,
        72.917,
        43.751,
        62.5,
        43.751
      ],
      "boxedText": "Undispellable magical darkness and eerie whispers hide an abandoned study along the western bypass.",
      "dmNotes": "Undispellable magical darkness fills this corridor (Truesight or Devil's Sight pierces it). Safe bypass around the T22 Vortex Bridge.\n\nArchitecture: crypt floor, tomb_blue_crypt walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t22_vortex",
      "type": "room",
      "label": "T22 - Vortex Bridge of Eight Schools",
      "roomNumber": "T22",
      "roomName": "Vortex Bridge of Eight Schools",
      "bounds": {
        "x": 77.083,
        "y": 31.25,
        "width": 14.583,
        "height": 12.5
      },
      "polygonPoints": [
        77.083,
        31.25,
        91.666,
        31.25,
        91.666,
        43.75,
        77.083,
        43.75
      ],
      "boxedText": "Only Evocation (red) and Transmutation (orange) tiles hold weight above the churning 60-ft gravity vortex.",
      "dmNotes": "Vortex Bridge Puzzle: Only Evocation (red) and Transmutation (orange) runes support weight. Stepping on any other school pulls the creature into the 60-ft gravity vortex (6d6 force damage, DC 18 DEX save to catch the ledge).\n\nPoints of Interest / Secrets:\n• T22 Vortex Bridge (See Invisibility): \"The vortex eats all magic, save for that from which it was born.\" (Evocation Red & Transmutation Orange).\n\nArchitecture: runic floor, tomb_vortex_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t23_lab",
      "type": "room",
      "label": "T23 - Arcane Laboratory",
      "roomNumber": "T23",
      "roomName": "Arcane Laboratory",
      "bounds": {
        "x": 66.667,
        "y": 35.938,
        "width": 10.417,
        "height": 7.813
      },
      "polygonPoints": [
        66.667,
        35.938,
        77.084,
        35.938,
        77.084,
        43.751,
        66.667,
        43.751
      ],
      "boxedText": "Three tall glass simulacrum cylinders glow crimson beside a trapped desk holding a rose quartz Crystal Ball and Acererak’s notes.",
      "dmNotes": "Arcane Lab: Contains rose quartz Crystal Ball and Acererak's simulacrum notes explaining Rerak's flaw. Desk drawer is warded with Glyph of Warding (5d8 thunder, DC 18 DEX).\n\nArchitecture: volcanic floor, tomb_arcane_lab_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t24_trench",
      "type": "room",
      "label": "T24 - Underwater Trench Mirage",
      "roomNumber": "T24",
      "roomName": "Underwater Trench Mirage",
      "bounds": {
        "x": 81.25,
        "y": 25,
        "width": 10.417,
        "height": 6.25
      },
      "polygonPoints": [
        81.25,
        25,
        91.667,
        25,
        91.667,
        31.25,
        81.25,
        31.25
      ],
      "boxedText": "An illusory deep-ocean trench with a hostile giant shark guards the northeast turn toward T25.",
      "dmNotes": "Illusory underwater trench (DC 18 Investigation to see through). A Giant Shark attacks creatures crossing the chamber.\n\nEncounter Tray: Giant Shark.\n\nArchitecture: acid floor, tomb_entrance_moss walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "Giant Shark"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t25_crypt_doors",
      "type": "room",
      "label": "T25 - Crypt Doors Antechamber",
      "roomNumber": "T25",
      "roomName": "Crypt Doors Antechamber",
      "bounds": {
        "x": 70.833,
        "y": 17.188,
        "width": 12.5,
        "height": 7.813
      },
      "polygonPoints": [
        70.833,
        17.188,
        83.333,
        17.188,
        83.333,
        25.001,
        70.833,
        25.001
      ],
      "boxedText": "Massive platinum-ringed double doors unlock when aligned to spell \"die\" in Draconic (or trigger a knockout-gas trap).",
      "dmNotes": "Draconic Combination Door: Align rings to spell \"die\" in Draconic (clue in T19 Library) or DC 25 Sleight of Hand / Knock. Forcing triggers Knockout Gas (DC 18 CON save or unconscious 1 minute).\n\nPoints of Interest / Secrets:\n• T25 Draconic Crypt Doors — Align three platinum rings to spell \"die\" in Draconic (or DC 25 Sleight of Hand / Knock; triggers Knockout Gas if forced).\n\nArchitecture: stone floor, tomb_rerak_crypt_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t26_rerak_crypt",
      "type": "room",
      "label": "T26 - Rerak’s Crypt",
      "roomNumber": "T26",
      "roomName": "Rerak’s Crypt",
      "bounds": {
        "x": 64.583,
        "y": 7.813,
        "width": 25,
        "height": 9.375
      },
      "polygonPoints": [
        64.583,
        7.813,
        89.583,
        7.813,
        89.583,
        17.188,
        64.583,
        17.188
      ],
      "boxedText": "Six pedestals of false treasures ring a black throne where Rerak, Acererak’s resentful false lich simulacrum, awaits.",
      "dmNotes": "BOSS ENCOUNTER CHAMBER.\n\nBOSS ENCOUNTER: Rerak (False Lich) carries the platinum skeleton key to T27. Uses Power Word Kill, Finger of Death, Disintegrate, Cloudkill, Globe of Invulnerability, and Paralyzing Touch.\n\nEncounter Tray: Rerak.\n\nPoints of Interest / Secrets:\n• T25 Draconic Crypt Doors — Align three platinum rings to spell \"die\" in Draconic (or DC 25 Sleight of Hand / Knock; triggers Knockout Gas if forced).\n\nArchitecture: moss floor, tomb_rerak_crypt_wall walls.",
      "color": "#ef4444",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [
        "Rerak"
      ],
      "hiddenMonsterNames": []
    },
    {
      "id": "zone_vecna-ch7-tomb-unified_t27_vault",
      "type": "room",
      "label": "T27 - Crypt Vault (Sixth Rod Piece)",
      "roomNumber": "T27",
      "roomName": "Crypt Vault (Sixth Rod Piece)",
      "bounds": {
        "x": 70.833,
        "y": 1.563,
        "width": 10.417,
        "height": 6.25
      },
      "polygonPoints": [
        70.833,
        1.563,
        81.25,
        1.563,
        81.25,
        7.813,
        70.833,
        7.813
      ],
      "boxedText": "Behind Rerak’s platinum door lies the sixth piece of the Rod of Seven Parts draped in a Robe of Stars, with a locked exit tunnel north.",
      "dmNotes": "Reward Vault: Sixth Piece of the Rod of Seven Parts + Robe of Stars. Unlocked with Rerak's platinum skeleton key; northern exit leads out of the Tomb.\n\nPoints of Interest / Secrets:\n• T27 Crypt Vault — Sixth Piece of the Rod of Seven Parts & Robe of Stars (unlocked with Rerak’s platinum skeleton key).\n\nArchitecture: stone floor, tomb_rerak_crypt_wall walls.",
      "color": "#f59e0b",
      "campaignId": "vecna-eve-of-ruin",
      "sceneId": "scene-vecna-ch7-tomb-unified",
      "monsters": [],
      "hiddenMonsterNames": []
    }
  ],
  "boardAnimatedFeatures": [
    {
      "id": "ch7_af_t16_acid_pit",
      "type": "toxic",
      "x": 72.917,
      "y": 91.406,
      "radius": 11.458,
      "intensity": 1.35,
      "speed": 1.15,
      "opacity": 0.72,
      "color": "#22c55e",
      "label": "T16 Boiling Acid Pit",
      "polygonPoints": [
        -12.084,
        -3.281,
        12.083,
        -3.281,
        12.083,
        3.281,
        -12.084,
        3.281
      ]
    },
    {
      "id": "ch7_af_t4_devil_portal",
      "type": "arcane",
      "x": 32.292,
      "y": 79.375,
      "radius": 2.917,
      "intensity": 1.4,
      "speed": 1.2,
      "opacity": 0.85,
      "color": "#38bdf8",
      "label": "T4 Great Blue Devil Mouth Portal"
    },
    {
      "id": "ch7_af_t8_nexus_fog",
      "type": "fog",
      "x": 45.417,
      "y": 82.5,
      "radius": 7.917,
      "intensity": 0.9,
      "speed": 0.6,
      "opacity": 0.45,
      "color": "#10b981",
      "label": "T8 Myriad Archways Mist"
    },
    {
      "id": "ch7_af_t8_portal_n",
      "type": "arcane",
      "x": 45.417,
      "y": 77.188,
      "radius": 2.292,
      "intensity": 1.2,
      "speed": 1.1,
      "opacity": 0.78,
      "color": "#10b981",
      "label": "T8 North Portal (→ T3)"
    },
    {
      "id": "ch7_af_t8_portal_s",
      "type": "arcane",
      "x": 45.417,
      "y": 87.813,
      "radius": 2.292,
      "intensity": 1.2,
      "speed": 1.1,
      "opacity": 0.78,
      "color": "#10b981",
      "label": "T8 South Portal (→ T14)"
    },
    {
      "id": "ch7_af_t8_portal_e",
      "type": "arcane",
      "x": 52.917,
      "y": 82.5,
      "radius": 2.292,
      "intensity": 1.2,
      "speed": 1.1,
      "opacity": 0.78,
      "color": "#a855f7",
      "label": "T8 East Portal (→ T20a Void)"
    },
    {
      "id": "ch7_af_t8_portal_w",
      "type": "arcane",
      "x": 37.917,
      "y": 82.5,
      "radius": 2.292,
      "intensity": 1.2,
      "speed": 1.1,
      "opacity": 0.78,
      "color": "#a855f7",
      "label": "T8 West Portal (→ T20b Void)"
    },
    {
      "id": "ch7_af_t12_fountain",
      "type": "water",
      "x": 40.625,
      "y": 51.563,
      "radius": 3.75,
      "intensity": 1.1,
      "speed": 0.9,
      "opacity": 0.75,
      "color": "#38bdf8",
      "label": "T12 Healing Fountain"
    },
    {
      "id": "ch7_af_t12_portal",
      "type": "arcane",
      "x": 40.625,
      "y": 43.75,
      "radius": 3.333,
      "intensity": 1.25,
      "speed": 1,
      "opacity": 0.75,
      "color": "#14b8a6",
      "label": "T12 Respite Portal"
    },
    {
      "id": "ch7_af_t13_celestial_fog",
      "type": "fog",
      "x": 41.667,
      "y": 33.594,
      "radius": 5.833,
      "intensity": 0.85,
      "speed": 0.45,
      "opacity": 0.5,
      "color": "#6366f1",
      "label": "T13 Celestial Sky Mist"
    },
    {
      "id": "ch7_af_t15_crimson_crystal",
      "type": "arcane",
      "x": 23.958,
      "y": 31.25,
      "radius": 3.333,
      "intensity": 1.5,
      "speed": 1.3,
      "opacity": 0.85,
      "color": "#ef4444",
      "label": "T15 Juggernaut Control Crystal"
    },
    {
      "id": "ch7_af_t21_darkness",
      "type": "fog",
      "x": 67.708,
      "y": 34.375,
      "radius": 5.417,
      "intensity": 1.2,
      "speed": 0.4,
      "opacity": 0.68,
      "color": "#1e1b4b",
      "label": "T21 Phantasmal Darkness",
      "polygonPoints": [
        -3.958,
        -8.125,
        4.167,
        -8.125,
        4.167,
        1.25,
        -0.833,
        1.25,
        -0.833,
        9.688,
        -3.958,
        9.688
      ]
    },
    {
      "id": "ch7_af_t22_gravity_vortex",
      "type": "arcane",
      "x": 84.792,
      "y": 37.5,
      "radius": 6.458,
      "intensity": 1.6,
      "speed": 1.8,
      "opacity": 0.82,
      "color": "#a855f7",
      "label": "T22 Gravity Vortex"
    },
    {
      "id": "ch7_af_t23_cylinders",
      "type": "arcane",
      "x": 71.667,
      "y": 39.063,
      "radius": 3.542,
      "intensity": 1.3,
      "speed": 0.95,
      "opacity": 0.78,
      "color": "#dc2626",
      "label": "T23 Simulacrum Cylinders"
    },
    {
      "id": "ch7_af_t24_trench_water",
      "type": "water",
      "x": 86.458,
      "y": 27.969,
      "radius": 4.792,
      "intensity": 1.2,
      "speed": 1,
      "opacity": 0.72,
      "color": "#0284c7",
      "label": "T24 Underwater Trench Mirage",
      "polygonPoints": [
        -6.25,
        -2.5,
        5.834,
        -2.5,
        5.834,
        2.5,
        -6.25,
        2.5
      ]
    },
    {
      "id": "ch7_af_t19_torch_w",
      "type": "torch",
      "x": 69.583,
      "y": 46.563,
      "radius": 2.708,
      "intensity": 1.1,
      "color": "#f97316",
      "label": "T19 West Torch"
    },
    {
      "id": "ch7_af_t19_torch_e",
      "type": "torch",
      "x": 85,
      "y": 46.563,
      "radius": 2.708,
      "intensity": 1.1,
      "color": "#f97316",
      "label": "T19 East Torch"
    },
    {
      "id": "ch7_af_t22_brazier_sw",
      "type": "torch",
      "x": 79.167,
      "y": 40.938,
      "radius": 2.917,
      "intensity": 1.25,
      "color": "#22c55e",
      "label": "T22 Green Brazier SW"
    },
    {
      "id": "ch7_af_t22_brazier_se",
      "type": "torch",
      "x": 90,
      "y": 40.938,
      "radius": 2.917,
      "intensity": 1.25,
      "color": "#22c55e",
      "label": "T22 Green Brazier SE"
    },
    {
      "id": "ch7_af_t22_brazier_nw",
      "type": "torch",
      "x": 79.167,
      "y": 33.125,
      "radius": 2.917,
      "intensity": 1.25,
      "color": "#22c55e",
      "label": "T22 Green Brazier NW"
    },
    {
      "id": "ch7_af_t22_brazier_ne",
      "type": "torch",
      "x": 90,
      "y": 33.125,
      "radius": 2.917,
      "intensity": 1.25,
      "color": "#22c55e",
      "label": "T22 Green Brazier NE"
    },
    {
      "id": "ch7_af_t25_brazier_w",
      "type": "torch",
      "x": 72.917,
      "y": 18.75,
      "radius": 2.708,
      "intensity": 1.1,
      "color": "#f97316",
      "label": "T25 West Brazier"
    },
    {
      "id": "ch7_af_t25_brazier_e",
      "type": "torch",
      "x": 81.25,
      "y": 18.75,
      "radius": 2.708,
      "intensity": 1.1,
      "color": "#f97316",
      "label": "T25 East Brazier"
    },
    {
      "id": "ch7_af_t26_brazier_w",
      "type": "torch",
      "x": 73.75,
      "y": 13.125,
      "radius": 3.125,
      "intensity": 1.35,
      "color": "#22c55e",
      "label": "T26 Rerak Brazier W"
    },
    {
      "id": "ch7_af_t26_brazier_e",
      "type": "torch",
      "x": 80.833,
      "y": 13.125,
      "radius": 3.125,
      "intensity": 1.35,
      "color": "#22c55e",
      "label": "T26 Rerak Brazier E"
    }
  ],
  "scene3d": {
    "version": 1,
    "floorMode": "map",
    "reliefStrength": 0.24,
    "gridW": 48,
    "gridH": 64,
    "cellPx": 64,
    "tiles": {
      "2,48": "stone",
      "2,49": "stone",
      "2,50": "stone",
      "2,51": "stone",
      "2,52": "stone",
      "2,53": "stone",
      "2,54": "stone",
      "3,48": "stone",
      "3,49": "stone",
      "3,50": "stone",
      "3,51": "stone",
      "3,52": "stone",
      "3,53": "stone",
      "3,54": "stone",
      "4,48": "stone",
      "4,49": "stone",
      "4,50": "stone",
      "4,51": "stone",
      "4,52": "stone",
      "4,53": "stone",
      "4,54": "stone",
      "5,48": "stone",
      "5,49": "stone",
      "5,50": "stone",
      "5,51": "stone",
      "5,52": "stone",
      "5,53": "stone",
      "5,54": "stone",
      "6,48": "stone",
      "6,49": "stone",
      "6,50": "stone",
      "6,51": "stone",
      "6,52": "stone",
      "6,53": "stone",
      "6,54": "stone",
      "10,58": "stone",
      "10,59": "stone",
      "10,60": "stone",
      "10,61": "stone",
      "11,58": "stone",
      "11,59": "stone",
      "11,60": "stone",
      "11,61": "stone",
      "12,58": "stone",
      "12,59": "stone",
      "12,60": "stone",
      "12,61": "stone",
      "13,58": "stone",
      "13,59": "stone",
      "13,60": "stone",
      "13,61": "stone",
      "14,58": "stone",
      "14,59": "stone",
      "14,60": "stone",
      "14,61": "stone",
      "8,49": "crypt",
      "8,50": "crypt",
      "8,51": "crypt",
      "8,52": "crypt",
      "8,53": "crypt",
      "8,54": "crypt",
      "8,55": "crypt",
      "8,56": "crypt",
      "9,49": "crypt",
      "9,50": "crypt",
      "9,51": "crypt",
      "9,52": "crypt",
      "9,53": "crypt",
      "9,54": "crypt",
      "9,55": "crypt",
      "9,56": "crypt",
      "10,49": "crypt",
      "10,50": "crypt",
      "10,51": "crypt",
      "10,52": "crypt",
      "10,53": "crypt",
      "10,54": "crypt",
      "10,55": "crypt",
      "10,56": "crypt",
      "11,49": "crypt",
      "11,50": "crypt",
      "11,51": "crypt",
      "11,52": "crypt",
      "11,53": "crypt",
      "11,54": "crypt",
      "11,55": "crypt",
      "11,56": "crypt",
      "12,49": "crypt",
      "12,50": "crypt",
      "12,51": "crypt",
      "12,52": "crypt",
      "12,53": "crypt",
      "12,54": "crypt",
      "12,55": "crypt",
      "12,56": "crypt",
      "13,49": "crypt",
      "13,50": "crypt",
      "13,51": "crypt",
      "13,52": "crypt",
      "13,53": "crypt",
      "13,54": "crypt",
      "13,55": "crypt",
      "13,56": "crypt",
      "14,49": "crypt",
      "14,50": "crypt",
      "14,51": "crypt",
      "14,52": "crypt",
      "14,53": "crypt",
      "14,54": "crypt",
      "14,55": "crypt",
      "14,56": "crypt",
      "15,49": "crypt",
      "15,50": "crypt",
      "15,51": "crypt",
      "15,52": "crypt",
      "15,53": "crypt",
      "15,54": "crypt",
      "15,55": "crypt",
      "15,56": "crypt",
      "16,49": "crypt",
      "16,50": "crypt",
      "16,51": "crypt",
      "16,52": "crypt",
      "16,53": "crypt",
      "16,54": "crypt",
      "16,55": "crypt",
      "16,56": "crypt",
      "15,58": "wood",
      "15,59": "wood",
      "15,60": "wood",
      "15,61": "wood",
      "16,58": "wood",
      "16,59": "wood",
      "16,60": "wood",
      "16,61": "wood",
      "17,58": "wood",
      "17,59": "wood",
      "17,60": "wood",
      "17,61": "wood",
      "18,58": "wood",
      "18,59": "wood",
      "18,60": "wood",
      "18,61": "wood",
      "19,58": "wood",
      "19,59": "wood",
      "19,60": "wood",
      "19,61": "wood",
      "20,58": "wood",
      "20,59": "wood",
      "20,60": "wood",
      "20,61": "wood",
      "21,58": "wood",
      "21,59": "wood",
      "21,60": "wood",
      "21,61": "wood",
      "22,58": "wood",
      "22,59": "wood",
      "22,60": "wood",
      "22,61": "wood",
      "23,58": "wood",
      "23,59": "wood",
      "23,60": "wood",
      "23,61": "wood",
      "24,58": "wood",
      "24,59": "wood",
      "24,60": "wood",
      "24,61": "wood",
      "18,49": "crypt",
      "18,50": "crypt",
      "18,51": "crypt",
      "18,52": "crypt",
      "18,53": "crypt",
      "18,54": "crypt",
      "18,55": "crypt",
      "18,56": "crypt",
      "19,49": "crypt",
      "19,50": "crypt",
      "19,51": "crypt",
      "19,52": "crypt",
      "19,53": "crypt",
      "19,54": "crypt",
      "19,55": "crypt",
      "19,56": "crypt",
      "20,49": "crypt",
      "20,50": "crypt",
      "20,51": "crypt",
      "20,52": "crypt",
      "20,53": "crypt",
      "20,54": "crypt",
      "20,55": "crypt",
      "20,56": "crypt",
      "21,49": "crypt",
      "21,50": "crypt",
      "21,51": "crypt",
      "21,52": "crypt",
      "21,53": "crypt",
      "21,54": "crypt",
      "21,55": "crypt",
      "21,56": "crypt",
      "22,49": "crypt",
      "22,50": "crypt",
      "22,51": "crypt",
      "22,52": "crypt",
      "22,53": "crypt",
      "22,54": "crypt",
      "22,55": "crypt",
      "22,56": "crypt",
      "23,49": "crypt",
      "23,50": "crypt",
      "23,51": "crypt",
      "23,52": "crypt",
      "23,53": "crypt",
      "23,54": "crypt",
      "23,55": "crypt",
      "23,56": "crypt",
      "24,49": "crypt",
      "24,50": "crypt",
      "24,51": "crypt",
      "24,52": "crypt",
      "24,53": "crypt",
      "24,54": "crypt",
      "24,55": "crypt",
      "24,56": "crypt",
      "25,49": "crypt",
      "25,50": "crypt",
      "25,51": "crypt",
      "25,52": "crypt",
      "25,53": "crypt",
      "25,54": "crypt",
      "25,55": "crypt",
      "25,56": "crypt",
      "26,49": "crypt",
      "26,50": "crypt",
      "26,51": "crypt",
      "26,52": "crypt",
      "26,53": "crypt",
      "26,54": "crypt",
      "26,55": "crypt",
      "26,56": "crypt",
      "8,32": "stone",
      "8,33": "stone",
      "8,34": "stone",
      "8,35": "stone",
      "8,36": "stone",
      "8,37": "stone",
      "8,38": "stone",
      "8,39": "stone",
      "8,40": "stone",
      "8,41": "stone",
      "8,42": "stone",
      "8,43": "stone",
      "8,44": "stone",
      "8,45": "stone",
      "9,32": "stone",
      "9,33": "stone",
      "9,34": "stone",
      "9,35": "stone",
      "9,36": "stone",
      "9,37": "stone",
      "9,38": "stone",
      "9,39": "stone",
      "9,40": "stone",
      "9,41": "stone",
      "9,42": "stone",
      "9,43": "stone",
      "9,44": "stone",
      "9,45": "stone",
      "10,32": "stone",
      "10,33": "stone",
      "10,34": "stone",
      "10,35": "stone",
      "10,36": "stone",
      "10,37": "stone",
      "10,38": "stone",
      "10,39": "stone",
      "10,40": "stone",
      "10,41": "stone",
      "10,42": "stone",
      "10,43": "stone",
      "10,44": "stone",
      "10,45": "stone",
      "11,32": "stone",
      "11,33": "stone",
      "11,34": "stone",
      "11,35": "stone",
      "11,36": "stone",
      "11,37": "stone",
      "11,38": "stone",
      "11,39": "stone",
      "11,40": "stone",
      "11,41": "stone",
      "11,42": "stone",
      "11,43": "stone",
      "11,44": "stone",
      "11,45": "stone",
      "12,32": "stone",
      "12,33": "stone",
      "12,34": "stone",
      "12,35": "stone",
      "12,36": "stone",
      "12,37": "stone",
      "12,38": "stone",
      "12,39": "stone",
      "12,40": "stone",
      "12,41": "stone",
      "12,42": "stone",
      "12,43": "stone",
      "12,44": "stone",
      "12,45": "stone",
      "13,32": "stone",
      "13,33": "stone",
      "13,34": "stone",
      "13,35": "stone",
      "13,36": "stone",
      "13,37": "stone",
      "13,38": "stone",
      "13,39": "stone",
      "13,40": "stone",
      "13,41": "stone",
      "13,42": "stone",
      "13,43": "stone",
      "13,44": "stone",
      "13,45": "stone",
      "14,32": "stone",
      "14,33": "stone",
      "14,34": "stone",
      "14,35": "stone",
      "14,36": "stone",
      "14,37": "stone",
      "14,38": "stone",
      "14,39": "stone",
      "14,40": "stone",
      "14,41": "stone",
      "14,42": "stone",
      "14,43": "stone",
      "14,44": "stone",
      "14,45": "stone",
      "8,23": "stone",
      "8,24": "stone",
      "8,25": "stone",
      "8,26": "stone",
      "8,27": "stone",
      "8,28": "stone",
      "8,29": "stone",
      "8,30": "stone",
      "8,31": "stone",
      "9,23": "stone",
      "9,24": "stone",
      "9,25": "stone",
      "9,26": "stone",
      "9,27": "stone",
      "9,28": "stone",
      "9,29": "stone",
      "9,30": "stone",
      "9,31": "stone",
      "10,23": "stone",
      "10,24": "stone",
      "10,25": "stone",
      "10,26": "stone",
      "10,27": "stone",
      "10,28": "stone",
      "10,29": "stone",
      "10,30": "stone",
      "10,31": "stone",
      "11,23": "stone",
      "11,24": "stone",
      "11,25": "stone",
      "11,26": "stone",
      "11,27": "stone",
      "11,28": "stone",
      "11,29": "stone",
      "11,30": "stone",
      "11,31": "stone",
      "12,23": "stone",
      "12,24": "stone",
      "12,25": "stone",
      "12,26": "stone",
      "12,27": "stone",
      "12,28": "stone",
      "12,29": "stone",
      "12,30": "stone",
      "12,31": "stone",
      "13,23": "stone",
      "13,24": "stone",
      "13,25": "stone",
      "13,26": "stone",
      "13,27": "stone",
      "13,28": "stone",
      "13,29": "stone",
      "13,30": "stone",
      "13,31": "stone",
      "14,23": "stone",
      "14,24": "stone",
      "14,25": "stone",
      "14,26": "stone",
      "14,27": "stone",
      "14,28": "stone",
      "14,29": "stone",
      "14,30": "stone",
      "14,31": "stone",
      "15,23": "stone",
      "15,24": "stone",
      "15,25": "stone",
      "15,26": "stone",
      "15,27": "stone",
      "15,28": "stone",
      "15,29": "stone",
      "15,30": "stone",
      "15,31": "stone",
      "8,18": "lava",
      "8,19": "lava",
      "8,20": "lava",
      "8,21": "lava",
      "9,18": "lava",
      "9,19": "lava",
      "9,20": "lava",
      "9,21": "lava",
      "10,18": "lava",
      "10,19": "lava",
      "10,20": "lava",
      "10,21": "lava",
      "11,18": "lava",
      "11,19": "lava",
      "11,20": "lava",
      "11,21": "lava",
      "12,18": "lava",
      "12,19": "lava",
      "12,20": "lava",
      "12,21": "lava",
      "13,18": "lava",
      "13,19": "lava",
      "13,20": "lava",
      "13,21": "lava",
      "14,18": "lava",
      "14,19": "lava",
      "14,20": "lava",
      "14,21": "lava",
      "16,26": "stone",
      "16,27": "stone",
      "16,28": "stone",
      "16,29": "stone",
      "16,30": "stone",
      "16,31": "stone",
      "16,32": "stone",
      "16,33": "stone",
      "16,34": "stone",
      "16,35": "stone",
      "16,36": "stone",
      "16,37": "stone",
      "16,38": "stone",
      "16,39": "stone",
      "17,26": "stone",
      "17,27": "stone",
      "17,28": "stone",
      "17,29": "stone",
      "17,30": "stone",
      "17,31": "stone",
      "17,32": "stone",
      "17,33": "stone",
      "17,34": "stone",
      "17,35": "stone",
      "17,36": "stone",
      "17,37": "stone",
      "17,38": "stone",
      "17,39": "stone",
      "18,26": "stone",
      "18,27": "stone",
      "18,28": "stone",
      "18,29": "stone",
      "18,30": "stone",
      "18,31": "stone",
      "18,32": "stone",
      "18,33": "stone",
      "18,34": "stone",
      "18,35": "stone",
      "18,36": "stone",
      "18,37": "stone",
      "18,38": "stone",
      "18,39": "stone",
      "19,26": "stone",
      "19,27": "stone",
      "19,28": "stone",
      "19,29": "stone",
      "19,30": "stone",
      "19,31": "stone",
      "19,32": "stone",
      "19,33": "stone",
      "19,34": "stone",
      "19,35": "stone",
      "19,36": "stone",
      "19,37": "stone",
      "19,38": "stone",
      "19,39": "stone",
      "20,26": "stone",
      "20,27": "stone",
      "20,28": "stone",
      "20,29": "stone",
      "20,30": "stone",
      "20,31": "stone",
      "20,32": "stone",
      "20,33": "stone",
      "20,34": "stone",
      "20,35": "stone",
      "20,36": "stone",
      "20,37": "stone",
      "20,38": "stone",
      "20,39": "stone",
      "21,26": "stone",
      "21,27": "stone",
      "21,28": "stone",
      "21,29": "stone",
      "21,30": "stone",
      "21,31": "stone",
      "21,32": "stone",
      "21,33": "stone",
      "21,34": "stone",
      "21,35": "stone",
      "21,36": "stone",
      "21,37": "stone",
      "21,38": "stone",
      "21,39": "stone",
      "22,26": "stone",
      "22,27": "stone",
      "22,28": "stone",
      "22,29": "stone",
      "22,30": "stone",
      "22,31": "stone",
      "22,32": "stone",
      "22,33": "stone",
      "22,34": "stone",
      "22,35": "stone",
      "22,36": "stone",
      "22,37": "stone",
      "22,38": "stone",
      "22,39": "stone",
      "17,18": "crypt",
      "17,19": "crypt",
      "17,20": "crypt",
      "17,21": "crypt",
      "17,22": "crypt",
      "17,23": "crypt",
      "17,24": "crypt",
      "18,18": "crypt",
      "18,19": "crypt",
      "18,20": "crypt",
      "18,21": "crypt",
      "18,22": "crypt",
      "18,23": "crypt",
      "18,24": "crypt",
      "19,18": "crypt",
      "19,19": "crypt",
      "19,20": "crypt",
      "19,21": "crypt",
      "19,22": "crypt",
      "19,23": "crypt",
      "19,24": "crypt",
      "20,18": "crypt",
      "20,19": "crypt",
      "20,20": "crypt",
      "20,21": "crypt",
      "20,22": "crypt",
      "20,23": "crypt",
      "20,24": "crypt",
      "21,18": "crypt",
      "21,19": "crypt",
      "21,20": "crypt",
      "21,21": "crypt",
      "21,22": "crypt",
      "21,23": "crypt",
      "21,24": "crypt",
      "22,18": "crypt",
      "22,19": "crypt",
      "22,20": "crypt",
      "22,21": "crypt",
      "22,22": "crypt",
      "22,23": "crypt",
      "22,24": "crypt",
      "17,41": "stone",
      "17,42": "stone",
      "17,43": "stone",
      "17,44": "stone",
      "17,45": "stone",
      "17,46": "stone",
      "18,41": "stone",
      "18,42": "stone",
      "18,43": "stone",
      "18,44": "stone",
      "18,45": "stone",
      "18,46": "stone",
      "19,41": "stone",
      "19,42": "stone",
      "19,43": "stone",
      "19,44": "stone",
      "19,45": "stone",
      "19,46": "stone",
      "20,41": "stone",
      "20,42": "stone",
      "20,43": "stone",
      "20,44": "stone",
      "20,45": "stone",
      "20,46": "stone",
      "21,41": "stone",
      "21,42": "stone",
      "21,43": "stone",
      "21,44": "stone",
      "21,45": "stone",
      "21,46": "stone",
      "22,41": "stone",
      "22,42": "stone",
      "22,43": "stone",
      "22,44": "stone",
      "22,45": "stone",
      "22,46": "stone",
      "28,47": "crypt",
      "28,48": "crypt",
      "28,49": "crypt",
      "28,50": "crypt",
      "28,51": "crypt",
      "29,47": "crypt",
      "29,48": "crypt",
      "29,49": "crypt",
      "29,50": "crypt",
      "29,51": "crypt",
      "30,47": "crypt",
      "30,48": "crypt",
      "30,49": "crypt",
      "30,50": "crypt",
      "30,51": "crypt",
      "31,47": "crypt",
      "31,48": "crypt",
      "31,49": "crypt",
      "31,50": "crypt",
      "31,51": "crypt",
      "32,47": "crypt",
      "32,48": "crypt",
      "32,49": "crypt",
      "32,50": "crypt",
      "32,51": "crypt",
      "33,47": "crypt",
      "33,48": "crypt",
      "33,49": "crypt",
      "33,50": "crypt",
      "33,51": "crypt",
      "28,56": "water",
      "28,57": "water",
      "28,58": "water",
      "28,59": "water",
      "28,60": "water",
      "29,56": "water",
      "29,57": "water",
      "29,58": "water",
      "29,59": "water",
      "29,60": "water",
      "30,56": "water",
      "30,57": "water",
      "30,58": "water",
      "30,59": "water",
      "30,60": "water",
      "31,56": "water",
      "31,57": "water",
      "31,58": "water",
      "31,59": "water",
      "31,60": "water",
      "32,56": "water",
      "32,57": "water",
      "32,58": "water",
      "32,59": "water",
      "32,60": "water",
      "33,56": "water",
      "33,57": "water",
      "33,58": "water",
      "33,59": "water",
      "33,60": "water",
      "34,56": "water",
      "34,57": "water",
      "34,58": "water",
      "34,59": "water",
      "34,60": "water",
      "35,56": "water",
      "35,57": "water",
      "35,58": "water",
      "35,59": "water",
      "35,60": "water",
      "36,56": "water",
      "36,57": "water",
      "36,58": "water",
      "36,59": "water",
      "36,60": "water",
      "37,56": "water",
      "37,57": "water",
      "37,58": "water",
      "37,59": "water",
      "37,60": "water",
      "38,56": "water",
      "38,57": "water",
      "38,58": "water",
      "38,59": "water",
      "38,60": "water",
      "39,56": "water",
      "39,57": "water",
      "39,58": "water",
      "39,59": "water",
      "39,60": "water",
      "40,56": "water",
      "40,57": "water",
      "40,58": "water",
      "40,59": "water",
      "40,60": "water",
      "41,56": "water",
      "41,57": "water",
      "41,58": "water",
      "41,59": "water",
      "41,60": "water",
      "35,44": "stone",
      "35,45": "stone",
      "35,46": "stone",
      "35,47": "stone",
      "35,48": "stone",
      "35,49": "stone",
      "35,50": "stone",
      "35,51": "stone",
      "35,52": "stone",
      "35,53": "stone",
      "35,54": "stone",
      "36,44": "stone",
      "36,45": "stone",
      "36,46": "stone",
      "36,47": "stone",
      "36,48": "stone",
      "36,49": "stone",
      "36,50": "stone",
      "36,51": "stone",
      "36,52": "stone",
      "36,53": "stone",
      "36,54": "stone",
      "37,44": "stone",
      "37,45": "stone",
      "37,46": "stone",
      "37,47": "stone",
      "37,48": "stone",
      "37,49": "stone",
      "37,50": "stone",
      "37,51": "stone",
      "37,52": "stone",
      "37,53": "stone",
      "37,54": "stone",
      "38,44": "stone",
      "38,45": "stone",
      "38,46": "stone",
      "38,47": "stone",
      "38,48": "stone",
      "38,49": "stone",
      "38,50": "stone",
      "38,51": "stone",
      "38,52": "stone",
      "38,53": "stone",
      "38,54": "stone",
      "39,44": "stone",
      "39,45": "stone",
      "39,46": "stone",
      "39,47": "stone",
      "39,48": "stone",
      "39,49": "stone",
      "39,50": "stone",
      "39,51": "stone",
      "39,52": "stone",
      "39,53": "stone",
      "39,54": "stone",
      "40,44": "stone",
      "40,45": "stone",
      "40,46": "stone",
      "40,47": "stone",
      "40,48": "stone",
      "40,49": "stone",
      "40,50": "stone",
      "40,51": "stone",
      "40,52": "stone",
      "40,53": "stone",
      "40,54": "stone",
      "41,44": "stone",
      "41,45": "stone",
      "41,46": "stone",
      "41,47": "stone",
      "41,48": "stone",
      "41,49": "stone",
      "41,50": "stone",
      "41,51": "stone",
      "41,52": "stone",
      "41,53": "stone",
      "41,54": "stone",
      "42,44": "stone",
      "42,45": "stone",
      "42,46": "stone",
      "42,47": "stone",
      "42,48": "stone",
      "42,49": "stone",
      "42,50": "stone",
      "42,51": "stone",
      "42,52": "stone",
      "42,53": "stone",
      "42,54": "stone",
      "34,31": "wood",
      "34,32": "wood",
      "34,33": "crypt",
      "34,34": "crypt",
      "34,35": "crypt",
      "34,36": "crypt",
      "34,37": "crypt",
      "34,38": "crypt",
      "34,39": "crypt",
      "34,40": "crypt",
      "34,41": "crypt",
      "35,31": "wood",
      "35,32": "wood",
      "35,33": "crypt",
      "35,34": "crypt",
      "35,35": "crypt",
      "35,36": "crypt",
      "35,37": "crypt",
      "35,38": "crypt",
      "35,39": "crypt",
      "35,40": "crypt",
      "35,41": "crypt",
      "36,31": "wood",
      "36,32": "wood",
      "36,33": "crypt",
      "36,34": "crypt",
      "36,35": "crypt",
      "36,36": "crypt",
      "36,37": "crypt",
      "36,38": "crypt",
      "36,39": "crypt",
      "36,40": "crypt",
      "36,41": "crypt",
      "37,31": "wood",
      "37,32": "wood",
      "37,33": "crypt",
      "37,34": "crypt",
      "37,35": "crypt",
      "37,36": "crypt",
      "37,37": "crypt",
      "37,38": "crypt",
      "37,39": "crypt",
      "37,40": "crypt",
      "37,41": "crypt",
      "38,31": "wood",
      "38,32": "wood",
      "38,33": "crypt",
      "38,34": "crypt",
      "38,35": "crypt",
      "38,36": "crypt",
      "38,37": "crypt",
      "38,38": "crypt",
      "38,39": "crypt",
      "38,40": "crypt",
      "38,41": "crypt",
      "30,28": "wood",
      "30,29": "wood",
      "30,30": "wood",
      "30,31": "wood",
      "30,32": "wood",
      "31,28": "wood",
      "31,29": "wood",
      "31,30": "wood",
      "31,31": "wood",
      "31,32": "wood",
      "32,28": "wood",
      "32,29": "wood",
      "32,30": "wood",
      "32,31": "wood",
      "32,32": "wood",
      "33,28": "wood",
      "33,29": "wood",
      "33,30": "wood",
      "33,31": "wood",
      "33,32": "wood",
      "34,28": "wood",
      "34,29": "wood",
      "34,30": "wood",
      "35,28": "wood",
      "35,29": "wood",
      "35,30": "wood",
      "36,28": "wood",
      "36,29": "wood",
      "36,30": "wood",
      "37,28": "wood",
      "37,29": "wood",
      "37,30": "wood",
      "38,28": "wood",
      "38,29": "wood",
      "38,30": "wood",
      "39,28": "wood",
      "39,29": "wood",
      "39,30": "wood",
      "39,31": "wood",
      "39,32": "wood",
      "40,28": "wood",
      "40,29": "wood",
      "40,30": "wood",
      "40,31": "wood",
      "40,32": "wood",
      "41,28": "wood",
      "41,29": "wood",
      "41,30": "wood",
      "41,31": "wood",
      "41,32": "wood",
      "42,28": "wood",
      "42,29": "wood",
      "42,30": "wood",
      "42,31": "wood",
      "42,32": "wood",
      "43,28": "wood",
      "43,29": "wood",
      "43,30": "wood",
      "43,31": "wood",
      "43,32": "wood",
      "30,17": "crypt",
      "30,18": "crypt",
      "30,19": "crypt",
      "30,20": "crypt",
      "30,21": "crypt",
      "30,22": "crypt",
      "30,23": "crypt",
      "30,24": "crypt",
      "30,25": "crypt",
      "30,26": "crypt",
      "30,27": "crypt",
      "31,17": "crypt",
      "31,18": "crypt",
      "31,19": "crypt",
      "31,20": "crypt",
      "31,21": "crypt",
      "31,22": "crypt",
      "31,23": "crypt",
      "31,24": "crypt",
      "31,25": "crypt",
      "31,26": "crypt",
      "31,27": "crypt",
      "32,17": "crypt",
      "32,18": "crypt",
      "32,19": "crypt",
      "32,20": "crypt",
      "32,21": "crypt",
      "32,22": "crypt",
      "32,23": "lava",
      "32,24": "lava",
      "32,25": "lava",
      "32,26": "lava",
      "32,27": "lava",
      "33,17": "crypt",
      "33,18": "crypt",
      "33,19": "crypt",
      "33,20": "crypt",
      "33,21": "crypt",
      "33,22": "crypt",
      "33,23": "lava",
      "33,24": "lava",
      "33,25": "lava",
      "33,26": "lava",
      "33,27": "lava",
      "34,17": "crypt",
      "34,18": "crypt",
      "34,19": "crypt",
      "34,20": "crypt",
      "34,21": "crypt",
      "34,22": "crypt",
      "34,23": "lava",
      "34,24": "lava",
      "34,25": "lava",
      "34,26": "lava",
      "34,27": "lava",
      "37,20": "crypt",
      "37,21": "crypt",
      "37,22": "crypt",
      "37,23": "crypt",
      "37,24": "crypt",
      "37,25": "crypt",
      "37,26": "crypt",
      "37,27": "crypt",
      "38,20": "crypt",
      "38,21": "crypt",
      "38,22": "crypt",
      "38,23": "crypt",
      "38,24": "crypt",
      "38,25": "crypt",
      "38,26": "crypt",
      "38,27": "crypt",
      "39,20": "crypt",
      "39,21": "crypt",
      "39,22": "crypt",
      "39,23": "crypt",
      "39,24": "crypt",
      "39,25": "crypt",
      "39,26": "crypt",
      "39,27": "crypt",
      "40,20": "crypt",
      "40,21": "crypt",
      "40,22": "crypt",
      "40,23": "crypt",
      "40,24": "crypt",
      "40,25": "crypt",
      "40,26": "crypt",
      "40,27": "crypt",
      "41,20": "crypt",
      "41,21": "crypt",
      "41,22": "crypt",
      "41,23": "crypt",
      "41,24": "crypt",
      "41,25": "crypt",
      "41,26": "crypt",
      "41,27": "crypt",
      "42,20": "crypt",
      "42,21": "crypt",
      "42,22": "crypt",
      "42,23": "crypt",
      "42,24": "crypt",
      "42,25": "crypt",
      "42,26": "crypt",
      "42,27": "crypt",
      "43,20": "crypt",
      "43,21": "crypt",
      "43,22": "crypt",
      "43,23": "crypt",
      "43,24": "crypt",
      "43,25": "crypt",
      "43,26": "crypt",
      "43,27": "crypt",
      "35,23": "lava",
      "35,24": "lava",
      "35,25": "lava",
      "35,26": "lava",
      "35,27": "lava",
      "36,23": "lava",
      "36,24": "lava",
      "36,25": "lava",
      "36,26": "lava",
      "36,27": "lava",
      "39,16": "water",
      "39,17": "water",
      "39,18": "water",
      "39,19": "water",
      "40,16": "water",
      "40,17": "water",
      "40,18": "water",
      "40,19": "water",
      "41,16": "water",
      "41,17": "water",
      "41,18": "water",
      "41,19": "water",
      "42,16": "water",
      "42,17": "water",
      "42,18": "water",
      "42,19": "water",
      "43,16": "water",
      "43,17": "water",
      "43,18": "water",
      "43,19": "water",
      "34,11": "stone",
      "34,12": "stone",
      "34,13": "stone",
      "34,14": "stone",
      "34,15": "stone",
      "35,11": "stone",
      "35,12": "stone",
      "35,13": "stone",
      "35,14": "stone",
      "35,15": "stone",
      "36,11": "stone",
      "36,12": "stone",
      "36,13": "stone",
      "36,14": "stone",
      "36,15": "stone",
      "37,11": "stone",
      "37,12": "stone",
      "37,13": "stone",
      "37,14": "stone",
      "37,15": "stone",
      "38,11": "stone",
      "38,12": "stone",
      "38,13": "stone",
      "38,14": "stone",
      "38,15": "stone",
      "39,11": "stone",
      "39,12": "stone",
      "39,13": "stone",
      "39,14": "stone",
      "39,15": "stone",
      "31,5": "stone",
      "31,6": "stone",
      "31,7": "stone",
      "31,8": "stone",
      "31,9": "stone",
      "31,10": "stone",
      "32,5": "stone",
      "32,6": "stone",
      "32,7": "stone",
      "32,8": "stone",
      "32,9": "stone",
      "32,10": "stone",
      "33,5": "stone",
      "33,6": "stone",
      "33,7": "stone",
      "33,8": "stone",
      "33,9": "stone",
      "33,10": "stone",
      "34,5": "stone",
      "34,6": "stone",
      "34,7": "stone",
      "34,8": "stone",
      "34,9": "stone",
      "34,10": "stone",
      "35,5": "stone",
      "35,6": "stone",
      "35,7": "stone",
      "35,8": "stone",
      "35,9": "stone",
      "35,10": "stone",
      "36,5": "stone",
      "36,6": "stone",
      "36,7": "stone",
      "36,8": "stone",
      "36,9": "stone",
      "36,10": "stone",
      "37,5": "stone",
      "37,6": "stone",
      "37,7": "stone",
      "37,8": "stone",
      "37,9": "stone",
      "37,10": "stone",
      "38,5": "stone",
      "38,6": "stone",
      "38,7": "stone",
      "38,8": "stone",
      "38,9": "stone",
      "38,10": "stone",
      "39,5": "stone",
      "39,6": "stone",
      "39,7": "stone",
      "39,8": "stone",
      "39,9": "stone",
      "39,10": "stone",
      "40,5": "stone",
      "40,6": "stone",
      "40,7": "stone",
      "40,8": "stone",
      "40,9": "stone",
      "40,10": "stone",
      "41,5": "stone",
      "41,6": "stone",
      "41,7": "stone",
      "41,8": "stone",
      "41,9": "stone",
      "41,10": "stone",
      "42,5": "stone",
      "42,6": "stone",
      "42,7": "stone",
      "42,8": "stone",
      "42,9": "stone",
      "42,10": "stone",
      "34,1": "stone",
      "34,2": "stone",
      "34,3": "stone",
      "34,4": "stone",
      "35,1": "stone",
      "35,2": "stone",
      "35,3": "stone",
      "35,4": "stone",
      "36,1": "stone",
      "36,2": "stone",
      "36,3": "stone",
      "36,4": "stone",
      "37,1": "stone",
      "37,2": "stone",
      "37,3": "stone",
      "37,4": "stone",
      "38,1": "stone",
      "38,2": "stone",
      "38,3": "stone",
      "38,4": "stone"
    },
    "props": [
      {
        "id": "u3_s3_b_1",
        "type": "torch",
        "gx": 13.71,
        "gz": 59.18
      },
      {
        "id": "u3_s3_b_2",
        "type": "torch",
        "gx": 12.84,
        "gz": 59.18
      },
      {
        "id": "u3_s3_b_3",
        "type": "torch",
        "gx": 11.96,
        "gz": 59.18
      },
      {
        "id": "u3_s3_b_4",
        "type": "torch",
        "gx": 13.71,
        "gz": 60.4
      },
      {
        "id": "u3_s3_b_5",
        "type": "torch",
        "gx": 12.84,
        "gz": 60.4
      },
      {
        "id": "u3_s3_b_6",
        "type": "torch",
        "gx": 11.96,
        "gz": 60.4
      },
      {
        "id": "u3_s3_dc_b1",
        "type": "torch",
        "gx": 16.08,
        "gz": 50.16
      },
      {
        "id": "u3_s3_dc_b2",
        "type": "torch",
        "gx": 13.97,
        "gz": 48.24
      },
      {
        "id": "u3_s3_dc_b3",
        "type": "torch",
        "gx": 8.29,
        "gz": 53.75
      },
      {
        "id": "u3_s3_dc_b4",
        "type": "torch",
        "gx": 10.56,
        "gz": 56.11
      },
      {
        "id": "u3_s3_gs_core",
        "type": "green_brazier",
        "gx": 21.59,
        "gz": 52.44
      },
      {
        "id": "u1_s1_pillar_nw",
        "type": "beveled_pillar",
        "gx": 13,
        "gz": 25.2,
        "materialId": "pillar_tomb_beveled"
      },
      {
        "id": "u1_s1_pillar_ne",
        "type": "beveled_pillar",
        "gx": 13,
        "gz": 28.9,
        "materialId": "pillar_tomb_beveled"
      },
      {
        "id": "u1_s1_pillar_sw",
        "type": "beveled_pillar",
        "gx": 10.3,
        "gz": 25.2,
        "materialId": "pillar_tomb_beveled"
      },
      {
        "id": "u1_s1_pillar_se",
        "type": "beveled_pillar",
        "gx": 10.3,
        "gz": 28.9,
        "materialId": "pillar_tomb_beveled"
      },
      {
        "id": "u1_s1_prism",
        "type": "prism_altar",
        "gx": 19.3,
        "gz": 43.5
      },
      {
        "id": "u1_s1_red_crystal",
        "type": "red_crystal_pedestal",
        "gx": 12.5,
        "gz": 19.4
      },
      {
        "id": "u1_s1_portal_brazier_l",
        "type": "torch",
        "gx": 16.8,
        "gz": 29.7
      },
      {
        "id": "u1_s1_portal_brazier_r",
        "type": "torch",
        "gx": 16.8,
        "gz": 35.3
      },
      {
        "id": "u1_s1_bones_1",
        "type": "bone_pile",
        "gx": 11.4,
        "gz": 35.4,
        "scale": 0.95
      },
      {
        "id": "u1_s1_bones_2",
        "type": "bone_pile",
        "gx": 13.6,
        "gz": 27.6,
        "scale": 0.8
      },
      {
        "id": "u2_s2_inst_horn",
        "type": "horn",
        "gx": 37.1,
        "gz": 32.5
      },
      {
        "id": "u2_s2_inst_mandolin",
        "type": "canaith_mandolin",
        "gx": 37.1,
        "gz": 36.7
      },
      {
        "id": "u2_s2_inst_flute",
        "type": "flute",
        "gx": 37.1,
        "gz": 38.8
      },
      {
        "id": "u2_s2_inst_bagpipes",
        "type": "bagpipes",
        "gx": 34.8,
        "gz": 36.7
      },
      {
        "id": "u2_s2_brazier_serp_l",
        "type": "green_brazier",
        "gx": 35.9,
        "gz": 45.7
      },
      {
        "id": "u2_s2_brazier_serp_r",
        "type": "green_brazier",
        "gx": 35.9,
        "gz": 52.9
      },
      {
        "id": "u2_s2_brazier_acid_nw",
        "type": "green_brazier",
        "gx": 41.2,
        "gz": 56.9
      },
      {
        "id": "u2_s2_brazier_acid_ne",
        "type": "green_brazier",
        "gx": 41.2,
        "gz": 60
      },
      {
        "id": "u2_s2_brazier_acid_sw",
        "type": "green_brazier",
        "gx": 28.5,
        "gz": 56.9
      },
      {
        "id": "u2_s2_brazier_acid_se",
        "type": "green_brazier",
        "gx": 28.5,
        "gz": 60
      },
      {
        "id": "u_t19_torch_w",
        "type": "torch",
        "gx": 33.4,
        "gz": 29.8
      },
      {
        "id": "u_t19_torch_e",
        "type": "torch",
        "gx": 40.8,
        "gz": 29.8
      },
      {
        "id": "u_t22_brazier_sw",
        "type": "green_brazier",
        "gx": 38,
        "gz": 26.2
      },
      {
        "id": "u_t22_brazier_se",
        "type": "green_brazier",
        "gx": 43.2,
        "gz": 26.2
      },
      {
        "id": "u_t22_brazier_nw",
        "type": "green_brazier",
        "gx": 38,
        "gz": 21.2
      },
      {
        "id": "u_t22_brazier_ne",
        "type": "green_brazier",
        "gx": 43.2,
        "gz": 21.2
      },
      {
        "id": "u_t25_brazier_w",
        "type": "torch",
        "gx": 35,
        "gz": 12
      },
      {
        "id": "u_t25_brazier_e",
        "type": "torch",
        "gx": 39,
        "gz": 12
      },
      {
        "id": "u_t26_brazier_w",
        "type": "green_brazier",
        "gx": 35.4,
        "gz": 8.4
      },
      {
        "id": "u_t26_brazier_e",
        "type": "green_brazier",
        "gx": 38.8,
        "gz": 8.4
      },
      {
        "id": "u_t27_chest",
        "type": "treasure_chest",
        "gx": 37.1,
        "gz": 3.1
      }
    ],
    "platforms": [],
    "waterMode": "off",
    "waterLevel": -0.5,
    "wallDisplayMode": "cutaway",
    "defaultWallMaterial": "tomb_entrance_moss",
    "defaultDoorMaterial": "door_oak",
    "moodLight": true,
    "fogEnabled": true,
    "updatedAt": 1700000000000
  },
  "updatedAt": 1700000000000
} as const;

export function getVecnaCh7FallbackScene(): Scene {
  const tokens: SceneToken[] = HERO_SPAWNS.map((h) => {
    const avatarUrl =
      CHARACTER_TOKEN_IMAGES[h.heroKey as keyof typeof CHARACTER_TOKEN_IMAGES] ||
      CHARACTER_TOKEN_IMAGES['stavros'];
    return {
      id: h.id,
      name: h.name,
      avatarUrl,
      url: avatarUrl,
      x: h.x,
      y: h.y,
      size: h.size,
      hp: h.hp,
      maxHp: h.maxHp,
      currentHp: h.currentHp,
      ac: h.ac,
      speed: h.speed,
      elevation: 0,
      isFlying: false,
      isPlayer: true,
      isMonster: false,
      category: 'character',
      visionEnabled: true,
      visionRadius: h.visionRadius,
      characterId: `char_${h.heroKey}`,
      ...(h.modelUrl
        ? {
            model3d: {
              assetId: `hero_${h.heroKey}`,
              url: h.modelUrl,
              format: 'glb' as const,
              baseColor: h.color,
            },
          }
        : {}),
    } as SceneToken;
  });

  return {
    ...(RAW_SCENE_BASE as unknown as Scene),
    tokens,
  };
}
