import React, { Suspense, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  applyVisualPresetToScene,
  createGrimdarkComposer,
  VISUAL_PRESETS,
  type GrimdarkComposerHandle,
  type VisualPresetId,
} from './grimdarkPostProcessing';
import { applyGrimdarkSurfaceShader } from './grimdarkShaders';
import {
  applyDungeonIBL,
  createDungeonAtmosphere,
  createDungeonGroundMist,
  type DungeonAtmosphereHandle,
  type DungeonGroundMistHandle,
} from './atmosphere3D';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Database,
  DoorOpen,
  Eraser,
  Eye,
  EyeOff,
  Flame,
  Grid,
  Hammer,
  Hand,
  HelpCircle,
  KeyRound,
  Layers,
  Loader2,
  Mountain,
  MousePointer,
  Paintbrush,
  Palette,
  Pencil,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Wand2,
  Waves,
  X,
} from 'lucide-react';
import {
  StandaloneRuler3D,
  SpellAoePreview3D,
  inferAoeShapeFromAsset,
  countTokensInAoe3D,
} from './tacticalOverlays3D';
import { use3DUndoRedo } from './use3DUndoRedo';
import {
  isMonsterToken,
  parseSpeedFt,
  type CampaignMode,
  type ForgedWall3DAsset,
  type MapPingLike,
  type PerformanceModeTier,
  type RoomAnnotation,
  type Scene3DPlatform,
  type Scene3DState,
  type SceneToken,
  type SpellAssetLike as Jb2aAssetDefinition,
  type TargetingActionLike,
  type VisionConfig,
  type VttEffectLike as VttEffectInstance,
  type WallSegment,
  type WallType,
  type WaterSurfaceModeLike,
} from '../../contract';
import { unionFlatPolygons } from './utils/geometry3d';
import {
  attachFogToTerrainMaterial,
  attachWorldFogToObject3D,
  computeFovPolygonsFor3D,
  computeVisionSourcesFor3D,
  createFogMistMesh,
  FogMaskRenderer,
  isPointCurrentlyVisible,
  isPointExplored,
  isWallExplored,
  type FogQueryState,
  type FogRevealCircle,
  type SharedWorldFogUniforms,
} from './fogOfWar3D';
const LazyWallForgeStudioModal = React.lazy(() =>
  import('./wallForge/WallForgeStudioModal').then((m) => ({ default: m.WallForgeStudioModal }))
);
const LazyMapMakerLayersPanel = React.lazy(() =>
  import('./mapMaker/MapMakerLayersPanel').then((m) => ({ default: m.MapMakerLayersPanel }))
);
const LazyAssetDatabaseDrawer = React.lazy(() =>
  import('./mapMaker/AssetDatabaseDrawer').then((m) => ({ default: m.AssetDatabaseDrawer }))
);

const EMPTY_ROOM_ANNOTATIONS: RoomAnnotation[] = [];
const EMPTY_ANIMATED_FEATURES: any[] = [];
const EMPTY_EFFECTS: any[] = [];
const EMPTY_REVEALS: FogRevealCircle[] = [];
const EMPTY_POLYGON_REVEALS: number[][] = [];
const EMPTY_TOKENS: SceneToken[] = [];
const EMPTY_MAP_PINGS: MapPingLike[] = [];
import {
  buildAlignedForgedWallInstance,
  buildCornerPillarsForWalls,
  buildReliefWallInstance,
  loadForgedWallTemplate,
} from './wallForge/forgedWallMeshLoader';
import {
  mergeForgedWallsWithDraft,
  reconcileForgedWallsWith2D,
  sanitizeForgedWallForPersistence,
  saveForgedWallsDraft,
} from './wallForge/wallForgePersistence';
import {
  createDefaultMapMakerLayers,
  isLayerInteractive,
  type MapMakerLayersState,
} from './mapMaker/mapMakerLayers';
import type { AssetDatabaseCategory } from './mapMaker/assetDatabase';
import {
  buildExtrudedWalls,
  getBaseStoneWallTexture,
  pixelToWorld,
  worldToPixel,
  type WallDisplayMode,
  type WallFadeEntry,
  type WallStyle,
} from './wallExtruder';
import {
  loadMiniForToken,
  setMiniHighlightState,
  type LoadedMini,
} from './mini3dLoader';
import {
  createStarterDungeonTiles,
  generateAutoWalls,
  parseTileKey,
  TILE_MATERIALS,
  tileKey,
  type TileMaterialId,
} from './tileMapEngine';
import {
  buildDungeonProps,
  type DungeonProp,
  type PropType,
} from './props3d';
import { convertMistWalkerSceneTo3D } from './sceneTo3D';
import {
  buildTerrainReliefFloor,
  type TerrainReliefHandle,
} from './terrainRelief';
import {
  DOOR_MATERIALS,
  getMaterialDef,
  PILLAR_MATERIALS,
  getFloorPbrBundle,
  setMaterialMaxAnisotropy,
  WALL_MATERIALS,
  registerAiWallVariants,
} from './materialCatalog';
import { autoDetectWallMaterials } from './autoStyleWalls';
import { resolveModel3DForToken } from '../../data/models3dManifest';
import { VfxEngine3D } from './vfx3d/vfxEngine3D';
import { AnimatedFeatures3DManager } from './animatedFeatures3D';
import { resolveVfxRecipe3D } from './vfx3d/vfxCharacterCatalog';
import { syncTokenStatus3D } from './tokenStatus3D';
import { MiniKinematics3D } from './miniKinematics3D';
import { CameraDirector3D, type CameraPresetMode } from './cameraDirector3D';
import { buildElevatedPlatforms3D, type BuiltPlatformsResult } from './platforms3D';
import { createWaterPlane3D, type WaterPlaneHandle, type WaterSurfaceMode } from './waterPlane3D';
import { buildArchitecturalWallsV2 } from './prototypeV2/architecturalWallsV2';
import { createTorchFlamesV2, type TorchFlamesV2Handle } from './prototypeV2/torchFlamesV2';
import { buildRoomDressingV2, type RoomDressingV2Handle } from './prototypeV2/roomDressingV2';
import {
  createBiomeBackdropV2,
  inferBiomeFromScene,
  PROTOTYPE_BIOMES,
  type BiomeBackdropV2Handle,
  type MapFrameStyle,
  type PrototypeBiomeId,
} from './prototypeV2/biomeBackdropV2';
import { elevationFtToWorldY, type BlueprintPlatform } from './dungeonBlueprint';
import { CAMPAIGN_MAP_SPECS } from './campaignBlueprintsData';
import type { DeclarativeCampaignMapSpec } from './blueprintCompiler';

function findMatchingCampaignSpec(
  sceneId: string,
  mapUrl?: string,
  sceneTitle?: string
): DeclarativeCampaignMapSpec | null {
  const normId = (sceneId || '').trim().toLowerCase();
  const normUrl = (mapUrl || '').trim().toLowerCase();
  const normTitle = (sceneTitle || '').trim().toLowerCase();

  for (const spec of CAMPAIGN_MAP_SPECS) {
    if (normId && (spec.id.toLowerCase() === normId || normId.includes(spec.id.toLowerCase()))) {
      return spec;
    }
    const specFile = spec.mapUrl.split('/').pop()?.toLowerCase() || '';
    if (specFile && normUrl && normUrl.includes(specFile.replace(/\.(png|jpg|jpeg|webp)$/i, ''))) {
      return spec;
    }
    if (normTitle && spec.title.toLowerCase() === normTitle) {
      return spec;
    }
  }
  return null;
}

export interface Dungeon3DViewportProps {
  sceneId: string;
  sceneTitle: string;
  mapUrl?: string;
  mapWidth?: number;
  mapHeight?: number;
  gridSize?: number;
  gridOffsetX?: number;
  gridOffsetY?: number;
  walls: WallSegment[];
  tokens: SceneToken[];
  roomAnnotations?: RoomAnnotation[];
  boardAnimatedFeatures?: any[];
  scene3d?: Scene3DState;
  activeCombatantId?: string | null;
  selectedTokenId?: string | null;
  panToolActive?: boolean;
  isDm: boolean;
  campaignMode?: CampaignMode;
  onSaveScene?: () => void;
  activeEquippedAsset?: Jb2aAssetDefinition | null;
  effects?: VttEffectInstance[];
  isFogVisible?: boolean;
  reveals?: FogRevealCircle[];
  polygonReveals?: number[][];
  exploredPolygons?: number[][];
  onExploredPolygonsChange?: React.Dispatch<React.SetStateAction<number[][]>>;
  visionConfig?: VisionConfig;
  fogResetKey?: number;
  claimedTokenId?: string | null;
  onToggleFog?: (visible: boolean) => void;
  onResetFog?: () => void;
  onAddReveal?: (reveal: FogRevealCircle) => void;
  onRemoveRevealsAt?: (px: number, py: number, radius: number) => void;
  onAddPolygonReveal?: (poly: number[]) => void;
  onVisionConfigChange?: (next: VisionConfig) => void;
  onMoveToken?: (tokenId: string, pixelX: number, pixelY: number) => void;
  onDragMoveToken?: (tokenId: string, pixelX: number, pixelY: number) => void;
  onRotateToken?: (tokenId: string, rotationY: number) => void;
  onChangeTokenElevation?: (tokenId: string, elevationFt: number, isFlying: boolean) => void;
  onSelectToken?: (tokenId: string | null) => void;
  onToggleDoor?: (wallId: string) => void;
  onWallsChange?: (walls: WallSegment[]) => void;
  onScene3DChange?: (next: Scene3DState) => void;
  onSelectZone?: (zone: RoomAnnotation) => void;
  onCastSpell?: (originPx: { x: number; y: number }, targetPx: { x: number; y: number }) => void;
  // v3.1 Combat Targeting, Context Menu, Map Pings, Weather & Camera Hooks
  activeTargetingAction?: TargetingActionLike | null;
  multiTargetTokens?: SceneToken[];
  onTargetToken?: (tokenId: string) => void;
  onCancelTargeting?: () => void;
  onOpenTokenContextMenu?: (tokenId: string, clientX: number, clientY: number) => void;
  mapPings?: MapPingLike[];
  onTriggerPing?: (worldPxX: number, worldPxY: number, pullCamera: boolean) => void;
  cameraFocusTarget?: { x: number; y: number; tick: number } | null;
  performanceMode?: PerformanceModeTier;
  showHpDisplay?: boolean;
  boardWeatherEffect?: string;
  mapRotation?: number;
  isShaking?: boolean;
  onRequestCreatorMode?: () => void;
}

type ToolMode =
  | 'orbit'
  | 'measure'
  | 'paint1'
  | 'paint3'
  | 'eraseTile'
  | 'wall'
  | 'door'
  | 'secretDoor'
  | 'window'
  | 'eraseWall'
  | 'propTorch'
  | 'propPillar'
  | 'propChest'
  | 'propAltar'
  | 'propBonePile'
  | 'propLootPile'
  | 'propMimicChest'
  | 'propTreasureChest'
  | 'delProp'
  | 'stylePaint'
  | 'fogReveal'
  | 'fogHide';

const VIEWPORT_PROP_TOOL_MAP: Partial<Record<ToolMode, PropType>> = {
  propTorch: 'torch',
  propPillar: 'pillar',
  propChest: 'chest',
  propAltar: 'altar',
  propBonePile: 'bone_pile',
  propLootPile: 'loot_pile',
  propMimicChest: 'mimic_chest',
  propTreasureChest: 'treasure_chest',
};

const DEFAULT_CELL_PX = 70;

function getTokenTeamColor(t: SceneToken): string {
  if (t.isPlayer || t.category === 'character') return '#38bdf8';
  if (t.category === 'ally') return '#34d399';
  return '#ef4444';
}

