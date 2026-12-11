/**
 * Syncs D&D Beyond campaign 8290280 ("Osmorton") + Rum ("Rumble") + pending party members
 * (e.g. Persephone Marigold Dawnblossom) into:
 * 1. Firestore `characters` collection (`char_ddb_<id>` and pending placeholders until linked)
 * 2. Firestore `campaigns/aboard-the-osmorton` M1 party `stagedTokens` across Acts I-V
 *    (replaces legacy 2563977 party tokens while preserving all other DM edits)
 * 3. Live Railway DDB HP sync daemon (`POST /api/ddb/campaigns/select` -> 8290280)
 *
 * When a pending hero (such as Persephone) joins D&D Beyond campaign 8290280, this script
 * automatically links her live D&D Beyond character sheet, preserves her uploaded custom
 * portrait, updates all Osmorton scene tokens to her live `char_ddb_<id>`, and removes the
 * temporary placeholder doc so there are no duplicates.
 *
 * Usage: node scripts/sync_osmorton_party.cjs
 */

const fs = require('fs');
const path = require('path');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc, setDoc, deleteDoc } = require('firebase/firestore');

const DDB_CAMPAIGN_ID = '8290280';
const DDB_CAMPAIGN_TITLE = 'Osmorton';
const MW_CAMPAIGN_ID = 'aboard-the-osmorton';
const RAILWAY_BASE = 'https://mistwalker-production.up.railway.app';

const MAP_W = 4096;
const MAP_H = 2731;
const pxX = (pct) => Math.round((pct / 100) * MAP_W);
const pxY = (pct) => Math.round((pct / 100) * MAP_H);

const LEGACY_PARTY_CHAR_IDS = new Set([
  'char_ddb_64700252',
  'char_ddb_64705483',
  'char_ddb_64771104',
  '64700252',
  '64705483',
  '64771104',
]);

// Custom local portraits that always take priority over D&D Beyond default avatars
const CUSTOM_DDB_AVATAR_OVERRIDES = {
  '174297171': '/assets/tokens/osmorton/bracken_merryweather.jpg',
  '174275318': '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  '174199501': '/assets/tokens/osmorton/wulken_haverstaad.jpg',
};

// Pre-registered Osmorton heroes awaiting D&D Beyond campaign 8290280 linkage
const PENDING_PARTY_MEMBERS = [
  {
    placeholderId: 'char_osmorton_persephone',
    tokenKey: 'persephone',
    name: 'Percy',
    matchKeywords: ['percy', 'persephone', 'dawnblossom'],
    avatarUrl: '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
    preferCustomAvatar: true,
    race: 'Humanoid',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: '30 ft.',
    visionRadius: 60,
    playerName: 'Player',
  },
  {
    placeholderId: 'char_osmorton_gadgmoid',
    tokenKey: 'gadgmoid',
    name: 'Detective Gadgmoid',
    matchKeywords: ['gadgmoid'],
    avatarUrl: '/assets/tokens/osmorton/detective_gadgmoid.jpg',
    preferCustomAvatar: true,
    race: 'Plasmoid',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: '30 ft.',
    visionRadius: 60,
    playerName: 'Player',
  },
  {
    placeholderId: 'char_osmorton_ipax',
    tokenKey: 'ipax',
    name: 'IPax',
    matchKeywords: ['ipax'],
    avatarUrl: '/assets/tokens/osmorton/ipax.jpg',
    preferCustomAvatar: true,
    race: 'Thri-kreen',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: '30 ft.',
    visionRadius: 60,
    playerName: 'Player',
  },
  {
    placeholderId: 'char_osmorton_wulken',
    tokenKey: 'wulken',
    name: 'Wulken Haverstaad',
    matchKeywords: ['wulken', 'haverstaad'],
    avatarUrl: '/assets/tokens/osmorton/wulken_haverstaad.jpg',
    preferCustomAvatar: true,
    race: 'Goliath',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    hp: 75,
    maxHp: 75,
    ac: 18,
    speed: '30 ft.',
    visionRadius: 60,
    playerName: 'Player',
  },
];

