---
name: subtle-map-animation
description: >-
  Guides the design, authoring, tuning, and integration of pixel-aware WebGL2
  subtle battlemap animations in MistWalker 3.0. Use when animating static D&D
  battlemaps (dungeons, coastal keeps, spelljammers, astral/lava/water maps),
  adding new MapShaderPreset entries, extending WebGLMapShaderKonvaImage shaders,
  or tuning AI Auto-Animate shader prompts without breaking grid, walls, Fog of War,
  or scene mechanics.
---

# Subtle Map Animation Skill (MistWalker 3.0 WebGL2 Engine)

This skill codifies the architecture, shader design patterns, and visual-quality guardrails proven across **Three Moons Dungeon**, **Coastal Keep 6K**, and **Nautiloid Spelljammer**.

---

## 1. Core Architectural Rule: Layer-1 Konva WebGL2 Compositing

Never bake looping MP4/WebM videos or float unaligned DOM overlays over a battlemap. Always render subtle map animations directly on **Konva Layer 1** (`<Layer listening={false}>`) via `WebGLMapShaderKonvaImage`:

- **100% Pixel-for-Pixel Alignment**: Passes the exact same `width`, `height`, and `getImageTransform(targetW, targetH, mapRotation)` as the static `<KonvaImage>`. Grid, walls, doors, tokens, portals, audio sources, JB2A FX, and scene functions require zero offset math.
- **Fog of War Safe**: Sits *underneath* `DynamicLightingLayer`, so unrevealed rooms remain pitch-black.
- **Zero Input Interference**: `listening={false}` on Layer 1 guarantees pointer/drag/pan/zoom/wall/token events are never intercepted.
- **Tiny Sync Footprint**: Syncs to Player View as lightweight `MapShaderPreset` JSON + `mapShaderEnabled` boolean over `SYNC_STATE`.
- **Mandatory GPU & Stability Settings**:
  1. `preserveDrawingBuffer: true` on `getContext('webgl2', ...)` — prevents black flashes when Konva redraws during pan/zoom between animation ticks.
  2. Cap animation loop at **~30 FPS** (`elapsedMs >= 33`) and pause when `document.hidden === true`.
  3. Clamp uploaded texture dimensions to `gl.getParameter(gl.MAX_TEXTURE_SIZE)` (downscale via offscreen 2D canvas only if exceeded) and cap renderbuffer long edge at `min(3072, MAX_RENDERBUFFER_SIZE)` while preserving exact aspect ratio.
  4. Draw frame 0 synchronously before swapping `<KonvaImage image={...}>` to the WebGL canvas (zero black frame on mount).
  5. Handle `webglcontextlost` and CORS `texImage2D` errors by falling back cleanly to the static `HTMLImageElement`.
  6. Keep `useEffect` keyed on `[image]` (reading `presetRef.current` every frame) so live slider edits update uniforms immediately with zero shader recompilation.

---

## 2. Pixel-Aware Effect Palette (`MapShaderFeatureType`)

Every zone uses normalized coordinates (`x: 0..100`, `y: 0..100`, `radius: 0.5..35` relative to `min(width, height)`, `aspect: 0.4..2.5`).

