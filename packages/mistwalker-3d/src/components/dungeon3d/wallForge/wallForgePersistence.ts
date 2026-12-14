import type { ForgedWall3DAsset, WallSegment } from '../../../contract';
import { normalizeWallSegment } from '../wallExtruder';

const DRAFT_STORAGE_PREFIX = 'mw3d_forged_walls_v1_';

/**
 * Strips ephemeral cache-busting query params (`?t=...`) so persisted scene3d JSON stays clean.
 */
export function stripCacheBuster(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/[?&]t=\d+/g, '').replace(/\?$/, '');
}

/**
 * Produces a compact, Firestore-safe copy of a ForgedWall3DAsset (never stores base64 blobs).
 */
export function sanitizeForgedWallForPersistence(asset: ForgedWall3DAsset): ForgedWall3DAsset {
  const isDataUrl = (u?: string) => Boolean(u && /^data:/i.test(u));
  return {
    ...asset,
    glbUrl: isDataUrl(asset.glbUrl) ? undefined : stripCacheBuster(asset.glbUrl),
    reliefTextureUrl: isDataUrl(asset.reliefTextureUrl)
      ? undefined
      : stripCacheBuster(asset.reliefTextureUrl),
    conceptImageUrl: isDataUrl(asset.conceptImageUrl)
      ? undefined
      : stripCacheBuster(asset.conceptImageUrl),
    sourceStripUrl: isDataUrl(asset.sourceStripUrl)
      ? undefined
      : stripCacheBuster(asset.sourceStripUrl),
  };
}

export interface ReconcileForgedWallsResult {
  /** Active forged wall map keyed by current 2D WallSegment.id. */
  active: Record<string, ForgedWall3DAsset>;
  /** Number of forged walls automatically rebound to a redrawn 2D wall via geometryAnchor. */
  reboundCount: number;
  /** IDs of forged walls whose 2D wall was moved significantly (> 1.5 grid squares) or deleted. */
  staleWallIds: string[];
}

function normalizedAngleDiffRad(a: number, b: number): number {
  let diff = Math.abs(a - b) % Math.PI;
  if (diff > Math.PI / 2) diff = Math.PI - diff;
  return diff;
}

/**
 * Dual-key anchoring: reconciles saved `forgedWalls` against the latest 2D `walls`.
 * 1. Exact `wall.id` match wins immediately.
 * 2. If a forged entry's `wallId` was deleted/redrawn in 2D, scans unmatched 2D walls for a
 *    segment whose midpoint is within `0.55 * gridSize` and angle within `15°` of `geometryAnchor`,
 *    auto-rebinding the forged 3D wall without re-forging or spending credits.
 */
