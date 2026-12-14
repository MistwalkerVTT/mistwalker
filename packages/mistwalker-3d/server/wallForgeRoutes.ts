import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

export interface WallForgeRouterOptions {
  aiAssetsRoot: string;
  getAI: (overrideKey?: string) => GoogleGenAI | null;
}

interface WallLibraryEntry {
  slug: string;
  title: string;
  glbUrl?: string;
  renderMode?: "glb" | "relief";
  reliefTextureUrl?: string;
  conceptImageUrl?: string;
  sourceStripUrl?: string;
  stripHash?: string;
  source: "local_cache" | "free_library" | "meshy" | "relief_zero_credit";
  material?: string;
  features?: string[];
  tags?: string[];
  favorite?: boolean;
  createdAt: number;
}

interface ConceptCacheEntry {
  cacheKey: string;
  wallSlug: string;
  conceptImageUrl: string;
  sourceStripUrl?: string;
  analysis: any;
  modelUsed: string;
  createdAt: number;
}

interface RawCandidate {
  id: string;
  title: string;
  source: "local_cache" | "poly_pizza" | "sketchfab_free" | "poly_haven";
  thumbnailUrl: string;
  glbUrl?: string;
  downloadUrl?: string;
  attribution?: string;
  license?: string;
  tags?: string[];
}

const MESHY_API_BASE = "https://api.meshy.ai";

let polyHavenModelCache: Record<string, any> | null = null;

function sanitizeSlug(raw: string): string {
  return (
    String(raw || "wall")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 56) || "wall"
  );
}

function getMeshyKey(): string {
  return (process.env.MESHY_API_KEY || "").trim();
}

function readLibrary(libFile: string, wallForgeDir: string): WallLibraryEntry[] {
  try {
    if (!fs.existsSync(libFile)) return [];
    const parsed = JSON.parse(fs.readFileSync(libFile, "utf8"));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry: WallLibraryEntry) => {
      const targetUrl = entry?.glbUrl || entry?.reliefTextureUrl || entry?.conceptImageUrl;
      if (!targetUrl) return false;
      const cleanName = path.basename(targetUrl.split("?")[0]);
      return fs.existsSync(path.join(wallForgeDir, cleanName));
    });
  } catch {
    return [];
  }
}

function upsertLibraryEntry(libFile: string, wallForgeDir: string, entry: WallLibraryEntry): void {
  const list = readLibrary(libFile, wallForgeDir).filter((e) => e.slug !== entry.slug);
  list.unshift(entry);
  fs.mkdirSync(wallForgeDir, { recursive: true });
  fs.writeFileSync(libFile, JSON.stringify(list.slice(0, 200), null, 2), "utf8");
}

async function searchPolyHavenModels(queries: string[]): Promise<RawCandidate[]> {
  try {
    if (!polyHavenModelCache) {
      const res = await fetch("https://api.polyhaven.com/assets?type=models");
      if (!res.ok) return [];
      polyHavenModelCache = (await res.json()) as Record<string, any>;
    }
    const tokens = queries
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);

    const scored: Array<{ id: string; meta: any; hits: number }> = [];
    for (const [id, meta] of Object.entries(polyHavenModelCache || {})) {
      const hay = `${id} ${meta?.name || ""} ${(meta?.tags || []).join(" ")} ${(meta?.categories || []).join(" ")}`.toLowerCase();
      if (!/wall|stone|brick|arch|pillar|column|ruin|gate|door|rock|cliff|dungeon|medieval|castle/.test(hay)) {
        continue;
      }
      let hits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) hits++;
      }
      scored.push({ id, meta, hits });
    }

    scored.sort((a, b) => b.hits - a.hits);
    const top = scored.slice(0, 3);
    const results: RawCandidate[] = [];

    for (const item of top) {
      try {
        const filesRes = await fetch(`https://api.polyhaven.com/files/${item.id}`);
        if (!filesRes.ok) continue;
        const filesJson = (await filesRes.json()) as any;
        const glbUrl =
          filesJson?.gltf?.["1k"]?.gltf?.url ||
          filesJson?.gltf?.["2k"]?.gltf?.url ||
          null;
        results.push({
          id: `polyhaven_${item.id}`,
          title: item.meta?.name || item.id.replace(/_/g, " "),
          source: "poly_haven",
          thumbnailUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${item.id}.png?width=320`,
          downloadUrl: glbUrl || undefined,
          attribution: "Poly Haven (CC0)",
          license: "CC0",
          tags: item.meta?.tags || [],
        });
      } catch {
        // skip broken entry
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function searchSketchfabFreeModels(queries: string[]): Promise<RawCandidate[]> {
  try {
    const q = encodeURIComponent(queries[0] || "dungeon stone wall");
    const res = await fetch(
      `https://api.sketchfab.com/v3/search?type=models&downloadable=true&sort_by=-relevance&count=4&q=${q}`
    );
    if (!res.ok) return [];
    const json = (await res.json()) as any;
    const items = Array.isArray(json?.results) ? json.results : [];
    return items.slice(0, 4).map((m: any) => {
      const thumbs = m?.thumbnails?.images || [];
      const bestThumb =
        thumbs.find((t: any) => t.width >= 200 && t.width <= 640)?.url ||
        thumbs[0]?.url ||
        "";
      return {
        id: `sketchfab_${m.uid}`,
        title: m.name || "Sketchfab Wall",
        source: "sketchfab_free" as const,
        thumbnailUrl: bestThumb,
        downloadUrl: `https://api.sketchfab.com/v3/models/${m.uid}/download`,
        attribution: m?.user?.displayName ? `${m.user.displayName} (Sketchfab)` : "Sketchfab",
        license: m?.license?.label || "CC",
        tags: Array.isArray(m?.tags) ? m.tags.map((t: any) => t.name).slice(0, 6) : [],
      };
    });
  } catch {
    return [];
  }
}

async function fetchImageAsBase64(url: string): Promise<{ mimeType: string; data: string } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4 * 1024 * 1024) return null;
    return { mimeType: contentType.split(";")[0], data: buf.toString("base64") };
  } catch {
    return null;
  }
}