export const Dungeon3DViewport: React.FC<Dungeon3DViewportProps> = React.memo(({
  sceneId,
  sceneTitle,
  mapUrl,
  mapWidth,
  mapHeight,
  gridSize,
  gridOffsetX = 0,
  gridOffsetY = 0,
  walls,
  tokens,
  roomAnnotations = EMPTY_ROOM_ANNOTATIONS,
  boardAnimatedFeatures = EMPTY_ANIMATED_FEATURES,
  scene3d,
  activeCombatantId,
  selectedTokenId,
  panToolActive = false,
  isDm,
  campaignMode = 'run',
  onSaveScene,
  activeEquippedAsset = null,
  effects = EMPTY_EFFECTS,
  isFogVisible = false,
  reveals = EMPTY_REVEALS,
  polygonReveals = EMPTY_POLYGON_REVEALS,
  exploredPolygons: controlledExploredPolygons,
  onExploredPolygonsChange,
  visionConfig,
  fogResetKey = 0,
  claimedTokenId = null,
  onToggleFog,
  onResetFog,
  onAddReveal,
  onRemoveRevealsAt,
  onAddPolygonReveal,
  onVisionConfigChange,
  onMoveToken,
  onDragMoveToken,
  onRotateToken,
  onChangeTokenElevation,
  onSelectToken,
  onToggleDoor,
  onWallsChange,
  onScene3DChange,
  onSelectZone,
  onCastSpell,
  activeTargetingAction = null,
  multiTargetTokens = EMPTY_TOKENS,
  onTargetToken,
  onCancelTargeting,
  onOpenTokenContextMenu,
  mapPings = EMPTY_MAP_PINGS,
  onTriggerPing,
  cameraFocusTarget = null,
  performanceMode,
  showHpDisplay = true,
  boardWeatherEffect = 'none',
  mapRotation = 0,
  isShaking = false,
  onRequestCreatorMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(isDm && campaignMode === 'creator');
  const [webglContextLost, setWebglContextLost] = useState<boolean>(false);
  const [mapTextureLoading, setMapTextureLoading] = useState<boolean>(false);
  const [miniLoadProgress, setMiniLoadProgress] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: 0,
  });
  const [loadScreenPhase, setLoadScreenPhase] = useState<'visible' | 'fading' | 'hidden'>('visible');
  const [loadScreenMinElapsed, setLoadScreenMinElapsed] = useState<boolean>(false);
  const [loadScreenTimedOut, setLoadScreenTimedOut] = useState<boolean>(false);
  const [showPerfHud, setShowPerfHud] = useState<boolean>(false);
  const [perfStats, setPerfStats] = useState<{
    fps: number;
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
  }>({ fps: 0, calls: 0, triangles: 0, geometries: 0, textures: 0 });
  const perfFramesRef = useRef<number>(0);
  const showPerfHudRef = useRef<boolean>(false);
  showPerfHudRef.current = showPerfHud;
  const [saveFlash, setSaveFlash] = useState<boolean>(false);
  const [showFirstTime3DPrompt, setShowFirstTime3DPrompt] = useState<boolean>(false);
  const [visualAidPopoverOpen, setVisualAidPopoverOpen] = useState<boolean>(false);
  const [table3DPolicy, setTable3DPolicy] = useState<'visual_aid' | 'dm_2d_only'>(
    scene3d?.table3DPolicy ?? 'dm_2d_only'
  );

  // Sync DM table 3D policy from incoming scene3d state
  useEffect(() => {
    setTable3DPolicy(scene3d?.table3DPolicy ?? 'dm_2d_only');
  }, [scene3d?.table3DPolicy, sceneId]);
  const [aiSetupState, setAiSetupState] = useState<{
    active: boolean;
    mode: 'auto' | 'scratch' | null;
    stepIndex: number; // 0..3
    headline: string;
    detail: string;
  }>({ active: false, mode: null, stepIndex: 0, headline: '', detail: '' });

  // Reset full-screen 3D load screen whenever switching scenes
  useEffect(() => {
    setLoadScreenPhase('visible');
    setLoadScreenMinElapsed(false);
    setLoadScreenTimedOut(false);
    let minDelayMs = 450;
    try {
      const seenKey = 'mw3d_visual_aid_disclaimer_seen';
      if (!window.sessionStorage.getItem(seenKey)) {
        minDelayMs = 1800;
        window.sessionStorage.setItem(seenKey, '1');
      }
    } catch {
      // ignore storage errors in restricted contexts
    }
    const minTimer = window.setTimeout(() => setLoadScreenMinElapsed(true), minDelayMs);
    const maxTimer = window.setTimeout(() => setLoadScreenTimedOut(true), 5500);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [sceneId]);

  // Smoothly fade out load screen once map texture, initial minis, and any active AI auto-setup finish
  useEffect(() => {
    if (loadScreenPhase !== 'visible') return;
    if (showFirstTime3DPrompt || aiSetupState.active) return;
    const assetsReady = !mapTextureLoading && miniLoadProgress.total === 0;
    if ((loadScreenMinElapsed && assetsReady) || loadScreenTimedOut) {
      setLoadScreenPhase('fading');
    }
  }, [
    loadScreenPhase,
    loadScreenMinElapsed,
    loadScreenTimedOut,
    mapTextureLoading,
    miniLoadProgress.total,
    showFirstTime3DPrompt,
    aiSetupState.active,
  ]);

  // Complete fade transition cleanly without cancelling the timer when loadScreenPhase becomes 'fading'
  useEffect(() => {
    if (loadScreenPhase !== 'fading') return;
    const hideTimer = window.setTimeout(() => setLoadScreenPhase('hidden'), 360);
    return () => window.clearTimeout(hideTimer);
  }, [loadScreenPhase]);

  // Sample 3D performance telemetry every 500ms only when Performance HUD is toggled ON
  useEffect(() => {
    if (!showPerfHud) return;
    perfFramesRef.current = 0;
    let lastTs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsedSec = Math.max(0.05, (now - lastTs) / 1000);
      const fps = Math.round(perfFramesRef.current / elapsedSec);
      perfFramesRef.current = 0;
      lastTs = now;
      const r = rendererRef.current;
      setPerfStats({
        fps,
        calls: r?.info?.render?.calls ?? 0,
        triangles: r?.info?.render?.triangles ?? 0,
        geometries: r?.info?.memory?.geometries ?? 0,
        textures: r?.info?.memory?.textures ?? 0,
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [showPerfHud]);

  // Matched Campaign Blueprint Spec (auto-hydrates elevated platforms, water, relief & grid)
  const matchedSpec = useMemo(
    () => findMatchingCampaignSpec(sceneId, mapUrl, sceneTitle),
    [sceneId, mapUrl, sceneTitle]
  );

  // Derived scene dimensions
  const cellPx = scene3d?.cellPx || gridSize || DEFAULT_CELL_PX;
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);

  const exactMapW = mapWidth || naturalDims?.w || (matchedSpec ? matchedSpec.gridW * cellPx : 24 * cellPx);
  const exactMapH = mapHeight || naturalDims?.h || (matchedSpec ? matchedSpec.gridH * cellPx : 16 * cellPx);
  const gridW = scene3d?.gridW || Math.max(8, Math.round(exactMapW / cellPx));
  const gridH = scene3d?.gridH || Math.max(8, Math.round(exactMapH / cellPx));

  // Local 3D state synced from scene3d or initialized via convertMistWalkerSceneTo3D
  const [tiles, setTiles] = useState<Map<string, TileMaterialId>>(() => {
    if (scene3d?.tiles) {
      const m = new Map<string, TileMaterialId>();
      Object.entries(scene3d.tiles).forEach(([k, v]) => m.set(k, v as TileMaterialId));
      return m;
    }
    return createStarterDungeonTiles();
  });

  const [propsList, setPropsList] = useState<DungeonProp[]>(() =>
    (scene3d?.props as DungeonProp[]) || (matchedSpec?.props as DungeonProp[]) || []
  );
  const [platformsList, setPlatformsList] = useState<Scene3DPlatform[]>(() =>
    scene3d?.platforms || matchedSpec?.platforms || []
  );
  const [waterMode, setWaterMode] = useState<WaterSurfaceModeLike>(
    scene3d?.waterMode || matchedSpec?.waterMode || 'off'
  );
  const [waterLevel, setWaterLevel] = useState<number>(
    scene3d?.waterLevel ?? matchedSpec?.waterLevel ?? 0.21
  );
  const [floorMode, setFloorMode] = useState<'map' | 'tiles'>(
    scene3d?.floorMode || (mapUrl ? 'map' : 'tiles')
  );
  const [reliefStrength, setReliefStrength] = useState<number>(
    scene3d?.reliefStrength ?? matchedSpec?.reliefScale ?? 0.75
  );
  const [wallMode, setWallMode] = useState<WallDisplayMode>(
    scene3d?.wallDisplayMode || 'full'
  );
  const [wallFadeEnabled, setWallFadeEnabled] = useState<boolean>(true);
  const [moodLight, setMoodLight] = useState<boolean>(scene3d?.moodLight ?? false);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showZones, setShowZones] = useState<boolean>(true);
  const [hoveredMiniId, setHoveredMiniId] = useState<string | null>(null);

  const [defaultWallMaterial, setDefaultWallMaterial] = useState<string>(
    scene3d?.defaultWallMaterial || matchedSpec?.rooms?.[0]?.wallMat || 'ashlar_stone'
  );
  const [defaultDoorMaterial, setDefaultDoorMaterial] = useState<string>(
    scene3d?.defaultDoorMaterial || matchedSpec?.portals?.[0]?.doorMat || 'door_oak'
  );
  const [defaultPillarMaterial, setDefaultPillarMaterial] = useState<string>(
    scene3d?.defaultPillarMaterial || 'pillar_stone'
  );

  // Merge staged props with live 2D boardAnimatedFeatures (torches, braziers, campfires, portals)
  const effectivePropsList = useMemo<DungeonProp[]>(() => {
    if (!boardAnimatedFeatures || boardAnimatedFeatures.length === 0) return propsList;
    const occupied = new Set(propsList.map((p) => `${Math.round(p.gx)},${Math.round(p.gz)}`));
    const extra: DungeonProp[] = [];
    boardAnimatedFeatures.forEach((f, idx) => {
      const fType = String(f.type || '').toLowerCase();
      const rawX = Number(f.x) || 0;
      const rawY = Number(f.y) || 0;
      const gx = rawX <= 100 && rawY <= 100
        ? Math.floor((rawX / 100) * gridW)
        : Math.floor(rawX / cellPx);
      const gz = rawX <= 100 && rawY <= 100
        ? Math.floor((rawY / 100) * gridH)
        : Math.floor(rawY / cellPx);
      const key = `${gx},${gz}`;
      if (occupied.has(key)) return;
      if (fType === 'torch' || fType === 'campfire' || fType === 'brazier') {
        occupied.add(key);
        extra.push({ id: `baf_torch_${f.id || idx}`, type: 'torch', gx, gz });
      } else if (fType === 'portal' || fType === 'rune') {
        occupied.add(key);
        extra.push({ id: `baf_altar_${f.id || idx}`, type: 'altar', gx, gz });
      }
    });
    return extra.length > 0 ? [...propsList, ...extra] : propsList;
  }, [propsList, boardAnimatedFeatures, gridW, gridH, cellPx]);

  // Builder UI state
  const isCreatorMode = isDm && campaignMode === 'creator';
  const [tool, setTool] = useState<ToolMode>('orbit');
  // Sync 3D Play vs Create workspace cleanly whenever campaignMode toggles
  useEffect(() => {
    setSidebarOpen(isCreatorMode);
    if (!isCreatorMode) {
      setLayersPanelOpen(false);
      setAssetDbOpen(false);
      setWallForgeOpen(false);
    }
  }, [isCreatorMode]);

  useEffect(() => {
    if (!isCreatorMode && tool !== 'orbit' && tool !== 'measure' && tool !== 'fogReveal' && tool !== 'fogHide') {
      setTool('orbit');
    }
  }, [isCreatorMode, tool]);
  const [paintMaterial, setPaintMaterial] = useState<TileMaterialId>('stone');
  const [styleCategory, setStyleCategory] = useState<'walls' | 'doors' | 'pillars'>('walls');
  const [activeStyleMaterial, setActiveStyleMaterial] = useState<string>('ashlar_stone');
  const [aiTileStatus, setAiTileStatus] = useState<string | null>(null);
  const [aiTileLoading, setAiTileLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [mapLoadError, setMapLoadError] = useState<boolean>(false);
  const [reliefVersion, setReliefVersion] = useState<number>(0);
  const [dragHud, setDragHud] = useState<{
    x: number;
    y: number;
    label: string;
    distFt: number;
    remainingFt?: number;
    overBudget?: boolean;
  } | null>(null);
  const [showCameraHint, setShowCameraHint] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mw3d_camera_hint_seen') !== '1';
    } catch {
      return true;
    }
  });
  const [qualityTier, setQualityTier] = useState<'low' | 'medium' | 'high'>(() => {
    try {
      const saved = localStorage.getItem('mw3d_quality_tier');
      if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    } catch {
      // ignore storage errors
    }
    return 'medium';
  });
  const [visualPreset, setVisualPreset] = useState<VisualPresetId>(() => {
    try {
      const saved = localStorage.getItem('mw3d_visual_preset') as VisualPresetId | null;
      if (saved && saved in VISUAL_PRESETS) return saved;
    } catch {
      // ignore storage errors
    }
    return 'grimdark';
  });
  const [prototypeV2Enabled, setPrototypeV2Enabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('proto') === 'classic') return false;
      if (params.get('proto') === 'v2') return true;
    }
    return true;
  });
  const [protoBiome, setProtoBiome] = useState<PrototypeBiomeId>(() =>
    inferBiomeFromScene(sceneTitle, mapUrl)
  );
  const [protoFrameStyle, setProtoFrameStyle] = useState<MapFrameStyle>('world');
  const [protoDressingEnabled, setProtoDressingEnabled] = useState<boolean>(true);
  const [forgedWalls, setForgedWalls] = useState<Record<string, ForgedWall3DAsset>>(() =>
    mergeForgedWallsWithDraft(sceneId, scene3d?.forgedWalls)
  );
  const [wallForgeOpen, setWallForgeOpen] = useState<boolean>(false);
  const [mapLayers, setMapLayers] = useState<MapMakerLayersState>(() =>
    createDefaultMapMakerLayers()
  );
  const mapLayersRef = useRef<MapMakerLayersState>(mapLayers);
  mapLayersRef.current = mapLayers;
  const [layersPanelOpen, setLayersPanelOpen] = useState<boolean>(false);
  const [assetDbOpen, setAssetDbOpen] = useState<boolean>(false);
  const [assetDbCategory, setAssetDbCategory] = useState<AssetDatabaseCategory>('objects');
  const [bg3CameraEnabled, setBg3CameraEnabled] = useState<boolean>(true);
  const bg3CameraRef = useRef<boolean>(true);
  const worldBoundsRef = useRef<{ halfW: number; halfH: number }>({ halfW: 12, halfH: 12 });
  const cameraControlsActive = panToolActive;
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const lastGroundHoverRef = useRef<THREE.Vector3 | null>(null);
  const quickZoomSavedRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  // Re-initialize 3D state when switching scenes
  const lastSceneIdRef = useRef<string>('');
  useEffect(() => {
    if (lastSceneIdRef.current === sceneId) return;
    lastSceneIdRef.current = sceneId;
    setMapLoadError(false);

    if (scene3d) {
      const m = new Map<string, TileMaterialId>();
      Object.entries(scene3d.tiles || {}).forEach(([k, v]) => m.set(k, v as TileMaterialId));
      setTiles(m);
      setPropsList((scene3d.props as DungeonProp[]) || (matchedSpec?.props as DungeonProp[]) || []);
      setPlatformsList(scene3d.platforms || matchedSpec?.platforms || []);
      setWaterMode(scene3d.waterMode || matchedSpec?.waterMode || 'off');
      setWaterLevel(scene3d.waterLevel ?? matchedSpec?.waterLevel ?? 0.21);
      setFloorMode(scene3d.floorMode || (mapUrl ? 'map' : 'tiles'));
      setReliefStrength(scene3d.reliefStrength ?? matchedSpec?.reliefScale ?? 0.75);
      setWallMode(scene3d.wallDisplayMode || 'full');
      setMoodLight(scene3d.moodLight ?? false);
      if (scene3d.defaultWallMaterial) setDefaultWallMaterial(scene3d.defaultWallMaterial);
      if (scene3d.defaultDoorMaterial) setDefaultDoorMaterial(scene3d.defaultDoorMaterial);
      if (scene3d.defaultPillarMaterial) setDefaultPillarMaterial(scene3d.defaultPillarMaterial);
      setForgedWalls(mergeForgedWallsWithDraft(sceneId, scene3d.forgedWalls));
      if (scene3d.aiWallVariants) {
        Object.entries(scene3d.aiWallVariants).forEach(([matId, urls]) => {
          if (Array.isArray(urls)) {
            registerAiWallVariants(matId, urls as string[]);
          }
        });
      }
      if (scene3d.camera && cameraRef.current && controlsRef.current) {
        cameraRef.current.position.set(...scene3d.camera.position);
        controlsRef.current.target.set(...scene3d.camera.target);
        controlsRef.current.update();
      }
      setStatusMsg(`Loaded 3D layout for "${sceneTitle}"`);
    } else {
      const converted = convertMistWalkerSceneTo3D({
        sceneId,
        sceneTitle,
        mapUrl: mapUrl || matchedSpec?.mapUrl || '',
        mapWidth: mapWidth || (matchedSpec ? matchedSpec.gridW * cellPx : undefined),
        mapHeight: mapHeight || (matchedSpec ? matchedSpec.gridH * cellPx : undefined),
        gridSize: cellPx,
        dmNotes: '',
        tokens: [],
        walls,
        roomAnnotations,
        boardAnimatedFeatures,
      });
      setTiles(converted.tiles);
      setPropsList(
        matchedSpec?.props?.length
          ? [...(matchedSpec.props as DungeonProp[]), ...converted.props]
          : converted.props
      );
      setPlatformsList(matchedSpec?.platforms || []);
      setWaterMode(matchedSpec?.waterMode || 'off');
      setWaterLevel(matchedSpec?.waterLevel ?? 0.21);
      setFloorMode(mapUrl ? 'map' : 'tiles');
      setReliefStrength(matchedSpec?.reliefScale ?? 0.75);
      if (matchedSpec?.rooms?.[0]?.wallMat) {
        setDefaultWallMaterial(matchedSpec.rooms[0].wallMat);
      }
      setStatusMsg(
        matchedSpec
          ? `Loaded 3D Campaign Blueprint: "${matchedSpec.title}"`
          : `Auto-converted "${sceneTitle}" to 3D`
      );
    }
  }, [sceneId, scene3d, mapUrl, sceneTitle, matchedSpec]);

  const pushUndoRef = useRef<() => void>(() => {});
  const emitScene3D = useCallback(
    (overrides?: Partial<Scene3DState>) => {
      if (!onScene3DChange) return;
      pushUndoRef.current();
      const tilesRecord: Record<string, string> = {};
      tiles.forEach((v, k) => {
        tilesRecord[k] = v;
      });
      onScene3DChange({
        version: 1,
        floorMode,
        reliefStrength,
        gridW,
        gridH,
        cellPx,
        tiles: tilesRecord,
        props: propsList,
        platforms: platformsList,
        waterMode,
        waterLevel,
        wallDisplayMode: wallMode,
        defaultWallMaterial,
        defaultDoorMaterial,
        defaultPillarMaterial,
        ...(scene3d?.aiWallVariants ? { aiWallVariants: scene3d.aiWallVariants } : {}),
        ...(Object.keys(forgedWalls).length > 0 ? { forgedWalls } : {}),
        moodLight,
        table3DPolicy,
        ...(scene3d?.camera ? { camera: scene3d.camera } : {}),
        updatedAt: Date.now(),
        ...overrides,
      });
    },
    [
      onScene3DChange,
      tiles,
      floorMode,
      reliefStrength,
      gridW,
      gridH,
      cellPx,
      propsList,
      platformsList,
      waterMode,
      waterLevel,
      wallMode,
      defaultWallMaterial,
      defaultDoorMaterial,
      defaultPillarMaterial,
      scene3d?.aiWallVariants,
      forgedWalls,
      table3DPolicy,
      scene3d?.camera,
      moodLight,
    ]
  );

  const {
    undoRedoCounts,
    push3DUndoSnapshot,
    handle3DUndo,
    handle3DRedo,
  } = use3DUndoRedo({
    isDm,
    walls,
    tiles,
    propsList,
    setTiles,
    setPropsList,
    onWallsChange,
    emitScene3D,
    onStatus: setStatusMsg,
  });
  pushUndoRef.current = push3DUndoSnapshot;

  const undoRedoHandlersRef = useRef({ undo: handle3DUndo, redo: handle3DRedo });
  undoRedoHandlersRef.current = { undo: handle3DUndo, redo: handle3DRedo };

  const [fogBrushRadius, setFogBrushRadius] = useState<number>(120);
  const [localExploredPolygons, setLocalExploredPolygons] = useState<number[][]>([]);
  const exploredPolygons = controlledExploredPolygons ?? localExploredPolygons;
  const setExploredPolygons = onExploredPolygonsChange ?? setLocalExploredPolygons;
  const lastRecordedPosBySourceRef = useRef<Record<string, { x: number; y: number }>>({});
  const sharedWorldFogUniformsRef = useRef<SharedWorldFogUniforms>({
    uFogActive: { value: 1.0 },
    uFogPlaneSize: { value: new THREE.Vector2(16, 16) },
    uFogBlend: { value: 1.0 },
    uFogDiscardUnexplored: { value: 0.0 },
    uFogVoidColor: { value: new THREE.Color(0x0b0d12) },
  });
  const patchedFogMaterialsRef = useRef<WeakSet<THREE.Material>>(new WeakSet());

  const effectiveVisionConfig: VisionConfig = useMemo(
    () =>
      visionConfig || {
        enabled: true,
        explorationMemory: true,
        darknessOpacity: 1.0,
        dimVisionOpacity: 0.5,
        ambientLight: false,
        dmPreviewMode: false,
      },
    [visionConfig]
  );

  const isPlayerPerspective = !isDm || Boolean(effectiveVisionConfig.dmPreviewMode);

  const activeFovPolygons = useMemo(() => {
    if (!isFogVisible || !effectiveVisionConfig.enabled) return [];
    const sources = computeVisionSourcesFor3D({
      tokens,
      walls,
      boardAnimatedFeatures,
      mapWidth: exactMapW,
      mapHeight: exactMapH,
      gridSize: cellPx,
      isPlayerView: !isDm,
      claimedTokenId,
      visionEnabled: effectiveVisionConfig.enabled,
      reveals,
      polygonReveals,
    });
    return computeFovPolygonsFor3D(sources, walls, exactMapW, exactMapH);
  }, [
    isFogVisible,
    effectiveVisionConfig.enabled,
    tokens,
    walls,
    boardAnimatedFeatures,
    exactMapW,
    exactMapH,
    cellPx,
    isDm,
    claimedTokenId,
    reveals,
    polygonReveals,
  ]);

  useEffect(() => {
    if (controlledExploredPolygons === undefined) {
      setLocalExploredPolygons([]);
    }
    lastRecordedPosBySourceRef.current = {};
  }, [fogResetKey, isFogVisible, effectiveVisionConfig.enabled, effectiveVisionConfig.explorationMemory]);

  useEffect(() => {
    if (
      !isFogVisible ||
      !effectiveVisionConfig.enabled ||
      !effectiveVisionConfig.explorationMemory ||
      activeFovPolygons.length === 0
    ) {
      return;
    }

    const minStepDist = Math.max(15, cellPx * 0.35);
    const polysToAdd: number[][] = [];
    for (const fov of activeFovPolygons) {
      if (!fov.points || fov.points.length < 6) continue;
      if (fov.sourceId.startsWith('torch-')) continue;
      const prevPos = lastRecordedPosBySourceRef.current[fov.sourceId];
      if (!prevPos || Math.hypot(fov.center.x - prevPos.x, fov.center.y - prevPos.y) >= minStepDist) {
        lastRecordedPosBySourceRef.current[fov.sourceId] = { x: fov.center.x, y: fov.center.y };
        polysToAdd.push([...fov.points]);
      }
    }

    if (polysToAdd.length > 0) {
      setExploredPolygons((prev) => {
        const combined = [...prev, ...polysToAdd];
        if (combined.length > 25) {
          try {
            return unionFlatPolygons(combined);
          } catch {
            return combined.slice(-50);
          }
        }
        return combined;
      });
    }
  }, [activeFovPolygons, cellPx, isFogVisible, effectiveVisionConfig.enabled, effectiveVisionConfig.explorationMemory]);

  const fogQueryState: FogQueryState = useMemo(
    () => ({
      isFogVisible,
      reveals,
      polygonReveals,
      visionEnabled: effectiveVisionConfig.enabled,
      explorationMemory: effectiveVisionConfig.explorationMemory,
      activeFovPolygons,
      exploredPolygons,
      fastExploredLookup: (px, py) =>
        fogMaskRendererRef.current?.isPointExploredFast(px, py, exactMapW, exactMapH) ?? false,
    }),
    [
      isFogVisible,
      reveals,
      polygonReveals,
      effectiveVisionConfig.enabled,
      effectiveVisionConfig.explorationMemory,
      activeFovPolygons,
      exploredPolygons,
      exactMapW,
      exactMapH,
    ]
  );

  const fogQueryStateRef = useRef<FogQueryState>(fogQueryState);
  fogQueryStateRef.current = fogQueryState;

  // Strictly 3D-only Meshy forged mini overrides (stored locally in 3D layer; never mutates 2D tokens)
  const [meshyOverrides, setMeshyOverrides] = useState<Record<string, { url: string; format: 'glb' }>>(() => {
    try {
      const raw = localStorage.getItem('mw3d_meshy_overrides_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [meshyForgeState, setMeshyForgeState] = useState<{
    tokenId: string;
    label: string;
    progress: number;
  } | null>(null);

  const handleForgeMiniWithMeshy = useCallback(
    async (tok: { id: string; name?: string; avatarUrl?: string; url?: string }) => {
      if (meshyForgeState) return;
      const tokenName = tok.name || 'Hero';
      setMeshyForgeState({ tokenId: tok.id, label: 'Starting...', progress: 5 });
      setStatusMsg(`Forging 3D mini for ${tokenName} via Meshy.ai...`);

      try {
        const startRes = await fetch('/api/3d/meshy/forge-mini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tokenName,
            avatarUrl: tok.avatarUrl || tok.url,
            rig: true,
            polycount: 15000,
          }),
        });
        const startData = await startRes.json();
        if (!startRes.ok || !startData.success) {
          throw new Error(startData.error || `HTTP ${startRes.status}`);
        }

        let finalGlbUrl: string | null = startData.glbUrl || null;
        let activeTaskId: string = startData.taskId;
        let activeMode: string = startData.mode || 'text';
        const slug: string = startData.slug;
        const wantRig = Boolean(startData.rig);

        for (let attempt = 0; !finalGlbUrl && attempt < 90; attempt++) {
          if (!isMountedRef.current) return;
          await new Promise((r) => setTimeout(r, 4000));
          if (!isMountedRef.current) return;

          const pollRes = await fetch(
            `/api/3d/meshy/task/${encodeURIComponent(activeTaskId)}?mode=${encodeURIComponent(activeMode)}&slug=${encodeURIComponent(slug)}&rig=${wantRig ? '1' : '0'}`
          );
          const pollData = await pollRes.json();
          if (!pollRes.ok || pollData.success === false) {
            throw new Error(pollData.error || 'Meshy generation failed');
          }

          const pct = typeof pollData.progress === 'number' ? pollData.progress : 25;
          const phaseLabel = pollData.status === 'RIGGING' ? 'Auto-Rigging' : 'Forging';
          setMeshyForgeState({ tokenId: tok.id, label: `${phaseLabel} ${pct}%`, progress: pct });

          if (pollData.status === 'RIGGING' && pollData.taskId) {
            activeTaskId = pollData.taskId;
            activeMode = 'rig';
          } else if (pollData.status === 'SUCCEEDED' && pollData.glbUrl) {
            finalGlbUrl = pollData.glbUrl;
          }
        }

        if (!finalGlbUrl) {
          throw new Error('Meshy generation timed out');
        }

        // Hot-swap the 3D mini without touching 2D token state
        const existingMini = minisMapRef.current.get(tok.id);
        if (existingMini && minisGroupRef.current) {
          minisGroupRef.current.remove(existingMini.group);
          existingMini.dispose();
          minisMapRef.current.delete(tok.id);
        }

        const key = tokenName.toLowerCase();
        setMeshyOverrides((prev) => {
          const next = {
            ...prev,
            [tok.id]: { url: finalGlbUrl!, format: 'glb' as const },
            [key]: { url: finalGlbUrl!, format: 'glb' as const },
          };
          try {
            localStorage.setItem('mw3d_meshy_overrides_v1', JSON.stringify(next));
          } catch {
            // Ignore storage quota errors
          }
          return next;
        });
        setStatusMsg(`3D mini forged for ${tokenName}!`);
      } catch (err: any) {
        console.warn('[Dungeon3DViewport] Meshy forge failed:', err);
        setStatusMsg(`Meshy forge failed: ${err?.message || 'Unknown error'}`);
      } finally {
        if (isMountedRef.current) {
          setMeshyForgeState(null);
        }
      }
    },
    [meshyForgeState]
  );

  // Three.js Refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const invalidateShadowsRef = useRef<() => void>(() => {});
  const wallFadeEnabledRef = useRef<boolean>(wallFadeEnabled);
  wallFadeEnabledRef.current = wallFadeEnabled;
  const wallModeRef = useRef<WallDisplayMode>(wallMode);
  wallModeRef.current = wallMode;
  const isFogVisibleRef = useRef<boolean>(isFogVisible);
  isFogVisibleRef.current = isFogVisible;
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const floorGroupRef = useRef<THREE.Group | null>(null);
  const platformsGroupRef = useRef<THREE.Group | null>(null);
  const platformsHandleRef = useRef<BuiltPlatformsResult | null>(null);
  const waterHandleRef = useRef<WaterPlaneHandle | null>(null);
  const atmosphereRef = useRef<DungeonAtmosphereHandle | null>(null);
  const groundMistRef = useRef<DungeonGroundMistHandle | null>(null);
  const pingsGroupRef = useRef<THREE.Group | null>(null);
  const kinematicsRef = useRef<MiniKinematics3D>(new MiniKinematics3D());
  const cameraDirectorRef = useRef<CameraDirector3D>(new CameraDirector3D());
  const wallsGroupRef = useRef<THREE.Group | null>(null);
  const propsGroupRef = useRef<THREE.Group | null>(null);
  const zonesGroupRef = useRef<THREE.Group | null>(null);
  const minisGroupRef = useRef<THREE.Group | null>(null);
  const loadingMiniIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef<boolean>(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      loadingMiniIdsRef.current.clear();
    };
  }, []);
  const effectsGroupRef = useRef<THREE.Group | null>(null);
  const vfxEngineRef = useRef<VfxEngine3D | null>(null);
  const animatedFeaturesMgrRef = useRef<AnimatedFeatures3DManager | null>(null);
  const composerRef = useRef<GrimdarkComposerHandle | null>(null);
  const backdropV2Ref = useRef<BiomeBackdropV2Handle | null>(null);
  const torchFlamesV2Ref = useRef<TorchFlamesV2Handle | null>(null);
  const roomDressingV2Ref = useRef<RoomDressingV2Handle | null>(null);
  const qualityTierRef = useRef<'low' | 'medium' | 'high'>(qualityTier);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const overlayGroupRef = useRef<THREE.Group | null>(null);
  const standaloneRulerRef = useRef<StandaloneRuler3D | null>(null);
  const spellAoePreviewRef = useRef<SpellAoePreview3D | null>(null);
  const measureStartRef = useRef<{ wx: number; wz: number } | null>(null);
  const fogGroupRef = useRef<THREE.Group | null>(null);
  const fogMaskRendererRef = useRef<FogMaskRenderer | null>(null);
  const fogMistMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const terrainFogUniformRef = useRef<{ uFogActive: { value: number } } | null>(null);
  const gridHelperRef = useRef<THREE.LineSegments | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const torchLightsRef = useRef<Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>>([]);
  const wallFadeEntriesRef = useRef<WallFadeEntry[]>([]);
  const terrainReliefRef = useRef<TerrainReliefHandle | null>(null);
  const minisMapRef = useRef<Map<string, LoadedMini>>(new Map());
  const previewLineRef = useRef<THREE.Line | null>(null);
  const hoverTileRef = useRef<THREE.Mesh | null>(null);
  const drawStartRef = useRef<{ gx: number; gz: number } | null>(null);
  const isTilePaintingRef = useRef<boolean>(false);
  const lastPaintedTileRef = useRef<string | null>(null);
  const tilesRef = useRef<Map<string, TileMaterialId>>(tiles);
  tilesRef.current = tiles;
  const lastDragEmitTimeRef = useRef<number>(0);
  const holdPingTimerRef = useRef<number | null>(null);
  const seenPingIdsRef = useRef<Set<string>>(new Set());
  const dragMiniRef = useRef<{
    id: string;
    name: string;
    originX: number;
    originZ: number;
    lastX: number;
    lastZ: number;
    rotY: number;
    baseSpeed: number;
  } | null>(null);
  const spellAimRef = useRef<{
    originX: number;
    originZ: number;
    casterId: string | null;
    rotY: number;
  } | null>(null);

  // Keep latest callbacks/props in refs for event listeners
  const latestRef = useRef({
    tool,
    isDm,
    isCreatorMode,
    selectedTokenId,
    claimedTokenId,
    activeCombatantId,
    walls,
    tokens,
    propsList,
    gridW,
    gridH,
    exactMapW,
    exactMapH,
    cellPx,
    gridOffsetX,
    gridOffsetY,
    paintMaterial,
    activeStyleMaterial,
    styleCategory,
    defaultPillarMaterial,
    activeEquippedAsset,
    activeTargetingAction,
    multiTargetTokens,
    cameraControlsActive,
    fogBrushRadius,
    onMoveToken,
    onDragMoveToken,
    onRotateToken,
    onSelectToken,
    onToggleDoor,
    onWallsChange,
    onSelectZone,
    onCastSpell,
    onTargetToken,
    onCancelTargeting,
    onOpenTokenContextMenu,
    onTriggerPing,
    onAddReveal,
    onRemoveRevealsAt,
    onAddPolygonReveal,
    emitScene3D,
  });
  latestRef.current = {
    tool,
    isDm,
    isCreatorMode,
    selectedTokenId,
    claimedTokenId,
    activeCombatantId,
    walls,
    tokens,
    propsList,
    gridW,
    gridH,
    exactMapW,
    exactMapH,
    cellPx,
    gridOffsetX,
    gridOffsetY,
    paintMaterial,
    activeStyleMaterial,
    styleCategory,
    defaultPillarMaterial,
    activeEquippedAsset,
    activeTargetingAction,
    multiTargetTokens,
    cameraControlsActive,
    fogBrushRadius,
    onMoveToken,
    onDragMoveToken,
    onRotateToken,
    onSelectToken,
    onToggleDoor,
    onWallsChange,
    onSelectZone,
    onCastSpell,
    onTargetToken,
    onCancelTargeting,
    onOpenTokenContextMenu,
    onTriggerPing,
    onAddReveal,
    onRemoveRevealsAt,
    onAddPolygonReveal,
    emitScene3D,
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d12);
    scene.fog = new THREE.FogExp2(0x0b0d12, 0.012);
    sceneRef.current = scene;

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 250);
    camera.position.set(0, 18, 18);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    const initDpr =
      qualityTier === 'low' ? 1 : qualityTier === 'medium' ? Math.min(window.devicePixelRatio, 1.25) : Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(initDpr);
    renderer.shadowMap.enabled = qualityTier !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    setMaterialMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Real CC0 Dark Medieval Cellar HDRI Environment IBL
    const disposeIBL = applyDungeonIBL(renderer, scene, 0.28);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = 0.1;
    controls.minDistance = 4;
    controls.maxDistance = 85;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight(0x1e293b, 0.22);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const hemi = new THREE.HemisphereLight(0x334155, 0x090b10, 0.24);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const dirLight = new THREE.DirectionalLight(0xcbd8eb, 0.88);
    dirLight.position.set(16, 28, 14);
    dirLight.castShadow = qualityTier !== 'low';
    const initShadowSize = qualityTier === 'high' ? 2048 : 1024;
    dirLight.shadow.mapSize.set(initShadowSize, initShadowSize);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    const d = 30;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);
    dirLightRef.current = dirLight;

    const floorGroup = new THREE.Group();
    const platformsGroup = new THREE.Group();
    const wallsGroup = new THREE.Group();
    const propsGroup = new THREE.Group();
    const zonesGroup = new THREE.Group();
    const minisGroup = new THREE.Group();
    const effectsGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const pingsGroup = new THREE.Group();
    const fogGroup = new THREE.Group();
    const standaloneRuler = new StandaloneRuler3D();
    const spellAoePreview = new SpellAoePreview3D();
    const animatedFeaturesMgr = new AnimatedFeatures3DManager();
    standaloneRulerRef.current = standaloneRuler;
    spellAoePreviewRef.current = spellAoePreview;
    animatedFeaturesMgrRef.current = animatedFeaturesMgr;
    scene.add(
      floorGroup,
      platformsGroup,
      wallsGroup,
      propsGroup,
      animatedFeaturesMgr.group,
      zonesGroup,
      minisGroup,
      effectsGroup,
      overlayGroup,
      standaloneRuler.group,
      spellAoePreview.group,
      pingsGroup,
      fogGroup
    );
    floorGroupRef.current = floorGroup;
    platformsGroupRef.current = platformsGroup;
    wallsGroupRef.current = wallsGroup;
    propsGroupRef.current = propsGroup;
    zonesGroupRef.current = zonesGroup;
    minisGroupRef.current = minisGroup;
    effectsGroupRef.current = effectsGroup;
    overlayGroupRef.current = overlayGroup;
    pingsGroupRef.current = pingsGroup;
    fogGroupRef.current = fogGroup;

    // Hybrid 3D VFX Engine & Selective Emissive Bloom (high quality tier)
    const vfxEngine = new VfxEngine3D({
      rootGroup: effectsGroup,
      qualityTier: qualityTierRef.current,
      enableSandboxAudio: false,
      onImpact: (ev) => {
        if (composerRef.current && ev.pulseStrength > 0.05) {
          const ndc = ev.worldPos.clone().project(camera);
          const u = THREE.MathUtils.clamp((ndc.x + 1) * 0.5, 0.05, 0.95);
          const v = THREE.MathUtils.clamp((ndc.y + 1) * 0.5, 0.05, 0.95);
          composerRef.current.triggerImpactPulse(ev.pulseStrength, [u, v], ev.isCrit ? 0.42 : 0.32);
        }
        if (ev.intensity > 0.04) {
          cameraDirectorRef.current.triggerDirectionalKick(ev.direction, ev.intensity * 0.85, 0.24);
        }
        if (ev.fovPunchDeg > 0.2) {
          cameraDirectorRef.current.triggerFovPunch(ev.fovPunchDeg, ev.isCrit ? 0.3 : 0.22);
        }
      },
    });
    vfxEngineRef.current = vfxEngine;

    const composer = createGrimdarkComposer({
      renderer,
      scene,
      camera,
      width,
      height,
      preset: visualPreset,
      qualityTier: qualityTierRef.current,
    });
    composerRef.current = composer;

    applyVisualPresetToScene({
      preset: visualPreset,
      renderer,
      scene,
      ambientLight: ambient,
      hemiLight: hemi,
      dirLight,
      moodLightOverride: moodLight,
    });

    const fogRenderer = new FogMaskRenderer();
    fogMaskRendererRef.current = fogRenderer;

    // Hover tile indicator
    const hoverGeo = new THREE.PlaneGeometry(0.94, 0.94);
    hoverGeo.rotateX(-Math.PI / 2);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const hoverMesh = new THREE.Mesh(hoverGeo, hoverMat);
    hoverMesh.position.y = 0.03;
    hoverMesh.visible = false;
    scene.add(hoverMesh);
    hoverTileRef.current = hoverMesh;

    // Wall draw preview line
    const prevGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const prevMat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
    const prevLine = new THREE.Line(prevGeo, prevMat);
    prevLine.visible = false;
    scene.add(prevLine);
    previewLineRef.current = prevLine;

    // Raycasting helpers
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const getPointerCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    const getGroundHit = (e: PointerEvent): THREE.Vector3 | null => {
      getPointerCoords(e);
      const hit = new THREE.Vector3();
      return raycaster.ray.intersectPlane(groundPlane, hit);
    };

    const getBaseSurfaceHeightAt = (wx: number, wz: number): number => {
      const terrainY = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(wx, wz) : 0;
      const platY = platformsHandleRef.current ? platformsHandleRef.current.getPlatformHeightAt(wx, wz) : null;
      return platY !== null ? Math.max(terrainY, platY) : terrainY;
    };

    const snapWorldToGrid = (wx: number, wz: number, sizeSquares = 1) => {
      const st = latestRef.current;
      const rawPx = worldToPixel(wx, wz, st.exactMapW, st.exactMapH, st.cellPx);
      const offX = st.gridOffsetX || 0;
      const offY = st.gridOffsetY || 0;
      const isEvenSize = Math.round(sizeSquares) % 2 === 0;
      // Snapped center in pixel coordinates
      const centerPx = isEvenSize
        ? Math.round((rawPx.x - offX) / st.cellPx) * st.cellPx + offX
        : (Math.floor((rawPx.x - offX) / st.cellPx) + 0.5) * st.cellPx + offX;
      const centerPy = isEvenSize
        ? Math.round((rawPx.y - offY) / st.cellPx) * st.cellPx + offY
        : (Math.floor((rawPx.y - offY) / st.cellPx) + 0.5) * st.cellPx + offY;
      const w = pixelToWorld(centerPx, centerPy, st.exactMapW, st.exactMapH, st.cellPx);
      // 2D token.x / token.y is always top-left corner of the token's square
      const halfPx = ((sizeSquares || 1) * st.cellPx) / 2;
      return {
        wx: w.x,
        wz: w.z,
        px: centerPx - halfPx,
        py: centerPy - halfPx,
        centerPx,
        centerPy,
      };
    };

    let downPos = { x: 0, y: 0 };

    const clearHoldPingTimer = () => {
      if (holdPingTimerRef.current !== null) {
        window.clearTimeout(holdPingTimerRef.current);
        holdPingTimerRef.current = null;
      }
    };

    const clearOverlay = () => {
      const og = overlayGroupRef.current;
      if (!og) return;
      while (og.children.length > 0) {
        const ch = og.children[0] as any;
        og.remove(ch);
        ch.geometry?.dispose?.();
        if (Array.isArray(ch.material)) ch.material.forEach((m: any) => m.dispose?.());
        else ch.material?.dispose?.();
      }
    };

    const drawTargetingOverlay = (
      ox: number,
      oz: number,
      tx: number,
      tz: number,
      action: TargetingActionLike
    ) => {
      const og = overlayGroupRef.current;
      if (!og) return;
      clearOverlay();

      const oy = getBaseSurfaceHeightAt(ox, oz) + 0.06;
      const ty = getBaseSurfaceHeightAt(tx, tz) + 0.06;
      const color = action.isHeal ? 0x10b981 : 0xf43f5e;
      const rangeSq = Math.max(1.2, (action.rangeFt || 30) / 5);

      // Range circle around attacker/caster
      const rangeGeo = new THREE.RingGeometry(Math.max(0.2, rangeSq - 0.08), rangeSq, 48);
      rangeGeo.rotateX(-Math.PI / 2);
      const rangeMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rangeMesh = new THREE.Mesh(rangeGeo, rangeMat);
      rangeMesh.position.set(ox, oy, oz);
      og.add(rangeMesh);

      // Targeting line from attacker to cursor / hovered target
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(ox, oy + 0.35, oz),
        new THREE.Vector3(tx, ty + 0.35, tz),
      ]);
      const lineMat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      og.add(new THREE.Line(lineGeo, lineMat));

      // Target reticle ring
      const retGeo = new THREE.RingGeometry(0.32, 0.48, 28);
      retGeo.rotateX(-Math.PI / 2);
      const retMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const retMesh = new THREE.Mesh(retGeo, retMat);
      retMesh.position.set(tx, ty + 0.01, tz);
      og.add(retMesh);
    };

    const drawDragRuler = (ox: number, oz: number, cx: number, cz: number, overBudget: boolean) => {
      const og = overlayGroupRef.current;
      if (!og) return;
      clearOverlay();

      const oy = getBaseSurfaceHeightAt(ox, oz) + 0.06;
      const cy = getBaseSurfaceHeightAt(cx, cz) + 0.06;
      const color = overBudget ? 0xef4444 : 0x22c55e;

      // Origin ghost ring
      const ringGeo = new THREE.RingGeometry(0.32, 0.45, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(ox, oy, oz);
      og.add(ringMesh);

      // Measurement line
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(ox, oy + 0.02, oz),
        new THREE.Vector3(cx, cy + 0.02, cz),
      ]);
      const lineMat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      og.add(new THREE.Line(lineGeo, lineMat));
    };

    const drawSpellPreview = (ox: number, oz: number, tx: number, tz: number, asset: Jb2aAssetDefinition) => {
      const og = overlayGroupRef.current;
      if (!og) return;
      clearOverlay();

      const oy = getBaseSurfaceHeightAt(ox, oz) + 0.07;
      const ty = getBaseSurfaceHeightAt(tx, tz) + 0.07;
      const radiusSq = Math.max(0.6, (asset.defaultRadiusFt || asset.defaultWidthFt || 20) / 5);
      const color = 0xa855f7;

      const isCone = asset.paradigm === 'cone' || asset.shape === 'cone' || asset.targetType === 'cone';
      const isLine = asset.paradigm === 'line' || asset.paradigm === 'ray' || asset.paradigm === 'projectile';

      if (isCone) {
        const angle = Math.atan2(tx - ox, tz - oz);
        const coneLen = Math.max(1.5, Math.hypot(tx - ox, tz - oz));
        const coneGeo = new THREE.RingGeometry(0.15, coneLen, 24, 1, -Math.PI / 6, Math.PI / 3);
        coneGeo.rotateX(-Math.PI / 2);
        const coneMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const coneMesh = new THREE.Mesh(coneGeo, coneMat);
        coneMesh.position.set(ox, oy, oz);
        coneMesh.rotation.y = angle - Math.PI / 2;
        og.add(coneMesh);
      } else if (isLine) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(ox, oy + 0.05, oz),
          new THREE.Vector3(tx, ty + 0.05, tz),
        ]);
        const lineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
        og.add(new THREE.Line(lineGeo, lineMat));

        const targetRingGeo = new THREE.RingGeometry(0.25, 0.45, 24);
        targetRingGeo.rotateX(-Math.PI / 2);
        const targetRingMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
        const targetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
        targetRing.position.set(tx, ty, tz);
        og.add(targetRing);
      } else {
        // Point AoE / Sphere / Aura
        const ringGeo = new THREE.RingGeometry(Math.max(0.1, radiusSq - 0.12), radiusSq, 36);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(tx, ty, tz);
        og.add(ring);

        const fillGeo = new THREE.CircleGeometry(radiusSq, 36);
        fillGeo.rotateX(-Math.PI / 2);
        const fillMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
        const fill = new THREE.Mesh(fillGeo, fillMat);
        fill.position.set(tx, ty - 0.005, tz);
        og.add(fill);
      }
    };

    const isObjectChainVisible = (obj: THREE.Object3D | null): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const applyTileBrushAt = (gx: number, gz: number, erase: boolean, radius: 0 | 1, matId: TileMaterialId) => {
      const keySig = `${gx},${gz},${erase ? 'e' : matId},${radius}`;
      if (lastPaintedTileRef.current === keySig) return;
      lastPaintedTileRef.current = keySig;
      const st = latestRef.current;
      const next = new Map(tilesRef.current);
      let changed = false;
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          const tx = gx + dx;
          const tz = gz + dz;
          if (tx < 0 || tz < 0 || tx >= st.gridW || tz >= st.gridH) continue;
          const k = tileKey(tx, tz);
          if (erase) {
            if (next.delete(k)) changed = true;
          } else if (next.get(k) !== matId) {
            next.set(k, matId);
            changed = true;
          }
        }
      }
      if (!changed) return;
      tilesRef.current = next;
      setTiles(next);
      setFloorMode('tiles');
      const tilesRecord: Record<string, string> = {};
      next.forEach((v, k) => {
        tilesRecord[String(k)] = String(v);
      });
      st.emitScene3D({ tiles: tilesRecord, floorMode: 'tiles' });
    };

    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      clearHoldPingTimer();
      cameraDirectorRef.current.cancelTransition();
      const st = latestRef.current;

      // Ignore left-click drag actions when Pan is held for camera orbit/pan
      if (st.cameraControlsActive) return;

      // 0. Creature Targeting Mode (Player Hero Dock or DM Monster Dock)
      if (st.activeTargetingAction && e.button === 0) {
        return; // Handled on click release in handlePointerUp so user doesn't accidentally drag a mini
      }

      // 1. Spell Aiming start
      if (st.activeEquippedAsset && e.button === 0) {
        const hit = getGroundHit(e);
        if (!hit) return;
        const casterId = st.selectedTokenId || st.claimedTokenId || null;
        const casterMini = casterId ? minisMapRef.current.get(casterId) : null;
        const ox = casterMini ? casterMini.group.position.x : hit.x;
        const oz = casterMini ? casterMini.group.position.z : hit.z;
        const rotY = Math.atan2(hit.x - ox, hit.z - oz);
        spellAimRef.current = { originX: ox, originZ: oz, casterId: casterMini?.id || null, rotY };
        controls.enabled = false;
        drawSpellPreview(ox, oz, hit.x, hit.z, st.activeEquippedAsset);
        return;
      }

      // 1a. Standalone 3D Measurement Ruler ('measure' tool / M key)
      if (st.tool === 'measure' && e.button === 0) {
        const hit = getGroundHit(e);
        if (!hit) return;
        measureStartRef.current = { wx: hit.x, wz: hit.z };
        controls.enabled = false;
        const yBase = getBaseSurfaceHeightAt(hit.x, hit.z) + 0.14;
        standaloneRulerRef.current?.update(hit.x, hit.z, hit.x, hit.z, yBase);
        requestRenderRef.current();
        return;
      }

      // 1b. DM 3D Fog of War Brush start
      if (st.isDm && e.button === 0 && (st.tool === 'fogReveal' || st.tool === 'fogHide')) {
        const hit = getGroundHit(e);
        if (!hit) return;
        const px = worldToPixel(hit.x, hit.z, st.exactMapW, st.exactMapH, st.cellPx);
        if (st.tool === 'fogReveal') {
          st.onAddReveal?.({ x: px.x, y: px.y, radius: st.fogBrushRadius });
        } else {
          st.onRemoveRevealsAt?.(px.x, px.y, st.fogBrushRadius);
        }
        drawStartRef.current = { gx: Math.round(px.x), gz: Math.round(px.y) };
        controls.enabled = false;
        return;
      }

      // 1c. DM Creator 3D Tile Painting start
      if (st.isCreatorMode && e.button === 0 && (st.tool === 'paint1' || st.tool === 'paint3' || st.tool === 'eraseTile')) {
        const hit = getGroundHit(e);
        if (!hit) return;
        const gx = Math.floor(hit.x + st.gridW / 2);
        const gz = Math.floor(hit.z + st.gridH / 2);
        isTilePaintingRef.current = true;
        lastPaintedTileRef.current = null;
        controls.enabled = false;
        applyTileBrushAt(gx, gz, st.tool === 'eraseTile', st.tool === 'paint3' ? 1 : 0, st.paintMaterial);
        return;
      }

      // 2. DM Creator Wall/Door/Window drawing start
      if (st.isCreatorMode && e.button === 0 && (st.tool === 'wall' || st.tool === 'door' || st.tool === 'secretDoor' || st.tool === 'window')) {
        const hit = getGroundHit(e);
        if (!hit) return;
        const gx = Math.round(hit.x + st.gridW / 2);
        const gz = Math.round(hit.z + st.gridH / 2);
        drawStartRef.current = { gx, gz };
        controls.enabled = false;
        return;
      }

      // 3. Click-and-drag Mini Movement start
      if (st.tool === 'orbit' && e.button === 0 && minisGroupRef.current && isLayerInteractive(mapLayersRef.current, 'tokens')) {
        getPointerCoords(e);
        const miniHits = raycaster
          .intersectObjects(minisGroupRef.current.children, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (miniHits.length > 0) {
          let obj: THREE.Object3D | null = miniHits[0].object;
          while (obj && !obj.userData?.miniId) obj = obj.parent;
          const miniId = obj?.userData?.miniId as string | undefined;
          const mini = miniId ? minisMapRef.current.get(miniId) : undefined;
          const tok = miniId ? st.tokens.find((t) => t.id === miniId) : undefined;
          if (miniId && mini && tok) {
            st.onSelectToken?.(miniId);
            dragMiniRef.current = {
              id: miniId,
              name: tok.name || 'Mini',
              originX: mini.group.position.x,
              originZ: mini.group.position.z,
              lastX: mini.group.position.x,
              lastZ: mini.group.position.z,
              rotY: tok.rotationY ?? mini.group.rotation.y,
              baseSpeed: parseSpeedFt(tok.speed, 30),
            };
            controls.enabled = false;
            return;
          }
        }
      }

      // 4. Left-click hold on empty ground -> trigger 3D Map Ping Beacon (380ms hold)
      if (st.tool === 'orbit' && e.button === 0 && st.onTriggerPing) {
        const hit = getGroundHit(e);
        if (hit) {
          const pullCam = Boolean(e.shiftKey);
          const px = worldToPixel(hit.x, hit.z, st.exactMapW, st.exactMapH, st.cellPx);
          holdPingTimerRef.current = window.setTimeout(() => {
            holdPingTimerRef.current = null;
            latestRef.current.onTriggerPing?.(px.x, px.y, pullCam);
          }, 380);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (holdPingTimerRef.current !== null && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) {
        clearHoldPingTimer();
      }
      const hit = getGroundHit(e);
      if (!hit) return;
      lastGroundHoverRef.current = hit.clone();
      const st = latestRef.current;

      // 0. Live Creature Targeting preview (Hero Dock / DM Monster Dock)
      if (st.activeTargetingAction) {
        getPointerCoords(e);
        let hitMiniId: string | null = null;
        if (minisGroupRef.current) {
          const miniHits = raycaster
            .intersectObjects(minisGroupRef.current.children, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (miniHits.length > 0) {
            let obj: THREE.Object3D | null = miniHits[0].object;
            while (obj && !obj.userData?.miniId) obj = obj.parent;
            if (obj?.userData?.miniId) hitMiniId = obj.userData.miniId as string;
          }
        }
        setHoveredMiniId((prev) => (prev === hitMiniId ? prev : hitMiniId));

        const attackerId = st.selectedTokenId || st.claimedTokenId || st.activeCombatantId || null;
        const attackerMini = attackerId ? minisMapRef.current.get(attackerId) : null;
        const targetMini = hitMiniId ? minisMapRef.current.get(hitMiniId) : null;
        const ox = attackerMini ? attackerMini.group.position.x : hit.x;
        const oz = attackerMini ? attackerMini.group.position.z : hit.z;
        const tx = targetMini ? targetMini.group.position.x : hit.x;
        const tz = targetMini ? targetMini.group.position.z : hit.z;
        const distFt = Math.round(Math.hypot(tx - ox, tz - oz) * 5);

        if (attackerMini && Math.hypot(tx - ox, tz - oz) > 0.1) {
          attackerMini.group.rotation.y = Math.atan2(tx - ox, tz - oz);
        }

        drawTargetingOverlay(ox, oz, tx, tz, st.activeTargetingAction);
        const rangeFt = st.activeTargetingAction.rangeFt || 30;
        const targetTok = hitMiniId ? st.tokens.find((t) => t.id === hitMiniId) : null;
        setDragHud({
          x: e.clientX,
          y: e.clientY,
          label: targetTok
            ? `${st.activeTargetingAction.name} → ${targetTok.name}`
            : `${st.activeTargetingAction.name} (Click Target)`,
          distFt,
          remainingFt: rangeFt - distFt,
          overBudget: distFt > rangeFt,
        });
        requestRenderRef.current();
        return;
      }

      // 0b. Standalone 3D Measurement Ruler live drag
      if (measureStartRef.current && st.tool === 'measure') {
        const ms = measureStartRef.current;
        const yBase = Math.max(getBaseSurfaceHeightAt(ms.wx, ms.wz), getBaseSurfaceHeightAt(hit.x, hit.z)) + 0.14;
        standaloneRulerRef.current?.update(ms.wx, ms.wz, hit.x, hit.z, yBase);
        requestRenderRef.current();
        return;
      }

      // 1. Live Spell Aiming + Hover 3D AoE Preview Template + Caster Auto-Facing
      if (st.activeEquippedAsset) {
        const aim = spellAimRef.current;
        const casterId = st.selectedTokenId || st.claimedTokenId || null;
        const casterMini = casterId ? minisMapRef.current.get(casterId) : null;
        const ox = aim ? aim.originX : casterMini ? casterMini.group.position.x : hit.x;
        const oz = aim ? aim.originZ : casterMini ? casterMini.group.position.z : hit.z;
        const dx = hit.x - ox;
        const dz = hit.z - oz;
        const distFt = Math.round(Math.hypot(dx, dz) * 5);

        if (casterMini && Math.hypot(dx, dz) > 0.1) {
          const facing = Math.atan2(dx, dz);
          casterMini.group.rotation.y = facing;
          if (aim) aim.rotY = facing;
        }
        const aoeSpec = inferAoeShapeFromAsset(st.activeEquippedAsset);
        const miniPositions = Array.from(minisMapRef.current.entries()).map(([id, m]) => ({
          id,
          x: m.group.position.x,
          z: m.group.position.z,
        }));
        const hitCount = countTokensInAoe3D(miniPositions, aoeSpec.shape, aoeSpec.sizeFt, ox, oz, hit.x, hit.z);
        spellAoePreviewRef.current?.update({
          shape: aoeSpec.shape,
          sizeFt: aoeSpec.sizeFt,
          originX: ox,
          originZ: oz,
          targetX: hit.x,
          targetZ: hit.z,
          spellName: st.activeEquippedAsset.name || 'Spell',
          color: aoeSpec.color,
          hitCount,
          yBase: getBaseSurfaceHeightAt(hit.x, hit.z) + 0.12,
        });
        if (aim) {
          drawSpellPreview(ox, oz, hit.x, hit.z, st.activeEquippedAsset);
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            label: `${st.activeEquippedAsset.name}${hitCount > 0 ? ` (${hitCount} hit)` : ''}`,
            distFt,
          });
        }
        requestRenderRef.current();
        return;
      } else if (spellAoePreviewRef.current && spellAoePreviewRef.current.group.children.length > 0) {
        spellAoePreviewRef.current.clear();
        requestRenderRef.current();
      }

      // 1b. DM 3D Fog Brush continuous drag
      if (st.isDm && drawStartRef.current && (st.tool === 'fogReveal' || st.tool === 'fogHide')) {
        const px = worldToPixel(hit.x, hit.z, st.exactMapW, st.exactMapH, st.cellPx);
        const last = drawStartRef.current;
        if (Math.hypot(px.x - last.gx, px.y - last.gz) >= Math.max(12, st.fogBrushRadius * 0.3)) {
          drawStartRef.current = { gx: Math.round(px.x), gz: Math.round(px.y) };
          if (st.tool === 'fogReveal') {
            st.onAddReveal?.({ x: px.x, y: px.y, radius: st.fogBrushRadius });
          } else {
            st.onRemoveRevealsAt?.(px.x, px.y, st.fogBrushRadius);
          }
        }
        return;
      }

      // 2. Live Mini Drag + Grid Snap + Distance Ruler + Auto-Facing + 2D Drag Telemetry
      if (dragMiniRef.current) {
        const drag = dragMiniRef.current;
        const mini = minisMapRef.current.get(drag.id);
        if (mini) {
          const tok = st.tokens.find((t) => t.id === drag.id);
          const snapped = snapWorldToGrid(hit.x, hit.z, tok?.size || 1);
          const baseY = getBaseSurfaceHeightAt(snapped.wx, snapped.wz);
          const elevY =
            tok && (tok.isFlying || (tok.elevation && tok.elevation !== 0))
              ? elevationFtToWorldY(tok.elevation || (tok.isFlying ? 10 : 0))
              : 0;
          mini.group.position.set(snapped.wx, baseY + elevY, snapped.wz);

          const stepDx = snapped.wx - drag.lastX;
          const stepDz = snapped.wz - drag.lastZ;
          if (Math.hypot(stepDx, stepDz) > 0.08) {
            const facing = Math.atan2(stepDx, stepDz);
            mini.group.rotation.y = facing;
            drag.rotY = facing;
            drag.lastX = snapped.wx;
            drag.lastZ = snapped.wz;
          }

          // Stream throttled 50ms drag telemetry to 2D & remote clients
          const nowMs = performance.now();
          if (nowMs - lastDragEmitTimeRef.current >= 50) {
            lastDragEmitTimeRef.current = nowMs;
            st.onDragMoveToken?.(drag.id, snapped.px, snapped.py);
          }

          const totalDistFt = Math.round(Math.hypot(snapped.wx - drag.originX, snapped.wz - drag.originZ) * 5);
          const overBudget = totalDistFt > drag.baseSpeed;
          drawDragRuler(drag.originX, drag.originZ, snapped.wx, snapped.wz, overBudget);
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            label: drag.name,
            distFt: totalDistFt,
            remainingFt: drag.baseSpeed - totalDistFt,
            overBudget,
          });
          requestRenderRef.current();
        }
        return;
      }

      if (isTilePaintingRef.current && st.isCreatorMode && (st.tool === 'paint1' || st.tool === 'paint3' || st.tool === 'eraseTile')) {
        const gxPaint = Math.floor(hit.x + st.gridW / 2);
        const gzPaint = Math.floor(hit.z + st.gridH / 2);
        applyTileBrushAt(gxPaint, gzPaint, st.tool === 'eraseTile', st.tool === 'paint3' ? 1 : 0, st.paintMaterial);
        return;
      }

      const gx = Math.floor(hit.x + st.gridW / 2);
      const gz = Math.floor(hit.z + st.gridH / 2);
      if (hoverTileRef.current) {
        const wx = gx - st.gridW / 2 + 0.5;
        const wz = gz - st.gridH / 2 + 0.5;
        const hY = getBaseSurfaceHeightAt(wx, wz);
        hoverTileRef.current.position.set(wx, hY + 0.03, wz);
        hoverTileRef.current.visible = st.tool !== 'orbit';
        requestRenderRef.current();
      }

      if (drawStartRef.current && previewLineRef.current && (st.tool === 'wall' || st.tool === 'door' || st.tool === 'secretDoor' || st.tool === 'window')) {
        const sx = drawStartRef.current.gx - st.gridW / 2;
        const sz = drawStartRef.current.gz - st.gridH / 2;
        const ex = Math.round(hit.x + st.gridW / 2) - st.gridW / 2;
        const ez = Math.round(hit.z + st.gridH / 2) - st.gridH / 2;
        const pos = previewLineRef.current.geometry.attributes.position as THREE.BufferAttribute;
        pos.setXYZ(0, sx, 0.25, sz);
        pos.setXYZ(1, ex, 0.25, ez);
        pos.needsUpdate = true;
        previewLineRef.current.visible = true;
        requestRenderRef.current();
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      clearHoldPingTimer();
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const st = latestRef.current;

      // Finish standalone 3D ruler measurement drag (keep visual on board until next click/Esc)
      if (measureStartRef.current) {
        measureStartRef.current = null;
        controls.enabled = true;
        return;
      }

      // Right-click tap (without orbit drag): Cancel targeting/spell/ruler OR open 3.1 Token Context Menu
      if (e.button === 2 && dist < 5) {
        if (st.tool === 'measure') {
          standaloneRulerRef.current?.clear();
          setTool('orbit');
          requestRenderRef.current();
          return;
        }
        if (st.activeTargetingAction || st.activeEquippedAsset) {
          clearOverlay();
          spellAoePreviewRef.current?.clear();
          setDragHud(null);
          setHoveredMiniId(null);
          st.onCancelTargeting?.();
          requestRenderRef.current();
          return;
        }
        if (minisGroupRef.current && st.onOpenTokenContextMenu) {
          getPointerCoords(e);
          const miniHits = raycaster
            .intersectObjects(minisGroupRef.current.children, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (miniHits.length > 0) {
            let obj: THREE.Object3D | null = miniHits[0].object;
            while (obj && !obj.userData?.miniId) obj = obj.parent;
            if (obj?.userData?.miniId) {
              const miniId = obj.userData.miniId as string;
              st.onSelectToken?.(miniId);
              st.onOpenTokenContextMenu(miniId, e.clientX, e.clientY);
              return;
            }
          }
        }
      }

      // Middle-Click tap (without drag): Quick Zoom to cursor (Tabletop Simulator style)
      if (e.button === 1 && dist < 5) {
        const hit = getGroundHit(e);
        if (quickZoomSavedRef.current) {
          camera.position.copy(quickZoomSavedRef.current.pos);
          controls.target.copy(quickZoomSavedRef.current.target);
          quickZoomSavedRef.current = null;
          controls.update();
        } else if (hit) {
          quickZoomSavedRef.current = {
            pos: camera.position.clone(),
            target: controls.target.clone(),
          };
          const dir = camera.position.clone().sub(controls.target).normalize();
          controls.target.copy(hit);
          camera.position.copy(hit).addScaledVector(dir, 8);
          controls.update();
        }
        return;
      }

      // 0. Creature Targeting click on 3D Mini
      if (st.activeTargetingAction && e.button === 0 && dist < 6) {
        getPointerCoords(e);
        if (minisGroupRef.current) {
          const miniHits = raycaster
            .intersectObjects(minisGroupRef.current.children, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (miniHits.length > 0) {
            let obj: THREE.Object3D | null = miniHits[0].object;
            while (obj && !obj.userData?.miniId) obj = obj.parent;
            const targetId = obj?.userData?.miniId as string | undefined;
            if (targetId) {
              const attackerId = st.selectedTokenId || st.claimedTokenId || st.activeCombatantId || null;
              const attackerMini = attackerId ? minisMapRef.current.get(attackerId) : null;
              const targetMini = minisMapRef.current.get(targetId) || null;
              if (attackerMini && targetMini && attackerId !== targetId) {
                kinematicsRef.current.startAttackLunge(
                  attackerMini,
                  targetMini.group.position.clone(),
                  () => {
                    kinematicsRef.current.triggerHitstop(0.055);
                    kinematicsRef.current.startHitRecoil(
                      targetMini,
                      attackerMini.group.position.clone()
                    );
                  }
                );
                requestRenderRef.current();
              }
              clearOverlay();
              setDragHud(null);
              setHoveredMiniId(null);
              st.onTargetToken?.(targetId);
              return;
            }
          }
        }
        return;
      }

      // 1. Commit Spell Cast
      if (spellAimRef.current) {
        const aim = spellAimRef.current;
        spellAimRef.current = null;
        controls.enabled = true;
        clearOverlay();
        setDragHud(null);
        const hit = getGroundHit(e);
        if (hit && st.onCastSpell) {
          const originPx = worldToPixel(aim.originX, aim.originZ, st.exactMapW, st.exactMapH, st.cellPx);
          const targetPx = worldToPixel(hit.x, hit.z, st.exactMapW, st.exactMapH, st.cellPx);
          if (aim.casterId && Math.hypot(hit.x - aim.originX, hit.z - aim.originZ) > 0.1) {
            st.onRotateToken?.(aim.casterId, Math.atan2(hit.x - aim.originX, hit.z - aim.originZ));
          }
          st.onCastSpell(originPx, targetPx);
        }
        return;
      }

      // 2. Commit Mini Drag Move + Grid Snap + Facing
      if (dragMiniRef.current) {
        const drag = dragMiniRef.current;
        dragMiniRef.current = null;
        controls.enabled = true;
        clearOverlay();
        setDragHud(null);
        const hit = getGroundHit(e);
        if (hit) {
          const tok = st.tokens.find((t) => t.id === drag.id);
          const snapped = snapWorldToGrid(hit.x, hit.z, tok?.size || 1);
          if (Math.hypot(snapped.wx - drag.originX, snapped.wz - drag.originZ) > 0.15) {
            st.onMoveToken?.(drag.id, snapped.px, snapped.py);
            st.onRotateToken?.(drag.id, drag.rotY);
          }
        }
        return;
      }

      if (isTilePaintingRef.current) {
        isTilePaintingRef.current = false;
        lastPaintedTileRef.current = null;
        controls.enabled = true;
        return;
      }

      if (drawStartRef.current && st.isDm && (st.tool === 'fogReveal' || st.tool === 'fogHide')) {
        drawStartRef.current = null;
        controls.enabled = true;
        return;
      }

      if (drawStartRef.current && st.isCreatorMode && (st.tool === 'wall' || st.tool === 'door' || st.tool === 'secretDoor' || st.tool === 'window')) {
        controls.enabled = true;
        if (previewLineRef.current) previewLineRef.current.visible = false;
        const hit = getGroundHit(e);
        const start = drawStartRef.current;
        drawStartRef.current = null;
        if (hit) {
          const ex = Math.round(hit.x + st.gridW / 2);
          const ez = Math.round(hit.z + st.gridH / 2);
          if (start.gx !== ex || start.gz !== ez) {
            const p1 = worldToPixel(start.gx - st.gridW / 2, start.gz - st.gridH / 2, st.exactMapW, st.exactMapH, st.cellPx);
            const p2 = worldToPixel(ex - st.gridW / 2, ez - st.gridH / 2, st.exactMapW, st.exactMapH, st.cellPx);
            const wallType: WallType =
              st.tool === 'door'
                ? 'door'
                : st.tool === 'secretDoor'
                ? 'secret_door'
                : st.tool === 'window'
                ? 'window'
                : 'normal';
            const newWall: WallSegment = {
              id: `w3d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              x1: p1.x,
              y1: p1.y,
              x2: p2.x,
              y2: p2.y,
              wallType,
              blocksLight: wallType !== 'window',
              blocksSight: wallType !== 'window',
              blocksMovement: true,
              doorState: wallType === 'door' || wallType === 'secret_door' ? 'closed' : undefined,
            };
            st.onWallsChange?.([...st.walls, newWall]);
            setStatusMsg(`Staged 3D ${wallType.replace('_', ' ')}`);
          }
        }
        return;
      }

      if (dist > 6) return; // Was an orbit/pan drag, not a click

      getPointerCoords(e);

      // 1. Check Mini click
      if (minisGroupRef.current) {
        const miniHits = raycaster
          .intersectObjects(minisGroupRef.current.children, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (miniHits.length > 0) {
          let obj: THREE.Object3D | null = miniHits[0].object;
          while (obj && !obj.userData?.miniId) obj = obj.parent;
          if (obj?.userData?.miniId) {
            st.onSelectToken?.(obj.userData.miniId);
            return;
          }
        }
      }

      // 2. Check Zone Beacon click
      if (zonesGroupRef.current) {
        const zoneHits = raycaster
          .intersectObjects(zonesGroupRef.current.children, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (zoneHits.length > 0) {
          let obj: THREE.Object3D | null = zoneHits[0].object;
          while (obj && !obj.userData?.zone) obj = obj.parent;
          if (obj?.userData?.zone) {
            if (
              st.isDm &&
              st.tool === 'fogReveal' &&
              Array.isArray(obj.userData.zone.polygonPoints) &&
              obj.userData.zone.polygonPoints.length >= 6
            ) {
              st.onAddPolygonReveal?.(obj.userData.zone.polygonPoints);
              return;
            }
            st.onSelectZone?.(obj.userData.zone);
            return;
          }
        }
      }

      // 3. Check Wall / Door click
      if (wallsGroupRef.current && isLayerInteractive(mapLayersRef.current, 'walls')) {
        const wallHits = raycaster
          .intersectObjects(wallsGroupRef.current.children, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (wallHits.length > 0) {
          let obj: THREE.Object3D | null = wallHits[0].object;
          while (obj && !obj.userData?.wallId) obj = obj.parent;
          const wallId = obj?.userData?.wallId;
          if (wallId) {
            if (st.isCreatorMode && st.tool === 'eraseWall') {
              st.onWallsChange?.(st.walls.filter((w) => w.id !== wallId));
              setStatusMsg('Removed 3D wall segment');
              return;
            }
            if (st.isDm && st.tool === 'stylePaint') {
              const updated = st.walls.map((w) =>
                w.id === wallId ? { ...w, materialId: st.activeStyleMaterial } : w
              );
              st.onWallsChange?.(updated);
              return;
            }
            const clickedWall = st.walls.find((w) => w.id === wallId);
            if (clickedWall && (clickedWall.wallType === 'door' || (st.isDm && clickedWall.wallType === 'secret_door'))) {
              st.onToggleDoor?.(wallId);
              return;
            }
          }
        }
      }

      // 4. DM Creator 3D Props / Items (Style, Delete, Place)
      if (st.isCreatorMode && propsGroupRef.current && isLayerInteractive(mapLayersRef.current, 'objects') && (st.tool === 'delProp' || (st.tool === 'stylePaint' && st.styleCategory === 'pillars'))) {
        const propHits = raycaster
          .intersectObjects(propsGroupRef.current.children, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (propHits.length > 0) {
          let obj: THREE.Object3D | null = propHits[0].object;
          while (obj && !obj.userData?.propId) obj = obj.parent;
          const propId = obj?.userData?.propId as string | undefined;
          if (propId) {
            if (st.tool === 'delProp') {
              const nextProps = st.propsList.filter((p) => p.id !== propId);
              setPropsList(nextProps);
              st.emitScene3D({ props: nextProps });
              setStatusMsg('Removed 3D prop');
              return;
            }
            if (st.tool === 'stylePaint' && obj?.userData?.propType === 'pillar') {
              const nextProps = st.propsList.map((p) =>
                p.id === propId ? { ...p, materialId: st.activeStyleMaterial } : p
              );
              setPropsList(nextProps);
              st.emitScene3D({ props: nextProps });
              setStatusMsg(`Styled pillar -> ${st.activeStyleMaterial}`);
              return;
            }
          }
        }
      }

      const mappedPropType = VIEWPORT_PROP_TOOL_MAP[st.tool];
      if (
        st.isCreatorMode &&
        e.button === 0 &&
        (mappedPropType || st.tool === 'delProp')
      ) {
        const hit = getGroundHit(e);
        if (!hit) return;
        const gx = Math.floor(hit.x + st.gridW / 2);
        const gz = Math.floor(hit.z + st.gridH / 2);

        if (st.tool === 'delProp') {
          const nextProps = st.propsList.filter((p) => !(p.gx === gx && p.gz === gz));
          if (nextProps.length !== st.propsList.length) {
            setPropsList(nextProps);
            st.emitScene3D({ props: nextProps });
            setStatusMsg(`Removed prop at (${gx}, ${gz})`);
          }
          return;
        }

        const propType: PropType = mappedPropType!;
        const newProp: DungeonProp = {
          id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: propType,
          gx,
          gz,
          ...(propType === 'pillar' ? { materialId: st.defaultPillarMaterial } : {}),
        };
        const nextProps = [...st.propsList.filter((p) => !(p.gx === gx && p.gz === gz)), newProp];
        setPropsList(nextProps);
        st.emitScene3D({ props: nextProps });
        setStatusMsg(`Staged ${propType} at (${gx}, ${gz})`);
        return;
      }

      // Ground click (drag-only mini movement; no click-to-move)
    };

    const dom = renderer.domElement;
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointermove', handlePointerMove);
    dom.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('contextmenu', preventContextMenu);

    // On-demand + active animation loop (TTS keyboard camera + wall fade + torch flicker)
    let rafId = 0;
    let needsRender = true;
    const tmpVec = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const panFwd = new THREE.Vector3();
    const panRight = new THREE.Vector3();
    const panDelta = new THREE.Vector3();
    const orbitOffset = new THREE.Vector3();
    const orbitSpherical = new THREE.Spherical();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const prevCamPos = new THREE.Vector3().copy(camera.position);
    const prevTarget = new THREE.Vector3().copy(controls.target);
    const clock = new THREE.Clock();

    let isContextLost = false;
    const scheduleFrame = () => {
      if (!rafId && !document.hidden && !isContextLost) {
        rafId = requestAnimationFrame(animate);
      }
    };

    const handleWebGLContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setWebglContextLost(true);
      console.warn('[Dungeon3DViewport] WebGL context lost — pausing 3D render loop until restored.');
    };

    const handleWebGLContextRestored = () => {
      isContextLost = false;
      setWebglContextLost(false);
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
      scheduleFrame();
      console.info('[Dungeon3DViewport] WebGL context restored — resuming 3D render loop.');
    };

    dom.addEventListener('webglcontextlost', handleWebGLContextLost, false);
    dom.addEventListener('webglcontextrestored', handleWebGLContextRestored, false);

    requestRenderRef.current = () => {
      needsRender = true;
      scheduleFrame();
    };

    invalidateShadowsRef.current = () => {
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
      scheduleFrame();
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 800;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h, renderer.getPixelRatio());
      requestRenderRef.current();
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const onControlsChange = () => {
      needsRender = true;
      scheduleFrame();
    };
    controls.addEventListener('change', onControlsChange);

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        clock.getDelta(); // reset delta spike after tab switch
        requestRenderRef.current();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let lastRenderMs = 0;
    const IDLE_FRAME_INTERVAL_MS = 50; // ~20 FPS when idle; full uncapped 60+ FPS during camera/token/VFX interaction

    const animate = () => {
      rafId = 0;
      if (document.hidden) return;

      const nowMs = performance.now();
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      let keepAlive = false;
      let interactiveRender = needsRender;
      let ambientDirty = false;

      // Tabletop Simulator keyboard camera: WASD pan + Arrow keys angle/orbit
      const keys = pressedKeysRef.current;
      if (keys.size > 0 && controls.enabled) {
        keepAlive = true;
        const moveFwd = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0);
        const moveRight = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
        if (moveFwd !== 0 || moveRight !== 0) {
          camera.getWorldDirection(panFwd);
          panFwd.y = 0;
          if (panFwd.lengthSq() > 1e-6) panFwd.normalize();
          panRight.crossVectors(panFwd, worldUp).normalize();
          const dist = camera.position.distanceTo(controls.target);
          const panSpeed = Math.max(8, dist * 0.9) * dt;
          panDelta
            .set(0, 0, 0)
            .addScaledVector(panFwd, moveFwd)
            .addScaledVector(panRight, moveRight)
            .normalize()
            .multiplyScalar(panSpeed);
          camera.position.add(panDelta);
          controls.target.add(panDelta);
        }

        const yaw = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0);
        const pitch = (keys.has('arrowup') ? 1 : 0) - (keys.has('arrowdown') ? 1 : 0);
        if (yaw !== 0 || pitch !== 0) {
          orbitOffset.subVectors(camera.position, controls.target);
          orbitSpherical.setFromVector3(orbitOffset);
          orbitSpherical.theta += yaw * 1.6 * dt;
          orbitSpherical.phi = THREE.MathUtils.clamp(
            orbitSpherical.phi - pitch * 1.2 * dt,
            controls.minPolarAngle,
            controls.maxPolarAngle
          );
          orbitOffset.setFromSpherical(orbitSpherical);
          camera.position.copy(controls.target).add(orbitOffset);
        }
      }

      controls.update();

      // Tick Camera Director (preset transitions, smooth target focus, crit camera shake)
      cameraDirectorRef.current.update(dt, camera, controls);

      // BG3-style camera framing: clamp pan to playable world & smooth zoom-linked pitch envelope
      if (bg3CameraRef.current) {
        const { halfW, halfH } = worldBoundsRef.current;
        const maxX = Math.max(2, halfW * 0.96);
        const maxZ = Math.max(2, halfH * 0.96);
        const clampedX = THREE.MathUtils.clamp(controls.target.x, -maxX, maxX);
        const clampedZ = THREE.MathUtils.clamp(controls.target.z, -maxZ, maxZ);
        if (clampedX !== controls.target.x || clampedZ !== controls.target.z) {
          const dx = clampedX - controls.target.x;
          const dz = clampedZ - controls.target.z;
          controls.target.x = clampedX;
          controls.target.z = clampedZ;
          camera.position.x += dx;
          camera.position.z += dz;
        }

        // Zoom-linked pitch envelope: close zoom allows cinematic horizon views; far zoom tilts steeper
        orbitOffset.subVectors(camera.position, controls.target);
        orbitSpherical.setFromVector3(orbitOffset);
        const minD = controls.minDistance || 4;
        const maxD = Math.max(minD + 1, controls.maxDistance || 40);
        const zoomT = THREE.MathUtils.clamp((orbitSpherical.radius - minD) / (maxD - minD), 0, 1);
        const maxAllowedPhi = THREE.MathUtils.lerp(1.26, 0.88, zoomT);
        if (orbitSpherical.phi > maxAllowedPhi) {
          const alpha = 1 - Math.exp(-6.5 * Math.min(dt, 0.1));
          orbitSpherical.phi = THREE.MathUtils.lerp(orbitSpherical.phi, maxAllowedPhi, alpha);
          orbitOffset.setFromSpherical(orbitSpherical);
          camera.position.copy(controls.target).add(orbitOffset);
          camera.lookAt(controls.target);
        }
      }

      const cameraMoved =
        prevCamPos.distanceToSquared(camera.position) > 1e-7 ||
        prevTarget.distanceToSquared(controls.target) > 1e-7;
      if (cameraMoved) {
        prevCamPos.copy(camera.position);
        prevTarget.copy(controls.target);
        keepAlive = true;
        interactiveRender = true;
      }

      // Tick procedural mini kinematics (2D/remote walk cycles, attack lunges, recoil, death topple)
      if (minisMapRef.current.size > 0) {
        const hadWalks = kinematicsRef.current.isWalking();
        kinematicsRef.current.update(dt, t, Array.from(minisMapRef.current.values()));
        if (hadWalks || kinematicsRef.current.isWalking()) {
          keepAlive = true;
          interactiveRender = true;
        }
      }

      // Keep render loop alive for animated HTML5 Video battlemaps (.mp4 / .webm)
      if (terrainReliefRef.current?.isVideoMap()) {
        keepAlive = true;
        interactiveRender = true;
      }

      // Tick 3D Water / Lava / Arcane surface shader
      if (waterHandleRef.current && waterHandleRef.current.mesh.visible) {
        waterHandleRef.current.update(t);
        keepAlive = true;
        ambientDirty = true;
      }

      // Tick 3D Dungeon Atmosphere particles & Ground Mist when active
      if (atmosphereRef.current && atmosphereRef.current.group.visible) {
        atmosphereRef.current.update(t);
        keepAlive = true;
        ambientDirty = true;
      }
      if (groundMistRef.current && groundMistRef.current.mesh.visible) {
        groundMistRef.current.update(t);
        keepAlive = true;
        ambientDirty = true;
      }
      if (backdropV2Ref.current) {
        backdropV2Ref.current.update(t);
        keepAlive = true;
        ambientDirty = true;
      }
      if (torchFlamesV2Ref.current) {
        torchFlamesV2Ref.current.update(t);
        keepAlive = true;
        ambientDirty = true;
      }

      // Tick 3D Map Ping Beacons (expanding rings + vertical pulse)
      if (pingsGroupRef.current && pingsGroupRef.current.children.length > 0) {
        keepAlive = true;
        interactiveRender = true;
        for (const pingObj of pingsGroupRef.current.children) {
          const ring = pingObj.getObjectByName('ping-ring') as THREE.Mesh | undefined;
          const beam = pingObj.getObjectByName('ping-beam') as THREE.Mesh | undefined;
          const phase = ((t * 1.8) + (pingObj.userData?.phase || 0)) % 1;
          if (ring) {
            const s = 0.5 + phase * 2.2;
            ring.scale.set(s, s, 1);
            const mat = ring.material as THREE.MeshBasicMaterial;
            if (mat) mat.opacity = (1 - phase) * 0.85;
          }
          if (beam) {
            const mat = beam.material as THREE.MeshBasicMaterial;
            if (mat) mat.opacity = 0.35 + Math.sin(t * 6) * 0.15;
          }
        }
      }

      // Smooth temporal Fog of War rolling-darkness transition (~280ms)
      if (sharedWorldFogUniformsRef.current.uFogBlend.value < 1.0) {
        sharedWorldFogUniformsRef.current.uFogBlend.value = Math.min(
          1.0,
          sharedWorldFogUniformsRef.current.uFogBlend.value + Math.min(dt, 0.05) / 0.28
        );
        keepAlive = true;
        interactiveRender = true;
      }

      // Flickering torches
      if (torchLightsRef.current.length > 0) {
        keepAlive = true;
        ambientDirty = true;
        for (const entry of torchLightsRef.current) {
          entry.light.intensity =
            (entry.baseIntensity ?? 2.6) +
            Math.sin(t * 7.5 + entry.phase) * 0.35 +
            Math.cos(t * 13 + entry.phase) * 0.15;
        }
      }

      if (fogMistMatRef.current && isFogVisibleRef.current) {
        fogMistMatRef.current.uniforms.uTime.value = t;
        keepAlive = true;
        ambientDirty = true;
      }

      // Tick subtle idle hover/pulse animations and skeletal GLB mixers on minis
      if (minisMapRef.current.size > 0) {
        for (const mini of minisMapRef.current.values()) {
          if (mini.tickIdle) {
            mini.tickIdle(t);
            keepAlive = true;
            ambientDirty = true;
          }
          if (mini.tickAnimation) {
            mini.tickAnimation(dt);
            keepAlive = true;
            interactiveRender = true;
          }
        }
      }

      // Tick Hybrid 3D VFX Engine & procedural mini choreography
      if (vfxEngineRef.current) {
        const auraMoved = vfxEngineRef.current.syncAttachedPositions(
          (tokenId) => minisMapRef.current.get(tokenId)?.group.position ?? null
        );
        if (auraMoved) interactiveRender = true;
        if (vfxEngineRef.current.hasActiveAnimations()) {
          vfxEngineRef.current.update(dt);
          keepAlive = true;
          interactiveRender = true;
        }
      }

      // Tick 3D Environmental Animations (synced from 2D boardAnimatedFeatures)
      if (animatedFeaturesMgrRef.current && animatedFeaturesMgrRef.current.hasActiveFeatures()) {
        animatedFeaturesMgrRef.current.update(dt);
        keepAlive = true;
        ambientDirty = true;
      }

      // Camera-occlusion wall fade
      if (wallFadeEntriesRef.current.length > 0) {
        camDir.subVectors(controls.target, camera.position);
        const camDist = camDir.length();
        camDir.normalize();

        const fadeActive = wallFadeEnabledRef.current && wallModeRef.current === 'full';
        for (const entry of wallFadeEntriesRef.current) {
          if (!entry.midpoint) continue;
          tmpVec.subVectors(entry.midpoint, camera.position);
          const proj = tmpVec.dot(camDir);
          const betweenCamAndTarget = fadeActive && proj > 0 && proj < camDist - 0.5;
          const targetOpacity = betweenCamAndTarget ? 0.2 : 1;
          for (const mat of entry.materials) {
            if (Math.abs(mat.opacity - targetOpacity) > 0.01) {
              mat.opacity += (targetOpacity - mat.opacity) * 0.18;
              mat.transparent = mat.opacity < 0.99;
              mat.depthWrite = mat.opacity >= 0.98;
              keepAlive = true;
              interactiveRender = true;
            }
          }
        }
      }

      const shouldRenderNow =
        interactiveRender || (ambientDirty && nowMs - lastRenderMs >= IDLE_FRAME_INTERVAL_MS);

      if (shouldRenderNow) {
        needsRender = false;
        lastRenderMs = nowMs;
        if (showPerfHudRef.current) perfFramesRef.current += 1;
        const shake = vfxEngineRef.current?.getCameraShakeOffset();
        const hasShake = shake && shake.lengthSq() > 1e-8;
        if (hasShake) camera.position.add(shake);
        if (composerRef.current) {
          composerRef.current.update(performance.now() * 0.001);
          composerRef.current.render();
        } else {
          renderer.render(scene, camera);
        }
        if (hasShake) camera.position.sub(shake);
      }

      if (keepAlive) {
        scheduleFrame();
      }
    };
    scheduleFrame();

    return () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      resizeObs.disconnect();
      controls.removeEventListener('change', onControlsChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('contextmenu', preventContextMenu);
      dom.removeEventListener('webglcontextlost', handleWebGLContextLost);
      dom.removeEventListener('webglcontextrestored', handleWebGLContextRestored);
      controls.dispose();
      disposeIBL();
      vfxEngine.dispose();
      vfxEngineRef.current = null;
      animatedFeaturesMgr.dispose();
      animatedFeaturesMgrRef.current = null;
      standaloneRuler.dispose();
      standaloneRulerRef.current = null;
      spellAoePreview.dispose();
      spellAoePreviewRef.current = null;
      composer.dispose();
      composerRef.current = null;
      fogRenderer.dispose();
      fogMaskRendererRef.current = null;
      rendererRef.current = null;
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  // Tabletop Simulator keyboard camera controls: WASD pan, Arrow keys angle, Spacebar reset, Z quick-zoom
  useEffect(() => {
    const camKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
    const isTypingTarget = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();

      if (e.key === 'Escape') {
        standaloneRulerRef.current?.clear();
        spellAoePreviewRef.current?.clear();
        measureStartRef.current = null;
        setTool('orbit');
        latestRef.current.onCancelTargeting?.();
        requestRenderRef.current();
        return;
      }

      // 3D Undo / Redo (Ctrl+Z / Ctrl+Y / Cmd+Shift+Z)
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          undoRedoHandlersRef.current.redo();
        } else {
          undoRedoHandlersRef.current.undo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        undoRedoHandlersRef.current.redo();
        return;
      }

      // M: Toggle 3D Measurement Ruler
      if (key === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setTool((prev) => {
          if (prev === 'measure') {
            standaloneRulerRef.current?.clear();
            measureStartRef.current = null;
            requestRenderRef.current();
            return 'orbit';
          }
          return 'measure';
        });
        return;
      }

      // F: Focus camera on active combatant or selected token
      if (key === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const st = latestRef.current;
        const focusId = st.selectedTokenId || st.activeCombatantId || st.claimedTokenId;
        const mini = focusId ? minisMapRef.current.get(focusId) : null;
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (mini && camera && controls) {
          const tPos = mini.group.position.clone();
          const offset = camera.position.clone().sub(controls.target);
          const dist = Math.min(Math.max(offset.length(), 9), 18);
          offset.normalize().multiplyScalar(dist);
          controls.target.copy(tPos);
          camera.position.copy(tPos).add(offset);
          controls.update();
          requestRenderRef.current();
        }
        return;
      }

      // 1 / 2 / 3: Camera presets (Isometric / Top-Down Tactical / Dramatic Low-Angle)
      if ((key === '1' || key === '2' || key === '3') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (camera && controls) {
          const tgt = controls.target.clone();
          if (key === '1') {
            camera.position.set(tgt.x, tgt.y + 18, tgt.z + 18);
          } else if (key === '2') {
            camera.position.set(tgt.x, tgt.y + 28, tgt.z + 2.5);
          } else {
            camera.position.set(tgt.x + 11, tgt.y + 7, tgt.z + 11);
          }
          controls.update();
          requestRenderRef.current();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (camera && controls) {
          quickZoomSavedRef.current = null;
          camera.position.set(0, 18, 18);
          controls.target.set(0, 0, 0);
          controls.update();
          requestRenderRef.current();
        }
        return;
      }

      if (key === 'z' && !e.ctrlKey && !e.metaKey) {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls) return;
        if (quickZoomSavedRef.current) {
          camera.position.copy(quickZoomSavedRef.current.pos);
          controls.target.copy(quickZoomSavedRef.current.target);
          quickZoomSavedRef.current = null;
          controls.update();
        } else {
          const targetPt = lastGroundHoverRef.current || controls.target.clone();
          quickZoomSavedRef.current = {
            pos: camera.position.clone(),
            target: controls.target.clone(),
          };
          const dir = camera.position.clone().sub(controls.target).normalize();
          controls.target.copy(targetPt);
          camera.position.copy(targetPt).addScaledVector(dir, 8);
          controls.update();
        }
        requestRenderRef.current();
        return;
      }

      if (camKeys.has(key)) {
        if (key.startsWith('arrow')) e.preventDefault();
        pressedKeysRef.current.add(key);
        requestRenderRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => pressedKeysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.mouseButtons.LEFT = cameraControlsActive
      ? THREE.MOUSE.PAN
      : (null as unknown as THREE.MOUSE);
  }, [cameraControlsActive]);

  // Sync 3.1 performanceMode ('performance' | 'balanced' | 'ultra') -> 3D qualityTier
  useEffect(() => {
    if (!performanceMode) return;
    const mapped: 'low' | 'medium' | 'high' =
      performanceMode === 'performance'
        ? 'low'
        : performanceMode === 'ultra'
        ? 'high'
        : 'medium';
    setQualityTier((prev) => (prev === mapped ? prev : mapped));
  }, [performanceMode]);

  // Trigger 3D Camera Shake on Critical Hits / Heavy Impacts from 3.1
  useEffect(() => {
    if (isShaking) {
      cameraDirectorRef.current.triggerShake(0.32, 0.42);
      requestRenderRef.current();
    }
  }, [isShaking]);

  // Focus 3D Camera when cameraFocusTarget is updated (e.g. Recenter button or C key)
  useEffect(() => {
    if (!cameraFocusTarget) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const wPos = pixelToWorld(
      cameraFocusTarget.x,
      cameraFocusTarget.y,
      exactMapW,
      exactMapH,
      cellPx
    );
    const ty = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(wPos.x, wPos.z) : 0;
    cameraDirectorRef.current.focusOn(wPos.x, ty, wPos.z, camera, controls);
    requestRenderRef.current();
  }, [cameraFocusTarget, exactMapW, exactMapH, cellPx]);

  // Helper to smoothly center 3D camera on the user's claimed or selected token
  const focusOnActiveHero = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const focusId = selectedTokenId || claimedTokenId || activeCombatantId;
    const tok =
      (focusId && tokens.find((t) => t.id === focusId)) ||
      tokens.find((t) => t.isPlayer || t.category === 'character') ||
      tokens[0];
    if (!tok) return;
    const halfPx = ((tok.size || 1) * cellPx) / 2;
    const wPos = pixelToWorld(tok.x + halfPx, tok.y + halfPx, exactMapW, exactMapH, cellPx);
    const ty = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(wPos.x, wPos.z) : 0;
    cameraDirectorRef.current.focusOn(wPos.x, ty, wPos.z, camera, controls);
    requestRenderRef.current();
  }, [selectedTokenId, claimedTokenId, activeCombatantId, tokens, cellPx, exactMapW, exactMapH]);

  // Helper to apply a CameraDirector3D preset ('isometric' | 'dramatic' | 'topdown')
  const applyCameraPreset = useCallback(
    (preset: CameraPresetMode) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const span = Math.max(gridW, gridH);
      cameraDirectorRef.current.setPreset(preset, controls, span);
      requestRenderRef.current();
    },
    [gridW, gridH]
  );

  // Q / E keyboard rotation for selected mini + C to recenter camera + Escape to cancel targeting
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (e.key === 'Escape' && (activeTargetingAction || activeEquippedAsset)) {
        onCancelTargeting?.();
        return;
      }
      if (key === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        focusOnActiveHero();
        return;
      }
      if (!selectedTokenId || !onRotateToken) return;
      if (key === 'q' || key === 'e') {
        const tok = tokens.find((t) => t.id === selectedTokenId);
        if (!tok) return;
        const delta = key === 'q' ? Math.PI / 4 : -Math.PI / 4;
        const nextRot = (tok.rotationY ?? 0) + delta;
        onRotateToken(tok.id, nextRot);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    selectedTokenId,
    tokens,
    onRotateToken,
    activeTargetingAction,
    activeEquippedAsset,
    onCancelTargeting,
    focusOnActiveHero,
  ]);

  // Visual preset & mood lighting sync
  useEffect(() => {
    try {
      localStorage.setItem('mw3d_visual_preset', visualPreset);
    } catch {
      // ignore storage errors
    }
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    if (renderer && scene) {
      applyVisualPresetToScene({
        preset: visualPreset,
        renderer,
        scene,
        ambientLight: ambientLightRef.current,
        hemiLight: hemiLightRef.current,
        dirLight: dirLightRef.current,
        moodLightOverride: moodLight,
      });
    }
    composerRef.current?.applyPreset(visualPreset);
    invalidateShadowsRef.current();
  }, [visualPreset, moodLight]);

  // Auto-select matching V2 biome when changing scenes
  useEffect(() => {
    setProtoBiome(inferBiomeFromScene(sceneTitle, mapUrl, waterMode));
  }, [sceneId, sceneTitle, mapUrl, waterMode]);

  // Sync BG3 camera bounds & dynamic zoom ceiling with playable map span
  useEffect(() => {
    worldBoundsRef.current = { halfW: gridW * 0.5, halfH: gridH * 0.5 };
    const active = prototypeV2Enabled && bg3CameraEnabled;
    bg3CameraRef.current = active;
    const controls = controlsRef.current;
    if (controls) {
      if (active) {
        const span = Math.max(gridW, gridH);
        controls.maxDistance = Math.max(18, Math.min(46, span * 1.15));
      } else {
        controls.maxDistance = 85;
      }
    }
  }, [prototypeV2Enabled, bg3CameraEnabled, gridW, gridH]);

  // Prototype V2: Biome Sky Dome + Matching IBL + Diorama Plinth / Abyss Framing (isolated from Classic 3D)
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    if (!prototypeV2Enabled) {
      if (backdropV2Ref.current) {
        scene.remove(backdropV2Ref.current.group);
        backdropV2Ref.current.dispose();
        backdropV2Ref.current = null;
        // Restore Classic 3D visual preset cleanly
        applyVisualPresetToScene({
          preset: visualPreset,
          renderer,
          scene,
          ambientLight: ambientLightRef.current,
          hemiLight: hemiLightRef.current,
          dirLight: dirLightRef.current,
          moodLightOverride: moodLight,
        });
        invalidateShadowsRef.current();
      }
      return;
    }

    const handle = createBiomeBackdropV2({
      worldW: gridW,
      worldH: gridH,
      initialBiome: protoBiome,
      initialFrameStyle: protoFrameStyle,
    });
    scene.add(handle.group);
    handle.applyBiome(protoBiome, renderer, scene, {
      dirLight: dirLightRef.current,
      hemiLight: hemiLightRef.current,
    });
    backdropV2Ref.current = handle;
    invalidateShadowsRef.current();

    return () => {
      scene.remove(handle.group);
      handle.dispose();
      if (backdropV2Ref.current === handle) {
        backdropV2Ref.current = null;
      }
    };
  }, [prototypeV2Enabled, gridW, gridH, protoBiome, protoFrameStyle, visualPreset, moodLight]);

  // Prototype V2: Animated Shader Torch Flames + Altar God-Rays + Auto Room Dressing (Cobwebs & Rubble)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (!prototypeV2Enabled || !protoDressingEnabled) {
      if (torchFlamesV2Ref.current) {
        scene.remove(torchFlamesV2Ref.current.group);
        torchFlamesV2Ref.current.dispose();
        torchFlamesV2Ref.current = null;
      }
      if (roomDressingV2Ref.current) {
        scene.remove(roomDressingV2Ref.current.group);
        roomDressingV2Ref.current.dispose();
        roomDressingV2Ref.current = null;
      }
      return;
    }

    const flamesHandle = createTorchFlamesV2({
      props: effectivePropsList,
      gridW,
      gridH,
      accentHex: PROTOTYPE_BIOMES[protoBiome].windowShaftHex,
    });
    const dressingHandle = buildRoomDressingV2(walls, {
      mapWidth: exactMapW,
      mapHeight: exactMapH,
      gridSize: cellPx,
      displayMode: wallMode,
    });
    scene.add(flamesHandle.group, dressingHandle.group);
    torchFlamesV2Ref.current = flamesHandle;
    roomDressingV2Ref.current = dressingHandle;

    return () => {
      scene.remove(flamesHandle.group, dressingHandle.group);
      flamesHandle.dispose();
      dressingHandle.dispose();
      if (torchFlamesV2Ref.current === flamesHandle) torchFlamesV2Ref.current = null;
      if (roomDressingV2Ref.current === dressingHandle) roomDressingV2Ref.current = null;
    };
  }, [
    prototypeV2Enabled,
    protoDressingEnabled,
    effectivePropsList,
    walls,
    gridW,
    gridH,
    exactMapW,
    exactMapH,
    cellPx,
    wallMode,
    protoBiome,
  ]);

  // Graphics quality tier (pixel ratio + shadow map resolution + post-processing)
  useEffect(() => {
    try {
      localStorage.setItem('mw3d_quality_tier', qualityTier);
    } catch {
      // ignore storage errors
    }
    qualityTierRef.current = qualityTier;
    vfxEngineRef.current?.setQualityTier(qualityTier);
    composerRef.current?.setQualityTier(qualityTier);
    const renderer = rendererRef.current;
    const dirLight = dirLightRef.current;
    if (!renderer || !dirLight) return;

    const dpr =
      qualityTier === 'low' ? 1 : qualityTier === 'medium' ? Math.min(window.devicePixelRatio, 1.25) : Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(dpr);
    const w = renderer.domElement.clientWidth || 1200;
    const h = renderer.domElement.clientHeight || 800;
    composerRef.current?.setSize(w, h, dpr);
    const shadowsEnabled = qualityTier !== 'low';
    renderer.shadowMap.enabled = shadowsEnabled;
    dirLight.castShadow = shadowsEnabled;
    const shadowSize = qualityTier === 'high' ? 2048 : 1024;
    if (dirLight.shadow.mapSize.x !== shadowSize) {
      dirLight.shadow.mapSize.set(shadowSize, shadowSize);
      dirLight.shadow.map?.dispose();
      dirLight.shadow.map = null;
    }
    invalidateShadowsRef.current();
  }, [qualityTier]);

  // Update terrain relief displacement scale without rebuilding floor geometry or reloading textures
  useEffect(() => {
    if (terrainReliefRef.current) {
      terrainReliefRef.current.setReliefScale(reliefStrength);
      requestRenderRef.current();
    }
  }, [reliefStrength]);

  // Wake render loop when wallFade or wallMode toggles
  useEffect(() => {
    requestRenderRef.current();
  }, [wallFadeEnabled, wallMode]);

  // Rebuild Floor (Map Relief OR 3D Tiles)
  useEffect(() => {
    const floorGroup = floorGroupRef.current;
    const scene = sceneRef.current;
    if (!floorGroup || !scene) return;

    while (floorGroup.children.length > 0) {
      floorGroup.remove(floorGroup.children[0]);
    }
    if (terrainReliefRef.current) {
      terrainReliefRef.current.dispose();
      terrainReliefRef.current = null;
    }
    if (gridHelperRef.current) {
      scene.remove(gridHelperRef.current);
      gridHelperRef.current.geometry.dispose();
      (gridHelperRef.current.material as THREE.Material).dispose();
      gridHelperRef.current = null;
    }

    const planeW = exactMapW / cellPx;
    const planeH = exactMapH / cellPx;
    let disposed = false;
    let slabGeo: THREE.BoxGeometry | null = null;
    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    const loadedTextures: THREE.Texture[] = [];

    if (floorMode === 'map' && mapUrl && !mapLoadError) {
      setMapTextureLoading(true);
      const handle = buildTerrainReliefFloor({
        mapUrl,
        worldW: planeW,
        worldH: planeH,
        initialReliefScale: reliefStrength,
        maxAnisotropy: rendererRef.current?.capabilities.getMaxAnisotropy() || 16,
        onReliefReady: ({ naturalWidth, naturalHeight }) => {
          setMapTextureLoading(false);
          if (!mapWidth || !mapHeight) {
            setNaturalDims({ w: naturalWidth, h: naturalHeight });
          }
          setReliefVersion((v) => v + 1);
          invalidateShadowsRef.current();
        },
        onLoadError: () => {
          setMapTextureLoading(false);
          setMapLoadError(true);
          setFloorMode('tiles');
          setStatusMsg('Map image unavailable — fell back to 3D Zone Tiles.');
        },
      });
      terrainReliefRef.current = handle;
      floorGroup.add(handle.mesh);
      if (fogMaskRendererRef.current) {
        attachWorldFogToObject3D(
          floorGroup,
          fogMaskRendererRef.current.texture,
          fogMaskRendererRef.current.prevTexture,
          sharedWorldFogUniformsRef.current,
          patchedFogMaterialsRef.current
        );
      }
    } else {
      // Render 3D Tile slabs with 2K PBR maps, POM, and reflective wet puddles
      slabGeo = new THREE.BoxGeometry(0.98, 0.12, 0.98);
      if (slabGeo.attributes.uv) slabGeo.setAttribute('uv1', slabGeo.attributes.uv);
      const texLoader = new THREE.TextureLoader();

      const getMat = (matId: TileMaterialId) => {
        if (matCache.has(matId)) return matCache.get(matId)!;
        const def = TILE_MATERIALS[matId] || TILE_MATERIALS.stone;
        const pbr = getFloorPbrBundle(matId, 1, 1);
        const hasPbr = Boolean(pbr?.normalMap);
        const floorTint =
          matId === 'wood' ? 0x91745c : matId === 'crypt' ? 0x8e99a8 : 0xa8a49c;
        const mat = new THREE.MeshStandardMaterial({
          color: pbr?.map ? new THREE.Color(floorTint) : new THREE.Color(def.fallbackColor),
          map: pbr?.map ?? null,
          normalMap: pbr?.normalMap ?? null,
          normalScale: pbr?.normalMap
            ? new THREE.Vector2(pbr.normalScale, pbr.normalScale)
            : undefined,
          roughnessMap: pbr?.armMap ?? null,
          aoMap: pbr?.armMap ?? null,
          aoMapIntensity: pbr?.aoMapIntensity ?? 1.2,
          roughness: hasPbr ? Math.max(0.82, def.roughness) : def.roughness,
          metalness: 0.06,
          emissive: def.emissiveColor ? new THREE.Color(def.emissiveColor) : new THREE.Color(0x000000),
          emissiveIntensity: def.emissiveIntensity ?? 0,
        });
        if (hasPbr) {
          applyGrimdarkSurfaceShader(mat, {
            mode: 'floor',
            heightMap: pbr?.dispMap ?? null,
            pomScale: pbr?.pomScale ?? 0.02,
            puddleStrength: matId === 'wood' ? 0.18 : 0.45,
          });
        } else if (def.textureUrl) {
          texLoader.load(def.textureUrl, (t) => {
            if (disposed) {
              t.dispose();
              return;
            }
            t.colorSpace = THREE.SRGBColorSpace;
            loadedTextures.push(t);
            mat.map = t;
            mat.color.set(0xffffff);
            mat.needsUpdate = true;
            requestRenderRef.current();
          });
        }
        matCache.set(matId, mat);
        return mat;
      };

      // Group tiles by materialId and batch into InstancedMesh (1 draw call per material)
      const tilesByMat = new Map<TileMaterialId, Array<{ gx: number; gz: number }>>();
      tiles.forEach((matId, key) => {
        const { gx, gz } = parseTileKey(key);
        let list = tilesByMat.get(matId);
        if (!list) {
          list = [];
          tilesByMat.set(matId, list);
        }
        list.push({ gx, gz });
      });

      const dummy = new THREE.Object3D();
      tilesByMat.forEach((coords, matId) => {
        const inst = new THREE.InstancedMesh(slabGeo!, getMat(matId), coords.length);
        inst.receiveShadow = true;
        for (let i = 0; i < coords.length; i++) {
          const { gx, gz } = coords[i];
          dummy.position.set(gx - gridW / 2 + 0.5, -0.06, gz - gridH / 2 + 0.5);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        floorGroup.add(inst);
      });
    }

    if (showGrid) {
      const pts: number[] = [];
      const startX = (((gridOffsetX || 0) % cellPx) + cellPx) % cellPx;
      const startY = (((gridOffsetY || 0) % cellPx) + cellPx) % cellPx;
      const yElev = 0.025;

      for (let px = startX; px <= exactMapW + 0.5; px += cellPx) {
        const a = pixelToWorld(px, 0, exactMapW, exactMapH, cellPx);
        const b = pixelToWorld(px, exactMapH, exactMapW, exactMapH, cellPx);
        pts.push(a.x, yElev, a.z, b.x, yElev, b.z);
      }
      for (let py = startY; py <= exactMapH + 0.5; py += cellPx) {
        const a = pixelToWorld(0, py, exactMapW, exactMapH, cellPx);
        const b = pixelToWorld(exactMapW, py, exactMapW, exactMapH, cellPx);
        pts.push(a.x, yElev, a.z, b.x, yElev, b.z);
      }

      const gridGeo = new THREE.BufferGeometry();
      gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const gridMat = new THREE.LineBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.35,
      });
      const gridLines = new THREE.LineSegments(gridGeo, gridMat);
      scene.add(gridLines);
      gridHelperRef.current = gridLines;
    }

    invalidateShadowsRef.current();

    return () => {
      disposed = true;
      slabGeo?.dispose();
      matCache.forEach((m) => m.dispose());
      matCache.clear();
      loadedTextures.forEach((t) => t.dispose());
    };
  }, [floorMode, mapUrl, mapLoadError, exactMapW, exactMapH, cellPx, tiles, gridW, gridH, gridOffsetX, gridOffsetY, showGrid, mapWidth, mapHeight]);

  // Rebuild Walls (hiding secret_door styling in Player view)
  useEffect(() => {
    const wg = wallsGroupRef.current;
    if (!wg) return;

    const effectiveWalls = isDm
      ? walls
      : walls.map((w) =>
          w.wallType === 'secret_door' && w.doorState !== 'open'
            ? { ...w, wallType: 'normal' as WallType }
            : w
        );

    const { active: reconciledForged } = reconcileForgedWallsWith2D(
      forgedWalls,
      effectiveWalls,
      cellPx
    );

    const reliefEntries = effectiveWalls
      .map((w) => ({ wall: w, asset: reconciledForged[w.id] }))
      .filter(
        (entry): entry is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(
            entry.asset &&
              entry.asset.renderMode === 'relief' &&
              (entry.asset.reliefTextureUrl || entry.asset.conceptImageUrl || entry.asset.sourceStripUrl)
          )
      );
    const glbEntries = effectiveWalls
      .map((w) => ({ wall: w, asset: reconciledForged[w.id] }))
      .filter(
        (entry): entry is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(entry.asset && entry.asset.renderMode !== 'relief' && entry.asset.glbUrl)
      );

    const reliefIds = new Set(reliefEntries.map((e) => e.wall.id));
    const glbIds = new Set(glbEntries.map((e) => e.wall.id));

    // Standard walls exclude relief (instant) and GLB walls; GLB walls get per-wall instant placeholders that swap out on load (zero-gap toggle!)
    const standardWalls = effectiveWalls.filter((w) => !reliefIds.has(w.id) && !glbIds.has(w.id));

    const wallBuilder = prototypeV2Enabled ? buildArchitecturalWallsV2 : buildExtrudedWalls;
    const { group, fadeEntries, dispose } = wallBuilder(standardWalls, {
      mapWidth: exactMapW,
      mapHeight: exactMapH,
      gridSize: cellPx,
      displayMode: wallMode,
      wallStyle: 'stone' as WallStyle,
      defaultWallMaterial,
      defaultDoorMaterial,
      ...(prototypeV2Enabled
        ? { windowShaftColor: PROTOTYPE_BIOMES[protoBiome].windowShaftHex }
        : {}),
    });
    wallFadeEntriesRef.current = fadeEntries;
    while (wg.children.length > 0) wg.remove(wg.children[0]);
    wg.add(group);

    let cancelled = false;
    const extraDisposables: Array<() => void> = [];
    const forgedGroup = new THREE.Group();
    forgedGroup.name = 'forged-3d-walls';
    wg.add(forgedGroup);

    // 1. Mount Zero-Credit 3D Relief Walls synchronously (0ms load)
    for (const { wall, asset } of reliefEntries) {
      const reliefInstance = buildReliefWallInstance(wall, asset, {
        mapWidth: exactMapW,
        mapHeight: exactMapH,
        gridSize: cellPx,
        displayMode: wallMode,
      });
      if (reliefInstance) forgedGroup.add(reliefInstance);
    }

    // 1b. Mount auto-corner stone pillars at shared forged wall vertices
    const cornerPillars = buildCornerPillarsForWalls(effectiveWalls, reconciledForged, {
      mapWidth: exactMapW,
      mapHeight: exactMapH,
      gridSize: cellPx,
      displayMode: wallMode,
    });
    forgedGroup.add(cornerPillars);

    // 2. Mount instant extruded placeholders for GLB walls, then swap out cleanly on exact load frame
    if (glbEntries.length > 0) {
      Promise.all(
        glbEntries.map(async ({ wall, asset }) => {
          const placeholder = wallBuilder([wall], {
            mapWidth: exactMapW,
            mapHeight: exactMapH,
            gridSize: cellPx,
            displayMode: wallMode,
            wallStyle: 'stone' as WallStyle,
            defaultWallMaterial,
            defaultDoorMaterial,
            ...(prototypeV2Enabled
              ? { windowShaftColor: PROTOTYPE_BIOMES[protoBiome].windowShaftHex }
              : {}),
          });
          forgedGroup.add(placeholder.group);
          extraDisposables.push(placeholder.dispose);

          try {
            const template = await loadForgedWallTemplate(asset.glbUrl!);
            if (cancelled) return;
            const instance = buildAlignedForgedWallInstance(template, wall, asset, {
              mapWidth: exactMapW,
              mapHeight: exactMapH,
              gridSize: cellPx,
              displayMode: wallMode,
            });
            if (instance && !cancelled) {
              forgedGroup.remove(placeholder.group);
              placeholder.dispose();
              forgedGroup.add(instance);
            }
          } catch (err) {
            console.warn(`[3D Wall Forge] Failed to load forged GLB for wall ${wall.id} (keeping placeholder):`, err);
          }
        })
      ).then(() => {
        if (!cancelled) {
          invalidateShadowsRef.current();
          requestRenderRef.current();
        }
      });
    }

    invalidateShadowsRef.current();
    return () => {
      cancelled = true;
      dispose();
      extraDisposables.forEach((fn) => fn());
    };
  }, [
    walls,
    forgedWalls,
    exactMapW,
    exactMapH,
    cellPx,
    wallMode,
    defaultWallMaterial,
    defaultDoorMaterial,
    isDm,
    prototypeV2Enabled,
    protoBiome,
  ]);

  // Sync 3D Map Maker layer visibility in live 3D viewport (strictly 3D-only; never mutates 2D)
  useEffect(() => {
    if (wallsGroupRef.current) {
      wallsGroupRef.current.visible = mapLayers.walls.visible;
    }
    if (propsGroupRef.current) {
      propsGroupRef.current.visible = mapLayers.objects.visible;
    }
    if (minisGroupRef.current) {
      minisGroupRef.current.visible = mapLayers.tokens.visible;
    }
    if (groundMistRef.current) {
      groundMistRef.current.mesh.visible = mapLayers.effects.visible;
    }
    if (torchFlamesV2Ref.current) {
      torchFlamesV2Ref.current.group.visible = mapLayers.effects.visible;
    }
    requestRenderRef.current();
  }, [mapLayers, walls, effectivePropsList]);

  // Rebuild 3D Props (including materialized 2D boardAnimatedFeatures torches/portals)
  useEffect(() => {
    const pg = propsGroupRef.current;
    if (!pg) return;
    while (pg.children.length > 0) pg.remove(pg.children[0]);
    const built = buildDungeonProps(effectivePropsList, gridW, gridH, null, defaultPillarMaterial);
    torchLightsRef.current = built.torchLights;
    pg.add(built.group);
    invalidateShadowsRef.current();
    return () => {
      torchLightsRef.current = [];
      built.dispose();
    };
  }, [effectivePropsList, gridW, gridH, defaultPillarMaterial]);

  // Rebuild 3D Elevated Platforms (balconies, timber bridges, stone daises)
  useEffect(() => {
    const plg = platformsGroupRef.current;
    if (!plg) return;
    while (plg.children.length > 0) plg.remove(plg.children[0]);
    if (platformsHandleRef.current) {
      platformsHandleRef.current.dispose();
      platformsHandleRef.current = null;
    }
    if (!platformsList || platformsList.length === 0) {
      requestRenderRef.current();
      return;
    }
    const built = buildElevatedPlatforms3D(platformsList as BlueprintPlatform[], gridW, gridH);
    platformsHandleRef.current = built;
    plg.add(built.group);
    if (fogMaskRendererRef.current) {
      attachWorldFogToObject3D(
        plg,
        fogMaskRendererRef.current.texture,
        fogMaskRendererRef.current.prevTexture,
        sharedWorldFogUniformsRef.current,
        patchedFogMaterialsRef.current
      );
    }
    invalidateShadowsRef.current();
    return () => {
      platformsHandleRef.current = null;
      built.dispose();
    };
  }, [platformsList, gridW, gridH]);

  // Rebuild & Sync 3D Water / Lava / Arcane Surface Shader Plane
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (waterHandleRef.current) {
      scene.remove(waterHandleRef.current.mesh);
      waterHandleRef.current.dispose();
      waterHandleRef.current = null;
    }
    const planeW = exactMapW / cellPx;
    const planeH = exactMapH / cellPx;
    const handle = createWaterPlane3D({
      worldW: planeW,
      worldH: planeH,
      waterLevel,
      reliefScale: reliefStrength,
      mode: (waterMode || 'off') as WaterSurfaceMode,
      heightTexture: terrainReliefRef.current?.heightTexture || null,
    });
    waterHandleRef.current = handle;
    scene.add(handle.mesh);
    requestRenderRef.current();
    return () => {
      scene.remove(handle.mesh);
      handle.dispose();
      if (waterHandleRef.current === handle) {
        waterHandleRef.current = null;
      }
    };
  }, [exactMapW, exactMapH, cellPx, reliefVersion]);

  useEffect(() => {
    const handle = waterHandleRef.current;
    if (!handle) return;
    handle.setMode((waterMode || 'off') as WaterSurfaceMode);
    handle.setWaterLevel(waterLevel);
    handle.setReliefScale(reliefStrength);
    handle.setHeightTexture(terrainReliefRef.current?.heightTexture || null);
    requestRenderRef.current();
  }, [waterMode, waterLevel, reliefStrength, reliefVersion]);

  // Rebuild & Sync 3D Atmosphere Particles & Ground Mist (synced with 3.1 boardWeatherEffect)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const planeW = exactMapW / cellPx;
    const planeH = exactMapH / cellPx;
    const atmo = createDungeonAtmosphere({
      worldW: planeW,
      worldH: planeH,
      count: qualityTier === 'low' ? 90 : 220,
      mode: 'dust',
    });
    const mist = createDungeonGroundMist({
      worldW: planeW,
      worldH: planeH,
      opacity: 0.18,
    });
    atmosphereRef.current = atmo;
    groundMistRef.current = mist;
    scene.add(atmo.group);
    scene.add(mist.mesh);
    requestRenderRef.current();
    return () => {
      scene.remove(atmo.group);
      scene.remove(mist.mesh);
      atmo.dispose();
      mist.dispose();
      atmosphereRef.current = null;
      groundMistRef.current = null;
    };
  }, [exactMapW, exactMapH, cellPx, qualityTier]);

  useEffect(() => {
    const atmo = atmosphereRef.current;
    const mist = groundMistRef.current;
    if (!atmo || !mist) return;
    const weather = (boardWeatherEffect || 'none').toLowerCase();
    if (weather === 'embers' || weather === 'ash' || waterMode === 'lava') {
      atmo.setMode('embers');
      atmo.group.visible = true;
      mist.setIntensity(0.14);
    } else if (weather === 'snow' || weather === 'rain' || waterMode === 'arcane') {
      atmo.setMode('arcane');
      atmo.group.visible = true;
      mist.setIntensity(0.24);
    } else if (weather === 'fog') {
      atmo.setMode('dust');
      atmo.group.visible = true;
      mist.setIntensity(0.36);
    } else {
      atmo.setMode('dust');
      atmo.group.visible = qualityTier !== 'low';
      mist.setIntensity(qualityTier === 'low' ? 0 : 0.14);
    }
    requestRenderRef.current();
  }, [boardWeatherEffect, waterMode, qualityTier]);

  // Render 3D Map Ping Beacons & Focus Camera on Shift+Hold Pings
  useEffect(() => {
    const pg = pingsGroupRef.current;
    if (!pg) return;
    while (pg.children.length > 0) {
      const ch = pg.children[0] as any;
      pg.remove(ch);
      ch.traverse?.((node: any) => {
        node.geometry?.dispose?.();
        node.material?.dispose?.();
      });
    }
    if (!mapPings || mapPings.length === 0) {
      requestRenderRef.current();
      return;
    }

    mapPings.forEach((ping, idx) => {
      const wPos = pixelToWorld(ping.x, ping.y, exactMapW, exactMapH, cellPx);
      const ty = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(wPos.x, wPos.z) : 0;
      const color = new THREE.Color(ping.color || '#f59e0b');

      const holder = new THREE.Group();
      holder.position.set(wPos.x, ty + 0.04, wPos.z);
      holder.userData = { pingId: ping.id, phase: idx * 0.27 };

      const ringGeo = new THREE.RingGeometry(0.35, 0.52, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.name = 'ping-ring';
      holder.add(ringMesh);

      const beamGeo = new THREE.CylinderGeometry(0.08, 0.22, 4.5, 18, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.name = 'ping-beam';
      beamMesh.position.y = 2.25;
      holder.add(beamMesh);

      pg.add(holder);

      if (!seenPingIdsRef.current.has(ping.id)) {
        seenPingIdsRef.current.add(ping.id);
        if (ping.pullCamera && cameraRef.current && controlsRef.current) {
          cameraDirectorRef.current.focusOn(
            wPos.x,
            ty,
            wPos.z,
            cameraRef.current,
            controlsRef.current
          );
        }
      }
    });

    requestRenderRef.current();
  }, [mapPings, exactMapW, exactMapH, cellPx]);

  // Rebuild 3D Room Zone Beacons
  useEffect(() => {
    const zg = zonesGroupRef.current;
    if (!zg) return;
    while (zg.children.length > 0) zg.remove(zg.children[0]);
    if (!showZones || roomAnnotations.length === 0) {
      requestRenderRef.current();
      return;
    }

    const visibleZones = isDm
      ? roomAnnotations
      : roomAnnotations.filter((z) => z.visibleToPlayers !== false);

    if (visibleZones.length === 0) {
      requestRenderRef.current();
      return;
    }

    // Share one geometry and two materials across all zone beacons
    const beaconGeo = new THREE.OctahedronGeometry(0.24, 0);
    const normalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });

    for (const z of visibleZones) {
      const cxPct = z.bounds ? z.bounds.x + z.bounds.width / 2 : 50;
      const cyPct = z.bounds ? z.bounds.y + z.bounds.height / 2 : 50;
      const worldPos = pixelToWorld(
        (cxPct / 100) * exactMapW,
        (cyPct / 100) * exactMapH,
        exactMapW,
        exactMapH,
        cellPx
      );
      const hY = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(worldPos.x, worldPos.z) : 0;

      const mesh = new THREE.Mesh(beaconGeo, z.isHazard ? hazardMat : normalMat);
      mesh.position.set(worldPos.x, hY + 0.95, worldPos.z);
      mesh.userData = { zone: z };
      zg.add(mesh);
    }

    requestRenderRef.current();
    return () => {
      while (zg.children.length > 0) zg.remove(zg.children[0]);
      beaconGeo.dispose();
      normalMat.dispose();
      hazardMat.dispose();
    };
  }, [roomAnnotations, showZones, isDm, exactMapW, exactMapH, cellPx, reliefStrength]);

  // Sync SceneTokens -> 3D Minis / Standees + 3D Status Overlays & Smooth Walk Kinematics
  useEffect(() => {
    const mg = minisGroupRef.current;
    if (!mg) return;
    let cancelled = false;

    const applyTokenTransformAndVisibility = (
      tok: SceneToken,
      mini: LoadedMini,
      isNewlyLoaded = false
    ) => {
      // Flaw 1 Fix: 2D token.x / token.y is top-left pixel of the token's square; 3D mini is centered
      const sizeSq = tok.size || 1;
      const halfPx = (sizeSq * cellPx) / 2;
      const centerPx = (tok.x || 0) + halfPx;
      const centerPy = (tok.y || 0) + halfPx;
      const wPos = pixelToWorld(centerPx, centerPy, exactMapW, exactMapH, cellPx);

      const terrainY = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(wPos.x, wPos.z) : 0;
      const platY = platformsHandleRef.current ? platformsHandleRef.current.getPlatformHeightAt(wPos.x, wPos.z) : null;
      const baseY = platY !== null ? Math.max(terrainY, platY) : terrainY;
      const elevY =
        tok.isFlying || (tok.elevation && tok.elevation !== 0)
          ? elevationFtToWorldY(tok.elevation || (tok.isFlying ? 10 : 0))
          : 0;
      const targetY = baseY + elevY;

      const isLocallyDragging = dragMiniRef.current?.id === tok.id;
      if (!isLocallyDragging) {
        const dx = wPos.x - mini.group.position.x;
        const dz = wPos.z - mini.group.position.z;
        const distSq = Math.hypot(dx, dz);

        if (!isNewlyLoaded && distSq > 0.14 && distSq <= 14) {
          kinematicsRef.current.startWalk(
            mini,
            [{ x: wPos.x, y: targetY, z: wPos.z }],
            {
              speed: Math.max(5.5, Math.min(14, distSq * 4.2)),
              onComplete: () => {
                invalidateShadowsRef.current();
              },
            }
          );
          requestRenderRef.current();
        } else if (!kinematicsRef.current.isWalking(tok.id)) {
          mini.group.position.set(wPos.x, targetY, wPos.z);
          mini.gridX = wPos.x;
          mini.gridZ = wPos.z;
        }
      }

      if (typeof tok.rotationY === 'number' && !isLocallyDragging && !kinematicsRef.current.isWalking(tok.id)) {
        mini.group.rotation.y = tok.rotationY;
      }

      const maxHp = tok.maxHp ?? 0;
      const curHp = tok.currentHp ?? tok.hp ?? maxHp;
      if (maxHp > 0 && curHp <= 0) {
        kinematicsRef.current.markDead(tok.id);
      } else {
        mini.group.rotation.x = 0;
      }

      setMiniHighlightState(mini, {
        selected: tok.id === selectedTokenId,
        isActiveTurn: tok.id === activeCombatantId,
      });

      syncTokenStatus3D(mini, tok, {
        isDm,
        showHpDisplay,
        elevWorldY: elevY,
        isTargetedHover: hoveredMiniId === tok.id && Boolean(activeTargetingAction),
        isMultiTargeted: Boolean(multiTargetTokens?.some((m) => m.id === tok.id)),
        targetingIsHeal: Boolean(activeTargetingAction?.isHeal),
      });

      const fq = fogQueryStateRef.current;
      if (fq.isFogVisible && isPlayerPerspective && isMonsterToken(tok)) {
        mini.group.visible = isPointCurrentlyVisible(centerPx, centerPy, fq);
      } else {
        mini.group.visible = true;
      }
    };

    const syncTokens = async () => {
      const visibleTokens = isDm ? tokens : tokens.filter((t) => !t.hidden);
      const activeIds = new Set(visibleTokens.map((t) => t.id));

      // Remove deleted tokens
      for (const [id, mini] of minisMapRef.current.entries()) {
        if (!activeIds.has(id)) {
          mg.remove(mini.group);
          mini.dispose();
          minisMapRef.current.delete(id);
        }
      }

      // Update existing minis immediately and load missing minis with concurrency limit (3 at a time)
      // Never cancel in-flight Draco loads on hover/selection/progress updates (prevents 0/N stall & main-thread freeze)
      const missingTokens = visibleTokens.filter(
        (tok) => !minisMapRef.current.has(tok.id) && !loadingMiniIdsRef.current.has(tok.id)
      );
      for (const tok of visibleTokens) {
        const existing = minisMapRef.current.get(tok.id);
        if (existing) {
          applyTokenTransformAndVisibility(tok, existing, false);
        }
      }

      if (missingTokens.length > 0) {
        missingTokens.forEach((t) => loadingMiniIdsRef.current.add(t.id));
        const totalInFlight = loadingMiniIdsRef.current.size;
        setMiniLoadProgress((prev) => ({
          loaded: prev.total > 0 ? prev.loaded : 0,
          total: Math.max(prev.total, totalInFlight),
        }));

        const CONCURRENCY = 3;
        let cursor = 0;
        const worker = async () => {
          while (cursor < missingTokens.length) {
            if (!isMountedRef.current) return;
            const tok = missingTokens[cursor++];
            const sizeSq = tok.size || 1;
            const halfPx = (sizeSq * cellPx) / 2;
            const wPos = pixelToWorld((tok.x || 0) + halfPx, (tok.y || 0) + halfPx, exactMapW, exactMapH, cellPx);
            const meshyOverride =
              meshyOverrides[tok.id] || meshyOverrides[(tok.name || '').toLowerCase()];
            const resolvedModel = meshyOverride || resolveModel3DForToken(tok);
            try {
              const mini = await loadMiniForToken(resolvedModel, tok.avatarUrl || tok.url, {
                id: tok.id,
                name: tok.name,
                sizeSquares: sizeSq,
                color: getTokenTeamColor(tok),
                gridX: wPos.x,
                gridZ: wPos.z,
                standeeStyle: 'sculpted_relief',
              });
              if (!isMountedRef.current || !minisGroupRef.current) {
                mini.dispose();
                continue;
              }
              if (minisMapRef.current.has(tok.id)) {
                mini.dispose();
              } else {
                minisMapRef.current.set(tok.id, mini);
                minisGroupRef.current.add(mini.group);
                applyTokenTransformAndVisibility(tok, mini, true);
              }
            } catch (err) {
              console.warn('[Dungeon3DViewport] Mini load skipped:', tok.name, err);
            } finally {
              loadingMiniIdsRef.current.delete(tok.id);
              if (isMountedRef.current) {
                if (loadingMiniIdsRef.current.size === 0) {
                  setMiniLoadProgress({ loaded: 0, total: 0 });
                } else {
                  setMiniLoadProgress((prev) => ({
                    loaded: Math.min(prev.total, prev.loaded + 1),
                    total: prev.total,
                  }));
                }
                invalidateShadowsRef.current();
              }
            }
          }
        };

        const workers = Array.from({ length: Math.min(CONCURRENCY, missingTokens.length) }, () => worker());
        await Promise.all(workers);
      }

      invalidateShadowsRef.current();
    };

    syncTokens();
    return () => {
      cancelled = true;
    };
  }, [
    tokens,
    isDm,
    isPlayerPerspective,
    exactMapW,
    exactMapH,
    cellPx,
    selectedTokenId,
    activeCombatantId,
    reliefStrength,
    reliefVersion,
    platformsList,
    showHpDisplay,
    hoveredMiniId,
    activeTargetingAction,
    multiTargetTokens,
    meshyOverrides,
  ]);

  // Rebuild 3D Fog Mist Shroud Plane when map dimensions change
  // Wall-top ("roofline") animated 3D fog shroud flush with extruded wall tops
  useEffect(() => {
    const fg = fogGroupRef.current;
    const renderer = fogMaskRendererRef.current;
    if (!fg || !renderer) return;

    while (fg.children.length > 0) fg.remove(fg.children[0]);
    const planeW = exactMapW / cellPx;
    const planeH = exactMapH / cellPx;
    const topFogY = wallMode === 'cutaway' ? 0.80 : 1.92;
    const mist = createFogMistMesh(
      planeW,
      planeH,
      renderer.texture,
      renderer.prevTexture,
      sharedWorldFogUniformsRef.current,
      topFogY
    );
    fogMistMatRef.current = mist.material;
    fg.add(mist.mesh);
    requestRenderRef.current();

    return () => {
      fogMistMatRef.current = null;
      mist.dispose();
    };
  }, [exactMapW, exactMapH, cellPx, wallMode]);

  // Update 3D Fog Mask Texture & Player-View 3D Occlusion (Floor, Walls, Props, Minis)
  useEffect(() => {
    const renderer = fogMaskRendererRef.current;
    if (renderer) {
      const shouldAnimate = renderer.update({
        mapWidth: exactMapW,
        mapHeight: exactMapH,
        gridSize: cellPx,
        isFogVisible,
        isPlayerView: !isDm,
        visionConfig: effectiveVisionConfig,
        reveals,
        polygonReveals,
        activeFovPolygons,
        exploredPolygons,
        currentBlend: sharedWorldFogUniformsRef.current.uFogBlend.value,
      });
      if (shouldAnimate) {
        sharedWorldFogUniformsRef.current.uFogBlend.value = 0.0;
      }
      requestRenderRef.current();
    }

    if (fogGroupRef.current) {
      fogGroupRef.current.visible = isFogVisible;
    }
    if (terrainFogUniformRef.current) {
      terrainFogUniformRef.current.uFogActive.value = 0.0;
    }
    sharedWorldFogUniformsRef.current.uFogActive.value = isFogVisible ? 1.0 : 0.0;
    sharedWorldFogUniformsRef.current.uFogPlaneSize.value.set(exactMapW / cellPx, exactMapH / cellPx);
    sharedWorldFogUniformsRef.current.uFogDiscardUnexplored.value = isPlayerPerspective ? 1.0 : 0.0;

    if (renderer) {
      if (floorGroupRef.current) {
        attachWorldFogToObject3D(
          floorGroupRef.current,
          renderer.texture,
          renderer.prevTexture,
          sharedWorldFogUniformsRef.current,
          patchedFogMaterialsRef.current
        );
      }
      if (wallsGroupRef.current) {
        attachWorldFogToObject3D(
          wallsGroupRef.current,
          renderer.texture,
          renderer.prevTexture,
          sharedWorldFogUniformsRef.current,
          patchedFogMaterialsRef.current
        );
      }
      if (propsGroupRef.current) {
        attachWorldFogToObject3D(
          propsGroupRef.current,
          renderer.texture,
          renderer.prevTexture,
          sharedWorldFogUniformsRef.current,
          patchedFogMaterialsRef.current
        );
      }
    }

    const occlude = isFogVisible && isPlayerPerspective;

    // 1. Walls & Doors: generous broadphase cull (~1.15 cells) so distant unexplored rooms
    // cost zero draw calls while walls near the vision frontier are present for smooth
    // per-pixel shader emergence out of the darkness (zero popping!).
    if (wallsGroupRef.current) {
      const visibleWallIds = new Set<string>();
      const wallBroadphasePad = Math.max(36, cellPx * 1.15);
      if (occlude) {
        for (const w of walls) {
          if (isWallExplored(w, fogQueryState, wallBroadphasePad)) {
            visibleWallIds.add(w.id);
          }
        }
      }
      for (const wallGroup of wallsGroupRef.current.children) {
        for (const child of wallGroup.children) {
          if (!occlude) {
            child.visible = true;
          } else {
            const wid = child.userData?.wallId as string | undefined;
            child.visible = wid ? visibleWallIds.has(wid) : true;
          }
        }
      }
    }

    // 2. Props (torches, pillars, chests): hide in unexplored areas
    if (propsGroupRef.current) {
      for (const builtGroup of propsGroupRef.current.children) {
        for (const itemGroup of builtGroup.children) {
          if (!occlude) {
            itemGroup.visible = true;
          } else {
            const px = worldToPixel(itemGroup.position.x, itemGroup.position.z, exactMapW, exactMapH, cellPx);
            itemGroup.visible = isPointExplored(px.x, px.y, fogQueryState);
          }
        }
      }
    }

    // 3. Monster Minis: only visible when in active LoS or manual reveal (not dim memory)
    for (const tok of tokens) {
      const mini = minisMapRef.current.get(tok.id);
      if (!mini) continue;
      if (!occlude || !isMonsterToken(tok)) {
        mini.group.visible = true;
      } else {
        const half = ((tok.size || 1) * cellPx) / 2;
        mini.group.visible = isPointCurrentlyVisible(tok.x + half, tok.y + half, fogQueryState);
      }
    }

    // 4. Zone Beacons: hide in unexplored areas for players
    if (zonesGroupRef.current) {
      for (const mesh of zonesGroupRef.current.children) {
        if (!occlude) {
          mesh.visible = true;
        } else {
          const px = worldToPixel(mesh.position.x, mesh.position.z, exactMapW, exactMapH, cellPx);
          mesh.visible = isPointExplored(px.x, px.y, fogQueryState);
        }
      }
    }

    // 5. Spell Effects: hide effects targeted in non-visible areas for players
    if (effectsGroupRef.current) {
      for (const ch of effectsGroupRef.current.children) {
        if (!occlude) {
          ch.visible = true;
        } else {
          const px = ch.userData?.pixelX as number | undefined;
          const py = ch.userData?.pixelY as number | undefined;
          if (px !== undefined && py !== undefined) {
            ch.visible = isPointCurrentlyVisible(px, py, fogQueryState);
          } else {
            ch.visible = true;
          }
        }
      }
    }

    // 6. Environmental Animations (boardAnimatedFeatures): hide in unexplored areas for players
    if (animatedFeaturesMgrRef.current) {
      animatedFeaturesMgrRef.current.updateVisibility(
        occlude ? (px, py) => isPointExplored(px, py, fogQueryState) : null
      );
    }
  }, [
    fogQueryState,
    isFogVisible,
    isDm,
    isPlayerPerspective,
    effectiveVisionConfig,
    reveals,
    polygonReveals,
    activeFovPolygons,
    exploredPolygons,
    walls,
    tokens,
    propsList,
    boardAnimatedFeatures,
    effects,
    wallMode,
    exactMapW,
    exactMapH,
    cellPx,
  ]);

  // Sync 2D boardAnimatedFeatures into live 3D environmental animations (water, acid, lava, arcane, fog, torch)
  useEffect(() => {
    const mgr = animatedFeaturesMgrRef.current;
    if (!mgr) return;
    const terrain = terrainReliefRef.current;
    mgr.sync(
      boardAnimatedFeatures,
      exactMapW,
      exactMapH,
      cellPx,
      terrain ? (wx, wz) => terrain.getHeightAt(wx, wz) : undefined
    );
    if (mgr.hasActiveFeatures()) {
      requestRenderRef.current();
    }
  }, [boardAnimatedFeatures, exactMapW, exactMapH, cellPx, reliefVersion]);

  // Render active VTT Spell & Combat Effects via Hybrid 3D VFX Engine
  useEffect(() => {
    const engine = vfxEngineRef.current;
    if (!engine) return;

    const currentIds = new Set<string>((effects || []).map((fx) => fx.id));
    engine.pruneMissingEffects(currentIds);

    if (!effects || effects.length === 0) return;

    const findNearestMini = (wx: number, wz: number, maxDist = 1.4): LoadedMini | null => {
      let best: LoadedMini | null = null;
      let bestD2 = maxDist * maxDist;
      for (const mini of minisMapRef.current.values()) {
        const dx = mini.group.position.x - wx;
        const dz = mini.group.position.z - wz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = mini;
        }
      }
      return best;
    };

    for (const fx of effects) {
      if (engine.hasEffect(fx.id)) continue;
      if (!engine.markEffectSeen(fx.id)) continue;

      const fxX = fx.targetX ?? fx.x ?? exactMapW / 2;
      const fxY = fx.targetY ?? fx.y ?? exactMapH / 2;
      const targetWorld = pixelToWorld(fxX, fxY, exactMapW, exactMapH, cellPx);
      const ty = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(targetWorld.x, targetWorld.z) : 0;
      const targetVec = new THREE.Vector3(targetWorld.x, ty, targetWorld.z);

      let originVec = targetVec.clone();
      if (fx.originX !== undefined && fx.originY !== undefined) {
        const origWorld = pixelToWorld(fx.originX, fx.originY, exactMapW, exactMapH, cellPx);
        const oy = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(origWorld.x, origWorld.z) : 0;
        originVec = new THREE.Vector3(origWorld.x, oy, origWorld.z);
      } else if (fx.trajectory?.startX !== undefined && fx.trajectory?.startY !== undefined) {
        const origWorld = pixelToWorld(fx.trajectory.startX, fx.trajectory.startY, exactMapW, exactMapH, cellPx);
        const oy = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(origWorld.x, origWorld.z) : 0;
        originVec = new THREE.Vector3(origWorld.x, oy, origWorld.z);
      }

      // If 2D placed a directional cone/line/ray with (x, y, rotation) and no distinct targetX/targetY,
      // derive targetVec from rotation so 3D orientation matches 2D 1:1.
      const isDirectionalParadigm =
        fx.paradigm === 'cone' || fx.paradigm === 'line' || fx.paradigm === 'ray';
      if (
        isDirectionalParadigm &&
        fx.rotation !== undefined &&
        originVec.distanceToSquared(targetVec) < 0.04
      ) {
        const rotRad = (Number(fx.rotation) * Math.PI) / 180;
        const lengthWorld = Math.max(1, (fx.radiusFeet || fx.sizeFt || fx.radius || 30) / 5);
        const tx = originVec.x + Math.cos(rotRad) * lengthWorld;
        const tz = originVec.z + Math.sin(rotRad) * lengthWorld;
        const dirTy = terrainReliefRef.current ? terrainReliefRef.current.getHeightAt(tx, tz) : originVec.y;
        targetVec.set(tx, dirTy, tz);
      }

      const recipe = resolveVfxRecipe3D({
        id: fx.id,
        name: fx.name || fx.label,
        assetKey: fx.assetKey,
        paradigm: fx.paradigm,
        color: fx.color,
        videoUrl: fx.videoUrl,
        sizeFt: fx.radiusFeet || fx.sizeFt || fx.radius,
        isPersistent: fx.isPersistent,
      });

      const casterMini = fx.attachedTokenId
        ? minisMapRef.current.get(fx.attachedTokenId) || null
        : findNearestMini(originVec.x, originVec.z, 1.25);
      const targetMini =
        originVec.distanceToSquared(targetVec) > 0.25
          ? findNearestMini(targetVec.x, targetVec.z, 1.35)
          : null;

      engine.play({
        id: fx.id,
        recipe,
        origin: originVec,
        target: targetVec,
        sizeFt: fx.radiusFeet || fx.sizeFt || fx.radius || recipe.defaultSizeFt,
        isPersistent: fx.isPersistent ?? recipe.isPersistent,
        opacity: fx.opacity ?? 0.95,
        videoUrlOverride: fx.videoUrl || fx.loopVideoUrl,
        casterMini,
        targetMini,
        attachedTokenId: fx.attachedTokenId,
        outcome: fx.outcome || (fx.isCrit ? 'crit' : undefined),
        floatingText: fx.floatingText,
        pixelX: fxX,
        pixelY: fxY,
      });
    }

    if (engine.hasActiveAnimations()) {
      requestRenderRef.current();
    }
  }, [effects, exactMapW, exactMapH, cellPx, reliefVersion]);

  // AI 3x Poly Haven / Gemini wall tile generator
  const handleGenerateAiTiles = async () => {
    setAiTileLoading(true);
    setAiTileStatus('Fetching 3× CC0 textures…');
    try {
      const def = getMaterialDef(activeStyleMaterial);
      const res = await fetch('/api/3d/generate-wall-tiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneName: sceneTitle,
          materialId: activeStyleMaterial,
          materialLabel: def.label,
        }),
      });
      const data = await res.json();
      const urls: string[] | undefined = Array.isArray(data.variants)
        ? data.variants
        : Array.isArray(data.urls)
        ? data.urls
        : undefined;
      if (!res.ok || !urls || urls.length === 0) {
        throw new Error(data.error || 'Failed to generate wall tiles');
      }
      registerAiWallVariants(activeStyleMaterial, urls);
      setDefaultWallMaterial(activeStyleMaterial);
      setAiTileStatus(`Loaded ${urls.length}× ${def.label} textures!`);
      emitScene3D({
        defaultWallMaterial: activeStyleMaterial,
        aiWallVariants: {
          ...(scene3d?.aiWallVariants || {}),
          [activeStyleMaterial]: urls,
        },
      });
    } catch (err: any) {
      setAiTileStatus(err?.message || 'Texture fetch failed');
    } finally {
      setAiTileLoading(false);
    }
  };

  // Detect first-time DM entry into 3D on an unconfigured scene (skip prebuilt campaign specs & already-styled scenes)
  useEffect(() => {
    if (!isDm || !sceneId) {
      setShowFirstTime3DPrompt(false);
      return;
    }
    if (matchedSpec || scene3d?.initialized3d) {
      setShowFirstTime3DPrompt(false);
      return;
    }
    const hasStyledWalls = walls.some((w) => Boolean(w.materialId));
    const hasCustom3DContent =
      (scene3d?.props && scene3d.props.length > 0) ||
      (scene3d?.tiles && Object.keys(scene3d.tiles).length > 0) ||
      (scene3d?.forgedWalls && Object.keys(scene3d.forgedWalls).length > 0);
    if (hasStyledWalls || hasCustom3DContent) {
      setShowFirstTime3DPrompt(false);
      return;
    }
    let alreadyDismissed = false;
    try {
      alreadyDismissed = Boolean(window.localStorage.getItem(`mw_3d_setup_${sceneId}`));
    } catch {
      // ignore storage errors
    }
    setShowFirstTime3DPrompt(!alreadyDismissed);
  }, [isDm, sceneId, matchedSpec, scene3d?.initialized3d]);

  const markScene3DInitialized = useCallback(
    (mode: 'auto' | 'scratch') => {
      try {
        window.localStorage.setItem(`mw_3d_setup_${sceneId}`, mode);
      } catch {
        // ignore storage errors
      }
      emitScene3D({ initialized3d: true, setupMode: mode });
    },
    [sceneId, emitScene3D]
  );

  const handleConfirmAutoSetup3D = useCallback(async () => {
    setShowFirstTime3DPrompt(false);
    setLoadScreenPhase('visible');
    setAiSetupState({
      active: true,
      mode: 'auto',
      stepIndex: 0,
      headline: 'Analyzing 2D Battlemap & Room Zones…',
      detail: 'Sampling floor palette, lighting cues, and room annotations from your 2D scene.',
    });

    const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

    let loadedImg: HTMLImageElement | null = null;
    if (mapUrl) {
      loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = mapUrl;
      });
    }
    await sleep(320);

    setAiSetupState({
      active: true,
      mode: 'auto',
      stepIndex: 1,
      headline: `Matching PBR Materials to ${walls.length} Walls & Doors…`,
      detail: 'Estimating stone, masonry, cavern rock, and door styles along each drawn 2D wall.',
    });
    if (onWallsChange && walls.length > 0) {
      const styled = autoDetectWallMaterials(walls, {
        img: loadedImg,
        mapWidth: exactMapW,
        mapHeight: exactMapH,
        zones: roomAnnotations,
        sceneTitle,
        overwriteExisting: true,
      });
      onWallsChange(styled);
    }
    await sleep(360);

    setAiSetupState({
      active: true,
      mode: 'auto',
      stepIndex: 2,
      headline: 'Inferring Biome Atmosphere & Terrain Relief…',
      detail: 'Configuring sky dome, directional shadows, and architectural wall trims.',
    });
    const inferredBiome = inferBiomeFromScene(sceneTitle, mapUrl);
    setProtoBiome(inferredBiome);
    setPrototypeV2Enabled(true);
    markScene3DInitialized('auto');
    await sleep(340);

    setAiSetupState({
      active: true,
      mode: 'auto',
      stepIndex: 3,
      headline: 'Finalizing 3D World & Miniatures…',
      detail: 'Finishing WebGL lighting, PBR walls, and Draco 3D miniatures.',
    });
    await sleep(280);

    setAiSetupState({ active: false, mode: null, stepIndex: 3, headline: '', detail: '' });
    setStatusMsg(`Auto-configured 3D scene (${PROTOTYPE_BIOMES[inferredBiome].label} biome, ${walls.length} walls)`);
  }, [
    mapUrl,
    walls,
    onWallsChange,
    exactMapW,
    exactMapH,
    roomAnnotations,
    sceneTitle,
    markScene3DInitialized,
  ]);

  const handleConfirmBuildFromScratch = useCallback(() => {
    setShowFirstTime3DPrompt(false);
    setLoadScreenPhase('visible');
    markScene3DInitialized('scratch');
    onRequestCreatorMode?.();
    setStatusMsg('3D Creator Mode ready — build walls, materials, props & lighting from scratch.');
  }, [markScene3DInitialized, onRequestCreatorMode]);

  const handleAutoStyle = async () => {
    if (!onWallsChange) return;
    setStatusMsg('Auto-styling walls from map…');
    let loadedImg: HTMLImageElement | null = null;
    if (mapUrl) {
      loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = mapUrl;
      });
    }
    const styled = autoDetectWallMaterials(walls, {
      img: loadedImg,
      mapWidth: exactMapW,
      mapHeight: exactMapH,
      zones: roomAnnotations,
      sceneTitle,
      overwriteExisting: true,
    });
    onWallsChange(styled);
    setStatusMsg(`Auto-styled ${styled.length} walls & doors`);
  };

  const handleApplyMaterialToAll = () => {
    if (styleCategory === 'walls') {
      setDefaultWallMaterial(activeStyleMaterial);
      if (onWallsChange) {
        onWallsChange(walls.map((w) => (w.wallType !== 'door' && w.wallType !== 'secret_door' ? { ...w, materialId: undefined } : w)));
      }
      emitScene3D({ defaultWallMaterial: activeStyleMaterial });
    } else if (styleCategory === 'doors') {
      setDefaultDoorMaterial(activeStyleMaterial);
      if (onWallsChange) {
        onWallsChange(walls.map((w) => (w.wallType === 'door' || w.wallType === 'secret_door' ? { ...w, materialId: activeStyleMaterial } : w)));
      }
      emitScene3D({ defaultDoorMaterial: activeStyleMaterial });
    } else {
      setDefaultPillarMaterial(activeStyleMaterial);
      emitScene3D({ defaultPillarMaterial: activeStyleMaterial });
    }
  };

  const catalogList =
    styleCategory === 'walls'
      ? WALL_MATERIALS
      : styleCategory === 'doors'
      ? DOOR_MATERIALS
      : PILLAR_MATERIALS;

  return (
      <div
        className={`relative w-full h-full bg-zinc-950 overflow-hidden select-none ${
          cameraControlsActive
            ? 'cursor-grab active:cursor-grabbing'
            : activeEquippedAsset || activeTargetingAction
            ? 'cursor-crosshair'
            : ''
        }`}
      >
      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Tactical Quick Bar: bottom-left on DM View (clear of DM Scene Header), top-left on Player View (clear of 240px Player left sidebar) */}
      <div className={`absolute ${isDm ? 'bottom-4 left-20' : 'top-16 left-[17rem]'} z-40 flex flex-wrap items-center gap-2 pointer-events-auto`}>
        <button
          type="button"
          onClick={() => {
            setTool((prev) => {
              if (prev === 'measure') {
                standaloneRulerRef.current?.clear();
                measureStartRef.current = null;
                requestRenderRef.current();
                return 'orbit';
              }
              return 'measure';
            });
          }}
          title="3D Distance Ruler (M) — drag between any two points (Esc or Right-Click to clear)"
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border backdrop-blur-md shadow-xl transition-all ${
            tool === 'measure'
              ? 'bg-sky-600 text-white border-sky-400 shadow-sky-600/30'
              : 'bg-zinc-900/85 text-zinc-300 border-zinc-700/80 hover:bg-zinc-800 hover:text-white'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>{tool === 'measure' ? 'Measuring (M)' : 'Measure'}</span>
        </button>

        {/* DM 3D Play Mode Quick Fog Brush (Reveal / Hide) */}
        {isDm && !isCreatorMode && (
          <div className="flex items-center rounded-lg bg-zinc-900/85 border border-zinc-700/80 backdrop-blur-md shadow-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setTool((prev) => (prev === 'fogReveal' ? 'orbit' : 'fogReveal'))}
              title="3D Fog Reveal Brush — drag on floor to reveal Fog of War"
              className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 transition-colors ${
                tool === 'fogReveal'
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Reveal Fog</span>
            </button>
            <button
              type="button"
              onClick={() => setTool((prev) => (prev === 'fogHide' ? 'orbit' : 'fogHide'))}
              title="3D Fog Hide Brush — drag on floor to restore Fog of War"
              className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 border-l border-zinc-800 transition-colors ${
                tool === 'fogHide'
                  ? 'bg-amber-600 text-white'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide Fog</span>
            </button>
          </div>
        )}

        {isCreatorMode && (undoRedoCounts.undo > 0 || undoRedoCounts.redo > 0) && (
          <div className="flex items-center rounded-lg bg-zinc-900/85 border border-zinc-700/80 backdrop-blur-md shadow-xl overflow-hidden">
            <button
              type="button"
              disabled={undoRedoCounts.undo === 0}
              onClick={handle3DUndo}
              title="Undo 3D Edit (Ctrl+Z)"
              className="px-2 py-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white disabled:opacity-35 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={undoRedoCounts.redo === 0}
              onClick={handle3DRedo}
              title="Redo 3D Edit (Ctrl+Y)"
              className="px-2 py-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white disabled:opacity-35 border-l border-zinc-800 transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {onChangeTokenElevation && selectedTokenId && (() => {
          const selTok = tokens.find((t) => t.id === selectedTokenId);
          if (!selTok) return null;
          const curElev = Math.max(0, Math.round(selTok.elevation || 0));
          return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900/90 border border-indigo-500/40 backdrop-blur-md shadow-xl text-[11px] font-mono text-zinc-200">
              <span className="max-w-[110px] truncate font-semibold text-indigo-300 pr-1">
                {selTok.name}
              </span>
              <span className="text-zinc-400">Alt:</span>
              <span className="font-bold text-white min-w-[34px] text-center">{curElev} ft</span>
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, curElev - 5);
                  onChangeTokenElevation(selTok.id, next, next > 0);
                }}
                title="Lower 5 ft"
                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = curElev + 5;
                  onChangeTokenElevation(selTok.id, next, true);
                }}
                title="Raise 5 ft (Fly / Elevate)"
                className="p-1 rounded bg-indigo-600/80 hover:bg-indigo-500 text-white transition-colors"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              {curElev > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeTokenElevation(selTok.id, 0, false)}
                  title="Land on ground (0 ft)"
                  className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-amber-300 font-semibold transition-colors"
                >
                  Land
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Live Drag Distance / Spell Aiming / Creature Targeting HUD */}
      {dragHud && (
        <div
          className={`fixed z-50 pointer-events-none px-2.5 py-1 rounded-full text-[11px] font-mono font-bold shadow-xl border backdrop-blur ${
            dragHud.overBudget
              ? 'bg-red-950/90 border-red-500/70 text-red-200'
              : 'bg-zinc-900/90 border-emerald-500/60 text-emerald-200'
          }`}
          style={{ left: dragHud.x + 14, top: dragHud.y - 28 }}
        >
          <span>{dragHud.label}: {dragHud.distFt} ft</span>
          {typeof dragHud.remainingFt === 'number' && (
            <span className="ml-1.5 opacity-80">
              ({dragHud.remainingFt >= 0 ? `${dragHud.remainingFt} ft left` : `${Math.abs(dragHud.remainingFt)} ft over`})
            </span>
          )}
        </div>
      )}

      {/* Active Creature Targeting Banner */}
      {activeTargetingAction && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-rose-950/90 border border-rose-500/60 text-xs font-mono text-rose-200 backdrop-blur flex items-center gap-2 shadow-xl">
          <Crosshair className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
          <span>
            Targeting <strong>{activeTargetingAction.name}</strong> ({activeTargetingAction.rangeFt || 30} ft) — Click a 3D Mini • Right-Click or Esc to Cancel
          </span>
          {onCancelTargeting && (
            <button
              onClick={onCancelTargeting}
              className="ml-1 px-1.5 py-0.5 rounded bg-rose-900/80 hover:bg-rose-800 text-[10px] text-rose-100"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      {/* Pan-Active Indicator */}
      {cameraControlsActive && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/50 text-[11px] font-mono text-emerald-300 backdrop-blur pointer-events-none flex items-center gap-1.5 shadow-lg">
          <Hand className="w-3.5 h-3.5 text-emerald-400" />
          <span>Pan Tool Active — Left-Drag to Pan • Right-Drag to Orbit</span>
        </div>
      )}

      {/* 3D Camera Preset Pill & Help Button (offset below DM top command bar to avoid overlap) */}
      <div className={`absolute ${isDm ? 'top-32' : 'top-16'} right-3 z-20 flex flex-col items-end gap-2`}>
        <div className="flex items-center gap-1 p-1 rounded-full bg-zinc-900/90 border border-zinc-700/80 backdrop-blur shadow-lg">
          <button
            onClick={() => applyCameraPreset('isometric')}
            className="px-2 py-1 rounded-full text-[10px] font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Tactical Isometric Camera"
          >
            Iso
          </button>
          <button
            onClick={() => applyCameraPreset('dramatic')}
            className="px-2 py-1 rounded-full text-[10px] font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Dramatic Low-Angle Hero Camera"
          >
            Hero
          </button>
          <button
            onClick={() => applyCameraPreset('topdown')}
            className="px-2 py-1 rounded-full text-[10px] font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Top-Down Command View"
          >
            Top
          </button>
          <button
            onClick={focusOnActiveHero}
            className="px-2 py-1 rounded-full text-[10px] font-semibold text-sky-300 hover:text-white hover:bg-sky-900/50 transition-colors flex items-center gap-1"
            title="Center Camera on Active / Claimed Hero (C)"
          >
            <Crosshair className="w-3 h-3" /> Center
          </button>
          {/* Wall Cutaway quick toggle (available in both 3D Play and 3D Create) */}
          <button
            onClick={() =>
              setWallMode((prev) =>
                prev === 'full' ? 'cutaway' : prev === 'cutaway' ? 'low' : 'full'
              )
            }
            className={`px-2 py-1 rounded-full text-[10px] font-semibold transition-colors ${
              wallMode !== 'full'
                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
            title="Cycle 3D Wall Height (Full / Cutaway / Low)"
          >
            Walls: {wallMode === 'full' ? 'Full' : wallMode === 'cutaway' ? 'Cut' : 'Low'}
          </button>
          {isCreatorMode && (
            <>
              <button
                onClick={() => setPrototypeV2Enabled((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors flex items-center gap-1 ${
                  prototypeV2Enabled
                    ? 'bg-amber-500/25 text-amber-300 border border-amber-400/60 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
                title="Toggle between Classic 3D and Prototype V2 (Architectural Walls + Biome Sky Dome & Diorama Plinth)"
              >
                <Sparkles className="w-3 h-3" />
                {prototypeV2Enabled ? 'V2 Proto ON' : 'V2 Proto'}
              </button>
              <button
                onClick={() => setLayersPanelOpen((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors border ${
                  layersPanelOpen
                    ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                    : 'bg-zinc-900/90 text-zinc-200 border-zinc-700 hover:bg-zinc-800'
                }`}
                title="Toggle 3D Map Maker Layers (Walls, Objects, Effects, Tokens)"
              >
                <Layers className="w-3 h-3" />
                Layers
              </button>
              <button
                onClick={() => {
                  setAssetDbCategory('objects');
                  setAssetDbOpen(true);
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors border bg-zinc-900/90 text-indigo-200 border-indigo-500/40 hover:bg-indigo-500/20"
                title="Open searchable 3D Asset Database (Walls, Objects, Effects, Tokens)"
              >
                <Database className="w-3 h-3" />
                Assets
              </button>
              <button
                onClick={() => setWallForgeOpen(true)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors border ${
                  Object.keys(forgedWalls).length > 0
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:bg-emerald-500/30'
                    : 'bg-zinc-900/90 text-amber-200 border-amber-500/40 hover:bg-amber-500/20'
                }`}
                title="Open 3D Wall Forge Studio (Nano Banana Pro -> Free 3D Match -> Meshy .GLB)"
              >
                <Hammer className="w-3 h-3" />
                Wall Forge{Object.keys(forgedWalls).length > 0 ? ` (${Object.keys(forgedWalls).length})` : ''}
              </button>
              {onSaveScene && (
                <button
                  type="button"
                  id="btn-3d-save-scene"
                  onClick={() => {
                    onSaveScene();
                    setSaveFlash(true);
                    setStatusMsg('Saved 3D scene customizations to campaign');
                    window.setTimeout(() => setSaveFlash(false), 1800);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors border ${
                    saveFlash
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-emerald-600/20 text-emerald-200 border-emerald-500/50 hover:bg-emerald-600/35'
                  }`}
                  title="Save all 3D walls, materials, props, platforms, biome & lighting to campaign"
                >
                  <Save className="w-3 h-3" />
                  {saveFlash ? 'Saved!' : 'Save 3D'}
                </button>
              )}
            </>
          )}
          <button
            type="button"
            id="btn-3d-perf-hud"
            onClick={() => setShowPerfHud((v) => !v)}
            className={`px-2 py-1 rounded-full text-[10px] font-mono font-bold transition-colors ${
              showPerfHud
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
            title="Toggle live 3D Performance Telemetry (FPS, Draw Calls, Triangles, GPU Memory)"
          >
            FPS
          </button>
          <button
            onClick={() => setShowCameraHint((v) => !v)}
            className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            title="3D Camera Controls"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        {isCreatorMode && prototypeV2Enabled && (
          <div className="flex flex-col items-end gap-1.5 p-2 rounded-xl bg-zinc-950/90 border border-amber-500/40 backdrop-blur-md shadow-2xl">
            <div className="flex items-center gap-1 flex-wrap justify-end">
              <span className="text-[9px] uppercase tracking-wider text-amber-300/80 font-bold mr-1">
                Biome
              </span>
              {(Object.keys(PROTOTYPE_BIOMES) as PrototypeBiomeId[]).map((bid) => (
                <button
                  key={bid}
                  onClick={() => setProtoBiome(bid)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                    protoBiome === bid
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-400/60'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                  }`}
                >
                  {PROTOTYPE_BIOMES[bid].label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[9px] uppercase tracking-wider text-amber-300/80 font-bold mr-1">
                Edge Frame
              </span>
              {(['world', 'plinth', 'abyss', 'none'] as MapFrameStyle[]).map((style) => (
                <button
                  key={style}
                  onClick={() => setProtoFrameStyle(style)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize transition-colors ${
                    protoFrameStyle === style
                      ? 'bg-sky-500/30 text-sky-200 border border-sky-400/60'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                  }`}
                >
                  {style === 'world'
                    ? 'World'
                    : style === 'plinth'
                      ? 'Diorama Plinth'
                      : style === 'abyss'
                        ? 'Mist Skirt'
                        : 'Off'}
                </button>
              ))}
              <button
                onClick={() => setBg3CameraEnabled((v) => !v)}
                className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                  bg3CameraEnabled
                    ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/60'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                }`}
                title="Clamp camera pan/zoom to the playable world with BG3-style zoom-linked pitch"
              >
                {bg3CameraEnabled ? 'BG3 Cam ON' : 'Free Cam'}
              </button>
              <span className="text-[9px] uppercase tracking-wider text-amber-300/80 font-bold ml-2 mr-1">
                Dressing
              </span>
              <button
                onClick={() => setProtoDressingEnabled((v) => !v)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                  protoDressingEnabled
                    ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/60'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                }`}
                title="Toggle animated shader torch flames, altar god-rays, corner cobwebs & wall-base rubble"
              >
                {protoDressingEnabled ? 'Flames & Clutter ON' : 'Off'}
              </button>
            </div>
          </div>
        )}

        {showCameraHint && (
          <div className="w-64 p-3 rounded-xl bg-zinc-900/95 border border-sky-500/40 backdrop-blur-md shadow-2xl text-xs text-zinc-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-300 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> 3D Camera Controls
              </span>
              <button
                onClick={() => {
                  setShowCameraHint(false);
                  try { localStorage.setItem('mw3d_camera_hint_seen', '1'); } catch {}
                }}
                className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <ul className="space-y-1 text-[11px] text-zinc-300">
              <li><strong className="text-white">Right-Drag:</strong> Orbit / Rotate camera</li>
              <li><strong className="text-white">Middle-Drag</strong> or <code className="text-sky-300">WASD</code>: Pan camera</li>
              <li><strong className="text-white">Scroll Wheel:</strong> Zoom in / out</li>
              <li><strong className="text-white">Middle-Click</strong> or <code className="text-sky-300">Z</code>: Quick zoom to cursor</li>
              <li><strong className="text-white">Key <code className="text-sky-300">C</code>:</strong> Center on your hero</li>
              <li><strong className="text-white">Left-Drag Mini:</strong> Move (<code className="text-sky-300">Q</code>/<code className="text-sky-300">E</code> rotate)</li>
              <li><strong className="text-white">Right-Click Mini:</strong> Open Status & Aura Menu</li>
              <li><strong className="text-white">Hold Left-Click:</strong> Ping map (<code className="text-sky-300">Shift</code> pulls camera)</li>
            </ul>
            <button
              onClick={() => {
                setShowCameraHint(false);
                try { localStorage.setItem('mw3d_camera_hint_seen', '1'); } catch {}
              }}
              className="w-full py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px] transition-colors"
            >
              Got it
            </button>
          </div>
        )}
      </div>

      {/* Top Status Pill */}
      {statusMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-zinc-900/85 border border-zinc-700/70 text-[11px] font-mono text-zinc-200 backdrop-blur pointer-events-none">
          {sceneTitle} • {statusMsg}
        </div>
      )}

      {/* Selected Mini Quick Rotation Bar (DM & Player) */}
      {selectedTokenId && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/90 border border-sky-500/40 backdrop-blur shadow-xl text-xs text-zinc-200">
          <span className="font-semibold text-sky-300">
            {tokens.find((t) => t.id === selectedTokenId)?.name || 'Selected Mini'}
          </span>
          <span className="text-zinc-500">|</span>
          <span className="text-[11px] text-zinc-400">Drag mini to move</span>
          <button
            onClick={() => {
              const tok = tokens.find((t) => t.id === selectedTokenId);
              if (tok && onRotateToken) onRotateToken(tok.id, (tok.rotationY ?? 0) + Math.PI / 4);
            }}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-300"
            title="Rotate Left (Q)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const tok = tokens.find((t) => t.id === selectedTokenId);
              if (tok && onRotateToken) onRotateToken(tok.id, (tok.rotationY ?? 0) - Math.PI / 4);
            }}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-300"
            title="Rotate Right (E)"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          {isDm && (
            <>
              <span className="text-zinc-600">|</span>
              <button
                disabled={Boolean(meshyForgeState)}
                onClick={() => {
                  const tok = tokens.find((t) => t.id === selectedTokenId);
                  if (tok) handleForgeMiniWithMeshy(tok);
                }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-600/30 hover:bg-purple-500/40 border border-purple-400/40 text-purple-200 disabled:opacity-60 transition"
                title="Generate & auto-rig a 3D GLB mini from this 2D token via Meshy.ai (3D-only override)"
              >
                {meshyForgeState?.tokenId === selectedTokenId ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span className="text-[11px]">{meshyForgeState.label}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-purple-300" />
                    <span className="text-[11px]">Forge 3D</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      )}

      {/* DM 3D Builder & Material Sidebar (Create Mode only — offset clear of LeftSidebar & DM top bar) */}
      {isCreatorMode && (
        <div
          className={`absolute top-32 left-20 z-20 transition-all duration-200 ${
            sidebarOpen ? 'w-72' : 'w-10'
          }`}
        >
          <div className="bg-zinc-900/90 border border-zinc-700/80 rounded-xl backdrop-blur-md shadow-2xl overflow-hidden text-xs text-zinc-200">
            <div className="flex items-center justify-between px-2.5 py-2 border-b border-zinc-800">
              {sidebarOpen && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Box className="w-3.5 h-3.5" /> 3D Dungeon Controls
                  </span>
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                      isCreatorMode
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {isCreatorMode ? 'CREATOR' : 'RUN'}
                  </span>
                </div>
              )}
              <button
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-400 ml-auto"
                title={sidebarOpen ? 'Collapse 3D Panel' : 'Expand 3D Panel'}
              >
                {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>

            {sidebarOpen && (
              <div className="p-2.5 space-y-3 max-h-[75vh] overflow-y-auto">
                {/* Floor Mode & Relief */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Map Floor & 3D Relief
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => {
                        setFloorMode('map');
                        emitScene3D({ floorMode: 'map' });
                      }}
                      disabled={!mapUrl || mapLoadError}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                        floorMode === 'map'
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-zinc-800/70 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      Map Art
                    </button>
                    <button
                      onClick={() => {
                        setFloorMode('tiles');
                        emitScene3D({ floorMode: 'tiles' });
                      }}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                        floorMode === 'tiles'
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-zinc-800/70 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      3D Tiles
                    </button>
                  </div>
                  {floorMode === 'map' && (
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span className="flex items-center gap-1">
                          <Mountain className="w-3 h-3" /> 3D Relief
                        </span>
                        <span className="font-mono text-zinc-200">{reliefStrength.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={2.5}
                        step={0.05}
                        value={reliefStrength}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setReliefStrength(v);
                          emitScene3D({ reliefStrength: v });
                        }}
                        className="w-full accent-amber-500"
                      />
                    </label>
                  )}
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Waves className="w-3 h-3" /> 3D Liquid Surface
                      </span>
                      {platformsList.length > 0 && (
                        <span className="text-[9px] font-mono text-amber-300">
                          {platformsList.length} Platforms
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['off', 'water', 'lava', 'arcane'] as WaterSurfaceModeLike[]).map((wm) => (
                        <button
                          key={wm}
                          onClick={() => {
                            setWaterMode(wm);
                            emitScene3D({ waterMode: wm });
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] capitalize border ${
                            waterMode === wm
                              ? wm === 'lava'
                                ? 'bg-orange-500/25 border-orange-500 text-orange-300 font-semibold'
                                : wm === 'arcane'
                                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-semibold'
                                : 'bg-sky-500/25 border-sky-400 text-sky-200 font-semibold'
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {wm}
                        </button>
                      ))}
                    </div>
                    {waterMode !== 'off' && (
                      <label className="block space-y-0.5">
                        <div className="flex justify-between text-[10px] text-zinc-400">
                          <span>Liquid Level</span>
                          <span className="font-mono text-zinc-200">{waterLevel.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0.02}
                          max={0.65}
                          step={0.01}
                          value={waterLevel}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setWaterLevel(v);
                            emitScene3D({ waterLevel: v });
                          }}
                          className="w-full accent-sky-400"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Display Toggles */}
                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => {
                      const next = wallMode === 'full' ? 'cutaway' : 'full';
                      setWallMode(next);
                      emitScene3D({ wallDisplayMode: next });
                    }}
                    className={`px-2 py-1 rounded text-[11px] border ${
                      wallMode === 'cutaway'
                        ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                    }`}
                  >
                    {wallMode === 'full' ? 'Full Walls' : 'Cutaway'}
                  </button>
                  <button
                    onClick={() => setWallFadeEnabled((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] border ${
                      wallFadeEnabled
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    Wall Fade
                  </button>
                  <button
                    onClick={() => {
                      const next = !moodLight;
                      setMoodLight(next);
                      emitScene3D({ moodLight: next });
                    }}
                    className={`px-2 py-1 rounded text-[11px] border flex items-center justify-center gap-1 ${
                      moodLight
                        ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <Flame className="w-3 h-3" /> Mood
                  </button>
                </div>

                {/* Graphics Quality Preset */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Quality
                  </span>
                  <div className="grid grid-cols-3 gap-1 flex-1">
                    {(['low', 'medium', 'high'] as const).map((tier) => (
                      <button
                        key={tier}
                        onClick={() => setQualityTier(tier)}
                        className={`px-1.5 py-0.5 rounded text-[10px] capitalize border ${
                          qualityTier === tier
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                        title={
                          tier === 'low'
                            ? '1x DPR, shadows off (fastest)'
                            : tier === 'medium'
                            ? 'Up to 1.5x DPR, 1024px shadows (balanced)'
                            : 'Up to 2x DPR, 2048px shadows (highest)'
                        }
                      >
                        {tier === 'medium' ? 'Med' : tier}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Look / Color Grade Preset */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Look
                  </span>
                  <div className="grid grid-cols-3 gap-1 flex-1">
                    {(['grimdark', 'torchlit_crypt', 'classic_bright'] as VisualPresetId[]).map((pid) => (
                      <button
                        key={pid}
                        onClick={() => setVisualPreset(pid)}
                        className={`px-1.5 py-0.5 rounded text-[10px] border ${
                          visualPreset === pid
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                        title={VISUAL_PRESETS[pid].label}
                      >
                        {pid === 'grimdark' ? 'Grim' : pid === 'torchlit_crypt' ? 'Crypt' : 'Bright'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3D Fog of War & Vision */}
                <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Fog of War & Vision
                    </span>
                    <button
                      onClick={() => onResetFog?.()}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-red-950/60 border border-zinc-700 hover:border-red-700/60 text-zinc-300 hover:text-red-300"
                      title="Reset all fog reveals and exploration memory"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => onToggleFog?.(!isFogVisible)}
                      className={`px-2 py-1 rounded text-[11px] border flex items-center justify-center gap-1 ${
                        isFogVisible
                          ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      {isFogVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {isFogVisible ? 'Fog On' : 'Fog Off'}
                    </button>
                    <button
                      onClick={() =>
                        onVisionConfigChange?.({
                          ...effectiveVisionConfig,
                          enabled: !effectiveVisionConfig.enabled,
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] border flex items-center justify-center gap-1 ${
                        effectiveVisionConfig.enabled
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" /> Dynamic LoS
                    </button>
                    <button
                      onClick={() =>
                        onVisionConfigChange?.({
                          ...effectiveVisionConfig,
                          explorationMemory: !effectiveVisionConfig.explorationMemory,
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] border ${
                        effectiveVisionConfig.explorationMemory
                          ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      Memory
                    </button>
                    <button
                      onClick={() =>
                        onVisionConfigChange?.({
                          ...effectiveVisionConfig,
                          dmPreviewMode: !effectiveVisionConfig.dmPreviewMode,
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] border ${
                        effectiveVisionConfig.dmPreviewMode
                          ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                      }`}
                      title="Preview exact Player View fog & occlusion"
                    >
                      Player POV
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => setTool(tool === 'fogReveal' ? 'orbit' : 'fogReveal')}
                      className={`px-2 py-1 rounded text-[11px] border flex items-center justify-center gap-1 ${
                        tool === 'fogReveal'
                          ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold'
                          : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      <Eye className="w-3 h-3" /> Reveal Brush
                    </button>
                    <button
                      onClick={() => setTool(tool === 'fogHide' ? 'orbit' : 'fogHide')}
                      className={`px-2 py-1 rounded text-[11px] border flex items-center justify-center gap-1 ${
                        tool === 'fogHide'
                          ? 'bg-rose-500 text-zinc-950 border-rose-400 font-bold'
                          : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      <Eraser className="w-3 h-3" /> Hide Brush
                    </button>
                  </div>
                  {(tool === 'fogReveal' || tool === 'fogHide') && (
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px] text-zinc-400">
                        <span>Fog Brush Radius</span>
                        <span>{Math.round((fogBrushRadius / cellPx) * 5)} ft</span>
                      </div>
                      <input
                        type="range"
                        min={35}
                        max={350}
                        step={15}
                        value={fogBrushRadius}
                        onChange={(e) => setFogBrushRadius(parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                  )}
                </div>

                {/* Tools */}
                <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {isCreatorMode ? '3D Architecture & Tools' : '3D Tools'}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(isCreatorMode
                      ? ([
                          ['orbit', 'Select', MousePointer],
                          ['wall', 'Wall', Pencil],
                          ['door', 'Door', DoorOpen],
                          ['secretDoor', 'Secret', KeyRound],
                          ['window', 'Window', Square],
                          ['eraseWall', 'Del Wall', Trash2],
                          ['stylePaint', 'Paint 1', Paintbrush],
                        ] as const)
                      : ([['orbit', 'Select', MousePointer]] as const)
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        onClick={() => setTool(id)}
                        className={`px-2 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 border ${
                          tool === id
                            ? id === 'eraseWall'
                              ? 'bg-red-500 text-white border-red-400 font-bold'
                              : 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        <Icon className="w-3 h-3" /> {label}
                      </button>
                    ))}
                    <button
                      onClick={() => setShowGrid((v) => !v)}
                      className={`px-2 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 border ${
                        showGrid
                          ? 'bg-zinc-700 border-zinc-500 text-white'
                          : 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      <Grid className="w-3 h-3" /> Grid
                    </button>
                    <button
                      onClick={() => setShowZones((v) => !v)}
                      className={`px-2 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 border ${
                        showZones
                          ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                          : 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      <Eye className="w-3 h-3" /> Zones
                    </button>
                  </div>
                </div>

                {/* DM Creator Mode: Stage 3D Items, Floor Tiles & Save to Scene */}
                {isCreatorMode && (
                  <>
                    {/* Stage 3D Items & Props */}
                    <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                          Stage 3D Items ({propsList.length})
                        </span>
                        {propsList.length > 0 && (
                          <button
                            onClick={() => {
                              setPropsList([]);
                              emitScene3D({ props: [] });
                              setStatusMsg('Cleared staged 3D items');
                            }}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-red-950/60 border border-zinc-700 hover:border-red-700/60 text-zinc-400 hover:text-red-300"
                            title="Remove all staged 3D props from scene"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            ['propTorch', 'Add Torch', Flame],
                            ['propPillar', 'Add Pillar', Box],
                            ['propChest', 'Add Chest', Layers],
                            ['delProp', 'Del Prop', Eraser],
                          ] as const
                        ).map(([id, label, Icon]) => (
                          <button
                            key={id}
                            onClick={() => setTool(id)}
                            className={`px-2 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 border ${
                              tool === id
                                ? id === 'delProp'
                                  ? 'bg-red-500 text-white border-red-400 font-bold'
                                  : 'bg-orange-500 text-zinc-950 border-orange-400 font-bold'
                                : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                            }`}
                          >
                            <Icon className="w-3 h-3" /> {label}
                          </button>
                        ))}
                      </div>
                      <div className="pt-1">
                        <div className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                          Dungeon Pack (GLB)
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {(
                            [
                              ['propAltar', 'Altar'],
                              ['propBonePile', 'Bone Pile'],
                              ['propLootPile', 'Loot Pile'],
                              ['propMimicChest', 'Mimic'],
                              ['propTreasureChest', 'Gold Chest'],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              onClick={() => setTool(id)}
                              className={`px-2 py-1 rounded text-[11px] flex items-center justify-center gap-1 border ${
                                tool === id
                                  ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                                  : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              <Sparkles className="w-3 h-3" /> {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 3D Floor Tile Painter */}
                    <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        3D Floor Tiles ({tiles.size})
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['paint1', 'Tile 1×1', Paintbrush],
                            ['paint3', 'Tile 3×3', Grid],
                            ['eraseTile', 'Erase', Eraser],
                          ] as const
                        ).map(([id, label, Icon]) => (
                          <button
                            key={id}
                            onClick={() => setTool(id)}
                            className={`px-2 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 border ${
                              tool === id
                                ? id === 'eraseTile'
                                  ? 'bg-red-500 text-white border-red-400 font-bold'
                                  : 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                                : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                            }`}
                          >
                            <Icon className="w-3 h-3" /> {label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(Object.keys(TILE_MATERIALS) as TileMaterialId[]).map((matId) => {
                          const cfg = TILE_MATERIALS[matId];
                          const active = paintMaterial === matId;
                          return (
                            <button
                              key={matId}
                              onClick={() => {
                                setPaintMaterial(matId);
                                if (tool !== 'paint1' && tool !== 'paint3') setTool('paint1');
                              }}
                              className={`text-[10px] px-1.5 py-0.5 rounded border transition ${
                                active
                                  ? 'bg-amber-500 border-amber-400 text-zinc-950 font-bold'
                                  : 'bg-zinc-800/70 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {cfg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* Materials & Style */}
                <div className="space-y-1.5 pt-1 border-t border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                      <Palette className="w-3 h-3" /> Materials & Style
                    </span>
                    <button
                      onClick={handleAutoStyle}
                      className="px-1.5 py-0.5 rounded bg-indigo-600/80 hover:bg-indigo-500 text-[10px] font-semibold flex items-center gap-1"
                    >
                      <Wand2 className="w-2.5 h-2.5" /> Auto-Style
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {(['walls', 'doors', 'pillars'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setStyleCategory(cat)}
                        className={`px-2 py-1 rounded text-[10px] capitalize border ${
                          styleCategory === cat
                            ? 'bg-zinc-700 border-zinc-500 text-white font-semibold'
                            : 'bg-zinc-800/60 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <select
                    value={activeStyleMaterial}
                    onChange={(e) => setActiveStyleMaterial(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-[11px] text-zinc-100"
                  >
                    {catalogList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={handleApplyMaterialToAll}
                      className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] font-semibold"
                    >
                      Apply to All
                    </button>
                    <button
                      onClick={handleGenerateAiTiles}
                      disabled={aiTileLoading || styleCategory !== 'walls'}
                      className="px-2 py-1 rounded bg-purple-600/80 hover:bg-purple-500 disabled:opacity-50 text-[11px] font-semibold flex items-center justify-center gap-1"
                    >
                      {aiTileLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      AI 3×
                    </button>
                  </div>
                  {aiTileStatus && (
                    <div className="text-[10px] text-purple-300">{aiTileStatus}</div>
                  )}
                </div>

                {/* Stage Camera & Save 3D Scene (DM Creator Mode) */}
                {isCreatorMode && (
                  <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
                      Stage & Save 3D Scene
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        onClick={() => {
                          const cam = cameraRef.current;
                          const ctrl = controlsRef.current;
                          if (!cam || !ctrl) return;
                          emitScene3D({
                            camera: {
                              position: [
                                Number(cam.position.x.toFixed(2)),
                                Number(cam.position.y.toFixed(2)),
                                Number(cam.position.z.toFixed(2)),
                              ],
                              target: [
                                Number(ctrl.target.x.toFixed(2)),
                                Number(ctrl.target.y.toFixed(2)),
                                Number(ctrl.target.z.toFixed(2)),
                              ],
                            },
                          });
                          setStatusMsg('Staged 3D camera view');
                        }}
                        className="px-2 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] font-semibold flex items-center justify-center gap-1 text-sky-300"
                        title="Save current 3D camera angle as this scene's starting view"
                      >
                        <Camera className="w-3 h-3" /> Stage Cam
                      </button>
                      {onSaveScene && (
                        <button
                          onClick={onSaveScene}
                          className="px-2 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/60 text-[11px] font-bold flex items-center justify-center gap-1 text-white shadow-lg shadow-emerald-600/20"
                          title="Save staged 3D layout, props, tiles, walls, and camera to campaign"
                        >
                          <Save className="w-3 h-3" /> Save Scene
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* First-Time DM 3D Setup Choice Modal */}
      {showFirstTime3DPrompt && !webglContextLost && (
        <div className="absolute inset-0 z-[55] flex items-center justify-center bg-zinc-950/92 backdrop-blur-md p-6">
          <div className="max-w-lg w-full rounded-2xl bg-zinc-900/95 border border-purple-500/40 shadow-2xl overflow-hidden">
            <div className="px-6 pt-6 pb-4 border-b border-zinc-800/90 bg-gradient-to-br from-purple-950/40 via-zinc-900 to-zinc-900">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-purple-300/90 mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                First-Time 3D Scene Setup
              </div>
              <h2 className="text-lg font-bold text-zinc-100 leading-snug">
                How would you like to prepare this scene in 3D?
              </h2>
              {sceneTitle && (
                <p className="text-xs text-zinc-400 mt-1 truncate">
                  Scene: <span className="text-zinc-200 font-medium">{sceneTitle}</span> ({walls.length} drawn 2D walls)
                </p>
              )}
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                id="btn-3d-setup-auto"
                onClick={handleConfirmAutoSetup3D}
                className="group text-left p-4 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-400/50 hover:border-purple-300 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-lg bg-purple-500/25 border border-purple-400/40 flex items-center justify-center text-purple-200">
                      <Wand2 className="w-4 h-4" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Recommended
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">Auto-Setup 3D</div>
                  <p className="text-[11px] text-zinc-300/90 leading-relaxed">
                    Analyzes your 2D battlemap, room labels, and drawn walls to automatically pick matching PBR wall materials, doors, biome sky, and lighting. You can still customize everything afterward.
                  </p>
                </div>
                <div className="text-[11px] font-bold text-purple-300 group-hover:text-purple-200">
                  Run Auto-Setup →
                </div>
              </button>

              <button
                type="button"
                id="btn-3d-setup-scratch"
                onClick={handleConfirmBuildFromScratch}
                className="group text-left p-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/80 hover:border-amber-400/60 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-200">
                    <Hammer className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-white">Build from Scratch</div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Opens directly in 3D Create Mode with your 2D map and clean neutral base walls so you can hand-pick every material, prop, platform, biome, and light yourself.
                  </p>
                </div>
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">
                  Open 3D Creator →
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Viewport Narrative 3D Load Screen (explains what AI & 3D engine are doing in the background) */}
      {!showFirstTime3DPrompt && loadScreenPhase !== 'hidden' && !webglContextLost && (() => {
        const miniRatio =
          miniLoadProgress.total > 0
            ? Math.min(1, miniLoadProgress.loaded / Math.max(1, miniLoadProgress.total))
            : 1;

        const isAiAuto = aiSetupState.active && aiSetupState.mode === 'auto';
        const progressPct = isAiAuto
          ? [22, 54, 80, 95][Math.min(3, aiSetupState.stepIndex)]
          : loadScreenPhase === 'fading'
          ? 100
          : mapTextureLoading
          ? 42
          : miniLoadProgress.total > 0
          ? Math.round(55 + miniRatio * 40)
          : loadScreenMinElapsed
          ? 96
          : 28;

        const stages = isAiAuto
          ? [
              'Analyzing 2D battlemap colors & room annotations',
              `Matching PBR materials to ${walls.length} walls & doors`,
              'Inferring biome sky dome, lighting & terrain relief',
              'Extruding 3D architecture & streaming miniatures',
            ]
          : [
              'Initializing WebGL2 renderer & PBR shaders',
              'Loading battlemap texture & sculpting terrain relief',
              `Extruding ${walls.length} 3D walls, doors & room lighting`,
              miniLoadProgress.total > 0
                ? `Streaming 3D miniatures (${miniLoadProgress.loaded}/${miniLoadProgress.total})`
                : 'Finalizing 3D miniatures & camera perspective',
            ];

        const activeStageIdx = isAiAuto
          ? aiSetupState.stepIndex
          : loadScreenPhase === 'fading'
          ? 4
          : mapTextureLoading
          ? 1
          : miniLoadProgress.total > 0
          ? 3
          : loadScreenMinElapsed
          ? 3
          : 2;

        const statusHeadline = isAiAuto
          ? aiSetupState.headline
          : loadScreenPhase === 'fading'
          ? 'Entering 3D Tabletop…'
          : mapTextureLoading
          ? 'Building 3D Battlemap & Terrain Relief…'
          : miniLoadProgress.total > 0
          ? `Streaming 3D Miniatures (${miniLoadProgress.loaded}/${miniLoadProgress.total})…`
          : 'Extruding 3D Architecture & Lighting…';

        const statusDetail = isAiAuto
          ? aiSetupState.detail
          : mapTextureLoading
          ? 'Decoding high-resolution ground texture and generating tangent-space stone normals.'
          : miniLoadProgress.total > 0
          ? 'Decompressing Draco .GLB hero and monster miniatures onto the tabletop.'
          : 'Preparing interactive doors, fog of war, and dynamic lighting.';

        return (
          <div
            className={`absolute inset-0 z-50 flex items-center justify-center bg-zinc-950 select-none transition-opacity duration-300 ${
              loadScreenPhase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 40%, rgba(147, 51, 234, 0.24) 0%, rgba(15, 23, 42, 0.76) 45%, rgba(9, 9, 11, 0.98) 100%)',
              }}
            />
            <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full px-6 space-y-5">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-purple-500/25 border-t-purple-400 animate-spin" />
                <div
                  className="absolute inset-2 rounded-full border-2 border-sky-400/20 border-b-sky-400 animate-spin"
                  style={{ animationDirection: 'reverse', animationDuration: '1.8s' }}
                />
                <div className="w-11 h-11 rounded-xl bg-purple-600/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_24px_rgba(168,85,247,0.35)]">
                  {isAiAuto ? (
                    <Wand2 className="w-5 h-5 text-purple-200 animate-pulse" />
                  ) : (
                    <Box className="w-5 h-5 text-purple-300 animate-pulse" />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-purple-300/90">
                  {isAiAuto ? 'AI 3D Scene Auto-Setup' : 'MistWalker 3D Tabletop'}
                </div>
                {sceneTitle && (
                  <h3 className="text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug">
                    {sceneTitle}
                  </h3>
                )}
                <p className="text-xs font-semibold text-purple-200">{statusHeadline}</p>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{statusDetail}</p>
              </div>

              {/* Live Stage Checklist */}
              <div className="w-full max-w-sm rounded-xl bg-zinc-900/75 border border-zinc-800/90 px-3.5 py-2.5 text-left space-y-1.5">
                {stages.map((label, idx) => {
                  const done = idx < activeStageIdx;
                  const active = idx === activeStageIdx;
                  return (
                    <div
                      key={label}
                      className={`flex items-center gap-2 text-[11px] transition-colors ${
                        done
                          ? 'text-emerald-300/90'
                          : active
                          ? 'text-zinc-100 font-medium'
                          : 'text-zinc-500'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                        {done ? (
                          <span className="text-emerald-400 font-bold">✓</span>
                        ) : active ? (
                          <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
                        ) : (
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-zinc-700" />
                        )}
                      </span>
                      <span className="truncate">{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="w-64 space-y-1.5">
                <div className="w-full h-1.5 rounded-full bg-zinc-800/90 overflow-hidden border border-zinc-700/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 via-sky-400 to-emerald-400 transition-all duration-300 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>{isDm ? (isCreatorMode ? 'DM • 3D Create' : 'DM • 3D Play') : 'Player • 3D View'}</span>
                  <span>{progressPct}%</span>
                </div>
              </div>

              {/* Phase 1: Visual Aid Disclaimer shown during 3D loading */}
              <div className="w-full max-w-sm rounded-xl bg-amber-950/35 border border-amber-500/30 px-3.5 py-2.5 text-left">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/90 mb-1">
                  3D View is a Visual Aid
                </div>
                <p className="text-[11px] text-zinc-300/90 leading-relaxed">
                  Your DM may be running this scene in 2D and describing the world through narration. 3D models, walls,
                  and lighting are only an approximation of the board—always defer to your DM&apos;s descriptions for
                  what is actually in the space.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Phase 3: DM 2D-Only Table Policy Gate for Players */}
      {!isDm && table3DPolicy === 'dm_2d_only' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-zinc-950/95 backdrop-blur-md p-6 select-none">
          <div className="max-w-md w-full rounded-2xl bg-zinc-900/90 border border-amber-500/35 shadow-2xl p-6 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
              <EyeOff className="w-5 h-5 text-amber-300" />
            </div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/90">
              2D &amp; Theater of the Mind
            </div>
            <h3 className="text-base font-semibold text-zinc-100">
              Your DM is running this scene in 2D
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              3D view is paused for players on this scene so everyone can focus on the 2D tactical map and the
              DM&apos;s descriptions. Switch back to 2D view to follow along.
            </p>
          </div>
        </div>
      )}

      {/* Phase 2 & 3: Subtle Persistent Visual Aid HUD Pill + DM Policy Popover */}
      {loadScreenPhase === 'hidden' && !webglContextLost && (isDm || table3DPolicy !== 'dm_2d_only') && (
        <div className="absolute bottom-4 left-3 z-30 flex flex-col items-start gap-2">
          {visualAidPopoverOpen && (
            <div className="w-72 rounded-xl bg-zinc-950/95 border border-zinc-700/80 backdrop-blur-md shadow-2xl p-3.5 text-left space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/90">
                  3D View is a Visual Aid
                </span>
                <button
                  type="button"
                  onClick={() => setVisualAidPopoverOpen(false)}
                  className="text-zinc-400 hover:text-zinc-200 p-0.5 rounded"
                  aria-label="Close visual aid notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Your DM may be running this scene in 2D and describing the world through narration. Always defer to
                your DM&apos;s descriptions over what you see in 3D.
              </p>
              {isDm && (
                <div className="pt-2 border-t border-zinc-800 space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    DM Table Policy (This Scene)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTable3DPolicy('dm_2d_only');
                        emitScene3D({ table3DPolicy: 'dm_2d_only' });
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        table3DPolicy === 'dm_2d_only'
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                          : 'bg-zinc-900 border-zinc-700/70 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      2D Only (Default)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTable3DPolicy('visual_aid');
                        emitScene3D({ table3DPolicy: 'visual_aid' });
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        table3DPolicy === 'visual_aid'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-zinc-900 border-zinc-700/70 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Enable 3D
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-snug">
                    {table3DPolicy === 'dm_2d_only'
                      ? '3D is off for players by default. Turn on Enable 3D when you want players to use 3D as a visual aid.'
                      : 'Players can enter 3D as a visual aid with the DM narration disclaimer.'}
                  </p>
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setVisualAidPopoverOpen((v) => !v)}
            title="3D is a visual aid — always defer to your DM's descriptions."
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md border text-[11px] font-medium shadow-lg transition-colors ${
              table3DPolicy === 'dm_2d_only'
                ? 'bg-amber-950/85 border-amber-500/45 text-amber-200 hover:bg-amber-900/85'
                : 'bg-zinc-950/80 border-zinc-700/70 text-zinc-300 hover:text-zinc-100 hover:border-amber-400/40'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
            <span>
              {table3DPolicy === 'dm_2d_only'
                ? '2D Only · DM Preview'
                : '3D Visual Aid · DM narration is canon'}
            </span>
          </button>
        </div>
      )}

      {/* 3D Scene Preloader Progress HUD (background streaming after initial load screen fades) */}
      {loadScreenPhase === 'hidden' && (mapTextureLoading || miniLoadProgress.total > 0) && !webglContextLost && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-40">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-zinc-950/90 border border-purple-500/40 backdrop-blur-md shadow-2xl text-xs font-mono text-zinc-200">
            <span className="inline-block w-3 h-3 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
            <span>
              {mapTextureLoading && miniLoadProgress.total > 0
                ? `Loading 3D map & minis (${miniLoadProgress.loaded}/${miniLoadProgress.total})…`
                : mapTextureLoading
                ? 'Loading 3D battlemap texture…'
                : `Streaming 3D miniatures (${miniLoadProgress.loaded}/${miniLoadProgress.total})…`}
            </span>
          </div>
        </div>
      )}

      {/* Live 3D Performance Telemetry Badge (zero overhead when off) */}
      {showPerfHud && !webglContextLost && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-40 rounded-xl bg-zinc-950/90 border border-emerald-500/40 backdrop-blur-md px-3 py-2 text-[11px] font-mono text-zinc-200 shadow-2xl space-y-0.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">FPS</span>
            <span className={`font-bold ${perfStats.fps >= 45 ? 'text-emerald-400' : perfStats.fps >= 20 ? 'text-amber-300' : 'text-rose-400'}`}>
              {perfStats.fps}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">Draw Calls</span>
            <span className="text-sky-300 font-semibold">{perfStats.calls}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">Triangles</span>
            <span className="text-purple-300 font-semibold">{(perfStats.triangles / 1000).toFixed(1)}k</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">GPU Mem</span>
            <span className="text-zinc-300">{perfStats.geometries}g / {perfStats.textures}t</span>
          </div>
        </div>
      )}

      {/* Floating 3D Map Maker Layers Panel (Create Mode only, lazy-loaded, positioned below Biome/Edge Frame card) */}
      {isCreatorMode && layersPanelOpen && (
        <div className="absolute top-64 right-3 z-40">
          <Suspense fallback={null}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setLayersPanelOpen(false)}
                title="Close Layers Panel"
                className="absolute top-2 right-2 z-10 p-1 rounded-md bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <LazyMapMakerLayersPanel
                compact
                layers={mapLayers}
                onChange={setMapLayers}
                onOpenAssetDatabase={(cat) => {
                  setAssetDbCategory(cat);
                  setAssetDbOpen(true);
                }}
              />
            </div>
          </Suspense>
        </div>
      )}

      {/* Searchable 3D Asset Database Drawer (Create Mode only, lazy-loaded) */}
      {isCreatorMode && assetDbOpen && (
        <Suspense fallback={null}>
          <LazyAssetDatabaseDrawer
            isOpen={assetDbOpen}
            onClose={() => setAssetDbOpen(false)}
            initialCategory={assetDbCategory}
            onOpenWallForge={() => setWallForgeOpen(true)}
            onSelectAsset={(item) => {
              if (item.payload.kind === 'wall_material') {
                if (item.payload.isDoor) {
                  setDefaultDoorMaterial(item.payload.materialId);
                  emitScene3D({ defaultDoorMaterial: item.payload.materialId });
                } else {
                  setDefaultWallMaterial(item.payload.materialId);
                  emitScene3D({ defaultWallMaterial: item.payload.materialId });
                }
                setStatusMsg(`Selected 3D wall style: ${item.label}`);
                return;
              }
              if (item.payload.kind === 'prop') {
                const cx = Math.floor(gridW / 2);
                const cz = Math.floor(gridH / 2);
                const nextProps: DungeonProp[] = [
                  ...propsList,
                  {
                    id: `db_prop_${Date.now().toString(36)}`,
                    type: item.payload.propType,
                    gx: cx,
                    gz: cz,
                    rotationY: 0,
                    scale: 1,
                  },
                ];
                setPropsList(nextProps);
                emitScene3D({ props: nextProps });
                setMapLayers((prev) => ({
                  ...prev,
                  objects: { ...prev.objects, visible: true, selectable: true },
                }));
                setStatusMsg(`Added 3D object "${item.label}" to scene center (${cx}, ${cz})`);
                return;
              }
              if (item.payload.kind === 'env_effect') {
                const env = item.payload.envType;
                if (env === 'water' || env === 'lava' || env === 'arcane') {
                  setWaterMode(env);
                  emitScene3D({ waterMode: env });
                  setMapLayers((prev) => ({
                    ...prev,
                    effects: { ...prev.effects, visible: true, selectable: true },
                  }));
                  setStatusMsg(`Enabled ${item.label}`);
                }
                return;
              }
              if (item.payload.kind === 'forged_wall') {
                setWallForgeOpen(true);
                return;
              }
              setStatusMsg(`Selected "${item.label}" from 3D Asset Database.`);
            }}
          />
        </Suspense>
      )}

      {/* 3D Wall Forge Studio Modal (Create Mode only, lazy-loaded; never mutates 2D walls) */}
      {isCreatorMode && wallForgeOpen && (
        <Suspense fallback={null}>
          <LazyWallForgeStudioModal
            isOpen={wallForgeOpen}
            onClose={() => setWallForgeOpen(false)}
            sceneTitle={sceneTitle}
            mapUrl={mapUrl}
            mapWidth={exactMapW}
            mapHeight={exactMapH}
            gridSize={cellPx}
            walls={walls}
            zones={roomAnnotations}
            defaultWallMaterial={defaultWallMaterial}
            existingForgedWalls={forgedWalls}
            onApplyForgedWall={(wallId, asset) => {
              const cleanAsset = sanitizeForgedWallForPersistence(asset);
              const nextForged = { ...forgedWalls, [wallId]: cleanAsset };
              setForgedWalls(nextForged);
              saveForgedWallsDraft(sceneId, nextForged);
              emitScene3D({ forgedWalls: nextForged });
            }}
          />
        </Suspense>
      )}

      {/* WebGL Context-Loss Recovery Overlay */}
      {webglContextLost && (
        <div className="absolute inset-0 z-50 bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-xl bg-zinc-900 border border-amber-500/40 p-5 text-center shadow-2xl space-y-3">
            <div className="text-amber-400 font-bold text-sm">
              3D Graphics Context Interrupted
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Your browser paused WebGL (e.g., GPU sleep or memory pressure). Your campaign state is safe — waiting for automatic recovery.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
            >
              Reload Tabletop
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