export function reconcileForgedWallsWith2D(
  forgedWalls: Record<string, ForgedWall3DAsset>,
  currentWalls: WallSegment[],
  gridSize = 64
): ReconcileForgedWallsResult {
  const normWalls = currentWalls
    .map((w) => normalizeWallSegment(w))
    .filter((w): w is NonNullable<typeof w> => Boolean(w));

  const wallById = new Map(normWalls.map((w) => [w.id, w]));
  const active: Record<string, ForgedWall3DAsset> = {};
  const claimedWallIds = new Set<string>();
  const orphaned: ForgedWall3DAsset[] = [];
  const staleWallIds: string[] = [];

  // Pass 1: exact wallId matches
  for (const [key, rawAsset] of Object.entries(forgedWalls || {})) {
    const wallId = rawAsset.wallId || key;
    const matched = wallById.get(wallId);
    if (matched) {
      active[wallId] = rawAsset;
      claimedWallIds.add(wallId);

      // Detect if the 2D wall was dragged far away from its original anchor
      if (rawAsset.geometryAnchor) {
        const a = rawAsset.geometryAnchor;
        const oldMidX = (a.x1 + a.x2) / 2;
        const oldMidY = (a.y1 + a.y2) / 2;
        const newMidX = (matched.x1 + matched.x2) / 2;
        const newMidY = (matched.y1 + matched.y2) / 2;
        if (Math.hypot(newMidX - oldMidX, newMidY - oldMidY) > Math.max(48, gridSize * 1.5)) {
          staleWallIds.push(wallId);
        }
      }
    } else {
      orphaned.push(rawAsset);
    }
  }

  // Pass 2: geometryAnchor auto-rebind for walls redrawn in 2D
  let reboundCount = 0;
  const maxMidDist = Math.max(24, gridSize * 0.55);
  const maxAngleRad = (15 * Math.PI) / 180;

  for (const orphan of orphaned) {
    const anchor = orphan.geometryAnchor;
    if (!anchor) continue;

    const aMidX = (anchor.x1 + anchor.x2) / 2;
    const aMidY = (anchor.y1 + anchor.y2) / 2;
    const aAngle = Math.atan2(anchor.y2 - anchor.y1, anchor.x2 - anchor.x1);
    const aLen = Math.max(12, Math.hypot(anchor.x2 - anchor.x1, anchor.y2 - anchor.y1));

    let bestWall: (typeof normWalls)[number] | null = null;
    let bestScore = Infinity;

    for (const candidate of normWalls) {
      if (claimedWallIds.has(candidate.id)) continue;
      const cMidX = (candidate.x1 + candidate.x2) / 2;
      const cMidY = (candidate.y1 + candidate.y2) / 2;
      const midDist = Math.hypot(cMidX - aMidX, cMidY - aMidY);
      if (midDist > maxMidDist) continue;

      const cAngle = Math.atan2(candidate.y2 - candidate.y1, candidate.x2 - candidate.x1);
      if (normalizedAngleDiffRad(aAngle, cAngle) > maxAngleRad) continue;

      const cLen = Math.max(12, Math.hypot(candidate.x2 - candidate.x1, candidate.y2 - candidate.y1));
      const lenRatio = Math.max(cLen / aLen, aLen / cLen);
      if (lenRatio > 1.65) continue;

      if (midDist < bestScore) {
        bestScore = midDist;
        bestWall = candidate;
      }
    }

    if (bestWall) {
      claimedWallIds.add(bestWall.id);
      active[bestWall.id] = {
        ...orphan,
        wallId: bestWall.id,
        geometryAnchor: {
          x1: bestWall.x1,
          y1: bestWall.y1,
          x2: bestWall.x2,
          y2: bestWall.y2,
        },
      };
      reboundCount++;
    }
  }

  return { active, reboundCount, staleWallIds };
}

/**
 * Crash-safe localStorage mirror for unsaved 3D forged walls per scene.
 */
export function saveForgedWallsDraft(
  sceneId: string | undefined,
  forgedWalls: Record<string, ForgedWall3DAsset>
): void {
  if (!sceneId || typeof window === 'undefined') return;
  try {
    const clean: Record<string, ForgedWall3DAsset> = {};
    for (const [k, v] of Object.entries(forgedWalls)) {
      clean[k] = sanitizeForgedWallForPersistence(v);
    }
    window.localStorage.setItem(
      `${DRAFT_STORAGE_PREFIX}${sceneId}`,
      JSON.stringify({ updatedAt: Date.now(), forgedWalls: clean })
    );
  } catch {
    // ignore quota errors
  }
}

/**
 * Merges persisted `scene3d.forgedWalls` with any newer localStorage draft entries.
 */
export function mergeForgedWallsWithDraft(
  sceneId: string | undefined,
  scene3dForgedWalls?: Record<string, ForgedWall3DAsset>
): Record<string, ForgedWall3DAsset> {
  const merged: Record<string, ForgedWall3DAsset> = { ...(scene3dForgedWalls || {}) };
  if (!sceneId || typeof window === 'undefined') return merged;

  try {
    const raw = window.localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${sceneId}`);
    if (!raw) return merged;
    const parsed = JSON.parse(raw) as { forgedWalls?: Record<string, ForgedWall3DAsset> };
    if (!parsed?.forgedWalls) return merged;

    for (const [wallId, draftAsset] of Object.entries(parsed.forgedWalls)) {
      const existing = merged[wallId];
      if (!existing || (draftAsset.createdAt || 0) > (existing.createdAt || 0)) {
        merged[wallId] = draftAsset;
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return merged;
}