| Type | Code | Best For | Key Tuning Guidance |
| :--- | :---: | :--- | :--- |
| **`pulse_glow`** | `1` | Glowing chambers, altars, runes, helms, pits, torches | Uses `floorMask = smoothstep(0.10, 0.36, lum)` + `color-dodge` so dark stone walls stay dark while floors/glows breathe. Use `aspect > 1` for elongated rooms. |
| **`shimmer`** | `2` | Orbs, mirrors, brine tanks, portals, celestial orreries | Perturbs interior pixels with FBM refraction + periodic diagonal glass sheen + soft rim corona. Keep `radius` tight to the glass/liquid rim. |
| **`water`** | `3` | Localized springs, basins, fountains, brine pools | Masks UV ripple + Voronoi caustics to blue/cyan pixels (`baseCol.b - baseCol.r * 0.65`) so adjacent dry stone stays sharp. |
| **`fog`** | `4` | Canyons, gorges, crypt floors, chasms | **Anti-Washout Rule**: Never use bright grey `#cbd5e1` at high opacity (`0.55+`) over combat areas. Use cool slate (`#94a3b8` or darker) at low opacity (`0.18–0.28`) so zoomed-in floors stay crisp. |
| **`glint`** | `5` | Treasure chests, gems, gold seals, crystal orreries | Dormant ~78% of the cycle; fires a brief anamorphic 4-point star flare. Keep `radius` small (`1.5–3.0%`). |
| **`cloud_sheen`** | `6` | Open-air courtyards, skylights, polished rotundas | Slow FBM skylight/cloud shadow drift (`speed: 0.35–0.55`, `opacity: 0.5–0.7`). |

---

## 3. Chroma-Key Global Passes (Dry-Surface Protected)

When a map has an expansive animated environment surrounding crisp structures or floating cutouts, use a **chroma-keyed global pass** instead of huge overlapping circles:

1. **`globalWater` (`u_globalWater`)** — *Coastal keeps, islands, moats, flooded dungeons*:
   - Key: `cyanScore = min(baseCol.b - baseCol.r, baseCol.g - baseCol.r * 0.72)`.
   - Applies gentle UV ripples + Voronoi caustics strictly to cyan/turquoise/sky-blue water.
   - **Dry-Surface Re-Check**: After sampling `uvSample`, re-evaluate `dispCyan` on the sampled pixel and `mix(baseCol, col, safeWater)` so shorelines, bridges, and floating tower cutouts never warp or bleed.
2. **`globalAstral` (`u_globalAstral`)** — *Spelljammers, Nautiloids, Astral Sea, cosmic/planar maps*:
   - Key: `astralScore = min(baseCol.r, baseCol.b) - baseCol.g * 0.92`.
   - Protects neutral slate-grey ship decks (`R ≈ G ≈ B`), warm wooden crates (`R > G > B`), and cyan pools (`B, G > R`).
   - Drives slow FBM nebula drift, filament luminescence breathing, and a procedural twinkling starfield strictly in the purple/magenta void—with the same dry-deck re-check so hull edges stay razor-sharp.
3. **`spores` (`u_spores`)** — Subtle map-wide procedural bokeh dust motes / stardust.

---

## 4. Integration Checklist & Known Pitfalls

When adding a hardcoded preset in `src/data/mapShaderPresets.ts` or extending the engine:

1. **SVG Placeholder Guard**: `getMapShaderPreset()` must immediately return `null` if `imageFile.startsWith('data:image/svg+xml')` so error placeholder SVGs never get animated.
2. **Filename-First Matching**: Match exact tracked filenames *before* generic scene-title regexes so multi-level chapters (e.g., Three Moons Dungeon vs. Three Moons Vault/Coastal Keep) never collide.
3. **Auto-Recovery Pairing**: If a scene's original upload URL was ephemeral on Render, add an auto-recovery entry in `src/App.tsx` pointing to its tracked asset in `/uploads/...` or `/assets/maps/...` (both on `imageStatus === 'failed'` and when recovering from a cached placeholder SVG).
4. **Vision Contrast Rule**: In `src/components/DynamicLightingLayer.tsx`, standard player vision must only carve away Fog of War—never paint a `source-over` cream/yellow veil over normal player vision polygons (restrict warm ambient glow strictly to `glow-*` and `torch-*` light emitters using `soft-light`).
5. **In-App Studio**: DMs can animate any map live via **Map Animation Studio** (`src/components/MapShaderStudioPanel.tsx`), which supports **AI Auto-Animate** (`/api/ai/animate-map`), live zone editing, click-on-map placement, scene persistence (`scene.mapShaderConfig`), and real-time Player View sync.