const PARTY_SLOTS = [
  { xPct: 12.5, yPct: 68.5 },
  { xPct: 12.5, yPct: 64.5 },
  { xPct: 12.5, yPct: 72.5 },
  { xPct: 15.5, yPct: 66.5 },
  { xPct: 15.5, yPct: 70.5 },
  { xPct: 15.5, yPct: 63.0 },
  { xPct: 15.5, yPct: 74.0 },
];

function matchPendingMember(ddbChar) {
  const lower = String(ddbChar?.name || '').toLowerCase();
  return PENDING_PARTY_MEMBERS.find((p) =>
    p.matchKeywords.some((kw) => lower.includes(kw))
  );
}

function makeRumToken(actPrefix) {
  return {
    id: `tok_${actPrefix}_rum`,
    name: 'Rum ("Rumble")',
    x: pxX(7.5),
    y: pxY(68.5),
    size: 2,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 100,
    maxHp: 100,
    ac: 16,
    speed: 40,
    visionRadius: 60,
    url: '/assets/tokens/osmorton/rum_polar_bear.jpg',
    avatarUrl: '/assets/tokens/osmorton/rum_polar_bear.jpg',
    characterId: 'fb_rum-coastal-crusher',
  };
}

function makeDdbPartyToken(actPrefix, c, slotIdx, customAvatarOverride) {
  const slot = PARTY_SLOTS[slotIdx % PARTY_SLOTS.length];
  const speedNum = parseInt(String(c.speed || '30'), 10) || 30;
  const resolvedAvatar = customAvatarOverride || c.avatarUrl || '';
  return {
    id: `tok_${actPrefix}_ddb_${c.id}`,
    name: c.name,
    x: pxX(slot.xPct),
    y: pxY(slot.yPct),
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: c.currentHp ?? c.maxHp ?? 25,
    maxHp: c.maxHp ?? 25,
    ac: c.ac ?? 14,
    speed: speedNum,
    visionRadius: c.visionRadius ?? 60,
    url: resolvedAvatar,
    avatarUrl: resolvedAvatar,
    characterId: `char_ddb_${c.id}`,
    ddbCharacterId: String(c.id),
  };
}

function makePendingPartyToken(actPrefix, p, slotIdx) {
  const slot = PARTY_SLOTS[slotIdx % PARTY_SLOTS.length];
  const speedNum = parseInt(String(p.speed || '30'), 10) || 30;
  return {
    id: `tok_${actPrefix}_${p.tokenKey}`,
    name: p.name,
    x: pxX(slot.xPct),
    y: pxY(slot.yPct),
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: p.hp,
    maxHp: p.maxHp,
    ac: p.ac,
    speed: speedNum,
    visionRadius: p.visionRadius,
    url: p.avatarUrl,
    avatarUrl: p.avatarUrl,
    characterId: p.placeholderId,
  };
}

