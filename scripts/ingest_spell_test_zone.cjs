/**
 * Seeds the "Spell Test Zone (2D VFX Lab)" campaign directly into Firestore (`campaigns/spell-test-zone`).
 *
 * Uses self-contained crisp SVG battlemaps and target-dummy tokens so it works immediately
 * on Railway production, Render Test Lab, and localhost with zero missing assets.
 *
 * Usage: node scripts/ingest_spell_test_zone.cjs
 */

const fs = require('fs');
const path = require('path');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

const NOW = Date.now();
const CAMPAIGN_ID = 'spell-test-zone';
const CHAPTER_ID = 'chap-spell-test-main';

const MAP_W = 2400; // 30 squares * 80px = 150 ft
const MAP_H = 1600; // 20 squares * 80px = 100 ft
const GRID_SIZE = 80;

// Snap pixel helper (grid cell center or top-left)
const gx = (col) => col * GRID_SIZE;
const gy = (row) => row * GRID_SIZE;

function svgToDataUrl(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

function buildRangeMapSvg(withCoverStructures = false) {
  // Caster pad center at col 4.5, row 10.5 => (360, 840)
  const cx = 4.5 * GRID_SIZE;
  const cy = 10.5 * GRID_SIZE;

  // Distance rings in pixels (1 sq = 5 ft = 80 px)
  const r15 = 3 * GRID_SIZE;  // 15 ft
  const r30 = 6 * GRID_SIZE;  // 30 ft
  const r60 = 12 * GRID_SIZE; // 60 ft
  const r90 = 18 * GRID_SIZE; // 90 ft

  // AoE 20-ft radius cluster centered at col 11.5, row 10.5 => (920, 840)
  const aoeX = 11.5 * GRID_SIZE;
  const aoeY = 10.5 * GRID_SIZE;
  const aoeR = 4 * GRID_SIZE; // 20 ft radius = 4 squares

  // Build grid lines
  let gridLines = '';
  for (let x = 0; x <= MAP_W; x += GRID_SIZE) {
    const major = x % (GRID_SIZE * 5) === 0;
    gridLines += `<line x1="${x}" y1="0" x2="${x}" y2="${MAP_H}" stroke="${major ? '#334155' : '#1e293b'}" stroke-width="${major ? 1.5 : 1}" />`;
  }
  for (let y = 0; y <= MAP_H; y += GRID_SIZE) {
    const major = y % (GRID_SIZE * 5) === 0;
    gridLines += `<line x1="0" y1="${y}" x2="${MAP_W}" y2="${y}" stroke="${major ? '#334155' : '#1e293b'}" stroke-width="${major ? 1.5 : 1}" />`;
  }

  const coverSvg = withCoverStructures
    ? `
      <!-- Stone Pillar (2x2 at col 11-13, row 6-8) -->
      <rect x="${11 * GRID_SIZE}" y="${6 * GRID_SIZE}" width="${2 * GRID_SIZE}" height="${2 * GRID_SIZE}" rx="8" fill="#1e293b" stroke="#94a3b8" stroke-width="4" />
      <text x="${12 * GRID_SIZE}" y="${7 * GRID_SIZE + 6}" fill="#cbd5e1" font-family="monospace" font-size="16" font-weight="700" text-anchor="middle">PILLAR</text>
      <!-- Cover Wall (col 16, row 4-15) with Window & Door markers -->
      <rect x="${16 * GRID_SIZE - 8}" y="${4 * GRID_SIZE}" width="16" height="${4 * GRID_SIZE}" fill="#475569" stroke="#cbd5e1" stroke-width="2" />
      <rect x="${16 * GRID_SIZE - 5}" y="${8 * GRID_SIZE}" width="10" height="${2 * GRID_SIZE}" fill="#38bdf8" fill-opacity="0.45" stroke="#38bdf8" stroke-width="2" />
      <rect x="${16 * GRID_SIZE - 8}" y="${10 * GRID_SIZE}" width="16" height="${2 * GRID_SIZE}" fill="#92400e" stroke="#f59e0b" stroke-width="2" />
      <rect x="${16 * GRID_SIZE - 8}" y="${12 * GRID_SIZE}" width="16" height="${4 * GRID_SIZE}" fill="#475569" stroke="#cbd5e1" stroke-width="2" />
      <text x="${16 * GRID_SIZE + 20}" y="${9 * GRID_SIZE + 5}" fill="#38bdf8" font-family="monospace" font-size="15" font-weight="700">WINDOW</text>
      <text x="${16 * GRID_SIZE + 20}" y="${11 * GRID_SIZE + 5}" fill="#f59e0b" font-family="monospace" font-size="15" font-weight="700">DOOR</text>
    `
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}">
  <defs>
    <radialGradient id="bgGrad" cx="30%" cy="52%" r="75%">
      <stop offset="0%" stop-color="#131c31" />
      <stop offset="60%" stop-color="#0b101d" />
      <stop offset="100%" stop-color="#060912" />
    </radialGradient>
    <radialGradient id="casterGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="aoeGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ef4444" stop-opacity="0.16" />
      <stop offset="100%" stop-color="#ef4444" stop-opacity="0.02" />
    </radialGradient>
  </defs>

  <rect width="${MAP_W}" height="${MAP_H}" fill="url(#bgGrad)" />
  ${gridLines}

  <!-- Range Rings from Caster Pad -->
  <circle cx="${cx}" cy="${cy}" r="${r15}" fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="8 8" />
  <circle cx="${cx}" cy="${cy}" r="${r30}" fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="8 8" />
  <circle cx="${cx}" cy="${cy}" r="${r60}" fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="10 10" />
  <circle cx="${cx}" cy="${cy}" r="${r90}" fill="none" stroke="#38bdf8" stroke-opacity="0.18" stroke-width="2" stroke-dasharray="12 12" />

  <text x="${cx + r15 + 8}" y="${cy - 12}" fill="#38bdf8" fill-opacity="0.65" font-family="monospace" font-size="16" font-weight="700">15 FT</text>
  <text x="${cx + r30 + 8}" y="${cy - 12}" fill="#38bdf8" fill-opacity="0.65" font-family="monospace" font-size="16" font-weight="700">30 FT</text>
  <text x="${cx + r60 + 8}" y="${cy - 12}" fill="#38bdf8" fill-opacity="0.65" font-family="monospace" font-size="16" font-weight="700">60 FT</text>
  <text x="${cx + r90 + 8}" y="${cy - 12}" fill="#38bdf8" fill-opacity="0.55" font-family="monospace" font-size="16" font-weight="700">90 FT</text>

  <!-- Arcane Caster Pad (3x3 highlighted pad) -->
  <circle cx="${cx}" cy="${cy}" r="140" fill="url(#casterGlow)" />
  <rect x="${3 * GRID_SIZE}" y="${9 * GRID_SIZE}" width="${3 * GRID_SIZE}" height="${3 * GRID_SIZE}" rx="12" fill="#f59e0b" fill-opacity="0.08" stroke="#f59e0b" stroke-opacity="0.65" stroke-width="2.5" />
  <text x="${cx}" y="${9 * GRID_SIZE - 12}" fill="#fbbf24" font-family="monospace" font-size="18" font-weight="700" text-anchor="middle">CASTER PAD (DROP HEROES HERE)</text>

  <!-- Line Spell Firing Lane (Row 4, Col 7 -> 21) -->
  <rect x="${7 * GRID_SIZE}" y="${3 * GRID_SIZE}" width="${14 * GRID_SIZE}" height="${2 * GRID_SIZE}" rx="8" fill="#8b5cf6" fill-opacity="0.08" stroke="#a78bfa" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="10 6" />
  <text x="${14 * GRID_SIZE}" y="${3 * GRID_SIZE - 12}" fill="#c4b5fd" font-family="monospace" font-size="17" font-weight="700" text-anchor="middle">LINE SPELL LANE (LIGHTNING BOLT / SUNBEAM — 20 FT / 40 FT / 60 FT)</text>

  <!-- AoE 20-ft Radius Target Cluster -->
  <circle cx="${aoeX}" cy="${aoeY}" r="${aoeR}" fill="url(#aoeGlow)" stroke="#f87171" stroke-opacity="0.55" stroke-width="2.5" stroke-dasharray="10 6" />
  <text x="${aoeX}" y="${aoeY - aoeR - 14}" fill="#fca5a5" font-family="monospace" font-size="17" font-weight="700" text-anchor="middle">AOE CLUSTER (20-FT RADIUS — FIREBALL / SPIRIT GUARDIANS / SHATTER)</text>

  <!-- Healing / Buff Ally Pad -->
  <rect x="${3 * GRID_SIZE}" y="${14 * GRID_SIZE}" width="${3 * GRID_SIZE}" height="${2 * GRID_SIZE}" rx="10" fill="#10b981" fill-opacity="0.08" stroke="#34d399" stroke-opacity="0.55" stroke-width="2" />
  <text x="${cx}" y="${16 * GRID_SIZE + 26}" fill="#6ee7b7" font-family="monospace" font-size="16" font-weight="700" text-anchor="middle">HEAL / BUFF PAD (15 FT)</text>

  <!-- Long-Range Sniper Pad -->
  <rect x="${22 * GRID_SIZE}" y="${9 * GRID_SIZE}" width="${3 * GRID_SIZE}" height="${3 * GRID_SIZE}" rx="10" fill="#f43f5e" fill-opacity="0.08" stroke="#fb7185" stroke-opacity="0.5" stroke-width="2" />
  <text x="${23.5 * GRID_SIZE}" y="${9 * GRID_SIZE - 12}" fill="#fda4af" font-family="monospace" font-size="16" font-weight="700" text-anchor="middle">LONG RANGE (90 FT)</text>

  ${coverSvg}

  <!-- Title Watermark -->
  <text x="40" y="54" fill="#94a3b8" fill-opacity="0.7" font-family="monospace" font-size="24" font-weight="700">MISTWALKER 2D — SPELL &amp; VFX TEST ZONE${withCoverStructures ? ' (COVER &amp; LINE-OF-SIGHT)' : ' (OPEN RANGE)'}</text>
  <text x="40" y="82" fill="#64748b" font-family="monospace" font-size="15">1 Square = 5 ft (80px) • Drag any Hero from the Compendium onto the Caster Pad to test spells &amp; effects</text>
</svg>`;

  return svgToDataUrl(svg);
}

const TARGET_DUMMY_AVATAR = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <circle cx="80" cy="80" r="76" fill="#1f1215" stroke="#ef4444" stroke-width="6" />
  <circle cx="80" cy="80" r="54" fill="none" stroke="#f87171" stroke-width="6" />
  <circle cx="80" cy="80" r="30" fill="none" stroke="#fecaca" stroke-width="6" />
  <circle cx="80" cy="80" r="10" fill="#ef4444" />
  <line x1="80" y1="10" x2="80" y2="150" stroke="#ef4444" stroke-opacity="0.4" stroke-width="3" />
  <line x1="10" y1="80" x2="150" y2="80" stroke="#ef4444" stroke-opacity="0.4" stroke-width="3" />
</svg>`);

