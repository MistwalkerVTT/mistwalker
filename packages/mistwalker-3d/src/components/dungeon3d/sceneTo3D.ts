import type { RoomAnnotation, SceneLike as Scene, WallSegment } from '../../contract';
import type { DungeonProp } from './props3d';
import { tileKey, type TileMaterialId } from './tileMapEngine';

export interface Converted3DScene {
  title: string;
  mapUrl?: string;
  gridW: number;
  gridH: number;
  cellPx: number;
  exactMapW: number;
  exactMapH: number;
  hasExplicitDims: boolean;
  gridOffsetX: number;
  gridOffsetY: number;
  tiles: Map<string, TileMaterialId>;
  walls: WallSegment[];
  props: DungeonProp[];
  tokenMarkers: Array<{
    id: string;
    name: string;
    gx: number;
    gz: number;
    sizeSquares: number;
    isPlayer: boolean;
    elevation: number;
  }>;
}

function pointInPercentPolygon(px: number, py: number, pts: number[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i];
    const yi = pts[i + 1];
    const xj = pts[j];
    const yj = pts[j + 1];
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pickTileMaterialForZone(zone: RoomAnnotation, idx: number): TileMaterialId {
  if (zone.isHazard || zone.type === 'hazard') {
    const ht = (zone.hazardType || '').toLowerCase();
    if (ht.includes('lava') || ht.includes('fire') || ht.includes('magma')) return 'lava';
    if (ht.includes('water') || ht.includes('acid') || ht.includes('flood')) return 'water';
    return 'lava';
  }
  const text = `${zone.label || ''} ${zone.roomName || ''}`.toLowerCase();
  if (text.includes('bridge') || text.includes('dock') || text.includes('tavern') || text.includes('hall')) {
    return 'wood';
  }
  if (text.includes('crypt') || text.includes('tomb') || text.includes('shrine') || text.includes('altar')) {
    return 'crypt';
  }
  return idx % 2 === 0 ? 'stone' : 'crypt';
}

/**
 * Automatically converts any MistWalker Scene (walls, doors, secret doors,
 * roomAnnotations/hazards, boardAnimatedFeatures, and tokens) into a 3D Dungeon.
 */
export function convertMistWalkerSceneTo3D(scene: Scene): Converted3DScene {
  const cellPx = Math.max(24, scene.gridSize || 64);
  const hasExplicitDims = Boolean(scene.mapWidth && scene.mapHeight);
  const exactMapW = scene.mapWidth || 1536;
  const exactMapH = scene.mapHeight || 1024;
  const gridW = Math.max(8, Math.round(exactMapW / cellPx));
  const gridH = Math.max(8, Math.round(exactMapH / cellPx));

  const tiles = new Map<string, TileMaterialId>();
  const props: DungeonProp[] = [];
  const zones = scene.roomAnnotations || [];

  // 1. Rasterize RoomAnnotations & Hazard zones into 3D floor tiles
  zones.forEach((zone, idx) => {
    const mat = pickTileMaterialForZone(zone, idx);
    const hasPoly = Array.isArray(zone.polygonPoints) && zone.polygonPoints.length >= 6;
    const b = zone.bounds;
    if (!hasPoly && (!b || b.width <= 0 || b.height <= 0)) return;

    for (let gx = 0; gx < gridW; gx++) {
      const pctX = ((gx + 0.5) / gridW) * 100;
      for (let gz = 0; gz < gridH; gz++) {
        const pctY = ((gz + 0.5) / gridH) * 100;
        const inside = hasPoly
          ? pointInPercentPolygon(pctX, pctY, zone.polygonPoints!)
          : pctX >= b.x && pctX <= b.x + b.width && pctY >= b.y && pctY <= b.y + b.height;
        if (inside) {
          tiles.set(tileKey(gx, gz), mat);
        }
      }
    }

    // Place a chest or pillar prop if zone label hints at it
    const label = (zone.label || '').toLowerCase();
    if (b && b.width > 0 && b.height > 0) {
      const cx = Math.max(0, Math.min(gridW - 1, Math.floor(((b.x + b.width / 2) / 100) * gridW)));
      const cz = Math.max(0, Math.min(gridH - 1, Math.floor(((b.y + b.height / 2) / 100) * gridH)));
      if (label.includes('treasure') || label.includes('vault') || label.includes('chest')) {
        props.push({ id: `zprop_${zone.id}`, type: 'chest', gx: cx, gz: cz });
      }
    }
  });

  // Fallback: if scene has no room zones, fill floor under the walls so it's playable
  if (tiles.size === 0) {
    for (let gx = 0; gx < gridW; gx++) {
      for (let gz = 0; gz < gridH; gz++) {
        tiles.set(tileKey(gx, gz), 'stone');
      }
    }
  }

  // 2. Convert boardAnimatedFeatures (torches, lava, water)
  // Note: 2D boardAnimatedFeatures store feat.x and feat.y as percentages (0..100),
  // or legacy pixel values if > 100.
  (scene.boardAnimatedFeatures || []).forEach((feat, idx) => {
    const rawX = Number(feat.x || 0);
    const rawY = Number(feat.y || 0);
    const gx = Math.max(
      0,
      Math.min(
        gridW - 1,
        Math.floor(rawX <= 100 && rawY <= 100 ? (rawX / 100) * gridW : rawX / cellPx)
      )
    );
    const gz = Math.max(
      0,
      Math.min(
        gridH - 1,
        Math.floor(rawX <= 100 && rawY <= 100 ? (rawY / 100) * gridH : rawY / cellPx)
      )
    );
    const fType = String(feat.type || '').toLowerCase();
    if (fType === 'torch' || fType === 'campfire' || fType === 'brazier') {
      props.push({ id: `ftorch_${feat.id || idx}`, type: 'torch', gx, gz });
    } else if (fType === 'portal' || fType === 'rune') {
      props.push({ id: `faltar_${feat.id || idx}`, type: 'altar', gx, gz });
    } else if (fType === 'lava' || fType === 'water') {
      const mat: TileMaterialId = fType === 'lava' ? 'lava' : 'water';
      tiles.set(tileKey(gx, gz), mat);
    }
  });

  // 3. Convert tokens to grid markers (2D stores top-left px; add half token size for true center)
  const tokenMarkers = (scene.tokens || []).map((t) => {
    const sizeSquares = Math.max(1, Math.round(t.size || 1));
    const halfPx = (sizeSquares * cellPx) / 2;
    return {
      id: t.id,
      name: t.name,
      gx: Math.max(0, Math.min(gridW - 1, Math.floor(((t.x || 0) + halfPx) / cellPx))),
      gz: Math.max(0, Math.min(gridH - 1, Math.floor(((t.y || 0) + halfPx) / cellPx))),
      sizeSquares,
      isPlayer: Boolean(t.isPlayer || t.category === 'character'),
      elevation: Number(t.elevation || 0),
    };
  });

  return {
    title: scene.sceneTitle || 'Imported Scene',
    mapUrl: scene.mapUrl || undefined,
    gridW,
    gridH,
    cellPx,
    exactMapW,
    exactMapH,
    hasExplicitDims,
    gridOffsetX: scene.gridOffsetX || 0,
    gridOffsetY: scene.gridOffsetY || 0,
    tiles,
    walls: (scene.walls || []).map((w) => ({ ...w })),
    props,
    tokenMarkers,
  };
}
