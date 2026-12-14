import * as THREE from 'three';
import {
  computeVisibilityPolygon,
  isLineOfSightBlocked,
  isPointInPolygon,
  type VisibilityPolygon,
  type VisionSource,
} from './utils/geometry3d';
import { isMonsterToken, type VisionConfig, type WallSegment } from '../../contract';

export interface FogRevealCircle {
  x: number;
  y: number;
  radius: number;
}

export interface FogQueryState {
  isFogVisible: boolean;
  reveals: FogRevealCircle[];
  polygonReveals: number[][];
  visionEnabled: boolean;
  explorationMemory: boolean;
  activeFovPolygons: VisibilityPolygon[];
  exploredPolygons: number[][];
  fastExploredLookup?: (px: number, py: number) => boolean;
}

export interface ComputeVisionInput {
  tokens: any[];
  walls: WallSegment[];
  boardAnimatedFeatures?: any[];
  mapWidth: number;
  mapHeight: number;
  gridSize: number;
  isPlayerView: boolean;
  claimedTokenId?: string | null;
  visionEnabled: boolean;
  reveals: FogRevealCircle[];
  polygonReveals: number[][];
}

/**
 * Gathers active 2D vision sources (player/ally tokens, glow lights, and LoS-checked torches)
 * using the exact same rules as the 2D DynamicLightingLayer.
 */
export function computeVisionSourcesFor3D({
  tokens,
  walls,
  boardAnimatedFeatures = [],
  mapWidth,
  mapHeight,
  gridSize,
  isPlayerView,
  claimedTokenId,
  visionEnabled,
  reveals,
  polygonReveals,
}: ComputeVisionInput): VisionSource[] {
  if (!visionEnabled) return [];

  const activeVisionTokens = tokens.filter((t) => {
    if (isPlayerView) {
      if (t.hidden) return false;
      if (claimedTokenId) {
        if (t.id !== claimedTokenId) return false;
      } else if (isMonsterToken(t)) {
        return false;
      }
    }

    const isMonster = isMonsterToken(t);
    const isAlly = t.category === 'ally';

    if (t.visionEnabled === false) return false;
    if (typeof t.visionRadius === 'number' && t.visionRadius <= 0) return false;

    if (t.visionEnabled !== undefined) return t.visionEnabled;
    return !isMonster || isAlly || t.isPlayer === true || t.category === 'character';
  });

  const sources: VisionSource[] = [];
  for (const t of activeVisionTokens) {
    const visionFeet = typeof t.visionRadius === 'number' ? t.visionRadius : 60;
    if (visionFeet <= 0) continue;
    const radiusPx = (visionFeet / 5) * gridSize;
    const angle = t.visionAngle !== undefined ? t.visionAngle : 360;
    const direction = t.visionDirection !== undefined ? t.visionDirection : 0;
    const tokenCenterOffset = ((t.size || 1) * gridSize) / 2;

    sources.push({
      id: t.id,
      x: t.x + tokenCenterOffset,
      y: t.y + tokenCenterOffset,
      radiusPx,
      angleDegrees: angle,
      directionDegrees: direction,
      color: t.visionColor || '#ffd166',
    });

    if (t.glowLight) {
      sources.push({
        id: `glow-${t.id}`,
        x: t.x + tokenCenterOffset,
        y: t.y + tokenCenterOffset,
        radiusPx: (40 / 5) * gridSize,
        angleDegrees: 360,
        directionDegrees: 0,
        color: '#fde68a',
      });
    }
  }

  // Note: Map torches/braziers are decorative lights only and must NEVER penetrate
  // or punch holes through Fog of War. Only player/ally tokens and explicit DM reveals clear fog.
  void boardAnimatedFeatures;
  void reveals;
  void polygonReveals;

  return sources;
}

export function computeFovPolygonsFor3D(
  sources: VisionSource[],
  walls: WallSegment[],
  mapWidth: number,
  mapHeight: number
): VisibilityPolygon[] {
  if (sources.length === 0) return [];
  const dims = { width: mapWidth, height: mapHeight };
  return sources.map((s) => computeVisibilityPolygon(s, walls, dims));
}

