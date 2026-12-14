import type { AnimatedFeatureTypeLike, WallSegment, WallType } from '../../contract';
import { resolveModel3DForToken } from '../../data/models3dManifest';
import type {
  BlueprintAbility,
  BlueprintCombatant,
  BlueprintInteractable,
  BlueprintPlatform,
  BlueprintZone,
  CombatantRole,
  Dungeon3DBlueprint,
} from './dungeonBlueprint';
import type { DungeonProp } from './props3d';
import type { WaterSurfaceMode } from './waterPlane3D';

export type FloorSurfaceId =
  | 'stone'
  | 'crypt'
  | 'wood'
  | 'moss'
  | 'volcanic'
  | 'runic'
  | 'sand'
  | 'acid'
  | 'crimson'
  | 'obsidian'
  | 'crystal'
  | 'vortex_tiles';

export type RoomShape = 'rect' | 'octagon' | 'circle';

export interface AnimatedFeatureSpec {
  id: string;
  type: AnimatedFeatureTypeLike;
  /** Grid coordinates (0..gridW, 0..gridH) */
  gx: number;
  gz: number;
  /** Radius in 5ft grid squares */
  radiusSq: number;
  /** Optional polygon footprint in grid coordinates [[gx0, gz0], ...] */
  polygonGrid?: Array<[number, number]>;
  intensity?: number;
  speed?: number;
  rotation?: number;
  opacity?: number;
  color?: string;
  label?: string;
}

export interface RoomSpec {
  id: string;
  name: string;
  gx: number;
  gz: number;
  w: number;
  h: number;
  /** Room footprint geometry; defaults to 'rect'. */
  shape?: RoomShape;
  floorMat: FloorSurfaceId;
  wallMat: string;
  narration: string;
  /** Optional DM tactical notes (traps, DCs, puzzle rules, loot) for 2D/3D RoomBriefingDrawer */
  dmNotes?: string;
  /** Optional monster names staged in the RoomBriefingDrawer tray for on-demand deployment */
  trayMonsters?: string[];
  /** Optional non-rectangular room zone polygon in grid coordinates [[gx0, gz0], ...] */
  polygonGrid?: Array<[number, number]>;
  ambientMood?: 'normal' | 'catacomb' | 'crypt' | 'barracks' | 'boss';
  isBossRoom?: boolean;
  discovered?: boolean;
  /** Sides that should NOT generate enclosing 3D walls (e.g. open shoreline or cliff drop) */
  openSides?: Array<'n' | 's' | 'e' | 'w'>;
}

export interface PortalSpec {
  id: string;
  gx1: number;
  gz1: number;
  gx2: number;
  gz2: number;
  type: 'open' | 'door' | 'locked' | 'secret_door';
  doorMat?: string;
}

export interface DeclarativeCampaignMapSpec {
  id: string;
  campaign: 'golden-vault' | 'vecna-eve-of-ruin' | 'crimson-keep';
  chapterLabel: string;
  title: string;
  subtitle: string;
  gridW: number;
  gridH: number;
  mapUrl: string;
  backdropTheme: 'cavern' | 'forest' | 'ocean' | 'avernus' | 'pandemonium' | 'astral' | 'crystal';
  biomeId?: 'crypt_vault' | 'three_moons' | 'volcanic_hell' | 'stormy_coast' | 'sunlit_ruins';
  disableFogOfWar?: boolean;
  reliefScale: number;
  waterMode: WaterSurfaceMode;
  waterLevel: number;
  heroSpawn: { gx: number; gz: number; zoneId: string; elevationFt?: number };
  rooms: RoomSpec[];
  portals: PortalSpec[];
  extraWalls?: Array<{
    id: string;
    gx1: number;
    gz1: number;
    gx2: number;
    gz2: number;
    materialId: string;
    wallType?: WallType;
    doorState?: 'open' | 'closed' | 'locked';
  }>;
  platforms?: BlueprintPlatform[];
  props?: DungeonProp[];
  animatedFeatures?: AnimatedFeatureSpec[];
  interactables?: BlueprintInteractable[];
  enemies: BlueprintCombatant[];
}

interface RawLine1D {
  coord: number; // z for horizontal, x for vertical
  t1: number;
  t2: number;
  mat: string;
}

