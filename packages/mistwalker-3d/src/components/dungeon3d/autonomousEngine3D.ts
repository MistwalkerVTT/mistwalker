import type { WallSegment } from '../../contract';
import { normalizeWallSegment } from './wallExtruder';
import type {
  BlueprintAbility,
  BlueprintCombatant,
  BlueprintPlatform,
  Dungeon3DBlueprint,
} from './dungeonBlueprint';
import type { DungeonProp } from './props3d';

export interface RuntimeCombatant extends BlueprintCombatant {
  hp: number;
  alive: boolean;
  initiative: number;
  remainingMoveFt: number;
  actionUsed: boolean;
  bonusBuffDamage: number;
  cooldowns: Record<string, number>;
  alerted: boolean;
}

export interface GridPoint {
  gx: number;
  gz: number;
}

export interface AttackResolution {
  attackerId: string;
  targetId: string;
  ability: BlueprintAbility;
  roll: number;
  totalToHit: number;
  targetAc: number;
  hit: boolean;
  isCrit: boolean;
  damage: number;
  healAmount: number;
  highGroundBonus: boolean;
  halfCoverPenalty: boolean;
  waterShockBonus: number;
  logText: string;
}

/**
 * Parses and rolls standard RPG dice expressions like "1d10+4", "2d6+3", "1d8".
 */
export function rollDice(expr: string, doubleDice = false): number {
  const clean = (expr || '0').replace(/\s+/g, '').toLowerCase();
  if (clean === '0') return 0;
  const m = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) return parseInt(clean, 10) || 0;
  const count = parseInt(m[1], 10) * (doubleDice ? 2 : 1);
  const sides = parseInt(m[2], 10);
  const mod = m[3] ? parseInt(m[3], 10) : 0;
  let total = mod;
  for (let i = 0; i < count; i++) {
    total += 1 + Math.floor(Math.random() * sides);
  }
  return Math.max(1, total);
}

export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}

/**
 * 2D segment-segment intersection test (used for wall collision & Line-of-Sight).
 */
function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

/**
 * Checks whether a straight line between two grid points is blocked by any solid wall or closed door.
 */
