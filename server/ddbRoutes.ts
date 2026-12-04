import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import type { Monster } from '../src/types/monster';
import {
  getCobaltToken,
  getDmCobaltToken,
  DDB_SUPPORTED_BOOKS,
  loadCachedCompendium,
  saveCachedCompendium,
  ingestSourcebook,
  searchDdbLive,
  fetchSingleDdbMonster
} from './ddbService';
import {
  fetchDdbCampaigns,
  fetchDdbCampaignCharacters,
  fetchDdbCharacterData,
  fetchRawDdbCharacter,
  normalizeDdbCharacterToHud,
  checkDdbCharacterPrivacy,
  DdbHpSyncDaemon
} from './ddbCampaignService';
import { DdbGameLogDaemon } from './ddbGameLogDaemon';
import { DdbDiceRollEvent } from '../src/types/dice';
import {
  getOfflineReserveCatalog,
  getOfflineReserveMonsters,
  getOfflineReserveStatus,
  initOfflineReserve,
  searchOfflineReserveItems,
  searchOfflineReserveMonsters,
  searchOfflineReserveRules,
  searchOfflineReserveSpells
} from './offlineReserveBridge';

export const ddbRouter = Router();

// Warm the shared ForgeBeyond Offline Reserve (local disk -> private cloud -> Railway API) on startup
initOfflineReserve().catch((err) => {
  console.warn('[DdbRoutes] Offline reserve startup warm warning:', err?.message || err);
});



// GET /api/ddb/status
ddbRouter.get('/status', (req: Request, res: Response) => {
  const token = getCobaltToken();
  const dmToken = getDmCobaltToken();
  const cached = loadCachedCompendium();
  const reserveStatus = getOfflineReserveStatus();

  res.json({
    hasToken: !!token && token.length > 20,
    tokenPreview: token ? `${token.slice(0, 4)}...${token.slice(-4)}` : null,
    hasDmToken: !!dmToken && dmToken.length > 20,
    dmTokenPreview: dmToken ? `${dmToken.slice(0, 4)}...${dmToken.slice(-4)}` : null,
    totalCachedMonsters: Math.max(cached.length, reserveStatus.counts.monsters),
    booksAvailable: DDB_SUPPORTED_BOOKS.length,
    offlineReserve: reserveStatus
  });
});

// ============================================================================
// SHARED OFFLINE RESERVE ROUTES (6,129 Monsters, 918 Spells, 2,643 Items, Rules)
// ============================================================================
ddbRouter.get('/offline-reserve/status', async (_req: Request, res: Response) => {
  await initOfflineReserve();
  res.json(getOfflineReserveStatus());
});

ddbRouter.post('/offline-reserve/refresh', async (_req: Request, res: Response) => {
  await initOfflineReserve(true);
  res.json(getOfflineReserveStatus());
});

ddbRouter.get('/offline-reserve/monsters', async (req: Request, res: Response) => {
  await initOfflineReserve();
  const { q = '', page = '1', limit = '50', cr, maxCr, type, size } = req.query;
  const result = searchOfflineReserveMonsters(
    typeof q === 'string' ? q : '',
    parseInt(String(page), 10) || 1,
    parseInt(String(limit), 10) || 50,
    {
      cr: typeof cr === 'string' ? cr : undefined,
      maxCr: typeof maxCr === 'string' ? parseFloat(maxCr) : undefined,
      type: typeof type === 'string' ? type : undefined,
      size: typeof size === 'string' ? size : undefined
    }
  );
  res.json(result);
});

ddbRouter.get('/offline-reserve/spells', async (req: Request, res: Response) => {
  await initOfflineReserve();
  const { q = '', limit = '50', level, className } = req.query;
  const spells = searchOfflineReserveSpells(
    typeof q === 'string' ? q : '',
    Math.min(500, Math.max(1, parseInt(String(limit), 10) || 50)),
    typeof level === 'string' && level !== '' ? parseInt(level, 10) : undefined,
    typeof className === 'string' ? className : undefined
  );
  res.json({ total: spells.length, spells });
});