/**
 * Mounts the 3D Wall Forge Engine routes under `/wall-forge/*` on the 3D router.
 * Strictly isolated to MistWalker 3D — never modifies 2D state.
 */
export function registerWallForgeRoutes(
  router: express.Router,
  options: WallForgeRouterOptions
): void {
  const wallForgeDir = path.join(options.aiAssetsRoot, "wall-forge");
  const publicPrefix = "/assets/dungeon3d/ai/wall-forge";
  const libraryFile = path.join(wallForgeDir, "library.json");
  const conceptCacheFile = path.join(wallForgeDir, "concept-cache.json");

  const readConceptCache = (): Record<string, ConceptCacheEntry> => {
    try {
      if (!fs.existsSync(conceptCacheFile)) return {};
      return JSON.parse(fs.readFileSync(conceptCacheFile, "utf8")) || {};
    } catch {
      return {};
    }
  };

  const writeConceptCacheEntry = (entry: ConceptCacheEntry) => {
    const cache = readConceptCache();
    cache[entry.cacheKey] = entry;
    fs.mkdirSync(wallForgeDir, { recursive: true });
    fs.writeFileSync(conceptCacheFile, JSON.stringify(cache, null, 2), "utf8");
  };

  /**
   * GET /api/3d/wall-forge/library
   * Lists all locally cached forged/adopted/relief 3D walls.
   */
  router.get("/wall-forge/library", (_req, res) => {
    const entries = readLibrary(libraryFile, wallForgeDir);
    res.json({ success: true, entries });
  });

  /**
   * PATCH /api/3d/wall-forge/library/:slug
   * Rename a library wall, update its tags, or toggle favorite status.
   */
  router.patch("/wall-forge/library/:slug", (req, res) => {
    const slug = sanitizeSlug(String(req.params.slug || ""));
    const { title, tags, favorite } = req.body || {};
    const list = readLibrary(libraryFile, wallForgeDir);
    const idx = list.findIndex((e) => e.slug === slug);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: "Library wall not found." });
    }
    const updated: WallLibraryEntry = {
      ...list[idx],
      ...(typeof title === "string" && title.trim() ? { title: title.trim().slice(0, 80) } : {}),
      ...(Array.isArray(tags) ? { tags: tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) } : {}),
      ...(typeof favorite === "boolean" ? { favorite } : {}),
    };
    list[idx] = updated;
    fs.mkdirSync(wallForgeDir, { recursive: true });
    fs.writeFileSync(libraryFile, JSON.stringify(list, null, 2), "utf8");
    return res.json({ success: true, entry: updated, entries: list });
  });

  /**
   * DELETE /api/3d/wall-forge/library/:slug
   * Removes an entry from library.json (and deletes its local asset files if present).
   */
  router.delete("/wall-forge/library/:slug", (req, res) => {
    const slug = sanitizeSlug(String(req.params.slug || ""));
    const list = readLibrary(libraryFile, wallForgeDir);
    const remaining = list.filter((e) => e.slug !== slug);
    fs.mkdirSync(wallForgeDir, { recursive: true });
    fs.writeFileSync(libraryFile, JSON.stringify(remaining, null, 2), "utf8");
    for (const suffix of [".glb", "_concept.png", "_strip.png"]) {
      const p = path.join(wallForgeDir, `${slug}${suffix}`);
      if (fs.existsSync(p)) {
        try {
          fs.unlinkSync(p);
        } catch {
          // ignore unlink error
        }
      }
    }
    return res.json({ success: true, entries: remaining });
  });

  /**
   * POST /api/3d/wall-forge/generate-concept
   * Stage 2: Sends the extracted 2D wall strip to Nano Banana Pro (gemini-3-pro-image)
   * to synthesize a clean 3D miniature/terrain wall concept render + structured architectural tags.
   */
  router.post("/wall-forge/generate-concept", async (req, res) => {
    const {
      stripBase64,
      sceneTitle = "dungeon",
      wallId = "wall",
      materialLabel = "Weathered Dungeon Stone",
      fallbackTier = 0,
      isSyntheticReference = false,
      aspectRatioHint = "16:9",
      wallLengthSquares = 4,
      dominantHex = "#57534e",
      customPrompt = "",
      stripHash = "",
      forceRegenerate = false,
    } = req.body || {};

    // Zero-credit concept cache check by perceptual stripHash + material + prompt
    const cacheKey = stripHash
      ? `${String(stripHash)}|${String(materialLabel).toLowerCase().trim()}|${String(customPrompt).toLowerCase().trim()}`
      : "";
    if (cacheKey && !forceRegenerate) {
      const cached = readConceptCache()[cacheKey];
      if (cached && cached.wallSlug) {
        const conceptPath = path.join(wallForgeDir, `${cached.wallSlug}_concept.png`);
        if (fs.existsSync(conceptPath)) {
          return res.json({
            success: true,
            cached: true,
            wallSlug: cached.wallSlug,
            conceptImageUrl: cached.conceptImageUrl,
            sourceStripUrl: cached.sourceStripUrl,
            analysis: cached.analysis,
            modelUsed: `${cached.modelUsed} (cached)`,
          });
        }
      }
    }

    const clientKey = req.headers["x-gemini-key"] as string | undefined;
    const ai = options.getAI(clientKey);
    if (!ai) {
      return res.status(503).json({
        success: false,
        error: "GEMINI_API_KEY is not configured on the server (required for Nano Banana Pro).",
      });
    }

    fs.mkdirSync(wallForgeDir, { recursive: true });
    const slug = sanitizeSlug(`${sceneTitle}_${wallId}_${Date.now().toString(36).slice(-4)}`);

    const cleanStrip =
      typeof stripBase64 === "string"
        ? stripBase64.replace(/^data:image\/[^;]+;base64,/, "")
        : null;

    let sourceStripUrl: string | undefined;
    if (cleanStrip) {
      const stripName = `${slug}_strip.png`;
      fs.writeFileSync(path.join(wallForgeDir, stripName), Buffer.from(cleanStrip, "base64"));
      sourceStripUrl = `${publicPrefix}/${stripName}`;
    }

    const lengthDesc = `${Math.max(1, Math.round(Number(wallLengthSquares) || 4))} tabletop grid squares wide (${Math.round((Number(wallLengthSquares) || 4) * 5)} ft)`;

    const referenceInstruction =
      fallbackTier === 6 || !cleanStrip
        ? `Create a bespoke dark fantasy tabletop 3D dungeon wall segment (${lengthDesc}) in the style of "${materialLabel}" for the scene "${sceneTitle}". Dominant stone/material tone: ${dominantHex}.`
        : isSyntheticReference
          ? `The attached image is a top-down reference patch from a nearby wall or adjacent floor in the same dungeon room (fallback tier ${fallbackTier}). Synthesize a matching companion 3D sculpted dungeon wall segment (${lengthDesc}) that belongs to the exact same architectural set, stone masonry color, weathering, moss, and lighting palette, without literally duplicating unique props.`
          : `The attached image is a cropped top-down strip of an exact dungeon wall from a 2D battlemap. Faithfully reconstruct this exact wall as a sculpted 3D tabletop miniature terrain wall segment (${lengthDesc}). Preserve every visible architectural feature in its exact left-to-right position: recessed doorways, stone blocks, flanking columns, skull brackets, cracks, cobwebs, moss, and exact color/lighting palette.`;

    const nanoPrompt = [
      referenceInstruction,
      "Render as a high-detail 3D tabletop terrain asset (D&D / Warhammer miniature architecture) on a clean dark charcoal studio background with subtle ground grid, photographed from a slight three-quarter front hero angle so its depth, relief, thickness, and front face are all clearly readable for Image-to-3D conversion.",
      "Single standalone horizontal wall piece resting on a flat narrow stone base strip, crisp silhouette, realistic PBR weathered stone/masonry textures, no floating text, no UI, no characters, no roof.",
      customPrompt ? `Additional art direction: ${String(customPrompt).trim()}` : "",
    ]
      .filter(Boolean)
      .join(" ");

    try {
      const contents: any = cleanStrip
        ? [
            { inlineData: { mimeType: "image/png", data: cleanStrip } },
            { text: nanoPrompt },
          ]
        : nanoPrompt;

      let conceptBuffer: Buffer | null = null;
      let modelUsed = "gemini-3-pro-image";

      const allowedRatios = new Set(["1:1", "4:3", "16:9", "21:9"]);
      const safeRatio = allowedRatios.has(String(aspectRatioHint)) ? String(aspectRatioHint) : "16:9";

      for (const candidateModel of ["gemini-3-pro-image", "gemini-3.1-flash-image"]) {
        if (conceptBuffer) break;
        try {
          const response = await ai.models.generateContent({
            model: candidateModel,
            contents,
            config: { imageConfig: { aspectRatio: safeRatio } },
          });
          const parts = response.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              conceptBuffer = Buffer.from(part.inlineData.data, "base64");
              modelUsed = candidateModel;
              break;
            }
          }
        } catch (err: any) {
          console.warn(`[wall-forge/generate-concept] ${candidateModel} failed:`, err?.message || err);
        }
      }

      if (!conceptBuffer) {
        return res.status(502).json({
          success: false,
          error: "Nano Banana Pro did not return a concept image. Check Gemini API quota/key.",
        });
      }

      const conceptName = `${slug}_concept.png`;
      fs.writeFileSync(path.join(wallForgeDir, conceptName), conceptBuffer);
      const conceptImageUrl = `${publicPrefix}/${conceptName}?t=${Date.now()}`;
      const conceptBase64 = conceptBuffer.toString("base64");

      // Extract structured architectural tags for the Free 3D Search Gate
      let analysis = {
        title: `${materialLabel} Wall`,
        material: String(materialLabel),
        style: "dark fantasy dungeon",
        lightingMood: "weathered mossy stone",
        features: ["stone masonry"],
        searchQueries: [`dungeon ${materialLabel} wall`, "medieval stone wall"],
        hasDoorway: false,
        hasColumns: false,
        summary: `3D sculpted ${materialLabel} wall segment.`,
      };

      try {
        const tagRes = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
            { inlineData: { mimeType: "image/png", data: conceptBase64 } },
            {
              text: `Analyze this 3D dungeon wall concept image and return strictly valid JSON (no markdown fences) with these exact keys:
{
  "title": "short 3-5 word descriptive asset title",
  "material": "primary material (e.g. mossy ashlar stone, weathered brick, cavern rock)",
  "style": "architectural style (e.g. grimdark dungeon, ancient crypt, gothic temple)",
  "lightingMood": "color & mood",
  "features": ["list of specific architectural details like recessed doorway, skull brackets, fluted columns, cobwebs, iron grate, arches"],
  "searchQueries": ["2-3 short search queries for finding a matching free 3D wall model"],
  "hasDoorway": true/false,
  "hasColumns": true/false,
  "summary": "1 concise sentence describing this wall"
}`,
            },
          ],
        });
        const rawText = (tagRes.text || "").trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        if (rawText.startsWith("{")) {
          const parsed = JSON.parse(rawText);
          analysis = { ...analysis, ...parsed };
        }
      } catch (tagErr: any) {
        console.warn("[wall-forge/generate-concept] Tag extraction fallback:", tagErr?.message || tagErr);
      }

      if (cacheKey) {
        writeConceptCacheEntry({
          cacheKey,
          wallSlug: slug,
          conceptImageUrl: `${publicPrefix}/${conceptName}`,
          sourceStripUrl,
          analysis,
          modelUsed,
          createdAt: Date.now(),
        });
      }

      return res.json({
        success: true,
        cached: false,
        wallSlug: slug,
        conceptImageUrl,
        sourceStripUrl,
        analysis,
        modelUsed,
      });
    } catch (error: any) {
      console.error("[wall-forge/generate-concept] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to generate Nano Banana Pro wall concept.",
      });
    }
  });

  /**
   * POST /api/3d/wall-forge/import-concept
   * $0 Personal Gemini Subscription Bridge: saves a 3D wall image pasted/dropped from
   * gemini.google.com to disk so it works with Free 3D Search, 3D Relief Walls, and Meshy
   * without calling any billed Gemini API.
   */
  router.post("/wall-forge/import-concept", async (req, res) => {
    const {
      conceptBase64,
      stripBase64,
      sceneTitle = "dungeon",
      wallId = "wall",
      materialLabel = "Weathered Dungeon Stone",
      title = "",
    } = req.body || {};

    const cleanConcept =
      typeof conceptBase64 === "string"
        ? conceptBase64.replace(/^data:image\/[^;]+;base64,/, "")
        : "";
    if (!cleanConcept) {
      return res.status(400).json({
        success: false,
        error: "Missing pasted or uploaded concept image.",
      });
    }

    try {
      fs.mkdirSync(wallForgeDir, { recursive: true });
      const slug = sanitizeSlug(`${sceneTitle}_${wallId}_${Date.now().toString(36).slice(-4)}`);
      const conceptName = `${slug}_concept.png`;
      fs.writeFileSync(path.join(wallForgeDir, conceptName), Buffer.from(cleanConcept, "base64"));
      const conceptImageUrl = `${publicPrefix}/${conceptName}?t=${Date.now()}`;

      let sourceStripUrl: string | undefined;
      if (typeof stripBase64 === "string" && stripBase64.length > 20) {
        const cleanStrip = stripBase64.replace(/^data:image\/[^;]+;base64,/, "");
        const stripName = `${slug}_strip.png`;
        fs.writeFileSync(path.join(wallForgeDir, stripName), Buffer.from(cleanStrip, "base64"));
        sourceStripUrl = `${publicPrefix}/${stripName}`;
      }

      const analysis = {
        title: String(title || `${materialLabel} Wall`).trim(),
        material: String(materialLabel),
        style: "dark fantasy dungeon",
        lightingMood: "custom personal Gemini render",
        features: ["custom 3d wall"],
        searchQueries: [`dungeon ${materialLabel} wall`, "medieval stone wall"],
        hasDoorway: false,
        hasColumns: false,
        summary: "Imported from your personal Gemini subscription ($0 API cost).",
      };

      // Save immediately into the local Wall Library as a reusable $0 Relief wall
      upsertLibraryEntry(libraryFile, wallForgeDir, {
        slug,
        title: analysis.title,
        renderMode: "relief",
        reliefTextureUrl: `${publicPrefix}/${conceptName}`,
        conceptImageUrl: `${publicPrefix}/${conceptName}`,
        sourceStripUrl,
        source: "relief_zero_credit",
        material: analysis.material,
        features: analysis.features,
        tags: [analysis.material, "personal gemini", "relief"],
        favorite: false,
        createdAt: Date.now(),
      });

      return res.json({
        success: true,
        cached: false,
        wallSlug: slug,
        conceptImageUrl,
        sourceStripUrl,
        analysis,
        modelUsed: "Personal Gemini (gemini.google.com — $0)",
      });
    } catch (error: any) {
      console.error("[wall-forge/import-concept] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to save imported Gemini wall image.",
      });
    }
  });

  /**
   * POST /api/3d/wall-forge/search-free
   * Stage 3: Searches local forged wall cache + free 3D repositories (Poly Haven, Sketchfab Free)
   * and uses Gemini Vision to score visual & architectural similarity (0..100) against the
   * Nano Banana Pro concept render before spending Meshy credits.
   */
  router.post("/wall-forge/search-free", async (req, res) => {
    const {
      wallSlug,
      analysis,
      threshold = 82,
    } = req.body || {};

    const queries: string[] = Array.isArray(analysis?.searchQueries) && analysis.searchQueries.length > 0
      ? analysis.searchQueries
      : [`dungeon ${analysis?.material || "stone"} wall`, "medieval stone wall"];

    const conceptPath = wallSlug ? path.join(wallForgeDir, `${sanitizeSlug(wallSlug)}_concept.png`) : null;
    const conceptB64 =
      conceptPath && fs.existsSync(conceptPath)
        ? fs.readFileSync(conceptPath).toString("base64")
        : null;

    // 1. Gather candidates from Local Forged Library + Poly Haven + Sketchfab Free
    const localEntries = readLibrary(libraryFile, wallForgeDir);
    const localCandidates: RawCandidate[] = localEntries.slice(0, 4).map((e) => ({
      id: `local_${e.slug}`,
      title: e.title,
      source: "local_cache",
      thumbnailUrl: e.conceptImageUrl || e.sourceStripUrl || "",
      glbUrl: e.glbUrl,
      attribution: "Local Wall Forge Library (Free Reuse)",
      license: "Local",
      tags: [e.material || "", ...(e.features || [])].filter(Boolean),
    }));

    const [phCandidates, sfCandidates] = await Promise.all([
      searchPolyHavenModels(queries),
      searchSketchfabFreeModels(queries),
    ]);

    const allCandidates: RawCandidate[] = [...localCandidates, ...phCandidates, ...sfCandidates].slice(0, 8);

    const clientKey = req.headers["x-gemini-key"] as string | undefined;
    const ai = options.getAI(clientKey);

    const scoredCandidates: Array<
      RawCandidate & { similarityScore: number; matchReason: string }
    > = [];

    // Score each candidate with Gemini Vision when available (fast parallel batch)
    if (ai && conceptB64 && allCandidates.length > 0) {
      await Promise.all(
        allCandidates.map(async (cand) => {
          let thumbData: { mimeType: string; data: string } | null = null;
          if (cand.source === "local_cache" && cand.thumbnailUrl) {
            const localThumbName = path.basename(cand.thumbnailUrl.split("?")[0]);
            const localThumbPath = path.join(wallForgeDir, localThumbName);
            if (fs.existsSync(localThumbPath)) {
              thumbData = {
                mimeType: "image/png",
                data: fs.readFileSync(localThumbPath).toString("base64"),
              };
            }
          } else if (cand.thumbnailUrl && /^https?:\/\//i.test(cand.thumbnailUrl)) {
            thumbData = await fetchImageAsBase64(cand.thumbnailUrl);
          }

          if (!thumbData) {
            scoredCandidates.push({
              ...cand,
              similarityScore: 25,
              matchReason: "Metadata-only match (no preview thumbnail available).",
            });
            return;
          }

          try {
            const evalRes = await ai.models.generateContent({
              model: "gemini-2.5-flash",
              contents: [
                { inlineData: { mimeType: "image/png", data: conceptB64 } },
                { inlineData: { mimeType: thumbData.mimeType, data: thumbData.data } },
                {
                  text: `Compare Image 1 (Target 3D Dungeon Wall) and Image 2 (Candidate Free 3D Model: "${cand.title}").
Score how closely Image 2 matches Image 1 as a drop-in 3D wall replacement on a strict 0-100 scale:
- 85-100: Extremely close match in silhouette, masonry material, doorway/columns/ornaments, and dungeon style.
- 60-84: Similar material/style, missing key bespoke features (like specific doorway, skulls, or trim).
- 0-59: Different geometry, subject, or architectural style.
Return ONLY valid JSON: {"score": number, "reason": "one concise sentence"}`,
                },
              ],
            });
            const txt = (evalRes.text || "").trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
            const parsed = JSON.parse(txt);
            scoredCandidates.push({
              ...cand,
              similarityScore: Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0))),
              matchReason: String(parsed.reason || "Evaluated visually against concept."),
            });
          } catch {
            scoredCandidates.push({
              ...cand,
              similarityScore: 30,
              matchReason: "Could not visually verify similarity.",
            });
          }
        })
      );
    } else {
      for (const cand of allCandidates) {
        scoredCandidates.push({
          ...cand,
          similarityScore: cand.source === "local_cache" ? 65 : 35,
          matchReason: "Keyword match (visual scoring unavailable).",
        });
      }
    }

    scoredCandidates.sort((a, b) => b.similarityScore - a.similarityScore);
    const bestMatch = scoredCandidates[0] || null;
    const numericThreshold = Math.max(50, Math.min(98, Number(threshold) || 82));
    const recommendedAction =
      bestMatch && bestMatch.similarityScore >= numericThreshold && (bestMatch.glbUrl || bestMatch.downloadUrl)
        ? "use_free_match"
        : "forge_with_meshy";

    return res.json({
      success: true,
      candidates: scoredCandidates,
      bestMatch,
      recommendedAction,
      threshold: numericThreshold,
    });
  });

  /**
   * POST /api/3d/wall-forge/adopt-free
   * Adopts a local cache hit or downloads a free CC0 GLB into the local Wall Forge library.
   */
  router.post("/wall-forge/adopt-free", async (req, res) => {
    const {
      wallSlug,
      candidate,
      analysis,
    } = req.body || {};

    if (!candidate) {
      return res.status(400).json({ success: false, error: "Missing candidate" });
    }

    // Local cache hit: return immediately!
    if (candidate.source === "local_cache" && candidate.glbUrl) {
      return res.json({
        success: true,
        source: "local_cache",
        glbUrl: candidate.glbUrl,
      });
    }

    if (!candidate.downloadUrl) {
      return res.status(400).json({
        success: false,
        error: "This free candidate does not expose a direct GLB download URL. Forge exact with Meshy instead.",
      });
    }

    try {
      let targetUrl = String(candidate.downloadUrl);
      const headers: Record<string, string> = {};

      if (candidate.source === "sketchfab_free") {
        const sfToken = (process.env.SKETCHFAB_API_TOKEN || "").trim();
        if (!sfToken) {
          return res.status(400).json({
            success: false,
            error: "SKETCHFAB_API_TOKEN is not set for direct Sketchfab downloads. You can forge exact with Meshy instead.",
          });
        }
        headers.Authorization = `Token ${sfToken}`;
        const metaRes = await fetch(targetUrl, { headers });
        if (!metaRes.ok) throw new Error(`Sketchfab download lookup failed (${metaRes.status})`);
        const metaJson = (await metaRes.json()) as any;
        targetUrl = metaJson?.glb?.url || metaJson?.gltf?.url || "";
        if (!targetUrl) throw new Error("Sketchfab model has no GLB download URL.");
      }

      const fileRes = await fetch(targetUrl);
      if (!fileRes.ok) throw new Error(`Download failed (${fileRes.status})`);
      const buf = Buffer.from(await fileRes.arrayBuffer());

      fs.mkdirSync(wallForgeDir, { recursive: true });
      const slug = sanitizeSlug(wallSlug || candidate.id || `free_wall_${Date.now()}`);
      const filename = `${slug}.glb`;
      fs.writeFileSync(path.join(wallForgeDir, filename), buf);
      const glbUrl = `${publicPrefix}/${filename}?t=${Date.now()}`;

      upsertLibraryEntry(libraryFile, wallForgeDir, {
        slug,
        title: candidate.title || analysis?.title || "Free 3D Wall",
        glbUrl: `${publicPrefix}/${filename}`,
        conceptImageUrl: candidate.thumbnailUrl,
        source: "free_library",
        material: analysis?.material,
        features: analysis?.features,
        createdAt: Date.now(),
      });

      return res.json({
        success: true,
        source: "free_library",
        glbUrl,
      });
    } catch (error: any) {
      console.error("[wall-forge/adopt-free] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to download free 3D wall asset.",
      });
    }
  });

  /**
   * POST /api/3d/wall-forge/forge-meshy
   * Stage 4 (Confirmed): Sends the Nano Banana Pro concept render to Meshy Image-to-3D
   * to generate an exact sculpted PBR .glb wall mesh.
   */
  router.post("/wall-forge/forge-meshy", async (req, res) => {
    const {
      wallSlug,
      polycount = 18000,
      forceRegenerate = false,
    } = req.body || {};

    const slug = sanitizeSlug(wallSlug || `wall_${Date.now()}`);
    const glbPath = path.join(wallForgeDir, `${slug}.glb`);
    const publicUrl = `${publicPrefix}/${slug}.glb`;

    if (!forceRegenerate && fs.existsSync(glbPath)) {
      return res.json({
        success: true,
        cached: true,
        status: "SUCCEEDED",
        progress: 100,
        slug,
        glbUrl: `${publicUrl}?t=${Math.floor(fs.statSync(glbPath).mtimeMs)}`,
      });
    }

    const meshyKey = getMeshyKey();
    if (!meshyKey) {
      return res.status(503).json({
        success: false,
        error: "MESHY_API_KEY is not configured in Mistwalker 3D .env.",
      });
    }

    const conceptPath = path.join(wallForgeDir, `${slug}_concept.png`);
    if (!fs.existsSync(conceptPath)) {
      return res.status(404).json({
        success: false,
        error: "Nano Banana Pro concept image not found. Generate the concept first.",
      });
    }

    try {
      const conceptDataUri = `data:image/png;base64,${fs.readFileSync(conceptPath).toString("base64")}`;
      const createRes = await fetch(`${MESHY_API_BASE}/openapi/v1/image-to-3d`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${meshyKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image_url: conceptDataUri,
          enable_pbr: true,
          should_remesh: true,
          should_texture: true,
          target_polycount: Math.min(30000, Math.max(6000, Number(polycount) || 18000)),
        }),
      });
      const text = await createRes.text();
      if (!createRes.ok) {
        throw new Error(`Meshy image-to-3d failed (${createRes.status}): ${text}`);
      }
      const parsed = JSON.parse(text);
      const taskId = parsed.result || parsed.id;
      return res.json({
        success: true,
        cached: false,
        status: "PENDING",
        progress: 5,
        taskId,
        slug,
      });
    } catch (error: any) {
      console.error("[wall-forge/forge-meshy] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to start Meshy Image-to-3D wall forge.",
      });
    }
  });

  /**
   * GET /api/3d/wall-forge/meshy-task/:taskId?slug=<slug>&title=...&material=...
   * Polls a Meshy Image-to-3D wall task and caches the resulting GLB into the local Wall Forge library.
   */
  router.get("/wall-forge/meshy-task/:taskId", async (req, res) => {
    const meshyKey = getMeshyKey();
    if (!meshyKey) {
      return res.status(503).json({ success: false, error: "MESHY_API_KEY is not configured." });
    }

    const taskId = String(req.params.taskId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const slug = sanitizeSlug(String(req.query.slug || taskId));
    const title = String(req.query.title || "Forged 3D Wall");
    const material = String(req.query.material || "stone");
    const featuresRaw = String(req.query.features || "");
    const stripHash = String(req.query.stripHash || "");

    try {
      const pollRes = await fetch(`${MESHY_API_BASE}/openapi/v1/image-to-3d/${taskId}`, {
        headers: { Authorization: `Bearer ${meshyKey}` },
      });
      const pollText = await pollRes.text();
      if (!pollRes.ok) {
        throw new Error(`Meshy poll failed (${pollRes.status}): ${pollText}`);
      }
      const task = JSON.parse(pollText);
      const status = String(task.status || "IN_PROGRESS").toUpperCase();
      const progress = typeof task.progress === "number" ? task.progress : status === "SUCCEEDED" ? 100 : 25;

      if (status === "FAILED" || status === "EXPIRED" || status === "CANCELED") {
        return res.json({
          success: false,
          status,
          progress,
          error: task.task_error?.message || `Meshy task ${status}`,
        });
      }

      if (status !== "SUCCEEDED") {
        return res.json({
          success: true,
          status,
          progress,
          taskId,
          slug,
        });
      }

      const glbRemoteUrl = task?.output?.model_urls?.glb || task?.model_urls?.glb || null;
      if (!glbRemoteUrl) {
        throw new Error("Meshy succeeded but returned no GLB URL.");
      }

      const glbRes = await fetch(glbRemoteUrl);
      if (!glbRes.ok) {
        throw new Error(`Failed to download Meshy wall GLB (${glbRes.status})`);
      }
      const buf = Buffer.from(await glbRes.arrayBuffer());
      fs.mkdirSync(wallForgeDir, { recursive: true });
      const filename = `${slug}.glb`;
      fs.writeFileSync(path.join(wallForgeDir, filename), buf);

      const glbUrl = `${publicPrefix}/${filename}?t=${Date.now()}`;
      upsertLibraryEntry(libraryFile, wallForgeDir, {
        slug,
        title,
        glbUrl: `${publicPrefix}/${filename}`,
        conceptImageUrl: `${publicPrefix}/${slug}_concept.png`,
        sourceStripUrl: fs.existsSync(path.join(wallForgeDir, `${slug}_strip.png`))
          ? `${publicPrefix}/${slug}_strip.png`
          : undefined,
        source: "meshy",
        material,
        stripHash: stripHash || undefined,
        features: featuresRaw ? featuresRaw.split(",").map((s) => s.trim()).filter(Boolean) : [],
        createdAt: Date.now(),
      });

      return res.json({
        success: true,
        status: "SUCCEEDED",
        progress: 100,
        glbUrl,
        slug,
      });
    } catch (error: any) {
      console.error("[wall-forge/meshy-task] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to poll Meshy wall task.",
      });
    }
  });
}