const ALLY_DUMMY_AVATAR = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <circle cx="80" cy="80" r="76" fill="#0d221c" stroke="#10b981" stroke-width="6" />
  <rect x="66" y="36" width="28" height="88" rx="6" fill="#34d399" />
  <rect x="36" y="66" width="88" height="28" rx="6" fill="#34d399" />
</svg>`);

function makeTargetDummy(id, name, col, row) {
  return {
    id,
    name,
    category: 'monster',
    isPlayer: false,
    isMonster: true,
    avatarUrl: TARGET_DUMMY_AVATAR,
    url: TARGET_DUMMY_AVATAR,
    x: gx(col),
    y: gy(row),
    size: 1,
    hp: 500,
    maxHp: 500,
    currentHp: 500,
    ac: 10,
    speed: 0,
    hidden: false,
    visionEnabled: false,
    visionRadius: 60,
  };
}

function makeBaseTokens(prefix) {
  return [
    // Sample Casters already on the Caster Pad (feel free to drag in any other heroes!)
    {
      id: `tok_${prefix}_rum`,
      name: 'Rum ("Rumble")',
      category: 'character',
      isPlayer: true,
      isMonster: false,
      avatarUrl: '/assets/tokens/osmorton/rum_polar_bear.jpg',
      url: '/assets/tokens/osmorton/rum_polar_bear.jpg',
      x: gx(3),
      y: gy(9),
      size: 2,
      hp: 67,
      maxHp: 67,
      currentHp: 67,
      ac: 14,
      speed: 40,
      hidden: false,
      visionEnabled: true,
      visionRadius: 60,
      characterId: 'fb_rum-coastal-crusher',
    },
    {
      id: `tok_${prefix}_bracken`,
      name: 'Bracken Merryweather',
      category: 'character',
      isPlayer: true,
      isMonster: false,
      avatarUrl: 'https://www.dndbeyond.com/avatars/60403/1/1581111423-174297171.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
      url: 'https://www.dndbeyond.com/avatars/60403/1/1581111423-174297171.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
      x: gx(5),
      y: gy(10),
      size: 1,
      hp: 51,
      maxHp: 51,
      currentHp: 51,
      ac: 17,
      speed: 30,
      hidden: false,
      visionEnabled: true,
      visionRadius: 60,
      characterId: 'char_ddb_174297171',
      ddbCharacterId: '174297171',
    },
    // Wounded Ally Dummy (15 ft south of Caster Pad) for Healing / Buff spells
    {
      id: `tok_${prefix}_ally_heal`,
      name: 'Wounded Ally Dummy',
      category: 'ally',
      isPlayer: false,
      isMonster: false,
      avatarUrl: ALLY_DUMMY_AVATAR,
      url: ALLY_DUMMY_AVATAR,
      x: gx(4),
      y: gy(14),
      size: 1,
      hp: 50,
      maxHp: 100,
      currentHp: 50,
      ac: 12,
      speed: 30,
      hidden: false,
      visionEnabled: true,
      visionRadius: 60,
    },
    // Melee Target (5 ft from Caster Pad)
    makeTargetDummy(`tok_${prefix}_melee`, 'Melee Dummy (5 ft)', 6, 10),
    // AoE Cluster (4 targets inside 20-ft radius at 30 ft)
    makeTargetDummy(`tok_${prefix}_aoe_1`, 'AoE Dummy N', 11, 8),
    makeTargetDummy(`tok_${prefix}_aoe_2`, 'AoE Dummy S', 11, 12),
    makeTargetDummy(`tok_${prefix}_aoe_3`, 'AoE Dummy W', 9, 10),
    makeTargetDummy(`tok_${prefix}_aoe_4`, 'AoE Dummy E', 13, 10),
    // Line Spell Lane (20 ft, 40 ft, 60 ft)
    makeTargetDummy(`tok_${prefix}_line_1`, 'Line Dummy 1 (20 ft)', 8, 3),
    makeTargetDummy(`tok_${prefix}_line_2`, 'Line Dummy 2 (40 ft)', 12, 3),
    makeTargetDummy(`tok_${prefix}_line_3`, 'Line Dummy 3 (60 ft)', 16, 3),
    // Long-Range Target (90 ft)
    makeTargetDummy(`tok_${prefix}_long`, 'Long-Range Dummy (90 ft)', 23, 10),
  ];
}

function makeWall(id, x1, y1, x2, y2, wallType = 'normal', doorState = undefined) {
  const wall = {
    id,
    p1: { x: x1, y: y1 },
    p2: { x: x2, y: y2 },
    points: [x1, y1, x2, y2],
    wallType,
    type: wallType,
    blocksLight: wallType !== 'window',
    blocksSight: wallType !== 'window',
    blocksMovement: true,
  };
  if (doorState) {
    wall.doorState = doorState;
    wall.isOpen = doorState === 'open';
  }
  return wall;
}

const OPEN_MAP_URL = buildRangeMapSvg(false);
const COVER_MAP_URL = buildRangeMapSvg(true);

const COVER_WALLS = [
  // Pillar (col 11-13, row 6-8)
  makeWall('stz_pillar_top', gx(11), gy(6), gx(13), gy(6)),
  makeWall('stz_pillar_right', gx(13), gy(6), gx(13), gy(8)),
  makeWall('stz_pillar_bottom', gx(13), gy(8), gx(11), gy(8)),
  makeWall('stz_pillar_left', gx(11), gy(8), gx(11), gy(6)),
  // Vertical cover wall (col 16, row 4-16) with window (row 8-10) and door (row 10-12)
  makeWall('stz_wall_upper', gx(16), gy(4), gx(16), gy(8)),
  makeWall('stz_wall_window', gx(16), gy(8), gx(16), gy(10), 'window'),
  makeWall('stz_wall_door', gx(16), gy(10), gx(16), gy(12), 'door', 'closed'),
  makeWall('stz_wall_lower', gx(16), gy(12), gx(16), gy(16)),
];

const SCENE_OPEN = {
  sceneId: 'scene-spell-test-open',
  sceneTitle: '1. Open Arcane Firing Range (150×100 ft)',
  mapUrl: OPEN_MAP_URL,
  mapThumbnailUrl: OPEN_MAP_URL,
  mapWidth: MAP_W,
  mapHeight: MAP_H,
  gridSize: GRID_SIZE,
  gridVisible: true,
  gridOpacity: 0.25,
  isFogVisible: false,
  boardAnimatedEnabled: false,
  boardWeatherEffect: 'none',
  boardAnimatedFeatures: [],
  walls: [],
  roomAnnotations: [],
  tokens: makeBaseTokens('open'),
  dmNotes:
    'Open 2D Spell & VFX Test Range. Drag any character from the Hero Compendium onto the Caster Pad (0 ft) and fire spells at the Melee (5 ft), AoE Cluster (20-ft radius @ 30 ft), Line Lane (20/40/60 ft), Long-Range (90 ft), or Wounded Ally (50/100 HP) dummies. All enemy dummies have 500 HP and AC 10.',
  updatedAt: NOW,
};

const SCENE_COVER = {
  sceneId: 'scene-spell-test-cover',
  sceneTitle: '2. Cover & Line-of-Sight Spell Lab',
  mapUrl: COVER_MAP_URL,
  mapThumbnailUrl: COVER_MAP_URL,
  mapWidth: MAP_W,
  mapHeight: MAP_H,
  gridSize: GRID_SIZE,
  gridVisible: true,
  gridOpacity: 0.25,
  isFogVisible: false,
  boardAnimatedEnabled: false,
  boardWeatherEffect: 'none',
  boardAnimatedFeatures: [],
  walls: COVER_WALLS,
  roomAnnotations: [],
  tokens: makeBaseTokens('cover'),
  dmNotes:
    'Cover & Line-of-Sight Spell Lab. Includes a 2×2 Stone Pillar, Solid Wall, Glass Window (blocks movement, allows sight/line of effect), and toggleable Door so you can test LoS and cover spell behavior.',
  updatedAt: NOW,
};

const CAMPAIGN_DOC = {
  id: CAMPAIGN_ID,
  campaignId: CAMPAIGN_ID,
  campaignTitle: 'Spell Test Zone (2D VFX Lab)',
  description:
    'Dedicated 2D sandbox firing range for inserting any character and testing spells, AoE templates, line/cone/projectile VFX, healing, and line-of-sight cover.',
  ddbCampaignId: '8290280',
  ddbCampaignTitle: 'Osmorton',
  createdAt: NOW,
  updatedAt: NOW,
  chapters: [
    {
      chapterId: CHAPTER_ID,
      chapterTitle: 'Arcane Firing Range & VFX Sandbox',
      scenes: [SCENE_OPEN, SCENE_COVER],
    },
  ],
};

async function run() {
  const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
  const firebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

  await setDoc(doc(db, 'campaigns', CAMPAIGN_ID), CAMPAIGN_DOC);
  console.log(`✅ Created Firestore campaign: "${CAMPAIGN_DOC.campaignTitle}" (ID: ${CAMPAIGN_ID})`);
  console.log(`   - Scene 1: ${SCENE_OPEN.sceneTitle} (${SCENE_OPEN.tokens.length} live tokens, 0 walls, fog OFF)`);
  console.log(`   - Scene 2: ${SCENE_COVER.sceneTitle} (${SCENE_COVER.tokens.length} live tokens, ${SCENE_COVER.walls.length} walls/door/window, fog OFF)`);
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Failed to create Spell Test Zone:', err);
  process.exit(1);
});
