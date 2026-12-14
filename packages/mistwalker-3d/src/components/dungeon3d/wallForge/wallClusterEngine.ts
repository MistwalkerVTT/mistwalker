import { stripSimilarityPercent } from './wallStripSampler';
import type {
  ContactSheetBundle,
  ContactSheetSlot,
  WallStripSampleResult,
  WallStyleCluster,
} from './wallForgeTypes';

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#334155').replace('#', '');
  if (clean.length !== 6) return [51, 65, 85];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function colorSimilarityPercent(hexA: string, hexB: string): number {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const dist = Math.hypot(r1 - r2, g1 - g2, b1 - b2);
  return Math.max(0, Math.round((1 - dist / 441.67) * 100));
}

/**
 * Groups sampled room wall strips into visual Style Clusters using 128-bit perceptual dHash
 * plus dominant RGB proximity.
 * Example: a 6-wall hexagonal room with 1 hero skull doorway and 5 mossy stone walls
 * automatically groups into 2 clusters (Cluster A: 1 Hero wall, Cluster B: 5 Stone walls).
 */
export function clusterWallStrips(
  samples: WallStripSampleResult[],
  similarityThreshold = 78,
  maxClusters = 6
): WallStyleCluster[] {
  const clusters: Array<{
    rep: WallStripSampleResult;
    members: WallStripSampleResult[];
  }> = [];

  for (const sample of samples) {
    let bestCluster: (typeof clusters)[number] | null = null;
    let bestSim = -1;

    for (const c of clusters) {
      const hashSim =
        sample.stripHash && c.rep.stripHash
          ? stripSimilarityPercent(sample.stripHash, c.rep.stripHash)
          : 0;
      const colSim = colorSimilarityPercent(
        sample.metrics.dominantHex,
        c.rep.metrics.dominantHex
      );
      // Blend perceptual structure (75%) + palette tone (25%)
      const combined = sample.stripHash && c.rep.stripHash ? hashSim * 0.75 + colSim * 0.25 : colSim;

      if (combined >= similarityThreshold && combined > bestSim) {
        bestSim = combined;
        bestCluster = c;
      }
    }

    if (bestCluster) {
      bestCluster.members.push(sample);
      if (sample.metrics.usableScore > bestCluster.rep.metrics.usableScore) {
        bestCluster.rep = sample;
      }
    } else {
      clusters.push({ rep: sample, members: [sample] });
    }
  }

  // If a huge 100+ wall dungeon produced more than maxClusters, greedily merge the
  // two most visually similar clusters until we have at most maxClusters clean styles.
  while (clusters.length > Math.max(1, maxClusters)) {
    let mergeA = 0;
    let mergeB = 1;
    let highestSim = -1;
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const a = clusters[i].rep;
        const b = clusters[j].rep;
        const hSim =
          a.stripHash && b.stripHash ? stripSimilarityPercent(a.stripHash, b.stripHash) : 0;
        const cSim = colorSimilarityPercent(a.metrics.dominantHex, b.metrics.dominantHex);
        const sim = a.stripHash && b.stripHash ? hSim * 0.65 + cSim * 0.35 : cSim;
        if (sim > highestSim) {
          highestSim = sim;
          mergeA = i;
          mergeB = j;
        }
      }
    }
    const target = clusters[mergeA];
    const source = clusters[mergeB];
    target.members.push(...source.members);
    if (source.rep.metrics.usableScore > target.rep.metrics.usableScore) {
      target.rep = source.rep;
    }
    clusters.splice(mergeB, 1);
  }

  // Sort: unique/hero clusters first or largest clusters neatly labeled A, B, C...
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return clusters.map((c, idx) => {
    const slotLetter = letters[idx % letters.length];
    const avgScore = Math.round(
      c.members.reduce((sum, m) => sum + m.metrics.usableScore, 0) / Math.max(1, c.members.length)
    );
    const kindHint =
      c.members.length === 1 && c.rep.metrics.usableScore >= 70
        ? 'Hero Wall'
        : c.members.length > 1
          ? `Shared Style (${c.members.length} walls)`
          : 'Wall Style';
    return {
      clusterId: `cluster_${slotLetter.toLowerCase()}_${idx}`,
      slotLetter,
      label: `Cluster ${slotLetter} · ${kindHint}`,
      representativeWallId: c.rep.wallId,
      memberWallIds: c.members.map((m) => m.wallId),
      stripHash: c.rep.stripHash,
      stripDataUrl: c.rep.stripDataUrl,
      avgScore,
      dominantHex: c.rep.metrics.dominantHex,
      fallbackTier: c.rep.fallbackTier,
    };
  });
}

