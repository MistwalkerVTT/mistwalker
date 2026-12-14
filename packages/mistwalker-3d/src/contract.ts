/**
 * Public Host Contract for @mistwalker/3d
 *
 * Self-contained types and pure helpers so the 3D add-on module has ZERO
 * direct imports from Mistwalker 3.0's internal files.
 */

export type MiniIdleMotion = 'none' | 'hover' | 'pulse';

export interface Model3DRef {
  assetId: string;
  url: string;
  format: 'stl' | 'glb' | 'gltf';
  scale?: number;
  /** Real-world character height in feet (1 grid unit = 5 ft); overrides XZ footprint scaling when set. */
  targetHeightFt?: number;
  rotationOffsetY?: number;
  yOffset?: number;
  baseColor?: string;
  materialTint?: string;
  opacity?: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  idleMotion?: MiniIdleMotion;
  thumbnailUrl?: string;
}

export interface Scene3DProp {
  id: string;
  type: 'torch' | 'pillar' | 'chest' | string;
  gx: number;
  gz: number;
  rotationY?: number;
  scale?: number;
  materialId?: string;
}

export interface Scene3DPlatform {
  id: string;
  label: string;
  gx: number;
  gz: number;
  widthSquares: number;
  depthSquares: number;
  elevationFt: number;
  style: 'timber_bridge' | 'stone_balcony' | 'stone_dais';
  hasRailings?: boolean;
}

export type WaterSurfaceModeLike = 'off' | 'water' | 'lava' | 'arcane';

export interface ForgedWall3DAsset {
  wallId: string;
  glbUrl?: string;
  /** Render mode: 'glb' for true 3D mesh, 'relief' for zero-credit displaced 3D relief wall. */
  renderMode?: 'glb' | 'relief';
  /** Texture URL used when renderMode === 'relief' (typically the Nano Banana Pro concept render). */
  reliefTextureUrl?: string;
  conceptImageUrl?: string;
  sourceStripUrl?: string;
  source: 'local_cache' | 'free_library' | 'meshy' | 'relief_zero_credit';
  fallbackTier: number;
  fallbackReason: string;
  similarityScore?: number;
  materialTag?: string;
  features?: string[];
  facingSign?: 1 | -1;
  /** Architectural wall category (controls height preset & opening treatment). */
  wallCategory?: 'solid' | 'doorway' | 'secret_door' | 'window' | 'half_wall';
  /** Surface silhouette profile: flat masonry, crumbled broken ruin, or jagged rocky mountain crag. */
  surfaceProfile?: 'flat' | 'broken_ruin' | 'rocky_crag';
  /** Intensity of organic rock outcrops & jagged ridge displacement (0.1..1.0, default 0.55). */
  cragIntensity?: number;
  heightWorld?: number;
  thicknessWorld?: number;
  /** Vertical elevation offset in world grid units (default 0). */
  yOffsetWorld?: number;
  /** Displacement depth for 0-credit PBR Relief walls (default 0.14). */
  reliefDepth?: number;
  /** Albedo brightness multiplier for relief walls (default 1.0). */
  brightness?: number;
  /** Whether to auto-trim dark charcoal studio backgrounds on pasted Gemini renders. */
  autoTrimBg?: boolean;
  /** Whether to spawn matching stone corner pillars where 2+ forged walls meet. */
  cornerCap?: boolean;
  /** 'stretch' scales 1 mesh to wall length; 'tile' repeats modular bays cleanly along long walls. */
  tilingMode?: 'stretch' | 'tile';
  /** Modular bay width in world grid units when tilingMode === 'tile' (default 2.5 squares). */
  bayLengthWorld?: number;
  /** Mirror horizontally so reused wall meshes look distinct across a room. */
  mirrorX?: boolean;
  /** Perceptual dHash of the sampled 2D wall strip for zero-credit room clustering & caching. */
  stripHash?: string;
  /** 2D pixel endpoints saved so 3D walls auto-rebind if a wall is redrawn in 2D with a new ID. */
  geometryAnchor?: { x1: number; y1: number; x2: number; y2: number };
  createdAt: number;
}

