/**
 * No-op production stub for @mistwalker/3d/campaigns.
 * Used automatically when VITE_ENABLE_3D is not set.
 */

export const CAMPAIGN_MAP_SPECS: any[] = [];
export const getCampaignBlueprintById = (_id: string, _cellPx?: number): any => null;
export const compileCampaignMapToBlueprint = (_spec: any, _cellPx?: number): any => null;
export const compileRoomsAndPortalsToWalls = (_rooms: any[], _portals: any[], _cellPx?: number): any[] => [];

export type DeclarativeCampaignMapSpec = any;
export type RoomSpec = any;
export type PortalSpec = any;
