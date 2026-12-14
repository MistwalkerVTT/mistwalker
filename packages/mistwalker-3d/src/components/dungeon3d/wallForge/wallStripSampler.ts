import type { ForgedWall3DAsset, RoomAnnotation, WallSegment } from '../../../contract';
import { normalizeWallSegment } from '../wallExtruder';
import type {
  SampledBox2D,
  StripQualityMetrics,
  WallFallbackTier,
  WallLine2D,
  WallStripSampleResult,
} from './wallForgeTypes';

export interface WallStripSamplerOptions {
  /** Loaded battlemap image (or canvas) in natural pixel space. */
  sourceImage: HTMLImageElement | HTMLCanvasElement | null;
  /** Logical battlemap width (px) matching wall segment coordinates. */
  mapWidth: number;
  /** Logical battlemap height (px) matching wall segment coordinates. */
  mapHeight: number;
  /** Grid square size in pixels (used for proportional wall thickness & ray range). */
  gridSize: number;
  /** All walls in the scene (for Tier 3 opposite-wall ray-cast and Tier 4 sibling wall lookup). */
  allWalls?: WallSegment[];
  /** Room annotations for Tier 4 room-scoped sibling wall lookup. */
  zones?: RoomAnnotation[];
  /** Override sampling strip depth in pixels (default: ~0.95 * gridSize). */
  stripDepthPx?: number;
  /** Optional user override for which side of the line to prefer (+1 or -1). */
  preferredSide?: 1 | -1;
  /** Minimum composite usable score (0..100) to accept a sampled strip. Default 42. */
  minUsableScore?: number;
  /** Minimum non-void pixel fraction (0..1) to accept a sampled strip. Default 0.35. */
  minNonVoidRatio?: number;
}

const VOID_LUMA_THRESHOLD = 16;

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Pure pixel quality evaluator.
 * Measures non-void coverage, luminance variance (rejects flat solid colors),
 * and local Sobel-like edge energy (detects stone/masonry/brick detail).
 */
export function analyzePixelQuality(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): StripQualityMetrics {
  const totalPixels = Math.max(1, width * height);
  let nonVoidCount = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let lumaSum = 0;
  let lumaSqSum = 0;

  const lumaBuf = new Float32Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const a = rgba[idx + 3];
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    lumaBuf[i] = luma;

    if (a > 24 && luma > VOID_LUMA_THRESHOLD) {
      nonVoidCount++;
      rSum += r;
      gSum += g;
      bSum += b;
      lumaSum += luma;
      lumaSqSum += luma * luma;
    }
  }

  const nonVoidRatio = nonVoidCount / totalPixels;
  const meanLuma = nonVoidCount > 0 ? lumaSum / nonVoidCount : 0;
  const variance =
    nonVoidCount > 0 ? Math.max(0, lumaSqSum / nonVoidCount - meanLuma * meanLuma) : 0;
  const luminanceStdDev = Math.sqrt(variance);

  // Measure horizontal + vertical edge energy across non-void pixels
  let edgeSum = 0;
  let edgeSamples = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (lumaBuf[i] <= VOID_LUMA_THRESHOLD) continue;
      const gx = Math.abs(lumaBuf[i + 1] - lumaBuf[i - 1]);
      const gy = Math.abs(lumaBuf[i + width] - lumaBuf[i - width]);
      edgeSum += gx + gy;
      edgeSamples++;
    }
  }
  const edgeEnergy = edgeSamples > 0 ? edgeSum / edgeSamples : 0;

  // Weighted composite score 0..100:
  // - Coverage (0..45 pts): rewards >= 65% non-void pixels
  // - Variance (0..30 pts): rewards stdDev >= 28 (textured masonry vs flat color)
  // - Edge energy (0..25 pts): rewards detailed stone/cracks/trim
  const coveragePts = Math.min(45, (nonVoidRatio / 0.7) * 45);
  const variancePts = Math.min(30, (luminanceStdDev / 32) * 30);
  const edgePts = Math.min(25, (edgeEnergy / 26) * 25);
  const usableScore = Math.round(
    nonVoidRatio < 0.08 ? 0 : Math.min(100, coveragePts + variancePts + edgePts)
  );

  const dominantHex =
    nonVoidCount > 0
      ? rgbToHex(rSum / nonVoidCount, gSum / nonVoidCount, bSum / nonVoidCount)
      : '#1c1917';

  return {
    nonVoidRatio: Number(nonVoidRatio.toFixed(3)),
    luminanceStdDev: Number(luminanceStdDev.toFixed(2)),
    edgeEnergy: Number(edgeEnergy.toFixed(2)),
    usableScore,
    dominantHex,
  };
}