interface PortalLine1D {
  id: string;
  coord: number;
  t1: number;
  t2: number;
  type: PortalSpec['type'];
  doorMat: string;
}

const EPS = 1e-4;

function snapCoord(v: number): number {
  return Math.round(v * 100) / 100;
}

function subdivideLineGroup(
  coord: number,
  isHorizontal: boolean,
  wallSpans: RawLine1D[],
  portalSpans: PortalLine1D[],
  cellPx: number,
  outWalls: WallSegment[]
): void {
  // Collect all breakpoints along this line
  const ptsSet = new Set<number>();
  for (const w of wallSpans) {
    ptsSet.add(snapCoord(w.t1));
    ptsSet.add(snapCoord(w.t2));
  }
  for (const p of portalSpans) {
    ptsSet.add(snapCoord(p.t1));
    ptsSet.add(snapCoord(p.t2));
  }
  const pts = Array.from(ptsSet).sort((a, b) => a - b);
  if (pts.length < 2) return;

  const elementary: Array<{
    t1: number;
    t2: number;
    kind: 'none' | 'wall' | 'portal';
    wallMat?: string;
    portal?: PortalLine1D;
  }> = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (b - a < EPS) continue;
    const mid = (a + b) * 0.5;

    // 1. Portal overrides wall on this interval
    const hitPortal = portalSpans.find((p) => mid >= p.t1 - EPS && mid <= p.t2 + EPS);
    if (hitPortal) {
      if (hitPortal.type === 'open') {
        elementary.push({ t1: a, t2: b, kind: 'none' });
      } else {
        elementary.push({ t1: a, t2: b, kind: 'portal', portal: hitPortal });
      }
      continue;
    }

    // 2. Otherwise check if any room wall covers this interval
    const hitWall = wallSpans.find((w) => mid >= w.t1 - EPS && mid <= w.t2 + EPS);
    if (hitWall) {
      elementary.push({ t1: a, t2: b, kind: 'wall', wallMat: hitWall.mat });
    } else {
      elementary.push({ t1: a, t2: b, kind: 'none' });
    }
  }

  // Merge contiguous wall intervals with the same material, and contiguous portal intervals with same id
  const merged: typeof elementary = [];
  for (const seg of elementary) {
    if (seg.kind === 'none') continue;
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(prev.t2 - seg.t1) < EPS &&
      prev.kind === seg.kind &&
      ((seg.kind === 'wall' && prev.wallMat === seg.wallMat) ||
        (seg.kind === 'portal' && prev.portal?.id === seg.portal?.id))
    ) {
      prev.t2 = seg.t2;
    } else {
      merged.push({ ...seg });
    }
  }

  let seq = 0;
  for (const m of merged) {
    const x1 = isHorizontal ? m.t1 : coord;
    const y1 = isHorizontal ? coord : m.t1;
    const x2 = isHorizontal ? m.t2 : coord;
    const y2 = isHorizontal ? coord : m.t2;

    if (m.kind === 'portal' && m.portal) {
      const p = m.portal;
      const wallType: WallType = p.type === 'secret_door' ? 'secret_door' : 'door';
      const doorState: 'open' | 'closed' | 'locked' =
        p.type === 'locked' ? 'locked' : 'closed';
      outWalls.push({
        id: p.id,
        p1: { x: Math.round(x1 * cellPx), y: Math.round(y1 * cellPx) },
        p2: { x: Math.round(x2 * cellPx), y: Math.round(y2 * cellPx) },
        wallType,
        doorState,
        materialId: p.doorMat,
      });
    } else if (m.kind === 'wall' && m.wallMat) {
      const prefix = isHorizontal ? 'wh' : 'wv';
      outWalls.push({
        id: `${prefix}_${snapCoord(coord)}_${snapCoord(m.t1)}_${seq++}`,
        p1: { x: Math.round(x1 * cellPx), y: Math.round(y1 * cellPx) },
        p2: { x: Math.round(x2 * cellPx), y: Math.round(y2 * cellPx) },
        wallType: 'normal',
        materialId: m.wallMat,
      });
    }
  }
}

/**
 * Compiles declarative RoomSpec[] + PortalSpec[] into watertight, deduplicated,
 * auto-split 3D WallSegment[].
 */