ddbRouter.get('/offline-reserve/items', async (req: Request, res: Response) => {
  await initOfflineReserve();
  const { q = '', limit = '50', category } = req.query;
  const items = searchOfflineReserveItems(
    typeof q === 'string' ? q : '',
    Math.min(500, Math.max(1, parseInt(String(limit), 10) || 50)),
    typeof category === 'string' ? category : undefined
  );
  res.json({ total: items.length, items });
});

ddbRouter.get('/offline-reserve/rules', async (req: Request, res: Response) => {
  await initOfflineReserve();
  const { q = '', limit = '100', category } = req.query;
  const rules = searchOfflineReserveRules(
    typeof q === 'string' ? q : '',
    Math.min(200, Math.max(1, parseInt(String(limit), 10) || 100)),
    typeof category === 'string' ? category : undefined
  );
  res.json({ total: rules.length, rules });
});

ddbRouter.get('/offline-reserve/compendium', async (_req: Request, res: Response) => {
  await initOfflineReserve();
  const cat = getOfflineReserveCatalog();
  res.json({
    syncedAt: cat.syncedAt,
    sourceOrigin: cat.sourceOrigin,
    counts: getOfflineReserveStatus().counts,
    species: cat.species,
    classes: cat.classes,
    backgrounds: cat.backgrounds,
    feats: cat.feats,
    spells: cat.spells,
    items: cat.items,
    rules: cat.rules
  });
});

// GET /api/ddb/books
ddbRouter.get('/books', (req: Request, res: Response) => {
  const cached = loadCachedCompendium();
  
  // Count monsters per source
  const sourceCounts: Record<string, number> = {};
  for (const m of cached) {
    const s = m.source || 'Other';
    sourceCounts[s] = (sourceCounts[s] || 0) + 1;
  }

  const booksWithStatus = DDB_SUPPORTED_BOOKS.map(b => ({
    ...b,
    syncedCount: sourceCounts[b.name] || 0,
    isSynced: (sourceCounts[b.name] || 0) > 0
  }));

  res.json({ books: booksWithStatus });
});

// GET /api/ddb/compendium - Query cached compendium (merged with 6,129-monster Offline Reserve)
ddbRouter.get('/compendium', async (req: Request, res: Response) => {
  const { search, book, cr, page = '1', limit = '50' } = req.query;
  const localCached = loadCachedCompendium();
  const reserveMonsters = getOfflineReserveMonsters();

  let monsters: Monster[];
  if (reserveMonsters.length > 0) {
    const seen = new Set(localCached.map((m) => m.name.toLowerCase()));
    monsters = [...localCached, ...reserveMonsters.filter((m) => !seen.has(m.name.toLowerCase()))];
  } else {
    monsters = localCached;
  }

  if (search && typeof search === 'string') {
    const q = search.toLowerCase().trim();
    monsters = monsters.filter(m => m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q));
  }

  if (book && typeof book === 'string' && book !== 'all') {
    monsters = monsters.filter(m => m.source?.toLowerCase().includes(book.toLowerCase()));
  }

  if (cr && typeof cr === 'string' && cr !== 'all') {
    monsters = monsters.filter(m => m.challenge.toLowerCase().startsWith(cr.toLowerCase()));
  }

  const p = Math.max(1, parseInt(page as string, 10) || 1);
  const l = Math.min(200, Math.max(10, parseInt(limit as string, 10) || 50));
  const total = monsters.length;
  const paginated = monsters.slice((p - 1) * l, p * l);

  res.json({
    total,
    page: p,
    limit: l,
    totalPages: Math.ceil(total / l),
    monsters: paginated
  });
});

