/**
 * Self-contained 2D visibility raycasting and polygon union utilities for @mistwalker/3d.
 * Keeps the 3D fog-of-war engine independent of Mistwalker 3.0's internal src/lib/* modules.
 */
import polygonClipping, { MultiPolygon, Polygon, Ring } from 'polygon-clipping';
import type { WallSegment } from '../../../contract';

export interface VisionSource {
  id: string;
  x: number;
  y: number;
  radiusPx: number;
  angleDegrees?: number;
  directionDegrees?: number;
  color?: string;
  dimRadiusPx?: number;
}

export interface RayHit {
  x: number;
  y: number;
  angle: number;
  distance: number;
}

export interface VisibilityPolygon {
  sourceId: string;
  points: number[]; // [x0, y0, x1, y1, ...]
  center: { x: number; y: number };
  radius: number;
}

function getWallEndpoints(wall: WallSegment): { p1: { x: number; y: number }; p2: { x: number; y: number } } | null {
  if (wall.p1 && wall.p2) return { p1: wall.p1, p2: wall.p2 };
  if (typeof wall.x1 === 'number' && typeof wall.y1 === 'number' && typeof wall.x2 === 'number' && typeof wall.y2 === 'number') {
    return { p1: { x: wall.x1, y: wall.y1 }, p2: { x: wall.x2, y: wall.y2 } };
  }
  if (Array.isArray(wall.points) && wall.points.length >= 4) {
    return {
      p1: { x: wall.points[0], y: wall.points[1] },
      p2: { x: wall.points[wall.points.length - 2], y: wall.points[wall.points.length - 1] },
    };
  }
  return null;
}

export function isWallOccluding(wall: WallSegment): boolean {
  const wt = wall.wallType || wall.type;
  if (wt === 'door' || wt === 'secret_door') {
    return wall.doorState !== 'open' && !wall.isOpen;
  }
  return true;
}