export function compileRoomsAndPortalsToWalls(
  rooms: RoomSpec[],
  portals: PortalSpec[],
  cellPx: number,
  extraWalls: DeclarativeCampaignMapSpec['extraWalls'] = []
): WallSegment[] {
  const hWalls = new Map<number, RawLine1D[]>();
  const vWalls = new Map<number, RawLine1D[]>();
  const hPortals = new Map<number, PortalLine1D[]>();
  const vPortals = new Map<number, PortalLine1D[]>();

  const pushHWall = (z: number, x1: number, x2: number, mat: string) => {
    const key = snapCoord(z);
    const list = hWalls.get(key) || [];
    list.push({ coord: key, t1: Math.min(x1, x2), t2: Math.max(x1, x2), mat });
    hWalls.set(key, list);
  };
  const pushVWall = (x: number, z1: number, z2: number, mat: string) => {
    const key = snapCoord(x);
    const list = vWalls.get(key) || [];
    list.push({ coord: key, t1: Math.min(z1, z2), t2: Math.max(z1, z2), mat });
    vWalls.set(key, list);
  };

  const shapedExtraWalls: WallSegment[] = [];

  for (const r of rooms) {
    const open = new Set(r.openSides || []);
    const shape = r.shape || 'rect';

    if (shape === 'octagon' && r.w >= 4 && r.h >= 4) {
      const c = snapCoord(Math.max(1, Math.min(r.w, r.h) * 0.25));
      if (!open.has('n')) pushHWall(r.gz, r.gx + c, r.gx + r.w - c, r.wallMat);
      if (!open.has('s')) pushHWall(r.gz + r.h, r.gx + c, r.gx + r.w - c, r.wallMat);
      if (!open.has('w')) pushVWall(r.gx, r.gz + c, r.gz + r.h - c, r.wallMat);
      if (!open.has('e')) pushVWall(r.gx + r.w, r.gz + c, r.gz + r.h - c, r.wallMat);

      const corners: Array<{
        suffix: string;
        skip: boolean;
        x1: number;
        z1: number;
        x2: number;
        z2: number;
      }> = [
        { suffix: 'nw', skip: open.has('n') && open.has('w'), x1: r.gx, z1: r.gz + c, x2: r.gx + c, z2: r.gz },
        { suffix: 'ne', skip: open.has('n') && open.has('e'), x1: r.gx + r.w - c, z1: r.gz, x2: r.gx + r.w, z2: r.gz + c },
        { suffix: 'se', skip: open.has('s') && open.has('e'), x1: r.gx + r.w, z1: r.gz + r.h - c, x2: r.gx + r.w - c, z2: r.gz + r.h },
        { suffix: 'sw', skip: open.has('s') && open.has('w'), x1: r.gx + c, z1: r.gz + r.h, x2: r.gx, z2: r.gz + r.h - c },
      ];
      for (const corner of corners) {
        if (corner.skip) continue;
        shapedExtraWalls.push({
          id: `woct_${r.id}_${corner.suffix}`,
          p1: { x: Math.round(corner.x1 * cellPx), y: Math.round(corner.z1 * cellPx) },
          p2: { x: Math.round(corner.x2 * cellPx), y: Math.round(corner.z2 * cellPx) },
          wallType: 'normal',
          materialId: r.wallMat,
        });
      }
    } else if (shape === 'circle' && r.w >= 4 && r.h >= 4) {
      const segs = 16;
      const cx = r.gx + r.w * 0.5;
      const cz = r.gz + r.h * 0.5;
      const rx = r.w * 0.5;
      const rz = r.h * 0.5;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        const x1 = cx + Math.cos(a1) * rx;
        const z1 = cz + Math.sin(a1) * rz;
        const x2 = cx + Math.cos(a2) * rx;
        const z2 = cz + Math.sin(a2) * rz;
        const mx = (x1 + x2) * 0.5;
        const mz = (z1 + z2) * 0.5;

        // Skip segments covered by an openSide quadrant or near any portal midpoint
        if (open.has('n') && mz < cz - rz * 0.65) continue;
        if (open.has('s') && mz > cz + rz * 0.65) continue;
        if (open.has('w') && mx < cx - rx * 0.65) continue;
        if (open.has('e') && mx > cx + rx * 0.65) continue;

        const nearPortal = portals.some((p) => {
          const pmx = (p.gx1 + p.gx2) * 0.5;
          const pmz = (p.gz1 + p.gz2) * 0.5;
          return Math.hypot(mx - pmx, mz - pmz) < 1.15;
        });
        if (nearPortal) continue;

        shapedExtraWalls.push({
          id: `wcirc_${r.id}_${i}`,
          p1: { x: Math.round(x1 * cellPx), y: Math.round(z1 * cellPx) },
          p2: { x: Math.round(x2 * cellPx), y: Math.round(z2 * cellPx) },
          wallType: 'normal',
          materialId: r.wallMat,
        });
      }
    } else {
      if (!open.has('n')) pushHWall(r.gz, r.gx, r.gx + r.w, r.wallMat);
      if (!open.has('s')) pushHWall(r.gz + r.h, r.gx, r.gx + r.w, r.wallMat);
      if (!open.has('w')) pushVWall(r.gx, r.gz, r.gz + r.h, r.wallMat);
      if (!open.has('e')) pushVWall(r.gx + r.w, r.gz, r.gz + r.h, r.wallMat);
    }
  }

  const nonAxisPortals: PortalSpec[] = [];
  for (const p of portals) {
    const defaultMat =
      p.doorMat ||
      (p.type === 'secret_door'
        ? 'door_stone'
        : p.type === 'locked'
        ? 'door_iron'
        : 'door_oak');
    if (Math.abs(p.gz1 - p.gz2) < EPS) {
      const key = snapCoord(p.gz1);
      const list = hPortals.get(key) || [];
      list.push({
        id: p.id,
        coord: key,
        t1: Math.min(p.gx1, p.gx2),
        t2: Math.max(p.gx1, p.gx2),
        type: p.type,
        doorMat: defaultMat,
      });
      hPortals.set(key, list);
    } else if (Math.abs(p.gx1 - p.gx2) < EPS) {
      const key = snapCoord(p.gx1);
      const list = vPortals.get(key) || [];
      list.push({
        id: p.id,
        coord: key,
        t1: Math.min(p.gz1, p.gz2),
        t2: Math.max(p.gz1, p.gz2),
        type: p.type,
        doorMat: defaultMat,
      });
      vPortals.set(key, list);
    } else {
      nonAxisPortals.push(p);
    }
  }

  const outWalls: WallSegment[] = [];

  const allHCoords = new Set<number>([...hWalls.keys(), ...hPortals.keys()]);
  for (const z of Array.from(allHCoords).sort((a, b) => a - b)) {
    subdivideLineGroup(
      z,
      true,
      hWalls.get(z) || [],
      hPortals.get(z) || [],
      cellPx,
      outWalls
    );
  }

  const allVCoords = new Set<number>([...vWalls.keys(), ...vPortals.keys()]);
  for (const x of Array.from(allVCoords).sort((a, b) => a - b)) {
    subdivideLineGroup(
      x,
      false,
      vWalls.get(x) || [],
      vPortals.get(x) || [],
      cellPx,
      outWalls
    );
  }

  for (const p of nonAxisPortals) {
    if (p.type === 'open') continue;
    outWalls.push({
      id: p.id,
      p1: { x: Math.round(p.gx1 * cellPx), y: Math.round(p.gz1 * cellPx) },
      p2: { x: Math.round(p.gx2 * cellPx), y: Math.round(p.gz2 * cellPx) },
      wallType: p.type === 'secret_door' ? 'secret_door' : 'door',
      doorState: p.type === 'locked' ? 'locked' : 'closed',
      materialId: p.doorMat || 'door_stone',
    });
  }

  for (const sw of shapedExtraWalls) {
    outWalls.push(sw);
  }

  for (const ew of extraWalls || []) {
    outWalls.push({
      id: ew.id,
      p1: { x: Math.round(ew.gx1 * cellPx), y: Math.round(ew.gz1 * cellPx) },
      p2: { x: Math.round(ew.gx2 * cellPx), y: Math.round(ew.gz2 * cellPx) },
      wallType: ew.wallType || 'normal',
      ...(ew.doorState ? { doorState: ew.doorState } : {}),
      materialId: ew.materialId,
    });
  }

  return outWalls;
}

