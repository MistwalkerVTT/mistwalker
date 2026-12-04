import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import type { Monster } from '../src/types/monster';

export interface ReserveMonster {
  id: string;
  name: string;
  cr: number;
  crLabel: string;
  size: string;
  type: string;
  alignment?: string;
  ac: number;
  acNotes?: string;
  hp: number;
  hitDice?: string;
  speed: string;
  abilities: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  senses?: string;
  languages?: string;
  traits?: { name: string; description: string }[];
  actions?: { name: string; description: string }[];
  avatarUrl?: string;
  edition?: string;
  source?: string;
}

export interface ReserveSpell {
  id: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  description: string;
  higherLevels?: string;
  damageDice?: string;
  damageType?: string;
  edition?: string;
  source?: string;
}

export interface ReserveItem {
  id: string;
  name: string;
  category: string;
  weight: number;
  cost?: string;
  rarity?: string;
  isMagical?: boolean;
  requiresAttunement?: boolean;
  description: string;
  damageDice?: string;
  damageType?: string;
  baseAc?: number;
  source?: string;
}

export interface ReserveRule {
  id: string;
  category: string;
  name: string;
  description: string;
  source?: string;
}

export interface OfflineReserveSnapshot {
  syncedAt: string | null;
  sourceOrigin: 'local-disk' | 'private-cloud' | 'forgebeyond-api' | 'empty';
  species: any[];
  classes: any[];
  backgrounds: any[];
  feats: any[];
  spells: ReserveSpell[];
  items: ReserveItem[];
  monsters: ReserveMonster[];
  rules: ReserveRule[];
}

const DEFAULT_FORGEBEYOND_URL = 'https://forgebeyond-web-production.up.railway.app';
const LOCAL_CACHE_PATH = path.resolve(process.cwd(), 'data', 'forgebeyond_reserve_cache.json.gz');

const VALID_SIZES = new Set<Monster['size']>(['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan']);

let reserveState: OfflineReserveSnapshot = {
  syncedAt: null,
  sourceOrigin: 'empty',
  species: [],
  classes: [],
  backgrounds: [],
  feats: [],
  spells: [],
  items: [],
  monsters: [],
  rules: []
};

let cachedMistWalkerMonsters: Monster[] | null = null;
let initPromise: Promise<OfflineReserveSnapshot> | null = null;

function candidateLocalSnapshotPaths(): string[] {
  const candidates: string[] = [];
  const envDir = (process.env.OFFLINE_RESERVE_DIR || '').trim();
  if (envDir) {
    candidates.push(path.join(path.resolve(envDir), 'compendium_snapshot.json.gz'));
  }
  // Default shared Windows offline reserve folder created by ForgeBeyond
  candidates.push('g:\\Scott\\dnd\\ddb-offline-reserve\\compendium_snapshot.json.gz');
  // Sibling ForgeBeyond project cache
  candidates.push(path.resolve(process.cwd(), '..', '..', 'ddb-offline-reserve', 'compendium_snapshot.json.gz'));
  // Local MistWalker cached copy
  candidates.push(LOCAL_CACHE_PATH);
  return candidates;
}

function loadFromDisk(): OfflineReserveSnapshot | null {
  for (const filePath of candidateLocalSnapshotPaths()) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const buf = fs.readFileSync(filePath);
      const parsed = JSON.parse(zlib.gunzipSync(buf).toString('utf-8'));
      if (parsed && (Array.isArray(parsed.monsters) || Array.isArray(parsed.spells))) {
        return {
          syncedAt: parsed.syncedAt || null,
          sourceOrigin: 'local-disk',
          species: parsed.species || [],
          classes: parsed.classes || [],
          backgrounds: parsed.backgrounds || [],
          feats: parsed.feats || [],
          spells: parsed.spells || [],
          items: parsed.items || [],
          monsters: parsed.monsters || [],
          rules: parsed.rules || []
        };
      }
    } catch (err: any) {
      console.warn(`[OfflineReserveBridge] Failed reading ${filePath}:`, err?.message || err);
    }
  }
  return null;
}

