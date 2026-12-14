export type WallFallbackTier = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WallLine2D {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  wallType?: string;
}

export interface StripQualityMetrics {
  /** Fraction of pixels above near-black void threshold (0..1). */
  nonVoidRatio: number;
  /** Standard deviation of luminance (0..128) — rejects flat/solid fills. */
  luminanceStdDev: number;
  /** Mean gradient magnitude (0..255) — detects stone/masonry/brick edges. */
  edgeEnergy: number;
  /** Composite 0..100 usability score. */
  usableScore: number;
  /** Average RGB hex color of non-void pixels. */
  dominantHex: string;
}

export interface SampledBox2D {
  /** Center of the sampled rectangle in battlemap pixel coordinates. */
  cx: number;
  cy: number;
  /** Width along the wall axis (px). */
  width: number;
  /** Depth perpendicular to the wall axis (px). */
  depth: number;
  /** Angle of the wall axis in radians. */
  angleRad: number;
}

export interface WallStripSampleResult {
  wallId: string;
  /** Base64 PNG data URL of the extracted wall strip (null only on Tier 6). */
  stripDataUrl: string | null;
  /** Pixel dimensions of the extracted strip. */
  stripWidth: number;
  stripHeight: number;
  /** World-space aspect ratio (length / height) for Nano Banana Pro framing. */
  aspectRatioHint: '16:9' | '4:3' | '1:1' | '21:9';
  /** Wall length in pixels. */
  wallLengthPx: number;
  /** Which fallback tier resolved this wall. */
  fallbackTier: WallFallbackTier;
  /** Human-readable explanation of how pixels were sourced. */
  fallbackReason: string;
  /** True when pixels came from an opposite/sibling wall or floor, so AI should synthesize a matching companion rather than literal copy. */
  isSyntheticReference: boolean;
  /** Normal sign (+1 or -1) indicating which side of the line faces the room interior. */
  facingSign: 1 | -1;
  /** Quality metrics of the chosen strip. */
  metrics: StripQualityMetrics;
  /** 128-bit perceptual dHash (32 hex chars) of the strip for zero-credit reuse & concept caching. */
  stripHash?: string;
  /** Visual debug geometry in map pixel coords so Studio can draw the exact sample box. */
  sampledBox: SampledBox2D | null;
  /** Optional debug ray segment if Tier 3 (opposite wall ray-cast) was used. */
  rayCastLine?: { x1: number; y1: number; x2: number; y2: number };
}

export interface WallArchitecturalAnalysis {
  title: string;
  material: string;
  style: string;
  lightingMood: string;
  features: string[];
  searchQueries: string[];
  hasDoorway: boolean;
  hasColumns: boolean;
  summary: string;
}

export interface FreeWall3DCandidate {
  id: string;
  title: string;
  source: 'local_cache' | 'poly_pizza' | 'sketchfab_free' | 'poly_haven';
  thumbnailUrl: string;
  glbUrl?: string;
  downloadUrl?: string;
  attribution?: string;
  license?: string;
  /** 0..100 visual + architectural similarity score assigned by Gemini Vision. */
  similarityScore: number;
  matchReason: string;
  tags?: string[];
}

export interface WallForgeConceptResponse {
  success: boolean;
  cached?: boolean;
  wallSlug: string;
  conceptImageUrl: string;
  conceptBase64?: string;
  sourceStripUrl?: string;
  analysis: WallArchitecturalAnalysis;
  modelUsed: string;
  error?: string;
}

export interface WallForgeFreeSearchResponse {
  success: boolean;
  candidates: FreeWall3DCandidate[];
  bestMatch: FreeWall3DCandidate | null;
  recommendedAction: 'use_free_match' | 'forge_with_meshy';
  threshold: number;
  error?: string;
}

export interface WallForgeMeshyStartResponse {
  success: boolean;
  cached?: boolean;
  status: string;
  progress: number;
  taskId?: string;
  slug: string;
  glbUrl?: string;
  error?: string;
}

export interface WallForgeLibraryEntry {
  slug: string;
  title: string;
  glbUrl?: string;
  renderMode?: 'glb' | 'relief';
  reliefTextureUrl?: string;
  conceptImageUrl?: string;
  sourceStripUrl?: string;
  stripHash?: string;
  source: 'local_cache' | 'free_library' | 'meshy' | 'relief_zero_credit';
  material?: string;
  features?: string[];
  tags?: string[];
  favorite?: boolean;
  createdAt: number;
}

export interface WallStyleCluster {
  clusterId: string;
  slotLetter: string;
  label: string;
  representativeWallId: string;
  memberWallIds: string[];
  stripHash?: string;
  stripDataUrl: string | null;
  avgScore: number;
  dominantHex: string;
  fallbackTier: WallFallbackTier;
}

export interface ContactSheetSlot {
  slotIndex: number;
  slotLetter: string;
  clusterId: string;
  label: string;
  memberWallIds: string[];
  col: number;
  row: number;
}

export interface ContactSheetBundle {
  dataUrl: string;
  cols: number;
  rows: number;
  slots: ContactSheetSlot[];
  prompt: string;
}
