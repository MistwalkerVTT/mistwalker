import type { MiniIdleMotion } from '../../contract';
import type { DeclarativeCampaignMapSpec } from '../../components/dungeon3d/blueprintCompiler';

export type MiniQualityTier = 'exact' | 'proxy' | 'custom';
export type AssetLicenseStatus = 'cc0' | 'cc-by-4.0' | 'audit-before-sale';

export interface BuiltInMini3DEntry {
  id: string;
  label: string;
  category: 'hero' | 'monster' | 'npc';
  url: string;
  format: 'stl' | 'glb' | 'gltf';
  baseColor: string;
  defaultSizeSquares?: number;
  aliases: string[];

  /** Campaign slug ('shared' | 'golden-vault' | 'vecna-eve-of-ruin' | ...) */
  campaign?: string;
  /** Tracks whether this sculpt is an exact match, a thematic proxy, or a custom build */
  quality?: MiniQualityTier;
  /** Fine-tunes auto-scaled XZ footprint (e.g. 1.15 for towering bosses) */
  scaleOverride?: number;
  /** Real-world character height in feet (1 grid unit = 5 ft); scales mini proportionally by Y height */
  targetHeightFt?: number;
  /** Fixes models exported facing +X or -Z instead of +Z (in radians) */
  rotationOffsetY?: number;
  /** Vertical lift above the tabletop base (in grid units) for flyers/hoverers */
  yOffset?: number;
  /** Multiplicative hex color tint (e.g. '#10b981' for jade constructs) */
  materialTint?: string;
  /** Opacity < 1 enables translucent spectral/invisible rendering */
  opacity?: number;
  /** Subtle emissive glow color for bosses, fire fiends, or arcane constructs */
  emissiveColor?: string;
  /** Emissive intensity (defaults to 0.35 when emissiveColor is set) */
  emissiveIntensity?: number;
  /** Procedural idle animation mode */
  idleMotion?: MiniIdleMotion;
  /** Attribution for the 3D sculpt / colorization */
  sourceCredit?: string;
  /** Commercial clearance status for asset auditing before distribution */
  licenseStatus?: AssetLicenseStatus;
  /** Optional commercial licensing notes */
  licenseNotes?: string;
}

export interface CampaignPack {
  id: string;
  name: string;
  shortName: string;
  minis: BuiltInMini3DEntry[];
  mapSpecs: DeclarativeCampaignMapSpec[];
}
