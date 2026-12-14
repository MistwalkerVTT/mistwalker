import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { registerWallForgeRoutes } from "./wallForgeRoutes";

export interface Mistwalker3DRouterOptions {
  /** Directory where generated AI wall textures are cached. Defaults to `<moduleRoot>/public/assets/dungeon3d/ai`. */
  aiAssetsDir?: string;
  /** Optional host-supplied Gemini client factory (e.g. MistWalker 3.0's failover pool). */
  getAI?: (overrideKey?: string) => GoogleGenAI;
}

let polyHavenAssetListCache: string[] | null = null;

async function fetchPolyHaven3Variants(
  materialId: string,
  outDir: string,
  publicPrefix: string
): Promise<string[]> {
  if (!polyHavenAssetListCache) {
    const res = await fetch("https://api.polyhaven.com/assets?type=textures");
    if (!res.ok) throw new Error(`Poly Haven list failed: ${res.status}`);
    const json = (await res.json()) as Record<string, any>;
    polyHavenAssetListCache = Object.keys(json);
  }

  const patternMap: Record<string, RegExp> = {
    moonstone_slate: /slate|stone_wall|castle_brick|dark_brick/i,
    lunar_rune: /slate|stone_wall|marble/i,
    crimson_sanctum: /dark_brick|brick_wall|rock_wall/i,
    canyon_cliff: /cliff|rock_wall|rock_face|aerial_rocks/i,
    cavern_rock: /rock_face|rock_wall|cave|rocks/i,
    ashlar_stone: /stone_wall|castle_brick|brick_wall/i,
    mossy_brick: /moss|brick_moss/i,
    crypt_marble: /marble|slate|tile/i,
    timber_plaster: /plaster|wood_plank|timber/i,
    sandstone: /sandstone|adobe|terracotta|mud/i,
    obsidian: /rock_0|basalt|coal|dark_brick/i,
    iron_plate: /metal_plate|rusty_metal|corrugated_iron/i,
    hedge: /moss|leaves|forest_floor/i,
  };

  const rx = patternMap[materialId] || /stone_wall|brick_wall|rock/i;
  let candidates = polyHavenAssetListCache.filter((k) => rx.test(k));
  if (candidates.length < 3) {
    candidates = polyHavenAssetListCache.filter((k) => /stone|brick|rock/i.test(k));
  }

  const picks: string[] = [];
  if (candidates.length > 0) {
    const step = Math.max(1, Math.floor(candidates.length / 3));
    for (let i = 0; i < 3; i++) {
      picks.push(candidates[(i * step) % candidates.length]);
    }
  }

  const urls: string[] = [];
  for (let v = 0; v < picks.length; v++) {
    const assetId = picks[v];
    const filesRes = await fetch(`https://api.polyhaven.com/files/${assetId}`);
    if (!filesRes.ok) continue;
    const filesJson = (await filesRes.json()) as any;
    const diffUrl = filesJson?.Diffuse?.["1k"]?.jpg?.url || filesJson?.Diffuse?.["1k"]?.png?.url;
    if (!diffUrl) continue;

    const imgRes = await fetch(diffUrl);
    if (!imgRes.ok) continue;
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const filename = `${materialId}_v${v}.jpg`;
    fs.writeFileSync(path.join(outDir, filename), buf);
    urls.push(`${publicPrefix}/${filename}?t=${Date.now()}`);
  }
  return urls;
}