export interface Scene3DState {
  version: 1;
  floorMode: 'map' | 'tiles';
  reliefStrength: number;
  gridW: number;
  gridH: number;
  cellPx: number;
  /** Sparse tile map: key = "gx,gz", value = TileMaterialId */
  tiles: Record<string, string>;
  props: Scene3DProp[];
  platforms?: Scene3DPlatform[];
  waterMode?: WaterSurfaceModeLike;
  waterLevel?: number;
  wallDisplayMode: 'full' | 'cutaway' | 'wireframe';
  defaultWallMaterial?: string;
  defaultDoorMaterial?: string;
  defaultPillarMaterial?: string;
  aiWallVariants?: Record<string, string[]>;
  /** Per-wall forged 3D GLB assets mapped by 2D WallSegment.id (3D-only; never mutates 2D walls). */
  forgedWalls?: Record<string, ForgedWall3DAsset>;
  moodLight?: boolean;
  fogEnabled?: boolean;
  /**
   * DM table policy for 3D view on this scene:
   * - 'dm_2d_only' (default): sessions start with 3D disabled for players so the DM leads in 2D / Theater of the Mind.
   * - 'visual_aid': DM has enabled 3D for players as an optional visual aid with the narration disclaimer.
   */
  table3DPolicy?: 'visual_aid' | 'dm_2d_only';
  camera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  /** Set true once the DM has chosen Auto-Setup or Build from Scratch for this scene */
  initialized3d?: boolean;
  setupMode?: 'auto' | 'scratch';
  updatedAt: number;
}

export interface Zone3DConfig {
  floorMaterialId?: string;
  wallMaterialId?: string;
  ceilingHeight?: number;
  ambientColor?: string;
  showBeaconIn3D?: boolean;
}

export type WallType = 'normal' | 'door' | 'secret_door' | 'window' | 'terrain' | 'solid';
export type DoorState = 'closed' | 'open' | 'locked';
export type CampaignMode = 'creator' | 'run';

export interface WallSegment {
  id: string;
  points?: number[];
  p1?: { x: number; y: number };
  p2?: { x: number; y: number };
  wallType?: WallType;
  doorState?: DoorState;
  isOpen?: boolean;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  type?: WallType | string;
  blocksLight?: boolean;
  blocksSight?: boolean;
  blocksMovement?: boolean;
  materialId?: string;
}

export interface VisionConfig {
  enabled: boolean;
  explorationMemory: boolean;
  darknessOpacity: number;
  dimVisionOpacity: number;
  ambientLight: boolean;
  dmPreviewMode: boolean;
  showDoorBadges?: boolean;
}

export type RoomAnnotationType = 'room' | 'label' | 'badge' | 'hazard';

export interface RoomAnnotation {
  id: string;
  type?: RoomAnnotationType;
  label: string;
  roomNumber?: string;
  roomName?: string;
  icon?: string;
  visibleToPlayers?: boolean;
  x?: number;
  y?: number;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  polygonPoints?: number[];
  boxedText: string;
  dmNotes: string;
  color?: string;
  isHazard?: boolean;
  hazardType?: string;
  hazardSeverity?: string;
  zone3d?: Zone3DConfig;
  [key: string]: any;
}

export interface TokenStatusBubbleLike {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  roundsRemaining?: number;
  description?: string;
  [key: string]: any;
}

export interface SceneToken {
  id: string;
  name: string;
  x: number;
  y: number;
  size?: number;
  url?: string;
  avatarUrl?: string;
  hp?: number;
  currentHp?: number;
  maxHp?: number;
  tempHp?: number;
  ac?: number;
  isPlayer?: boolean;
  isMonster?: boolean;
  isCondition?: boolean;
  category?: string;
  allyId?: string;
  hidden?: boolean;
  isFlying?: boolean;
  elevation?: number;
  rotationY?: number;
  speed?: string | number;
  visionRangeFt?: number;
  visionRadius?: number;
  visionAngle?: number;
  visionDirection?: number;
  visionEnabled?: boolean;
  visionColor?: string;
  darkvisionFt?: number;
  lightRadiusFt?: number;
  dimLightRadiusFt?: number;
  conditions?: string[];
  bubbles?: TokenStatusBubbleLike[];
  auraRadius?: number;
  auraColor?: string;
  auraName?: string;
  auraOpacity?: number;
  auras?: any[];
  haloActive?: boolean;
  glowLight?: boolean;
  spiritualWeapon?: any;
  model3d?: Model3DRef;
  [key: string]: any;
}

export interface MapPingLike {
  id: string;
  x: number;
  y: number;
  color?: string;
  senderName?: string;
  senderRole?: 'dm' | 'player' | string;
  pullCamera?: boolean;
  createdAt?: number;
}

export interface TargetingActionLike {
  id?: string;
  name: string;
  rangeFt?: number;
  isHeal?: boolean;
  hitBonus?: string | number;
  damageFormula?: string;
  category?: string;
  [key: string]: any;
}

export type PerformanceModeTier = 'performance' | 'balanced' | 'ultra';