async function loadFromPrivateCloud(): Promise<OfflineReserveSnapshot | null> {
  const repo = (process.env.PRIVATE_COMPENDIUM_REPO || '').trim();
  const token = (process.env.PRIVATE_COMPENDIUM_TOKEN || '').trim();
  if (!repo || !token) return null;

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/compendium_snapshot.json.gz`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'MistWalker-Offline-Reserve'
      }
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const parsed = JSON.parse(zlib.gunzipSync(buf).toString('utf-8'));
    try {
      fs.mkdirSync(path.dirname(LOCAL_CACHE_PATH), { recursive: true });
      fs.writeFileSync(LOCAL_CACHE_PATH, buf);
    } catch {}
    return {
      syncedAt: parsed.syncedAt || null,
      sourceOrigin: 'private-cloud',
      species: parsed.species || [],
      classes: parsed.classes || [],
      backgrounds: parsed.backgrounds || [],
      feats: parsed.feats || [],
      spells: parsed.spells || [],
      items: parsed.items || [],
      monsters: parsed.monsters || [],
      rules: parsed.rules || []
    };
  } catch {
    return null;
  }
}

async function loadFromForgeBeyondApi(): Promise<OfflineReserveSnapshot | null> {
  const baseUrl = (process.env.FORGEBEYOND_API_URL || DEFAULT_FORGEBEYOND_URL).replace(/\/+$/, '');
  try {
    const [compRes, monRes, rulesRes] = await Promise.all([
      fetch(`${baseUrl}/api/compendium`),
      fetch(`${baseUrl}/api/monsters`),
      fetch(`${baseUrl}/api/rules`)
    ]);
    if (!compRes.ok) return null;
    const comp: any = await compRes.json();
    const monJson: any = monRes.ok ? await monRes.json() : { monsters: [] };
    const rulesJson: any = rulesRes.ok ? await rulesRes.json() : { rules: [] };

    const snap: OfflineReserveSnapshot = {
      syncedAt: comp.syncedAt || new Date().toISOString(),
      sourceOrigin: 'forgebeyond-api',
      species: comp.species || [],
      classes: comp.classes || [],
      backgrounds: comp.backgrounds || [],
      feats: comp.feats || [],
      spells: comp.spells || [],
      items: comp.items || [],
      monsters: monJson.monsters || [],
      rules: rulesJson.rules || comp.rules || []
    };

    try {
      fs.mkdirSync(path.dirname(LOCAL_CACHE_PATH), { recursive: true });
      fs.writeFileSync(LOCAL_CACHE_PATH, zlib.gzipSync(Buffer.from(JSON.stringify(snap), 'utf-8')));
    } catch {}

    return snap;
  } catch (err: any) {
    console.warn('[OfflineReserveBridge] ForgeBeyond API hydrate failed:', err?.message || err);
    return null;
  }
}

export async function initOfflineReserve(forceRefresh = false): Promise<OfflineReserveSnapshot> {
  if (!forceRefresh && reserveState.monsters.length > 0) return reserveState;
  if (!forceRefresh && initPromise) return initPromise;

  initPromise = (async () => {
    if (!forceRefresh) {
      const disk = loadFromDisk();
      if (disk && (disk.monsters.length > 0 || disk.spells.length > 100)) {
        reserveState = disk;
        cachedMistWalkerMonsters = null;
        console.log(
          `[OfflineReserveBridge] Loaded from local disk: ${disk.monsters.length} monsters, ${disk.spells.length} spells, ${disk.items.length} items, ${disk.rules.length} rules.`
        );
        return reserveState;
      }
    }

    const cloud = await loadFromPrivateCloud();
    if (cloud && (cloud.monsters.length > 0 || cloud.spells.length > 100)) {
      reserveState = cloud;
      cachedMistWalkerMonsters = null;
      console.log(
        `[OfflineReserveBridge] Hydrated from private cloud: ${cloud.monsters.length} monsters, ${cloud.spells.length} spells, ${cloud.items.length} items.`
      );
      return reserveState;
    }

    const remote = await loadFromForgeBeyondApi();
    if (remote && (remote.monsters.length > 0 || remote.spells.length > 100)) {
      reserveState = remote;
      cachedMistWalkerMonsters = null;
      console.log(
        `[OfflineReserveBridge] Hydrated from ForgeBeyond Railway API: ${remote.monsters.length} monsters, ${remote.spells.length} spells, ${remote.items.length} items.`
      );
      return reserveState;
    }

    return reserveState;
  })();

  return initPromise;
}

export function toMistWalkerMonster(m: ReserveMonster): Monster {
  const size = VALID_SIZES.has(m.size as Monster['size']) ? (m.size as Monster['size']) : 'Medium';
  return {
    monsterId: m.id,
    name: m.name,
    size,
    type: m.type || 'Monster',
    alignment: m.alignment || 'Unaligned',
    ac: m.ac ?? 10,
    acNotes: m.acNotes,
    hp: m.hp ?? 1,
    hpFormula: m.hitDice ? `(${m.hitDice})` : undefined,
    speed: m.speed || '30 ft.',
    str: m.abilities?.str ?? 10,
    dex: m.abilities?.dex ?? 10,
    con: m.abilities?.con ?? 10,
    int: m.abilities?.int ?? 10,
    wis: m.abilities?.wis ?? 10,
    cha: m.abilities?.cha ?? 10,
    senses: m.senses,
    languages: m.languages,
    challenge: m.crLabel || String(m.cr ?? 0),
    avatarUrl: m.avatarUrl,
    traits: (m.traits || []).map((t) => ({ name: t.name, description: t.description })),
    actions: (m.actions || []).map((a) => ({ name: a.name, description: a.description })),
    source: m.source || 'D&D Beyond Offline Reserve'
  };
}

export function getOfflineReserveMonsters(): Monster[] {
  if (reserveState.monsters.length === 0) return [];
  if (!cachedMistWalkerMonsters) {
    cachedMistWalkerMonsters = reserveState.monsters.map(toMistWalkerMonster);
  }
  return cachedMistWalkerMonsters;
}

export function getOfflineReserveStatus() {
  return {
    ready: reserveState.monsters.length > 0 || reserveState.spells.length > 0,
    sourceOrigin: reserveState.sourceOrigin,
    syncedAt: reserveState.syncedAt,
    counts: {
      species: reserveState.species.length,
      classes: reserveState.classes.length,
      backgrounds: reserveState.backgrounds.length,
      feats: reserveState.feats.length,
      spells: reserveState.spells.length,
      items: reserveState.items.length,
      monsters: reserveState.monsters.length,
      rules: reserveState.rules.length
    }
  };
}

export function getOfflineReserveCatalog(): OfflineReserveSnapshot {
  return reserveState;
}

export function searchOfflineReserveMonsters(
  query: string,
  page = 1,
  limit = 24,
  filters?: { cr?: string; type?: string; size?: string; maxCr?: number }
): { monsters: Monster[]; total: number; page: number; take: number; totalPages: number } {
  const q = query.trim().toLowerCase();
  let list = getOfflineReserveMonsters();

  if (q) {
    list = list.filter(
      (m) => m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)
    );
  }
  if (filters?.cr && filters.cr !== 'all') {
    const crQ = filters.cr.toLowerCase();
    list = list.filter((m) => m.challenge.toLowerCase() === crQ || m.challenge.toLowerCase().startsWith(crQ));
  }
  if (typeof filters?.maxCr === 'number' && !Number.isNaN(filters.maxCr)) {
    const maxCr = filters.maxCr;
    const allowedIds = new Set(reserveState.monsters.filter((rm) => rm.cr <= maxCr).map((rm) => rm.id));
    list = list.filter((m) => allowedIds.has(m.monsterId));
  }
  if (filters?.type && filters.type !== 'all') {
    const tq = filters.type.toLowerCase();
    list = list.filter((m) => m.type.toLowerCase().includes(tq));
  }
  if (filters?.size && filters.size !== 'all') {
    const sq = filters.size.toLowerCase();
    list = list.filter((m) => m.size.toLowerCase() === sq);
  }

  const total = list.length;
  const p = Math.max(1, page);
  const take = Math.min(200, Math.max(1, limit));
  const slice = list.slice((p - 1) * take, p * take);
  return {
    monsters: slice,
    total,
    page: p,
    take,
    totalPages: Math.max(1, Math.ceil(total / take))
  };
}

export function searchOfflineReserveSpells(query: string, limit = 25, level?: number, className?: string): ReserveSpell[] {
  const q = query.trim().toLowerCase();
  let list = reserveState.spells;
  if (typeof level === 'number' && !Number.isNaN(level)) {
    list = list.filter((s) => s.level === level);
  }
  if (className && className.trim()) {
    const cq = className.trim().toLowerCase();
    list = list.filter((s) => (s.classes || []).some((c) => c.toLowerCase().includes(cq)));
  }
  if (q) {
    const exact = list.filter((s) => s.name.toLowerCase() === q);
    const partial = list.filter((s) => s.name.toLowerCase() !== q && s.name.toLowerCase().includes(q));
    list = [...exact, ...partial];
  }
  return list.slice(0, limit);
}

export function searchOfflineReserveItems(query: string, limit = 25, category?: string): ReserveItem[] {
  const q = query.trim().toLowerCase();
  let list = reserveState.items;
  if (category && category !== 'all') {
    const cq = category.toLowerCase();
    list = list.filter((i) => i.category.toLowerCase() === cq);
  }
  if (q) {
    const exact = list.filter((i) => i.name.toLowerCase() === q);
    const partial = list.filter((i) => i.name.toLowerCase() !== q && i.name.toLowerCase().includes(q));
    list = [...exact, ...partial];
  }
  return list.slice(0, limit);
}

export function searchOfflineReserveRules(query: string, limit = 25, category?: string): ReserveRule[] {
  const q = query.trim().toLowerCase();
  let list = reserveState.rules;
  if (category && category !== 'all') {
    const cq = category.toLowerCase();
    list = list.filter((r) => r.category.toLowerCase() === cq);
  }
  if (q) {
    list = list.filter((r) => r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
  }
  return list.slice(0, limit);
}