export function distanceBetween(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isPointInPolygon(px: number, py: number, poly: number[]): boolean {
  const len = poly.length;
  if (len < 6) return false;

  let minX = poly[0], maxX = poly[0], minY = poly[1], maxY = poly[1];
  for (let i = 2; i < len; i += 2) {
    const x = poly[i];
    const y = poly[i + 1];
    if (x < minX) minX = x;
    else if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    else if (y > maxY) maxY = y;
  }
  if (px < minX || px > maxX || py < minY || py > maxY) return false;

  let inside = false;
  for (let i = 0, j = len - 2; i < len; j = i, i += 2) {
    const xi = poly[i], yi = poly[i + 1];
    const xj = poly[j], yj = poly[j + 1];
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distanceToSegment(
  px: number,
  py: number,
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): number {
  const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
  if (l2 === 0) return distanceBetween(px, py, p1.x, p1.y);
  let t = ((px - p1.x) * (p2.x - p1.x) + (py - p1.y) * (p2.y - p1.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distanceBetween(px, py, p1.x + t * (p2.x - p1.x), p1.y + t * (p2.y - p1.y));
}

function getRaySegmentIntersection(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  maxDistance: number,
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): { x: number; y: number; t: number } | null {
  const v1x = cx - p1.x;
  const v1y = cy - p1.y;
  const v2x = p2.x - p1.x;
  const v2y = p2.y - p1.y;
  const v3x = -dy;
  const v3y = dx;

  const dot = v2x * v3x + v2y * v3y;
  if (Math.abs(dot) < 0.000001) return null;

  const t1 = (v2x * v1y - v2y * v1x) / dot;
  const t2 = (v1x * v3x + v1y * v3y) / dot;

  const wallLen = Math.hypot(v2x, v2y) || 1;
  const t2Tol = Math.max(0.015, 2.0 / wallLen);
  if (t1 >= 0 && t1 <= maxDistance && t2 >= -t2Tol && t2 <= 1 + t2Tol) {
    return { x: cx + t1 * dx, y: cy + t1 * dy, t: t1 };
  }
  return null;
}

export function isLineOfSightBlocked(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  walls: WallSegment[]
): boolean {
  const dx1 = p2.x - p1.x;
  const dy1 = p2.y - p1.y;

  for (const wall of walls) {
    if (!isWallOccluding(wall)) continue;
    const pts = getWallEndpoints(wall);
    if (!pts) continue;

    const dx2 = pts.p2.x - pts.p1.x;
    const dy2 = pts.p2.y - pts.p1.y;
    const det = dx1 * dy2 - dy1 * dx2;
    const wallLen = Math.hypot(dx2, dy2) || 1;
    const uTol = Math.max(0.02, 2.5 / wallLen);

    if (Math.abs(det) < 1e-7) {
      const cross = (pts.p1.x - p1.x) * dy1 - (pts.p1.y - p1.y) * dx1;
      if (Math.abs(cross) < 1.0) {
        const denom = dx1 * dx1 + dy1 * dy1 || 1;
        const t0 = ((pts.p1.x - p1.x) * dx1 + (pts.p1.y - p1.y) * dy1) / denom;
        const t1 = ((pts.p2.x - p1.x) * dx1 + (pts.p2.y - p1.y) * dy1) / denom;
        if (Math.max(t0, t1) > 0.01 && Math.min(t0, t1) < 0.99) return true;
      }
      continue;
    }

    const t = ((pts.p1.x - p1.x) * dy2 - (pts.p1.y - p1.y) * dx2) / det;
    const u = ((pts.p1.x - p1.x) * dy1 - (pts.p1.y - p1.y) * dx1) / det;

    if (t > 0.005 && t < 0.995 && u >= -uTol && u <= 1 + uTol) {
      return true;
    }
  }

  return false;
}

function normalizeAngle(angle: number): number {
  while (angle <= -Math.PI) angle += Math.PI * 2;
  while (angle > Math.PI) angle -= Math.PI * 2;
  return angle;
}

const visibilityCacheByWalls = new WeakMap<WallSegment[], Map<string, VisibilityPolygon>>();
const emptyWallsVisibilityCache = new Map<string, VisibilityPolygon>();

function getWallsDoorSignature(walls: WallSegment[]): string {
  let sig = `${walls.length}:`;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.wallType === 'door' || w.wallType === 'secret_door') {
      sig += `${w.id}=${w.doorState || 'closed'},`;
    }
  }
  return sig;
}

export function computeVisibilityPolygon(
  source: VisionSource,
  walls: WallSegment[],
  mapBounds?: { width: number; height: number }
): VisibilityPolygon {
  const { x: cx, y: cy, radiusPx: maxRadius } = source;
  const coneAngleDeg = source.angleDegrees !== undefined ? source.angleDegrees : 360;
  const dirAngleDeg = source.directionDegrees !== undefined ? source.directionDegrees : 0;
  const isOmnidirectional = coneAngleDeg >= 360;

  let wallCacheMap: Map<string, VisibilityPolygon>;
  if (walls && walls.length > 0) {
    let existing = visibilityCacheByWalls.get(walls);
    if (!existing) {
      existing = new Map<string, VisibilityPolygon>();
      visibilityCacheByWalls.set(walls, existing);
    }
    wallCacheMap = existing;
  } else {
    wallCacheMap = emptyWallsVisibilityCache;
  }

  const doorSig = walls && walls.length > 0 ? getWallsDoorSignature(walls) : '0';
  const cacheKey = `${source.id}|${Math.round(cx * 2)}|${Math.round(cy * 2)}|${Math.round(maxRadius)}|${coneAngleDeg}|${dirAngleDeg}|${Math.round(mapBounds?.width || 0)}x${Math.round(mapBounds?.height || 0)}|${doorSig}`;
  const cachedPoly = wallCacheMap.get(cacheKey);
  if (cachedPoly) return cachedPoly;

  const dirAngleRad = (dirAngleDeg * Math.PI) / 180;
  const halfConeRad = ((coneAngleDeg / 2) * Math.PI) / 180;

  const margin = maxRadius + 12;
  const bbMinX = cx - margin;
  const bbMaxX = cx + margin;
  const bbMinY = cy - margin;
  const bbMaxY = cy + margin;

  const processedWalls: Array<{ p1: { x: number; y: number }; p2: { x: number; y: number } }> = [];
  for (const wall of walls) {
    if (!isWallOccluding(wall)) continue;
    const pts = getWallEndpoints(wall);
    if (!pts) continue;
    const wMinX = pts.p1.x < pts.p2.x ? pts.p1.x : pts.p2.x;
    const wMaxX = pts.p1.x > pts.p2.x ? pts.p1.x : pts.p2.x;
    if (wMaxX < bbMinX || wMinX > bbMaxX) continue;
    const wMinY = pts.p1.y < pts.p2.y ? pts.p1.y : pts.p2.y;
    const wMaxY = pts.p1.y > pts.p2.y ? pts.p1.y : pts.p2.y;
    if (wMaxY < bbMinY || wMinY > bbMaxY) continue;
    if (distanceToSegment(cx, cy, pts.p1, pts.p2) <= margin) {
      processedWalls.push({ p1: { ...pts.p1 }, p2: { ...pts.p2 } });
    }
  }

  if (processedWalls.length === 0) {
    const points: number[] = [];
    const steps = isOmnidirectional ? 36 : Math.max(16, Math.round((coneAngleDeg / 360) * 36));
    const minAngle = isOmnidirectional ? -Math.PI : dirAngleRad - halfConeRad;
    const maxAngle = isOmnidirectional ? Math.PI : dirAngleRad + halfConeRad;
    const angleStep = (maxAngle - minAngle) / steps;

    if (!isOmnidirectional) points.push(cx, cy);
    for (let i = 0; i <= steps; i++) {
      const a = minAngle + i * angleStep;
      let px = cx + Math.cos(a) * maxRadius;
      let py = cy + Math.sin(a) * maxRadius;
      if (mapBounds) {
        if (px < 0) px = 0;
        else if (px > mapBounds.width) px = mapBounds.width;
        if (py < 0) py = 0;
        else if (py > mapBounds.height) py = mapBounds.height;
      }
      points.push(px, py);
    }
    const fastResult: VisibilityPolygon = { sourceId: source.id, points, center: { x: cx, y: cy }, radius: maxRadius };
    if (wallCacheMap.size > 500) wallCacheMap.clear();
    wallCacheMap.set(cacheKey, fastResult);
    return fastResult;
  }

  const SNAP_TOL = 5.0;
  for (let i = 0; i < processedWalls.length; i++) {
    for (let j = i + 1; j < processedWalls.length; j++) {
      const w1 = processedWalls[i];
      const w2 = processedWalls[j];
      if (distanceBetween(w1.p1.x, w1.p1.y, w2.p1.x, w2.p1.y) <= SNAP_TOL) { w2.p1.x = w1.p1.x; w2.p1.y = w1.p1.y; }
      if (distanceBetween(w1.p1.x, w1.p1.y, w2.p2.x, w2.p2.y) <= SNAP_TOL) { w2.p2.x = w1.p1.x; w2.p2.y = w1.p1.y; }
      if (distanceBetween(w1.p2.x, w1.p2.y, w2.p1.x, w2.p1.y) <= SNAP_TOL) { w2.p1.x = w1.p2.x; w2.p1.y = w1.p2.y; }
      if (distanceBetween(w1.p2.x, w1.p2.y, w2.p2.x, w2.p2.y) <= SNAP_TOL) { w2.p2.x = w1.p2.x; w2.p2.y = w1.p2.y; }
    }
  }

  const angleSet = new Set<number>();
  const circleSteps = isOmnidirectional ? 48 : Math.max(16, Math.round((coneAngleDeg / 360) * 48));
  const minAngle = isOmnidirectional ? -Math.PI : dirAngleRad - halfConeRad;
  const maxAngle = isOmnidirectional ? Math.PI : dirAngleRad + halfConeRad;
  const angleStep = (maxAngle - minAngle) / circleSteps;

  for (let i = 0; i <= circleSteps; i++) {
    angleSet.add(normalizeAngle(minAngle + i * angleStep));
  }

  const eps = 0.0001;
  for (const wall of processedWalls) {
    const midX = (wall.p1.x + wall.p2.x) / 2;
    const midY = (wall.p1.y + wall.p2.y) / 2;
    if (distanceBetween(cx, cy, midX, midY) <= maxRadius) {
      angleSet.add(normalizeAngle(Math.atan2(midY - cy, midX - cx)));
    }
    for (const pt of [wall.p1, wall.p2]) {
      if (distanceBetween(cx, cy, pt.x, pt.y) <= maxRadius + 2) {
        const rawAngle = Math.atan2(pt.y - cy, pt.x - cx);
        const diff = normalizeAngle(rawAngle - dirAngleRad);
        if (isOmnidirectional || Math.abs(diff) <= halfConeRad + 0.01) {
          angleSet.add(normalizeAngle(rawAngle));
          angleSet.add(normalizeAngle(rawAngle - eps));
          angleSet.add(normalizeAngle(rawAngle + eps));
        }
      }
    }
  }

  const angles = Array.from(angleSet).sort((a, b) => {
    if (!isOmnidirectional) {
      return normalizeAngle(a - minAngle) - normalizeAngle(b - minAngle);
    }
    return a - b;
  });

  const hits: RayHit[] = [];
  for (const angle of angles) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let closestT = maxRadius;
    let hitX = cx + dx * maxRadius;
    let hitY = cy + dy * maxRadius;
    let hitOccludingWall = false;

    if (mapBounds) {
      if (dx > 0) {
        const t = (mapBounds.width - cx) / dx;
        if (t > 0 && t < closestT) { closestT = t; hitX = mapBounds.width; hitY = cy + dy * t; }
      } else if (dx < 0) {
        const t = (0 - cx) / dx;
        if (t > 0 && t < closestT) { closestT = t; hitX = 0; hitY = cy + dy * t; }
      }
      if (dy > 0) {
        const t = (mapBounds.height - cy) / dy;
        if (t > 0 && t < closestT) { closestT = t; hitX = cx + dx * t; hitY = mapBounds.height; }
      } else if (dy < 0) {
        const t = (0 - cy) / dy;
        if (t > 0 && t < closestT) { closestT = t; hitX = cx + dx * t; hitY = 0; }
      }
    }

    for (const wall of processedWalls) {
      const hit = getRaySegmentIntersection(cx, cy, dx, dy, closestT, wall.p1, wall.p2);
      if (hit && hit.t < closestT) {
        closestT = hit.t;
        hitX = hit.x;
        hitY = hit.y;
        hitOccludingWall = true;
      }
    }

    if (hitOccludingWall && closestT > 1) {
      const buffer = Math.min(0.75, closestT * 0.005);
      hitX = cx + dx * (closestT - buffer);
      hitY = cy + dy * (closestT - buffer);
    }

    hits.push({ x: hitX, y: hitY, angle, distance: closestT });
  }

  const points: number[] = [];
  if (!isOmnidirectional) points.push(cx, cy);
  for (const h of hits) points.push(h.x, h.y);

  const result: VisibilityPolygon = { sourceId: source.id, points, center: { x: cx, y: cy }, radius: maxRadius };
  if (wallCacheMap.size > 500) wallCacheMap.clear();
  wallCacheMap.set(cacheKey, result);
  return result;
}

function flatToRing(flat: number[]): Ring {
  const ring: Ring = [];
  for (let i = 0; i < flat.length; i += 2) {
    ring.push([flat[i], flat[i + 1]]);
  }
  if (ring.length > 0) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring;
}

function ringToFlat(ring: Ring): number[] {
  const flat: number[] = [];
  for (const [x, y] of ring) flat.push(x, y);
  return flat;
}

export function unionFlatPolygons(flatPolys: number[][]): number[][] {
  if (!flatPolys || flatPolys.length === 0) return [];
  if (flatPolys.length === 1) return [flatPolys[0]];

  const validGeoms: Polygon[] = [];
  for (const flat of flatPolys) {
    if (flat.length >= 6) {
      const ring = flatToRing(flat);
      if (ring.length >= 4) validGeoms.push([ring]);
    }
  }
  if (validGeoms.length === 0) return [];
  if (validGeoms.length === 1) return [flatPolys[0]];

  try {
    const unioned: MultiPolygon = polygonClipping.union(validGeoms[0], ...validGeoms.slice(1));
    const resultFlats: number[][] = [];
    for (const poly of unioned) {
      for (const ring of poly) {
        if (ring.length >= 3) resultFlats.push(ringToFlat(ring));
      }
    }
    return resultFlats.length > 0 ? resultFlats : flatPolys;
  } catch (err) {
    console.warn('[geometry3d] unionFlatPolygons error, falling back:', err);
    return flatPolys;
  }
}