export type AnimatedFeatureTypeLike = 'water' | 'lava' | 'torch' | 'arcane' | 'fog' | 'toxic';

export interface AnimatedFeatureLike {
  id: string;
  type: AnimatedFeatureTypeLike;
  x: number; // percentage (0 - 100)
  y: number; // percentage (0 - 100)
  radius: number; // radius in percentage of map width
  intensity?: number; // 0.5 to 2.0
  speed?: number; // 0.2 to 2.5
  rotation?: number; // for directional flow / orientation
  label?: string;
  polygonPoints?: number[]; // [dx0, dy0, dx1, dy1, ...] relative offsets in % from (x, y)
  shapePreset?: string;
  opacity?: number; // 0.1 to 1.0
  color?: string; // Hex color for lights / torches / auras
}

export interface SceneLike {
  sceneId?: string;
  sceneTitle?: string;
  mapUrl?: string;
  mapWidth?: number;
  mapHeight?: number;
  gridSize?: number;
  gridOffsetX?: number;
  gridOffsetY?: number;
  walls?: WallSegment[];
  tokens?: SceneToken[];
  roomAnnotations?: RoomAnnotation[];
  boardAnimatedFeatures?: AnimatedFeatureLike[];
  scene3d?: Scene3DState;
  [key: string]: any;
}

export interface CampaignLike {
  campaignId?: string;
  id?: string;
  name?: string;
  title?: string;
  scenes?: SceneLike[];
  [key: string]: any;
}

export type Effect3dProjection =
  | 'ground_decal'
  | 'billboard'
  | 'vertical_pillar'
  | 'beam_ribbon'
  | 'token_aura';

export interface Effect3dConfig {
  projection: Effect3dProjection;
  elevationFt?: number;
}

export interface SpellAssetLike {
  id?: string;
  name?: string;
  defaultRadiusFt?: number;
  defaultWidthFt?: number;
  defaultSizeFt?: number;
  paradigm?: string;
  shape?: string;
  targetType?: string;
  color?: string;
  webm?: string;
  loopWebm?: string;
  render3d?: Effect3dConfig;
  [key: string]: any;
}

export interface VttEffectLike {
  id: string;
  name?: string;
  label?: string;
  assetKey?: string;
  videoUrl?: string;
  loopVideoUrl?: string;
  paradigm?: 'point' | 'cone' | 'line' | 'ray' | 'projectile' | 'aura' | string;
  x?: number;
  y?: number;
  originX?: number;
  originY?: number;
  targetX?: number;
  targetY?: number;
  attachedTokenId?: string;
  sizeFt?: number;
  radiusFeet?: number;
  radius?: number;
  rotation?: number;
  opacity?: number;
  blendMode?: 'screen' | 'lighter' | 'normal' | 'multiply' | string;
  isPersistent?: boolean;
  loop?: boolean;
  castTime?: number;
  durationMs?: number;
  color?: string;
  damageType?: string;
  casterName?: string;
  spellId?: string;
  soundKey?: string;
  render3d?: Effect3dConfig;
  trajectory?: {
    startX?: number;
    startY?: number;
    endX?: number;
    endY?: number;
    burstVideoUrl?: string;
  };
  [key: string]: any;
}

/**
 * Pure helper: determines if a token represents a monster/enemy rather than a player or ally.
 */
export const isMonsterToken = (
  token?: { name?: string; isPlayer?: boolean; isMonster?: boolean; category?: string; allyId?: string } | null
): boolean => {
  if (!token) return false;
  if (token.category === 'ally' || token.allyId) return false;
  if (token.isMonster === true) return true;
  if (token.category === 'monster') return true;
  if (token.isPlayer === false) return true;

  const lowerName = (token.name || '').toLowerCase().trim();
  const standardPlayers = [
    'varrak', 'brannoc', 'aziza', 'noctua', 'aggie', 'aggapanthus', 'burmi', 'rowan', 'stavros', 'mayo',
    "g'aiah", 'gaiah', 'g’aiah', 'sylas', 'etho', 'arameng', 'zal-tan', 'zaltan'
  ];
  if (standardPlayers.some((p) => lowerName === p || lowerName.startsWith(p + ' '))) {
    return false;
  }

  return false;
};

/**
 * Pure helper: extracts numeric speed in feet from a character speed string (e.g. "30 ft", "40", "25 ft, swim 20 ft").
 */
export function parseSpeedFt(speed: string | number | undefined | null, fallback = 30): number {
  if (typeof speed === 'number' && !isNaN(speed) && speed > 0) return speed;
  if (typeof speed === 'string') {
    const match = speed.match(/(\d+)/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
  }
  return fallback;
}
