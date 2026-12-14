import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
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
  Box,
  Copy,
  DoorOpen,
  Download,
  Eraser,
  Eye,
  Flame,
  FolderOpen,
  Grid,
  Hammer,
  HelpCircle,
  Layers,
  Loader2,
  Mountain,
  MousePointer,
  Paintbrush,
  Palette,
  Pencil,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type { CampaignLike as Campaign, ForgedWall3DAsset, RoomAnnotation, SceneLike as Scene, WallSegment, WallType } from '../../contract';
import { BuilderTopBar } from './builder/BuilderTopBar';
import { BuilderLeftRail } from './builder/BuilderLeftRail';
import { useBuilderShortcuts } from './builder/useBuilderShortcuts';
import {
  buildAlignedForgedWallInstance,
  buildCornerPillarsForWalls,
  buildReliefWallInstance,
  loadForgedWallTemplate,
} from './wallForge/forgedWallMeshLoader';
import {
  reconcileForgedWallsWith2D,
  sanitizeForgedWallForPersistence,
} from './wallForge/wallForgePersistence';
import {
  createDefaultMapMakerLayers,
  createDefaultSceneEffectsConfig,
  isLayerInteractive,
  type MapMakerLayersState,
  type SceneEffectsConfig,
} from './mapMaker/mapMakerLayers';
import { AssetThumbnailDock, type RightDockTab } from './mapMaker/AssetThumbnailDock';
import { WallForgeInspectorPanel } from './wallForge/WallForgeInspectorPanel';
import {
  SceneOutlinerPanel,
  type OutlinerMiniSummary,
  type SpellRenderMode3D,
} from './mapMaker/SceneOutlinerPanel';
import { SelectedWallBar3D } from './mapMaker/SelectedWallBar3D';
import { SelectedEntityBar3D } from './mapMaker/SelectedEntityBar3D';
import {
  createTransformGizmo3D,
  type TransformGizmoHandle,
  type TransformGizmoMode,
} from './mapMaker/TransformGizmo3D';
import {
  ObjectContextMenu3D,
  type ContextMenuTarget3D,
} from './mapMaker/ObjectContextMenu3D';
import { useBuilderHistory, type BuilderSnapshot } from './mapMaker/useBuilderHistory';
import {
  loadBuilderAutosaveDraft,
  loadBuilderMapFromServer,
  parseBuilderMapJson,
  saveBuilderAutosaveDraft,
  saveBuilderMapToServer,
  serializeBuilderMap,
  slugifyBuilderMapName,
  type SavedBuilderMapFile,
  type SavedMiniTransform,
} from './mapMaker/builderMapStorage';
import {
  createPlacementGhost3D,
  createSelectionRing3D,
  type PlacementGhostHandle,
  type SelectionRingHandle,
} from './mapMaker/PlacementGhost3D';
import type { AssetDatabaseCategory, AssetDatabaseItem } from './mapMaker/assetDatabase';
import {
  buildExtrudedWalls,
  getBaseStoneWallTexture,
  normalizeWallSegment,
  pixelToWorld,
  worldToPixel,
  type WallDisplayMode,
  type WallFadeEntry,
  type WallStyle,
} from './wallExtruder';
import {
  buildMiniFromGlbBuffer,
  buildMiniFromStlBuffer,
  buildStandeeFromAvatar,
  loadMiniForToken,
  type LoadedMini,
  type StandeeStyle3D,
} from './mini3dLoader';
import { resolveModel3DForToken } from '../../data/models3dManifest';
import { VfxEngine3D } from './vfx3d/vfxEngine3D';
import { HERO_KIT_PROFILES, getVfxRecipeById, resolveVfxRecipe3D } from './vfx3d/vfxCharacterCatalog';
import type { MiniChoreographyKind } from './vfx3d/vfxTypes';
import type { CombatHitOutcome } from './vfx3d/vfxMiniAnimator';
import {
  createTestZoneStage3D,
  TEST_ZONE_GRID_SIZE,
  TEST_ZONE_PRESET_ID,
  type TestZoneStageHandle,
  type TestZoneTheme,
} from './testZone3D';
import { TEST_ZONE_TARGETS, TestZonePanel } from './TestZonePanel';
import {
  createStarterDungeonTiles,
  generateAutoWalls,
  generateRotCavern,
  generateRotDungeon,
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
  createWaterPlane3D,
  type WaterPlaneHandle,
  type WaterSurfaceMode,
} from './waterPlane3D';
import {
  applyDungeonIBL,
  createContactShadowDecal,
  createDungeonAtmosphere,
  createDungeonGroundMist,
  type DungeonAtmosphereHandle,
  type DungeonGroundMistHandle,
} from './atmosphere3D';
import { SoundEngine3D } from './soundEngine3D';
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
import { CameraDirector3D, type CameraPresetMode } from './cameraDirector3D';
import {
  elevationFtToWorldY,
  type BlueprintAbility,
  type BlueprintPlatform,
  type Dungeon3DBlueprint,
} from './dungeonBlueprint';
import { buildElevatedPlatforms3D, type BuiltPlatformsResult } from './platforms3D';
import { createSunkenCitadelBlueprint } from './sunkenCitadelBlueprint';
import { CAMPAIGN_MAP_SPECS, getCampaignBlueprintById } from './campaignBlueprintsData';
import {
  createRuntimeCombatants,
  findGridPath,
  getPlatformAtGrid,
  isGridSegmentBlockedByWalls,
  planMonsterTurn,
  resolveAbilityAction,
  rollDice,
  type RuntimeCombatant,
} from './autonomousEngine3D';
import { MiniKinematics3D } from './miniKinematics3D';
import {
  AutonomousRpgHud,
  type HeroActionMode,
  type PlayAuthorityMode,
  type ViewPerspectiveMode,
} from './AutonomousRpgHud';
import {
  attachWorldFogToObject3D,
  computeFovPolygonsFor3D,
  computeVisionSourcesFor3D,
  createFogMistMesh,
  FogMaskRenderer,
  isPointCurrentlyVisible,
  isPointExplored,
  isWallExplored,
  type SharedWorldFogUniforms,
} from './fogOfWar3D';
import {
  DOOR_MATERIALS,
  getMaterialDef,
  PILLAR_MATERIALS,
  getFloorPbrBundle,
  registerAiWallVariants,
  setMaterialMaxAnisotropy,
  WALL_MATERIALS,
  type MaterialCategory,
} from './materialCatalog';
import { autoDetectWallMaterials } from './autoStyleWalls';

type SandboxTool =
  | 'orbit'
  | 'paint_tile'
  | 'erase_tile'
  | 'paint_material'
  | 'draw_wall'
  | 'draw_door'
  | 'draw_secret_door'
  | 'draw_window'
  | 'place_torch'
  | 'place_pillar'
  | 'place_chest'
  | 'place_altar'
  | 'place_bone_pile'
  | 'place_loot_pile'
  | 'place_mimic_chest'
  | 'place_treasure_chest'
  | 'remove_prop'
  | 'move_mini';

const SANDBOX_PROP_TOOL_MAP: Partial<Record<SandboxTool, PropType>> = {
  place_torch: 'torch',
  place_pillar: 'pillar',
  place_chest: 'chest',
  place_altar: 'altar',
  place_bone_pile: 'bone_pile',
  place_loot_pile: 'loot_pile',
  place_mimic_chest: 'mimic_chest',
  place_treasure_chest: 'treasure_chest',
};

const DEFAULT_GRID_W = 24;
const DEFAULT_GRID_H = 16;
const DEFAULT_CELL_PX = 64;

const STARTER_PROPS: DungeonProp[] = [
  { id: 'sp_1', type: 'torch', gx: 4, gz: 6 },
  { id: 'sp_2', type: 'torch', gx: 12, gz: 5 },
  { id: 'sp_3', type: 'pillar', gx: 12, gz: 10 },
  { id: 'sp_4', type: 'pillar', gx: 15, gz: 5 },
  { id: 'sp_5', type: 'chest', gx: 19, gz: 7 },
];

export interface Dungeon3DSandboxProps {
  /** Optional host callback to load MistWalker campaigns for the scene picker. */
  loadCampaigns?: () => Promise<Campaign[]>;
  /** Optional API base path for 3D server routes (defaults to '/api/3d'). */
  apiBase?: string;
}

