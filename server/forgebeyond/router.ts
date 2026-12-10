import express from 'express';
import { getCachedCatalog, getCobaltStatus, initCompendiumStore, syncCatalogFromDdb } from './cobaltSync';
import { importDdbCharacterByUrl } from './ddbImporter';
import { broadcastToChannel, recordAndBroadcastCampaignRoll, registerSseClient } from './liveHub';
import { DdbGameLogDaemon } from '../ddbGameLogDaemon';
import type { DdbDiceRollEvent } from '../../src/types/dice';

function mapForgeBeyondRollType(rt?: string): DdbDiceRollEvent['rollType'] {
  const lower = (rt || '').toLowerCase();
  if (lower === 'attack') return 'attack';
  if (lower === 'damage') return 'damage';
  if (lower === 'save' || lower === 'deathsave') return 'save';
  if (lower === 'check') return 'check';
  if (lower === 'initiative') return 'initiative';
  if (lower === 'healing' || lower === 'hitdie') return 'heal';
  return 'custom';
}

function broadcastForgeBeyondRollToMistWalker(
  roll: any,
  meta?: { characterId?: string; characterName?: string; playerName?: string; avatarUrl?: string }
) {
  if (!roll || typeof roll.total !== 'number') return;
  const charName = meta?.characterName || roll.characterName || 'Adventurer';
  const isRum =
    meta?.characterId === 'rum-coastal-crusher' ||
    meta?.characterId === 'rum-coastal-crusher-2014' ||
    charName.toLowerCase().includes('rumble') ||
    charName.toLowerCase().startsWith('rum ');

  const dice = Array.isArray(roll.dice)
    ? roll.dice.map((d: any) => ({
        sides: Number(d.sides) || 20,
        result: Number(d.value ?? d.result) || 1,
        type: `d${Number(d.sides) || 20}`,
        ...(d.dropped ? { dropped: true } : {})
      }))
    : [];

  const diceNotation =
    dice.length > 0
      ? `${dice.length}d${dice[0].sides}`
      : String(roll.formula || '1d20').split(/[+-]/)[0].trim() || '1d20';

  const event: DdbDiceRollEvent = {
    id: `fb-${roll.id || Date.now()}`,
    characterName: charName,
    playerName: meta?.playerName || (isRum ? 'Scott' : 'Player'),
    avatarUrl:
      meta?.avatarUrl ||
      (isRum ? '/assets/tokens/osmorton/rum_polar_bear.jpg' : undefined),
    action: roll.subtitle ? `${roll.label} (${roll.subtitle})` : (roll.label || 'Roll'),
    rollType: mapForgeBeyondRollType(roll.rollType),
    formula: roll.formula || diceNotation,
    diceNotation,
    dice,
    modifier: Number(roll.modifier) || 0,
    total: Number(roll.total),
    isCritical: Boolean(roll.isNat20 || roll.isCrit),
    isFumble: Boolean(roll.isNat1),
    damageType: roll.damageType,
    theme: isRum ? 'frost' : 'default',
    themeColor: isRum ? '#38bdf8' : '#d97706',
    timestamp: Date.now(),
    source: 'forgebeyond' as any
  };

  try {
    DdbGameLogDaemon.getInstance().broadcastRoll(event);
  } catch (err) {
    console.warn('[ForgeBeyond] Failed to broadcast roll to MistWalker GameLog:', err);
  }
}
import {
  deleteCharacterById,
  getCharacterById,
  isCloudPersistenceEnabled,
  listAllCharacters,
  upsertCharacter
} from './characterStore';
import { loginAccount, registerAccount, verifySessionToken } from './authStore';

export const forgeBeyondRouter = express.Router();

// ForgeBeyond health check
forgeBeyondRouter.get('/forgebeyond/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'forgebeyond',
    integrated: true,
    cloudPersistence: isCloudPersistenceEnabled(),
    timestamp: new Date().toISOString()
  });
});

// Player Account Auth routes (cloud-backed in Firestore)
forgeBeyondRouter.post('/auth/register', async (req, res) => {
  try {
    const { username, password, displayName } = req.body || {};
    const result = await registerAccount(String(username || ''), String(password || ''), displayName ? String(displayName) : undefined);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Registration failed' });
  }
});

forgeBeyondRouter.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const result = await loginAccount(String(username || ''), String(password || ''));
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err?.message || 'Invalid credentials' });
  }
});

forgeBeyondRouter.get('/auth/me', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const user = verifySessionToken(token);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  res.json({ user });
});

// Cobalt & Compendium routes
forgeBeyondRouter.get('/cobalt/status', (_req, res) => {
  res.json(getCobaltStatus());
});

forgeBeyondRouter.get('/compendium', (_req, res) => {
  const cat = getCachedCatalog();
  res.json({
    ...cat,
    monsters: undefined,
    counts: {
      ...cat.counts,
      monsters: cat.monsters?.length ?? cat.counts.monsters ?? 0,
      rules: cat.rules?.length ?? cat.counts.rules ?? 0
    }
  });
});

forgeBeyondRouter.get('/monsters', (req, res) => {
  const cat = getCachedCatalog();
  let list = cat.monsters || [];
  const typeQ = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : '';
  const searchQ = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const maxCrRaw = typeof req.query.maxCr === 'string' ? parseFloat(req.query.maxCr) : NaN;

  if (typeQ && typeQ !== 'all') {
    list = list.filter((m) => m.type.toLowerCase().includes(typeQ));
  }
  if (!Number.isNaN(maxCrRaw)) {
    list = list.filter((m) => m.cr <= maxCrRaw);
  }
  if (searchQ) {
    list = list.filter((m) => m.name.toLowerCase().includes(searchQ) || m.type.toLowerCase().includes(searchQ));
  }
  res.json({ total: list.length, monsters: list });
});