/**
 * Picks an aspect ratio hint for Nano Banana Pro based on wall length vs standard wall height.
 */
export function pickAspectRatioHint(
  wallLengthPx: number,
  gridSize: number
): '16:9' | '4:3' | '1:1' | '21:9' {
  const squares = wallLengthPx / Math.max(24, gridSize);
  if (squares >= 5.5) return '21:9';
  if (squares >= 2.6) return '16:9';
  if (squares >= 1.5) return '4:3';
  return '1:1';
}

/**
 * Pure 2D ray-vs-segment intersection.
 * Ray starts at (ox, oy) in unit direction (dx, dy) with max length maxDist.
 * Returns distance t along ray if hit, or null.
 */
export function raySegmentIntersection(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  maxDist: number
): number | null {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 6 && t <= maxDist && u >= 0 && u <= 1) {
    return t;
  }
  return null;
}

/**
 * Computes a 128-bit perceptual horizontal difference hash (16x8 grid -> 32 hex chars)
 * from raw RGBA pixels. Used to detect visually matching walls across a room/dungeon
 * and cache Nano Banana Pro concept renders without re-billing.
 */
export function computeStripDHash(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): string {
  const cols = 17; // 16 horizontal comparisons per row
  const rows = 8;
  const grid = new Float32Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    const sy = Math.min(height - 1, Math.floor(((r + 0.5) / rows) * height));
    for (let c = 0; c < cols; c++) {
      const sx = Math.min(width - 1, Math.floor(((c + 0.5) / cols) * width));
      const idx = (sy * width + sx) * 4;
      grid[r * cols + c] = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    }
  }

  let hex = '';
  let nibble = 0;
  let bitCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const bit = grid[r * cols + c] > grid[r * cols + c + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      bitCount++;
      if (bitCount === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bitCount = 0;
      }
    }
  }
  return hex;
}

/**
 * Returns visual similarity percentage (0..100) between two 32-char perceptual dHashes.
 */
export function stripSimilarityPercent(hashA?: string, hashB?: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0;
  const totalBits = hashA.length * 4;
  let diffBits = 0;
  for (let i = 0; i < hashA.length; i++) {
    const a = parseInt(hashA[i], 16);
    const b = parseInt(hashB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) return 0;
    let x = a ^ b;
    while (x) {
      diffBits += x & 1;
      x >>= 1;
    }
  }
  return Math.round(((totalBits - diffBits) / totalBits) * 100);
}

/**
 * Checks whether a newly sampled wall strip closely matches an already-forged wall
 * in the current scene, enabling instant 0-credit reuse before calling Nano Banana Pro.
 */
export function findSimilarForgedWall(
  stripHash: string | undefined,
  existingForgedWalls: Record<string, ForgedWall3DAsset>,
  excludeWallId?: string,
  minSimilarity = 80
): { asset: ForgedWall3DAsset; similarity: number } | null {
  if (!stripHash) return null;
  let best: { asset: ForgedWall3DAsset; similarity: number } | null = null;
  for (const [id, asset] of Object.entries(existingForgedWalls || {})) {
    if (id === excludeWallId || !asset.stripHash) continue;
    if (!asset.glbUrl && !asset.reliefTextureUrl) continue;
    const sim = stripSimilarityPercent(stripHash, asset.stripHash);
    if (sim >= minSimilarity && (!best || sim > best.similarity)) {
      best = { asset, similarity: sim };
    }
  }
  return best;
}

interface ExtractedStripCanvas {
  dataUrl: string;
  width: number;
  height: number;
  metrics: StripQualityMetrics;
  stripHash: string;
  box: SampledBox2D;
}

/**
 * Extracts an oriented rectangular strip from `sourceImage` centered at `box`.
 * The output canvas is always horizontally aligned with the wall axis.
 */
