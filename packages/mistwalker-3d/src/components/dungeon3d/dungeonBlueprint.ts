import type { AnimatedFeatureLike, RoomAnnotation, SceneToken, WallSegment } from '../../contract';
import type { AnimatedFeatureSpec } from './blueprintCompiler';
import type { DungeonProp } from './props3d';
import type { WaterSurfaceMode } from './waterPlane3D';
import type { PrototypeBiomeId } from './prototypeV2/biomeBackdropV2';

export type CombatantRole = 'hero' | 'melee' | 'ranged' | 'skirmisher' | 'boss';

export interface BlueprintAbility {
  id: string;
  name: string;
  rangeFt: number;
  damageDice: string; // e.g. "1d8+4"
  attackBonus: number;
  vfxRecipeId?: string;
  aoeRadiusFt?: number;
  damageType?: 'slashing' | 'piercing' | 'fire' | 'lightning' | 'radiant' | 'necrotic' | 'force';
  healDice?: string;
  cooldownTurns?: number;
}

export interface BlueprintCombatant {
  id: string;
  name: string;
  team: 'hero' | 'enemy';
  role: CombatantRole;
  gx: number;
  gz: number;
  elevationFt?: number;
  sizeSquares?: number;
  maxHp: number;
  ac: number;
  speedFt: number;
  initiativeBonus?: number;
  visionRangeFt?: number;
  color: string;
  modelUrl?: string;
  zoneId?: string;
  abilities: BlueprintAbility[];
}

export interface BlueprintPlatform {
  id: string;
  label: string;
  /** Grid coordinates (0..gridW, 0..gridH) */
  gx: number;
  gz: number;
  widthSquares: number;
  depthSquares: number;
  elevationFt: number; // 5 ft = 0.65 world units visually
  style: 'timber_bridge' | 'stone_balcony' | 'stone_dais' | 'rune_tile_bridge';
  hasRailings?: boolean;
  vortexBelow?: boolean;
  /** Optional artwork texture sliced across individual 3D bridge tiles */
  tileTextureUrl?: string;
  tileCols?: number;
  tileRows?: number;
  /** 0-indexed [col, row] coordinates of safe tiles when using tileTextureUrl */
  safeTiles?: Array<[number, number]>;
}

export interface BlueprintZone {
  id: string;
  name: string;
  /** Bounds in grid units (0..gridW, 0..gridH) */
  gx: number;
  gz: number;
  widthSquares: number;
  depthSquares: number;
  narration: string;
  ambientMood?: 'normal' | 'catacomb' | 'crypt' | 'barracks' | 'boss';
  isBossRoom?: boolean;
  discovered?: boolean;
}

export interface BlueprintInteractable {
  id: string;
  type: 'chest' | 'mimic' | 'lever' | 'secret_wall' | 'altar' | 'shrine';
  label: string;
  gx: number;
  gz: number;
  targetWallId?: string;
  rewardGold?: number;
  rewardPotions?: number;
  rewardBuff?: string;
  dcPerception?: number;
  triggered?: boolean;
}

export interface Dungeon3DBlueprint {
  id: string;
  title: string;
  subtitle?: string;
  gridW: number;
  gridH: number;
  cellPx: number;
  mapUrl: string;
  heightMapUrl?: string;
  reliefScale: number;
  waterMode: WaterSurfaceMode;
  waterLevel: number;
  biomeId?: PrototypeBiomeId;
  moodLighting?: boolean;
  disableFogOfWar?: boolean;
  walls: WallSegment[];
  platforms: BlueprintPlatform[];
  props: DungeonProp[];
  animatedFeatures?: AnimatedFeatureSpec[];
  zones: BlueprintZone[];
  interactables: BlueprintInteractable[];
  combatants: BlueprintCombatant[];
  /** Optional source metadata when imported read-only from MistWalker 3.0 */
  sourceSceneId?: string;
  rawRoomAnnotations?: RoomAnnotation[];
  rawTokens?: SceneToken[];
  rawAnimatedFeatures?: AnimatedFeatureLike[];
}

/**
 * Converts feet of vertical elevation (e.g. 10 ft archer balcony) to 3D world Y units.
 */
export function elevationFtToWorldY(elevationFt: number): number {
  return (elevationFt / 5) * 0.68;
}