forgeBeyondRouter.get('/rules', (_req, res) => {
  const cat = getCachedCatalog();
  res.json({ total: cat.rules?.length ?? 0, rules: cat.rules || [] });
});

forgeBeyondRouter.post('/cobalt/sync', async (req, res) => {
  try {
    const userToken = typeof req.body?.cobaltToken === 'string' ? req.body.cobaltToken : undefined;
    const catalog = await syncCatalogFromDdb(userToken);
    res.json({
      success: true,
      cobaltConnected: catalog.cobaltConnected,
      syncedAt: catalog.syncedAt,
      counts: catalog.counts
    });
  } catch (err: any) {
    console.error('[ForgeBeyond] Cobalt sync failed:', err);
    res.status(500).json({ error: err?.message || 'Cobalt sync failed' });
  }
});

forgeBeyondRouter.post('/cobalt/import-character', async (req, res) => {
  try {
    const { urlOrId, ownerId, ownerName, cobaltToken } = req.body || {};
    if (!urlOrId) return res.status(400).json({ error: 'D&D Beyond character URL or ID is required.' });
    const imported = await importDdbCharacterByUrl(
      String(urlOrId),
      String(ownerId || 'guest'),
      String(ownerName || 'Adventurer'),
      typeof cobaltToken === 'string' ? cobaltToken : undefined
    );
    const saved = await upsertCharacter(imported);
    res.json({ success: true, character: saved });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to import character from D&D Beyond.' });
  }
});

// Character CRUD routes (backed by Firestore cloud storage + local cache)
forgeBeyondRouter.get('/characters', async (req, res) => {
  try {
    const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : undefined;
    const characters = await listAllCharacters(ownerId);
    res.json({ characters });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load characters' });
  }
});

forgeBeyondRouter.get('/characters/:id', async (req, res) => {
  try {
    const char = await getCharacterById(req.params.id);
    if (!char) return res.status(404).json({ error: 'Character not found' });
    res.json({ character: char });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load character' });
  }
});

forgeBeyondRouter.post('/characters', async (req, res) => {
  try {
    const payload = req.body?.character || req.body;
    if (!payload || !payload.id) {
      return res.status(400).json({ error: 'Character payload with id is required' });
    }
    const saved = await upsertCharacter(payload);
    res.json({ character: saved });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save character' });
  }
});

forgeBeyondRouter.put('/characters/:id', async (req, res) => {
  try {
    const payload = req.body?.character || req.body;
    if (!payload) return res.status(400).json({ error: 'Character payload required' });
    const saved = await upsertCharacter({ ...payload, id: req.params.id });
    broadcastToChannel(`char:${req.params.id}`, { type: 'character-updated', character: saved });
    res.json({ character: saved });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save character' });
  }
});

forgeBeyondRouter.delete('/characters/:id', async (req, res) => {
  try {
    const removed = await deleteCharacterById(req.params.id);
    res.json({ success: removed });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to delete character' });
  }
});

// Real-Time SSE Streams (Live Character Sync & Shared Campaign Game Log)
forgeBeyondRouter.get('/live/character/:id', (req, res) => {
  registerSseClient(`char:${req.params.id}`, res);
});

forgeBeyondRouter.get('/live/campaign/:roomId', (req, res) => {
  const cleanRoom = String(req.params.roomId || '').trim().toLowerCase();
  registerSseClient(`campaign:${cleanRoom}`, res);
});

forgeBeyondRouter.post('/live/campaign/:roomId/roll', (req, res) => {
  const cleanRoom = String(req.params.roomId || '').trim().toLowerCase();
  const roll = req.body?.roll;
  if (!cleanRoom || !roll) return res.status(400).json({ error: 'roomId and roll are required' });
  recordAndBroadcastCampaignRoll(cleanRoom, roll);
  if (!req.body?.skipMistWalkerBroadcast) {
    broadcastForgeBeyondRollToMistWalker(roll, req.body?.meta);
  }
  res.json({ ok: true });
});

// Direct ForgeBeyond -> MistWalker Live Dice & Action Bridge (works like D&D Beyond Game Log)
forgeBeyondRouter.post('/live/mistwalker-roll', (req, res) => {
  const roll = req.body?.roll;
  if (!roll) return res.status(400).json({ error: 'roll is required' });
  broadcastForgeBeyondRollToMistWalker(roll, req.body?.meta);
  res.json({ ok: true });
});

export function initForgeBeyondServer() {
  initCompendiumStore()
    .then(async (cat) => {
      const status = getCobaltStatus();
      if (cat.counts.spells < 100 && status.hasServerCobalt) {
        console.log('[ForgeBeyond] Boot catalog has only SRD fallback — auto-syncing full Cobalt compendium...');
        const synced = await syncCatalogFromDdb();
        console.log(
          `[ForgeBeyond] Auto-sync complete: ${synced.counts.spells} spells, ${synced.counts.items} items, ${synced.counts.species} species, ${synced.counts.classes} classes.`
        );
      } else {
        console.log(
          `[ForgeBeyond] Integrated compendium ready: ${cat.counts.spells} spells, ${cat.counts.items} items, ${cat.counts.species} species, ${cat.counts.classes} classes.`
        );
      }
    })
    .catch((err) => {
      console.warn('[ForgeBeyond] Startup compendium init/sync warning:', err?.message || err);
    });
}