function extractOrientedStrip(
  sourceImage: HTMLImageElement | HTMLCanvasElement,
  mapWidth: number,
  mapHeight: number,
  box: SampledBox2D
): ExtractedStripCanvas | null {
  const imgW =
    sourceImage instanceof HTMLImageElement
      ? sourceImage.naturalWidth || sourceImage.width
      : sourceImage.width;
  const imgH =
    sourceImage instanceof HTMLImageElement
      ? sourceImage.naturalHeight || sourceImage.height
      : sourceImage.height;
  if (imgW <= 0 || imgH <= 0) return null;

  const scaleX = imgW / Math.max(1, mapWidth);
  const scaleY = imgH / Math.max(1, mapHeight);

  // Target output resolution (high enough for Nano Banana Pro detail, capped to keep payload crisp & fast)
  const rawW = Math.max(64, Math.round(box.width * scaleX));
  const rawH = Math.max(48, Math.round(box.depth * scaleY));
  const maxOutW = 1024;
  const downscale = rawW > maxOutW ? maxOutW / rawW : 1;
  const outW = Math.max(64, Math.round(rawW * downscale));
  const outH = Math.max(48, Math.round(rawH * downscale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, outW, outH);

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.scale(downscale * scaleX, downscale * scaleY);
  ctx.rotate(-box.angleRad);
  ctx.translate(-box.cx, -box.cy);
  ctx.drawImage(sourceImage, 0, 0, mapWidth, mapHeight);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, outW, outH);
  const metrics = analyzePixelQuality(imgData.data, outW, outH);
  const stripHash = computeStripDHash(imgData.data, outW, outH);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: outW,
    height: outH,
    metrics,
    stripHash,
    box,
  };
}

/**
 * Helper to build a SampledBox2D offset to one side of a wall segment.
 * `side` = -1 samples on the left/top normal (-ny, +nx); +1 samples on (+ny, -nx).
 */
function buildWallSideBox(
  wall: WallLine2D,
  depthPx: number,
  side: 1 | -1,
  outwardBias = 0.42
): SampledBox2D {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const len = Math.max(12, Math.hypot(dx, dy));
  const angleRad = Math.atan2(dy, dx);
  // Perpendicular unit normal
  const nx = (-dy / len) * side;
  const ny = (dx / len) * side;

  const midX = (wall.x1 + wall.x2) / 2;
  const midY = (wall.y1 + wall.y2) / 2;
  const offset = depthPx * outwardBias;

  return {
    cx: midX + nx * offset,
    cy: midY + ny * offset,
    width: len,
    depth: depthPx,
    angleRad,
  };
}

function pointInsideZone(px: number, py: number, mapW: number, mapH: number, z: RoomAnnotation): boolean {
  const pctX = (px / Math.max(1, mapW)) * 100;
  const pctY = (py / Math.max(1, mapH)) * 100;
  const b = z.bounds;
  if (!b) return false;
  return pctX >= b.x - 3 && pctX <= b.x + b.width + 3 && pctY >= b.y - 3 && pctY <= b.y + b.height + 3;
}

/**
 * Core 2D Wall Strip Sampler + 6-Tier Missing-Pixel & Void Fallback Engine.
 *
 * Tier 0: Direct pixels on preferred side of drawn wall line.
 * Tier 1: Flip normal side (picks masonry side over void/floor automatically).
 * Tier 2: Adaptive thickness expansion (1.6x, 2.6x, 4.0x) to reach masonry past shadow/black edge.
 * Tier 3: Opposite wall across the room via perpendicular ray-cast (generates matching companion wall).
 * Tier 4: Nearest sibling wall in the same room/zone (or nearby radius).
 * Tier 5: Adjacent room floor palette & texture patch (synthesizes matching dungeon wall).
 * Tier 6: Pure biome/material style preset fallback (when no map pixels exist at all).
 */
