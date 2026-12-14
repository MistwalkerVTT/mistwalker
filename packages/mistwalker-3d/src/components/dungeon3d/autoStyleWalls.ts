import type { RoomAnnotation, WallSegment } from '../../contract';
import { normalizeWallSegment } from './wallExtruder';

function classifyRgb(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Very dark rock / obsidian / cavern
  if (lum < 0.2) {
    return r > b + 20 ? 'obsidian' : 'cavern_rock';
  }
  // Foliage / hedge / moss
  if (g > r + 10 && g > b + 10 && sat > 0.16) {
    return lum > 0.35 ? 'hedge' : 'mossy_brick';
  }
  // Warm brown / wood / timber & plaster
  if (r > g && g > b && sat > 0.18) {
    if (r > 165 && g > 115 && b < 110) return 'sandstone';
    return 'timber_plaster';
  }
  // Cool / dark slate -> crypt marble
  if (b > r + 8 && lum < 0.42) {
    return 'crypt_marble';
  }
  return 'ashlar_stone';
}

function hintFromZoneText(text: string, isDoor: boolean): string | null {
  const t = text.toLowerCase();
  if (!t.trim()) return null;
  if (t.includes('moon') || t.includes('vecna') || t.includes('eve of ruin') || t.includes('evernight')) {
    return isDoor ? 'door_bone_moon' : 'moonstone_slate';
  }
  if (t.includes('prison') || t.includes('cell') || t.includes('jail') || t.includes('dungeon')) {
    return isDoor ? 'door_portcullis' : 'ashlar_stone';
  }
  if (t.includes('vault') || t.includes('bank') || t.includes('treasury')) {
    return isDoor ? 'door_iron' : 'iron_plate';
  }
  if (t.includes('temple') || t.includes('sanctum') || t.includes('altar') || t.includes('shrine')) {
    return isDoor ? 'door_gold' : 'crypt_marble';
  }
  if (t.includes('crypt') || t.includes('tomb') || t.includes('catacomb')) {
    return isDoor ? 'door_stone' : 'crypt_marble';
  }
  if (t.includes('tavern') || t.includes('study') || t.includes('guild') || t.includes('inn') || t.includes('parlor') || t.includes('dining')) {
    return isDoor ? 'door_oak' : 'timber_plaster';
  }
  if (t.includes('cave') || t.includes('cavern') || t.includes('grotto')) {
    return isDoor ? 'door_oak' : 'cavern_rock';
  }
  return null;
}

/**
 * Automatically detects the best-fitting 3D material for each WallSegment
 * by sampling pixels along the segment from the battlemap image + checking
 * nearby RoomAnnotation labels and sceneTitle.
 */
export function autoDetectWallMaterials(
  walls: WallSegment[],
  options: {
    img?: HTMLImageElement | null;
    mapWidth: number;
    mapHeight: number;
    zones?: RoomAnnotation[];
    sceneTitle?: string;
    overwriteExisting?: boolean;
  }
): WallSegment[] {
  const { img, mapWidth, mapHeight, zones = [], sceneTitle = '', overwriteExisting = false } = options;

  let pxData: Uint8ClampedArray | null = null;
  const sampleW = 256;
  const sampleH = 256;

  if (img && img.width > 0 && img.height > 0) {
    try {
      const c = document.createElement('canvas');
      c.width = sampleW;
      c.height = sampleH;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, sampleW, sampleH);
        pxData = ctx.getImageData(0, 0, sampleW, sampleH).data;
      }
    } catch {
      pxData = null;
    }
  }

  return walls.map((raw) => {
    if (!overwriteExisting && raw.materialId) return raw;
    const norm = normalizeWallSegment(raw);
    if (!norm) return raw;

    const isDoor = norm.wallType === 'door' || norm.wallType === 'secret_door';
    const midX = (norm.x1 + norm.x2) / 2;
    const midY = (norm.y1 + norm.y2) / 2;
    const pctX = (midX / Math.max(1, mapWidth)) * 100;
    const pctY = (midY / Math.max(1, mapHeight)) * 100;

    // 1. Check nearby RoomAnnotation bounds for semantic hints
    let zoneHint: string | null = null;
    for (const z of zones) {
      const b = z.bounds;
      if (!b) continue;
      if (pctX >= b.x - 4 && pctX <= b.x + b.width + 4 && pctY >= b.y - 4 && pctY <= b.y + b.height + 4) {
        zoneHint = hintFromZoneText(`${z.label || ''} ${z.roomName || ''}`, isDoor);
        if (zoneHint) break;
      }
    }

    const isVecnaMoonScene = /moon|vecna|eve of ruin|evernight/i.test(sceneTitle);

    if (isDoor) {
      if (norm.wallType === 'secret_door') {
        return { ...raw, materialId: isVecnaMoonScene ? 'moonstone_slate' : 'door_stone' };
      }
      return {
        ...raw,
        materialId:
          zoneHint ||
          hintFromZoneText(sceneTitle, true) ||
          (isVecnaMoonScene ? 'door_bone_moon' : 'door_oak'),
      };
    }

    if (zoneHint && !isVecnaMoonScene) {
      return { ...raw, materialId: zoneHint };
    }

    // 2. Sample map pixels along + slightly perpendicular to the wall segment
    if (pxData) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;

      const dx = norm.x2 - norm.x1;
      const dy = norm.y2 - norm.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 6;
      const ny = (dx / len) * 6;

      for (let s = 0; s <= 4; s++) {
        const t = s / 4;
        const bx = norm.x1 + dx * t;
        const by = norm.y1 + dy * t;

        for (const offset of [-1, 0, 1]) {
          const sx = Math.max(0, Math.min(sampleW - 1, Math.round(((bx + nx * offset) / Math.max(1, mapWidth)) * (sampleW - 1))));
          const sy = Math.max(0, Math.min(sampleH - 1, Math.round(((by + ny * offset) / Math.max(1, mapHeight)) * (sampleH - 1))));
          const idx = (sy * sampleW + sx) * 4;
          rSum += pxData[idx];
          gSum += pxData[idx + 1];
          bSum += pxData[idx + 2];
          count++;
        }
      }

      if (count > 0) {
        const avgR = rSum / count;
        const avgG = gSum / count;
        const avgB = bSum / count;
        if (isVecnaMoonScene) {
          // Detect glowing crimson/magenta chamber, cyan lunar pool, or rocky canyon entrance
          if (avgR > avgG + 18 && avgR > avgB) return { ...raw, materialId: 'crimson_sanctum' };
          if (avgB > avgR + 18 && avgG > 110) return { ...raw, materialId: 'lunar_rune' };
          if (avgR > avgB + 15 && avgG > avgB + 8 && avgR > 95) return { ...raw, materialId: 'canyon_cliff' };
          return { ...raw, materialId: 'moonstone_slate' };
        }
        const detected = classifyRgb(avgR, avgG, avgB);
        return { ...raw, materialId: detected };
      }
    }

    return { ...raw, materialId: hintFromZoneText(sceneTitle, false) || 'ashlar_stone' };
  });
}