export function isGridSegmentBlockedByWalls(
  g1: GridPoint,
  g2: GridPoint,
  walls: WallSegment[],
  cellPx: number
): boolean {
  const ax = (g1.gx + 0.5) * cellPx;
  const ay = (g1.gz + 0.5) * cellPx;
  const bx = (g2.gx + 0.5) * cellPx;
  const by = (g2.gz + 0.5) * cellPx;

  for (const raw of walls) {
    const w = normalizeWallSegment(raw);
    if (!w) continue;
    if ((w.wallType === 'door' || w.wallType === 'secret_door') && w.doorState === 'open') {
      continue;
    }
    if (w.wallType === 'window') continue;
    if (segmentsIntersect(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if a grid tile sits on top of a 3D elevated platform/bridge.
 */
export function getPlatformAtGrid(
  gx: number,
  gz: number,
  platforms: BlueprintPlatform[]
): BlueprintPlatform | null {
  for (const p of platforms) {
    if (
      gx >= p.gx - 0.3 &&
      gx <= p.gx + p.widthSquares + 0.3 &&
      gz >= p.gz - 0.3 &&
      gz <= p.gz + p.depthSquares + 0.3
    ) {
      return p;
    }
  }
  return null;
}

/**
 * A* 8-directional grid pathfinder that routes cleanly around walls, closed doors,
 * occupied combatant tiles, and deep water (while allowing bridge crossings).
 */
export function findGridPath(options: {
  start: GridPoint;
  goal: GridPoint;
  gridW: number;
  gridH: number;
  cellPx: number;
  walls: WallSegment[];
  platforms: BlueprintPlatform[];
  occupiedKeys?: Set<string>;
  isDeepWater?: (gx: number, gz: number) => boolean;
  maxSteps?: number;
}): GridPoint[] {
  const {
    start,
    goal,
    gridW,
    gridH,
    cellPx,
    walls,
    platforms,
    occupiedKeys = new Set<string>(),
    isDeepWater,
    maxSteps = 42,
  } = options;

  const sx = Math.max(0, Math.min(gridW - 1, Math.round(start.gx)));
  const sz = Math.max(0, Math.min(gridH - 1, Math.round(start.gz)));
  const tx = Math.max(0, Math.min(gridW - 1, Math.round(goal.gx)));
  const tz = Math.max(0, Math.min(gridH - 1, Math.round(goal.gz)));

  if (sx === tx && sz === tz) return [];

  const key = (x: number, z: number) => `${x},${z}`;
  const heuristic = (x: number, z: number) => Math.hypot(x - tx, z - tz);

  const open: Array<{ x: number; z: number; g: number; f: number }> = [
    { x: sx, z: sz, g: 0, f: heuristic(sx, sz) },
  ];
  const gScore = new Map<string, number>([[key(sx, sz), 0]]);
  const cameFrom = new Map<string, { x: number; z: number }>();
  const closed = new Set<string>();

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let iterations = 0;
  let bestNode = { x: sx, z: sz, h: heuristic(sx, sz) };

  while (open.length > 0 && iterations < 900) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    const ck = key(cur.x, cur.z);
    if (closed.has(ck)) continue;
    closed.add(ck);

    const ch = heuristic(cur.x, cur.z);
    if (ch < bestNode.h) {
      bestNode = { x: cur.x, z: cur.z, h: ch };
    }

    if (cur.x === tx && cur.z === tz) {
      break;
    }
    if (cur.g > maxSteps) continue;

    for (const [dx, dz, cost] of dirs) {
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      if (nx < 0 || nx >= gridW || nz < 0 || nz >= gridH) continue;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;

      // Avoid occupied tiles (except exact goal if checking adjacency)
      if ((nx !== tx || nz !== tz) && occupiedKeys.has(nk)) continue;

      // Avoid deep water unless crossing a 3D bridge/platform
      const onPlatform = getPlatformAtGrid(nx, nz, platforms) !== null;
      if (!onPlatform && isDeepWater && isDeepWater(nx, nz)) continue;

      // Check wall collision
      if (isGridSegmentBlockedByWalls({ gx: cur.x, gz: cur.z }, { gx: nx, gz: nz }, walls, cellPx)) {
        continue;
      }

      // Prevent diagonal corner clipping through walls
      if (dx !== 0 && dz !== 0) {
        if (
          isGridSegmentBlockedByWalls({ gx: cur.x, gz: cur.z }, { gx: nx, gz: cur.z }, walls, cellPx) ||
          isGridSegmentBlockedByWalls({ gx: cur.x, gz: cur.z }, { gx: cur.x, gz: nz }, walls, cellPx)
        ) {
          continue;
        }
      }

      const tentativeG = cur.g + cost;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { x: cur.x, z: cur.z });
        gScore.set(nk, tentativeG);
        open.push({ x: nx, z: nz, g: tentativeG, f: tentativeG + heuristic(nx, nz) });
      }
    }
  }

  // Reconstruct path (or partial closest path if goal wasn't directly reachable)
  let trace = cameFrom.has(key(tx, tz)) ? { x: tx, z: tz } : { x: bestNode.x, z: bestNode.z };
  const rev: GridPoint[] = [];
  while (trace.x !== sx || trace.z !== sz) {
    rev.push({ gx: trace.x, gz: trace.z });
    const prev = cameFrom.get(key(trace.x, trace.z));
    if (!prev) break;
    trace = prev;
  }
  return rev.reverse();
}

/**
 * Checks if a target has Half Cover (+2 AC) from a nearby stone pillar.
 */
export function hasPillarHalfCover(target: GridPoint, props: DungeonProp[]): boolean {
  for (const p of props) {
    if (p.type !== 'pillar') continue;
    const dist = Math.hypot(p.gx - target.gx, p.gz - target.gz);
    if (dist <= 1.55) return true;
  }
  return false;
}

/**
 * Resolves a 5e-lite attack or heal ability with High Ground (+2 Hit), Half Cover (+2 AC),
 * Critical Hits, and Environmental Lightning-on-Water shock combos!
 */
export function resolveAbilityAction(options: {
  attacker: RuntimeCombatant;
  target: RuntimeCombatant;
  ability: BlueprintAbility;
  props: DungeonProp[];
  isTargetNearWater?: boolean;
}): AttackResolution {
  const { attacker, target, ability, props, isTargetNearWater = false } = options;

  if (ability.healDice) {
    const healAmount = rollDice(ability.healDice);
    return {
      attackerId: attacker.id,
      targetId: target.id,
      ability,
      roll: 20,
      totalToHit: 20,
      targetAc: target.ac,
      hit: true,
      isCrit: false,
      damage: 0,
      healAmount,
      highGroundBonus: false,
      halfCoverPenalty: false,
      waterShockBonus: 0,
      logText: `${attacker.name} casts ${ability.name} on ${target.name} (+${healAmount} HP)!`,
    };
  }

  const roll = rollD20();
  const isCrit = roll === 20;
  const highGroundBonus = (attacker.elevationFt || 0) > (target.elevationFt || 0);
  const halfCoverPenalty = hasPillarHalfCover(target, props);
  const totalToHit = roll + ability.attackBonus + (highGroundBonus ? 2 : 0);
  const effectiveAc = target.ac + (halfCoverPenalty ? 2 : 0);
  const hit = isCrit || (roll !== 1 && totalToHit >= effectiveAc);

  let damage = 0;
  let waterShockBonus = 0;
  if (hit) {
    damage = rollDice(ability.damageDice, isCrit) + (attacker.bonusBuffDamage || 0);
    if (ability.damageType === 'lightning' && isTargetNearWater) {
      waterShockBonus = rollDice('1d6');
      damage += waterShockBonus;
    }
  }

  const tags: string[] = [];
  if (highGroundBonus) tags.push('High Ground +2');
  if (halfCoverPenalty) tags.push('Half Cover');
  if (waterShockBonus > 0) tags.push(`Water Shock +${waterShockBonus}`);
  const tagStr = tags.length > 0 ? ` [${tags.join(', ')}]` : '';

  const logText = hit
    ? `${attacker.name} ${isCrit ? 'CRITS' : 'hits'} ${target.name} with ${ability.name} for ${damage} dmg!${tagStr}`
    : `${attacker.name} misses ${target.name} with ${ability.name} (${totalToHit} vs AC ${effectiveAc}).${tagStr}`;

  return {
    attackerId: attacker.id,
    targetId: target.id,
    ability,
    roll,
    totalToHit,
    targetAc: effectiveAc,
    hit,
    isCrit,
    damage,
    healAmount: 0,
    highGroundBonus,
    halfCoverPenalty,
    waterShockBonus,
    logText,
  };
}

/**
 * Initializes runtime combatants from a Dungeon3DBlueprint.
 */
export function createRuntimeCombatants(bp: Dungeon3DBlueprint): RuntimeCombatant[] {
  return bp.combatants.map((c) => ({
    ...c,
    hp: c.maxHp,
    alive: true,
    initiative: rollD20() + (c.initiativeBonus || 0),
    remainingMoveFt: c.speedFt,
    actionUsed: false,
    bonusBuffDamage: 0,
    cooldowns: {},
    alerted: c.team === 'hero',
  }));
}

/**
 * Autonomous Monster Tactical AI: picks movement path + best ability + target
 * based on monster role (melee, ranged/high-ground, boss).
 */
export function planMonsterTurn(options: {
  monster: RuntimeCombatant;
  allCombatants: RuntimeCombatant[];
  blueprint: Dungeon3DBlueprint;
  walls: WallSegment[];
  isDeepWater?: (gx: number, gz: number) => boolean;
}): {
  movePath: GridPoint[];
  targetId: string | null;
  ability: BlueprintAbility | null;
} {
  const { monster, allCombatants, blueprint, walls, isDeepWater } = options;
  const heroes = allCombatants.filter((c) => c.team === 'hero' && c.alive);
  if (heroes.length === 0) return { movePath: [], targetId: null, ability: null };

  // Pick closest living hero
  let bestHero = heroes[0];
  let bestDist = Infinity;
  for (const h of heroes) {
    const d = Math.hypot(h.gx - monster.gx, h.gz - monster.gz);
    if (d < bestDist) {
      bestDist = d;
      bestHero = h;
    }
  }

  const maxMoveSquares = Math.max(1, Math.floor(monster.speedFt / 5));

  // Choose preferred ability (off cooldown)
  const readyAbilities = monster.abilities.filter((a) => (monster.cooldowns[a.id] || 0) <= 0);
  const preferredAbility =
    monster.role === 'boss'
      ? readyAbilities.find((a) => a.aoeRadiusFt) || readyAbilities[0] || monster.abilities[0]
      : readyAbilities[0] || monster.abilities[0];

  const reachSquares = Math.max(1.5, (preferredAbility?.rangeFt || 5) / 5);

  // Ranged enemies hold elevated high ground if they already have LoS and range!
  if (monster.role === 'ranged') {
    const hasLos = !isGridSegmentBlockedByWalls(
      { gx: monster.gx, gz: monster.gz },
      { gx: bestHero.gx, gz: bestHero.gz },
      walls,
      blueprint.cellPx
    );
    if (hasLos && bestDist <= reachSquares) {
      return { movePath: [], targetId: bestHero.id, ability: preferredAbility };
    }
  }

  // Already in range & has LoS? Attack immediately!
  const alreadyInRange =
    bestDist <= reachSquares + 0.35 &&
    !isGridSegmentBlockedByWalls(
      { gx: monster.gx, gz: monster.gz },
      { gx: bestHero.gx, gz: bestHero.gz },
      walls,
      blueprint.cellPx
    );
  if (alreadyInRange) {
    return { movePath: [], targetId: bestHero.id, ability: preferredAbility };
  }

  // Otherwise A* pathfind toward the closest hero (stop 1 tile short for melee)
  const occupied = new Set<string>();
  for (const c of allCombatants) {
    if (c.alive && c.id !== monster.id) {
      occupied.add(`${Math.round(c.gx)},${Math.round(c.gz)}`);
    }
  }

  const fullPath = findGridPath({
    start: { gx: monster.gx, gz: monster.gz },
    goal: { gx: bestHero.gx, gz: bestHero.gz },
    gridW: blueprint.gridW,
    gridH: blueprint.gridH,
    cellPx: blueprint.cellPx,
    walls,
    platforms: blueprint.platforms,
    occupiedKeys: occupied,
    isDeepWater,
    maxSteps: 36,
  });

  // Trim final tile if it lands directly on the hero
  if (
    fullPath.length > 0 &&
    Math.hypot(
      fullPath[fullPath.length - 1].gx - bestHero.gx,
      fullPath[fullPath.length - 1].gz - bestHero.gz
    ) < 0.7
  ) {
    fullPath.pop();
  }

  const movePath = fullPath.slice(0, maxMoveSquares);
  const endPos =
    movePath.length > 0
      ? movePath[movePath.length - 1]
      : { gx: monster.gx, gz: monster.gz };

  const endDist = Math.hypot(endPos.gx - bestHero.gx, endPos.gz - bestHero.gz);
  const canAttackAfterMove =
    endDist <= reachSquares + 0.45 &&
    !isGridSegmentBlockedByWalls(endPos, { gx: bestHero.gx, gz: bestHero.gz }, walls, blueprint.cellPx);

  return {
    movePath,
    targetId: canAttackAfterMove ? bestHero.id : null,
    ability: canAttackAfterMove ? preferredAbility : null,
  };
}