export function createStandardPartyHeroes(
  gx: number,
  gz: number,
  zoneId: string,
  elevationFt = 0
): BlueprintCombatant[] {
  return [
    {
      id: 'hero_stavros',
      name: 'Stavros',
      team: 'hero',
      role: 'hero',
      gx,
      gz,
      elevationFt,
      sizeSquares: 1,
      maxHp: 58,
      ac: 18,
      speedFt: 30,
      initiativeBonus: 2,
      visionRangeFt: 65,
      color: '#60a5fa',
      modelUrl: '/assets/models3d/Stavros.glb',
      zoneId,
      abilities: [
        {
          id: 'stavros_cleave',
          name: 'Radiant Warhammer',
          rangeFt: 5,
          damageDice: '1d10+5',
          attackBonus: 7,
          damageType: 'radiant',
          vfxRecipeId: 'stavros_radiant_cleave',
        },
        {
          id: 'stavros_bolt',
          name: 'Sacred Lance',
          rangeFt: 50,
          damageDice: '2d8+4',
          attackBonus: 6,
          damageType: 'radiant',
          vfxRecipeId: 'stavros_sacred_bolt',
          cooldownTurns: 2,
        },
      ],
    },
    {
      id: 'hero_rowan',
      name: 'Rowan Zett',
      team: 'hero',
      role: 'hero',
      gx: gx + 1,
      gz,
      elevationFt,
      sizeSquares: 1,
      maxHp: 46,
      ac: 16,
      speedFt: 30,
      initiativeBonus: 4,
      visionRangeFt: 65,
      color: '#f472b6',
      modelUrl: '/assets/models3d/Rowan%20Zett.glb',
      zoneId,
      abilities: [
        {
          id: 'rowan_rapier',
          name: 'Duelist Rapier',
          rangeFt: 5,
          damageDice: '1d8+5',
          attackBonus: 7,
          damageType: 'piercing',
          vfxRecipeId: 'rowan_crimson_flourish',
        },
        {
          id: 'rowan_chord',
          name: 'Shattering Chord',
          rangeFt: 60,
          damageDice: '3d8+4',
          attackBonus: 6,
          aoeRadiusFt: 10,
          damageType: 'force',
          vfxRecipeId: 'rowan_thunderwave',
          cooldownTurns: 2,
        },
      ],
    },
    {
      id: 'hero_noctua',
      name: 'Noctua Shadowclaw',
      team: 'hero',
      role: 'hero',
      gx,
      gz: gz + 1,
      elevationFt,
      sizeSquares: 1,
      maxHp: 48,
      ac: 17,
      speedFt: 35,
      initiativeBonus: 5,
      visionRangeFt: 75,
      color: '#818cf8',
      modelUrl: '/assets/models3d/Noctua%20Shadowclaw%20handcrossbows.glb',
      zoneId,
      abilities: [
        {
          id: 'noctua_crossbow',
          name: 'Shadowbolt Volley',
          rangeFt: 65,
          damageDice: '2d6+5',
          attackBonus: 8,
          damageType: 'piercing',
          vfxRecipeId: 'noctua_shadow_arrow',
        },
        {
          id: 'noctua_blade',
          name: 'Umbral Twinblade',
          rangeFt: 5,
          damageDice: '2d6+5',
          attackBonus: 8,
          damageType: 'slashing',
          vfxRecipeId: 'noctua_umbral_step',
        },
      ],
    },
    {
      id: 'hero_zaltan',
      name: 'Zaltan',
      team: 'hero',
      role: 'hero',
      gx: gx + 1,
      gz: gz + 1,
      elevationFt,
      sizeSquares: 1,
      maxHp: 44,
      ac: 16,
      speedFt: 30,
      initiativeBonus: 3,
      visionRangeFt: 65,
      color: '#fbbf24',
      modelUrl: '/assets/models3d/Zaltan.glb',
      zoneId,
      abilities: [
        {
          id: 'zaltan_firebolt',
          name: 'Eldritch Scorcher',
          rangeFt: 70,
          damageDice: '2d10+5',
          attackBonus: 7,
          damageType: 'fire',
          vfxRecipeId: 'zaltan_fireball',
        },
        {
          id: 'zaltan_chain',
          name: 'Arcane Tempest',
          rangeFt: 60,
          damageDice: '3d8+4',
          attackBonus: 7,
          aoeRadiusFt: 10,
          damageType: 'lightning',
          vfxRecipeId: 'zaltan_chain_lightning',
          cooldownTurns: 2,
        },
      ],
    },
  ];
}