// POST /api/ddb/sync-book - Sync single book (Supports Server-Sent Events if requested, or JSON)
ddbRouter.post('/sync-book', async (req: Request, res: Response) => {
  const { bookId, sse } = req.body;
  if (!bookId) {
    return res.status(400).json({ error: 'bookId is required' });
  }

  if (sse) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const monsters = await ingestSourcebook(bookId, (progress) => {
        res.write(`data: ${JSON.stringify(progress)}\n\n`);
      });

      res.write(`data: ${JSON.stringify({ completed: true, totalIngested: monsters.length })}\n\n`);
      res.end();
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  } else {
    try {
      const monsters = await ingestSourcebook(bookId);
      res.json({ success: true, totalIngested: monsters.length, bookId });
    } catch (err: any) {
      console.error('[DdbRoutes] Sync error:', err);
      res.status(500).json({ error: err.message });
    }
  }
});

// GET /api/ddb/search - Offline-first search across all 6,129+ archived D&D Beyond monsters (instant, zero rate limits)
ddbRouter.get('/search', async (req: Request, res: Response) => {
  const { q = '', page = '1', limit = '24', cr, type, size } = req.query;

  try {
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const takeNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 24));

    // 1. Prefer local/shared Offline Reserve (6,129 monsters, <5ms, works even if Cobalt expires)
    await initOfflineReserve();
    const reserveStatus = getOfflineReserveStatus();
    if (reserveStatus.counts.monsters > 0) {
      const offlineResult = searchOfflineReserveMonsters(typeof q === 'string' ? q : '', pageNum, takeNum, {
        cr: typeof cr === 'string' ? cr : undefined,
        type: typeof type === 'string' ? type : undefined,
        size: typeof size === 'string' ? size : undefined
      });
      return res.json({
        ...offlineResult,
        source: `offline-reserve:${reserveStatus.sourceOrigin}`
      });
    }

    // 2. Fallback to live D&D Beyond search if offline reserve is unavailable
    const result = await searchDdbLive(typeof q === 'string' ? q : '', pageNum, takeNum);

    let filtered = result.monsters;
    if (cr && typeof cr === 'string' && cr !== 'all') {
      filtered = filtered.filter(m => m.challenge.toLowerCase().startsWith(cr.toLowerCase()));
    }
    if (type && typeof type === 'string' && type !== 'all') {
      filtered = filtered.filter(m => m.type.toLowerCase().includes(type.toLowerCase()));
    }
    if (size && typeof size === 'string' && size !== 'all') {
      filtered = filtered.filter(m => m.size.toLowerCase() === size.toLowerCase());
    }

    res.json({
      monsters: filtered,
      total: result.total,
      page: result.page,
      take: result.take,
      totalPages: result.totalPages
    });
  } catch (err: any) {
    console.error('[DdbRoutes] Search error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/monster/:id - Fetch single monster details from D&D Beyond
ddbRouter.get('/monster/:id', async (req: Request, res: Response) => {
  const rawId = parseInt(req.params.id, 10);
  if (isNaN(rawId)) {
    return res.status(400).json({ error: 'Valid monster id required' });
  }

  try {
    const monster = await fetchSingleDdbMonster(rawId);
    if (!monster) {
      return res.status(404).json({ error: 'Monster not found' });
    }
    res.json({ monster });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ddb/cache-monster - Save monster into local compendium cache
ddbRouter.post('/cache-monster', (req: Request, res: Response) => {
  const { monster } = req.body;
  if (!monster || !monster.monsterId || !monster.name) {
    return res.status(400).json({ error: 'Valid monster object required' });
  }

  try {
    const existing = loadCachedCompendium();
    const map = new Map<string, Monster>();
    existing.forEach(m => map.set(m.monsterId, m));
    map.set(monster.monsterId, monster);
    const updated = Array.from(map.values());
    saveCachedCompendium(updated);
    res.json({ success: true, monster, total: updated.length });
  } catch (err: any) {
    console.error('[DdbRoutes] Cache monster error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/campaigns - List user's D&D Beyond campaigns
ddbRouter.get('/campaigns', async (req: Request, res: Response) => {
  try {
    const campaigns = await fetchDdbCampaigns();
    res.json({ campaigns });
  } catch (err: any) {
    console.error('[DdbRoutes] Error fetching campaigns:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/campaigns/:id/characters - List characters in campaign with live HP
ddbRouter.get('/campaigns/:id/characters', async (req: Request, res: Response) => {
  try {
    const data = await fetchDdbCampaignCharacters(req.params.id);
    res.json(data);
  } catch (err: any) {
    console.error(`[DdbRoutes] Error fetching characters for campaign ${req.params.id}:`, err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ddb/campaigns/select - Set active campaign to monitor for live HP changes
ddbRouter.post('/campaigns/select', async (req: Request, res: Response) => {
  const { campaignId } = req.body;
  if (!campaignId) {
    return res.status(400).json({ error: 'campaignId is required' });
  }

  try {
    const result = await DdbHpSyncDaemon.getInstance().setMonitoredCampaign(campaignId);
    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error(`[DdbRoutes] Error setting monitored campaign ${campaignId}:`, err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/campaigns/sync-status - Status of the real-time HP polling daemon
ddbRouter.get('/campaigns/sync-status', (req: Request, res: Response) => {
  const status = DdbHpSyncDaemon.getInstance().getStatus();
  res.json({ status });
});

// POST /api/ddb/campaigns/poll-now - Rate-limited manual HP poll trigger
let lastManualPollAt = 0;
ddbRouter.post('/campaigns/poll-now', async (req: Request, res: Response) => {
  try {
    const now = Date.now();
    const daemon = DdbHpSyncDaemon.getInstance();
    if (now - lastManualPollAt >= 5000) {
      lastManualPollAt = now;
      await daemon.pollCycle();
    }
    res.json({ success: true, lastPolledAt: lastManualPollAt });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ddb/campaigns/sync-all - Refresh and ingest all campaign characters from D&D Beyond
ddbRouter.post('/campaigns/sync-all', async (req: Request, res: Response) => {
  try {
    const result = await DdbHpSyncDaemon.getInstance().refreshAllCampaigns();
    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error('[DdbRoutes] Error syncing all campaigns:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ddb/monitor-characters - Register active character IDs for continuous HP polling
ddbRouter.post('/monitor-characters', async (req: Request, res: Response) => {
  try {
    const { characterIds } = req.body;
    if (!Array.isArray(characterIds)) {
      return res.status(400).json({ error: 'characterIds array is required' });
    }
    const daemon = DdbHpSyncDaemon.getInstance();
    const added = await daemon.addMonitoredCharacters(characterIds);
    res.json({ success: true, count: added.length, characters: added });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/characters/:id - Fetch live D&D Beyond data for a specific character
ddbRouter.get('/characters/:id', async (req: Request, res: Response) => {
  try {
    const charId = req.params.id;
    const data = await fetchDdbCharacterData(charId);
    if (!data) {
      return res.status(404).json({ error: `Character ${charId} not found on D&D Beyond` });
    }
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/characters/:id/privacy - Check character sheet privacy & return quicklink
ddbRouter.get('/characters/:id/privacy', async (req: Request, res: Response) => {
  try {
    const charId = String(req.params.id).replace(/^char_ddb_/, '').trim();
    const forceRefresh = req.query.refresh === 'true' || req.query.refresh === '1';
    const result = await checkDdbCharacterPrivacy(charId, forceRefresh);
    res.json(result);
  } catch (err: any) {
    console.error(`[DdbRoutes] Error checking privacy for character ${req.params.id}:`, err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/characters/:id/hud-data - Fetch normalized D&D Beyond tactical HUD payload
ddbRouter.get('/characters/:id/hud-data', async (req: Request, res: Response) => {
  try {
    const charId = String(req.params.id).replace(/^char_ddb_/, '').trim();
    const forceRefresh = req.query.refresh === 'true' || req.query.refresh === '1';
    const raw = await fetchRawDdbCharacter(charId, forceRefresh);
    if (!raw) {
      const privacy = await checkDdbCharacterPrivacy(charId, forceRefresh);
      return res.status(privacy.isPrivate ? 403 : 404).json({
        error: privacy.isPrivate
          ? `Character ${charId} sheet is Private on D&D Beyond`
          : `Character ${charId} not found on D&D Beyond`,
        isPrivate: privacy.isPrivate,
        builderPreferencesUrl: privacy.builderPreferencesUrl,
        characterSheetUrl: privacy.characterSheetUrl
      });
    }
    const hudPayload = normalizeDdbCharacterToHud(raw, charId);
    if (hudPayload && typeof hudPayload.currentHp === 'number' && typeof hudPayload.maxHp === 'number') {
      DdbHpSyncDaemon.getInstance().registerCharacter(
        charId,
        hudPayload.name || `Character ${charId}`,
        hudPayload.currentHp,
        hudPayload.maxHp,
        hudPayload.tempHp || 0
      );
    }
    const isPrivate = Boolean((hudPayload as any)?.isPrivate);
    res.json({
      ...hudPayload,
      isPrivate,
      builderPreferencesUrl: `https://www.dndbeyond.com/characters/${charId}/builder#/home/basic`,
      characterSheetUrl: `https://www.dndbeyond.com/characters/${charId}`
    });
  } catch (err: any) {
    console.error(`[DdbRoutes] Error generating HUD data for ${req.params.id}:`, err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ddb/set-token - Update CobaltSession in .env
ddbRouter.post('/set-token', (req: Request, res: Response) => {
  const { token, isDmToken } = req.body;
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Valid token string required' });
  }

  const envKey = isDmToken ? 'DND_BEYOND_DM_COBALT_SESSION' : 'DND_BEYOND_COBALT_SESSION';

  try {
    process.env[envKey] = token.trim();
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      let content = fs.readFileSync(envPath, 'utf-8');
      if (content.includes(`${envKey}=`)) {
        content = content.replace(new RegExp(`${envKey}="[^"]*"`), `${envKey}="${token.trim()}"`);
      } else {
        content += `\n${envKey}="${token.trim()}"\n`;
      }
      fs.writeFileSync(envPath, content, 'utf-8');
    }
    res.json({ success: true, message: `${isDmToken ? 'DM' : 'Player'} Cobalt token updated successfully` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ddb/gamelog/status - Status of the live dice stream
ddbRouter.get('/gamelog/status', (req: Request, res: Response) => {
  const status = DdbGameLogDaemon.getInstance().getStatus();
  res.json({ status });
});

// POST /api/ddb/simulate-roll - Broadcast a test or simulated roll
ddbRouter.post('/simulate-roll', (req: Request, res: Response) => {
  const {
    characterName = 'Thorin Oakenshield',
    playerName = 'Player',
    action = 'Warhammer Attack',
    formula = '1d20 + 7',
    diceNotation = '1d20',
    dice = [{ sides: 20, result: 18, type: 'd20' }],
    modifier = 7,
    total = 25,
    isCritical = false,
    isFumble = false,
    theme = 'default',
    themeColor = '#d97706',
    avatarUrl
  } = req.body;

  const rollEvent: DdbDiceRollEvent = {
    id: `sim-${Date.now()}`,
    characterName,
    playerName,
    avatarUrl,
    action,
    rollType: 'attack',
    formula,
    diceNotation,
    dice,
    modifier,
    total,
    isCritical,
    isFumble,
    theme,
    themeColor,
    timestamp: Date.now(),
    source: 'simulation'
  };

  DdbGameLogDaemon.getInstance().broadcastRoll(rollEvent);
  res.json({ success: true, roll: rollEvent });
});