async function main() {
  // 1. Fetch live D&D Beyond campaign 8290280 characters via Railway Cobalt proxy
  console.log(`🔄 Fetching D&D Beyond campaign ${DDB_CAMPAIGN_ID} (${DDB_CAMPAIGN_TITLE})...`);
  const campRes = await fetch(`${RAILWAY_BASE}/api/ddb/campaigns/${DDB_CAMPAIGN_ID}/characters`);
  if (!campRes.ok) {
    throw new Error(`Failed to fetch DDB campaign ${DDB_CAMPAIGN_ID}: HTTP ${campRes.status}`);
  }
  const campData = await campRes.json();
  const ddbChars = Array.isArray(campData.characters) ? campData.characters : [];
  console.log(`✅ Found ${ddbChars.length} character(s) in DDB campaign ${DDB_CAMPAIGN_ID}:`);
  for (const c of ddbChars) {
    console.log(`   - ${c.name} (ID ${c.id}, ${c.race} ${c.classLevel}, Player: ${c.playerName}, HP ${c.currentHp}/${c.maxHp}, AC ${c.ac})`);
  }

  // 2. Connect to Firestore
  const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
  const firebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

  // 3. Upsert each live DDB character into Firestore `characters` collection
  const now = Date.now();
  const linkedPlaceholderIds = new Set();
  const avatarOverridesByDdbId = new Map();

  for (const c of ddbChars) {
    const docId = `char_ddb_${c.id}`;
    const existingSnap = await getDoc(doc(db, 'characters', docId));
    const existing = existingSnap.exists() ? existingSnap.data() : {};
    const matchedPending = matchPendingMember(c);

    let resolvedAvatar = CUSTOM_DDB_AVATAR_OVERRIDES[String(c.id)] || c.avatarUrl || existing.avatarUrl || '';
    if (CUSTOM_DDB_AVATAR_OVERRIDES[String(c.id)]) {
      avatarOverridesByDdbId.set(String(c.id), resolvedAvatar);
    }
    if (matchedPending) {
      linkedPlaceholderIds.add(matchedPending.placeholderId);
      if (matchedPending.preferCustomAvatar || !resolvedAvatar) {
        resolvedAvatar = matchedPending.avatarUrl;
        avatarOverridesByDdbId.set(String(c.id), resolvedAvatar);
      }
      console.log(`🔗 Linked pending hero "${matchedPending.name}" -> live D&D Beyond character ${c.name} (${c.id})!`);
    }

    const fullChar = {
      ...existing,
      id: docId,
      ddbCharacterId: String(c.id),
      ddbCampaignId: DDB_CAMPAIGN_ID,
      ddbCampaignTitle: DDB_CAMPAIGN_TITLE,
      playerName: c.playerName || existing.playerName || 'Player',
      name: c.name,
      race: c.race || existing.race || 'Humanoid',
      classLevel: c.classLevel || existing.classLevel || 'Hero',
      alignment: existing.alignment || 'Neutral',
      avatarUrl: resolvedAvatar,
      ac: c.ac ?? existing.ac ?? 14,
      hp: c.currentHp ?? c.maxHp ?? existing.hp ?? 25,
      maxHp: c.maxHp ?? existing.maxHp ?? 25,
      tempHp: c.tempHp ?? 0,
      speed: c.speed || existing.speed || '30 ft.',
      visionRadius: c.visionRadius ?? existing.visionRadius ?? 60,
      stats: c.stats || existing.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      features: existing.features || [],
      spells: existing.spells || [],
      notes: `Imported from D&D Beyond Campaign "${DDB_CAMPAIGN_TITLE}" (${DDB_CAMPAIGN_ID}, Player: ${c.playerName || 'Player'}). Direct URL: ${c.readonlyUrl || `https://www.dndbeyond.com/characters/${c.id}`}`,
      createdAt: existing.createdAt || now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'characters', docId), fullChar, { merge: true });
    console.log(`💾 Upserted Firestore characters/${docId} (${c.name})`);
  }

  // 3b. Handle pending party members: delete placeholder if now linked, else upsert placeholder
  const unlinkedPending = [];
  for (const p of PENDING_PARTY_MEMBERS) {
    if (linkedPlaceholderIds.has(p.placeholderId)) {
      const pRef = doc(db, 'characters', p.placeholderId);
      const pSnap = await getDoc(pRef);
      if (pSnap.exists()) {
        await deleteDoc(pRef);
        console.log(`🧹 Removed temporary placeholder characters/${p.placeholderId} (now synced to live D&D Beyond sheet)`);
      }
    } else {
      unlinkedPending.push(p);
      const pRef = doc(db, 'characters', p.placeholderId);
      const existingSnap = await getDoc(pRef);
      const existing = existingSnap.exists() ? existingSnap.data() : {};
      const placeholderDoc = {
        ...existing,
        id: p.placeholderId,
        ddbCampaignId: DDB_CAMPAIGN_ID,
        ddbCampaignTitle: DDB_CAMPAIGN_TITLE,
        playerName: existing.playerName || p.playerName,
        name: p.name,
        race: existing.race || p.race,
        classLevel: existing.classLevel || p.classLevel,
        alignment: existing.alignment || 'Neutral Good',
        avatarUrl: p.avatarUrl,
        ac: existing.ac ?? p.ac,
        hp: existing.hp ?? p.hp,
        maxHp: existing.maxHp ?? p.maxHp,
        tempHp: existing.tempHp ?? 0,
        speed: existing.speed || p.speed,
        visionRadius: existing.visionRadius ?? p.visionRadius,
        stats: existing.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        features: existing.features || [],
        spells: existing.spells || [],
        notes: `Campaign: ${DDB_CAMPAIGN_TITLE} (${DDB_CAMPAIGN_ID}). Pre-loaded with custom portrait; will auto-sync to D&D Beyond character sheet once linked to campaign ${DDB_CAMPAIGN_ID}.`,
        createdAt: existing.createdAt || now,
        updatedAt: now,
      };
      await setDoc(pRef, placeholderDoc, { merge: true });
      console.log(`⏳ Upserted pending hero characters/${p.placeholderId} (${p.name} — awaiting DDB link)`);
    }
  }

  // 4. Update `campaigns/aboard-the-osmorton` M1 stagedTokens across Acts I-V
  const campRef = doc(db, 'campaigns', MW_CAMPAIGN_ID);
  const mwCampSnap = await getDoc(campRef);
  if (!mwCampSnap.exists()) {
    throw new Error(`Firestore campaign ${MW_CAMPAIGN_ID} not found!`);
  }
  const mwCamp = mwCampSnap.data();
  let updatedScenes = 0;

  for (const ch of mwCamp.chapters || []) {
    for (const scene of ch.scenes || []) {
      const actMatch = String(scene.sceneId || '').match(/act(\d+)/i);
      const actPrefix = actMatch ? `a${actMatch[1]}` : 'ax';
      if (actPrefix === 'a0') continue;

      for (const room of scene.roomAnnotations || []) {
        if (room.roomNumber === 'M1' && Array.isArray(room.stagedTokens)) {
          const nonPartyTokens = room.stagedTokens.filter((t) => {
            if (!t) return false;
            if (t.category === 'character' || t.isPlayer) return false;
            if (LEGACY_PARTY_CHAR_IDS.has(String(t.characterId || '')) || LEGACY_PARTY_CHAR_IDS.has(String(t.ddbCharacterId || ''))) {
              return false;
            }
            return true;
          });

          const newPartyTokens = [
            makeRumToken(actPrefix),
            ...ddbChars.map((c, idx) =>
              makeDdbPartyToken(actPrefix, c, idx, avatarOverridesByDdbId.get(String(c.id)))
            ),
            ...unlinkedPending.map((p, idx) =>
              makePendingPartyToken(actPrefix, p, ddbChars.length + idx)
            ),
          ];

          room.stagedTokens = [...newPartyTokens, ...nonPartyTokens];
          updatedScenes++;
        }
      }
    }
  }

  mwCamp.ddbCampaignId = DDB_CAMPAIGN_ID;
  mwCamp.ddbCampaignTitle = DDB_CAMPAIGN_TITLE;
  mwCamp.updatedAt = now;
  await setDoc(campRef, mwCamp);
  console.log(
    `🗺️  Updated Firestore campaigns/${MW_CAMPAIGN_ID} (${updatedScenes} scene M1 party trays: Rum + ${ddbChars.length} live DDB + ${unlinkedPending.length} pending)`
  );

  // 5. Switch live Railway DDB HP sync daemon to monitor 8290280
  try {
    const selRes = await fetch(`${RAILWAY_BASE}/api/ddb/campaigns/select`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaignId: DDB_CAMPAIGN_ID }),
    });
    if (selRes.ok) {
      const selJson = await selRes.json();
      console.log(`📡 Live Railway DDB daemon now monitoring campaign ${DDB_CAMPAIGN_ID} (${(selJson.characters || []).length} char(s))`);
    } else {
      console.warn(`⚠️ Railway /api/ddb/campaigns/select returned HTTP ${selRes.status}`);
    }
  } catch (err) {
    console.warn('⚠️ Could not notify Railway DDB daemon:', err.message);
  }

  console.log('🎉 Osmorton party sync complete!');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Osmorton party sync failed:', err);
  process.exit(1);
});