export const Dungeon3DSandbox: React.FC<Dungeon3DSandboxProps> = ({
  loadCampaigns,
  apiBase = '/api/3d',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rayPlaneRef = useRef<THREE.Mesh | null>(null);
  const tilesGroupRef = useRef<THREE.Group | null>(null);
  const terrainHandleRef = useRef<TerrainReliefHandle | null>(null);
  const waterHandleRef = useRef<WaterPlaneHandle | null>(null);
  const platformsHandleRef = useRef<BuiltPlatformsResult | null>(null);
  const atmosphereRef = useRef<DungeonAtmosphereHandle | null>(null);
  const soundEngineRef = useRef<SoundEngine3D | null>(null);
  const cameraDirectorRef = useRef<CameraDirector3D | null>(null);
  const kinematicsRef = useRef<MiniKinematics3D | null>(null);
  const fogMaskRef = useRef<FogMaskRenderer | null>(null);
  const fogMistRef = useRef<ReturnType<typeof createFogMistMesh> | null>(null);
  const sharedFogUniformsRef = useRef<SharedWorldFogUniforms>({
    uFogActive: { value: 0 },
    uFogPlaneSize: { value: new THREE.Vector2(DEFAULT_GRID_W, DEFAULT_GRID_H) },
    uFogBlend: { value: 1.0 },
    uFogDiscardUnexplored: { value: 1.0 },
    uFogVoidColor: { value: new THREE.Color(0x020306) },
  });
  const patchedFogMaterialsRef = useRef<WeakSet<THREE.Material>>(new WeakSet());
  const fogBlendStartRef = useRef<number>(0);
  const exploredPolysRef = useRef<number[][]>([]);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const wallsGroupRef = useRef<THREE.Group | null>(null);
  const wallsDisposeRef = useRef<(() => void) | null>(null);
  const wallFadeEntriesRef = useRef<WallFadeEntry[]>([]);
  const propsGroupRef = useRef<THREE.Group | null>(null);
  const propsDisposeRef = useRef<(() => void) | null>(null);
  const torchLightsRef = useRef<Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>>([]);
  const previewLineRef = useRef<THREE.Line | null>(null);
  const minisRef = useRef<LoadedMini[]>([]);
  const vfxEngineRef = useRef<VfxEngine3D | null>(null);
  const composerRef = useRef<GrimdarkComposerHandle | null>(null);
  const groundMistRef = useRef<DungeonGroundMistHandle | null>(null);
  const backdropV2Ref = useRef<BiomeBackdropV2Handle | null>(null);
  const torchFlamesV2Ref = useRef<TorchFlamesV2Handle | null>(null);
  const roomDressingV2Ref = useRef<RoomDressingV2Handle | null>(null);
  const [vfxPanelOpen, setVfxPanelOpen] = useState(true);
  const [selectedHeroId, setSelectedHeroId] = useState<string>('stavros');
  const [vfxSoundOn, setVfxSoundOn] = useState<boolean>(false);
  const testZoneStageRef = useRef<TestZoneStageHandle | null>(null);
  const tileMaterialsRef = useRef<Map<TileMaterialId, THREE.MeshStandardMaterial>>(new Map());
  const tileTexturesRef = useRef<THREE.Texture[]>([]);

  const initialMapParams = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        map: null as string | null,
        title: null as string | null,
        blueprint: null as Dungeon3DBlueprint | null,
        isTestZone: false,
      };
    }
    const sp = new URLSearchParams(window.location.search);
    const hasCustomMap = Boolean(sp.get('map'));
    const presetName = sp.get('preset') ?? (hasCustomMap ? null : 'vecna-ch7-tomb-unified');
    const isTestZone = presetName === TEST_ZONE_PRESET_ID;
    const blueprint = isTestZone
      ? null
      : presetName === 'sunken-citadel'
        ? createSunkenCitadelBlueprint(DEFAULT_CELL_PX)
        : presetName
          ? getCampaignBlueprintById(presetName, DEFAULT_CELL_PX)
          : null;
    return {
      map: isTestZone ? null : blueprint?.mapUrl || sp.get('map'),
      title: isTestZone
        ? 'Blank Test Zone (Animations & Spells)'
        : blueprint?.title || sp.get('title'),
      blueprint,
      isTestZone,
    };
  }, []);

  const [testZoneMode, setTestZoneMode] = useState<boolean>(() => initialMapParams.isTestZone);
  const [testZoneTargetId, setTestZoneTargetId] = useState<string>('gargoyle');
  const [testZoneDistanceFt, setTestZoneDistanceFt] = useState<number>(20);
  const [testZoneHitOutcome, setTestZoneHitOutcome] = useState<CombatHitOutcome>('hit');
  const [testZoneRangeRings, setTestZoneRangeRings] = useState<boolean>(true);
  const [testZoneTheme, setTestZoneTheme] = useState<TestZoneTheme>('dark_studio');
  const [wallForgeOpen, setWallForgeOpen] = useState<boolean>(false);
  const [forgedWalls, setForgedWalls] = useState<Record<string, ForgedWall3DAsset>>({});
  // Distinct Top-Level Mode: Builder Mode (Unified 3D Studio) vs Play Mode (Full-Screen Tabletop)
  const [workspaceMode, setWorkspaceMode] = useState<'builder' | 'play'>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('mode') === 'play') return 'play';
    }
    return 'builder';
  });
  const workspaceModeRef = useRef<'builder' | 'play'>(workspaceMode);
  workspaceModeRef.current = workspaceMode;

  const [rightDockTab, setRightDockTab] = useState<RightDockTab>('add');
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const [transformGizmoMode, setTransformGizmoMode] = useState<TransformGizmoMode>('translate');
  const [transformSnap, setTransformSnap] = useState<boolean>(true);
  const transformGizmoRef = useRef<TransformGizmoHandle | null>(null);
  const onGizmoCommitRef = useRef<(obj: THREE.Object3D) => void>(() => {});
  const [effectsConfig, setEffectsConfig] = useState<SceneEffectsConfig>(() =>
    createDefaultSceneEffectsConfig()
  );
  const [standeeStyle, setStandeeStyle] = useState<StandeeStyle3D>('sculpted_relief');
  const standeeStyleRef = useRef<StandeeStyle3D>(standeeStyle);
  standeeStyleRef.current = standeeStyle;
  const [spellRenderMode, setSpellRenderMode] = useState<SpellRenderMode3D>('hybrid_3d');
  const spellRenderModeRef = useRef<SpellRenderMode3D>(spellRenderMode);
  spellRenderModeRef.current = spellRenderMode;
  const [hiddenPropIds, setHiddenPropIds] = useState<Set<string>>(() => new Set());
  const [outlinerVersion, setOutlinerVersion] = useState<number>(0);

  const [mapLayers, setMapLayers] = useState<MapMakerLayersState>(() =>
    createDefaultMapMakerLayers()
  );
  const mapLayersRef = useRef<MapMakerLayersState>(mapLayers);
  mapLayersRef.current = mapLayers;
  const [assetDbOpen, setAssetDbOpen] = useState<boolean>(false);
  const [assetDbCategory, setAssetDbCategory] = useState<AssetDatabaseCategory>('objects');
  const [armedDbAsset, setArmedDbAsset] = useState<AssetDatabaseItem | null>(null);
  const armedDbAssetRef = useRef<AssetDatabaseItem | null>(null);
  armedDbAssetRef.current = armedDbAsset;
  const [assetDockOpen, setAssetDockOpen] = useState<boolean>(true);
  const [contextMenuTarget, setContextMenuTarget] = useState<ContextMenuTarget3D | null>(null);
  const rightClickStartRef = useRef<{ x: number; y: number } | null>(null);
  const testZoneModeRef = useRef<boolean>(initialMapParams.isTestZone);
  testZoneModeRef.current = testZoneMode;
  const testZonePointerRef = useRef<{
    mode: 'click_floor' | 'drag_hero';
    startClientX: number;
    startClientY: number;
    destX: number;
    destZ: number;
  } | null>(null);
  const [placementRotationY, setPlacementRotationY] = useState<number>(0);
  const placementRotationYRef = useRef<number>(0);
  placementRotationYRef.current = placementRotationY;
  const [selectedEntity, setSelectedEntity] = useState<{
    kind: 'prop' | 'mini';
    id: string;
    label: string;
  } | null>(null);
  const selectedEntityRef = useRef(selectedEntity);
  selectedEntityRef.current = selectedEntity;
  const draggingEntityRef = useRef<{
    kind: 'prop' | 'mini';
    id: string;
    snapshotPushed: boolean;
  } | null>(null);
  const placementGhostRef = useRef<PlacementGhostHandle | null>(null);
  const selectionRingRef = useRef<SelectionRingHandle | null>(null);
  const selectedWallHighlightRef = useRef<THREE.Mesh | null>(null);
  const [controlsHelpOpen, setControlsHelpOpen] = useState<boolean>(false);
  const [savedDraftOffer, setSavedDraftOffer] = useState<SavedBuilderMapFile | null>(() =>
    loadBuilderAutosaveDraft()
  );
  const [justSaved, setJustSaved] = useState(false);
  const mw3dImportInputRef = useRef<HTMLInputElement | null>(null);
  const builderHistory = useBuilderHistory(40);

  const [gridDims, setGridDims] = useState(() => {
    const bp = initialMapParams.blueprint;
    const w = bp?.gridW || DEFAULT_GRID_W;
    const h = bp?.gridH || DEFAULT_GRID_H;
    const cp = bp?.cellPx || DEFAULT_CELL_PX;
    return {
      gridW: w,
      gridH: h,
      cellPx: cp,
      exactMapW: w * cp,
      exactMapH: h * cp,
      hasExplicitDims: true,
      gridOffsetX: 0,
      gridOffsetY: 0,
    };
  });
  const gridW = gridDims.gridW;
  const gridH = gridDims.gridH;
  const cellPx = gridDims.cellPx;
  const mapW = gridDims.exactMapW;
  const mapH = gridDims.exactMapH;

  const [activeBlueprint, setActiveBlueprint] = useState<Dungeon3DBlueprint | null>(
    () => initialMapParams.blueprint
  );
  const [platforms, setPlatforms] = useState<BlueprintPlatform[]>(
    () => initialMapParams.blueprint?.platforms || []
  );

  // Autonomous Tactical RPG + Live DM Authority State
  const [playMode, setPlayMode] = useState<PlayAuthorityMode>(() =>
    workspaceMode === 'play' && initialMapParams.blueprint ? 'autonomous' : 'live_dm'
  );
  const [viewPerspective, setViewPerspective] = useState<ViewPerspectiveMode>(() =>
    workspaceMode === 'play' && initialMapParams.blueprint ? 'player' : 'dm'
  );
  const [rpgCombatants, setRpgCombatants] = useState<RuntimeCombatant[]>(() =>
    initialMapParams.blueprint ? createRuntimeCombatants(initialMapParams.blueprint) : []
  );
  const [inCombat, setInCombat] = useState<boolean>(false);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [activeCombatantId, setActiveCombatantId] = useState<string | null>(() =>
    initialMapParams.blueprint?.combatants[0]?.id || null
  );
  const [heroActionMode, setHeroActionMode] = useState<HeroActionMode>('move');
  const [selectedAbilityId, setSelectedAbilityId] = useState<string | null>(null);
  const [gold, setGold] = useState<number>(0);
  const [potions, setPotions] = useState<number>(2);
  const [narrationToast, setNarrationToast] = useState<{ title: string; text: string } | null>(() => {
    const z0 = initialMapParams.blueprint?.zones[0];
    return z0 ? { title: z0.name, text: z0.narration } : null;
  });
  const [combatLog, setCombatLog] = useState<string[]>(() =>
    initialMapParams.blueprint
      ? [`Entered ${initialMapParams.blueprint.title}. Click the floor to explore, or press [E] near doors & levers.`]
      : []
  );
  const [discoveredZoneIds, setDiscoveredZoneIds] = useState<Record<string, boolean>>(() => {
    const z0 = initialMapParams.blueprint?.zones[0];
    return z0 ? { [z0.id]: true } : {};
  });
  const [triggeredInteractables, setTriggeredInteractables] = useState<Record<string, boolean>>({});
  const [bossPhase2Triggered, setBossPhase2Triggered] = useState<boolean>(false);
  const [rpgFogEnabled, setRpgFogEnabled] = useState<boolean>(
    () =>
      workspaceMode === 'play' &&
      Boolean(initialMapParams.blueprint && !initialMapParams.blueprint.disableFogOfWar)
  );
  const [rpgOutcome, setRpgOutcome] = useState<'playing' | 'victory' | 'defeat'>('playing');

  const [tiles, setTiles] = useState<Map<string, TileMaterialId>>(() =>
    initialMapParams.isTestZone || initialMapParams.map ? new Map() : createStarterDungeonTiles()
  );
  const [manualWalls, setManualWalls] = useState<WallSegment[]>(() =>
    initialMapParams.isTestZone
      ? []
      : initialMapParams.blueprint
        ? initialMapParams.blueprint.walls
        : initialMapParams.map
          ? []
          : [
              {
                id: 'starter_door_1',
                p1: { x: 11 * DEFAULT_CELL_PX, y: 7 * DEFAULT_CELL_PX },
                p2: { x: 11 * DEFAULT_CELL_PX, y: 9 * DEFAULT_CELL_PX },
                wallType: 'door',
                doorState: 'closed',
              },
            ]
  );
  const [scenePickerOpen, setScenePickerOpen] = useState<boolean>(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState<boolean>(false);
  const [sceneTitle, setSceneTitle] = useState<string>(
    initialMapParams.title || (initialMapParams.map ? '3D Base Map Preview' : 'Pure 3D Dungeon')
  );
  const [sceneMapUrl, setSceneMapUrl] = useState<string | null>(initialMapParams.map);
  const [floorMode, setFloorMode] = useState<'tiles' | 'map_relief'>(
    initialMapParams.map ? 'map_relief' : 'tiles'
  );
  const [reliefScale, setReliefScale] = useState<number>(
    initialMapParams.blueprint?.reliefScale ?? 0.75
  );
  const [waterMode, setWaterMode] = useState<WaterSurfaceMode>(
    initialMapParams.blueprint?.waterMode || (initialMapParams.map ? 'water' : 'off')
  );
  const [waterLevel, setWaterLevel] = useState<number>(
    initialMapParams.blueprint?.waterLevel ?? 0.21
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetMode>('isometric');
  const [audioMuted, setAudioMuted] = useState<boolean>(true);
  const [defaultWallMaterial, setDefaultWallMaterial] = useState<string>('ashlar_stone');
  const [defaultDoorMaterial, setDefaultDoorMaterial] = useState<string>('door_oak');
  const [defaultPillarMaterial, setDefaultPillarMaterial] = useState<string>('pillar_stone');
  const [wallMaterialOverrides, setWallMaterialOverrides] = useState<Record<string, string>>({});
  const [materialTab, setMaterialTab] = useState<MaterialCategory>('wall');
  const [activeBrushMaterial, setActiveBrushMaterial] = useState<string>('timber_plaster');
  const [aiGeneratingTiles, setAiGeneratingTiles] = useState<boolean>(false);
  const [materialVersion, setMaterialVersion] = useState<number>(0);
  const loadedMapImageRef = useRef<HTMLImageElement | null>(null);
  const importedZonesRef = useRef<RoomAnnotation[]>([]);
  const autoStyledForSceneRef = useRef<boolean>(Boolean(initialMapParams.blueprint));
  const [propsList, setPropsList] = useState<DungeonProp[]>(() =>
    initialMapParams.isTestZone
      ? []
      : initialMapParams.blueprint
        ? initialMapParams.blueprint.props
        : initialMapParams.map
          ? []
          : STARTER_PROPS
  );
  const [wallStyle, setWallStyle] = useState<WallStyle>('stone');
  const [autoWallEnabled, setAutoWallEnabled] = useState<boolean>(
    !initialMapParams.isTestZone && !initialMapParams.map
  );
  const [wallFadeEnabled, setWallFadeEnabled] = useState<boolean>(true);
  const [moodLighting, setMoodLighting] = useState<boolean>(false);
  const [visualPreset, setVisualPreset] = useState<VisualPresetId>(() => {
    try {
      const saved = localStorage.getItem('mw3d_visual_preset') as VisualPresetId | null;
      if (saved && saved in VISUAL_PRESETS) return saved;
    } catch {
      // ignore
    }
    return 'grimdark';
  });
  const [prototypeV2Enabled, setPrototypeV2Enabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('proto') === 'v1') return false;
      if (params.get('proto') === 'v2') return true;
    }
    return true;
  });
  const [protoBiome, setProtoBiome] = useState<PrototypeBiomeId>(
    () =>
      initialMapParams.blueprint?.biomeId ||
      inferBiomeFromScene(
        initialMapParams.blueprint?.title || '',
        initialMapParams.blueprint?.mapUrl || initialMapParams.map || ''
      )
  );
  const [protoFrameStyle, setProtoFrameStyle] = useState<MapFrameStyle>('world');
  const [protoDressingEnabled, setProtoDressingEnabled] = useState<boolean>(true);
  const [activeTileMat, setActiveTileMat] = useState<TileMaterialId>('stone');
  const [brushSize, setBrushSize] = useState<1 | 3>(1);
  const [tool, setTool] = useState<SandboxTool>('orbit');
  const [displayMode, setDisplayMode] = useState<WallDisplayMode>('full');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [drawStartPx, setDrawStartPx] = useState<{ x: number; y: number } | null>(null);
  const [isPointerPainting, setIsPointerPainting] = useState<boolean>(false);
  const [minisList, setMinisList] = useState<Array<{ id: string; name: string; color: string }>>([]);
  const [selectedMiniId, setSelectedMiniId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>(
    'Drag to orbit • Paint 3D tiles, place torches & props • Drop .STL minis'
  );

  const allWalls = useMemo(() => {
    const auto = autoWallEnabled ? generateAutoWalls(tiles, cellPx) : [];
    return [...auto, ...manualWalls].map((w) => {
      const override = wallMaterialOverrides[w.id];
      return override ? { ...w, materialId: override } : w;
    });
  }, [tiles, autoWallEnabled, manualWalls, cellPx, wallMaterialOverrides]);

  const materialTabRef = useRef(materialTab);
  materialTabRef.current = materialTab;
  const activeBrushMaterialRef = useRef(activeBrushMaterial);
  activeBrushMaterialRef.current = activeBrushMaterial;

  const gridDimsRef = useRef({ gridW, gridH, cellPx, mapW, mapH });
  gridDimsRef.current = { gridW, gridH, cellPx, mapW, mapH };

  const toolRef = useRef(tool);
  toolRef.current = tool;
  const activeTileMatRef = useRef(activeTileMat);
  activeTileMatRef.current = activeTileMat;
  const brushSizeRef = useRef(brushSize);
  brushSizeRef.current = brushSize;
  const snapRef = useRef(snapToGrid);
  snapRef.current = snapToGrid;
  const drawStartRef = useRef(drawStartPx);
  drawStartRef.current = drawStartPx;
  const isPaintingRef = useRef(isPointerPainting);
  isPaintingRef.current = isPointerPainting;
  const selectedMiniIdRef = useRef(selectedMiniId);
  selectedMiniIdRef.current = selectedMiniId;
  const wallFadeRef = useRef(wallFadeEnabled);
  wallFadeRef.current = wallFadeEnabled;
  const displayModeRef = useRef(displayMode);
  displayModeRef.current = displayMode;

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080d);
    scene.fog = new THREE.FogExp2(0x07080d, 0.015);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      200
    );
    camera.position.set(0, 17, 15);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    setMaterialMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Dark Medieval Cellar HDRI Environment IBL (authentic dark-fantasy reflections)
    const disposeIBL = applyDungeonIBL(renderer, scene, 0.28);

    // GPU Atmospheric dust motes / embers + low-lying drifting floor mist + Sound Engine + Camera Director
    const atmosphere = createDungeonAtmosphere({
      worldW: DEFAULT_GRID_W * 1.6,
      worldH: DEFAULT_GRID_H * 1.6,
      count: 240,
      mode: 'dust',
    });
    scene.add(atmosphere.group);
    atmosphereRef.current = atmosphere;

    // 3D Builder Ghost Placement Cursor & Selected Object Ring
    const placementGhost = createPlacementGhost3D();
    scene.add(placementGhost.group);
    placementGhostRef.current = placementGhost;

    const selectionRing = createSelectionRing3D();
    scene.add(selectionRing.group);
    selectionRingRef.current = selectionRing;

    // Glowing amber floor highlight strip under the currently selected 3D wall
    const wallHlMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 0.55),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    wallHlMesh.rotation.x = -Math.PI / 2;
    wallHlMesh.position.y = 0.055;
    wallHlMesh.visible = false;
    scene.add(wallHlMesh);
    selectedWallHighlightRef.current = wallHlMesh;

    const groundMist = createDungeonGroundMist({
      worldW: DEFAULT_GRID_W * 1.4,
      worldH: DEFAULT_GRID_H * 1.4,
      opacity: visualPreset === 'classic_bright' ? 0 : visualPreset === 'torchlit_crypt' ? 0.3 : 0.2,
    });
    scene.add(groundMist.mesh);
    groundMistRef.current = groundMist;

    const soundEngine = new SoundEngine3D();
    soundEngine.setMuted(true);
    soundEngineRef.current = soundEngine;
    const cameraDirector = new CameraDirector3D();
    cameraDirectorRef.current = cameraDirector;
    const kinematics = new MiniKinematics3D();
    kinematicsRef.current = kinematics;
    const fogMask = new FogMaskRenderer();
    fogMaskRef.current = fogMask;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.15;
    controls.minDistance = 4;
    controls.maxDistance = 55;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.addEventListener('start', () => cameraDirector.cancelTransition());
    controlsRef.current = controls;

    // Interactive 3D Transform Gizmo (Move arrows, 3-axis Rotate rings, Uniform/Axis Stretch handles)
    const transformGizmo = createTransformGizmo3D({
      camera,
      domElement: renderer.domElement,
      scene,
      onDraggingChanged: (dragging) => {
        controls.enabled = !dragging;
      },
      onTransformCommit: (obj) => {
        onGizmoCommitRef.current(obj);
      },
    });
    transformGizmoRef.current = transformGizmo;

    // Lighting
    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.55);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x0f172a, 0.4);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    dirLight.position.set(14, 24, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 70;
    const d = 22;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    dirLightRef.current = dirLight;

    const rayGeo = new THREE.PlaneGeometry(DEFAULT_GRID_W * 2, DEFAULT_GRID_H * 2);
    rayGeo.rotateX(-Math.PI / 2);
    const rayMat = new THREE.MeshBasicMaterial({ visible: false });
    const rayPlane = new THREE.Mesh(rayGeo, rayMat);
    scene.add(rayPlane);
    rayPlaneRef.current = rayPlane;

    const gridHelper = new THREE.GridHelper(Math.max(DEFAULT_GRID_W, DEFAULT_GRID_H), Math.max(DEFAULT_GRID_W, DEFAULT_GRID_H), 0xf59e0b, 0x27272a);
    gridHelper.position.y = 0.006;
    (gridHelper.material as THREE.Material).opacity = 0.35;
    (gridHelper.material as THREE.Material).transparent = true;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    // Hybrid 3D VFX Engine & Selective Emissive Bloom
    const vfxGroup = new THREE.Group();
    scene.add(vfxGroup);
    const vfxEngine = new VfxEngine3D({
      rootGroup: vfxGroup,
      qualityTier: 'high',
      enableSandboxAudio: true,
      onImpact: (ev) => {
        if (composerRef.current && ev.pulseStrength > 0.05) {
          const ndc = ev.worldPos.clone().project(camera);
          const u = THREE.MathUtils.clamp((ndc.x + 1) * 0.5, 0.05, 0.95);
          const v = THREE.MathUtils.clamp((ndc.y + 1) * 0.5, 0.05, 0.95);
          composerRef.current.triggerImpactPulse(ev.pulseStrength, [u, v], ev.isCrit ? 0.42 : 0.32);
        }
        if (ev.intensity > 0.04) {
          cameraDirectorRef.current?.triggerDirectionalKick(ev.direction, ev.intensity * 0.85, 0.24);
        }
        if (ev.fovPunchDeg > 0.2) {
          cameraDirectorRef.current?.triggerFovPunch(ev.fovPunchDeg, ev.isCrit ? 0.3 : 0.22);
        }
      },
    });
    vfxEngineRef.current = vfxEngine;

    const composer = createGrimdarkComposer({
      renderer,
      scene,
      camera,
      width: container.clientWidth || 1200,
      height: Math.max(1, container.clientHeight || 800),
      preset: visualPreset,
      qualityTier: 'high',
    });
    composerRef.current = composer;

    applyVisualPresetToScene({
      preset: visualPreset,
      renderer,
      scene,
      ambientLight: ambient,
      hemiLight: hemi,
      dirLight,
      moodLightOverride: moodLighting,
    });

    const texLoader = new THREE.TextureLoader();
    const matMap = new Map<TileMaterialId, THREE.MeshStandardMaterial>();
    (Object.keys(TILE_MATERIALS) as TileMaterialId[]).forEach((matId) => {
      const cfg = TILE_MATERIALS[matId];
      const pbr = getFloorPbrBundle(matId, 1, 1);
      let tex: THREE.Texture | null = pbr?.map ?? null;
      if (!tex && cfg.textureUrl) {
        tex = texLoader.load(cfg.textureUrl);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
        tileTexturesRef.current.push(tex);
      }
      const hasPbr = Boolean(pbr?.normalMap);
      const floorTint =
        matId === 'wood' ? 0x91745c : matId === 'crypt' ? 0x8e99a8 : 0xa8a49c;
      const mat = new THREE.MeshStandardMaterial({
        color: tex ? floorTint : cfg.fallbackColor,
        map: tex,
        normalMap: pbr?.normalMap ?? null,
        normalScale: pbr?.normalMap
          ? new THREE.Vector2(pbr.normalScale, pbr.normalScale)
          : undefined,
        bumpMap: !hasPbr ? tex : null,
        bumpScale: !hasPbr ? 0.025 : 0,
        roughnessMap: pbr?.armMap ?? null,
        aoMap: pbr?.armMap ?? null,
        aoMapIntensity: pbr?.aoMapIntensity ?? 1.2,
        roughness: hasPbr ? Math.max(0.82, cfg.roughness) : cfg.roughness,
        metalness: 0.06,
        emissive: cfg.emissiveColor ? new THREE.Color(cfg.emissiveColor) : new THREE.Color(0x000000),
        emissiveIntensity: cfg.emissiveIntensity ?? 0,
      });
      if (hasPbr) {
        applyGrimdarkSurfaceShader(mat, {
          mode: 'floor',
          heightMap: pbr?.dispMap ?? null,
          pomScale: pbr?.pomScale ?? 0.02,
          puddleStrength: matId === 'wood' ? 0.18 : 0.45,
        });
      }
      matMap.set(matId, mat);
    });
    tileMaterialsRef.current = matMap;

    const tilesGroup = new THREE.Group();
    tilesGroup.name = 'dungeon-tiles';
    scene.add(tilesGroup);
    tilesGroupRef.current = tilesGroup;

    const previewGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.1, 0),
      new THREE.Vector3(0, 0.1, 0),
    ]);
    const previewMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
    const previewLine = new THREE.Line(previewGeo, previewMat);
    previewLine.visible = false;
    scene.add(previewLine);
    previewLineRef.current = previewLine;

    const camDir = new THREE.Vector3();
    const toWall = new THREE.Vector3();
    const panFwd = new THREE.Vector3();
    const panRight = new THREE.Vector3();
    const panDelta = new THREE.Vector3();
    const orbitOffset = new THREE.Vector3();
    const orbitSpherical = new THREE.Spherical();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const pressedKeys = new Set<string>();
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    renderer.domElement.addEventListener('contextmenu', preventContextMenu);

    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);

    const onCamKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        // In Play Mode, Space is reserved for RPG turn control — only reset camera in Builder / Test Zone
        if (workspaceModeRef.current === 'play') return;
        e.preventDefault();
        camera.position.set(0, 17, 15);
        controls.target.set(0, 0, 0);
        controls.update();
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        if (key.startsWith('arrow')) e.preventDefault();
        pressedKeys.add(key);
      }
    };
    const onCamKeyUp = (e: KeyboardEvent) => pressedKeys.delete(e.key.toLowerCase());
    const onCamBlur = () => pressedKeys.clear();
    window.addEventListener('keydown', onCamKeyDown);
    window.addEventListener('keyup', onCamKeyUp);
    window.addEventListener('blur', onCamBlur);

    let animId = 0;
    const startTime = performance.now();
    let prevTime = startTime;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - prevTime) * 0.001, 0.05);
      prevTime = now;

      if (pressedKeys.size > 0 && controls.enabled) {
        const moveFwd = (pressedKeys.has('w') ? 1 : 0) - (pressedKeys.has('s') ? 1 : 0);
        const moveRight = (pressedKeys.has('d') ? 1 : 0) - (pressedKeys.has('a') ? 1 : 0);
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
        const yaw = (pressedKeys.has('arrowleft') ? 1 : 0) - (pressedKeys.has('arrowright') ? 1 : 0);
        const pitch = (pressedKeys.has('arrowup') ? 1 : 0) - (pressedKeys.has('arrowdown') ? 1 : 0);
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

      const elapsed = (performance.now() - startTime) * 0.001;

      // Flicker torch PointLights organically
      for (const t of torchLightsRef.current) {
        const flicker =
          Math.sin(elapsed * 7.5 + t.phase) * 0.25 +
          Math.sin(elapsed * 13.2 + t.phase * 1.3) * 0.15;
        t.light.intensity = Math.max(1.2, t.baseIntensity + flicker);
      }

      // Tick subtle idle hover/pulse animations and skeletal GLB mixers on minis
      for (const m of minisRef.current) {
        m.tickIdle?.(elapsed);
        m.tickAnimation?.(dt);
      }

      // Camera-occlusion wall fade in Full mode
      const shouldFade = wallFadeRef.current && displayModeRef.current === 'full';
      if (wallFadeEntriesRef.current.length > 0) {
        camDir.subVectors(controls.target, camera.position);
        const targetDist = camDir.length();
        camDir.normalize();

        for (const entry of wallFadeEntriesRef.current) {
          let targetOpacity = 1.0;
          if (shouldFade) {
            toWall.subVectors(entry.midpoint, camera.position);
            const proj = toWall.dot(camDir);
            const perpSq = toWall.lengthSq() - proj * proj;
            // Fade walls between camera and orbit target within a central corridor
            if (proj > 0.5 && proj < targetDist - 0.6 && perpSq < 28) {
              targetOpacity = 0.22;
            }
          }
          for (const mat of entry.materials) {
            const nextOpacity = mat.opacity + (targetOpacity - mat.opacity) * 0.18;
            mat.opacity = nextOpacity;
            const wantTransparent = nextOpacity < 0.98;
            if (mat.transparent !== wantTransparent) {
              mat.transparent = wantTransparent;
              mat.needsUpdate = true;
            }
          }
        }
      }

      if (vfxEngineRef.current && vfxEngineRef.current.hasActiveAnimations()) {
        vfxEngineRef.current.update(dt);
      }

      // Camera Director transitions + micro-shake + animated water, dust, fog & mini kinematics
      const elapsedSec = (now - startTime) * 0.001;
      cameraDirectorRef.current?.update(dt, camera, controls);
      kinematicsRef.current?.update(
        dt,
        elapsedSec,
        minisRef.current,
        (id) => Boolean(vfxEngineRef.current?.miniAnimator.isAnimating(id))
      );
      waterHandleRef.current?.update(elapsedSec);
      platformsHandleRef.current?.update?.(elapsedSec);
      atmosphereRef.current?.update(elapsedSec);
      if (fogMistRef.current) {
        fogMistRef.current.material.uniforms.uTime.value = elapsedSec;
      }
      if (fogBlendStartRef.current > 0) {
        const dt = (performance.now() - fogBlendStartRef.current) / 420;
        if (dt >= 1) {
          sharedFogUniformsRef.current.uFogBlend.value = 1.0;
          fogBlendStartRef.current = 0;
        } else {
          const t = Math.max(0, dt);
          sharedFogUniformsRef.current.uFogBlend.value = t * t * (3 - 2 * t);
        }
      }

      // Camera-linked texel-snapped shadow frustum so shadows stay crisp across large dungeons
      const snapX = Math.round(controls.target.x * 2) / 2;
      const snapZ = Math.round(controls.target.z * 2) / 2;
      dirLight.position.set(snapX + 14, 24, snapZ + 12);
      dirLight.target.position.set(snapX, 0, snapZ);
      dirLight.target.updateMatrixWorld();

      const shake = vfxEngineRef.current?.getCameraShakeOffset();
      const hasShake = shake && shake.lengthSq() > 1e-8;
      if (hasShake) camera.position.add(shake);
      const tSec = now * 0.001;
      groundMistRef.current?.update(tSec);
      backdropV2Ref.current?.update(tSec);
      torchFlamesV2Ref.current?.update(tSec);
      composerRef.current?.update(tSec);
      if (composerRef.current) {
        composerRef.current.render();
      } else {
        renderer.render(scene, camera);
      }
      if (hasShake) camera.position.sub(shake);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h, renderer.getPixelRatio());
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onCamKeyDown);
      window.removeEventListener('keyup', onCamKeyUp);
      window.removeEventListener('blur', onCamBlur);
      renderer.domElement.removeEventListener('contextmenu', preventContextMenu);
      controls.dispose();
      transformGizmo.dispose();
      transformGizmoRef.current = null;
      disposeIBL();
      atmosphere.dispose();
      placementGhost.dispose();
      placementGhostRef.current = null;
      selectionRing.dispose();
      selectionRingRef.current = null;
      wallHlMesh.geometry.dispose();
      (wallHlMesh.material as THREE.Material).dispose();
      selectedWallHighlightRef.current = null;
      atmosphereRef.current = null;
      groundMist.dispose();
      groundMistRef.current = null;
      backdropV2Ref.current?.dispose();
      backdropV2Ref.current = null;
      torchFlamesV2Ref.current?.dispose();
      torchFlamesV2Ref.current = null;
      roomDressingV2Ref.current?.dispose();
      roomDressingV2Ref.current = null;
      soundEngine.dispose();
      soundEngineRef.current = null;
      cameraDirectorRef.current = null;
      kinematics.clearAll();
      kinematicsRef.current = null;
      fogMistRef.current?.dispose();
      fogMistRef.current = null;
      fogMask.dispose();
      fogMaskRef.current = null;
      waterHandleRef.current?.dispose();
      waterHandleRef.current = null;
      rayGeo.dispose();
      rayMat.dispose();
      gridHelper.dispose();
      previewGeo.dispose();
      previewMat.dispose();
      tileMaterialsRef.current.forEach((m) => m.dispose());
      tileMaterialsRef.current.clear();
      tileTexturesRef.current.forEach((t) => t.dispose());
      tileTexturesRef.current = [];
      minisRef.current.forEach((m) => m.dispose());
      minisRef.current = [];
      vfxEngine.dispose();
      vfxEngineRef.current = null;
      composer.dispose();
      composerRef.current = null;
      testZoneStageRef.current?.dispose();
      testZoneStageRef.current = null;
      wallsDisposeRef.current?.();
      propsDisposeRef.current?.();
      terrainHandleRef.current?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Visual preset & mood lighting sync (skipped while Blank Test Zone owns studio lighting)
  useEffect(() => {
    try {
      localStorage.setItem('mw3d_visual_preset', visualPreset);
    } catch {
      // ignore
    }
    if (testZoneMode) return;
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
        moodLightOverride: moodLighting,
      });
    }
    composerRef.current?.applyPreset(visualPreset);
    groundMistRef.current?.setIntensity(
      visualPreset === 'classic_bright' ? 0 : visualPreset === 'torchlit_crypt' ? 0.3 : 0.2
    );
  }, [visualPreset, moodLighting, testZoneMode]);

  // Isolated Blank Test Zone stage lifecycle (flat matte floor, 5 ft grid, 10/20/30 ft AoE rings, clean studio lighting)
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    if (!testZoneMode) {
      if (testZoneStageRef.current) {
        scene.remove(testZoneStageRef.current.group);
        testZoneStageRef.current.dispose();
        testZoneStageRef.current = null;
      }
      if (atmosphereRef.current) atmosphereRef.current.group.visible = true;
      if (groundMistRef.current) groundMistRef.current.mesh.visible = true;
      return;
    }

    // Strip atmospheric dust & ground mist so zero dungeon variables interfere
    if (atmosphereRef.current) atmosphereRef.current.group.visible = false;
    if (groundMistRef.current) groundMistRef.current.mesh.visible = false;

    const stage = createTestZoneStage3D({
      size: TEST_ZONE_GRID_SIZE,
      theme: testZoneTheme,
      showGrid,
      showRangeRings: testZoneRangeRings,
    });
    stage.setRangeCenter((testZoneDistanceFt / 5) * 0.5, 0);
    scene.add(stage.group);
    testZoneStageRef.current = stage;

    // Clean, even studio lighting & neutral background
    const isDark = testZoneTheme === 'dark_studio';
    scene.background = new THREE.Color(isDark ? 0x0b0e14 : 0x1e2430);
    scene.fog = null;
    renderer.toneMappingExposure = isDark ? 1.05 : 1.15;
    if (ambientLightRef.current) {
      ambientLightRef.current.color.setHex(0xe2e8f0);
      ambientLightRef.current.intensity = isDark ? 0.72 : 1.05;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.setHex(0xf8fafc);
      hemiLightRef.current.groundColor.setHex(isDark ? 0x1e293b : 0x334155);
      hemiLightRef.current.intensity = isDark ? 0.55 : 0.75;
    }
    if (dirLightRef.current) {
      dirLightRef.current.color.setHex(0xffffff);
      dirLightRef.current.intensity = isDark ? 1.35 : 1.5;
    }
    composerRef.current?.applyPreset('classic_bright');

    return () => {
      scene.remove(stage.group);
      stage.dispose();
      if (testZoneStageRef.current === stage) {
        testZoneStageRef.current = null;
      }
    };
  }, [testZoneMode, testZoneTheme]);

  // Sync grid & AoE ring toggles on the Blank Test Zone stage without rebuilding it
  useEffect(() => {
    if (!testZoneMode || !testZoneStageRef.current) return;
    testZoneStageRef.current.setGridVisible(showGrid);
    testZoneStageRef.current.setRangeRingsVisible(testZoneRangeRings);
    testZoneStageRef.current.setRangeCenter((testZoneDistanceFt / 5) * 0.5, 0);
  }, [testZoneMode, showGrid, testZoneRangeRings, testZoneDistanceFt]);

  // Auto-select matching Prototype V2 biome when switching campaign maps/scenes
  useEffect(() => {
    setProtoBiome(inferBiomeFromScene(sceneTitle, sceneMapUrl || '', waterMode));
  }, [sceneTitle, sceneMapUrl, waterMode]);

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
        applyVisualPresetToScene({
          preset: visualPreset,
          renderer,
          scene,
          ambientLight: ambientLightRef.current,
          hemiLight: hemiLightRef.current,
          dirLight: dirLightRef.current,
          moodLightOverride: moodLighting,
        });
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
    // Ensure Prototype V2 scenes stay well-lit and legible rather than crushed to black
    renderer.toneMappingExposure = Math.max(renderer.toneMappingExposure, 1.24);
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = Math.max(ambientLightRef.current.intensity, 0.72);
    }
    backdropV2Ref.current = handle;

    return () => {
      scene.remove(handle.group);
      handle.dispose();
      if (backdropV2Ref.current === handle) {
        backdropV2Ref.current = null;
      }
    };
  }, [prototypeV2Enabled, gridW, gridH, protoBiome, protoFrameStyle, visualPreset, moodLighting]);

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
      props: propsList,
      gridW,
      gridH,
      accentHex: PROTOTYPE_BIOMES[protoBiome].windowShaftHex,
    });
    const dressingHandle = buildRoomDressingV2(allWalls, {
      mapWidth: mapW,
      mapHeight: mapH,
      gridSize: cellPx,
      displayMode,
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
    propsList,
    allWalls,
    gridW,
    gridH,
    mapW,
    mapH,
    cellPx,
    displayMode,
    protoBiome,
  ]);

  // Rebuild 3D floor tile slabs
  useEffect(() => {
    const group = tilesGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      group.remove(child);
      child.geometry.dispose();
    }

    const byMat = new Map<TileMaterialId, Array<{ gx: number; gz: number }>>();
    for (const [key, matId] of tiles.entries()) {
      const coords = parseTileKey(key);
      const list = byMat.get(matId) || [];
      list.push(coords);
      byMat.set(matId, list);
    }

    const dummy = new THREE.Object3D();
    for (const [matId, list] of byMat.entries()) {
      const mat = tileMaterialsRef.current.get(matId);
      if (!mat || list.length === 0) continue;

      const geo = new THREE.BoxGeometry(0.99, 0.1, 0.99);
      if (geo.attributes.uv) geo.setAttribute('uv1', geo.attributes.uv);
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.receiveShadow = true;
      inst.castShadow = true;

      list.forEach(({ gx, gz }, idx) => {
        const wx = gx - gridW / 2 + 0.5;
        const wz = gz - gridH / 2 + 0.5;
        dummy.position.set(wx, -0.05, wz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }
  }, [tiles, gridW, gridH]);

  // Rebuild 3D Terrain Relief map floor when floorMode === 'map_relief'
  useEffect(() => {
    const scene = sceneRef.current;
    const tilesGroup = tilesGroupRef.current;
    if (!scene) return;

    if (terrainHandleRef.current) {
      scene.remove(terrainHandleRef.current.mesh);
      terrainHandleRef.current.dispose();
      terrainHandleRef.current = null;
    }
    if (waterHandleRef.current) {
      scene.remove(waterHandleRef.current.mesh);
      waterHandleRef.current.dispose();
      waterHandleRef.current = null;
    }
    if (fogMistRef.current) {
      scene.remove(fogMistRef.current.mesh);
      fogMistRef.current.dispose();
      fogMistRef.current = null;
    }

    if (tilesGroup) {
      tilesGroup.visible = floorMode === 'tiles';
    }

    if (floorMode !== 'map_relief' || !sceneMapUrl) {
      for (const m of minisRef.current) {
        m.group.position.y = 0;
      }
      return;
    }

    const worldW = mapW / cellPx;
    const worldH = mapH / cellPx;

    // Resize ground raycast plane dynamically to cover 48x32+ dungeons cleanly
    if (rayPlaneRef.current) {
      rayPlaneRef.current.scale.set(
        Math.max(1, worldW / DEFAULT_GRID_W),
        1,
        Math.max(1, worldH / DEFAULT_GRID_H)
      );
    }

    const waterHandle = createWaterPlane3D({
      worldW,
      worldH,
      waterLevel,
      reliefScale,
      mode: waterMode,
    });
    scene.add(waterHandle.mesh);
    waterHandleRef.current = waterHandle;

    const handle = buildTerrainReliefFloor({
      mapUrl: sceneMapUrl,
      heightMapUrl: activeBlueprint?.heightMapUrl,
      worldW,
      worldH,
      initialReliefScale: reliefScale,
      showGrid,
      gridOffsetXUnits: gridDims.gridOffsetX / cellPx,
      gridOffsetZUnits: gridDims.gridOffsetY / cellPx,
      maxAnisotropy: rendererRef.current?.capabilities.getMaxAnisotropy() || 8,
      onReliefReady: ({ naturalWidth, naturalHeight, image, heightTexture }) => {
        if (heightTexture) {
          waterHandle.setHeightTexture(heightTexture);
        }
        if (image) loadedMapImageRef.current = image;
        const resolvedW = !gridDims.hasExplicitDims && naturalWidth > 0 ? naturalWidth : mapW;
        const resolvedH = !gridDims.hasExplicitDims && naturalHeight > 0 ? naturalHeight : mapH;
        if (!gridDims.hasExplicitDims && naturalWidth > 0 && naturalHeight > 0) {
          setGridDims((prev) => ({
            ...prev,
            exactMapW: naturalWidth,
            exactMapH: naturalHeight,
            gridW: Math.max(8, Math.round(naturalWidth / prev.cellPx)),
            gridH: Math.max(8, Math.round(naturalHeight / prev.cellPx)),
            hasExplicitDims: true,
          }));
        }
        if (image && !autoStyledForSceneRef.current) {
          autoStyledForSceneRef.current = true;
          setManualWalls((prev) =>
            autoDetectWallMaterials(prev, {
              img: image,
              mapWidth: resolvedW,
              mapHeight: resolvedH,
              zones: importedZonesRef.current,
              sceneTitle,
            })
          );
        }
        for (const m of minisRef.current) {
          const elevFt = Number(m.group.userData?.elevationFt || 0);
          const platY = elevFt > 0 ? elevationFtToWorldY(elevFt) : null;
          const terrY = handle.getHeightAt(m.gridX, m.gridZ);
          m.group.position.y = platY !== null ? Math.max(platY, terrY) : terrY;
        }
        if (propsGroupRef.current) {
          for (const child of propsGroupRef.current.children) {
            child.position.y = handle.getHeightAt(child.position.x, child.position.z);
          }
        }
      },
      onLoadError: () => {
        setFloorMode('tiles');
        setStatusMsg('Map image not found locally — fell back to 3D Zone Tiles.');
      },
    });
    scene.add(handle.mesh);
    terrainHandleRef.current = handle;

    if (fogMaskRef.current) {
      const fogUniforms = sharedFogUniformsRef.current;
      fogUniforms.uFogPlaneSize.value.set(worldW, worldH);
      const shouldFog = Boolean(
        activeBlueprint && !activeBlueprint.disableFogOfWar && rpgFogEnabled && viewPerspective === 'player'
      );
      fogUniforms.uFogActive.value = shouldFog ? 1.0 : 0.0;
      fogUniforms.uFogDiscardUnexplored.value = viewPerspective === 'player' ? 1.0 : 0.0;
      attachWorldFogToObject3D(
        handle.mesh,
        fogMaskRef.current.texture,
        fogMaskRef.current.prevTexture,
        fogUniforms,
        patchedFogMaterialsRef.current
      );
      waterHandle.setFogMask(fogMaskRef.current.texture, shouldFog);
      const mist = createFogMistMesh(
        worldW,
        worldH,
        fogMaskRef.current.texture,
        fogMaskRef.current.prevTexture,
        fogUniforms,
        2.68
      );
      mist.mesh.visible = shouldFog;
      scene.add(mist.mesh);
      fogMistRef.current = mist;
    }
  }, [floorMode, sceneMapUrl, mapW, mapH, cellPx, gridDims.hasExplicitDims]);

  // Live update 3D Relief slider & mini/prop/water heights
  useEffect(() => {
    const handle = terrainHandleRef.current;
    if (!handle) return;
    handle.setReliefScale(reliefScale);
    waterHandleRef.current?.setReliefScale(reliefScale);
    for (const m of minisRef.current) {
      m.group.position.y = handle.getHeightAt(m.gridX, m.gridZ);
    }
    if (propsGroupRef.current) {
      for (const child of propsGroupRef.current.children) {
        child.position.y = handle.getHeightAt(child.position.x, child.position.z);
      }
    }
  }, [reliefScale]);

  // Live update Water/Lava surface mode & elevation + atmospheric particle theme
  useEffect(() => {
    waterHandleRef.current?.setMode(waterMode);
    waterHandleRef.current?.setWaterLevel(waterLevel);
    atmosphereRef.current?.setMode(
      waterMode === 'lava' ? 'embers' : waterMode === 'arcane' ? 'arcane' : 'dust'
    );
  }, [waterMode, waterLevel]);

  // Live update audio mute
  useEffect(() => {
    soundEngineRef.current?.setMuted(audioMuted);
  }, [audioMuted]);

  // Rebuild 3D Props & Torch Lights
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (propsGroupRef.current) {
      scene.remove(propsGroupRef.current);
      propsDisposeRef.current?.();
      propsGroupRef.current = null;
      propsDisposeRef.current = null;
      torchLightsRef.current = [];
    }

    const built = buildDungeonProps(
      propsList,
      gridW,
      gridH,
      getBaseStoneWallTexture(),
      defaultPillarMaterial
    );
    const relief = terrainHandleRef.current;
    for (const child of built.group.children) {
      let y = 0;
      if (relief && floorMode === 'map_relief') {
        y = relief.getHeightAt(child.position.x, child.position.z);
      }
      const gx = child.position.x + gridW / 2;
      const gz = child.position.z + gridH / 2;
      const plat = getPlatformAtGrid(gx, gz, platforms);
      if (plat && plat.elevationFt > 0) {
        y = elevationFtToWorldY(plat.elevationFt);
      }
      const userYOffset = Number(child.userData?.yOffset || 0);
      child.position.y = y + userYOffset;
    }
    scene.add(built.group);
    propsGroupRef.current = built.group;
    propsDisposeRef.current = built.dispose;
    torchLightsRef.current = built.torchLights;
  }, [propsList, gridW, gridH, defaultPillarMaterial, floorMode, platforms]);

  // Rebuild True 3D Elevated Platforms (wooden bridges, 10ft archer balconies)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (platformsHandleRef.current) {
      scene.remove(platformsHandleRef.current.group);
      platformsHandleRef.current.dispose();
      platformsHandleRef.current = null;
    }
    if (platforms.length === 0) return;
    const built = buildElevatedPlatforms3D(platforms, gridW, gridH);
    scene.add(built.group);
    platformsHandleRef.current = built;
    return () => {
      scene.remove(built.group);
      built.dispose();
      if (platformsHandleRef.current === built) platformsHandleRef.current = null;
    };
  }, [platforms, gridW, gridH]);

  // Spawn Blueprint Combatants (Heroes + Monsters + Boss) with contact shadows
  useEffect(() => {
    if (!activeBlueprint) return;
    const scene = sceneRef.current;
    if (!scene) return;
    let cancelled = false;

    const spawnAll = async () => {
      // Clear previous minis cleanly
      minisRef.current.forEach((m) => {
        scene.remove(m.group);
        m.dispose();
      });
      minisRef.current = [];

      const spawned: LoadedMini[] = [];
      for (const c of activeBlueprint.combatants) {
        if (cancelled) return;
        const wx = c.gx - activeBlueprint.gridW / 2 + 0.5;
        const wz = c.gz - activeBlueprint.gridH / 2 + 0.5;
        try {
          const modelRef = c.modelUrl
            ? {
                assetId: c.id,
                url: c.modelUrl,
                format: (c.modelUrl.toLowerCase().endsWith('.stl') ? 'stl' : 'glb') as 'stl' | 'glb',
                baseColor: c.color,
              }
            : resolveModel3DForToken({ name: c.name });
          const mini = await loadMiniForToken(modelRef, undefined, {
            id: c.id,
            name: c.name,
            color: c.color,
            sizeSquares: c.sizeSquares || 1,
            gridX: wx,
            gridZ: wz,
          });
          if (cancelled) {
            mini.dispose();
            return;
          }
          const contact = createContactShadowDecal((c.sizeSquares || 1) * 0.48);
          mini.group.add(contact);
          const platY = c.elevationFt ? elevationFtToWorldY(c.elevationFt) : null;
          const terrainY = terrainHandleRef.current?.getHeightAt(wx, wz) ?? 0;
          const wy = platY !== null ? Math.max(platY, terrainY) : terrainY;
          mini.group.position.set(wx, wy, wz);
          mini.gridX = wx;
          mini.gridZ = wz;
          mini.group.userData = {
            ...mini.group.userData,
            combatantId: c.id,
            team: c.team,
            elevationFt: c.elevationFt || 0,
          };
          if (c.team === 'enemy' && sharedFogUniformsRef.current.uFogActive.value > 0.5) {
            mini.group.visible = false;
          }
          scene.add(mini.group);
          spawned.push(mini);
        } catch (err) {
          console.warn(`[Blueprint] Could not spawn mini ${c.name}:`, err);
        }
      }
      if (cancelled) return;
      minisRef.current = spawned;
      setMinisList(spawned.map((m) => ({ id: m.id, name: m.name, color: m.color })));
      if (spawned.length > 0) setSelectedMiniId(spawned[0].id);

      // Focus camera cleanly onto the South Gatehouse heroes on first load
      const firstHero = spawned[0];
      if (firstHero && cameraRef.current && controlsRef.current) {
        cameraDirectorRef.current?.focusOn(
          firstHero.gridX,
          firstHero.group.position.y,
          firstHero.gridZ,
          cameraRef.current,
          controlsRef.current
        );
      }
    };

    void spawnAll();
    return () => {
      cancelled = true;
    };
  }, [activeBlueprint]);

  // =========================================================================
  // AUTONOMOUS 3D TACTICAL RPG ENGINE + LIVE 3D FOG OF WAR + LIVE-DM BRIDGE
  // =========================================================================

  const appendLog = useCallback((msg: string) => {
    setCombatLog((prev) => [...prev.slice(-30), msg]);
  }, []);

  const showNarration = useCallback((title: string, text: string) => {
    setNarrationToast({ title, text });
  }, []);

  // Auto-dismiss narration toast after 6.5s
  useEffect(() => {
    if (!narrationToast) return;
    const id = window.setTimeout(() => setNarrationToast(null), 6500);
    return () => window.clearTimeout(id);
  }, [narrationToast]);

  const isDeepWaterAtGrid = useCallback(
    (gx: number, gz: number): boolean => {
      if (waterMode === 'off') return false;
      const relief = terrainHandleRef.current;
      if (!relief) return false;
      const wx = gx - gridW / 2 + 0.5;
      const wz = gz - gridH / 2 + 0.5;
      const h = relief.getHeightAt(wx, wz);
      return h < waterLevel - 0.02;
    },
    [waterMode, waterLevel, gridW, gridH]
  );

  // Sync Live 3D Fog of War + Sightline Enemy Visibility + Auto-Combat Alert
  useEffect(() => {
    const mask = fogMaskRef.current;
    const bp = activeBlueprint;
    const fogUniforms = sharedFogUniformsRef.current;
    if (!mask || !bp) {
      fogUniforms.uFogActive.value = 0;
      waterHandleRef.current?.setFogMask(null, false);
      if (fogMistRef.current) fogMistRef.current.mesh.visible = false;
      return;
    }

    const isPlayerView = workspaceMode === 'play' && viewPerspective === 'player';
    const activeFog = isPlayerView && !activeBlueprint?.disableFogOfWar ? rpgFogEnabled : false;
    fogUniforms.uFogActive.value = activeFog ? 1.0 : 0.0;
    fogUniforms.uFogDiscardUnexplored.value = activeFog ? 1.0 : 0.0;
    fogUniforms.uFogPlaneSize.value.set(mapW / cellPx, mapH / cellPx);
    waterHandleRef.current?.setFogMask(mask.texture, activeFog);
    if (fogMistRef.current) {
      fogMistRef.current.mesh.visible = activeFog;
    }
    if (controlsRef.current) {
      controlsRef.current.maxDistance = isPlayerView ? 24 : 95;
    }

    const heroTokens = rpgCombatants
      .filter((c) => c.team === 'hero' && c.alive)
      .map((h) => ({
        id: h.id,
        name: h.name,
        x: h.gx * cellPx,
        y: h.gz * cellPx,
        size: h.sizeSquares || 1,
        isPlayer: true,
        visionEnabled: true,
        visionRadius: h.visionRangeFt || 55,
      }));

    const sources = computeVisionSourcesFor3D({
      tokens: heroTokens,
      walls: allWalls,
      mapWidth: mapW,
      mapHeight: mapH,
      gridSize: cellPx,
      isPlayerView,
      visionEnabled: true,
      reveals: [],
      polygonReveals: [],
    });

    const fovPolys = computeFovPolygonsFor3D(sources, allWalls, mapW, mapH);
    for (const f of fovPolys) {
      if (f.points.length >= 6) {
        exploredPolysRef.current.push(f.points);
        if (exploredPolysRef.current.length > 90) {
          exploredPolysRef.current.shift();
        }
      }
    }

    const didAnimateFog = mask.update({
      mapWidth: mapW,
      mapHeight: mapH,
      gridSize: cellPx,
      isFogVisible: activeFog,
      isPlayerView,
      visionConfig: {
        enabled: true,
        explorationMemory: true,
        darknessOpacity: isPlayerView ? 1.0 : 0.42,
        dimVisionOpacity: isPlayerView ? 0.56 : 0.22,
        ambientLight: false,
        dmPreviewMode: false,
      },
      reveals: [],
      polygonReveals: [],
      activeFovPolygons: fovPolys,
      exploredPolygons: exploredPolysRef.current,
    });
    if (didAnimateFog && activeFog) {
      fogUniforms.uFogBlend.value = 0.0;
      fogBlendStartRef.current = performance.now();
    } else {
      fogUniforms.uFogBlend.value = 1.0;
      fogBlendStartRef.current = 0;
    }

    // Attach BG3 world-space fog shader to all active 3D scene groups (patched once via WeakSet)
    for (const root of [
      wallsGroupRef.current,
      propsGroupRef.current,
      platformsHandleRef.current?.group,
      roomDressingV2Ref.current?.group,
    ]) {
      if (root) {
        attachWorldFogToObject3D(
          root,
          mask.texture,
          mask.prevTexture,
          fogUniforms,
          patchedFogMaterialsRef.current
        );
      }
    }

    // Update enemy, wall, prop, platform, V2 flame, and cobweb visibility strictly in Player View
    const fogQuery = {
      isFogVisible: activeFog && isPlayerView,
      reveals: [],
      polygonReveals: [],
      visionEnabled: true,
      explorationMemory: true,
      activeFovPolygons: fovPolys,
      exploredPolygons: exploredPolysRef.current,
    };

    // 1. Hide unexplored 3D walls & windows in Player View (reveal all in DM View)
    if (wallsGroupRef.current) {
      const wallById = new Map(allWalls.map((w) => [w.id, w]));
      for (const child of wallsGroupRef.current.children) {
        if (!fogQuery.isFogVisible) {
          child.visible = true;
          continue;
        }
        const wid = child.userData?.wallId as string | undefined;
        const seg = wid ? (wallById.get(wid) as WallSegment | undefined) : undefined;
        child.visible = seg ? isWallExplored(seg, fogQuery, 24) : true;
      }
    }

    // 2. Hide unexplored 3D props (torches, pillars, chests, altars) in Player View
    if (propsGroupRef.current) {
      for (const child of propsGroupRef.current.children) {
        if (!fogQuery.isFogVisible) {
          child.visible = true;
          continue;
        }
        const pt = worldToPixel(child.position.x, child.position.z, mapW, mapH, cellPx);
        child.visible = isPointExplored(pt.x, pt.y, fogQuery);
      }
    }

    // 3. Hide unexplored elevated platforms in Player View
    if (platformsHandleRef.current?.group) {
      for (const child of platformsHandleRef.current.group.children) {
        if (!fogQuery.isFogVisible) {
          child.visible = true;
          continue;
        }
        const box = new THREE.Box3().setFromObject(child);
        const center = new THREE.Vector3();
        box.getCenter(center);
        const pt = worldToPixel(center.x, center.z, mapW, mapH, cellPx);
        child.visible = isPointExplored(pt.x, pt.y, fogQuery);
      }
    }

    // 3b. Hide unexplored V2 torch flames, altar god-rays, and global sparks in Player View
    if (torchFlamesV2Ref.current?.group) {
      for (const child of torchFlamesV2Ref.current.group.children) {
        if (!fogQuery.isFogVisible) {
          child.visible = true;
          continue;
        }
        if (child.userData?.isGlobalSparks) {
          child.visible = false;
          continue;
        }
        const pt = worldToPixel(child.position.x, child.position.z, mapW, mapH, cellPx);
        child.visible = isPointExplored(pt.x, pt.y, fogQuery);
      }
    }

    // 3c. Hide unexplored V2 corner cobwebs in Player View (rubble uses world-fog shader)
    if (roomDressingV2Ref.current?.group) {
      for (const child of roomDressingV2Ref.current.group.children) {
        if (!fogQuery.isFogVisible) {
          child.visible = true;
          continue;
        }
        if ((child as THREE.InstancedMesh).isInstancedMesh) {
          child.visible = true;
          continue;
        }
        const pt = worldToPixel(child.position.x, child.position.z, mapW, mapH, cellPx);
        child.visible = isPointExplored(pt.x, pt.y, fogQuery);
      }
    }

    // 4. Hide non-visible enemies in Player View + alert spotted enemies into combat
    const newlyAlertedIds: string[] = [];
    for (const c of rpgCombatants) {
      const mini = minisRef.current.find((m) => m.id === c.id);
      if (c.team === 'enemy') {
        const px = (c.gx + 0.5) * cellPx;
        const py = (c.gz + 0.5) * cellPx;
        const visible =
          !isPlayerView ||
          !activeFog ||
          isPointCurrentlyVisible(px, py, fogQuery);
        if (mini) {
          mini.group.visible = visible;
        }
        if (c.alive && !c.alerted && isPointCurrentlyVisible(px, py, { ...fogQuery, isFogVisible: true })) {
          // Check proximity to any living hero (within 42ft / 8.5 squares)
          const nearHero = rpgCombatants.some(
            (h) => h.team === 'hero' && h.alive && Math.hypot(h.gx - c.gx, h.gz - c.gz) <= 9.5
          );
          if (nearHero) newlyAlertedIds.push(c.id);
        }
      } else if (mini) {
        mini.group.visible = true;
      }
    }

    if (newlyAlertedIds.length > 0 && rpgOutcome === 'playing') {
      setRpgCombatants((prev) =>
        prev.map((c) => (newlyAlertedIds.includes(c.id) ? { ...c, alerted: true } : c))
      );
      if (!inCombat) {
        setInCombat(true);
        setRoundNumber(1);
        soundEngineRef.current?.playSwordHit(false);
        appendLog('⚔️ Enemies spotted! Initiative rolled — Tactical Combat begins!');
      }
    }
  }, [workspaceMode, activeBlueprint, rpgCombatants, allWalls, propsList, platforms, rpgFogEnabled, viewPerspective, playMode, displayMode, prototypeV2Enabled, mapW, mapH, cellPx, inCombat, rpgOutcome, appendLog]);

  const advanceCombatTurn = useCallback(
    (snapshot?: RuntimeCombatant[]) => {
      const list = snapshot && snapshot.length > 0 ? snapshot : rpgCombatants;
      if (list.length === 0) return;
      const aliveActive = list
        .filter((c) => c.alive && (c.team === 'hero' || c.alerted))
        .sort((a, b) => b.initiative - a.initiative);
      const enemiesLeft = aliveActive.filter((c) => c.team === 'enemy');
      const heroesLeft = aliveActive.filter((c) => c.team === 'hero');

      if (heroesLeft.length === 0) {
        setInCombat(false);
        setRpgOutcome('defeat');
        return;
      }
      if (enemiesLeft.length === 0) {
        setInCombat(false);
        setHeroActionMode('move');
        setSelectedAbilityId(null);
        setActiveCombatantId(heroesLeft[0].id);
        appendLog('✨ Encounter cleared! Free-roam exploration resumed.');
        return;
      }

      const curIdx = aliveActive.findIndex((c) => c.id === activeCombatantId);
      const nextIdx = (curIdx + 1) % aliveActive.length;
      if (nextIdx === 0) setRoundNumber((r) => r + 1);
      const nextUnit = aliveActive[nextIdx];

      setRpgCombatants((prev) =>
        prev.map((c) => {
          if (c.id !== nextUnit.id) return c;
          const nextCd: Record<string, number> = {};
          Object.entries(c.cooldowns).forEach(([k, v]) => {
            const numV = Number(v);
            if (numV > 1) nextCd[k] = numV - 1;
          });
          return {
            ...c,
            remainingMoveFt: c.speedFt,
            actionUsed: false,
            cooldowns: nextCd,
          };
        })
      );
      setActiveCombatantId(nextUnit.id);
      setHeroActionMode('move');
      setSelectedAbilityId(null);

      // Smoothly frame the next combatant
      const nextMini = minisRef.current.find((m) => m.id === nextUnit.id);
      if (nextMini && cameraRef.current && controlsRef.current) {
        cameraDirectorRef.current?.focusOn(
          nextMini.gridX,
          nextMini.group.position.y,
          nextMini.gridZ,
          cameraRef.current,
          controlsRef.current
        );
      }
    },
    [rpgCombatants, activeCombatantId, appendLog]
  );

  const executeRpgAbility = useCallback(
    (attacker: RuntimeCombatant, target: RuntimeCombatant, ability: BlueprintAbility) => {
      const aMini = minisRef.current.find((m) => m.id === attacker.id);
      const tMini = minisRef.current.find((m) => m.id === target.id);

      const isNearWater =
        waterMode === 'water' &&
        (isDeepWaterAtGrid(Math.round(target.gx), Math.round(target.gz)) ||
          isDeepWaterAtGrid(Math.round(target.gx) + 1, Math.round(target.gz)) ||
          isDeepWaterAtGrid(Math.round(target.gx), Math.round(target.gz) + 1));

      const res = resolveAbilityAction({
        attacker,
        target,
        ability,
        props: propsList,
        isTargetNearWater: isNearWater,
      });

      const recipe = ability.vfxRecipeId ? getVfxRecipeById(ability.vfxRecipeId) : null;
      const hasVfxChoreography = Boolean(recipe && recipe.casterAnim && recipe.casterAnim !== 'none');

      const applyOutcome = () => {
        if (res.hit && res.damage > 0) {
          soundEngineRef.current?.playSwordHit(res.isCrit);
          if (res.isCrit) {
            kinematicsRef.current?.triggerHitstop(0.06);
            cameraDirectorRef.current?.triggerShake(0.32, 0.34);
          } else {
            cameraDirectorRef.current?.triggerShake(0.14, 0.18);
          }
          if (aMini && tMini && (!recipe || !recipe.targetRecoil)) {
            kinematicsRef.current?.startHitRecoil(tMini, aMini.group.position);
          }
        } else if (res.healAmount > 0) {
          soundEngineRef.current?.playLootChime();
        }

        // Play 3D VFX + world-space floating combat text
        const floatingText =
          res.healAmount > 0
            ? `+${res.healAmount} HP`
            : !res.hit
            ? 'MISS'
            : res.isCrit
            ? `CRIT! -${res.damage}`
            : `-${res.damage}`;

        if (vfxEngineRef.current && aMini && tMini) {
          if (recipe) {
            const isKill = res.hit && res.damage > 0 && target.hp - res.damage <= 0;
            const combatOutcome = !res.hit && res.healAmount <= 0
              ? 'miss'
              : isKill
              ? 'kill'
              : res.isCrit
              ? 'crit'
              : 'hit';
            vfxEngineRef.current.play({
              id: `rpg_vfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              recipe,
              origin: aMini.group.position.clone().add(new THREE.Vector3(0, 0.8, 0)),
              target: tMini.group.position.clone().add(new THREE.Vector3(0, 0.7, 0)),
              casterMini: aMini,
              targetMini: tMini,
              outcome: combatOutcome,
              floatingText,
              floatingColor: res.healAmount > 0 ? '#4ade80' : res.isCrit ? '#fde047' : res.hit ? recipe.primaryColor : '#cbd5e1',
            });
          } else {
            vfxEngineRef.current.spawnCombatText(tMini.group.position, floatingText, {
              isCrit: res.isCrit,
              isHeal: res.healAmount > 0,
              isMiss: !res.hit && res.healAmount <= 0,
            });
          }
        }

        appendLog(res.logText);

        const updatedList: RuntimeCombatant[] = rpgCombatants.map((c) => {
          if (c.id === attacker.id) {
            const nextCd = { ...c.cooldowns };
            if (ability.cooldownTurns) nextCd[ability.id] = ability.cooldownTurns;
            return { ...c, actionUsed: true, cooldowns: nextCd };
          }
          if (c.id === target.id) {
            const nextHp = res.healAmount > 0
              ? Math.min(c.maxHp, c.hp + res.healAmount)
              : Math.max(0, c.hp - res.damage);
            const stillAlive = nextHp > 0;
            if (!stillAlive) {
              kinematicsRef.current?.markDead(c.id);
            }
            return { ...c, hp: nextHp, alive: stillAlive };
          }
          return c;
        });
        setRpgCombatants(updatedList);

        // Boss Phase 2 check (Malakor <= 50% HP -> Lava Moat + Embers + Shake!)
        const bossAfter = updatedList.find((c) => c.role === 'boss');
        if (bossAfter && bossAfter.alive && !bossPhase2Triggered && bossAfter.hp <= bossAfter.maxHp * 0.5) {
          setBossPhase2Triggered(true);
          setWaterMode('lava');
          cameraDirectorRef.current?.triggerShake(0.45, 0.65);
          soundEngineRef.current?.playDoorToggle(true);
          showNarration(
            'PHASE 2 — PALE MOON CATACLYSM!',
            'Malakor slams his infernal halberd into the limestone dais! The sunken moat erupts into molten magma!'
          );
          appendLog('🔥 BOSS PHASE 2: The Sunken Sanctum moat erupts into molten lava!');
        }

        // Victory check when Boss dies!
        if (bossAfter && !bossAfter.alive) {
          setInCombat(false);
          setRpgOutcome('victory');
          soundEngineRef.current?.playLootChime();
          appendLog('🏆 VICTORY! Malakor, Warden of the Pale Moon has been vanquished!');
          return;
        }

        // Check if encounter ended
        const enemiesAlertedAlive = updatedList.filter(
          (c) => c.team === 'enemy' && c.alive && c.alerted
        );
        if (inCombat && enemiesAlertedAlive.length === 0) {
          advanceCombatTurn(updatedList);
        }
      };

      if (aMini && tMini && res.healAmount === 0 && !hasVfxChoreography) {
        kinematicsRef.current?.startAttackLunge(aMini, tMini.group.position, applyOutcome);
      } else {
        applyOutcome();
      }
    },
    [
      waterMode,
      isDeepWaterAtGrid,
      propsList,
      appendLog,
      bossPhase2Triggered,
      showNarration,
      inCombat,
      rpgCombatants,
      advanceCombatTurn,
    ]
  );

  const runMonsterAiTurn = useCallback(
    (monster: RuntimeCombatant) => {
      if (!activeBlueprint || !monster.alive) {
        advanceCombatTurn();
        return;
      }
      const plan = planMonsterTurn({
        monster,
        allCombatants: rpgCombatants,
        blueprint: activeBlueprint,
        walls: allWalls,
        isDeepWater: isDeepWaterAtGrid,
      });

      const mini = minisRef.current.find((m) => m.id === monster.id);
      const finishTurn = (finalGx: number, finalGz: number) => {
        if (plan.targetId && plan.ability) {
          const tgt = rpgCombatants.find((c) => c.id === plan.targetId && c.alive);
          if (tgt) {
            executeRpgAbility({ ...monster, gx: finalGx, gz: finalGz }, tgt, plan.ability);
          }
        } else {
          appendLog(`${monster.name} advances into position.`);
        }
        window.setTimeout(() => advanceCombatTurn(), 780);
      };

      if (plan.movePath.length > 0 && mini) {
        const waypoints = plan.movePath.map((pt) => {
          const wx = pt.gx - activeBlueprint.gridW / 2 + 0.5;
          const wz = pt.gz - activeBlueprint.gridH / 2 + 0.5;
          const plat = getPlatformAtGrid(pt.gx, pt.gz, activeBlueprint.platforms);
          const py = plat ? elevationFtToWorldY(plat.elevationFt) : 0;
          const ty = terrainHandleRef.current?.getHeightAt(wx, wz) ?? 0;
          return { x: wx, y: Math.max(py, ty), z: wz };
        });
        const endPt = plan.movePath[plan.movePath.length - 1];
        kinematicsRef.current?.startWalk(mini, waypoints, {
          speed: 5.8,
          onStep: () => soundEngineRef.current?.playFootstep(),
          onComplete: () => {
            setRpgCombatants((prev) =>
              prev.map((c) => (c.id === monster.id ? { ...c, gx: endPt.gx, gz: endPt.gz } : c))
            );
            finishTurn(endPt.gx, endPt.gz);
          },
        });
      } else {
        finishTurn(monster.gx, monster.gz);
      }
    },
    [activeBlueprint, rpgCombatants, allWalls, isDeepWaterAtGrid, advanceCombatTurn, executeRpgAbility, appendLog]
  );

  // Automatic Monster AI execution when playMode === 'autonomous'
  useEffect(() => {
    if (!inCombat || playMode !== 'autonomous' || rpgOutcome !== 'playing') return;
    const active = rpgCombatants.find((c) => c.id === activeCombatantId);
    if (!active || active.team !== 'enemy' || !active.alive) return;

    const timer = window.setTimeout(() => {
      runMonsterAiTurn(active);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [inCombat, playMode, activeCombatantId, rpgOutcome]);

  // Nearby interactable / closed door detection for [E] prompt
  const activeHeroUnit = useMemo(
    () =>
      rpgCombatants.find((c) => c.id === activeCombatantId && c.team === 'hero' && c.alive) ||
      rpgCombatants.find((c) => c.team === 'hero' && c.alive) ||
      null,
    [rpgCombatants, activeCombatantId]
  );

  const currentRpgZone = useMemo(() => {
    if (!activeBlueprint || !activeHeroUnit) return null;
    return (
      activeBlueprint.zones.find(
        (z) =>
          activeHeroUnit.gx >= z.gx &&
          activeHeroUnit.gx <= z.gx + z.widthSquares &&
          activeHeroUnit.gz >= z.gz &&
          activeHeroUnit.gz <= z.gz + z.depthSquares
      ) || null
    );
  }, [activeBlueprint, activeHeroUnit]);

  const nearbyInteractable = useMemo(() => {
    if (!activeBlueprint || !activeHeroUnit) return null;
    return (
      activeBlueprint.interactables.find(
        (it) =>
          !triggeredInteractables[it.id] &&
          Math.hypot(it.gx - activeHeroUnit.gx, it.gz - activeHeroUnit.gz) <= 2.8
      ) || null
    );
  }, [activeBlueprint, activeHeroUnit, triggeredInteractables]);

  const nearbyDoor = useMemo(() => {
    if (!activeBlueprint || !activeHeroUnit) return null;
    for (const w of manualWalls) {
      if (w.wallType !== 'door' && w.wallType !== 'secret_door') continue;
      if (w.doorState === 'open') continue;
      const x1 = (w.p1?.x ?? w.x1 ?? 0) / cellPx;
      const y1 = (w.p1?.y ?? w.y1 ?? 0) / cellPx;
      const x2 = (w.p2?.x ?? w.x2 ?? 0) / cellPx;
      const y2 = (w.p2?.y ?? w.y2 ?? 0) / cellPx;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      if (Math.hypot(mx - activeHeroUnit.gx, my - activeHeroUnit.gz) <= 2.6) {
        return w;
      }
    }
    return null;
  }, [activeBlueprint, activeHeroUnit, manualWalls, cellPx]);

  const handleRpgInteract = useCallback(() => {
    if (!activeBlueprint || !activeHeroUnit) return;

    if (nearbyInteractable) {
      const it = nearbyInteractable;
      setTriggeredInteractables((prev) => ({ ...prev, [it.id]: true }));

      if (it.type === 'lever' || it.type === 'secret_wall') {
        if (it.targetWallId) {
          setManualWalls((prev) =>
            prev.map((w) => (w.id === it.targetWallId ? { ...w, doorState: 'open' } : w))
          );
        }
        soundEngineRef.current?.playDoorToggle(true);
        cameraDirectorRef.current?.triggerShake(0.24, 0.42);
        const msg =
          it.type === 'secret_wall'
            ? 'Hidden lunar stone grinds open, revealing a secret passage into the Sealed Vault!'
            : 'Heavy iron chains rattle as the Gatehouse Portcullis rises!';
        showNarration(it.label, msg);
        appendLog(`🔓 ${msg}`);
        return;
      }

      if (it.type === 'chest') {
        const g = it.rewardGold || 50;
        const p = it.rewardPotions || 1;
        setGold((prev) => prev + g);
        setPotions((prev) => prev + p);
        if (it.rewardBuff) {
          setRpgCombatants((prev) =>
            prev.map((c) =>
              c.team === 'hero' ? { ...c, bonusBuffDamage: c.bonusBuffDamage + 2 } : c
            )
          );
        }
        soundEngineRef.current?.playLootChime();
        const msg = `Found ${g} gp and ${p} Healing Potion(s)${it.rewardBuff ? ` + ${it.rewardBuff}` : ''}!`;
        showNarration(it.label, msg);
        appendLog(`💰 ${msg}`);
        return;
      }

      if (it.type === 'mimic') {
        soundEngineRef.current?.playSwordHit(true);
        cameraDirectorRef.current?.triggerShake(0.28, 0.35);
        showNarration(
          'MIMIC AMBUSH!',
          'The ironbound chest snaps open with razor teeth — taking 6 piercing damage before it recoils!'
        );
        appendLog(`🦷 MIMIC TRAP! ${activeHeroUnit.name} takes 6 bite damage!`);
        setRpgCombatants((prev) =>
          prev.map((c) =>
            c.id === activeHeroUnit.id ? { ...c, hp: Math.max(1, c.hp - 6) } : c
          )
        );
        return;
      }
    }

    if (nearbyDoor) {
      const isSecret = nearbyDoor.wallType === 'secret_door';
      setManualWalls((prev) =>
        prev.map((w) => (w.id === nearbyDoor.id ? { ...w, doorState: 'open' } : w))
      );
      soundEngineRef.current?.playDoorToggle(isSecret);
      cameraDirectorRef.current?.triggerShake(0.12, 0.2);
      appendLog(isSecret ? '🔓 Secret stone door slid open!' : '🚪 Opened doorway.');
    }
  }, [activeBlueprint, activeHeroUnit, nearbyInteractable, nearbyDoor, showNarration, appendLog]);

  // Keyboard shortcuts in Autonomous RPG mode (E = Interact, Space = End Turn, 1-4 = Hotbar)
  useEffect(() => {
    if (!activeBlueprint) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'e') {
        handleRpgInteract();
      } else if (k === ' ' && inCombat && activeHeroUnit && activeHeroUnit.id === activeCombatantId) {
        e.preventDefault();
        advanceCombatTurn();
      } else if (k === '1') {
        setHeroActionMode('move');
        setSelectedAbilityId(null);
      } else if ((k === '2' || k === '3' || k === '4') && activeHeroUnit) {
        const ab = activeHeroUnit.abilities[parseInt(k, 10) - 2];
        if (ab) {
          setHeroActionMode('ability');
          setSelectedAbilityId(ab.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeBlueprint, handleRpgInteract, inCombat, activeHeroUnit, activeCombatantId, advanceCombatTurn]);

  const handleRpgCanvasClick = useCallback(
    (gx: number, gz: number): boolean => {
      if (!activeBlueprint || playMode !== 'autonomous' || rpgOutcome !== 'playing') return false;
      const hero = activeHeroUnit;
      if (!hero) return false;
      if (inCombat && activeCombatantId !== hero.id) return true;
      if (kinematicsRef.current?.isWalking(hero.id)) return true;

      // Ability / Attack Mode
      if (heroActionMode === 'ability' && selectedAbilityId) {
        const ab = hero.abilities.find((a) => a.id === selectedAbilityId);
        if (!ab) return true;

        // Find clicked target (enemy for attack, hero for heal)
        const desiredTeam = ab.healDice ? 'hero' : 'enemy';
        let bestTarget: RuntimeCombatant | null = null;
        let bestDist = 2.2;
        for (const c of rpgCombatants) {
          if (!c.alive || c.team !== desiredTeam) continue;
          const d = Math.hypot(c.gx - gx, c.gz - gz);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = c;
          }
        }
        if (!bestTarget) {
          appendLog(`Click a living ${desiredTeam} within ${ab.rangeFt} ft to cast ${ab.name}.`);
          return true;
        }
        const rangeDistFt = Math.hypot(bestTarget.gx - hero.gx, bestTarget.gz - hero.gz) * 5;
        if (rangeDistFt > ab.rangeFt + 3.5) {
          appendLog(`${bestTarget.name} is out of range (${Math.round(rangeDistFt)} ft > ${ab.rangeFt} ft).`);
          return true;
        }
        if (
          !ab.healDice &&
          isGridSegmentBlockedByWalls(
            { gx: hero.gx, gz: hero.gz },
            { gx: bestTarget.gx, gz: bestTarget.gz },
            allWalls,
            activeBlueprint.cellPx
          )
        ) {
          appendLog(`Line of sight to ${bestTarget.name} is blocked by a wall or closed door.`);
          return true;
        }
        if (!inCombat && desiredTeam === 'enemy') {
          setInCombat(true);
          setRoundNumber(1);
          setRpgCombatants((prev) =>
            prev.map((c) => (c.id === bestTarget!.id ? { ...c, alerted: true } : c))
          );
        }
        executeRpgAbility(hero, bestTarget, ab);
        setHeroActionMode('move');
        setSelectedAbilityId(null);
        return true;
      }

      // Move Mode: A* pathfind around walls, closed doors & deep water!
      const occupied = new Set<string>();
      for (const c of rpgCombatants) {
        if (c.alive && c.id !== hero.id) {
          occupied.add(`${Math.round(c.gx)},${Math.round(c.gz)}`);
        }
      }
      const maxSteps = inCombat ? Math.max(0, Math.floor(hero.remainingMoveFt / 5)) : 32;
      if (inCombat && maxSteps <= 0) {
        appendLog(`${hero.name} has 0 ft movement left — use Dash or End Turn.`);
        return true;
      }

      const path = findGridPath({
        start: { gx: hero.gx, gz: hero.gz },
        goal: { gx, gz },
        gridW: activeBlueprint.gridW,
        gridH: activeBlueprint.gridH,
        cellPx: activeBlueprint.cellPx,
        walls: allWalls,
        platforms: activeBlueprint.platforms,
        occupiedKeys: occupied,
        isDeepWater: isDeepWaterAtGrid,
        maxSteps,
      });

      if (path.length === 0) {
        appendLog('Path blocked — open a nearby door with [E] or click a walkable floor tile.');
        return true;
      }

      const trimmedPath = inCombat ? path.slice(0, maxSteps) : path;
      const mini = minisRef.current.find((m) => m.id === hero.id);
      if (!mini) return true;

      const waypoints = trimmedPath.map((pt) => {
        const wx = pt.gx - activeBlueprint.gridW / 2 + 0.5;
        const wz = pt.gz - activeBlueprint.gridH / 2 + 0.5;
        const plat = getPlatformAtGrid(pt.gx, pt.gz, activeBlueprint.platforms);
        const py = plat ? elevationFtToWorldY(plat.elevationFt) : 0;
        const ty = terrainHandleRef.current?.getHeightAt(wx, wz) ?? 0;
        return { x: wx, y: Math.max(py, ty), z: wz };
      });
      const dest = trimmedPath[trimmedPath.length - 1];
      const destPlat = getPlatformAtGrid(dest.gx, dest.gz, activeBlueprint.platforms);
      const usedFt = trimmedPath.length * 5;

      kinematicsRef.current?.startWalk(mini, waypoints, {
        speed: 6.4,
        onStep: () => soundEngineRef.current?.playFootstep(),
        onComplete: () => {
          setRpgCombatants((prev) =>
            prev.map((c) =>
              c.id === hero.id
                ? {
                    ...c,
                    gx: dest.gx,
                    gz: dest.gz,
                    elevationFt: destPlat?.elevationFt || 0,
                    remainingMoveFt: inCombat ? Math.max(0, c.remainingMoveFt - usedFt) : c.speedFt,
                  }
                : c
            )
          );
          // Check for interactive Vortex Bridge puzzle tiles (T22 Eight-Schools Bridge)
          const tileOutcome = platformsHandleRef.current?.triggerVortexTileAt?.(dest.gx, dest.gz);
          if (tileOutcome === 'trap') {
            let dmg = 0;
            for (let d = 0; d < 8; d++) dmg += 1 + Math.floor(Math.random() * 8);
            const safeX = 2.5;
            const safeZ = 9.5;
            const safeElev = 15;
            const safeY = elevationFtToWorldY(safeElev);
            mini.group.position.set(safeX - gridW / 2, safeY, safeZ - gridH / 2);
            mini.group.userData.elevationFt = safeElev;
            setRpgCombatants((prev) =>
              prev.map((c) =>
                c.id === hero.id
                  ? {
                      ...c,
                      gx: safeX,
                      gz: safeZ,
                      elevationFt: safeElev,
                      hp: Math.max(1, c.hp - dmg),
                    }
                  : c
              )
            );
            appendLog(
              `⚡ ${hero.name} stepped on a decoy arcane school tile! The tile shatters into the gravity vortex (${dmg} force damage, 8d8) and teleports ${hero.name} back to the West Ledge.`
            );
          } else if (tileOutcome === 'safe') {
            appendLog(`✨ ${hero.name} steps safely onto an Evocation/Transmutation rune tile.`);
          }
          // Check for new room zone discovery -> atmospheric narration toast!
          const enteredZone = activeBlueprint.zones.find(
            (z) =>
              dest.gx >= z.gx &&
              dest.gx <= z.gx + z.widthSquares &&
              dest.gz >= z.gz &&
              dest.gz <= z.gz + z.depthSquares
          );
          if (enteredZone && !discoveredZoneIds[enteredZone.id]) {
            setDiscoveredZoneIds((prev) => ({ ...prev, [enteredZone.id]: true }));
            showNarration(enteredZone.name, enteredZone.narration);
            appendLog(`🗺️ Discovered ${enteredZone.name}.`);
          }
        },
      });
      return true;
    },
    [
      activeBlueprint,
      playMode,
      rpgOutcome,
      activeHeroUnit,
      inCombat,
      activeCombatantId,
      heroActionMode,
      selectedAbilityId,
      rpgCombatants,
      allWalls,
      isDeepWaterAtGrid,
      executeRpgAbility,
      appendLog,
      discoveredZoneIds,
      showNarration,
    ]
  );

  const resetRpgBlueprint = useCallback((bp: Dungeon3DBlueprint) => {
    exploredPolysRef.current = [];
    kinematicsRef.current?.clearAll();
    setRpgCombatants(createRuntimeCombatants(bp));
    setInCombat(false);
    setRoundNumber(1);
    setActiveCombatantId(bp.combatants[0]?.id || null);
    setHeroActionMode('move');
    setSelectedAbilityId(null);
    setGold(0);
    setPotions(2);
    setDiscoveredZoneIds(bp.zones[0] ? { [bp.zones[0].id]: true } : {});
    setTriggeredInteractables({});
    setBossPhase2Triggered(false);
    const inPlayMode = workspaceModeRef.current === 'play';
    setRpgFogEnabled(inPlayMode && !bp.disableFogOfWar);
    setRpgOutcome('playing');
    setPlayMode(inPlayMode ? 'autonomous' : 'live_dm');
    setViewPerspective(inPlayMode ? 'player' : 'dm');
    setNarrationToast(bp.zones[0] ? { title: bp.zones[0].name, text: bp.zones[0].narration } : null);
    setCombatLog([`Entered ${bp.title}. Click the floor to explore, or press [E] near doors & levers.`]);
  }, []);

  useEffect(() => {
    if (gridHelperRef.current) {
      // In map_relief mode or Blank Test Zone, the dedicated stage/terrain grid replaces the flat GridHelper
      gridHelperRef.current.visible = showGrid && floorMode !== 'map_relief' && !testZoneMode;
      gridHelperRef.current.position.set(
        gridDims.gridOffsetX / cellPx,
        0.006,
        gridDims.gridOffsetY / cellPx
      );
    }
    terrainHandleRef.current?.setGridVisible(showGrid);
    terrainHandleRef.current?.setGridOffset(
      gridDims.gridOffsetX / cellPx,
      gridDims.gridOffsetY / cellPx
    );
  }, [showGrid, floorMode, testZoneMode, gridDims.gridOffsetX, gridDims.gridOffsetY, cellPx]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.enabled =
        tool === 'orbit' || tool === 'move_mini' || tool === 'paint_material';
    }
    if (tool === 'orbit' || tool === 'move_mini' || tool === 'paint_material') {
      setDrawStartPx(null);
      if (previewLineRef.current) previewLineRef.current.visible = false;
    }
  }, [tool]);

  // Rebuild 3D Walls
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (wallsGroupRef.current) {
      scene.remove(wallsGroupRef.current);
      wallsDisposeRef.current?.();
      wallsGroupRef.current = null;
      wallsDisposeRef.current = null;
      wallFadeEntriesRef.current = [];
    }

    const { active: reconciledForged } = reconcileForgedWallsWith2D(
      forgedWalls,
      allWalls,
      cellPx
    );
    const reliefEntries = allWalls
      .map((w) => ({ wall: w, asset: reconciledForged[w.id] }))
      .filter(
        (entry): entry is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(
            entry.asset &&
              entry.asset.renderMode === 'relief' &&
              (entry.asset.reliefTextureUrl || entry.asset.conceptImageUrl || entry.asset.sourceStripUrl)
          )
      );
    const glbEntries = allWalls
      .map((w) => ({ wall: w, asset: reconciledForged[w.id] }))
      .filter(
        (entry): entry is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(entry.asset && entry.asset.renderMode !== 'relief' && entry.asset.glbUrl)
      );

    const reliefIds = new Set(reliefEntries.map((e) => e.wall.id));
    const glbIds = new Set(glbEntries.map((e) => e.wall.id));
    const standardWalls = allWalls.filter((w) => !reliefIds.has(w.id) && !glbIds.has(w.id));

    const wallBuilder = prototypeV2Enabled ? buildArchitecturalWallsV2 : buildExtrudedWalls;
    const extruded = wallBuilder(standardWalls, {
      mapWidth: mapW,
      mapHeight: mapH,
      gridSize: cellPx,
      displayMode,
      wallStyle,
      defaultWallMaterial,
      defaultDoorMaterial,
      ...(prototypeV2Enabled
        ? { windowShaftColor: PROTOTYPE_BIOMES[protoBiome].windowShaftHex }
        : {}),
    });

    scene.add(extruded.group);
    wallsGroupRef.current = extruded.group;
    wallsDisposeRef.current = extruded.dispose;
    wallFadeEntriesRef.current = extruded.fadeEntries;

    let cancelled = false;
    const forgedGroup = new THREE.Group();
    forgedGroup.name = 'sandbox-forged-3d-walls';
    extruded.group.add(forgedGroup);

    for (const { wall, asset } of reliefEntries) {
      const reliefInstance = buildReliefWallInstance(wall, asset, {
        mapWidth: mapW,
        mapHeight: mapH,
        gridSize: cellPx,
        displayMode,
      });
      if (reliefInstance) forgedGroup.add(reliefInstance);
    }

    // Auto-corner pillars where 2+ forged walls meet
    const cornerPillars = buildCornerPillarsForWalls(allWalls, reconciledForged, {
      mapWidth: mapW,
      mapHeight: mapH,
      gridSize: cellPx,
      displayMode,
    });
    forgedGroup.add(cornerPillars);

    if (glbEntries.length > 0) {
      Promise.all(
        glbEntries.map(async ({ wall, asset }) => {
          const placeholder = wallBuilder([wall], {
            mapWidth: mapW,
            mapHeight: mapH,
            gridSize: cellPx,
            displayMode,
            wallStyle,
            defaultWallMaterial,
            defaultDoorMaterial,
            ...(prototypeV2Enabled
              ? { windowShaftColor: PROTOTYPE_BIOMES[protoBiome].windowShaftHex }
              : {}),
          });
          forgedGroup.add(placeholder.group);
          try {
            const template = await loadForgedWallTemplate(asset.glbUrl!);
            if (cancelled) return;
            const instance = buildAlignedForgedWallInstance(template, wall, asset, {
              mapWidth: mapW,
              mapHeight: mapH,
              gridSize: cellPx,
              displayMode,
            });
            if (instance && !cancelled) {
              forgedGroup.remove(placeholder.group);
              placeholder.dispose();
              forgedGroup.add(instance);
            }
          } catch (err) {
            console.warn(`[Sandbox Wall Forge] Failed to load forged GLB for wall ${wall.id}:`, err);
          }
        })
      );
    }

    return () => {
      cancelled = true;
    };
  }, [
    allWalls,
    forgedWalls,
    displayMode,
    wallStyle,
    mapW,
    mapH,
    cellPx,
    defaultWallMaterial,
    defaultDoorMaterial,
    materialVersion,
    prototypeV2Enabled,
    protoBiome,
  ]);

  // Sync all 6 3D Map Maker layers (Walls, Objects, Effects, Tokens, Outer Scenery, Dust Particles)
  // + Granular SceneEffectsConfig directly to the live Three.js scene!
  useEffect(() => {
    const isPlay = workspaceMode === 'play';
    const wallsVis = isPlay ? true : mapLayers.walls.visible;
    const objectsVis = isPlay ? true : mapLayers.objects.visible;
    const effectsVis = isPlay ? true : mapLayers.effects.visible;
    const tokensVis = isPlay ? true : mapLayers.tokens.visible;
    const sceneryVis = isPlay
      ? effectsConfig.showOuterScenery
      : mapLayers.scenery.visible && effectsConfig.showOuterScenery;
    const particlesVis = isPlay
      ? effectsConfig.showDustParticles
      : mapLayers.particles.visible && effectsConfig.showDustParticles;
    const fogVis = isPlay ? true : mapLayers.fog.visible;

    if (wallsGroupRef.current) {
      wallsGroupRef.current.visible = wallsVis;
    }
    if (propsGroupRef.current) {
      propsGroupRef.current.visible = objectsVis;
      for (const child of propsGroupRef.current.children) {
        const pid = child.userData?.propId as string | undefined;
        if (pid) {
          child.visible = !hiddenPropIds.has(pid);
        }
      }
    }
    if (roomDressingV2Ref.current) {
      roomDressingV2Ref.current.group.visible = objectsVis && effectsConfig.showAutoDressing;
    }
    if (backdropV2Ref.current) {
      backdropV2Ref.current.group.visible = sceneryVis && !testZoneMode;
    }
    if (atmosphereRef.current) {
      atmosphereRef.current.group.visible = particlesVis && !testZoneMode;
    }
    if (groundMistRef.current) {
      groundMistRef.current.mesh.visible =
        fogVis && effectsVis && effectsConfig.showGroundMist && !testZoneMode;
      groundMistRef.current.setIntensity(
        fogVis && effectsConfig.showGroundMist ? effectsConfig.groundMistOpacity : 0
      );
    }
    if (fogMistRef.current) {
      fogMistRef.current.mesh.visible = fogVis && rpgFogEnabled;
    }
    if (torchFlamesV2Ref.current) {
      torchFlamesV2Ref.current.group.visible = effectsVis && effectsConfig.showTorchFlames;
    }
    for (const tl of torchLightsRef.current) {
      tl.light.visible = effectsVis && effectsConfig.showTorchFlames;
      tl.light.intensity = tl.baseIntensity * effectsConfig.torchIntensity;
    }
    if (waterHandleRef.current) {
      waterHandleRef.current.mesh.visible = effectsVis && waterMode !== 'off';
    }
    if (sceneRef.current && sceneRef.current.fog instanceof THREE.FogExp2) {
      sceneRef.current.fog.density = testZoneMode || !fogVis ? 0 : effectsConfig.fogDensity;
    }
    for (const mini of minisRef.current) {
      if (mini.group.userData?.outlinerHidden !== true) {
        mini.group.visible = tokensVis;
      }
    }
  }, [
    workspaceMode,
    mapLayers,
    effectsConfig,
    hiddenPropIds,
    allWalls,
    propsList,
    waterMode,
    testZoneMode,
    prototypeV2Enabled,
    protoBiome,
    protoFrameStyle,
  ]);

  const switchWorkspaceMode = useCallback((next: 'builder' | 'play') => {
    setWorkspaceMode(next);
    if (next === 'builder') {
      setPlayMode('live_dm');
      setViewPerspective('dm');
      setRpgFogEnabled(false);
      setStatusMsg('Builder Mode — Unified 3D Studio, Live Wall Forge, Layers, Outliner & FX active.');
    } else {
      setArmedDbAsset(null);
      setAssetDbOpen(false);
      setTool('orbit');
      setPlayMode('autonomous');
      setStatusMsg('Play Mode — Full-screen 3D tabletop active.');
    }
  }, []);

  const getGroundHit = useCallback((clientX: number, clientY: number) => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const plane = rayPlaneRef.current;
    if (!renderer || !camera || !plane) return null;

    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);

    const hits = raycaster.intersectObject(plane, false);
    if (hits.length === 0) return null;

    const pt = hits[0].point;
    const dims = gridDimsRef.current;
    const gx = Math.max(0, Math.min(dims.gridW - 1, Math.floor(pt.x + dims.gridW / 2)));
    const gz = Math.max(0, Math.min(dims.gridH - 1, Math.floor(pt.z + dims.gridH / 2)));

    let px = worldToPixel(pt.x, pt.z, dims.mapW, dims.mapH, dims.cellPx);
    if (snapRef.current) {
      px = {
        x: Math.round(px.x / dims.cellPx) * dims.cellPx,
        y: Math.round(px.y / dims.cellPx) * dims.cellPx,
      };
    }

    return {
      gx,
      gz,
      px,
      world: pixelToWorld(px.x, px.y, dims.mapW, dims.mapH, dims.cellPx),
      rawWorld: pt,
    };
  }, []);

  const applyTileBrush = useCallback((gx: number, gz: number, erase: boolean) => {
    const radius = brushSizeRef.current === 3 ? 1 : 0;
    const mat = activeTileMatRef.current;
    const dims = gridDimsRef.current;
    setTiles((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          const tx = gx + dx;
          const tz = gz + dz;
          if (tx < 0 || tx >= dims.gridW || tz < 0 || tz >= dims.gridH) continue;
          const key = tileKey(tx, tz);
          if (erase) {
            if (next.delete(key)) changed = true;
          } else {
            if (next.get(key) !== mat) {
              next.set(key, mat);
              changed = true;
            }
          }
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const captureMiniTransforms = useCallback((): Record<string, SavedMiniTransform> => {
    const out: Record<string, SavedMiniTransform> = {};
    for (const m of minisRef.current) {
      out[m.id] = {
        gridX: m.group.position.x,
        gridZ: m.group.position.z,
        yOffset: m.group.position.y,
        rotationX: m.group.rotation.x,
        rotationY: m.group.rotation.y,
        rotationZ: m.group.rotation.z,
        scaleX: Number(m.group.userData?.baseScaleX ?? Math.abs(m.group.scale.x)),
        scaleY: Number(m.group.userData?.baseScaleY ?? Math.abs(m.group.scale.y)),
        scaleZ: Number(m.group.userData?.baseScaleZ ?? Math.abs(m.group.scale.z)),
        visible: m.group.visible,
      };
    }
    return out;
  }, []);

  const applyMiniTransforms = useCallback((transforms?: Record<string, SavedMiniTransform>) => {
    if (!transforms) return;
    let touched = false;
    for (const m of minisRef.current) {
      const t = transforms[m.id];
      if (!t) continue;
      m.group.position.set(t.gridX, t.yOffset, t.gridZ);
      m.gridX = t.gridX;
      m.gridZ = t.gridZ;
      m.group.rotation.set(t.rotationX, t.rotationY, t.rotationZ);
      m.group.userData = {
        ...m.group.userData,
        baseScaleX: t.scaleX,
        baseScaleY: t.scaleY,
        baseScaleZ: t.scaleZ,
      };
      m.group.scale.set(t.scaleX, t.scaleY, t.scaleZ);
      if (typeof t.visible === 'boolean') m.group.visible = t.visible;
      touched = true;
    }
    if (touched) setOutlinerVersion((v) => v + 1);
  }, []);

  const captureBuilderSnapshot = useCallback((): BuilderSnapshot => {
    return {
      propsList,
      manualWalls,
      forgedWalls,
      tiles: Array.from(tiles.entries()),
      wallMaterialOverrides: { ...wallMaterialOverrides },
      miniTransforms: captureMiniTransforms(),
    };
  }, [propsList, manualWalls, forgedWalls, tiles, wallMaterialOverrides, captureMiniTransforms]);

  const captureBuilderSnapshotRef = useRef(captureBuilderSnapshot);
  captureBuilderSnapshotRef.current = captureBuilderSnapshot;

  const pushBuilderUndo = useCallback(() => {
    builderHistory.pushSnapshot(captureBuilderSnapshotRef.current());
  }, [builderHistory]);

  const applyBuilderSnapshot = useCallback(
    (snap: BuilderSnapshot) => {
      setPropsList(snap.propsList);
      setManualWalls(snap.manualWalls);
      setForgedWalls(snap.forgedWalls);
      setTiles(new Map(snap.tiles));
      if (snap.wallMaterialOverrides) {
        setWallMaterialOverrides({ ...snap.wallMaterialOverrides });
      }
      if (snap.miniTransforms) {
        applyMiniTransforms(snap.miniTransforms);
      }
    },
    [applyMiniTransforms]
  );

  const handleBuilderUndo = useCallback(() => {
    const restored = builderHistory.undo(captureBuilderSnapshotRef.current());
    if (restored) {
      applyBuilderSnapshot(restored);
      setStatusMsg('Undid last 3D Builder change (Ctrl+Z)');
    }
  }, [builderHistory, applyBuilderSnapshot]);

  const handleBuilderRedo = useCallback(() => {
    const restored = builderHistory.redo(captureBuilderSnapshotRef.current());
    if (restored) {
      applyBuilderSnapshot(restored);
      setStatusMsg('Redid 3D Builder change (Ctrl+Y)');
    }
  }, [builderHistory, applyBuilderSnapshot]);

  const buildCurrentMapFile = useCallback((): SavedBuilderMapFile => {
    return serializeBuilderMap({
      sceneTitle,
      mapUrl: sceneMapUrl,
      gridW,
      gridH,
      cellPx,
      tiles: Array.from(tiles.entries()),
      manualWalls,
      forgedWalls,
      propsList,
      waterMode,
      waterLevel,
      defaultWallMaterial,
      defaultDoorMaterial,
      floorMode,
      reliefScale,
      wallMaterialOverrides,
      protoBiome,
      protoFrameStyle,
      effectsConfig,
      standeeStyle,
      miniTransforms: captureMiniTransforms(),
    });
  }, [
    sceneTitle,
    sceneMapUrl,
    gridW,
    gridH,
    cellPx,
    tiles,
    manualWalls,
    forgedWalls,
    propsList,
    waterMode,
    waterLevel,
    defaultWallMaterial,
    defaultDoorMaterial,
    floorMode,
    reliefScale,
    wallMaterialOverrides,
    protoBiome,
    protoFrameStyle,
    effectsConfig,
    standeeStyle,
    captureMiniTransforms,
  ]);

  const applyLoadedBuilderMap = useCallback(
    (file: SavedBuilderMapFile) => {
      pushBuilderUndo();
      setSceneTitle(file.sceneTitle);
      setSceneMapUrl(file.mapUrl ?? null);
      setFloorMode(file.floorMode ?? (file.mapUrl ? 'map_relief' : 'tiles'));
      if (typeof file.reliefScale === 'number') setReliefScale(file.reliefScale);
      if (file.wallMaterialOverrides) setWallMaterialOverrides({ ...file.wallMaterialOverrides });
      if (file.protoBiome) setProtoBiome(file.protoBiome);
      if (file.protoFrameStyle) setProtoFrameStyle(file.protoFrameStyle);
      if (file.effectsConfig) {
        setEffectsConfig((prev) => ({ ...prev, ...file.effectsConfig }));
      }
      if (file.standeeStyle) {
        setStandeeStyle(file.standeeStyle);
      }
      if (file.miniTransforms) {
        applyMiniTransforms(file.miniTransforms);
      }
      setGridDims({
        gridW: file.gridW,
        gridH: file.gridH,
        cellPx: file.cellPx,
        exactMapW: file.gridW * file.cellPx,
        exactMapH: file.gridH * file.cellPx,
        hasExplicitDims: true,
        gridOffsetX: 0,
        gridOffsetY: 0,
      });
      setTiles(new Map(file.tiles));
      setManualWalls(file.manualWalls);
      setForgedWalls(file.forgedWalls);
      setPropsList(file.propsList);
      setWaterMode(file.waterMode);
      setWaterLevel(file.waterLevel);
      setDefaultWallMaterial(file.defaultWallMaterial);
      setDefaultDoorMaterial(file.defaultDoorMaterial);
      setAutoWallEnabled(false);
      setSavedDraftOffer(null);
      setStatusMsg(`Loaded 3D map "${file.sceneTitle}" (${file.manualWalls.length} walls, ${file.propsList.length} objects)`);
    },
    [pushBuilderUndo, applyMiniTransforms]
  );

  // Per-map server auto-check: when switching maps, check if a saved file exists on disk for THIS map
  useEffect(() => {
    if (workspaceMode !== 'builder' || testZoneMode) return;
    const slug = activeBlueprint?.id || slugifyBuilderMapName(sceneTitle);
    let alive = true;
    void loadBuilderMapFromServer(apiBase, slug).then((serverMap) => {
      if (!alive || !serverMap) return;
      setSavedDraftOffer((prev) => {
        if (prev && prev.savedAt > serverMap.savedAt && prev.sceneTitle === serverMap.sceneTitle) {
          return prev;
        }
        return serverMap;
      });
    });
    return () => {
      alive = false;
    };
  }, [workspaceMode, testZoneMode, activeBlueprint?.id, sceneTitle, apiBase]);

  // Debounced crash-safe Auto-Save Draft to localStorage in Builder Mode
  useEffect(() => {
    if (workspaceMode !== 'builder' || testZoneMode) return;
    if (propsList.length === 0 && manualWalls.length === 0 && Object.keys(forgedWalls).length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      saveBuilderAutosaveDraft(buildCurrentMapFile());
    }, 1500);
    return () => clearTimeout(timer);
  }, [
    workspaceMode,
    testZoneMode,
    propsList,
    manualWalls,
    forgedWalls,
    tiles,
    buildCurrentMapFile,
  ]);

  // Keep Selection Ring synced with the currently selected 3D prop or miniature
  useEffect(() => {
    const ring = selectionRingRef.current;
    if (!ring) return;
    if (workspaceMode !== 'builder' || !selectedEntity) {
      ring.update({ visible: false, worldX: 0, worldZ: 0 });
      return;
    }
    if (selectedEntity.kind === 'prop') {
      const prop = propsList.find((p) => p.id === selectedEntity.id);
      if (!prop) {
        ring.update({ visible: false, worldX: 0, worldZ: 0 });
        return;
      }
      ring.update({
        visible: true,
        worldX: prop.gx - gridW / 2 + 0.5,
        worldZ: prop.gz - gridH / 2 + 0.5,
        scale: (prop.scale || 1) * 1.1,
      });
    } else {
      const mini = minisRef.current.find((m) => m.id === selectedEntity.id);
      if (!mini) {
        ring.update({ visible: false, worldX: 0, worldZ: 0 });
        return;
      }
      ring.update({
        visible: true,
        worldX: mini.group.position.x,
        worldZ: mini.group.position.z,
        scale: Math.max(1, mini.group.scale.x),
      });
    }
  }, [workspaceMode, selectedEntity, propsList, gridW, gridH]);

  // Keep amber floor highlight strip synced under the currently selected 3D wall
  useEffect(() => {
    const hl = selectedWallHighlightRef.current;
    if (!hl) return;
    if (workspaceMode !== 'builder' || !selectedWallId) {
      hl.visible = false;
      return;
    }
    const found = allWalls.find((w) => w.id === selectedWallId);
    const norm = found ? normalizeWallSegment(found) : null;
    if (!norm) {
      hl.visible = false;
      return;
    }
    const p1 = pixelToWorld(norm.x1, norm.y1, mapW, mapH, cellPx);
    const p2 = pixelToWorld(norm.x2, norm.y2, mapW, mapH, cellPx);
    const len = Math.max(0.25, Math.hypot(p2.x - p1.x, p2.z - p1.z));
    hl.visible = true;
    hl.position.set((p1.x + p2.x) / 2, 0.055, (p1.z + p2.z) / 2);
    hl.scale.set(len, 1, 1);
    hl.rotation.set(-Math.PI / 2, 0, -Math.atan2(p2.z - p1.z, p2.x - p1.x));
  }, [workspaceMode, selectedWallId, allWalls, mapW, mapH, cellPx]);

  // Hide placement ghost whenever no asset is armed or leaving Builder Mode
  useEffect(() => {
    if (workspaceMode !== 'builder' || !armedDbAsset) {
      placementGhostRef.current?.update({ visible: false, worldX: 0, worldZ: 0, rotationY: 0 });
    }
  }, [workspaceMode, armedDbAsset]);

  // Unified 3D Builder Keyboard Shortcuts: Ctrl+Z/Y, Ctrl+D, R rotate, Del delete (props/minis/walls), Esc clear
  const handleBuilderEscape = useCallback(() => {
    setArmedDbAsset(null);
    setSelectedEntity(null);
    setSelectedWallId(null);
    setContextMenuTarget(null);
    setControlsHelpOpen(false);
    setDrawStartPx(null);
    if (previewLineRef.current) previewLineRef.current.visible = false;
  }, []);

  const handleBuilderDuplicate = useCallback(() => {
    if (selectedEntityRef.current?.kind !== 'prop') return;
    const targetId = selectedEntityRef.current.id;
    const targetLabel = selectedEntityRef.current.label;
    pushBuilderUndo();
    setPropsList((prev) => {
      const src = prev.find((p) => p.id === targetId);
      if (!src) return prev;
      const copyId = `copy_prop_${Date.now().toString(36)}`;
      setSelectedEntity({ kind: 'prop', id: copyId, label: targetLabel });
      return [...prev, { ...src, id: copyId, gx: Math.min(gridDimsRef.current.gridW - 1, src.gx + 1) }];
    });
    setStatusMsg('Duplicated selected 3D object (Ctrl+D)');
  }, [pushBuilderUndo]);

  const handleBuilderRotate = useCallback(
    (delta: number) => {
      const dirLabel = delta < 0 ? '-45°' : '+45°';
      if (armedDbAssetRef.current) {
        setPlacementRotationY((r) => r + delta);
        setStatusMsg(`Rotated placement preview ${dirLabel} (R)`);
      } else if (selectedEntityRef.current) {
        const sel = selectedEntityRef.current;
        if (sel.kind === 'prop') {
          pushBuilderUndo();
          setPropsList((prev) =>
            prev.map((p) => (p.id === sel.id ? { ...p, rotationY: (p.rotationY || 0) + delta } : p))
          );
        } else {
          const mini = minisRef.current.find((m) => m.id === sel.id);
          if (mini) {
            mini.group.rotation.y += delta;
            setOutlinerVersion((v) => v + 1);
          }
        }
        setStatusMsg(`Rotated "${sel.label}" ${dirLabel} (R)`);
      }
    },
    [pushBuilderUndo, applyMiniTransforms]
  );

  // Per-map server auto-check: when switching maps, check if a saved file exists on disk for THIS map
  useEffect(() => {
    if (workspaceMode !== 'builder' || testZoneMode) return;
    const slug = activeBlueprint?.id || slugifyBuilderMapName(sceneTitle);
    let alive = true;
    void loadBuilderMapFromServer(apiBase, slug).then((serverMap) => {
      if (!alive || !serverMap) return;
      setSavedDraftOffer((prev) => {
        if (prev && prev.savedAt > serverMap.savedAt && prev.sceneTitle === serverMap.sceneTitle) {
          return prev;
        }
        return serverMap;
      });
    });
    return () => {
      alive = false;
    };
  }, [workspaceMode, testZoneMode, activeBlueprint?.id, sceneTitle, apiBase]);

  const handleBuilderDeleteSelected = useCallback(() => {
    if (selectedEntityRef.current) {
      const sel = selectedEntityRef.current;
      if (sel.kind === 'prop') {
        pushBuilderUndo();
        setPropsList((prev) => prev.filter((p) => p.id !== sel.id));
      } else {
        const idx = minisRef.current.findIndex((m) => m.id === sel.id);
        if (idx !== -1) {
          const [removed] = minisRef.current.splice(idx, 1);
          sceneRef.current?.remove(removed.group);
          removed.dispose();
          setMinisList((prev) => prev.filter((m) => m.id !== sel.id));
          setOutlinerVersion((v) => v + 1);
        }
      }
      setSelectedEntity(null);
      setStatusMsg(`Deleted "${sel.label}"`);
      return;
    }
    if (selectedWallId) {
      pushBuilderUndo();
      setAutoWallEnabled(false);
      setManualWalls(allWalls.filter((w) => w.id !== selectedWallId));
      setSelectedWallId(null);
      setStatusMsg('Deleted selected 3D wall segment (Del)');
    }
  }, [pushBuilderUndo, selectedWallId, allWalls]);

  // Commit live 3D TransformControls gizmo drags cleanly back to React propsList or 3D mini transforms
  onGizmoCommitRef.current = (obj: THREE.Object3D) => {
    const sel = selectedEntityRef.current;
    if (!sel) return;
    const dims = gridDimsRef.current;
    const baseTerrainY =
      terrainHandleRef.current && floorMode === 'map_relief'
        ? terrainHandleRef.current.getHeightAt(obj.position.x, obj.position.z)
        : 0;

    if (sel.kind === 'prop') {
      pushBuilderUndo();
      const nextGx = Number((obj.position.x + dims.gridW / 2 - 0.5).toFixed(2));
      const nextGz = Number((obj.position.z + dims.gridH / 2 - 0.5).toFixed(2));
      const nextYOffset = Number((obj.position.y - baseTerrainY).toFixed(2));
      const sx = Number(Math.max(0.15, Math.min(8, Math.abs(obj.scale.x))).toFixed(2));
      const sy = Number(Math.max(0.15, Math.min(8, Math.abs(obj.scale.y))).toFixed(2));
      const sz = Number(Math.max(0.15, Math.min(8, Math.abs(obj.scale.z))).toFixed(2));
      const mirrorX = obj.scale.x < 0;
      const mirrorZ = obj.scale.z < 0;
      setPropsList((prev) =>
        prev.map((p) =>
          p.id === sel.id
            ? {
                ...p,
                gx: nextGx,
                gz: nextGz,
                yOffset: Math.abs(nextYOffset) < 0.03 ? 0 : nextYOffset,
                rotationX: obj.rotation.x,
                rotationY: obj.rotation.y,
                rotationZ: obj.rotation.z,
                scale: sx,
                scaleX: sx,
                scaleY: sy,
                scaleZ: sz,
                mirrorX,
                mirrorZ,
              }
            : p
        )
      );
      setStatusMsg(`Updated "${sel.label}" transform`);
    } else {
      const m = minisRef.current.find((x) => x.id === sel.id);
      if (m) {
        pushBuilderUndo();
        m.gridX = obj.position.x;
        m.gridZ = obj.position.z;
        m.group.userData = {
          ...m.group.userData,
          baseScaleX: Math.max(0.2, Math.abs(obj.scale.x)),
          baseScaleY: Math.max(0.2, Math.abs(obj.scale.y)),
          baseScaleZ: Math.max(0.2, Math.abs(obj.scale.z)),
        };
        setOutlinerVersion((v) => v + 1);
        setStatusMsg(`Updated "${m.name}" transform`);
      }
    }
  };

  // Keep 3D TransformControls gizmo attached to the selected prop or mini in Builder Mode
  useEffect(() => {
    const gizmo = transformGizmoRef.current;
    if (!gizmo) return;
    gizmo.setMode(transformGizmoMode);
    gizmo.setSnap(transformSnap);

    if (workspaceMode !== 'builder' || testZoneMode || !selectedEntity || armedDbAsset) {
      gizmo.attach(null);
      return;
    }

    if (selectedEntity.kind === 'prop') {
      const propObj = propsGroupRef.current?.children.find(
        (c) => c.userData?.propId === selectedEntity.id
      );
      gizmo.attach(propObj || null);
    } else {
      const mini = minisRef.current.find((m) => m.id === selectedEntity.id);
      gizmo.attach(mini ? mini.group : null);
    }
  }, [workspaceMode, testZoneMode, selectedEntity, armedDbAsset, transformGizmoMode, transformSnap, propsList, minisList]);

  const handleDropSelectedToFloor = useCallback(() => {
    const sel = selectedEntityRef.current;
    if (!sel) return;
    if (sel.kind === 'prop') {
      pushBuilderUndo();
      setPropsList((prev) => prev.map((p) => (p.id === sel.id ? { ...p, yOffset: 0 } : p)));
      setStatusMsg(`Snapped "${sel.label}" onto the 3D floor (F)`);
    } else {
      const m = minisRef.current.find((x) => x.id === sel.id);
      if (m) {
        const ty =
          terrainHandleRef.current && floorMode === 'map_relief'
            ? terrainHandleRef.current.getHeightAt(m.group.position.x, m.group.position.z)
            : 0;
        m.group.position.y = ty;
        setOutlinerVersion((v) => v + 1);
        setStatusMsg(`Snapped "${m.name}" onto the 3D floor (F)`);
      }
    }
  }, [pushBuilderUndo, floorMode]);

  const handleSaveCurrentFile = useCallback(async () => {
    const file = buildCurrentMapFile();
    saveBuilderAutosaveDraft(file);
    const slug = activeBlueprint?.id || slugifyBuilderMapName(file.sceneTitle);
    const res = await saveBuilderMapToServer(apiBase, file, slug);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2200);
    if (res.ok) {
      setStatusMsg(`Saved directly to ${res.fileName || `${slug}.mw3d.json`}`);
    } else {
      setStatusMsg(`Saved to local browser draft (${res.error || 'offline'})`);
    }
  }, [buildCurrentMapFile, activeBlueprint?.id, apiBase]);

  const handleFitMapCamera = useCallback(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const span = Math.max(gridW, gridH, 16);
    const dist = Math.min(88, Math.max(18, span * 0.88));
    ctrl.target.set(0, 0, 0);
    cam.position.set(0, dist * 0.92, dist * 0.42);
    ctrl.update();
    setStatusMsg(`Framed entire ${gridW}×${gridH} dungeon map (H)`);
  }, [gridW, gridH]);

  const handleSwapAllStandeeStyles = useCallback((nextStyle: StandeeStyle3D) => {
    setStandeeStyle(nextStyle);
    const scene = sceneRef.current;
    if (!scene) return;
    let swapped = 0;
    minisRef.current = minisRef.current.map((m) => {
      const avatarUrl = m.group.userData?.standeeAvatarUrl as string | undefined;
      if (!avatarUrl && !m.group.userData?.standeeStyle) return m;
      const pos = m.group.position.clone();
      const rot = m.group.rotation.clone();
      const scl = m.group.scale.clone();
      const vis = m.group.visible;
      const baseScaleX = m.group.userData?.baseScaleX;
      const baseScaleY = m.group.userData?.baseScaleY;
      const baseScaleZ = m.group.userData?.baseScaleZ;

      scene.remove(m.group);
      m.dispose();

      const rebuilt = buildStandeeFromAvatar(avatarUrl, {
        id: m.id,
        name: m.name,
        sizeSquares: m.sizeSquares,
        color: m.color,
        gridX: m.gridX,
        gridZ: m.gridZ,
        standeeStyle: nextStyle,
      });
      rebuilt.group.position.copy(pos);
      rebuilt.group.rotation.copy(rot);
      rebuilt.group.scale.copy(scl);
      rebuilt.group.visible = vis;
      rebuilt.group.userData = {
        ...rebuilt.group.userData,
        standeeAvatarUrl: avatarUrl,
        ...(baseScaleX !== undefined ? { baseScaleX } : {}),
        ...(baseScaleY !== undefined ? { baseScaleY } : {}),
        ...(baseScaleZ !== undefined ? { baseScaleZ } : {}),
      };
      scene.add(rebuilt.group);
      swapped++;
      return rebuilt;
    });
    if (swapped > 0) setOutlinerVersion((v) => v + 1);
    setStatusMsg(
      swapped > 0
        ? `Swapped ${swapped} standee(s) → ${nextStyle.replace('_', ' ')}`
        : `2D Token Stand-Up Style → ${nextStyle.replace('_', ' ')}`
    );
  }, []);

  useBuilderShortcuts({
    enabled: workspaceMode === 'builder' && !testZoneMode,
    onUndo: handleBuilderUndo,
    onRedo: handleBuilderRedo,
    onSave: () => {
      void handleSaveCurrentFile();
    },
    onDuplicate: handleBuilderDuplicate,
    onEscape: handleBuilderEscape,
    onRotate: handleBuilderRotate,
    onDeleteSelected: handleBuilderDeleteSelected,
    onGizmoMode: (mode) => {
      if (!selectedEntityRef.current) return;
      setTransformGizmoMode(mode);
      setStatusMsg(
        mode === 'translate'
          ? 'Gizmo: Move (G) — drag arrows to slide or lift'
          : mode === 'rotate'
            ? 'Gizmo: Rotate (E) — drag rings for horizontal or vertical spin'
            : 'Gizmo: Scale / Stretch (X) — drag handles to resize or stretch'
      );
    },
    onDropToFloor: handleDropSelectedToFloor,
    onFitMap: handleFitMapCamera,
  });

  const handleSelectAssetItem = useCallback(
    (item: AssetDatabaseItem) => {
      if (item.payload.kind === 'wall_material') {
        if (item.payload.isDoor) {
          setDefaultDoorMaterial(item.payload.materialId);
        } else {
          setDefaultWallMaterial(item.payload.materialId);
        }
        setMapLayers((prev) => ({
          ...prev,
          walls: { ...prev.walls, visible: true, selectable: true },
        }));
        setArmedDbAsset(null);
        setStatusMsg(`Selected wall material: ${item.label}`);
        return;
      }
      if (item.payload.kind === 'env_effect') {
        const env = item.payload.envType;
        setMapLayers((prev) => ({
          ...prev,
          effects: { ...prev.effects, visible: true, selectable: true },
        }));
        if (env === 'water' || env === 'lava' || env === 'arcane') {
          setWaterMode(env);
          setArmedDbAsset(null);
          setStatusMsg(`Enabled ${item.label}`);
          return;
        }
        if (env === 'mist') {
          setArmedDbAsset(null);
          setStatusMsg('Enabled Rolling Ground Mist (Effects layer visible)');
          return;
        }
      }
      const targetLayer =
        item.category === 'walls'
          ? 'walls'
          : item.category === 'objects'
            ? 'objects'
            : item.category === 'effects'
              ? 'effects'
              : 'tokens';
      setMapLayers((prev) => ({
        ...prev,
        [targetLayer]: { ...prev[targetLayer], visible: true, selectable: true },
      }));
      setArmedDbAsset(item);
      setStatusMsg(`Armed "${item.label}" — click on the 3D map to place.`);
    },
    []
  );

  const handleViewportContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (workspaceModeRef.current !== 'builder') return;

    // Ignore right-click drag (used for camera orbiting)
    const start = rightClickStartRef.current;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
      return;
    }

    // Quick QoL: right-clicking while an asset is armed cancels placement immediately
    if (armedDbAssetRef.current) {
      setArmedDbAsset(null);
      setContextMenuTarget(null);
      setStatusMsg('Cancelled placement (right-click)');
      return;
    }

    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return;

    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    const layers = mapLayersRef.current;

    // 1. Check 3D Miniatures / Models
    if (isLayerInteractive(layers, 'tokens') && minisRef.current.length > 0) {
      const miniGroups = minisRef.current.filter((m) => m.group.visible).map((m) => m.group);
      const miniHits = raycaster.intersectObjects(miniGroups, true);
      if (miniHits.length > 0) {
        let obj: THREE.Object3D | null = miniHits[0].object;
        let matchedMini: LoadedMini | undefined;
        while (obj && !matchedMini) {
          matchedMini = minisRef.current.find((m) => m.group === obj);
          obj = obj.parent;
        }
        if (matchedMini) {
          setContextMenuTarget({
            kind: 'mini',
            id: matchedMini.id,
            label: matchedMini.name || '3D Miniature',
            screenX: e.clientX,
            screenY: e.clientY,
          });
          return;
        }
      }
    }

    // 2. Check 3D Objects / Props
    if (isLayerInteractive(layers, 'objects') && propsGroupRef.current) {
      const propHits = raycaster.intersectObjects(propsGroupRef.current.children, true);
      if (propHits.length > 0) {
        let obj: THREE.Object3D | null = propHits[0].object;
        while (obj && !obj.userData?.propId) obj = obj.parent;
        const propId = obj?.userData?.propId as string | undefined;
        const propType = (obj?.userData?.propType as string | undefined) || '3D Object';
        if (propId) {
          setContextMenuTarget({
            kind: 'prop',
            id: propId,
            label: propType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            screenX: e.clientX,
            screenY: e.clientY,
          });
          return;
        }
      }
    }

    // 3. Check 3D Walls on right-click -> select wall and open Wall Type & Style Picker!
    if (isLayerInteractive(layers, 'walls') && wallsGroupRef.current) {
      const wallHits = raycaster.intersectObjects(wallsGroupRef.current.children, true);
      if (wallHits.length > 0) {
        let obj: THREE.Object3D | null = wallHits[0].object;
        while (obj && !obj.userData?.wallId) obj = obj.parent;
        const wallId = obj?.userData?.wallId as string | undefined;
        if (wallId) {
          setSelectedWallId(wallId);
          setSelectedEntity(null);
          setContextMenuTarget(null);
          setStatusMsg('Selected wall — choose Type, Rocky Crag, or Material below.');
          return;
        }
      }
    }

    setContextMenuTarget(null);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button === 2) {
        rightClickStartRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
      if (e.button !== 0) return;
      // Do not intercept clicks when the user is grabbing a live 3D TransformControls gizmo handle
      if (transformGizmoRef.current?.isPointerOver() || transformGizmoRef.current?.isDragging()) {
        return;
      }
      setContextMenuTarget(null);
      soundEngineRef.current?.unlock();

      // Armed Asset Database placement (Builder Mode only)
      const armed = workspaceModeRef.current === 'builder' ? armedDbAssetRef.current : null;
      if (armed) {
        const layers = mapLayersRef.current;
        if (armed.payload.kind === 'forged_wall') {
          if (!isLayerInteractive(layers, 'walls')) {
            setStatusMsg('Walls layer is hidden or locked — unlock Walls layer first.');
            return;
          }
          const renderer = rendererRef.current;
          const camera = cameraRef.current;
          if (renderer && camera && wallsGroupRef.current) {
            const rect = renderer.domElement.getBoundingClientRect();
            const ndc = new THREE.Vector2(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1
            );
            const rc = new THREE.Raycaster();
            rc.setFromCamera(ndc, camera);
            const hits = rc.intersectObjects(wallsGroupRef.current.children, true);
            const wallHit = hits.find((h) => h.object.userData?.wallId);
            if (wallHit) {
              const wallId = wallHit.object.userData.wallId as string;
              const entry = armed.payload.entry;
              setForgedWalls((prev) => ({
                ...prev,
                [wallId]: sanitizeForgedWallForPersistence({
                  wallId,
                  glbUrl: entry.glbUrl,
                  renderMode: 'glb',
                  conceptImageUrl: entry.conceptImageUrl,
                  sourceStripUrl: entry.sourceStripUrl,
                  source: 'local_cache',
                  fallbackTier: 0,
                  fallbackReason: `Applied from Asset Database (${entry.title})`,
                  materialTag: entry.material,
                  features: entry.features,
                  stripHash: entry.stripHash,
                  createdAt: Date.now(),
                }),
              }));
              setStatusMsg(`Applied forged wall "${entry.title}" to ${wallId}.`);
              return;
            }
          }
          setStatusMsg('Click directly on a 3D wall to apply the selected forged wall.');
          return;
        }

        const hit = getGroundHit(e.clientX, e.clientY);
        if (!hit) return;

        if (armed.payload.kind === 'prop') {
          if (!isLayerInteractive(layers, 'objects')) {
            setStatusMsg('Objects layer is hidden or locked — unlock Objects layer to place props.');
            return;
          }
          const propType = armed.payload.propType;
          pushBuilderUndo();
          const newId = `db_prop_${Date.now().toString(36)}`;
          setPropsList((prev) => [
            ...prev,
            {
              id: newId,
              type: propType,
              gx: hit.gx,
              gz: hit.gz,
              rotationY: placementRotationYRef.current,
              scale: 1,
            },
          ]);
          setStatusMsg(`Placed 3D object "${armed.label}" at (${hit.gx}, ${hit.gz})`);
          return;
        }

        if (armed.payload.kind === 'env_effect') {
          const env = armed.payload.envType;
          if (env === 'torch' || env === 'green_brazier') {
            if (!isLayerInteractive(layers, 'effects')) {
              setStatusMsg('Effects layer is locked — unlock Effects layer first.');
              return;
            }
            setPropsList((prev) => [
              ...prev,
              {
                id: `db_fx_${Date.now().toString(36)}`,
                type: env,
                gx: hit.gx,
                gz: hit.gz,
                rotationY: 0,
                scale: 1,
              },
            ]);
            setStatusMsg(`Placed ${armed.label} at (${hit.gx}, ${hit.gz})`);
          }
          return;
        }

        if (armed.payload.kind === 'vfx_spell') {
          if (!isLayerInteractive(layers, 'effects')) {
            setStatusMsg('Effects layer is hidden or locked — unlock Effects layer first.');
            return;
          }
          const recipe =
            getVfxRecipeById(armed.payload.recipeId) ||
            resolveVfxRecipe3D({
              id: armed.payload.recipeId,
              name: armed.label,
              videoUrl: armed.payload.videoUrl,
              sizeFt: armed.payload.defaultSizeFt,
              isPersistent: armed.payload.isPersistent,
            });
          if (recipe && vfxEngineRef.current) {
            const origin = new THREE.Vector3(hit.rawWorld.x, 0.35, hit.rawWorld.z + 2.2);
            const target = new THREE.Vector3(hit.rawWorld.x, 0.25, hit.rawWorld.z);
            const renderMode = spellRenderModeRef.current;
            const videoUrlOverride =
              renderMode === 'volumetric_only'
                ? undefined
                : armed.payload.videoUrl || recipe.videoUrl;
            vfxEngineRef.current.play({
              id: `builder_fx_${Date.now().toString(36)}`,
              recipe:
                renderMode === 'jb2a_projected'
                  ? { ...recipe, particleCount: Math.min(24, recipe.particleCount || 24) }
                  : recipe,
              origin,
              target,
              sizeFt: armed.payload.defaultSizeFt || recipe.defaultSizeFt || 15,
              isPersistent: armed.payload.isPersistent ?? recipe.isPersistent,
              videoUrlOverride,
            });
            setStatusMsg(`Cast "${armed.label}" (${renderMode.replace('_', ' ')}) at (${hit.gx}, ${hit.gz})`);
          }
          return;
        }

        if (armed.payload.kind === 'token_standee_2d') {
          if (!isLayerInteractive(layers, 'tokens')) {
            setStatusMsg('Tokens layer is hidden or locked — unlock Tokens layer first.');
            return;
          }
          const st = armed.payload.standee;
          const scene = sceneRef.current;
          if (scene) {
            const dims = gridDimsRef.current;
            const worldX = hit.gx - dims.gridW / 2 + 0.5;
            const worldZ = hit.gz - dims.gridH / 2 + 0.5;
            const ty =
              terrainHandleRef.current && floorMode === 'map_relief'
                ? terrainHandleRef.current.getHeightAt(worldX, worldZ)
                : 0;
            const tokenId = `standee_${st.slug}_${Date.now().toString(36)}`;
            const loaded = buildStandeeFromAvatar(st.avatarUrl, {
              id: tokenId,
              name: st.label,
              sizeSquares: st.sizeSquares,
              color: st.color,
              gridX: worldX,
              gridZ: worldZ,
              standeeStyle: standeeStyleRef.current,
            });
            loaded.group.position.set(worldX, ty, worldZ);
            loaded.group.rotation.y = placementRotationYRef.current;
            loaded.group.visible = mapLayersRef.current.tokens.visible;
            loaded.group.userData = {
              ...loaded.group.userData,
              standeeAvatarUrl: st.avatarUrl,
            };
            scene.add(loaded.group);
            minisRef.current.push(loaded);
            setMinisList((prev) => [...prev, { id: loaded.id, name: loaded.name, color: loaded.color }]);
            setOutlinerVersion((v) => v + 1);
            setStatusMsg(`Placed 2D standee "${st.label}" (${standeeStyleRef.current.replace('_', ' ')})`);
          }
          return;
        }

        if (armed.payload.kind === 'token_mini') {
          if (!isLayerInteractive(layers, 'tokens')) {
            setStatusMsg('Tokens layer is hidden or locked — unlock Tokens layer first.');
            return;
          }
          const miniDef = armed.payload.mini;
          const scene = sceneRef.current;
          if (scene) {
            const dims = gridDimsRef.current;
            const worldX = hit.gx - dims.gridW / 2 + 0.5;
            const worldZ = hit.gz - dims.gridH / 2 + 0.5;
            const tokenId = `db_mini_${Date.now().toString(36)}`;
            loadMiniForToken(
              {
                assetId: miniDef.id,
                url: miniDef.url,
                format: miniDef.format,
                baseColor: miniDef.baseColor,
                targetHeightFt: miniDef.targetHeightFt,
              },
              undefined,
              {
                id: tokenId,
                name: miniDef.label,
                sizeSquares: 1,
                color: miniDef.baseColor,
                gridX: worldX,
                gridZ: worldZ,
                targetHeightFt: miniDef.targetHeightFt,
                standeeStyle: standeeStyleRef.current,
              }
            ).then((loaded) => {
              const ty =
                terrainHandleRef.current && floorMode === 'map_relief'
                  ? terrainHandleRef.current.getHeightAt(worldX, worldZ)
                  : 0;
              loaded.group.position.set(worldX, ty, worldZ);
              loaded.group.rotation.y = placementRotationYRef.current;
              loaded.group.visible = mapLayersRef.current.tokens.visible;
              loaded.gridX = worldX;
              loaded.gridZ = worldZ;
              scene.add(loaded.group);
              minisRef.current.push(loaded);
              setMinisList((prev) => [...prev, { id: loaded.id, name: loaded.name, color: loaded.color }]);
              setOutlinerVersion((v) => v + 1);
              setStatusMsg(`Placed 3D miniature "${miniDef.label}" at (${hit.gx}, ${hit.gz})`);
            });
          }
          return;
        }
      }

      // Blank Test Zone: click anywhere on the floor OR drag from the hero to a point to walk there!
      if (testZoneModeRef.current) {
        const renderer = rendererRef.current;
        const camera = cameraRef.current;
        const heroMini = minisRef.current.find((m) => m.id === 'showcase_hero');
        if (renderer && camera && heroMini) {
          const rect = renderer.domElement.getBoundingClientRect();
          const ndc = new THREE.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
          const rc = new THREE.Raycaster();
          rc.setFromCamera(ndc, camera);
          const heroHits = rc.intersectObject(heroMini.group, true);
          const groundHit = getGroundHit(e.clientX, e.clientY);

          if (heroHits.length > 0) {
            const startX = heroMini.group.position.x;
            const startZ = heroMini.group.position.z;
            const destX = groundHit ? groundHit.rawWorld.x : startX;
            const destZ = groundHit ? groundHit.rawWorld.z : startZ;
            testZonePointerRef.current = {
              mode: 'drag_hero',
              startClientX: e.clientX,
              startClientY: e.clientY,
              destX,
              destZ,
            };
            if (controlsRef.current) controlsRef.current.enabled = false;
            if (previewLineRef.current) {
              const pos = previewLineRef.current.geometry.attributes.position as THREE.BufferAttribute;
              pos.setXYZ(0, startX, 0.12, startZ);
              pos.setXYZ(1, destX, 0.12, destZ);
              pos.needsUpdate = true;
              previewLineRef.current.visible = true;
            }
            selectionRingRef.current?.update({ visible: true, worldX: destX, worldZ: destZ, scale: 1.0 });
            setStatusMsg(`Drag to set destination for ${heroMini.name} — release to walk there`);
            return;
          }

          if (groundHit) {
            testZonePointerRef.current = {
              mode: 'click_floor',
              startClientX: e.clientX,
              startClientY: e.clientY,
              destX: groundHit.rawWorld.x,
              destZ: groundHit.rawWorld.z,
            };
            // Leave OrbitControls enabled so dragging empty floor still orbits the camera!
            return;
          }
        }
      }

      // In Play Mode (Autonomous RPG), left-click drives A* movement & tactical ability targeting!
      if (workspaceModeRef.current === 'play' && activeBlueprint && playMode === 'autonomous') {
        const hit = getGroundHit(e.clientX, e.clientY);
        if (hit && handleRpgCanvasClick(hit.gx, hit.gz)) {
          return;
        }
      }

      const currentTool = toolRef.current;
      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      if (!renderer || !camera) return;

      if (currentTool === 'orbit') {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);

        const layers = mapLayersRef.current;

        // In Play Mode, clicking a door toggles it directly
        if (workspaceModeRef.current === 'play') {
          if (wallsGroupRef.current) {
            const wallHits = raycaster.intersectObjects(wallsGroupRef.current.children, true);
            const doorHit = wallHits.find((h) => h.object.userData?.isDoor);
            if (doorHit) {
              const wallId = doorHit.object.userData.wallId;
              setManualWalls((prev) =>
                prev.map((w) =>
                  w.id === wallId
                    ? { ...w, doorState: w.doorState === 'open' ? 'closed' : 'open' }
                    : w
                )
              );
              setStatusMsg('Toggled 3D door state');
            }
          }
          return;
        }

        // In Builder Mode, evaluate nearest hit across all interactive layers (Tokens, Objects, Walls)
        // so closer tokens/props are never blocked by a wall behind them.
        type NearestCandidate =
          | { kind: 'mini'; distance: number; mini: LoadedMini }
          | { kind: 'prop'; distance: number; propId: string; label: string }
          | { kind: 'wall'; distance: number; wallId: string };

        const candidates: NearestCandidate[] = [];

        if (isLayerInteractive(layers, 'tokens') && minisRef.current.length > 0) {
          const miniGroups = minisRef.current.filter((m) => m.group.visible).map((m) => m.group);
          const miniHits = raycaster.intersectObjects(miniGroups, true);
          if (miniHits.length > 0) {
            let obj: THREE.Object3D | null = miniHits[0].object;
            let matchedMini: LoadedMini | undefined;
            while (obj && !matchedMini) {
              matchedMini = minisRef.current.find((m) => m.group === obj);
              obj = obj.parent;
            }
            if (matchedMini) {
              candidates.push({ kind: 'mini', distance: miniHits[0].distance, mini: matchedMini });
            }
          }
        }

        if (isLayerInteractive(layers, 'objects') && propsGroupRef.current) {
          const propHits = raycaster.intersectObjects(propsGroupRef.current.children, true);
          for (const hit of propHits) {
            let obj: THREE.Object3D | null = hit.object;
            while (obj && !obj.userData?.propId) obj = obj.parent;
            const propId = obj?.userData?.propId as string | undefined;
            if (propId && obj?.visible !== false) {
              const propType = (obj?.userData?.propType as string | undefined) || '3D Object';
              const label = propType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
              candidates.push({ kind: 'prop', distance: hit.distance, propId, label });
              break;
            }
          }
        }

        if (isLayerInteractive(layers, 'walls') && wallsGroupRef.current) {
          const wallHits = raycaster.intersectObjects(wallsGroupRef.current.children, true);
          for (const hit of wallHits) {
            let obj: THREE.Object3D | null = hit.object;
            while (obj && !obj.userData?.wallId) obj = obj.parent;
            const clickedWallId = obj?.userData?.wallId as string | undefined;
            if (clickedWallId) {
              candidates.push({ kind: 'wall', distance: hit.distance, wallId: clickedWallId });
              break;
            }
          }
        }

        candidates.sort((a, b) => a.distance - b.distance);
        const winner = candidates[0];

        if (winner?.kind === 'mini') {
          setSelectedWallId(null);
          setSelectedEntity({ kind: 'mini', id: winner.mini.id, label: winner.mini.name || '3D Miniature' });
          draggingEntityRef.current = { kind: 'mini', id: winner.mini.id, snapshotPushed: false };
          if (controlsRef.current) controlsRef.current.enabled = false;
          setStatusMsg(`Selected "${winner.mini.name}" — drag to move, R to rotate, Del to delete`);
          return;
        }
        if (winner?.kind === 'prop') {
          if (e.altKey) {
            const matchedProp = propsList.find((p) => p.id === winner.propId);
            if (matchedProp) {
              setArmedDbAsset({
                id: `eyedrop_${matchedProp.type}`,
                category: 'objects',
                subCategory: 'Eyedropper',
                label: winner.label,
                description: `Picked up "${winner.label}"`,
                tags: [matchedProp.type],
                payload: { kind: 'prop', propType: matchedProp.type },
              });
              setStatusMsg(`Eyedropper: armed "${winner.label}" — click map to place (right-click to cancel)`);
              return;
            }
          }
          setSelectedWallId(null);
          setSelectedEntity({ kind: 'prop', id: winner.propId, label: winner.label });
          draggingEntityRef.current = { kind: 'prop', id: winner.propId, snapshotPushed: false };
          if (controlsRef.current) controlsRef.current.enabled = false;
          setStatusMsg(`Selected "${winner.label}" — drag to move, R to rotate, Del to delete`);
          return;
        }
        if (winner?.kind === 'wall') {
          if (e.altKey) {
            const pickedMat = wallMaterialOverrides[winner.wallId] || defaultWallMaterial;
            setActiveBrushMaterial(pickedMat);
            setDefaultWallMaterial(pickedMat);
            setStatusMsg(`Eyedropper: copied wall material "${pickedMat}"`);
            return;
          }
          setSelectedWallId(winner.wallId);
          setSelectedEntity(null);
          setStatusMsg(`Selected wall — pick type/shape/material below, or click Forge`);
          return;
        }

        setSelectedEntity(null);
        setSelectedWallId(null);
        return;
      }

      if (currentTool === 'paint_material') {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const activeMatId = activeBrushMaterialRef.current;
        const tab = materialTabRef.current;

        if (tab === 'pillar' && propsGroupRef.current && isLayerInteractive(mapLayersRef.current, 'objects')) {
          const propHits = raycaster.intersectObjects(propsGroupRef.current.children, true);
          const pillarHit = propHits.find((h) => h.object.userData?.propType === 'pillar');
          if (pillarHit) {
            pushBuilderUndo();
            const propId = pillarHit.object.userData.propId;
            setPropsList((prev) =>
              prev.map((p) => (p.id === propId ? { ...p, materialId: activeMatId } : p))
            );
            setStatusMsg(`Styled pillar → ${activeMatId}`);
            return;
          }
        }

        if ((tab === 'wall' || tab === 'door') && wallsGroupRef.current && isLayerInteractive(mapLayersRef.current, 'walls')) {
          const wallHits = raycaster.intersectObjects(wallsGroupRef.current.children, true);
          const targetHit = wallHits.find((h) =>
            tab === 'door' ? h.object.userData?.isDoor : h.object.userData?.wallId && !h.object.userData?.isDoor
          );
          if (targetHit) {
            pushBuilderUndo();
            const wallId = targetHit.object.userData.wallId;
            setWallMaterialOverrides((prev) => ({ ...prev, [wallId]: activeMatId }));
            setStatusMsg(`Styled ${tab} segment → ${activeMatId}`);
            return;
          }
        }
        setStatusMsg(`Click directly on a 3D ${tab} to restyle it.`);
        return;
      }

      if (currentTool === 'paint_tile' || currentTool === 'erase_tile') {
        pushBuilderUndo();
        setIsPointerPainting(true);
        const hit = getGroundHit(e.clientX, e.clientY);
        if (hit) applyTileBrush(hit.gx, hit.gz, currentTool === 'erase_tile');
        return;
      }

      const mappedPropType = SANDBOX_PROP_TOOL_MAP[currentTool];
      if (mappedPropType || currentTool === 'remove_prop') {
        const hit = getGroundHit(e.clientX, e.clientY);
        if (!hit) return;
        pushBuilderUndo();

        if (currentTool === 'remove_prop') {
          setPropsList((prev) => prev.filter((p) => !(p.gx === hit.gx && p.gz === hit.gz)));
          setStatusMsg(`Removed prop at (${hit.gx}, ${hit.gz})`);
          return;
        }

        const propType: PropType = mappedPropType!;

        setPropsList((prev) => [
          ...prev.filter((p) => !(p.gx === hit.gx && p.gz === hit.gz)),
          {
            id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type: propType,
            gx: hit.gx,
            gz: hit.gz,
          },
        ]);
        setStatusMsg(`Placed ${propType} at (${hit.gx}, ${hit.gz})`);
        return;
      }

      if (currentTool === 'move_mini') {
        const activeId = selectedMiniIdRef.current;
        if (!activeId) {
          setStatusMsg('Select a mini from the sidebar first, then click a floor tile.');
          return;
        }
        const hit = getGroundHit(e.clientX, e.clientY);
        if (!hit) return;

        const mini = minisRef.current.find((m) => m.id === activeId);
        if (mini) {
          const dims = gridDimsRef.current;
          const wx = hit.gx - dims.gridW / 2 + 0.5;
          const wz = hit.gz - dims.gridH / 2 + 0.5;
          const wy = terrainHandleRef.current?.getHeightAt(wx, wz) ?? 0;
          mini.group.position.set(wx, wy, wz);
          mini.gridX = wx;
          mini.gridZ = wz;
          setStatusMsg(`Moved ${mini.name} to tile (${hit.gx}, ${hit.gz})`);
        }
        return;
      }

      // Drawing tools
      const hit = getGroundHit(e.clientX, e.clientY);
      if (!hit) return;

      const start = drawStartRef.current;
      if (!start) {
        setDrawStartPx(hit.px);
        if (previewLineRef.current) {
          const pos = previewLineRef.current.geometry.attributes.position as THREE.BufferAttribute;
          pos.setXYZ(0, hit.world.x, 0.12, hit.world.z);
          pos.setXYZ(1, hit.world.x, 0.12, hit.world.z);
          pos.needsUpdate = true;
          previewLineRef.current.visible = true;
        }
        setStatusMsg('Click second point to finish segment (Esc to cancel)');
      } else {
        const wallType: WallType =
          currentTool === 'draw_door'
            ? 'door'
            : currentTool === 'draw_secret_door'
              ? 'secret_door'
              : currentTool === 'draw_window'
                ? 'window'
                : 'normal';

        const newWall: WallSegment = {
          id: `w3d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          p1: start,
          p2: hit.px,
          wallType,
          doorState: wallType === 'door' || wallType === 'secret_door' ? 'closed' : undefined,
        };

        pushBuilderUndo();
        setManualWalls((prev) => [...prev, newWall]);
        setDrawStartPx(null);
        if (previewLineRef.current) previewLineRef.current.visible = false;
        setStatusMsg(`Added 3D ${wallType} segment`);
      }
    },
    [applyTileBrush, getGroundHit, activeBlueprint, playMode, handleRpgCanvasClick, pushBuilderUndo]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // 0. Blank Test Zone: live drag-to-walk destination preview from hero
      if (testZoneModeRef.current && testZonePointerRef.current?.mode === 'drag_hero') {
        const hit = getGroundHit(e.clientX, e.clientY);
        const heroMini = minisRef.current.find((m) => m.id === 'showcase_hero');
        if (hit && heroMini) {
          const clampedX = Math.max(-TEST_ZONE_GRID_SIZE / 2 + 0.5, Math.min(TEST_ZONE_GRID_SIZE / 2 - 0.5, hit.rawWorld.x));
          const clampedZ = Math.max(-TEST_ZONE_GRID_SIZE / 2 + 0.5, Math.min(TEST_ZONE_GRID_SIZE / 2 - 0.5, hit.rawWorld.z));
          testZonePointerRef.current.destX = clampedX;
          testZonePointerRef.current.destZ = clampedZ;
          if (previewLineRef.current) {
            const pos = previewLineRef.current.geometry.attributes.position as THREE.BufferAttribute;
            pos.setXYZ(0, heroMini.group.position.x, 0.12, heroMini.group.position.z);
            pos.setXYZ(1, clampedX, 0.12, clampedZ);
            pos.needsUpdate = true;
            previewLineRef.current.visible = true;
          }
          selectionRingRef.current?.update({ visible: true, worldX: clampedX, worldZ: clampedZ, scale: 1.0 });
        }
        return;
      }

      // 1. Live Drag-to-Move for selected 3D Prop or Miniature in Builder Mode
      if (draggingEntityRef.current && workspaceModeRef.current === 'builder') {
        const hit = getGroundHit(e.clientX, e.clientY);
        if (!hit) return;
        const drag = draggingEntityRef.current;
        if (drag.kind === 'prop') {
          if (!drag.snapshotPushed) {
            pushBuilderUndo();
            drag.snapshotPushed = true;
          }
          setPropsList((prev) =>
            prev.map((p) => (p.id === drag.id && (p.gx !== hit.gx || p.gz !== hit.gz) ? { ...p, gx: hit.gx, gz: hit.gz } : p))
          );
        } else {
          const mini = minisRef.current.find((m) => m.id === drag.id);
          if (mini) {
            const dims = gridDimsRef.current;
            const wx = hit.gx - dims.gridW / 2 + 0.5;
            const wz = hit.gz - dims.gridH / 2 + 0.5;
            mini.group.position.set(wx, 0, wz);
            mini.gridX = hit.gx;
            mini.gridZ = hit.gz;
            selectionRingRef.current?.update({ visible: true, worldX: wx, worldZ: wz, scale: Math.max(1, mini.group.scale.x) });
          }
        }
        return;
      }

      // 2. Live 3D Ghost Placement Cursor when an asset is armed in Builder Mode
      if (workspaceModeRef.current === 'builder' && armedDbAssetRef.current) {
        const armed = armedDbAssetRef.current;
        if (armed.payload.kind === 'prop' || armed.payload.kind === 'token_mini' || armed.payload.kind === 'vfx_spell' || armed.payload.kind === 'env_effect') {
          const hit = getGroundHit(e.clientX, e.clientY);
          if (hit) {
            const dims = gridDimsRef.current;
            const wx = hit.gx - dims.gridW / 2 + 0.5;
            const wz = hit.gz - dims.gridH / 2 + 0.5;
            const fp =
              armed.payload.kind === 'prop'
                ? armed.payload.footprintSquares || 1
                : armed.payload.kind === 'vfx_spell'
                  ? Math.max(1.2, (armed.payload.defaultSizeFt || 15) / 5)
                  : 1;
            const colorHex =
              armed.payload.kind === 'token_mini'
                ? 0x10b981
                : armed.payload.kind === 'vfx_spell'
                  ? 0xf97316
                  : 0x38bdf8;
            placementGhostRef.current?.update({
              visible: true,
              worldX: wx,
              worldZ: wz,
              rotationY: placementRotationYRef.current,
              footprintSquares: fp,
              colorHex,
            });
          }
        }
      }

      if (isPaintingRef.current) {
        const currentTool = toolRef.current;
        if (currentTool === 'paint_tile' || currentTool === 'erase_tile') {
          const hit = getGroundHit(e.clientX, e.clientY);
          if (hit) applyTileBrush(hit.gx, hit.gz, currentTool === 'erase_tile');
        }
        return;
      }
      if (!drawStartRef.current || !previewLineRef.current) return;
      const hit = getGroundHit(e.clientX, e.clientY);
      if (!hit) return;
      const pos = previewLineRef.current.geometry.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(1, hit.world.x, 0.12, hit.world.z);
      pos.needsUpdate = true;
    },
    [applyTileBrush, getGroundHit]
  );

  const handlePointerUp = useCallback((e?: React.PointerEvent<HTMLDivElement>) => {
    setIsPointerPainting(false);
    if (testZonePointerRef.current) {
      const tz = testZonePointerRef.current;
      testZonePointerRef.current = null;
      if (tz.mode === 'drag_hero') {
        if (previewLineRef.current) previewLineRef.current.visible = false;
        if (controlsRef.current) controlsRef.current.enabled = true;
      }
      const movedPx = e
        ? Math.hypot(e.clientX - tz.startClientX, e.clientY - tz.startClientY)
        : 0;
      const shouldWalk =
        tz.mode === 'drag_hero' || (tz.mode === 'click_floor' && movedPx < 6);
      if (shouldWalk && testZoneModeRef.current) {
        const heroMini = minisRef.current.find((m) => m.id === 'showcase_hero');
        const kin = kinematicsRef.current;
        if (heroMini && kin) {
          const clampedX = Math.max(-TEST_ZONE_GRID_SIZE / 2 + 0.5, Math.min(TEST_ZONE_GRID_SIZE / 2 - 0.5, tz.destX));
          const clampedZ = Math.max(-TEST_ZONE_GRID_SIZE / 2 + 0.5, Math.min(TEST_ZONE_GRID_SIZE / 2 - 0.5, tz.destZ));
          const distSq = Math.hypot(
            clampedX - heroMini.group.position.x,
            clampedZ - heroMini.group.position.z
          );
          if (distSq > 0.18) {
            const distFt = Math.round(distSq * 5);
            selectionRingRef.current?.update({ visible: true, worldX: clampedX, worldZ: clampedZ, scale: 1.0 });
            setStatusMsg(`${heroMini.name} walking ${distFt} ft...`);
            kin.startWalk(heroMini, [{ x: clampedX, y: 0, z: clampedZ }], {
              speed: 3.4,
              onStep: () => soundEngineRef.current?.playFootstep(),
              onComplete: () => {
                selectionRingRef.current?.update({ visible: false, worldX: clampedX, worldZ: clampedZ, scale: 1.0 });
                setStatusMsg(`${heroMini.name} arrived (${distFt} ft) — click anywhere or drag hero to walk again`);
              },
            });
          } else {
            selectionRingRef.current?.update({ visible: false, worldX: clampedX, worldZ: clampedZ, scale: 1.0 });
          }
        }
      }
    }
    if (draggingEntityRef.current) {
      draggingEntityRef.current = null;
      if (controlsRef.current) controlsRef.current.enabled = true;
    }
  }, []);

  const handleStlFiles = useCallback(async (files: FileList | File[]) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const palette = ['#f59e0b', '#38bdf8', '#ef4444', '#10b981', '#a855f7'];
    for (const file of Array.from(files)) {
      const lowerName = file.name.toLowerCase();
      const isStl = lowerName.endsWith('.stl');
      const isGlb = lowerName.endsWith('.glb') || lowerName.endsWith('.gltf');
      if (!isStl && !isGlb) continue;

      const buf = await file.arrayBuffer();
      const idx = minisRef.current.length;
      const color = palette[idx % palette.length];
      const offset = (idx % 5) - 2;
      const cleanName = file.name.replace(/\.(stl|glb|gltf)$/i, '');
      const buildOpts = {
        id: `mini_${Date.now()}_${idx}`,
        name: cleanName,
        sizeSquares: 1,
        color,
        gridX: offset + 0.5,
        gridZ: 0.5,
      };
      const mini = isGlb
        ? await buildMiniFromGlbBuffer(buf, buildOpts)
        : buildMiniFromStlBuffer(buf, buildOpts);

      scene.add(mini.group);
      minisRef.current.push(mini);
      setMinisList((prev) => [...prev, { id: mini.id, name: mini.name, color: mini.color }]);
      setSelectedMiniId(mini.id);
      setTool('move_mini');
      setStatusMsg(`Loaded ${mini.name} (${isGlb ? 'GLB' : 'STL'})! Click any 3D floor tile to place it.`);
    }
  }, []);

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0, 17, 15);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  };

  const handleOpenScenePicker = async () => {
    setScenePickerOpen(true);
    if (campaigns.length > 0) return;
    if (!loadCampaigns) {
      setStatusMsg('Standalone 3D Sandbox mode — connect a host campaign loader to import MistWalker scenes.');
      return;
    }
    setLoadingCampaigns(true);
    try {
      const list = await loadCampaigns();
      setCampaigns(list);
    } catch (err) {
      console.error('[3D Builder] Failed to load MistWalker campaigns:', err);
      setStatusMsg('Could not fetch campaigns — check connection.');
    } finally {
      setLoadingCampaigns(false);
    }
  };

  const handleImportMistWalkerScene = (scene: Scene) => {
    const converted = convertMistWalkerSceneTo3D(scene);
    setGridDims({
      gridW: converted.gridW,
      gridH: converted.gridH,
      cellPx: converted.cellPx,
      exactMapW: converted.exactMapW,
      exactMapH: converted.exactMapH,
      hasExplicitDims: converted.hasExplicitDims,
      gridOffsetX: converted.gridOffsetX,
      gridOffsetY: converted.gridOffsetY,
    });
    setTiles(converted.tiles);
    setManualWalls(converted.walls);
    setPropsList(converted.props);
    setWallMaterialOverrides({});
    importedZonesRef.current = scene.roomAnnotations || [];
    loadedMapImageRef.current = null;
    autoStyledForSceneRef.current = false;
    setAutoWallEnabled(false); // Use the scene's exact pre-drawn walls/doors/secrets!
    setWallStyle('stone');
    setSceneTitle(converted.title);
    setSceneMapUrl(converted.mapUrl || null);
    setFloorMode(converted.mapUrl ? 'map_relief' : 'tiles');
    setScenePickerOpen(false);
    setStatusMsg(
      `Imported "${converted.title}" (${converted.walls.length} walls/doors, ${converted.mapUrl ? 'Map + 3D Relief' : `${converted.tiles.size} zone tiles`})`
    );
  };

  const handleGenerateAiWallTiles = async () => {
    const targetMatId =
      materialTab === 'wall' ? activeBrushMaterial : defaultWallMaterial;
    const matDef = getMaterialDef(targetMatId);
    setAiGeneratingTiles(true);
    setStatusMsg(`AI rendering 3 distinct "${matDef.label}" wall tiles from map...`);

    try {
      let mapPreviewBase64: string | undefined;
      const img = loadedMapImageRef.current;
      if (img && img.width > 0 && img.height > 0) {
        try {
          const c = document.createElement('canvas');
          c.width = 384;
          c.height = 384;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 384, 384);
            mapPreviewBase64 = c.toDataURL('image/jpeg', 0.8);
          }
        } catch {
          mapPreviewBase64 = undefined;
        }
      }

      const res = await fetch(`${apiBase}/generate-wall-tiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneTitle,
          materialId: targetMatId,
          materialLabel: matDef.label,
          mapPreviewBase64,
        }),
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.variants) && data.variants.length > 0) {
        registerAiWallVariants(targetMatId, data.variants);
        setMaterialVersion((v) => v + 1);
        setStatusMsg(
          data.cached
            ? `Loaded cached 3× "${matDef.label}" wall tile variants!`
            : data.source === 'polyhaven-cc0'
              ? `Loaded 3× Poly Haven CC0 "${matDef.label}" wall textures!`
              : `AI rendered 3× "${matDef.label}" wall tile variants!`
        );
      } else {
        setStatusMsg(data?.error || 'AI wall generation unavailable — using 3 procedural variants.');
      }
    } catch (err) {
      console.warn('[3D Builder] AI wall tile generation error:', err);
      setStatusMsg('AI wall generation failed — using 3 procedural variants.');
    } finally {
      setAiGeneratingTiles(false);
    }
  };

  const selectedHeroProfile = useMemo(
    () => HERO_KIT_PROFILES.find((h) => h.id === selectedHeroId) || HERO_KIT_PROFILES[0],
    [selectedHeroId]
  );

  const handleSpawnHeroShowcase = useCallback(async () => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove previous showcase minis if present
    const remaining: LoadedMini[] = [];
    for (const m of minisRef.current) {
      if (m.id === 'showcase_hero' || m.id === 'showcase_target') {
        scene.remove(m.group);
        m.dispose();
      } else {
        remaining.push(m);
      }
    }
    minisRef.current = remaining;

    const hero = selectedHeroProfile;
    const heroModel = resolveModel3DForToken({ name: hero.shortName });
    const targetModel = resolveModel3DForToken({ name: 'gargoyle' });

    const heroMini = await loadMiniForToken(heroModel, undefined, {
      id: 'showcase_hero',
      name: hero.shortName,
      sizeSquares: 1,
      color: hero.accentColor,
      gridX: -2.2,
      gridZ: 0.5,
    });
    heroMini.group.rotation.y = Math.PI / 2;

    const targetMini = await loadMiniForToken(targetModel, undefined, {
      id: 'showcase_target',
      name: 'Gargoyle Sentinel',
      sizeSquares: 1,
      color: '#ef4444',
      gridX: 2.2,
      gridZ: 0.5,
    });
    targetMini.group.rotation.y = -Math.PI / 2;

    const relief = terrainHandleRef.current;
    if (relief) {
      heroMini.group.position.y = relief.getHeightAt(heroMini.gridX, heroMini.gridZ);
      targetMini.group.position.y = relief.getHeightAt(targetMini.gridX, targetMini.gridZ);
    }

    scene.add(heroMini.group, targetMini.group);
    minisRef.current.push(heroMini, targetMini);
    setMinisList(minisRef.current.map((m) => ({ id: m.id, name: m.name, color: m.color })));
    setStatusMsg(`Spawned ${hero.name} vs. Gargoyle Sentinel — click any spell or attack to preview in 3D!`);
  }, [selectedHeroProfile]);

  const handleTriggerHeroVfx = useCallback(
    (recipeId: string, label: string) => {
      const engine = vfxEngineRef.current;
      if (!engine) return;
      engine.setSandboxAudioEnabled(vfxSoundOn);

      const recipe = getVfxRecipeById(recipeId);
      if (!recipe) return;

      const casterMini =
        minisRef.current.find((m) => m.id === 'showcase_hero') ||
        minisRef.current[0] ||
        null;
      const targetMini =
        minisRef.current.find((m) => m.id === 'showcase_target') ||
        minisRef.current[1] ||
        null;

      const origin = casterMini
        ? casterMini.group.position.clone()
        : new THREE.Vector3(-2.2, 0, 0.5);
      const isSelfCentered =
        recipe.archetype === 'fresnel_dome' && recipe.defaultSizeFt <= 10 ||
        recipe.archetype === 'orbiting_construct' ||
        recipe.archetype === 'rising_heal_aura' ||
        recipe.id === 'invisibility';
      const target = isSelfCentered
        ? origin.clone()
        : targetMini
        ? targetMini.group.position.clone()
        : new THREE.Vector3(2.2, 0, 0.5);

      engine.play({
        id: `sandbox_vfx_${recipe.id}_${recipe.isPersistent ? 'persist' : Date.now()}`,
        recipe,
        origin,
        target,
        sizeFt: recipe.defaultSizeFt,
        isPersistent: recipe.isPersistent,
        casterMini,
        targetMini: isSelfCentered ? null : targetMini,
      });

      setStatusMsg(`3D VFX: ${selectedHeroProfile.shortName} → ${label} (${recipe.archetype})`);
    },
    [selectedHeroProfile, vfxSoundOn]
  );

  const handleResetTestZoneCamera = useCallback(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cameraDirectorRef.current?.cancelTransition();
    const distSq = Math.max(2, testZoneDistanceFt / 5);
    const camZ = Math.max(7.5, distSq * 1.35 + 4.5);
    const camY = Math.max(5.5, distSq * 0.75 + 3.2);
    cam.position.set(0, camY, camZ);
    ctrl.target.set(0, 0.75, 0);
    ctrl.update();
  }, [testZoneDistanceFt]);

  const handleSpawnTestZonePair = useCallback(async () => {
    const scene = sceneRef.current;
    if (!scene) return;

    vfxEngineRef.current?.clearAll();
    kinematicsRef.current?.clearAll();

    // Clear all minis so only the clean test pair occupies the stage
    for (const m of minisRef.current) {
      scene.remove(m.group);
      m.dispose();
    }
    minisRef.current = [];

    const hero = selectedHeroProfile;
    const targetPreset =
      TEST_ZONE_TARGETS.find((t) => t.id === testZoneTargetId) || TEST_ZONE_TARGETS[0];

    const halfDistSq = Math.max(0.5, (testZoneDistanceFt / 5) * 0.5);
    const heroModel = resolveModel3DForToken({ name: hero.shortName });
    const targetModel = resolveModel3DForToken({ name: targetPreset.queryName });

    const [heroMini, targetMini] = await Promise.all([
      loadMiniForToken(heroModel, undefined, {
        id: 'showcase_hero',
        name: hero.shortName,
        sizeSquares: 1,
        color: hero.accentColor,
        gridX: -halfDistSq,
        gridZ: 0,
      }),
      loadMiniForToken(targetModel, undefined, {
        id: 'showcase_target',
        name: targetPreset.label,
        sizeSquares: targetPreset.sizeSquares ?? 1,
        color: targetPreset.color,
        gridX: halfDistSq,
        gridZ: 0,
      }),
    ]);

    heroMini.group.position.set(-halfDistSq, 0, 0);
    heroMini.group.rotation.set(0, Math.PI / 2, 0);
    heroMini.playAnimation?.('idle', { loop: true });
    targetMini.group.position.set(halfDistSq, 0, 0);
    targetMini.group.rotation.set(0, -Math.PI / 2, 0);
    targetMini.playAnimation?.('idle', { loop: true });

    scene.add(heroMini.group, targetMini.group);
    minisRef.current = [heroMini, targetMini];
    testZoneStageRef.current?.setRangeCenter(halfDistSq, 0);
    setMinisList(minisRef.current.map((m) => ({ id: m.id, name: m.name, color: m.color })));
    setStatusMsg(
      `Test Zone: ${hero.shortName} vs. ${targetPreset.label} (${testZoneDistanceFt} ft) — click floor or drag hero to walk`
    );
  }, [selectedHeroProfile, testZoneTargetId, testZoneDistanceFt]);

  const handleEnterTestZone = useCallback(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('preset', TEST_ZONE_PRESET_ID);
      window.history.replaceState(null, '', url.toString());
    }
    vfxEngineRef.current?.clearAll();
    kinematicsRef.current?.clearAll();
    setActiveBlueprint(null);
    setRpgCombatants([]);
    setInCombat(false);
    setRpgFogEnabled(false);
    setPlayMode('live_dm');
    setViewPerspective('dm');
    setPrototypeV2Enabled(true);
    setProtoFrameStyle('world');
    setTiles(new Map());
    setManualWalls([]);
    setWallMaterialOverrides({});
    setAutoWallEnabled(false);
    setPropsList([]);
    setPlatforms([]);
    setSceneMapUrl(null);
    setFloorMode('tiles');
    setWaterMode('off');
    setGridDims({
      gridW: TEST_ZONE_GRID_SIZE,
      gridH: TEST_ZONE_GRID_SIZE,
      cellPx: DEFAULT_CELL_PX,
      exactMapW: TEST_ZONE_GRID_SIZE * DEFAULT_CELL_PX,
      exactMapH: TEST_ZONE_GRID_SIZE * DEFAULT_CELL_PX,
      hasExplicitDims: true,
      gridOffsetX: 0,
      gridOffsetY: 0,
    });
    setSceneTitle('Blank Test Zone (Animations & Spells)');
    setTool('orbit');
    setShowGrid(true);
    setTestZoneMode(true);
    setStatusMsg('Blank Test Zone ready — zero map variables active.');
  }, []);

  // Auto-spawn Caster + Target pair when entering Blank Test Zone or changing actor selection
  useEffect(() => {
    if (!testZoneMode) return;
    void handleSpawnTestZonePair();
  }, [testZoneMode, selectedHeroId, testZoneTargetId]);

  // Reframe camera cleanly when entering Blank Test Zone
  useEffect(() => {
    if (!testZoneMode) return;
    handleResetTestZoneCamera();
  }, [testZoneMode]);

  // Live-update spacing between Caster & Target without reloading 3D models
  useEffect(() => {
    if (!testZoneMode) return;
    const halfDistSq = Math.max(0.5, (testZoneDistanceFt / 5) * 0.5);
    const caster = minisRef.current.find((m) => m.id === 'showcase_hero');
    const target = minisRef.current.find((m) => m.id === 'showcase_target');
    if (caster) {
      vfxEngineRef.current?.miniAnimator.cancelMini(caster.id);
      caster.group.position.set(-halfDistSq, 0, 0);
      caster.group.rotation.set(0, Math.PI / 2, 0);
      caster.gridX = -halfDistSq;
      caster.gridZ = 0;
    }
    if (target) {
      vfxEngineRef.current?.miniAnimator.cancelMini(target.id);
      target.group.position.set(halfDistSq, 0, 0);
      target.group.rotation.set(0, -Math.PI / 2, 0);
      target.gridX = halfDistSq;
      target.gridZ = 0;
    }
    testZoneStageRef.current?.setRangeCenter(halfDistSq, 0);
  }, [testZoneMode, testZoneDistanceFt]);

  const handleTriggerTestZoneVfx = useCallback(
    (recipeId: string, label: string, outcome: CombatHitOutcome) => {
      const engine = vfxEngineRef.current;
      if (!engine) return;
      engine.setSandboxAudioEnabled(vfxSoundOn);

      const recipe = getVfxRecipeById(recipeId);
      if (!recipe) return;

      const casterMini =
        minisRef.current.find((m) => m.id === 'showcase_hero') || minisRef.current[0] || null;
      const targetMini =
        minisRef.current.find((m) => m.id === 'showcase_target') || minisRef.current[1] || null;

      const halfDistSq = Math.max(0.5, (testZoneDistanceFt / 5) * 0.5);
      const origin = casterMini
        ? casterMini.group.position.clone()
        : new THREE.Vector3(-halfDistSq, 0, 0);
      const isSelfCentered =
        (recipe.archetype === 'fresnel_dome' && recipe.defaultSizeFt <= 10) ||
        recipe.archetype === 'orbiting_construct' ||
        recipe.archetype === 'rising_heal_aura' ||
        recipe.id === 'invisibility';
      const target = isSelfCentered
        ? origin.clone()
        : targetMini
          ? targetMini.group.position.clone()
          : new THREE.Vector3(halfDistSq, 0, 0);

      const floatingText =
        recipe.archetype === 'rising_heal_aura'
          ? '+18 HP'
          : outcome === 'crit'
            ? 'CRIT! -32'
            : outcome === 'miss'
              ? 'MISS'
              : outcome === 'block'
                ? 'BLOCKED'
                : outcome === 'kill'
                  ? 'SLAIN! -45'
                  : '-16';
      const floatingColor =
        recipe.archetype === 'rising_heal_aura'
          ? '#34d399'
          : outcome === 'crit'
            ? '#fbbf24'
            : outcome === 'miss'
              ? '#94a3b8'
              : outcome === 'block'
                ? '#fde68a'
                : '#f87171';

      engine.play({
        id: `testzone_vfx_${recipe.id}_${recipe.isPersistent ? 'persist' : Date.now()}`,
        recipe,
        origin,
        target,
        sizeFt: recipe.defaultSizeFt,
        isPersistent: recipe.isPersistent,
        casterMini,
        targetMini: isSelfCentered ? null : targetMini,
        outcome: isSelfCentered ? undefined : outcome,
        floatingText,
        floatingColor,
      });

      setStatusMsg(
        `Test VFX: ${selectedHeroProfile.shortName} → ${label} [${recipe.archetype} • ${outcome.toUpperCase()}]`
      );
    },
    [selectedHeroProfile, testZoneDistanceFt, vfxSoundOn]
  );

  const handleTriggerTestZoneCasterAnim = useCallback(
    (kind: MiniChoreographyKind) => {
      const engine = vfxEngineRef.current;
      if (!engine) return;
      const casterMini = minisRef.current.find((m) => m.id === 'showcase_hero');
      const targetMini = minisRef.current.find((m) => m.id === 'showcase_target');
      if (!casterMini) return;
      engine.miniAnimator.triggerCaster(
        casterMini,
        kind,
        targetMini?.group.position,
        selectedHeroProfile.accentColor
      );
      setStatusMsg(`Caster Animation: ${selectedHeroProfile.shortName} → ${kind}`);
    },
    [selectedHeroProfile]
  );

  const handleTriggerTestZoneTargetOutcome = useCallback((outcome: CombatHitOutcome) => {
    const engine = vfxEngineRef.current;
    if (!engine) return;
    const casterMini = minisRef.current.find((m) => m.id === 'showcase_hero');
    const targetMini = minisRef.current.find((m) => m.id === 'showcase_target');
    if (!targetMini) return;
    const fromPos = casterMini
      ? casterMini.group.position.clone()
      : new THREE.Vector3(-2, 0, 0);
    if (outcome === 'kill') {
      kinematicsRef.current?.markDead(targetMini.id);
    }
    engine.miniAnimator.triggerTargetOutcome(targetMini, fromPos, outcome, '#ef4444', 0);
    setStatusMsg(`Target Reaction: ${targetMini.name} → ${outcome}`);
  }, []);

  const handleTriggerTestZoneKinematics = useCallback(
    (action: 'walk_roundtrip' | 'lunge' | 'recoil' | 'hitstop' | 'reset_pose') => {
      const kin = kinematicsRef.current;
      const casterMini = minisRef.current.find((m) => m.id === 'showcase_hero');
      const targetMini = minisRef.current.find((m) => m.id === 'showcase_target');
      if (!kin) return;

      const halfDistSq = Math.max(0.5, (testZoneDistanceFt / 5) * 0.5);

      if (action === 'reset_pose') {
        vfxEngineRef.current?.miniAnimator.cancelMini('showcase_hero');
        vfxEngineRef.current?.miniAnimator.cancelMini('showcase_target');
        kin.clearAll();
        if (casterMini) {
          casterMini.group.position.set(-halfDistSq, 0, 0);
          casterMini.group.rotation.set(0, Math.PI / 2, 0);
          casterMini.group.scale.set(1, 1, 1);
          casterMini.gridX = -halfDistSq;
          casterMini.gridZ = 0;
        }
        if (targetMini) {
          targetMini.group.position.set(halfDistSq, 0, 0);
          targetMini.group.rotation.set(0, -Math.PI / 2, 0);
          targetMini.group.scale.set(1, 1, 1);
          targetMini.gridX = halfDistSq;
          targetMini.gridZ = 0;
        }
        setStatusMsg('Reset Caster & Target pose and revived target.');
        return;
      }

      if (action === 'hitstop') {
        kin.triggerHitstop(0.08);
        vfxEngineRef.current?.miniAnimator.triggerHitstop(0.08);
        setStatusMsg('Triggered 80ms impact hitstop freeze.');
        return;
      }

      if (action === 'walk_roundtrip' && casterMini) {
        const stopX = Math.max(-halfDistSq + 0.5, halfDistSq - 1.1);
        kin.startWalk(
          casterMini,
          [
            { x: stopX, y: 0, z: 0 },
            { x: -halfDistSq, y: 0, z: 0 },
          ],
          {
            speed: 5.5,
            onStep: () => {
              if (vfxSoundOn) soundEngineRef.current?.playFootstep('stone');
            },
            onComplete: () => {
              casterMini.group.rotation.y = Math.PI / 2;
            },
          }
        );
        setStatusMsg(`Kinematics: ${casterMini.name} walk approach & return.`);
        return;
      }

      if (action === 'lunge' && casterMini && targetMini) {
        kin.startAttackLunge(casterMini, targetMini.group.position, () => {
          kin.startHitRecoil(targetMini, casterMini.group.position);
        });
        setStatusMsg(`Kinematics: ${casterMini.name} attack lunge → target recoil.`);
        return;
      }

      if (action === 'recoil' && casterMini && targetMini) {
        kin.startHitRecoil(targetMini, casterMini.group.position);
        setStatusMsg(`Kinematics: ${targetMini.name} knockback recoil.`);
      }
    },
    [testZoneDistanceFt, vfxSoundOn]
  );

  return (
    <div
      className="flex h-screen w-screen bg-zinc-950 text-zinc-100 overflow-hidden select-none"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files?.length) {
          handleStlFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Streamlined 3-Section Left Rail (Scene & Floor • Build Tools • 7-Layer Stack) */}
      {workspaceMode === 'builder' && !testZoneMode && (
        <BuilderLeftRail
          sceneMapUrl={sceneMapUrl}
          floorMode={floorMode}
          onFloorModeChange={setFloorMode}
          reliefScale={reliefScale}
          onReliefScaleChange={setReliefScale}
          selectedCampaignId={testZoneMode ? TEST_ZONE_PRESET_ID : activeBlueprint?.id || ''}
          testZonePresetId={TEST_ZONE_PRESET_ID}
          onSelectCampaign={(id) => {
            if (id === TEST_ZONE_PRESET_ID) {
              handleEnterTestZone();
              return;
            }
            setTestZoneMode(false);
            const bp =
              id === 'sunken-citadel'
                ? createSunkenCitadelBlueprint(DEFAULT_CELL_PX)
                : getCampaignBlueprintById(id, DEFAULT_CELL_PX);
            if (!bp) return;
            setGridDims({
              gridW: bp.gridW,
              gridH: bp.gridH,
              cellPx: bp.cellPx,
              exactMapW: bp.gridW * bp.cellPx,
              exactMapH: bp.gridH * bp.cellPx,
              hasExplicitDims: true,
              gridOffsetX: 0,
              gridOffsetY: 0,
            });
            autoStyledForSceneRef.current = true;
            setTiles(new Map());
            setManualWalls(bp.walls);
            setWallMaterialOverrides({});
            setAutoWallEnabled(false);
            setWallStyle('stone');
            setSceneMapUrl(bp.mapUrl);
            setFloorMode('map_relief');
            setReliefScale(bp.reliefScale);
            setWaterMode(bp.waterMode);
            setWaterLevel(bp.waterLevel);
            setProtoBiome(bp.biomeId || inferBiomeFromScene(bp.title, bp.mapUrl));
            setSceneTitle(bp.title);
            setPropsList(bp.props);
            setPlatforms(bp.platforms);
            setActiveBlueprint(bp);
            resetRpgBlueprint(bp);
            soundEngineRef.current?.playLootChime();
            setStatusMsg(
              `Loaded ${bp.title} (${bp.gridW}×${bp.gridH} • ${bp.zones.length} Zones • ${bp.walls.length} walls/doors • ${bp.combatants.length} 3D minis)`
            );
          }}
          onOpenScenePicker={handleOpenScenePicker}
          onGenDungeon={() => {
            pushBuilderUndo();
            setGridDims({
              gridW: DEFAULT_GRID_W,
              gridH: DEFAULT_GRID_H,
              cellPx: DEFAULT_CELL_PX,
              exactMapW: DEFAULT_GRID_W * DEFAULT_CELL_PX,
              exactMapH: DEFAULT_GRID_H * DEFAULT_CELL_PX,
              hasExplicitDims: true,
              gridOffsetX: 0,
              gridOffsetY: 0,
            });
            const { tiles: nextTiles, doors } = generateRotDungeon(DEFAULT_GRID_W, DEFAULT_GRID_H, DEFAULT_CELL_PX);
            setTiles(nextTiles);
            setManualWalls(doors);
            setAutoWallEnabled(true);
            setWallStyle('stone');
            setSceneMapUrl(null);
            setFloorMode('tiles');
            setSceneTitle('Generated 3D Dungeon');
            const autoTorches: DungeonProp[] = [];
            let count = 0;
            for (const [k, m] of nextTiles.entries()) {
              if (m === 'crypt' && count < 4 && Math.random() < 0.08) {
                const { gx, gz } = parseTileKey(k);
                autoTorches.push({ id: `gt_${count}`, type: 'torch', gx, gz });
                count++;
              }
            }
            setPropsList(autoTorches);
            setStatusMsg(`Generated 3D Dungeon (${nextTiles.size} tiles, ${doors.length} doors)`);
          }}
          onGenCavern={() => {
            pushBuilderUndo();
            setGridDims({
              gridW: DEFAULT_GRID_W,
              gridH: DEFAULT_GRID_H,
              cellPx: DEFAULT_CELL_PX,
              exactMapW: DEFAULT_GRID_W * DEFAULT_CELL_PX,
              exactMapH: DEFAULT_GRID_H * DEFAULT_CELL_PX,
              hasExplicitDims: true,
              gridOffsetX: 0,
              gridOffsetY: 0,
            });
            const nextTiles = generateRotCavern(DEFAULT_GRID_W, DEFAULT_GRID_H);
            setTiles(nextTiles);
            setManualWalls([]);
            setAutoWallEnabled(true);
            setWallStyle('cavern');
            setSceneMapUrl(null);
            setFloorMode('tiles');
            setSceneTitle('Generated 3D Cavern');
            setPropsList([]);
            setStatusMsg(`Generated 3D Cavern (${nextTiles.size} tiles)`);
          }}
          onResetStarter={() => {
            pushBuilderUndo();
            setGridDims({
              gridW: DEFAULT_GRID_W,
              gridH: DEFAULT_GRID_H,
              cellPx: DEFAULT_CELL_PX,
              exactMapW: DEFAULT_GRID_W * DEFAULT_CELL_PX,
              exactMapH: DEFAULT_GRID_H * DEFAULT_CELL_PX,
              hasExplicitDims: true,
              gridOffsetX: 0,
              gridOffsetY: 0,
            });
            setTiles(createStarterDungeonTiles());
            setWallStyle('stone');
            setSceneMapUrl(null);
            setFloorMode('tiles');
            setSceneTitle('Pure 3D Dungeon');
            setPropsList(STARTER_PROPS);
            setStatusMsg('Loaded starter 3D multi-room dungeon');
          }}
          onClearAll={() => {
            pushBuilderUndo();
            setTiles(new Map());
            setManualWalls([]);
            setPropsList([]);
            setStatusMsg('Cleared board — select Paint Floor to build from scratch!');
          }}
          tool={tool}
          onSelectTool={(t) => setTool(t as SandboxTool)}
          wallCount={allWalls.length}
          tileCount={tiles.size}
          autoWallEnabled={autoWallEnabled}
          onAutoWallChange={setAutoWallEnabled}
          snapToGrid={snapToGrid}
          onSnapToGridChange={setSnapToGrid}
          brushSize={brushSize}
          onBrushSizeChange={setBrushSize}
          activeTileMat={activeTileMat}
          onSelectTileMat={setActiveTileMat}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          wallFadeEnabled={wallFadeEnabled}
          onWallFadeChange={setWallFadeEnabled}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid((g) => !g)}
          onResetCamera={resetCamera}
          mapLayers={mapLayers}
          onMapLayersChange={setMapLayers}
          onOpenAssetCategory={(cat) => {
            setAssetDbCategory(cat);
            setAssetDockOpen(true);
            setRightDockTab('add');
          }}
        />
      )}

      {/* 3D Viewport */}
      <main className="relative flex-1 min-w-0 h-full overflow-hidden">
        <div
          ref={mountRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onContextMenu={handleViewportContextMenu}
          className="w-full h-full overflow-hidden cursor-crosshair"
        />

        {/* SINGLE CLEAN NON-OVERLAPPING TOP HEADER BAR (Builder Mode) */}
        {workspaceMode === 'builder' && !testZoneMode && (
          <>
            <BuilderTopBar
              canUndo={builderHistory.canUndo}
              canRedo={builderHistory.canRedo}
              undoCount={builderHistory.undoCount}
              onUndo={handleBuilderUndo}
              onRedo={handleBuilderRedo}
              onSaveMap={() => {
                void handleSaveCurrentFile();
              }}
              justSaved={justSaved}
              onLoadMapFile={(file) => {
                const reader = new FileReader();
                reader.onload = () => {
                  const parsed = parseBuilderMapJson(String(reader.result || ''));
                  if (parsed) applyLoadedBuilderMap(parsed);
                  else setStatusMsg('Invalid .mw3d.json file.');
                };
                reader.readAsText(file);
              }}
              onToggleHelp={() => setControlsHelpOpen((v) => !v)}
              workspaceMode={workspaceMode}
              onSwitchMode={switchWorkspaceMode}
              showRestoreMapFloor={Boolean(sceneMapUrl && floorMode !== 'map_relief')}
              onRestoreMapFloor={() => {
                setFloorMode('map_relief');
                setStatusMsg('Restored 2D Battlemap Floor layer');
              }}
              cameraPreset={cameraPreset}
              onSelectCameraPreset={(preset) => {
                setCameraPreset(preset);
                if (controlsRef.current) {
                  cameraDirectorRef.current?.setPreset(
                    preset,
                    controlsRef.current,
                    Math.max(gridW, gridH)
                  );
                }
              }}
              onFitMap={handleFitMapCamera}
              audioMuted={audioMuted}
              onToggleAudioMuted={() => {
                const next = !audioMuted;
                setAudioMuted(next);
                if (!next) soundEngineRef.current?.unlock();
              }}
              assetDockOpen={assetDockOpen}
              onOpenAssetDock={() => setAssetDockOpen(true)}
              savedDraftOffer={savedDraftOffer}
              onRestoreDraft={applyLoadedBuilderMap}
              onDismissDraft={() => setSavedDraftOffer(null)}
            />
            {controlsHelpOpen && (
              <div className="pointer-events-auto absolute top-14 left-3 z-40 w-64 p-3 rounded-xl bg-zinc-950/95 border border-zinc-700/80 shadow-2xl backdrop-blur-md text-[11px] text-zinc-200 space-y-1.5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-1">
                  <span className="font-bold text-amber-300">3D Builder Controls</span>
                  <button onClick={() => setControlsHelpOpen(false)} className="text-zinc-400 hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-y-1 text-[10px]">
                  <span className="text-zinc-400">Right-Drag</span><span>Orbit Camera</span>
                  <span className="text-zinc-400">Scroll Wheel</span><span>Zoom In / Out</span>
                  <span className="text-zinc-400">Left-Click Wall</span><span>Pick Type / Rocky Crag</span>
                  <span className="text-zinc-400">Left-Drag Object</span><span>Move on Floor</span>
                  <span className="text-zinc-400">Right-Click Object</span><span>Rotate / Scale / Delete</span>
                  <span className="text-zinc-400">R / Shift+R</span><span>Rotate ±45°</span>
                  <span className="text-zinc-400">Delete</span><span>Remove Selected</span>
                  <span className="text-zinc-400">Ctrl+D</span><span>Duplicate Object</span>
                  <span className="text-zinc-400">Ctrl+Z / Ctrl+Y</span><span>Undo / Redo</span>
                  <span className="text-zinc-400">Esc</span><span>Clear Selection</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Compact Bottom-Left Status Pill in Builder Mode (never overlaps top controls) */}
        {workspaceMode === 'builder' && !testZoneMode && (
          <div className="pointer-events-none absolute bottom-2 left-3 z-30 max-w-[360px] truncate px-2.5 py-1 rounded-full bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-400">
            {statusMsg}
          </div>
        )}

        {/* Bottom-Center Selected 3D Wall Type, Shape & Material Picker Bar */}
        {workspaceMode === 'builder' && !testZoneMode && selectedWallId && !selectedEntity && !armedDbAsset && (
          <SelectedWallBar3D
            wall={allWalls.find((w) => w.id === selectedWallId) || null}
            forgedAsset={forgedWalls[selectedWallId] || null}
            activeMaterialId={wallMaterialOverrides[selectedWallId] || defaultWallMaterial}
            onChangeOpeningType={(wallId, wallType) => {
              pushBuilderUndo();
              setAutoWallEnabled(false);
              setManualWalls(
                allWalls.map((w) =>
                  w.id === wallId
                    ? {
                        ...w,
                        wallType,
                        doorState:
                          wallType === 'door' || wallType === 'secret_door'
                            ? w.doorState || 'closed'
                            : undefined,
                      }
                    : w
                )
              );
              if (forgedWalls[wallId]) {
                setForgedWalls((prev) => ({
                  ...prev,
                  [wallId]: sanitizeForgedWallForPersistence({
                    ...prev[wallId],
                    wallCategory:
                      wallType === 'door'
                        ? 'doorway'
                        : wallType === 'secret_door'
                          ? 'secret_door'
                          : wallType === 'window'
                            ? 'window'
                            : wallType === 'terrain'
                              ? 'half_wall'
                              : 'solid',
                  }),
                }));
              }
              setStatusMsg(`Changed wall type -> ${wallType.replace('_', ' ')}`);
            }}
            onChangeSurfaceProfile={(wallId, profile) => {
              pushBuilderUndo();
              const existing = forgedWalls[wallId];
              if (existing) {
                setForgedWalls((prev) => ({
                  ...prev,
                  [wallId]: sanitizeForgedWallForPersistence({
                    ...existing,
                    surfaceProfile: profile,
                    cragIntensity: profile === 'rocky_crag' ? existing.cragIntensity ?? 0.65 : existing.cragIntensity ?? 0.45,
                    thicknessWorld: profile === 'rocky_crag' ? Math.max(0.52, existing.thicknessWorld ?? 0.55) : existing.thicknessWorld ?? 0.34,
                  }),
                }));
              } else if (profile !== 'flat') {
                // Instantly promote standard wall into an organic 3D Rocky Crag / Ruin wall using its active material texture!
                const matId = wallMaterialOverrides[wallId] || defaultWallMaterial;
                const matDef = WALL_MATERIALS.find((m) => m.id === matId);
                const texUrl = matDef?.pbrSet
                  ? `/assets/dungeon3d/pbr/${matDef.pbrSet.id}/diff.jpg`
                  : matDef?.textureUrl || '/assets/dungeon3d/wall_stone.jpg';
                const foundWall = allWalls.find((w) => w.id === wallId);
                const norm = foundWall ? normalizeWallSegment(foundWall) : null;
                setForgedWalls((prev) => ({
                  ...prev,
                  [wallId]: sanitizeForgedWallForPersistence({
                    wallId,
                    renderMode: 'relief',
                    reliefTextureUrl: texUrl,
                    source: 'relief_zero_credit',
                    fallbackTier: 0,
                    fallbackReason: `Sculpted ${profile.replace('_', ' ')} wall`,
                    materialTag: matDef?.label || matId,
                    surfaceProfile: profile,
                    cragIntensity: profile === 'rocky_crag' ? 0.65 : 0.45,
                    heightWorld: 1.9,
                    thicknessWorld: profile === 'rocky_crag' ? 0.55 : 0.34,
                    reliefDepth: 0.18,
                    autoTrimBg: false,
                    cornerCap: true,
                    tilingMode: 'tile',
                    bayLengthWorld: 2.5,
                    geometryAnchor: norm
                      ? { x1: norm.x1, y1: norm.y1, x2: norm.x2, y2: norm.y2 }
                      : undefined,
                    createdAt: Date.now(),
                  }),
                }));
              }
              setStatusMsg(`Set wall shape -> ${profile.replace('_', ' ')}`);
            }}
            onChangeMaterial={(wallId, materialId) => {
              pushBuilderUndo();
              setWallMaterialOverrides((prev) => ({ ...prev, [wallId]: materialId }));
              const matDef = WALL_MATERIALS.find((m) => m.id === materialId);
              if (forgedWalls[wallId] && forgedWalls[wallId].renderMode === 'relief') {
                const texUrl = matDef?.pbrSet
                  ? `/assets/dungeon3d/pbr/${matDef.pbrSet.id}/diff.jpg`
                  : matDef?.textureUrl || '/assets/dungeon3d/wall_stone.jpg';
                setForgedWalls((prev) => ({
                  ...prev,
                  [wallId]: sanitizeForgedWallForPersistence({
                    ...prev[wallId],
                    reliefTextureUrl: texUrl,
                    materialTag: matDef?.label || materialId,
                    autoTrimBg: false,
                  }),
                }));
              }
              setStatusMsg(`Changed wall material -> ${matDef?.label || materialId}`);
            }}
            onToggleDoor={(wallId) => {
              pushBuilderUndo();
              setAutoWallEnabled(false);
              setManualWalls(
                allWalls.map((w) =>
                  w.id === wallId
                    ? { ...w, doorState: w.doorState === 'open' ? 'closed' : 'open' }
                    : w
                )
              );
            }}
            onOpenForgeStudio={(wallId) => {
              setSelectedWallId(wallId);
              setAssetDockOpen(true);
              setRightDockTab('walls');
            }}
            onDeleteWall={(wallId) => {
              pushBuilderUndo();
              setAutoWallEnabled(false);
              setManualWalls(allWalls.filter((w) => w.id !== wallId));
              setSelectedWallId(null);
              setStatusMsg('Deleted 3D wall segment');
            }}
            onClose={() => setSelectedWallId(null)}
          />
        )}

        {/* Bottom-Center Selected 3D Object Transform Gizmo Bar */}
        {workspaceMode === 'builder' && !testZoneMode && selectedEntity && !armedDbAsset && (
          <SelectedEntityBar3D
            label={selectedEntity.label}
            kind={selectedEntity.kind}
            gizmoMode={transformGizmoMode}
            snapEnabled={transformSnap}
            onChangeGizmoMode={setTransformGizmoMode}
            onToggleSnap={() => setTransformSnap((v) => !v)}
            onLayFlat={() => {
              if (selectedEntity.kind === 'prop') {
                pushBuilderUndo();
                setPropsList((prev) =>
                  prev.map((p) => (p.id === selectedEntity.id ? { ...p, rotationX: Math.PI / 2 } : p))
                );
              } else {
                const m = minisRef.current.find((x) => x.id === selectedEntity.id);
                if (m) {
                  m.group.rotation.x = Math.PI / 2;
                  setOutlinerVersion((v) => v + 1);
                }
              }
            }}
            onStandUp={() => {
              if (selectedEntity.kind === 'prop') {
                pushBuilderUndo();
                setPropsList((prev) =>
                  prev.map((p) =>
                    p.id === selectedEntity.id ? { ...p, rotationX: 0, rotationZ: 0 } : p
                  )
                );
              } else {
                const m = minisRef.current.find((x) => x.id === selectedEntity.id);
                if (m) {
                  m.group.rotation.x = 0;
                  m.group.rotation.z = 0;
                  setOutlinerVersion((v) => v + 1);
                }
              }
            }}
            onMirrorX={() => {
              if (selectedEntity.kind !== 'prop') return;
              pushBuilderUndo();
              setPropsList((prev) =>
                prev.map((p) => (p.id === selectedEntity.id ? { ...p, mirrorX: !p.mirrorX } : p))
              );
            }}
            onDropToFloor={handleDropSelectedToFloor}
            onDuplicate={selectedEntity.kind === 'prop' ? handleBuilderDuplicate : undefined}
            onResetTransform={() => {
              if (selectedEntity.kind === 'prop') {
                pushBuilderUndo();
                setPropsList((prev) =>
                  prev.map((p) =>
                    p.id === selectedEntity.id
                      ? {
                          ...p,
                          yOffset: 0,
                          rotationX: 0,
                          rotationY: 0,
                          rotationZ: 0,
                          scale: 1,
                          scaleX: undefined,
                          scaleY: undefined,
                          scaleZ: undefined,
                          mirrorX: false,
                          mirrorZ: false,
                        }
                      : p
                  )
                );
              } else {
                const m = minisRef.current.find((x) => x.id === selectedEntity.id);
                if (m) {
                  pushBuilderUndo();
                  m.group.rotation.set(0, 0, 0);
                  m.group.scale.set(1, 1, 1);
                  m.group.userData = {
                    ...m.group.userData,
                    baseScaleX: 1,
                    baseScaleY: 1,
                    baseScaleZ: 1,
                  };
                  handleDropSelectedToFloor();
                }
              }
            }}
            onDelete={handleBuilderDeleteSelected}
            onClose={() => setSelectedEntity(null)}
          />
        )}

        {/* Floating Toggle Button (only needed if Play Mode switcher isn't rendered) */}

        {/* Persistent Top-Center Mode Switcher in Play Mode (Builder Mode uses the unified header bar above) */}
        {workspaceMode === 'play' && !testZoneMode && (
          <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1 rounded-full bg-zinc-950/92 border border-zinc-700/80 backdrop-blur-md shadow-2xl">
            <button
              onClick={() => switchWorkspaceMode('builder')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition"
            >
              <Hammer className="w-3.5 h-3.5" />
              Builder Mode
            </button>
            <button
              onClick={() => switchWorkspaceMode('play')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500 text-zinc-950 shadow transition"
            >
              <Play className="w-3.5 h-3.5" />
              Play Mode
            </button>
          </div>
        )}

        {/* BG3-Style Autonomous Tactical RPG HUD (Play Mode only) */}
        {workspaceMode === 'play' && activeBlueprint && !testZoneMode && (
          <AutonomousRpgHud
            playMode={playMode}
            onTogglePlayMode={(next) => {
              soundEngineRef.current?.playUiClick();
              setPlayMode(next);
              if (next === 'live_dm') {
                setRpgOutcome('playing');
              }
            }}
            viewPerspective={viewPerspective}
            onToggleViewPerspective={(next) => {
              soundEngineRef.current?.playUiClick();
              setViewPerspective(next);
              if (next === 'player') {
                setRpgFogEnabled(true);
                const lead = rpgCombatants.find((c) => c.team === 'hero' && c.alive);
                if (lead && cameraRef.current && controlsRef.current && cameraDirectorRef.current) {
                  const wx = lead.gx - gridW / 2 + 0.5;
                  const wz = lead.gz - gridH / 2 + 0.5;
                  cameraDirectorRef.current.focusOn(
                    wx,
                    0.5,
                    wz,
                    cameraRef.current,
                    controlsRef.current
                  );
                }
              }
            }}
            dungeonTitle={activeBlueprint.title}
            currentZone={currentRpgZone}
            inCombat={inCombat}
            roundNumber={roundNumber}
            combatants={rpgCombatants}
            activeCombatantId={activeCombatantId}
            heroActionMode={heroActionMode}
            selectedAbilityId={selectedAbilityId}
            onSelectMoveMode={() => {
              setHeroActionMode('move');
              setSelectedAbilityId(null);
            }}
            onSelectAbility={(ab) => {
              soundEngineRef.current?.playUiClick();
              setHeroActionMode('ability');
              setSelectedAbilityId(ab.id);
            }}
            onDash={() => {
              if (!activeHeroUnit) return;
              soundEngineRef.current?.playUiClick();
              setRpgCombatants((prev) =>
                prev.map((c) =>
                  c.id === activeHeroUnit.id
                    ? { ...c, actionUsed: true, remainingMoveFt: c.remainingMoveFt + c.speedFt }
                    : c
                )
              );
              appendLog(`💨 ${activeHeroUnit.name} uses Dash (+${activeHeroUnit.speedFt} ft movement).`);
            }}
            onUsePotion={() => {
              if (!activeHeroUnit || potions <= 0) return;
              const heal = rollDice('2d4+4');
              setPotions((p) => Math.max(0, p - 1));
              setRpgCombatants((prev) =>
                prev.map((c) =>
                  c.id === activeHeroUnit.id
                    ? { ...c, hp: Math.min(c.maxHp, c.hp + heal) }
                    : c
                )
              );
              soundEngineRef.current?.playLootChime();
              appendLog(`🧪 ${activeHeroUnit.name} drinks a Healing Potion (+${heal} HP)!`);
            }}
            onEndTurn={() => {
              soundEngineRef.current?.playUiClick();
              advanceCombatTurn();
            }}
            onRunAiTurnNow={() => {
              const cur = rpgCombatants.find((c) => c.id === activeCombatantId);
              if (cur && cur.team === 'enemy') runMonsterAiTurn(cur);
            }}
            onShortRest={() => {
              if (inCombat) return;
              setRpgCombatants((prev) =>
                prev.map((c) => (c.team === 'hero' && c.alive ? { ...c, hp: c.maxHp } : c))
              );
              soundEngineRef.current?.playLootChime();
              appendLog('⛺ Party takes a Short Rest and recovers to full HP.');
            }}
            onFocusCombatant={(id) => {
              if (!inCombat) {
                const target = rpgCombatants.find((c) => c.id === id);
                if (target?.team === 'hero' && target.alive) setActiveCombatantId(id);
              }
              const mini = minisRef.current.find((m) => m.id === id);
              if (mini && cameraRef.current && controlsRef.current) {
                cameraDirectorRef.current?.focusOn(
                  mini.gridX,
                  mini.group.position.y,
                  mini.gridZ,
                  cameraRef.current,
                  controlsRef.current
                );
              }
            }}
            nearbyInteractable={nearbyInteractable}
            nearbyDoorLabel={
              nearbyDoor
                ? nearbyDoor.wallType === 'secret_door'
                  ? 'Reveal Secret Door'
                  : 'Open Door'
                : null
            }
            onInteract={handleRpgInteract}
            gold={gold}
            potions={potions}
            narrationToast={narrationToast}
            onDismissNarration={() => setNarrationToast(null)}
            combatLog={combatLog}
            fogEnabled={rpgFogEnabled}
            onToggleFog={() => setRpgFogEnabled((v) => !v)}
            audioMuted={audioMuted}
            onToggleAudio={() => setAudioMuted((m) => !m)}
            cameraPreset={cameraPreset}
            onSelectCameraPreset={(preset) => {
              soundEngineRef.current?.playUiClick();
              setCameraPreset(preset);
              if (controlsRef.current) {
                cameraDirectorRef.current?.setPreset(
                  preset,
                  controlsRef.current,
                  Math.max(gridW, gridH)
                );
              }
            }}
            outcome={rpgOutcome}
            onRestartDungeon={() => {
              const curId = activeBlueprint?.id || 'sunken-citadel';
              const fresh =
                curId === 'sunken-citadel'
                  ? createSunkenCitadelBlueprint(DEFAULT_CELL_PX)
                  : getCampaignBlueprintById(curId, DEFAULT_CELL_PX) ||
                    createSunkenCitadelBlueprint(DEFAULT_CELL_PX);
              setManualWalls(fresh.walls);
              setWaterMode(fresh.waterMode);
              setActiveBlueprint(fresh);
              resetRpgBlueprint(fresh);
            }}
          />
        )}

        {/* Quick 1-Click Campaign 3D Map Switcher + Isolated Prototype V2 Toggle (Play Mode / Test Zone only — Builder Mode uses Left Rail & Right FX Tab) */}
        {(workspaceMode === 'play' || testZoneMode) && (
        <div className="pointer-events-auto absolute top-20 left-3 z-30 flex flex-col items-start gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2 bg-zinc-950/92 backdrop-blur-md border border-amber-500/45 px-3 py-1.5 rounded-full shadow-xl">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 hidden sm:inline">
                3D Map:
              </span>
              <select
                value={testZoneMode ? TEST_ZONE_PRESET_ID : activeBlueprint?.id || 'sunken-citadel'}
                onChange={(e) => {
                  const id = e.target.value;
                  if (id === TEST_ZONE_PRESET_ID) {
                    handleEnterTestZone();
                    return;
                  }
                  setTestZoneMode(false);
                  const bp =
                    id === 'sunken-citadel'
                      ? createSunkenCitadelBlueprint(DEFAULT_CELL_PX)
                      : getCampaignBlueprintById(id, DEFAULT_CELL_PX);
                  if (!bp) return;
                  if (typeof window !== 'undefined') {
                    const url = new URL(window.location.href);
                    url.searchParams.set('preset', id);
                    window.history.replaceState(null, '', url.toString());
                  }
                  setGridDims({
                    gridW: bp.gridW,
                    gridH: bp.gridH,
                    cellPx: bp.cellPx,
                    exactMapW: bp.gridW * bp.cellPx,
                    exactMapH: bp.gridH * bp.cellPx,
                    hasExplicitDims: true,
                    gridOffsetX: 0,
                    gridOffsetY: 0,
                  });
                  autoStyledForSceneRef.current = true;
                  setTiles(new Map());
                  setManualWalls(bp.walls);
                  setWallMaterialOverrides({});
                  setAutoWallEnabled(false);
                  setWallStyle('stone');
                  setSceneMapUrl(bp.mapUrl);
                  setFloorMode('map_relief');
                  setReliefScale(bp.reliefScale);
                  setWaterMode(bp.waterMode);
                  setWaterLevel(bp.waterLevel);
                  setProtoBiome(bp.biomeId || inferBiomeFromScene(bp.title, bp.mapUrl));
                  setSceneTitle(bp.title);
                  setPropsList(bp.props);
                  setPlatforms(bp.platforms);
                  setActiveBlueprint(bp);
                  resetRpgBlueprint(bp);
                  soundEngineRef.current?.playLootChime();
                  setStatusMsg(
                    `Loaded ${bp.title} (${bp.gridW}×${bp.gridH} • ${bp.zones.length} Zones • ${bp.walls.length} walls/doors • ${bp.combatants.length} 3D minis)`
                  );
                }}
                className="bg-transparent text-xs font-semibold text-zinc-100 focus:outline-none cursor-pointer max-w-[230px] sm:max-w-[310px]"
              >
                <option value={TEST_ZONE_PRESET_ID} className="bg-zinc-900 text-cyan-300">
                  ★ Blank Test Zone (Animations &amp; Spells)
                </option>
                <option value="sunken-citadel" className="bg-zinc-900 text-zinc-100">
                  ★ Sunken Citadel of the Pale Moon (48×32)
                </option>
                <optgroup label="Vecna: Eve of Ruin — Ch. 7 Prototypes" className="bg-zinc-900 text-purple-300">
                  {CAMPAIGN_MAP_SPECS.map((s) => (
                    <option key={s.id} value={s.id} className="bg-zinc-900 text-zinc-100">
                      [{s.chapterLabel.replace('Eve of Ruin • ', '')}] {s.title} ({s.gridW}×{s.gridH})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <button
              onClick={handleEnterTestZone}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xl transition-colors flex items-center gap-1.5 border ${
                testZoneMode
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/70'
                  : 'bg-zinc-950/90 text-zinc-300 border-zinc-700/80 hover:text-cyan-200 hover:border-cyan-400/50'
              }`}
              title="Open the isolated Blank Test Zone for testing character animations and spells with zero map variables"
            >
              <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
              {testZoneMode ? 'Test Zone ON' : 'Test Zone'}
            </button>

            {!testZoneMode && (
            <button
              onClick={() => setPrototypeV2Enabled((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xl transition-colors flex items-center gap-1.5 border ${
                prototypeV2Enabled
                  ? 'bg-amber-500/25 text-amber-200 border-amber-400/70'
                  : 'bg-zinc-950/90 text-zinc-300 border-zinc-700/80 hover:text-white hover:border-amber-400/50'
              }`}
              title="Toggle between Classic 3D and Prototype V2 (Architectural Walls + Biome Sky Dome & Diorama Plinth)"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {prototypeV2Enabled ? 'V2 Proto ON' : 'V2 Proto'}
            </button>
            )}
          </div>

          {prototypeV2Enabled && (
            <div className="flex flex-col items-start gap-1.5 p-2 rounded-xl bg-zinc-950/92 border border-amber-500/45 backdrop-blur-md shadow-2xl">
              <div className="flex items-center gap-1 flex-wrap">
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
                {(['plinth', 'abyss', 'none'] as MapFrameStyle[]).map((style) => (
                  <button
                    key={style}
                    onClick={() => setProtoFrameStyle(style)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                      protoFrameStyle === style
                        ? 'bg-sky-500/30 text-sky-200 border border-sky-400/60'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                    }`}
                  >
                    {style === 'plinth' ? 'Diorama Plinth' : style === 'abyss' ? 'Mist Skirt' : 'Off'}
                  </button>
                ))}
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
        </div>
        )}

        {workspaceMode === 'play' && (!activeBlueprint || playMode === 'live_dm') && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-3">
          <div className="bg-zinc-950/85 backdrop-blur border border-zinc-800 px-3 py-1.5 rounded-full text-xs text-zinc-300 flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold text-zinc-100">{sceneTitle}</span>
            <span className="text-zinc-500">•</span>
            <span>{statusMsg}</span>
          </div>

          {/* 14-Character Hero Kit 3D VFX Tester (hidden when dedicated Blank Test Zone panel is active) */}
          {!testZoneMode && (
          <div className="pointer-events-auto flex flex-col items-end">
            <button
              onClick={() => setVfxPanelOpen((o) => !o)}
              className="bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>3D Hero VFX ({HERO_KIT_PROFILES.length})</span>
            </button>

            {vfxPanelOpen && (
              <div className="mt-2 w-80 max-h-[75vh] bg-zinc-950/92 backdrop-blur-md border border-zinc-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
                <div className="p-2.5 border-b border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Hero Kit 3D VFX Showcase
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setVfxSoundOn((s) => !s)}
                        className={`px-1.5 py-0.5 rounded text-[10px] border ${
                          vfxSoundOn
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {vfxSoundOn ? 'SFX On' : 'SFX Off'}
                      </button>
                      <button
                        onClick={() => {
                          vfxEngineRef.current?.clearAll();
                          setStatusMsg('Cleared all active 3D VFX.');
                        }}
                        className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <select
                    value={selectedHeroId}
                    onChange={(e) => setSelectedHeroId(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                  >
                    <optgroup label="Vecna: Eve of Ruin (Level 15)">
                      {HERO_KIT_PROFILES.filter((h) => h.campaign === 'Vecna: Eve of Ruin').map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} — {h.classLevel}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Keys from the Golden Vault">
                      {HERO_KIT_PROFILES.filter((h) => h.campaign === 'Keys from the Golden Vault').map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} — {h.classLevel}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <button
                    onClick={handleSpawnHeroShowcase}
                    className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold transition"
                  >
                    Spawn {selectedHeroProfile.shortName} + Target Dummy
                  </button>
                </div>

                <div className="p-2.5 overflow-y-auto space-y-1.5">
                  {selectedHeroProfile.kit.map((item, idx) => (
                    <button
                      key={`${item.name}_${idx}`}
                      onClick={() => handleTriggerHeroVfx(item.recipeId, item.name)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 transition flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-zinc-100 truncate">{item.name}</span>
                      <span
                        className={`text-[10px] uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          item.category === 'attack'
                            ? 'bg-rose-500/20 text-rose-300'
                            : item.category === 'feature'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {item.category}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}
        </div>
        )}

        {testZoneMode && (
          <TestZonePanel
            selectedHeroId={selectedHeroId}
            onSelectHeroId={setSelectedHeroId}
            selectedTargetId={testZoneTargetId}
            onSelectTargetId={setTestZoneTargetId}
            distanceFt={testZoneDistanceFt}
            onChangeDistanceFt={setTestZoneDistanceFt}
            hitOutcome={testZoneHitOutcome}
            onChangeHitOutcome={setTestZoneHitOutcome}
            vfxSoundOn={vfxSoundOn}
            onToggleSound={() => setVfxSoundOn((s) => !s)}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((g) => !g)}
            showRangeRings={testZoneRangeRings}
            onToggleRangeRings={() => setTestZoneRangeRings((r) => !r)}
            theme={testZoneTheme}
            onToggleTheme={() =>
              setTestZoneTheme((t) => (t === 'dark_studio' ? 'neutral_lit' : 'dark_studio'))
            }
            onRespawnPair={() => void handleSpawnTestZonePair()}
            onResetCamera={handleResetTestZoneCamera}
            onClearVfx={() => {
              vfxEngineRef.current?.clearAll();
              setStatusMsg('Cleared all active 3D VFX.');
            }}
            onTriggerVfx={handleTriggerTestZoneVfx}
            onTriggerCasterAnim={handleTriggerTestZoneCasterAnim}
            onTriggerTargetOutcome={handleTriggerTestZoneTargetOutcome}
            onTriggerKinematics={handleTriggerTestZoneKinematics}
          />
        )}
      </main>

      {/* Unified Right-Side 3D Studio Inspector Dock (Add Assets | Live Wall Forge | Scene Outliner | FX Controls) */}
      {workspaceMode === 'builder' && !testZoneMode && assetDockOpen && (
        <AssetThumbnailDock
          apiBase={apiBase}
          activeTab={rightDockTab}
          onTabChange={setRightDockTab}
          activeCategory={assetDbCategory}
          onCategoryChange={setAssetDbCategory}
          activeAssetId={armedDbAsset?.id || null}
          onSelectAsset={handleSelectAssetItem}
          onClearArmed={() => setArmedDbAsset(null)}
          onOpenWallForge={() => setRightDockTab('walls')}
          onCollapse={() => setAssetDockOpen(false)}
          wallForgeSlot={
            <WallForgeInspectorPanel
              apiBase={apiBase}
              sceneTitle={sceneTitle}
              mapUrl={sceneMapUrl}
              mapWidth={mapW}
              mapHeight={mapH}
              gridSize={cellPx}
              walls={allWalls}
              forgedWalls={forgedWalls}
              selectedWallId={selectedWallId}
              defaultWallMaterial={defaultWallMaterial}
              onSelectWallId={setSelectedWallId}
              onWallsChange={(nextWalls) => {
                pushBuilderUndo();
                setManualWalls(nextWalls);
                setAutoWallEnabled(false);
              }}
              onApplyForgedWall={(wallId, asset) => {
                pushBuilderUndo();
                const clean = sanitizeForgedWallForPersistence(asset);
                setForgedWalls((prev) => ({ ...prev, [wallId]: clean }));
                setStatusMsg(`Updated forged 3D wall ${wallId}`);
              }}
              onApplyForgedWallsBatch={(updates) => {
                pushBuilderUndo();
                setForgedWalls((prev) => ({ ...prev, ...updates }));
                setStatusMsg(`Auto-forged ${Object.keys(updates).length} 3D walls!`);
              }}
              onSnapTopView={() => {
                setCameraPreset('topdown');
                if (controlsRef.current) {
                  cameraDirectorRef.current?.setPreset(
                    'topdown',
                    controlsRef.current,
                    Math.max(gridW, gridH)
                  );
                }
              }}
            />
          }
          outlinerSlot={
            <SceneOutlinerPanel
              mode="outliner"
              propsList={propsList}
              minis={minisRef.current.map(
                (m): OutlinerMiniSummary => ({
                  id: m.id,
                  name: m.name || m.id,
                  gridX: m.gridX,
                  gridZ: m.gridZ,
                  yOffset: m.group.position.y,
                  rotationX: m.group.rotation.x,
                  rotationY: m.group.rotation.y,
                  rotationZ: m.group.rotation.z,
                  scaleX: Number(m.group.userData?.baseScaleX ?? Math.abs(m.group.scale.x)),
                  scaleY: Number(m.group.userData?.baseScaleY ?? Math.abs(m.group.scale.y)),
                  scaleZ: Number(m.group.userData?.baseScaleZ ?? Math.abs(m.group.scale.z)),
                  visible: m.group.visible,
                })
              )}
              selectedEntity={selectedEntity}
              hiddenPropIds={hiddenPropIds}
              onSelectEntity={setSelectedEntity}
              onFocusEntity={(ent) => {
                if (!cameraRef.current || !controlsRef.current) return;
                if (ent.kind === 'prop') {
                  const p = propsList.find((x) => x.id === ent.id);
                  if (!p) return;
                  const wx = p.gx - gridW / 2 + 0.5;
                  const wz = p.gz - gridH / 2 + 0.5;
                  cameraDirectorRef.current?.focusOn(wx, 0.5, wz, cameraRef.current, controlsRef.current);
                } else {
                  const m = minisRef.current.find((x) => x.id === ent.id);
                  if (!m) return;
                  cameraDirectorRef.current?.focusOn(
                    m.group.position.x,
                    m.group.position.y + 0.5,
                    m.group.position.z,
                    cameraRef.current,
                    controlsRef.current
                  );
                }
              }}
              onTogglePropHidden={(propId) => {
                setHiddenPropIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(propId)) next.delete(propId);
                  else next.add(propId);
                  return next;
                });
              }}
              onUpdateProp={(propId, patch) => {
                pushBuilderUndo();
                setPropsList((prev) => prev.map((p) => (p.id === propId ? { ...p, ...patch } : p)));
              }}
              onDeleteProp={(propId) => {
                pushBuilderUndo();
                setPropsList((prev) => prev.filter((p) => p.id !== propId));
                if (selectedEntity?.id === propId) setSelectedEntity(null);
              }}
              onUpdateMini={(miniId, patch) => {
                const m = minisRef.current.find((x) => x.id === miniId);
                if (!m) return;
                pushBuilderUndo();
                if (typeof patch.visible === 'boolean') {
                  m.group.visible = patch.visible;
                  m.group.userData = { ...m.group.userData, outlinerHidden: !patch.visible };
                }
                if (typeof patch.yOffset === 'number') m.group.position.y = patch.yOffset;
                if (typeof patch.rotationX === 'number') m.group.rotation.x = patch.rotationX;
                if (typeof patch.rotationY === 'number') m.group.rotation.y = patch.rotationY;
                if (typeof patch.rotationZ === 'number') m.group.rotation.z = patch.rotationZ;
                if (typeof patch.scale === 'number') {
                  m.group.scale.setScalar(patch.scale);
                  m.group.userData = {
                    ...m.group.userData,
                    baseScaleX: patch.scale,
                    baseScaleY: patch.scale,
                    baseScaleZ: patch.scale,
                  };
                }
                if (typeof patch.scaleX === 'number') {
                  m.group.scale.x = patch.scaleX;
                  m.group.userData = { ...m.group.userData, baseScaleX: patch.scaleX };
                }
                if (typeof patch.scaleY === 'number') {
                  m.group.scale.y = patch.scaleY;
                  m.group.userData = { ...m.group.userData, baseScaleY: patch.scaleY };
                }
                if (typeof patch.scaleZ === 'number') {
                  m.group.scale.z = patch.scaleZ;
                  m.group.userData = { ...m.group.userData, baseScaleZ: patch.scaleZ };
                }
                setOutlinerVersion((v) => v + 1);
              }}
              onDeleteMini={(miniId) => {
                const idx = minisRef.current.findIndex((x) => x.id === miniId);
                if (idx !== -1) {
                  const [removed] = minisRef.current.splice(idx, 1);
                  sceneRef.current?.remove(removed.group);
                  if (selectedEntity?.id === miniId) setSelectedEntity(null);
                  setOutlinerVersion((v) => v + 1);
                }
              }}
              effectsConfig={effectsConfig}
              onEffectsConfigChange={setEffectsConfig}
              waterMode={waterMode}
              waterLevel={waterLevel}
              onWaterModeChange={setWaterMode}
              onWaterLevelChange={setWaterLevel}
              edgeFrameStyle={protoFrameStyle}
              onEdgeFrameStyleChange={setProtoFrameStyle}
              standeeStyle={standeeStyle}
              onStandeeStyleChange={handleSwapAllStandeeStyles}
              spellRenderMode={spellRenderMode}
              onSpellRenderModeChange={(m) => {
                setSpellRenderMode(m);
                setStatusMsg(`2D Spell Render Mode → ${m.replace('_', ' ')}`);
              }}
              onImportMiniFiles={handleStlFiles}
            />
          }
          fxSlot={
            <SceneOutlinerPanel
              mode="fx"
              propsList={propsList}
              minis={[]}
              selectedEntity={null}
              hiddenPropIds={hiddenPropIds}
              onSelectEntity={setSelectedEntity}
              onFocusEntity={() => {}}
              onTogglePropHidden={() => {}}
              onUpdateProp={() => {}}
              onDeleteProp={() => {}}
              onUpdateMini={() => {}}
              onDeleteMini={() => {}}
              effectsConfig={effectsConfig}
              onEffectsConfigChange={(next) => {
                setEffectsConfig(next);
                setMapLayers((prev) => ({
                  ...prev,
                  scenery: { ...prev.scenery, visible: next.showOuterScenery },
                  particles: { ...prev.particles, visible: next.showDustParticles },
                }));
              }}
              waterMode={waterMode}
              waterLevel={waterLevel}
              onWaterModeChange={setWaterMode}
              onWaterLevelChange={setWaterLevel}
              edgeFrameStyle={protoFrameStyle}
              onEdgeFrameStyleChange={setProtoFrameStyle}
              standeeStyle={standeeStyle}
              onStandeeStyleChange={handleSwapAllStandeeStyles}
              spellRenderMode={spellRenderMode}
              onSpellRenderModeChange={(m) => {
                setSpellRenderMode(m);
                setStatusMsg(`2D Spell Render Mode → ${m.replace('_', ' ')}`);
              }}
              onImportMiniFiles={handleStlFiles}
            />
          }
        />
      )}

      {/* Right-Click 3D Object / Miniature Context Menu (Rotate, Scale, Copy, Delete) */}
      <ObjectContextMenu3D
        target={contextMenuTarget}
        onClose={() => setContextMenuTarget(null)}
        onRotate={(target, deltaRad) => {
          if (target.kind === 'prop') {
            pushBuilderUndo();
            setPropsList((prev) =>
              prev.map((p) =>
                p.id === target.id ? { ...p, rotationY: (p.rotationY || 0) + deltaRad } : p
              )
            );
            setStatusMsg(`Rotated "${target.label}"`);
          } else {
            const mini = minisRef.current.find((m) => m.id === target.id);
            if (mini) {
              mini.group.rotation.y += deltaRad;
              setStatusMsg(`Rotated 3D model "${target.label}"`);
            }
          }
        }}
        onScale={(target, factor) => {
          if (target.kind === 'prop') {
            pushBuilderUndo();
            setPropsList((prev) =>
              prev.map((p) => {
                if (p.id !== target.id) return p;
                const nextScale =
                  factor === 0 ? 1 : Math.max(0.35, Math.min(3.5, (p.scale || 1) * factor));
                return { ...p, scale: Number(nextScale.toFixed(2)) };
              })
            );
            setStatusMsg(`Resized "${target.label}"`);
          } else {
            const mini = minisRef.current.find((m) => m.id === target.id);
            if (mini) {
              if (factor === 0) {
                mini.group.scale.setScalar(1);
              } else {
                const next = Math.max(0.35, Math.min(3.5, mini.group.scale.x * factor));
                mini.group.scale.setScalar(next);
              }
              setStatusMsg(`Resized 3D model "${target.label}"`);
            }
          }
        }}
        onDuplicate={(target) => {
          if (target.kind !== 'prop') return;
          pushBuilderUndo();
          setPropsList((prev) => {
            const src = prev.find((p) => p.id === target.id);
            if (!src) return prev;
            return [
              ...prev,
              {
                ...src,
                id: `copy_prop_${Date.now().toString(36)}`,
                gx: Math.min(gridW - 1, src.gx + 1),
              },
            ];
          });
          setStatusMsg(`Duplicated "${target.label}"`);
        }}
        onDelete={(target) => {
          if (target.kind === 'prop') {
            pushBuilderUndo();
            setPropsList((prev) => prev.filter((p) => p.id !== target.id));
            if (selectedEntity?.id === target.id) setSelectedEntity(null);
            setStatusMsg(`Deleted "${target.label}"`);
          } else {
            const idx = minisRef.current.findIndex((m) => m.id === target.id);
            if (idx !== -1) {
              const [removed] = minisRef.current.splice(idx, 1);
              sceneRef.current?.remove(removed.group);
              if (selectedEntity?.id === target.id) setSelectedEntity(null);
              setStatusMsg(`Deleted 3D model "${target.label}"`);
            }
          }
        }}
      />

      {/* MistWalker Scene Picker Modal */}
      {scenePickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
                <FolderOpen className="w-4 h-4" />
                <span>Load MistWalker Scene into 3D</span>
              </div>
              <button
                onClick={() => setScenePickerOpen(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {loadingCampaigns ? (
                <div className="flex items-center justify-center gap-2 py-10 text-zinc-400 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  Loading MistWalker campaigns...
                </div>
              ) : campaigns.length === 0 ? (
                <div className="text-center py-8 text-xs text-zinc-400">
                  No Firestore campaigns found.
                </div>
              ) : (
                campaigns.map((camp) => (
                  <div key={camp.campaignId} className="space-y-2">
                    <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                      {camp.campaignTitle}
                    </div>
                    {(camp.chapters || []).map((chap) => (
                      <div key={chap.chapterId} className="pl-2 space-y-1.5">
                        <div className="text-[11px] font-semibold text-zinc-400">
                          {chap.chapterTitle}
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {(chap.scenes || []).map((sc) => {
                            const wallCount = sc.walls?.length || 0;
                            const zoneCount = sc.roomAnnotations?.length || 0;
                            return (
                              <button
                                key={sc.sceneId}
                                onClick={() => handleImportMistWalkerScene(sc)}
                                className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-950/70 hover:bg-indigo-500/15 border border-zinc-800 hover:border-indigo-400/50 text-left transition"
                              >
                                <span className="text-xs font-medium text-zinc-100 truncate">
                                  {sc.sceneTitle || 'Untitled Scene'}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-400 shrink-0 ml-2">
                                  {wallCount} walls • {zoneCount} zones
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Armed Asset Database Placement Banner (Builder Mode only) */}
      {workspaceMode === 'builder' && armedDbAsset && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2.5 px-4 py-2 rounded-full bg-indigo-950/95 border border-indigo-400/70 shadow-2xl text-xs text-indigo-100 backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>
            Armed: <strong>{armedDbAsset.label}</strong> — click 3D map to place
          </span>
          <button
            onClick={() => setPlacementRotationY((r) => r + Math.PI / 4)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-[10px] font-semibold text-amber-200"
            title="Pre-rotate +45° before placing (Shortcut: R)"
          >
            <RotateCw className="w-3 h-3" />
            Rotate (R)
          </button>
          <button
            onClick={() => setArmedDbAsset(null)}
            className="px-2 py-0.5 rounded-full bg-indigo-800 hover:bg-indigo-700 text-[10px] font-semibold text-white"
          >
            Done (Esc)
          </button>
        </div>
      )}

      {/* Asset browsing lives in the unified Right Dock `Add` tab */}
    </div>
  );
};

export default Dungeon3DSandbox;