/**
 * True if a 2D map-pixel point is currently within active line-of-sight or manual fog reveals.
 * Used to hide enemy minis when they step out of active sight (even in explored memory).
 */
export function isPointCurrentlyVisible(px: number, py: number, state: FogQueryState): boolean {
  if (!state.isFogVisible) return true;

  for (const rev of state.reveals) {
    const dx = px - rev.x;
    const dy = py - rev.y;
    if (dx * dx + dy * dy <= rev.radius * rev.radius) return true;
  }

  for (const poly of state.polygonReveals) {
    if (poly.length >= 6 && isPointInPolygon(px, py, poly)) return true;
  }

  if (state.visionEnabled) {
    for (const fov of state.activeFovPolygons) {
      if (fov.points.length >= 6 && isPointInPolygon(px, py, fov.points)) return true;
    }
  }

  return false;
}

/**
 * True if a 2D map-pixel point has been revealed or explored (active LoS, manual reveal, or exploration memory).
 * Used to keep explored walls, doors, and props visible in dim memory.
 */
export function isPointExplored(px: number, py: number, state: FogQueryState): boolean {
  if (isPointCurrentlyVisible(px, py, state)) return true;

  if (state.visionEnabled && state.explorationMemory) {
    if (state.fastExploredLookup) {
      return state.fastExploredLookup(px, py);
    }
    for (const poly of state.exploredPolygons) {
      if (poly.length >= 6 && isPointInPolygon(px, py, poly)) return true;
    }
  }

  return false;
}

/**
 * Checks whether a wall segment borders at least one explored or currently visible region.
 * Samples slightly on both sides of the wall midpoint along its normal so boundary walls
 * stay visible while unvisited rooms remain completely hidden (no silhouette spoilers).
 */
export function isWallExplored(wall: WallSegment, state: FogQueryState, sampleOffsetPx = 28): boolean {
  if (!state.isFogVisible) return true;

  const x1 = wall.p1?.x ?? wall.x1 ?? wall.points?.[0] ?? 0;
  const y1 = wall.p1?.y ?? wall.y1 ?? wall.points?.[1] ?? 0;
  const x2 = wall.p2?.x ?? wall.x2 ?? wall.points?.[2] ?? 0;
  const y2 = wall.p2?.y ?? wall.y2 ?? wall.points?.[3] ?? 0;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * sampleOffsetPx;
  const ny = (dx / len) * sampleOffsetPx;

  // Sample 5 points along the wall segment plus normal offsets on both sides
  // so long walls near the frontier are present in the broadphase while the
  // world-space fragment shader handles exact per-pixel emergence.
  for (let i = 0; i <= 4; i++) {
    const t = i * 0.25;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    if (isPointExplored(px, py, state)) return true;
    if (isPointExplored(px + nx, py + ny, state)) return true;
    if (isPointExplored(px - nx, py - ny, state)) return true;
  }
  return false;
}

/**
 * Offscreen 2D canvas -> THREE.CanvasTexture renderer for 3D Fog of War.
 * Encodes unexplored darkness, dim exploration memory, and clear active vision into alpha.
 */