export function makeEnemy(opts: {
  id: string;
  name: string;
  role?: CombatantRole;
  gx: number;
  gz: number;
  zoneId: string;
  elevationFt?: number;
  sizeSquares?: number;
  maxHp: number;
  ac: number;
  speedFt?: number;
  color?: string;
  modelUrl?: string;
  abilities?: BlueprintAbility[];
}): BlueprintCombatant {
  const resolved = resolveModel3DForToken({ name: opts.name });
  const role: CombatantRole = opts.role || 'melee';
  const defaultAbilities: BlueprintAbility[] =
    role === 'boss'
      ? [
          {
            id: `${opts.id}_strike`,
            name: 'Devastating Strike',
            rangeFt: 10,
            damageDice: '3d8+6',
            attackBonus: 9,
            damageType: 'slashing',
          },
          {
            id: `${opts.id}_nova`,
            name: 'Dark Unleashing',
            rangeFt: 60,
            damageDice: '4d8+5',
            attackBonus: 8,
            aoeRadiusFt: 10,
            damageType: 'necrotic',
            cooldownTurns: 2,
          },
        ]
      : role === 'ranged'
      ? [
          {
            id: `${opts.id}_ranged`,
            name: 'Arcane Volley',
            rangeFt: 60,
            damageDice: '2d8+4',
            attackBonus: 7,
            damageType: 'force',
          },
          {
            id: `${opts.id}_melee`,
            name: 'Wicked Claw',
            rangeFt: 5,
            damageDice: '1d8+3',
            attackBonus: 6,
            damageType: 'slashing',
          },
        ]
      : [
          {
            id: `${opts.id}_melee`,
            name: 'Savage Attack',
            rangeFt: 5,
            damageDice: '2d6+4',
            attackBonus: 7,
            damageType: 'slashing',
          },
        ];

  return {
    id: opts.id,
    name: opts.name,
    team: 'enemy',
    role,
    gx: opts.gx,
    gz: opts.gz,
    elevationFt: opts.elevationFt || 0,
    sizeSquares: opts.sizeSquares || 1,
    maxHp: opts.maxHp,
    ac: opts.ac,
    speedFt: opts.speedFt || 30,
    color: opts.color || resolved?.baseColor || '#ef4444',
    modelUrl: opts.modelUrl || resolved?.url,
    zoneId: opts.zoneId,
    abilities: opts.abilities || defaultAbilities,
  };
}