export function sampleWallStripWithFallbacks(
  wall: WallLine2D,
  options: WallStripSamplerOptions
): WallStripSampleResult {
  const {
    sourceImage,
    mapWidth,
    mapHeight,
    gridSize,
    allWalls = [],
    zones = [],
    stripDepthPx = Math.max(36, Math.round(gridSize * 1.05)),
    preferredSide = -1,
    minUsableScore = 42,
    minNonVoidRatio = 0.35,
  } = options;

  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const wallLengthPx = Math.max(12, Math.hypot(dx, dy));
  const aspectRatioHint = pickAspectRatioHint(wallLengthPx, gridSize);

  const isUsable = (m: StripQualityMetrics) =>
    m.usableScore >= minUsableScore && m.nonVoidRatio >= minNonVoidRatio;

  // Tier 6 immediate exit if no battlemap image is loaded
  if (!sourceImage) {
    return {
      wallId: wall.id,
      stripDataUrl: null,
      stripWidth: 0,
      stripHeight: 0,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 6,
      fallbackReason: 'Tier 6 (Style Preset): No battlemap image loaded — generating from scene material & biome.',
      isSyntheticReference: true,
      facingSign: preferredSide === -1 ? 1 : -1,
      metrics: {
        nonVoidRatio: 0,
        luminanceStdDev: 0,
        edgeEnergy: 0,
        usableScore: 0,
        dominantHex: '#334155',
      },
      sampledBox: null,
    };
  }

  const otherSide: 1 | -1 = preferredSide === -1 ? 1 : -1;

  // -------------------------------------------------------------------------
  // TIER 0 & TIER 1: Sample both sides of the drawn wall line
  // -------------------------------------------------------------------------
  const primaryStrip = extractOrientedStrip(
    sourceImage,
    mapWidth,
    mapHeight,
    buildWallSideBox(wall, stripDepthPx, preferredSide, 0.42)
  );
  const flippedStrip = extractOrientedStrip(
    sourceImage,
    mapWidth,
    mapHeight,
    buildWallSideBox(wall, stripDepthPx, otherSide, 0.42)
  );

  // If primary is strong and at least as detailed as the flipped side (within a small margin), use Tier 0
  if (
    primaryStrip &&
    isUsable(primaryStrip.metrics) &&
    (!flippedStrip ||
      primaryStrip.metrics.usableScore >= flippedStrip.metrics.usableScore - 10)
  ) {
    return {
      wallId: wall.id,
      stripDataUrl: primaryStrip.dataUrl,
      stripWidth: primaryStrip.width,
      stripHeight: primaryStrip.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 0,
      fallbackReason: `Tier 0 (Direct Wall Pixels): Sampled wall masonry directly (${Math.round(primaryStrip.metrics.nonVoidRatio * 100)}% coverage, score ${primaryStrip.metrics.usableScore}/100).`,
      isSyntheticReference: false,
      facingSign: otherSide,
      metrics: primaryStrip.metrics,
      stripHash: primaryStrip.stripHash,
      sampledBox: primaryStrip.box,
    };
  }

  // Tier 1: Opposite side of the drawn line holds the masonry
  if (flippedStrip && isUsable(flippedStrip.metrics)) {
    return {
      wallId: wall.id,
      stripDataUrl: flippedStrip.dataUrl,
      stripWidth: flippedStrip.width,
      stripHeight: flippedStrip.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 1,
      fallbackReason: `Tier 1 (Flipped Side): Primary side was sparse/void; automatically sampled opposite side of line (score ${flippedStrip.metrics.usableScore}/100).`,
      isSyntheticReference: false,
      facingSign: preferredSide,
      metrics: flippedStrip.metrics,
      stripHash: flippedStrip.stripHash,
      sampledBox: flippedStrip.box,
    };
  }

  // -------------------------------------------------------------------------
  // TIER 2: Adaptive thickness expansion (1.6x, 2.6x, 4.0x) on both sides
  // -------------------------------------------------------------------------
  const expansionMultipliers = [1.6, 2.6, 4.0];
  let bestExpanded: { strip: ExtractedStripCanvas; side: 1 | -1; mult: number } | null = null;
  for (const mult of expansionMultipliers) {
    for (const side of [preferredSide, otherSide] as Array<1 | -1>) {
      const box = buildWallSideBox(wall, stripDepthPx * mult, side, 0.52);
      const candidate = extractOrientedStrip(sourceImage, mapWidth, mapHeight, box);
      if (candidate && isUsable(candidate.metrics)) {
        if (!bestExpanded || candidate.metrics.usableScore > bestExpanded.strip.metrics.usableScore) {
          bestExpanded = { strip: candidate, side, mult };
        }
      }
    }
    if (bestExpanded) break;
  }

  if (bestExpanded) {
    return {
      wallId: wall.id,
      stripDataUrl: bestExpanded.strip.dataUrl,
      stripWidth: bestExpanded.strip.width,
      stripHeight: bestExpanded.strip.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 2,
      fallbackReason: `Tier 2 (Expanded Band ${bestExpanded.mult}x): Wall border was thin/dark; expanded sampling band outward to capture masonry (score ${bestExpanded.strip.metrics.usableScore}/100).`,
      isSyntheticReference: false,
      facingSign: bestExpanded.side === 1 ? -1 : 1,
      metrics: bestExpanded.strip.metrics,
      stripHash: bestExpanded.strip.stripHash,
      sampledBox: bestExpanded.strip.box,
    };
  }

  // Normalize sibling walls once for Tiers 3 & 4
  const normalizedOthers: WallLine2D[] = allWalls
    .map((w) => normalizeWallSegment(w))
    .filter((w): w is NonNullable<typeof w> => Boolean(w && w.id !== wall.id))
    .map((w) => ({ id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, wallType: w.wallType }));

  // -------------------------------------------------------------------------
  // TIER 3: Opposite wall across the room (perpendicular ray-cast)
  // -------------------------------------------------------------------------
  const midX = (wall.x1 + wall.x2) / 2;
  const midY = (wall.y1 + wall.y2) / 2;
  const maxRayDist = Math.max(gridSize * 12, 480);

  let bestOppositeHit: {
    strip: ExtractedStripCanvas;
    dist: number;
    hitX: number;
    hitY: number;
    rayDirSide: 1 | -1;
  } | null = null;

  for (const side of [otherSide, preferredSide] as Array<1 | -1>) {
    const rdx = (-dy / wallLengthPx) * side;
    const rdy = (dx / wallLengthPx) * side;

    let closestWall: { target: WallLine2D; t: number } | null = null;
    for (const candidateWall of normalizedOthers) {
      const t = raySegmentIntersection(
        midX,
        midY,
        rdx,
        rdy,
        candidateWall.x1,
        candidateWall.y1,
        candidateWall.x2,
        candidateWall.y2,
        maxRayDist
      );
      if (t !== null && (!closestWall || t < closestWall.t)) {
        closestWall = { target: candidateWall, t };
      }
    }

    if (closestWall) {
      for (const targetSide of [-1, 1] as Array<1 | -1>) {
        const oppStrip = extractOrientedStrip(
          sourceImage,
          mapWidth,
          mapHeight,
          buildWallSideBox(closestWall.target, stripDepthPx, targetSide, 0.42)
        );
        if (oppStrip && isUsable(oppStrip.metrics)) {
          if (
            !bestOppositeHit ||
            oppStrip.metrics.usableScore > bestOppositeHit.strip.metrics.usableScore
          ) {
            bestOppositeHit = {
              strip: oppStrip,
              dist: closestWall.t,
              hitX: midX + rdx * closestWall.t,
              hitY: midY + rdy * closestWall.t,
              rayDirSide: side,
            };
          }
        }
      }
    }
  }

  if (bestOppositeHit) {
    return {
      wallId: wall.id,
      stripDataUrl: bestOppositeHit.strip.dataUrl,
      stripWidth: bestOppositeHit.strip.width,
      stripHeight: bestOppositeHit.strip.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 3,
      fallbackReason: `Tier 3 (Opposite Wall Across Room): Drawn wall had no usable pixels; ray-cast ${Math.round(bestOppositeHit.dist / Math.max(1, gridSize))} squares across to sample facing wall (score ${bestOppositeHit.strip.metrics.usableScore}/100) and synthesize a matching companion wall.`,
      isSyntheticReference: true,
      facingSign: bestOppositeHit.rayDirSide,
      metrics: bestOppositeHit.strip.metrics,
      stripHash: bestOppositeHit.strip.stripHash,
      sampledBox: bestOppositeHit.strip.box,
      rayCastLine: {
        x1: midX,
        y1: midY,
        x2: bestOppositeHit.hitX,
        y2: bestOppositeHit.hitY,
      },
    };
  }

  // -------------------------------------------------------------------------
  // TIER 4: Nearest sibling wall in same room/zone (or within radius)
  // -------------------------------------------------------------------------
  const matchingZone = zones.find((z) => pointInsideZone(midX, midY, mapWidth, mapHeight, z));
  const scoredSiblings = normalizedOthers
    .map((sw) => {
      const smx = (sw.x1 + sw.x2) / 2;
      const smy = (sw.y1 + sw.y2) / 2;
      const dist = Math.hypot(smx - midX, smy - midY);
      const sameZone = matchingZone ? pointInsideZone(smx, smy, mapWidth, mapHeight, matchingZone) : false;
      return { sw, dist, sameZone };
    })
    .filter((entry) => entry.sameZone || entry.dist <= maxRayDist * 1.25)
    .sort((a, b) => (a.sameZone === b.sameZone ? a.dist - b.dist : a.sameZone ? -1 : 1))
    .slice(0, 6);

  let bestSibling: ExtractedStripCanvas | null = null;
  for (const { sw } of scoredSiblings) {
    for (const side of [-1, 1] as Array<1 | -1>) {
      const sStrip = extractOrientedStrip(
        sourceImage,
        mapWidth,
        mapHeight,
        buildWallSideBox(sw, stripDepthPx, side, 0.42)
      );
      if (sStrip && isUsable(sStrip.metrics)) {
        if (!bestSibling || sStrip.metrics.usableScore > bestSibling.metrics.usableScore) {
          bestSibling = sStrip;
        }
      }
    }
  }

  if (bestSibling) {
    return {
      wallId: wall.id,
      stripDataUrl: bestSibling.dataUrl,
      stripWidth: bestSibling.width,
      stripHeight: bestSibling.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 4,
      fallbackReason: `Tier 4 (Sibling Wall in Room): Sampled highest-detail nearby wall in the same room/area (score ${bestSibling.metrics.usableScore}/100) to generate a style-matched wall.`,
      isSyntheticReference: true,
      facingSign: otherSide,
      metrics: bestSibling.metrics,
      stripHash: bestSibling.stripHash,
      sampledBox: bestSibling.box,
    };
  }

  // -------------------------------------------------------------------------
  // TIER 5: Room floor palette + texture synthesis
  // -------------------------------------------------------------------------
  let bestFloor: { strip: ExtractedStripCanvas; side: 1 | -1 } | null = null;
  const floorOffsets = [1.3, 2.2, 3.2];
  for (const mult of floorOffsets) {
    for (const side of [otherSide, preferredSide] as Array<1 | -1>) {
      const floorBox = buildWallSideBox(wall, stripDepthPx * 1.4, side, mult);
      const candidate = extractOrientedStrip(sourceImage, mapWidth, mapHeight, floorBox);
      if (candidate && candidate.metrics.nonVoidRatio >= 0.25 && candidate.metrics.usableScore >= 24) {
        if (!bestFloor || candidate.metrics.usableScore > bestFloor.strip.metrics.usableScore) {
          bestFloor = { strip: candidate, side };
        }
      }
    }
    if (bestFloor) break;
  }

  if (bestFloor) {
    return {
      wallId: wall.id,
      stripDataUrl: bestFloor.strip.dataUrl,
      stripWidth: bestFloor.strip.width,
      stripHeight: bestFloor.strip.height,
      aspectRatioHint,
      wallLengthPx,
      fallbackTier: 5,
      fallbackReason: `Tier 5 (Room Floor Palette): No wall art pixels found nearby; sampled adjacent floor (${bestFloor.strip.metrics.dominantHex}) so Nano Banana Pro synthesizes a matching wall.`,
      isSyntheticReference: true,
      facingSign: bestFloor.side,
      metrics: bestFloor.strip.metrics,
      stripHash: bestFloor.strip.stripHash,
      sampledBox: bestFloor.strip.box,
    };
  }

  // -------------------------------------------------------------------------
  // TIER 6: Pure biome/material preset fallback
  // -------------------------------------------------------------------------
  const fallbackMetrics = primaryStrip?.metrics ||
    flippedStrip?.metrics || {
      nonVoidRatio: 0,
      luminanceStdDev: 0,
      edgeEnergy: 0,
      usableScore: 0,
      dominantHex: '#334155',
    };

  return {
    wallId: wall.id,
    stripDataUrl: primaryStrip?.dataUrl || flippedStrip?.dataUrl || null,
    stripWidth: primaryStrip?.width || 0,
    stripHeight: primaryStrip?.height || 0,
    aspectRatioHint,
    wallLengthPx,
    fallbackTier: 6,
    fallbackReason:
      'Tier 6 (Style Preset Fallback): Region is entirely black/void; Nano Banana Pro will synthesize a wall from the active scene material and biome.',
    isSyntheticReference: true,
    facingSign: otherSide,
    metrics: fallbackMetrics,
    sampledBox: primaryStrip?.box || null,
  };
}