function defaultGetAI(overrideKey?: string): GoogleGenAI | null {
  const key = (overrideKey || process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  if (!key || key.length < 15) return null;
  return new GoogleGenAI({ apiKey: key });
}

/**
 * Creates a standalone Express router for @mistwalker/3d endpoints.
 * Mount at `/api/3d` in the host server (only when 3D add-on is enabled).
 */
export function create3DRouter(options: Mistwalker3DRouterOptions = {}): express.Router {
  const router = express.Router();
  router.use(express.json({ limit: "50mb" }));

  const aiAssetsRoot =
    options.aiAssetsDir ||
    (typeof __dirname !== "undefined"
      ? path.resolve(__dirname, "..", "public", "assets", "dungeon3d", "ai")
      : path.resolve(process.cwd(), "public", "assets", "dungeon3d", "ai"));

  /**
   * POST /api/3d/generate-wall-tiles
   * Generates 3 distinct seamless 3D wall texture variants via Gemini/Imagen
   * with automatic Poly Haven CC0 fallback.
   */
  router.post("/generate-wall-tiles", async (req, res) => {
    const {
      sceneTitle = "dungeon",
      materialId = "moonstone_slate",
      materialLabel = "Moonstone Slate",
      mapPreviewBase64,
      forceRegenerate = false,
    } = req.body || {};

    const safeSlug =
      String(sceneTitle)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 48) || "dungeon";
    const safeMat = String(materialId).replace(/[^a-z0-9_]+/gi, "");

    const outDir = path.join(aiAssetsRoot, safeSlug);
    const publicPrefix = `/assets/dungeon3d/ai/${safeSlug}`;
    const expectedFiles = [0, 1, 2].map((v) => ({
      pngPath: path.join(outDir, `${safeMat}_v${v}.png`),
      jpgPath: path.join(outDir, `${safeMat}_v${v}.jpg`),
      pngUrl: `${publicPrefix}/${safeMat}_v${v}.png`,
      jpgUrl: `${publicPrefix}/${safeMat}_v${v}.jpg`,
    }));

    if (
      !forceRegenerate &&
      expectedFiles.every((f) => fs.existsSync(f.pngPath) || fs.existsSync(f.jpgPath))
    ) {
      return res.json({
        success: true,
        cached: true,
        variants: expectedFiles.map((f) => (fs.existsSync(f.pngPath) ? f.pngUrl : f.jpgUrl)),
      });
    }

    fs.mkdirSync(outDir, { recursive: true });
    const clientKey = req.headers["x-gemini-key"] as string | undefined;
    const ai = options.getAI ? options.getAI(clientKey) : defaultGetAI(clientKey);

    const variantInstructions = [
      "Variation 1: primary chiseled masonry pattern matching the map's exact stone color and mortar tone.",
      "Variation 2: weathered variation with subtle hairline cracks, chipped stone edges, and faint moss or age marks.",
      "Variation 3: slightly darker reinforced masonry with subtle carved trim / subtle arcane or architectural detail.",
    ];

    const stripBase64 =
      typeof mapPreviewBase64 === "string"
        ? mapPreviewBase64.replace(/^data:image\/[^;]+;base64,/, "")
        : null;

    const generatedUrls: string[] = [];

    try {
      if (ai) {
        for (let v = 0; v < 3; v++) {
          const prompt = `Generate a strictly flat 2D front-facing orthographic, seamlessly tileable RPG wall texture for a 3D VTT dungeon wall in the style of "${materialLabel}" for the map "${sceneTitle}". ${variantInstructions[v]} Match the color palette, stone/material tone, and fantasy art style of the attached reference battlemap. No perspective, no 3D angle, no harsh directional shadows, even neutral lighting, square 1:1 texture.`;

          const contents: any = stripBase64
            ? [
                { inlineData: { mimeType: "image/jpeg", data: stripBase64 } },
                { text: prompt },
              ]
            : prompt;

          let imgBuffer: Buffer | null = null;
          for (const modelName of ["gemini-3-pro-image", "gemini-3.1-flash-image"]) {
            if (imgBuffer) break;
            try {
              const response = await ai.models.generateContent({
                model: modelName,
                contents,
                config: { imageConfig: { aspectRatio: "1:1" } },
              });
              const parts = response.candidates?.[0]?.content?.parts || [];
              for (const part of parts) {
                if (part.inlineData?.data) {
                  imgBuffer = Buffer.from(part.inlineData.data, "base64");
                  break;
                }
              }
            } catch (err: any) {
              console.warn(`[3d/generate-wall-tiles] ${modelName} v${v} failed:`, err?.message || err);
            }
          }

          if (!imgBuffer) {
            try {
              const imagenRes = await (ai.models as any).generateImages({
                model: "imagen-3.0-generate-002",
                prompt,
                config: { numberOfImages: 1, aspectRatio: "1:1", outputMimeType: "image/png" },
              });
              const b64 = imagenRes.generatedImages?.[0]?.image?.imageBytes;
              if (b64) imgBuffer = Buffer.from(b64, "base64");
            } catch (err2: any) {
              console.warn(`[3d/generate-wall-tiles] imagen-3.0 v${v} failed:`, err2?.message || err2);
            }
          }

          if (imgBuffer) {
            fs.writeFileSync(expectedFiles[v].pngPath, imgBuffer);
            generatedUrls.push(`${expectedFiles[v].pngUrl}?t=${Date.now()}`);
          }
        }
      }

      if (generatedUrls.length === 0) {
        console.log(`[3d/generate-wall-tiles] Falling back to Poly Haven CC0 textures for ${safeMat}...`);
        const phUrls = await fetchPolyHaven3Variants(safeMat, outDir, publicPrefix);
        if (phUrls.length > 0) {
          return res.json({
            success: true,
            cached: false,
            source: "polyhaven-cc0",
            variants: phUrls,
          });
        }
        return res.status(503).json({
          success: false,
          error: "Could not fetch wall tiles; using 3 procedural variants.",
        });
      }

      return res.json({
        success: true,
        cached: false,
        variants: generatedUrls,
      });
    } catch (error: any) {
      console.error("[3d/generate-wall-tiles] Error:", error);
      return res.status(500).json({ error: error.message || "Failed to generate wall tiles" });
    }
  });

  // ---------------------------------------------------------------------------
  // Meshy.ai 3D Mini Forging Proxy (3D-only add-on; never mutates 2D state)
  // ---------------------------------------------------------------------------
  const meshyOutDir = path.join(aiAssetsRoot, "meshy");
  const MESHY_API_BASE = "https://api.meshy.ai";
  const MESHY_MINI_SUFFIX =
    "dark fantasy tabletop miniature, weathered realistic PBR materials, muted grimdark palette, clean silhouette, standing upright in A-pose, no base, no pedestal";

  const getMeshyKey = () => (process.env.MESHY_API_KEY || "").trim();

  const sanitizeMeshySlug = (raw: string) =>
    String(raw || "mini")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 56) || "mini";

  const extractMeshyGlbUrl = (task: any): string | null =>
    task?.output?.model_urls?.glb ||
    task?.output?.glb ||
    task?.output?.rigged_character_glb_url ||
    task?.output?.animation_glb_url ||
    task?.output?.basic_animations?.walking_glb_url ||
    task?.result?.rigged_character_glb_url ||
    task?.result?.basic_animations?.walking_glb_url ||
    task?.model_urls?.glb ||
    null;

  /**
   * GET /api/3d/meshy/status
   * Reports whether MESHY_API_KEY is configured on the server.
   */
  router.get("/meshy/status", (_req, res) => {
    res.json({ configured: getMeshyKey().length > 8 });
  });

  /**
   * POST /api/3d/meshy/forge-mini
   * Starts a Meshy Image-to-3D (when an external/data image is provided) or Text-to-3D job
   * for a 2D token, caching the resulting GLB under public/assets/dungeon3d/ai/meshy/.
   */
  router.post("/meshy/forge-mini", async (req, res) => {
    const {
      tokenName = "hero",
      avatarUrl,
      prompt,
      rig = false,
      polycount = 15000,
      forceRegenerate = false,
    } = req.body || {};

    const slug = sanitizeMeshySlug(tokenName);
    const glbPath = path.join(meshyOutDir, `${slug}.glb`);
    const publicUrl = `/assets/dungeon3d/ai/meshy/${slug}.glb`;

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
        error: "MESHY_API_KEY is not configured on the server.",
      });
    }

    try {
      const headers = {
        Authorization: `Bearer ${meshyKey}`,
        "Content-Type": "application/json",
      };

      const canUseImage =
        typeof avatarUrl === "string" &&
        (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(avatarUrl) ||
          /^https?:\/\//i.test(avatarUrl));

      if (canUseImage && !prompt) {
        const createRes = await fetch(`${MESHY_API_BASE}/openapi/v1/image-to-3d`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            image_url: avatarUrl,
            enable_pbr: true,
            should_remesh: true,
            should_texture: true,
            target_polycount: Math.min(30000, Math.max(5000, Number(polycount) || 15000)),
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
          mode: "image",
          slug,
          rig: Boolean(rig),
          taskId,
        });
      }

      const fullPrompt = `${String(prompt || tokenName).trim()}, ${MESHY_MINI_SUFFIX}`;
      const createRes = await fetch(`${MESHY_API_BASE}/openapi/v2/text-to-3d`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          prompt: fullPrompt,
          ai_model: "latest",
          texture_model: "meshy-7",
          enable_pbr: true,
          should_remesh: true,
          target_polycount: Math.min(30000, Math.max(5000, Number(polycount) || 15000)),
        }),
      });
      const text = await createRes.text();
      if (!createRes.ok) {
        throw new Error(`Meshy text-to-3d failed (${createRes.status}): ${text}`);
      }
      const parsed = JSON.parse(text);
      const taskId = parsed.result || parsed.id;
      return res.json({
        success: true,
        cached: false,
        status: "PENDING",
        progress: 5,
        mode: "text",
        slug,
        rig: Boolean(rig),
        taskId,
      });
    } catch (error: any) {
      console.error("[3d/meshy/forge-mini] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to start Meshy 3D generation",
      });
    }
  });

  /**
   * GET /api/3d/meshy/task/:taskId?mode=text|image|rig&slug=<slug>&rig=0|1
   * Polls a Meshy task, optionally chains Auto-Rigging, and caches the final GLB locally.
   */
  router.get("/meshy/task/:taskId", async (req, res) => {
    const meshyKey = getMeshyKey();
    if (!meshyKey) {
      return res.status(503).json({ success: false, error: "MESHY_API_KEY is not configured." });
    }

    const taskId = String(req.params.taskId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const mode = String(req.query.mode || "text");
    const slug = sanitizeMeshySlug(String(req.query.slug || taskId));
    const wantRig = req.query.rig === "1" || req.query.rig === "true";

    if (!taskId) {
      return res.status(400).json({ success: false, error: "Invalid taskId" });
    }

    try {
      const headers = { Authorization: `Bearer ${meshyKey}` };
      const pollUrl =
        mode === "image"
          ? `${MESHY_API_BASE}/openapi/v1/image-to-3d/${taskId}`
          : `${MESHY_API_BASE}/openapi/v2/tasks/${taskId}`;

      const pollRes = await fetch(pollUrl, { headers });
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
          progress: wantRig && mode !== "rig" ? Math.round(progress * 0.75) : progress,
          mode,
          taskId,
        });
      }

      // If caller requested Auto-Rigging and this wasn't already the rig task, chain into /v2/rigging
      if (wantRig && mode !== "rig") {
        const rigRes = await fetch(`${MESHY_API_BASE}/openapi/v2/rigging`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ input_task_id: taskId, height_meters: 1.75 }),
        });
        const rigText = await rigRes.text();
        if (rigRes.ok) {
          const rigParsed = JSON.parse(rigText);
          const rigTaskId = rigParsed.result || rigParsed.id;
          return res.json({
            success: true,
            status: "RIGGING",
            progress: 78,
            mode: "rig",
            taskId: rigTaskId,
          });
        }
        console.warn("[3d/meshy/task] Rigging failed, falling back to unrigged GLB:", rigText);
      }

      const glbRemoteUrl = extractMeshyGlbUrl(task);
      if (!glbRemoteUrl) {
        throw new Error("Meshy task succeeded but returned no GLB URL.");
      }

      const glbRes = await fetch(glbRemoteUrl);
      if (!glbRes.ok) {
        throw new Error(`Failed to download Meshy GLB (${glbRes.status})`);
      }
      const buf = Buffer.from(await glbRes.arrayBuffer());
      fs.mkdirSync(meshyOutDir, { recursive: true });
      const glbPath = path.join(meshyOutDir, `${slug}.glb`);
      fs.writeFileSync(glbPath, buf);

      return res.json({
        success: true,
        status: "SUCCEEDED",
        progress: 100,
        glbUrl: `/assets/dungeon3d/ai/meshy/${slug}.glb?t=${Date.now()}`,
      });
    } catch (error: any) {
      console.error("[3d/meshy/task] Error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to poll Meshy task",
      });
    }
  });

  // In-place 3D Builder Map persistence (saves directly to data/saved-maps/<slug>.mw3d.json on disk)
  const savedMapsDir = path.resolve(aiAssetsRoot, "../../../../data/saved-maps");
  const sanitizeMapSlug = (raw: string): string =>
    String(raw || "mistwalker_3d_map")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 64) || "mistwalker_3d_map";

  router.post("/builder-maps/save", (req, res) => {
    try {
      const body = req.body as { slug?: string; map?: Record<string, unknown> };
      const mapData = body?.map;
      if (!mapData || mapData.format !== "mistwalker-3d-map") {
        return res.status(400).json({ ok: false, error: "Invalid mistwalker-3d-map payload." });
      }
      const slug = sanitizeMapSlug(body.slug || String(mapData.sceneTitle || "mistwalker_3d_map"));
      fs.mkdirSync(savedMapsDir, { recursive: true });
      const targetPath = path.join(savedMapsDir, `${slug}.mw3d.json`);
      fs.writeFileSync(targetPath, JSON.stringify(mapData, null, 2), "utf8");
      return res.json({
        ok: true,
        slug,
        fileName: `${slug}.mw3d.json`,
        savedAt: Date.now(),
      });
    } catch (error: any) {
      console.error("[3d/builder-maps/save] Error:", error);
      return res.status(500).json({ ok: false, error: error?.message || "Failed to save map file" });
    }
  });

  router.get("/builder-maps/:slug", (req, res) => {
    try {
      const slug = sanitizeMapSlug(req.params.slug);
      const targetPath = path.join(savedMapsDir, `${slug}.mw3d.json`);
      if (!fs.existsSync(targetPath)) {
        return res.status(404).json({ ok: false, error: "Saved map not found" });
      }
      const raw = fs.readFileSync(targetPath, "utf8");
      return res.json({ ok: true, slug, map: JSON.parse(raw) });
    } catch (error: any) {
      return res.status(500).json({ ok: false, error: error?.message || "Failed to load saved map" });
    }
  });

  // Mount 3D Wall Forge Engine routes (Nano Banana Pro -> Free 3D Search -> Meshy Image-to-3D)
  registerWallForgeRoutes(router, {
    aiAssetsRoot,
    getAI: (overrideKey?: string) => (options.getAI ? options.getAI(overrideKey) : defaultGetAI(overrideKey)),
  });

  return router;
}