/**
 * Compiles a DeclarativeCampaignMapSpec into a ready-to-play Dungeon3DBlueprint.
 */
export function compileCampaignMapToBlueprint(
  spec: DeclarativeCampaignMapSpec,
  cellPx = 64
): Dungeon3DBlueprint {
  const walls = compileRoomsAndPortalsToWalls(
    spec.rooms,
    spec.portals,
    cellPx,
    spec.extraWalls
  );

  const zones: BlueprintZone[] = spec.rooms.map((r) => ({
    id: r.id,
    name: r.name,
    gx: r.gx,
    gz: r.gz,
    widthSquares: r.w,
    depthSquares: r.h,
    narration: r.narration,
    ambientMood: r.ambientMood || (r.isBossRoom ? 'boss' : 'normal'),
    isBossRoom: Boolean(r.isBossRoom),
    discovered: Boolean(r.discovered),
  }));

  const heroes = createStandardPartyHeroes(
    spec.heroSpawn.gx,
    spec.heroSpawn.gz,
    spec.heroSpawn.zoneId,
    spec.heroSpawn.elevationFt || 0
  );

  return {
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle,
    gridW: spec.gridW,
    gridH: spec.gridH,
    cellPx,
    mapUrl: spec.mapUrl,
    reliefScale: spec.reliefScale,
    waterMode: spec.waterMode,
    waterLevel: spec.waterLevel,
    ...(spec.biomeId ? { biomeId: spec.biomeId } : {}),
    ...(spec.disableFogOfWar ? { disableFogOfWar: true } : {}),
    moodLighting: true,
    walls,
    platforms: spec.platforms || [],
    props: spec.props || [],
    animatedFeatures: spec.animatedFeatures || [],
    zones,
    interactables: spec.interactables || [],
    combatants: [...heroes, ...spec.enemies],
  };
}
