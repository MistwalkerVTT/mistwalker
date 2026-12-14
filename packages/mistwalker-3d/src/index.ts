/**
 * @mistwalker/3d — Independent 3D Tabletop Add-On for MistWalker 3.0
 *
 * Public module entry point. MistWalker 3.0 imports exclusively from this file
 * (via conditional Vite alias when VITE_ENABLE_3D=true locally, or as a package
 * when ready for production).
 */

export const MISTWALKER_3D_AVAILABLE = true;

export {
  Dungeon3DViewport,
  type Dungeon3DViewportProps,
} from './components/dungeon3d/Dungeon3DViewport';

export {
  Dungeon3DSandbox,
  type Dungeon3DSandboxProps,
} from './components/dungeon3d/Dungeon3DSandbox';

export {
  BUILTIN_MINIS_3D,
  resolveModel3DForToken,
  type BuiltInMini3DEntry,
} from './data/models3dManifest';

export {
  VfxEngine3D,
  type PlayVfxRequest,
} from './components/dungeon3d/vfx3d/vfxEngine3D';

export {
  VFX_RECIPES_3D,
  HERO_KIT_PROFILES,
  resolveVfxRecipe3D,
  getVfxRecipeById,
} from './components/dungeon3d/vfx3d/vfxCharacterCatalog';

export type {
  VfxArchetype3D,
  VfxRecipe3D,
  VfxQualityTier,
  HeroKitProfile,
  HeroKitEntry,
} from './components/dungeon3d/vfx3d/vfxTypes';

export {
  createSunkenCitadelBlueprint,
  SUNKEN_CITADEL_MAP_URL,
} from './components/dungeon3d/sunkenCitadelBlueprint';

export {
  CAMPAIGN_MAP_SPECS,
  getCampaignBlueprintById,
} from './components/dungeon3d/campaignBlueprintsData';

export {
  compileCampaignMapToBlueprint,
  compileRoomsAndPortalsToWalls,
  type DeclarativeCampaignMapSpec,
  type RoomSpec,
  type PortalSpec,
} from './components/dungeon3d/blueprintCompiler';

export {
  createTestZoneStage3D,
  TEST_ZONE_PRESET_ID,
  TEST_ZONE_GRID_SIZE,
  type TestZoneStageHandle,
  type TestZoneTheme,
} from './components/dungeon3d/testZone3D';

export {
  TestZonePanel,
  TEST_ZONE_TARGETS,
  type TestZonePanelProps,
  type TestZoneTargetPreset,
} from './components/dungeon3d/TestZonePanel';

export {
  WallForgeStudioModal,
  type WallForgeStudioModalProps,
} from './components/dungeon3d/wallForge/WallForgeStudioModal';

export {
  analyzePixelQuality,
  computeStripDHash,
  findSimilarForgedWall,
  pickAspectRatioHint,
  raySegmentIntersection,
  sampleWallStripWithFallbacks,
  stripSimilarityPercent,
  type WallStripSamplerOptions,
} from './components/dungeon3d/wallForge/wallStripSampler';

export {
  loadForgedWallTemplate,
  buildAlignedForgedWallInstance,
  buildCornerPillarsForWalls,
  buildReliefWallInstance,
  detectSharedWallCorners,
  type SharedWallCorner,
} from './components/dungeon3d/wallForge/forgedWallMeshLoader';

export {
  buildContactSheetFromClusters,
  clusterWallStrips,
  computeContactSheetGrid,
  sliceContactSheetImage,
} from './components/dungeon3d/wallForge/wallClusterEngine';

export {
  buildReliefPbrTextureSet,
  detectDarkBorderBounds,
  type ReliefPbrTextureSet,
  type TrimBounds,
} from './components/dungeon3d/wallForge/conceptPbrProcessor';

export {
  WallForgeRoomPreview3D,
  type WallForgeRoomPreview3DProps,
} from './components/dungeon3d/wallForge/WallForgeRoomPreview3D';

export {
  mergeForgedWallsWithDraft,
  reconcileForgedWallsWith2D,
  sanitizeForgedWallForPersistence,
  saveForgedWallsDraft,
  stripCacheBuster,
  type ReconcileForgedWallsResult,
} from './components/dungeon3d/wallForge/wallForgePersistence';

export {
  applyWorkflowStage,
  createDefaultMapMakerLayers,
  createDefaultSceneEffectsConfig,
  isLayerInteractive,
  MAP_MAKER_LAYER_ORDER,
  soloMapMakerLayer,
  toggleLayerSelectable,
  toggleLayerVisible,
  type MapMakerLayerConfig,
  type MapMakerLayerId,
  type MapMakerLayersState,
  type MapMakerWorkflowStage,
  type SceneEffectsConfig,
} from './components/dungeon3d/mapMaker/mapMakerLayers';

export {
  buildAssetDatabase,
  filterAssetDatabase,
  type AssetDatabaseCategory,
  type AssetDatabaseItem,
} from './components/dungeon3d/mapMaker/assetDatabase';

export {
  MapMakerLayersPanel,
  type MapMakerLayersPanelProps,
} from './components/dungeon3d/mapMaker/MapMakerLayersPanel';

export {
  AssetDatabaseDrawer,
  type AssetDatabaseDrawerProps,
} from './components/dungeon3d/mapMaker/AssetDatabaseDrawer';

export {
  AssetThumbnailDock,
  type AssetThumbnailDockProps,
} from './components/dungeon3d/mapMaker/AssetThumbnailDock';

export {
  ObjectContextMenu3D,
  type ContextMenuTarget3D,
  type ObjectContextMenu3DProps,
} from './components/dungeon3d/mapMaker/ObjectContextMenu3D';

export {
  pushHistorySnapshot,
  stepRedoHistory,
  stepUndoHistory,
  useBuilderHistory,
  type BuilderHistoryStack,
  type BuilderSnapshot,
} from './components/dungeon3d/mapMaker/useBuilderHistory';

export {
  downloadBuilderMapFile,
  loadBuilderAutosaveDraft,
  parseBuilderMapJson,
  saveBuilderAutosaveDraft,
  serializeBuilderMap,
  type SavedBuilderMapFile,
} from './components/dungeon3d/mapMaker/builderMapStorage';

export type {
  WallFallbackTier,
  WallLine2D,
  StripQualityMetrics,
  SampledBox2D,
  WallStripSampleResult,
  WallArchitecturalAnalysis,
  FreeWall3DCandidate,
  WallForgeConceptResponse,
  WallForgeFreeSearchResponse,
  WallForgeMeshyStartResponse,
  WallForgeLibraryEntry,
} from './components/dungeon3d/wallForge/wallForgeTypes';

export * from './contract';
