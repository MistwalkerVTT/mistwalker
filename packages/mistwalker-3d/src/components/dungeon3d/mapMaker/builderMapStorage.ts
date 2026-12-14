import type { ForgedWall3DAsset, WallSegment } from '../../../contract';
import type { DungeonProp } from '../props3d';
import type { MapFrameStyle, PrototypeBiomeId } from '../prototypeV2/biomeBackdropV2';
import type { StandeeStyle3D } from '../mini3dLoader';
import type { TileMaterialId } from '../tileMapEngine';
import type { WaterSurfaceMode } from '../waterPlane3D';
import { sanitizeForgedWallForPersistence } from '../wallForge/wallForgePersistence';
import type { SceneEffectsConfig } from './mapMakerLayers';

const AUTOSAVE_STORAGE_KEY = 'mw3d_builder_autosave_v1';

export interface SavedMiniTransform {
  gridX: number;
  gridZ: number;
  yOffset: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  visible?: boolean;
}

export interface SavedBuilderMapFile {
  format: 'mistwalker-3d-map';
  version: 1;
  savedAt: number;
  sceneTitle: string;
  mapUrl?: string | null;
  gridW: number;
  gridH: number;
  cellPx: number;
  tiles: Array<[string, TileMaterialId]>;
  manualWalls: WallSegment[];
  forgedWalls: Record<string, ForgedWall3DAsset>;
  propsList: DungeonProp[];
  waterMode: WaterSurfaceMode;
  waterLevel: number;
  defaultWallMaterial: string;
  defaultDoorMaterial: string;
  floorMode?: 'tiles' | 'map_relief';
  reliefScale?: number;
  wallMaterialOverrides?: Record<string, string>;
  protoBiome?: PrototypeBiomeId;
  protoFrameStyle?: MapFrameStyle;
  effectsConfig?: Partial<SceneEffectsConfig>;
  standeeStyle?: StandeeStyle3D;
  miniTransforms?: Record<string, SavedMiniTransform>;
}

export function serializeBuilderMap(input: Omit<SavedBuilderMapFile, 'format' | 'version' | 'savedAt'>): SavedBuilderMapFile {
  const cleanForged: Record<string, ForgedWall3DAsset> = {};
  for (const [k, v] of Object.entries(input.forgedWalls || {})) {
    cleanForged[k] = sanitizeForgedWallForPersistence(v);
  }
  return {
    format: 'mistwalker-3d-map',
    version: 1,
    savedAt: Date.now(),
    ...input,
    forgedWalls: cleanForged,
  };
}

export function parseBuilderMapJson(raw: string): SavedBuilderMapFile | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SavedBuilderMapFile>;
    if (
      !parsed ||
      parsed.format !== 'mistwalker-3d-map' ||
      typeof parsed.gridW !== 'number' ||
      typeof parsed.gridH !== 'number'
    ) {
      return null;
    }
    return {
      format: 'mistwalker-3d-map',
      version: 1,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      sceneTitle: String(parsed.sceneTitle || 'Imported 3D Map'),
      mapUrl: parsed.mapUrl ?? null,
      gridW: Math.max(8, Math.min(200, Math.round(parsed.gridW))),
      gridH: Math.max(8, Math.min(200, Math.round(parsed.gridH))),
      cellPx: Math.max(24, Math.min(256, Math.round(parsed.cellPx || 64))),
      tiles: Array.isArray(parsed.tiles) ? parsed.tiles : [],
      manualWalls: Array.isArray(parsed.manualWalls) ? parsed.manualWalls : [],
      forgedWalls:
        parsed.forgedWalls && typeof parsed.forgedWalls === 'object' ? parsed.forgedWalls : {},
      propsList: Array.isArray(parsed.propsList) ? parsed.propsList : [],
      waterMode: parsed.waterMode || 'off',
      waterLevel: typeof parsed.waterLevel === 'number' ? parsed.waterLevel : 0.21,
      defaultWallMaterial: String(parsed.defaultWallMaterial || 'ashlar_stone'),
      defaultDoorMaterial: String(parsed.defaultDoorMaterial || 'door_oak'),
      floorMode:
        parsed.floorMode === 'tiles' || parsed.floorMode === 'map_relief'
          ? parsed.floorMode
          : undefined,
      reliefScale: typeof parsed.reliefScale === 'number' ? parsed.reliefScale : undefined,
      wallMaterialOverrides:
        parsed.wallMaterialOverrides && typeof parsed.wallMaterialOverrides === 'object'
          ? { ...parsed.wallMaterialOverrides }
          : undefined,
      protoBiome: typeof parsed.protoBiome === 'string' ? (parsed.protoBiome as PrototypeBiomeId) : undefined,
      protoFrameStyle:
        typeof parsed.protoFrameStyle === 'string'
          ? (parsed.protoFrameStyle as MapFrameStyle)
          : undefined,
      effectsConfig:
        parsed.effectsConfig && typeof parsed.effectsConfig === 'object'
          ? { ...parsed.effectsConfig }
          : undefined,
      standeeStyle:
        typeof parsed.standeeStyle === 'string'
          ? (parsed.standeeStyle as StandeeStyle3D)
          : undefined,
      miniTransforms:
        parsed.miniTransforms && typeof parsed.miniTransforms === 'object'
          ? { ...parsed.miniTransforms }
          : undefined,
    };
  } catch {
    return null;
  }
}

export function saveBuilderAutosaveDraft(file: SavedBuilderMapFile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(file));
  } catch {
    // ignore storage quota errors
  }
}

export function loadBuilderAutosaveDraft(): SavedBuilderMapFile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (!raw) return null;
    return parseBuilderMapJson(raw);
  } catch {
    return null;
  }
}

export function slugifyBuilderMapName(sceneTitle: string): string {
  return (
    sceneTitle
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'mistwalker_3d_map'
  );
}

export async function saveBuilderMapToServer(
  apiBase: string,
  file: SavedBuilderMapFile,
  slug?: string
): Promise<{ ok: boolean; fileName?: string; slug?: string; error?: string }> {
  try {
    const res = await fetch(`${apiBase}/builder-maps/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug || slugifyBuilderMapName(file.sceneTitle), map: file }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return { ok: true, fileName: data.fileName, slug: data.slug };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function loadBuilderMapFromServer(
  apiBase: string,
  slug: string
): Promise<SavedBuilderMapFile | null> {
  try {
    const clean = slugifyBuilderMapName(slug);
    const res = await fetch(`${apiBase}/builder-maps/${encodeURIComponent(clean)}`);
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.ok || !data?.map) return null;
    return parseBuilderMapJson(JSON.stringify(data.map));
  } catch {
    return null;
  }
}

export function downloadBuilderMapFile(file: SavedBuilderMapFile): void {
  const slug = slugifyBuilderMapName(file.sceneTitle);
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.mw3d.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
