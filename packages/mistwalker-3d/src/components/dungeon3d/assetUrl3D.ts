/**
 * Resolves static 3D asset paths (/assets/models3d/*, /assets/dungeon3d/*, /assets/draco/*)
 * against an optional CDN base URL (VITE_3D_ASSET_BASE_URL, e.g. Cloudflare R2 public bucket).
 *
 * - Local dev (VITE_3D_ASSET_BASE_URL unset): returns the root-relative path unchanged.
 * - Cloud / Render with R2 CDN: prefixes static 3D paths with the edge CDN origin.
 */
const RAW_BASE =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_3D_ASSET_BASE_URL) || '';

export const ASSET_3D_BASE_URL: string = String(RAW_BASE).trim().replace(/\/+$/, '');

const CDN_ELIGIBLE_PREFIXES = ['/assets/models3d/', '/assets/dungeon3d/', '/assets/draco/'];

export function resolve3DAssetUrl(url: string): string {
  if (!url || !ASSET_3D_BASE_URL) return url;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (CDN_ELIGIBLE_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    return `${ASSET_3D_BASE_URL}${url}`;
  }
  return url;
}
