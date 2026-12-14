import type {
  FreeWall3DCandidate,
  WallArchitecturalAnalysis,
  WallForgeConceptResponse,
  WallForgeFreeSearchResponse,
  WallForgeLibraryEntry,
  WallForgeMeshyStartResponse,
  WallStripSampleResult,
} from './wallForgeTypes';

export interface WallForgeClientConfig {
  apiBase?: string;
}

function baseUrl(apiBase = '/api/3d'): string {
  return apiBase.replace(/\/+$/, '');
}

export async function generateWallConcept(
  sample: WallStripSampleResult,
  opts: {
    apiBase?: string;
    sceneTitle: string;
    materialLabel: string;
    gridSize: number;
    customPrompt?: string;
    forceRegenerate?: boolean;
    geminiApiKey?: string;
  }
): Promise<WallForgeConceptResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.geminiApiKey?.trim()) {
    headers['x-gemini-key'] = opts.geminiApiKey.trim();
  }
  const res = await fetch(`${baseUrl(opts.apiBase)}/wall-forge/generate-concept`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      stripBase64: sample.stripDataUrl,
      sceneTitle: opts.sceneTitle,
      wallId: sample.wallId,
      materialLabel: opts.materialLabel,
      fallbackTier: sample.fallbackTier,
      isSyntheticReference: sample.isSyntheticReference,
      aspectRatioHint: sample.aspectRatioHint,
      wallLengthSquares: sample.wallLengthPx / Math.max(24, opts.gridSize),
      dominantHex: sample.metrics.dominantHex,
      customPrompt: opts.customPrompt || '',
      stripHash: sample.stripHash || '',
      forceRegenerate: Boolean(opts.forceRegenerate),
    }),
  });
  const data = (await res.json()) as WallForgeConceptResponse;
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Concept generation failed (${res.status})`);
  }
  return data;
}

export async function importPersonalGeminiConcept(
  conceptBase64: string,
  sample: WallStripSampleResult | null,
  opts: {
    apiBase?: string;
    sceneTitle: string;
    materialLabel: string;
    title?: string;
  }
): Promise<WallForgeConceptResponse> {
  const res = await fetch(`${baseUrl(opts.apiBase)}/wall-forge/import-concept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conceptBase64,
      stripBase64: sample?.stripDataUrl || null,
      sceneTitle: opts.sceneTitle,
      wallId: sample?.wallId || 'wall',
      materialLabel: opts.materialLabel,
      title: opts.title || '',
    }),
  });
  const data = (await res.json()) as WallForgeConceptResponse;
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to import personal Gemini image (${res.status})`);
  }
  return data;
}

export async function searchFreeWallMatches(
  wallSlug: string,
  analysis: WallArchitecturalAnalysis,
  opts: { apiBase?: string; threshold?: number; geminiApiKey?: string } = {}
): Promise<WallForgeFreeSearchResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.geminiApiKey?.trim()) {
    headers['x-gemini-key'] = opts.geminiApiKey.trim();
  }
  const res = await fetch(`${baseUrl(opts.apiBase)}/wall-forge/search-free`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      wallSlug,
      analysis,
      threshold: opts.threshold ?? 82,
    }),
  });
  const data = (await res.json()) as WallForgeFreeSearchResponse;
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Free 3D search failed (${res.status})`);
  }
  return data;
}

export async function adoptFreeWallMatch(
  wallSlug: string,
  candidate: FreeWall3DCandidate,
  analysis?: WallArchitecturalAnalysis,
  opts: { apiBase?: string } = {}
): Promise<{ glbUrl: string; source: 'local_cache' | 'free_library' }> {
  const res = await fetch(`${baseUrl(opts.apiBase)}/wall-forge/adopt-free`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallSlug, candidate, analysis }),
  });
  const data = (await res.json()) as any;
  if (!res.ok || !data.success || !data.glbUrl) {
    throw new Error(data.error || `Failed to adopt free 3D wall (${res.status})`);
  }
  return { glbUrl: data.glbUrl, source: data.source || 'free_library' };
}

export async function startMeshyWallForge(
  wallSlug: string,
  opts: { apiBase?: string; polycount?: number; forceRegenerate?: boolean } = {}
): Promise<WallForgeMeshyStartResponse> {
  const res = await fetch(`${baseUrl(opts.apiBase)}/wall-forge/forge-meshy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallSlug,
      polycount: opts.polycount ?? 18000,
      forceRegenerate: Boolean(opts.forceRegenerate),
    }),
  });
  const data = (await res.json()) as WallForgeMeshyStartResponse;
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Meshy forge start failed (${res.status})`);
  }
  return data;
}

export async function pollMeshyWallTask(
  taskId: string,
  slug: string,
  analysis?: WallArchitecturalAnalysis,
  opts: { apiBase?: string; stripHash?: string } = {}
): Promise<WallForgeMeshyStartResponse> {
  const qs = new URLSearchParams({
    slug,
    title: analysis?.title || 'Forged 3D Wall',
    material: analysis?.material || 'stone',
    features: (analysis?.features || []).join(','),
    ...(opts.stripHash ? { stripHash: opts.stripHash } : {}),
  });
  const res = await fetch(
    `${baseUrl(opts.apiBase)}/wall-forge/meshy-task/${encodeURIComponent(taskId)}?${qs.toString()}`
  );
  const data = (await res.json()) as WallForgeMeshyStartResponse;
  if (!res.ok) {
    throw new Error(data.error || `Meshy poll failed (${res.status})`);
  }
  return data;
}

export async function fetchWallForgeLibrary(
  apiBase = '/api/3d'
): Promise<WallForgeLibraryEntry[]> {
  try {
    const res = await fetch(`${baseUrl(apiBase)}/wall-forge/library`);
    if (!res.ok) return [];
    const data = (await res.json()) as { success?: boolean; entries?: WallForgeLibraryEntry[] };
    return Array.isArray(data.entries) ? data.entries : [];
  } catch {
    return [];
  }
}

export async function updateWallLibraryEntry(
  slug: string,
  patch: { title?: string; tags?: string[]; favorite?: boolean },
  apiBase = '/api/3d'
): Promise<WallForgeLibraryEntry[]> {
  const res = await fetch(`${baseUrl(apiBase)}/wall-forge/library/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = (await res.json()) as { success?: boolean; entries?: WallForgeLibraryEntry[]; error?: string };
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to update wall library entry (${res.status})`);
  }
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function deleteWallLibraryEntry(
  slug: string,
  apiBase = '/api/3d'
): Promise<WallForgeLibraryEntry[]> {
  const res = await fetch(`${baseUrl(apiBase)}/wall-forge/library/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
  });
  const data = (await res.json()) as { success?: boolean; entries?: WallForgeLibraryEntry[]; error?: string };
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to delete wall library entry (${res.status})`);
  }
  return Array.isArray(data.entries) ? data.entries : [];
}
