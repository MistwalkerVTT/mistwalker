/**
 * Shared Battlemap WebP Optimization URL Helper
 *
 * Routes large local battlemaps (/assets/dungeon3d/campaigns/*.png and /uploads/*)
 * through the server's Sharp-backed /api/map-optimized WebP cache while keeping
 * canonical scene.mapUrl values untouched for Firestore persistence.
 */

export type MapPerformanceTier = 'performance' | 'balanced' | 'ultra';

export interface OptimizeBattlemapOptions {
  performanceMode?: MapPerformanceTier;
  /**
   * When true (e.g., DM 2D Konva stage where image naturalWidth/naturalHeight
   * directly defines canvas coordinates), use max=4096 so PNGs up to 4K keep
   * 100% identical pixel dimensions while still benefiting from WebP compression.
   */
  preserveExactDimensions?: boolean;
  /**
   * For /uploads/ images in 2D player view, only downscale below 4096 when the
   * scene's true pixel dimensions are known so wall/token/fog coordinates stay locked.
   */
  hasTrueDimensions?: boolean;
}

const OPTIMIZABLE_EXT_RE = /\.(jpe?g|png|webp|jfif)(\?.*)?$/i;

export function getOptimizedBattlemapUrl(
  rawUrl: string | null | undefined,
  options: OptimizeBattlemapOptions = {}
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('/api/map-optimized')) return trimmed;
  if (!OPTIMIZABLE_EXT_RE.test(trimmed)) return trimmed;

  const isCampaign3dMap = trimmed.startsWith('/assets/dungeon3d/campaigns/');
  const isUploadMap = trimmed.startsWith('/uploads/');
  if (!isCampaign3dMap && !isUploadMap) return trimmed;

  const mode = options.performanceMode || 'balanced';

  // Campaign 3D maps: if R2/CDN asset base URL is configured (e.g. Render),
  // serve directly from edge CDN so Node never OOMs resizing 6K textures or 404s.
  if (isCampaign3dMap) {
    const r2Base = (
      (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_3D_ASSET_BASE_URL) || ''
    ).replace(/\/+$/, '');
    if (r2Base) {
      return `${r2Base}${trimmed}`;
    }
    const maxDim = options.preserveExactDimensions
      ? 8192
      : mode === 'performance'
      ? 2560
      : mode === 'ultra'
      ? 8192
      : 4096;
    return `/api/map-optimized?url=${encodeURIComponent(trimmed)}&max=${maxDim}`;
  }

  // Uploaded maps: preserve full resolution in ultra/exact mode, 4096px in balanced, 2560px in performance
  if (isUploadMap && !options.preserveExactDimensions && mode !== 'ultra' && options.hasTrueDimensions) {
    const maxDim = mode === 'performance' ? 2560 : 4096;
    return `/api/map-optimized?url=${encodeURIComponent(trimmed)}&max=${maxDim}`;
  }

  return trimmed;
}