/**
 * Pure grid calculator for 2x2 or 2x3 Personal Gemini contact sheets (max 6 clusters per sheet).
 */
export function computeContactSheetGrid(count: number): { cols: number; rows: number } {
  const clamped = Math.max(1, Math.min(6, count));
  if (clamped === 1) return { cols: 1, rows: 1 };
  if (clamped === 2) return { cols: 2, rows: 1 };
  if (clamped <= 4) return { cols: 2, rows: 2 };
  return { cols: 3, rows: 2 };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Builds a single labeled 2x2 or 3x2 Contact Sheet PNG from up to 6 Style Clusters
 * plus a single unified Personal Gemini ($0) prompt to render all of them in one shot!
 */
export async function buildContactSheetFromClusters(
  clusters: WallStyleCluster[],
  materialLabel = 'Weathered Dungeon Stone'
): Promise<ContactSheetBundle> {
  const picked = clusters.slice(0, 6);
  const { cols, rows } = computeContactSheetGrid(picked.length);
  const cellW = 512;
  const cellH = 300;
  const headerH = 36;

  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const slots: ContactSheetSlot[] = [];

  for (let i = 0; i < picked.length; i++) {
    const cluster = picked[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x0 = col * cellW;
    const y0 = row * cellH;

    // Cell frame
    ctx.fillStyle = '#111827';
    ctx.fillRect(x0 + 4, y0 + 4, cellW - 8, cellH - 8);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 4, y0 + 4, cellW - 8, cellH - 8);

    // Header badge
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x0 + 5, y0 + 5, cellW - 10, headerH);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`WALL ${cluster.slotLetter}  (${cluster.memberWallIds.length} seg)`, x0 + 16, y0 + 29);

    if (cluster.stripDataUrl) {
      try {
        const img = await loadImage(cluster.stripDataUrl);
        const availW = cellW - 24;
        const availH = cellH - headerH - 24;
        const scale = Math.min(availW / Math.max(1, img.width), availH / Math.max(1, img.height));
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(
          img,
          x0 + (cellW - dw) / 2,
          y0 + headerH + 12 + (availH - dh) / 2,
          dw,
          dh
        );
      } catch {
        // leave swatch fallback
      }
    } else {
      ctx.fillStyle = cluster.dominantHex || '#334155';
      ctx.fillRect(x0 + 24, y0 + headerH + 28, cellW - 48, cellH - headerH - 56);
    }

    slots.push({
      slotIndex: i,
      slotLetter: cluster.slotLetter,
      clusterId: cluster.clusterId,
      label: cluster.label,
      memberWallIds: cluster.memberWallIds,
      col,
      row,
    });
  }

  const slotList = slots.map((s) => `Cell ${s.slotLetter}`).join(', ');
  const prompt = [
    `The attached image is a ${cols}x${rows} contact sheet of ${slots.length} cropped top-down 2D dungeon wall strips (${slotList}) in "${materialLabel}" style.`,
    `Generate a matching ${cols}x${rows} grid image where each cell reconstructs its corresponding strip as a sculpted 3D tabletop miniature terrain wall segment seen from a slight 3/4 front hero angle on a clean dark charcoal studio background.`,
    `Keep the EXACT ${cols}x${rows} grid layout with equal cell sizes and no overlapping elements between cells, no text labels, realistic PBR weathered stone/masonry textures, preserving every architectural feature (doorways, skulls, columns, cracks, moss, cobwebs) from each strip.`,
  ].join(' ');

  return {
    dataUrl: canvas.toDataURL('image/png'),
    cols,
    rows,
    slots,
    prompt,
  };
}

/**
 * Slices a pasted/uploaded Gemini contact-sheet render evenly into `cols * rows` individual
 * concept PNG data URLs matching each ContactSheetSlot.
 */
export async function sliceContactSheetImage(
  sheetDataUrl: string,
  cols: number,
  rows: number,
  slotCount: number
): Promise<string[]> {
  const img = await loadImage(sheetDataUrl);
  const cellW = Math.floor(img.width / Math.max(1, cols));
  const cellH = Math.floor(img.height / Math.max(1, rows));
  const insetX = Math.round(cellW * 0.02);
  const insetY = Math.round(cellH * 0.02);

  const slices: string[] = [];
  for (let i = 0; i < slotCount; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const sx = col * cellW + insetX;
    const sy = row * cellH + insetY;
    const sw = Math.max(32, cellW - insetX * 2);
    const sh = Math.max(32, cellH - insetY * 2);

    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      slices.push(c.toDataURL('image/png'));
    }
  }
  return slices;
}