export class FogMaskRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  public readonly prevTexture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private prevCanvas: HTMLCanvasElement;
  private prevCtx: CanvasRenderingContext2D;
  private exploredCanvas: HTMLCanvasElement;
  private exploredCtx: CanvasRenderingContext2D;
  private exploredAlpha: Uint8Array | null = null;
  private exploredW = 0;
  private exploredH = 0;
  private lastExploredPolys: number[][] | null = null;
  private lastExploredCount = -1;
  private hasRenderedOnce = false;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.ctx = this.canvas.getContext('2d')!;

    this.prevCanvas = document.createElement('canvas');
    this.prevCanvas.width = 512;
    this.prevCanvas.height = 512;
    this.prevCtx = this.prevCanvas.getContext('2d')!;

    this.exploredCanvas = document.createElement('canvas');
    this.exploredCanvas.width = 512;
    this.exploredCanvas.height = 512;
    this.exploredCtx = this.exploredCanvas.getContext('2d', { willReadFrequently: true })!;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.flipY = true;

    this.prevTexture = new THREE.CanvasTexture(this.prevCanvas);
    this.prevTexture.minFilter = THREE.LinearFilter;
    this.prevTexture.magFilter = THREE.LinearFilter;
    this.prevTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.prevTexture.wrapT = THREE.ClampToEdgeWrapping;
    this.prevTexture.flipY = true;
  }

  private syncExploredCache(
    exploredPolygons: number[][],
    w: number,
    h: number,
    scale: number,
    wallPaddingPx: number
  ): void {
    if (
      this.lastExploredPolys === exploredPolygons &&
      this.lastExploredCount === exploredPolygons.length &&
      this.exploredW === w &&
      this.exploredH === h
    ) {
      return;
    }

    if (this.exploredCanvas.width !== w || this.exploredCanvas.height !== h) {
      this.exploredCanvas.width = w;
      this.exploredCanvas.height = h;
    }

    const eCtx = this.exploredCtx;
    eCtx.clearRect(0, 0, w, h);

    if (exploredPolygons.length > 0) {
      eCtx.fillStyle = '#ffffff';
      eCtx.strokeStyle = '#ffffff';
      eCtx.lineWidth = wallPaddingPx;
      eCtx.lineJoin = 'round';
      eCtx.lineCap = 'round';
      for (const pts of exploredPolygons) {
        if (pts.length < 6) continue;
        eCtx.beginPath();
        eCtx.moveTo(pts[0] * scale, pts[1] * scale);
        for (let i = 2; i < pts.length; i += 2) {
          eCtx.lineTo(pts[i] * scale, pts[i + 1] * scale);
        }
        eCtx.closePath();
        eCtx.fill();
        eCtx.stroke();
      }
      const imgData = eCtx.getImageData(0, 0, w, h).data;
      const alphaBuf = new Uint8Array(w * h);
      for (let i = 0, j = 3; i < alphaBuf.length; i++, j += 4) {
        alphaBuf[i] = imgData[j];
      }
      this.exploredAlpha = alphaBuf;
    } else {
      this.exploredAlpha = null;
    }

    this.exploredW = w;
    this.exploredH = h;
    this.lastExploredPolys = exploredPolygons;
    this.lastExploredCount = exploredPolygons.length;
  }

  /**
   * O(1) lookup against the rasterized exploration-memory buffer.
   */
  public isPointExploredFast(px: number, py: number, mapWidth: number, mapHeight: number): boolean {
    if (!this.exploredAlpha || this.exploredW <= 0 || this.exploredH <= 0) return false;
    const gx = Math.max(0, Math.min(this.exploredW - 1, Math.round((px / Math.max(1, mapWidth)) * (this.exploredW - 1))));
    const gy = Math.max(0, Math.min(this.exploredH - 1, Math.round((py / Math.max(1, mapHeight)) * (this.exploredH - 1))));
    return this.exploredAlpha[gy * this.exploredW + gx] > 16;
  }

  public update(params: {
    mapWidth: number;
    mapHeight: number;
    gridSize?: number;
    isFogVisible: boolean;
    isPlayerView: boolean;
    visionConfig: VisionConfig;
    reveals: FogRevealCircle[];
    polygonReveals: number[][];
    activeFovPolygons: VisibilityPolygon[];
    exploredPolygons: number[][];
    currentBlend?: number;
  }): boolean {
    const {
      mapWidth,
      mapHeight,
      gridSize = 50,
      isFogVisible,
      isPlayerView,
      visionConfig,
      reveals,
      polygonReveals,
      activeFovPolygons,
      exploredPolygons,
      currentBlend = 1.0,
    } = params;

    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(1, mapWidth, mapHeight));
    const w = Math.max(64, Math.round(mapWidth * scale));
    const h = Math.max(64, Math.round(mapHeight * scale));
    // Pad outward by >0.55 grid cells past the wall centerline so fog of war always sits
    // on the opposite/far side of 3D walls & buttresses instead of slicing them off.
    const wallPaddingPx = Math.max(18, Math.round(gridSize * 1.15 * scale));

    const resized = this.canvas.width !== w || this.canvas.height !== h;
    if (resized) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.prevCanvas.width = w;
      this.prevCanvas.height = h;
      this.hasRenderedOnce = false;
    } else if (this.hasRenderedOnce) {
      // Snapshot the currently displayed fog state into prevCanvas for smooth temporal transitions
      const pCtx = this.prevCtx;
      if (currentBlend >= 0.98) {
        pCtx.globalCompositeOperation = 'copy';
        pCtx.globalAlpha = 1;
        pCtx.drawImage(this.canvas, 0, 0);
        pCtx.globalCompositeOperation = 'source-over';
      } else if (currentBlend > 0.01) {
        pCtx.globalCompositeOperation = 'source-over';
        pCtx.globalAlpha = currentBlend;
        pCtx.drawImage(this.canvas, 0, 0);
        pCtx.globalAlpha = 1;
      }
      this.prevTexture.needsUpdate = true;
    }

    this.syncExploredCache(
      visionConfig.enabled && visionConfig.explorationMemory ? exploredPolygons : [],
      w,
      h,
      scale,
      wallPaddingPx
    );

    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    if (!isFogVisible) {
      if (!this.hasRenderedOnce) {
        this.prevCtx.clearRect(0, 0, w, h);
        this.prevTexture.needsUpdate = true;
        this.hasRenderedOnce = true;
      }
      this.texture.needsUpdate = true;
      return true;
    }

    const baseDarkness = isPlayerView
      ? (visionConfig.darknessOpacity ?? 1.0)
      : (visionConfig.dmPreviewMode ? 0.95 : 0.52);

    // 1. Base unexplored shroud
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(6, 8, 16, ${baseDarkness})`;
    ctx.fillRect(0, 0, w, h);

    // 2. Exploration memory (dimly visible previously visited areas via cached blit)
    if (visionConfig.enabled && visionConfig.explorationMemory && exploredPolygons.length > 0) {
      const rawDimOpacity = visionConfig.dimVisionOpacity ?? 0.5;
      const effectiveDimOpacity =
        !isPlayerView && !visionConfig.dmPreviewMode
          ? Math.min(rawDimOpacity, baseDarkness * 0.45)
          : rawDimOpacity;
      const clearFraction = Math.max(0, Math.min(1, 1 - effectiveDimOpacity / Math.max(0.05, baseDarkness)));

      if (clearFraction > 0.01) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = clearFraction;
        ctx.drawImage(this.exploredCanvas, 0, 0);
        ctx.globalAlpha = 1;
      }
    }

    // 3. Clear active reveals & dynamic FOV
    ctx.globalCompositeOperation = 'destination-out';

    // 3a. Brush circle reveals (soft radial edge)
    for (const rev of reveals) {
      const rx = rev.x * scale;
      const ry = rev.y * scale;
      const rr = Math.max(2, rev.radius * scale);
      const grad = ctx.createRadialGradient(rx, ry, rr * 0.72, rx, ry, rr);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3b. Manual polygon room reveals (padded past wall thickness so walls stay fully visible)
    ctx.fillStyle = 'rgba(255,255,255,1)';
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = wallPaddingPx;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const poly of polygonReveals) {
      if (poly.length < 6) continue;
      ctx.beginPath();
      ctx.moveTo(poly[0] * scale, poly[1] * scale);
      for (let i = 2; i < poly.length; i += 2) {
        ctx.lineTo(poly[i] * scale, poly[i + 1] * scale);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3c. Dynamic FOV polygons with soft radial falloff
    if (visionConfig.enabled) {
      for (const fov of activeFovPolygons) {
        if (fov.points.length < 6) continue;
        const cx = fov.center.x * scale;
        const cy = fov.center.y * scale;
        const cr = Math.max(4, fov.radius * scale);

        const grad = ctx.createRadialGradient(cx, cy, cr * 0.72, cx, cy, cr);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.9, 'rgba(255,255,255,0.92)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.fillStyle = grad;
        ctx.strokeStyle = grad;
        ctx.lineWidth = wallPaddingPx;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fov.points[0] * scale, fov.points[1] * scale);
        for (let i = 2; i < fov.points.length; i += 2) {
          ctx.lineTo(fov.points[i] * scale, fov.points[i + 1] * scale);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    const shouldAnimate = this.hasRenderedOnce;
    if (!this.hasRenderedOnce) {
      this.prevCtx.globalCompositeOperation = 'copy';
      this.prevCtx.drawImage(this.canvas, 0, 0);
      this.prevCtx.globalCompositeOperation = 'source-over';
      this.prevTexture.needsUpdate = true;
      this.hasRenderedOnce = true;
    }
    this.texture.needsUpdate = true;
    return shouldAnimate;
  }

  public dispose(): void {
    this.texture.dispose();
    this.prevTexture.dispose();
  }
}

/**
 * Creates a wall-top ("roofline") animated 3D mist shroud mesh.
 * Sits flush with the tops of extruded dungeon walls so unexplored chambers are sealed
 * from above with rolling dark mist while explored & active rooms remain open to look into.
 */
export function createFogMistMesh(
  planeW: number,
  planeH: number,
  fogTexture: THREE.Texture,
  prevFogTexture?: THREE.Texture,
  sharedUniforms?: SharedWorldFogUniforms,
  elevationY = 1.92
): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const geo = new THREE.PlaneGeometry(planeW, planeH, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uFogMap: { value: fogTexture },
      uPrevFogMap: { value: prevFogTexture ?? fogTexture },
      uFogBlend: sharedUniforms ? sharedUniforms.uFogBlend : { value: 1.0 },
      uFogDiscardUnexplored: sharedUniforms ? sharedUniforms.uFogDiscardUnexplored : { value: 1.0 },
      uTime: { value: 0 },
      uPlaneSize: { value: new THREE.Vector2(planeW, planeH) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uFogMap;
      uniform sampler2D uPrevFogMap;
      uniform float uFogBlend;
      uniform float uFogDiscardUnexplored;
      uniform float uTime;
      uniform vec2 uPlaneSize;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float currA = texture2D(uFogMap, vUv).a;
        float prevA = texture2D(uPrevFogMap, vUv).a;
        float rawAlpha = mix(prevA, currA, clamp(uFogBlend, 0.0, 1.0));

        vec2 worldUv = vUv * uPlaneSize * 0.24;
        float n1 = noise(worldUv + vec2(uTime * 0.045, uTime * 0.025));
        float n2 = noise(worldUv * 2.2 - vec2(uTime * 0.032, -uTime * 0.038));
        float n3 = noise(worldUv * 4.3 + vec2(-uTime * 0.02, uTime * 0.04));
        float swirl = n1 * 0.55 + n2 * 0.30 + n3 * 0.15;

        // In player perspective, keep explored memory open from above (dimmed on geometry below)
        // and seal unexplored chambers cleanly above wall merlons/finials with opaque BG3 velvet-black shadow.
        float edgeBreakup = (swirl - 0.5) * 0.14;
        float topAlpha = uFogDiscardUnexplored > 0.5
          ? smoothstep(0.46, 0.78, rawAlpha + edgeBreakup)
          : smoothstep(0.35, 0.65, rawAlpha + edgeBreakup) * 0.58;

        if (topAlpha < 0.015) discard;

        vec3 deepVoid = vec3(0.004, 0.005, 0.009);
        vec3 mistHighlight = vec3(0.014, 0.018, 0.030);
        vec3 color = mix(deepVoid, mistHighlight, swirl * 0.35 * topAlpha);

        gl_FragColor = vec4(color, topAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = elevationY;
  mesh.renderOrder = 6;

  return {
    mesh,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

/**
 * Injects world-UV fog darkening into a MeshStandardMaterial (e.g., terrainRelief)
 * so raised 3D hills/mountains in unexplored areas do not poke above the flat mist plane.
 */
export function attachFogToTerrainMaterial(
  material: THREE.MeshStandardMaterial,
  fogTexture: THREE.Texture
): { uFogActive: { value: number } } {
  const uFogActive = { value: 1.0 };
  const prevOnBeforeCompile = material.onBeforeCompile;
  const prevCacheKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile.call(material, shader, renderer);
    }
    shader.uniforms.uFogMap = { value: fogTexture };
    shader.uniforms.uFogActive = uFogActive;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFogUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFogUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uFogMap;\nuniform float uFogActive;\nvarying vec2 vFogUv;'
      )
      .replace(
        '#include <dithering_fragment>',
        `if (uFogActive > 0.5) {
          float fAlpha = texture2D(uFogMap, vFogUv).a;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.025, 0.032, 0.062), fAlpha);
        }
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () =>
    `${prevCacheKey ? prevCacheKey() : 'std'}-mistwalker-terrain-fog-v1`;
  material.needsUpdate = true;
  return { uFogActive };
}

