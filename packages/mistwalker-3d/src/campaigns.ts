/**
 * @mistwalker/3d/campaigns — Lightweight, zero-Three.js entry point
 *
 * Exports declarative campaign map specs and blueprint/wall compilers without
 * pulling Three.js or the 3D WebGL viewport into MistWalker 3.0's initial 2D bundle.
 */

export {
  CAMPAIGN_MAP_SPECS,
  getCampaignBlueprintById,
} from './components/dungeon3d/campaignBlueprintsData';

export {
  compileCampaignMapToBlueprint,
  compileRoomsAndPortalsToWalls,
  type AnimatedFeatureSpec,
  type DeclarativeCampaignMapSpec,
  type RoomSpec,
  type PortalSpec,
} from './components/dungeon3d/blueprintCompiler';

export type {
  AnimatedFeatureLike,
  AnimatedFeatureTypeLike,
  WallSegment,
  WallType,
  DoorState,
  Scene3DState,
  Scene3DPlatform,
  Scene3DProp,
  WaterSurfaceModeLike,
} from './contract';