export interface SharedWorldFogUniforms {
  uFogActive: { value: number };
  uFogPlaneSize: { value: THREE.Vector2 };
  uFogBlend: { value: number };
  uFogDiscardUnexplored: { value: number };
  uFogVoidColor: { value: THREE.Color };
}

/**
 * Injects BG3/Solasta-style world-XZ Fog of War emergence & dimming into any standard
 * Three.js material (floor, terrain, walls, doors, props):
 * - Smoothly blends between previous & current fog masks (rolling darkness transition)
 * - In Player perspective (uFogDiscardUnexplored > 0.5), unexplored geometry smoothly
 *   fades into the exact dark tabletop void and dissolves via Bayer 4x4 dither discard
 *   (no flat floor tarp, no walls popping out of nowhere, zero transparency sort bugs).
 * - In explored memory, geometry dims & desaturates into a cool nocturnal memory tint.
 */
export function attachWorldFogToMaterial(
  material: THREE.Material,
  fogTexture: THREE.Texture,
  prevFogTexture: THREE.Texture,
  sharedUniforms: SharedWorldFogUniforms
): void {
  if (
    !(
      material instanceof THREE.MeshStandardMaterial ||
      material instanceof THREE.MeshPhysicalMaterial ||
      material instanceof THREE.MeshLambertMaterial ||
      material instanceof THREE.MeshPhongMaterial
    )
  ) {
    return;
  }

  const prevOnBeforeCompile = material.onBeforeCompile;
  const prevCacheKey = material.customProgramCacheKey?.bind(material);

  material.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile.call(material, shader, renderer);
    }
    shader.uniforms.uFogMap = { value: fogTexture };
    shader.uniforms.uPrevFogMap = { value: prevFogTexture };
    shader.uniforms.uFogActive = sharedUniforms.uFogActive;
    shader.uniforms.uFogPlaneSize = sharedUniforms.uFogPlaneSize;
    shader.uniforms.uFogBlend = sharedUniforms.uFogBlend;
    shader.uniforms.uFogDiscardUnexplored = sharedUniforms.uFogDiscardUnexplored;
    shader.uniforms.uFogVoidColor = sharedUniforms.uFogVoidColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec2 uFogPlaneSize;\nvarying vec2 vWorldFogUv;\nvarying vec2 vWorldFogXZ;'
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 mwFogLocal = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mwFogLocal = instanceMatrix * mwFogLocal;
        #endif
        vec4 mwFogWorld = modelMatrix * mwFogLocal;
        vWorldFogXZ = mwFogWorld.xz;
        vWorldFogUv = vec2(
          mwFogWorld.x / max(0.001, uFogPlaneSize.x) + 0.5,
          0.5 - mwFogWorld.z / max(0.001, uFogPlaneSize.y)
        );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uFogMap;
        uniform sampler2D uPrevFogMap;
        uniform float uFogActive;
        uniform float uFogBlend;
        uniform float uFogDiscardUnexplored;
        uniform vec3 uFogVoidColor;
        varying vec2 vWorldFogUv;
        varying vec2 vWorldFogXZ;

        float mwFogHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float mwFogNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mwFogHash(i + vec2(0.0, 0.0)), mwFogHash(i + vec2(1.0, 0.0)), u.x),
            mix(mwFogHash(i + vec2(0.0, 1.0)), mwFogHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float mwBayer4(vec2 coord) {
          vec2 p = mod(floor(coord), 4.0);
          float idx = p.x + p.y * 4.0;
          if (idx < 0.5) return 0.03125;
          if (idx < 1.5) return 0.53125;
          if (idx < 2.5) return 0.15625;
          if (idx < 3.5) return 0.65625;
          if (idx < 4.5) return 0.78125;
          if (idx < 5.5) return 0.28125;
          if (idx < 6.5) return 0.90625;
          if (idx < 7.5) return 0.40625;
          if (idx < 8.5) return 0.21875;
          if (idx < 9.5) return 0.71875;
          if (idx < 10.5) return 0.09375;
          if (idx < 11.5) return 0.59375;
          if (idx < 12.5) return 0.96875;
          if (idx < 13.5) return 0.46875;
          if (idx < 14.5) return 0.84375;
          return 0.34375;
        }`
      )
      .replace(
        '#include <dithering_fragment>',
        `if (uFogActive > 0.5) {
          vec2 clampedUv = clamp(vWorldFogUv, 0.0, 1.0);
          float currAlpha = texture2D(uFogMap, clampedUv).a;
          float prevAlpha = texture2D(uPrevFogMap, clampedUv).a;
          float rawAlpha = mix(prevAlpha, currAlpha, clamp(uFogBlend, 0.0, 1.0));

          // Subtle organic noise at the frontier so the fog edge feels painterly, not polygonal
          float frontierBand = smoothstep(0.06, 0.45, rawAlpha) * smoothstep(0.99, 0.70, rawAlpha);
          float edgeNoise = (mwFogNoise(vWorldFogXZ * 1.15) - 0.5) * 0.09 * frontierBand;
          float fAlpha = clamp(rawAlpha + edgeNoise, 0.0, 1.0);

          if (uFogDiscardUnexplored > 0.5) {
            if (fAlpha > 0.955) discard;
            if (fAlpha > 0.82) {
              float dissolveT = (fAlpha - 0.82) / (0.955 - 0.82);
              if (dissolveT > mwBayer4(gl_FragCoord.xy)) discard;
            }
          }

          if (fAlpha > 0.01) {
            float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
            vec3 coolMemory = mix(gl_FragColor.rgb, vec3(luma * 0.78, luma * 0.82, luma * 0.90), clamp(fAlpha * 0.75, 0.0, 0.65));
            float voidMix = uFogDiscardUnexplored > 0.5
              ? smoothstep(0.32, 0.92, fAlpha)
              : clamp(fAlpha * 0.65, 0.0, 0.65);
            gl_FragColor.rgb = mix(coolMemory, uFogVoidColor, voidMix);
          }
        }
        #include <dithering_fragment>`
      );
  };

  material.customProgramCacheKey = () =>
    `${prevCacheKey ? prevCacheKey() : 'std'}-mistwalker-world-fog-v2`;
  material.needsUpdate = true;
}

/**
 * Traverses a Three.js Group/Object3D and attaches world-space Fog of War shading
 * to all standard materials once (tracked via patchedMaterials WeakSet).
 */
export function attachWorldFogToObject3D(
  root: THREE.Object3D,
  fogTexture: THREE.Texture,
  prevFogTexture: THREE.Texture,
  sharedUniforms: SharedWorldFogUniforms,
  patchedMaterials: WeakSet<THREE.Material>
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patchedMaterials.has(mat)) continue;
      patchedMaterials.add(mat);
      attachWorldFogToMaterial(mat, fogTexture, prevFogTexture, sharedUniforms);
    }
  });
}
