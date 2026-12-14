import * as THREE from 'three';
import { applyMiniWashDrybrushShader } from './grimdarkShaders';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { resolve3DAssetUrl } from './assetUrl3D';
import type { MiniIdleMotion, Model3DRef } from '../../contract';

export type MiniAnimState = 'idle' | 'walk' | 'run' | 'attack' | 'cast' | 'hit' | 'death';
export type StandeeStyle3D = 'sculpted_relief' | 'paper_standee' | 'acrylic_medallion' | 'flat_pog';

export interface LoadedMini {
  id: string;
  name: string;
  group: THREE.Group;
  gridX: number;
  gridZ: number;
  sizeSquares: number;
  color: string;
  ringMesh?: THREE.Mesh;
  tickIdle?: (elapsedSec: number) => void;
  /** True when the loaded GLB contains skeletal/node AnimationClips (e.g. from Meshy Auto-Rig). */
  hasSkeletalAnimations?: boolean;
  /** Raw clip names embedded in the GLB. */
  animationNames?: string[];
  /** Plays a semantic animation state if a matching clip exists; returns true when played. */
  playAnimation?: (state: MiniAnimState, options?: { loop?: boolean; fadeSec?: number }) => boolean;
  /** Advances the internal THREE.AnimationMixer by dtSec. */
  tickAnimation?: (dtSec: number) => void;
  dispose: () => void;
}

export interface MiniBuildOptions {
  id: string;
  name: string;
  sizeSquares?: number;
  color?: string;
  gridX?: number;
  gridZ?: number;
  scale?: number;
  targetHeightFt?: number;
  rotationOffsetY?: number;
  yOffset?: number;
  materialTint?: string;
  opacity?: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  idleMotion?: MiniIdleMotion;
  assumeZUp?: boolean;
  /** Visual style when falling back to a 2D token standee (or when standee mode is forced). */
  standeeStyle?: StandeeStyle3D;
}

const stlLoader = new STLLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(resolve3DAssetUrl('/assets/draco/'));
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
const texLoader = new THREE.TextureLoader();

const DB_NAME = 'mw3d_model_cache';
const STORE_NAME = 'buffers';
const memoryBufferCache = new Map<string, ArrayBuffer>();

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function fetchModelBufferWithCache(url: string): Promise<ArrayBuffer> {
  const isDev = Boolean(import.meta.env?.DEV);
  if (!isDev) {
    const mem = memoryBufferCache.get(url);
    if (mem) return mem;

    const db = await openCacheDb();
    if (db) {
      const cached = await new Promise<ArrayBuffer | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(url);
          req.onsuccess = () => resolve(req.result instanceof ArrayBuffer ? req.result : null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (cached) {
        memoryBufferCache.set(url, cached);
        return cached;
      }
    }
  }

  const res = await fetch(resolve3DAssetUrl(url), isDev ? { cache: 'no-store' } : undefined);
  if (!res.ok) {
    throw new Error(`Failed to fetch 3D model (${res.status}): ${url}`);
  }
  const buf = await res.arrayBuffer();
  if (!isDev) {
    memoryBufferCache.set(url, buf);
    const db = await openCacheDb();
    if (db) {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(buf, url);
      } catch {
        // Ignore quota/write errors in cache
      }
    }
  }

  return buf;
}

function createBaseAndRing(sizeSquares: number, color: string) {
  const baseRadius = sizeSquares * 0.46;
  const baseGeo = new THREE.CylinderGeometry(baseRadius, baseRadius * 1.04, 0.045, 28);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
    metalness: 0.3,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.0225;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;

  const ringGeo = new THREE.RingGeometry(baseRadius * 0.88, baseRadius * 1.04, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.048;

  return {
    baseMesh,
    ringMesh,
    disposeBase: () => {
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}

/**
 * Updates a mini's base ring color/scale to reflect selection or active combat turn.
 */
export function setMiniHighlightState(
  mini: LoadedMini,
  options: { selected?: boolean; isActiveTurn?: boolean }
) {
  if (!mini.ringMesh) return;
  const mat = mini.ringMesh.material as THREE.MeshBasicMaterial;
  if (options.isActiveTurn) {
    mat.color.set('#facc15'); // bright gold turn ring
    mini.ringMesh.scale.setScalar(1.12);
  } else if (options.selected) {
    mat.color.set('#38bdf8'); // sky-blue selection ring
    mini.ringMesh.scale.setScalar(1.08);
  } else {
    mat.color.set(mini.color);
    mini.ringMesh.scale.setScalar(1.0);
  }
}

/**
 * Parses an STL ArrayBuffer into a grounded, auto-scaled Three.js Group.
 */
export function buildMiniFromStlBuffer(
  buffer: ArrayBuffer,
  options: MiniBuildOptions
): LoadedMini {
  const sizeSquares = options.sizeSquares ?? 1;
  const color = options.color ?? '#f59e0b';
  const gridX = options.gridX ?? 0;
  const gridZ = options.gridZ ?? 0;

  const rawGeo = stlLoader.parse(buffer);
  rawGeo.computeVertexNormals();
  rawGeo.computeBoundingBox();

  const bbox = rawGeo.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bbox.getSize(size);
  bbox.getCenter(center);

  // Standard 3D-print STLs (Hero Forge, MZ4250, tabletop minis) are Z-up; rotate to Y-up
  if (options.assumeZUp !== false) {
    rawGeo.rotateX(-Math.PI / 2);
    rawGeo.computeBoundingBox();
    rawGeo.boundingBox!.getSize(size);
    rawGeo.boundingBox!.getCenter(center);
  }

  rawGeo.translate(-center.x, -rawGeo.boundingBox!.min.y, -center.z);

  const footprint = Math.max(size.x, size.z, 0.001);
  const scale =
    options.targetHeightFt && options.targetHeightFt > 0
      ? ((options.targetHeightFt / 5) * (options.scale ?? 1)) / Math.max(size.y, 0.001)
      : (sizeSquares * 0.82 * (options.scale ?? 1)) / footprint;
  rawGeo.scale(scale, scale, scale);

  const miniMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.86),
    roughness: 0.62,
    metalness: 0.28,
  });
  applyMiniWashDrybrushShader(miniMat);

  const mesh = new THREE.Mesh(rawGeo, miniMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const baseMeshY = 0.04 + (options.yOffset ?? 0);
  mesh.position.y = baseMeshY;
  if (options.rotationOffsetY) {
    mesh.rotation.y = options.rotationOffsetY;
  }
  if (options.materialTint) {
    miniMat.color.multiply(new THREE.Color(options.materialTint));
  }
  if (options.opacity !== undefined && options.opacity < 0.99) {
    miniMat.transparent = true;
    miniMat.opacity = options.opacity;
    miniMat.depthWrite = false;
  }
  if (options.emissiveColor) {
    miniMat.emissive = new THREE.Color(options.emissiveColor);
    miniMat.emissiveIntensity = options.emissiveIntensity ?? 0.35;
  }

  const { baseMesh, ringMesh, disposeBase } = createBaseAndRing(sizeSquares, color);

  const group = new THREE.Group();
  group.name = `mini-${options.id}`;
  group.userData = { miniId: options.id, tokenId: options.id };
  group.add(baseMesh, ringMesh, mesh);
  group.position.set(gridX, 0, gridZ);

  const phase = (options.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 31) * 0.21;
  const baseEmissiveIntensity = miniMat.emissiveIntensity;
  const tickIdle =
    options.idleMotion === 'hover'
      ? (elapsedSec: number) => {
          mesh.position.y = baseMeshY + Math.sin(elapsedSec * 2.4 + phase) * 0.07;
        }
      : options.idleMotion === 'pulse'
      ? (elapsedSec: number) => {
          miniMat.emissiveIntensity =
            baseEmissiveIntensity * (0.75 + 0.45 * Math.sin(elapsedSec * 3.1 + phase));
        }
      : undefined;

  return {
    id: options.id,
    name: options.name,
    group,
    gridX,
    gridZ,
    sizeSquares,
    color,
    ringMesh,
    tickIdle,
    dispose: () => {
      rawGeo.dispose();
      miniMat.dispose();
      disposeBase();
    },
  };
}

/**
 * Parses a GLB/GLTF ArrayBuffer into a grounded, auto-scaled Three.js Group.
 */
export async function buildMiniFromGlbBuffer(
  buffer: ArrayBuffer,
  options: MiniBuildOptions
): Promise<LoadedMini> {
  const sizeSquares = options.sizeSquares ?? 1;
  const color = options.color ?? '#f59e0b';
  const gridX = options.gridX ?? 0;
  const gridZ = options.gridZ ?? 0;

  const gltf = await gltfLoader.parseAsync(buffer, '');
  const modelRoot = gltf.scene;

  const box = new THREE.Box3().setFromObject(modelRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const footprint = Math.max(size.x, size.z, 0.001);
  const scale =
    options.targetHeightFt && options.targetHeightFt > 0
      ? ((options.targetHeightFt / 5) * (options.scale ?? 1)) / Math.max(size.y, 0.001)
      : (sizeSquares * 0.82 * (options.scale ?? 1)) / footprint;

  modelRoot.scale.multiplyScalar(scale);
  modelRoot.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(modelRoot);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  modelRoot.position.x -= scaledCenter.x;
  modelRoot.position.z -= scaledCenter.z;
  const baseRootY = modelRoot.position.y - (scaledBox.min.y - 0.04) + (options.yOffset ?? 0);
  modelRoot.position.y = baseRootY;

  if (options.rotationOffsetY) {
    modelRoot.rotation.y += options.rotationOffsetY;
  }

  const tintColor = options.materialTint ? new THREE.Color(options.materialTint) : null;
  const emissiveCol = options.emissiveColor ? new THREE.Color(options.emissiveColor) : null;
  const emissiveBase = options.emissiveIntensity ?? 0.35;
  const pulseMaterials: THREE.MeshStandardMaterial[] = [];

  modelRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const rawMat of mats) {
        if (!rawMat) continue;
        const std = rawMat as THREE.MeshStandardMaterial;
        if (tintColor && std.color) {
          std.color.multiply(tintColor);
        }
        if (options.opacity !== undefined && options.opacity < 0.99) {
          std.transparent = true;
          std.opacity = options.opacity;
          std.depthWrite = false;
        }
        if (emissiveCol && 'emissive' in std) {
          std.emissive = emissiveCol.clone();
          std.emissiveIntensity = emissiveBase;
          pulseMaterials.push(std);
        }
        std.needsUpdate = true;
      }
    }
  });

  const { baseMesh, ringMesh, disposeBase } = createBaseAndRing(sizeSquares, color);

  const group = new THREE.Group();
  group.name = `mini-${options.id}`;
  group.userData = { miniId: options.id, tokenId: options.id };
  group.add(baseMesh, ringMesh, modelRoot);
  group.position.set(gridX, 0, gridZ);

  const phase = (options.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 31) * 0.21;
  const tickIdle =
    options.idleMotion === 'hover'
      ? (elapsedSec: number) => {
          modelRoot.position.y = baseRootY + Math.sin(elapsedSec * 2.4 + phase) * 0.08;
        }
      : options.idleMotion === 'pulse' && pulseMaterials.length > 0
      ? (elapsedSec: number) => {
          const factor = 0.72 + 0.48 * Math.sin(elapsedSec * 3.1 + phase);
          for (const mat of pulseMaterials) {
            mat.emissiveIntensity = emissiveBase * factor;
          }
        }
      : undefined;

  // Wire optional skeletal/node AnimationMixer when the GLB embeds animations (e.g. Meshy Auto-Rig)
  let mixer: THREE.AnimationMixer | null = null;
  let playAnimation: LoadedMini['playAnimation'];
  let tickAnimation: LoadedMini['tickAnimation'];
  let animationNames: string[] | undefined;

  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(modelRoot);
    animationNames = gltf.animations.map((c) => c.name || 'clip');

    const matchClip = (patterns: RegExp[]): THREE.AnimationClip | undefined => {
      for (const rx of patterns) {
        const found = gltf.animations.find((c) => rx.test(c.name || ''));
        if (found) return found;
      }
      return undefined;
    };

    const clipMap: Partial<Record<MiniAnimState, THREE.AnimationClip>> = {
      idle: matchClip([/idle/i, /breath/i, /stand/i, /wait/i]),
      walk: matchClip([/walk/i, /stride/i, /march/i]),
      run: matchClip([/run/i, /sprint/i, /jog/i, /walk/i]),
      attack: matchClip([/attack/i, /slash/i, /strike/i, /swing/i, /melee/i, /punch/i, /fight/i]),
      cast: matchClip([/cast/i, /spell/i, /magic/i, /channel/i, /attack/i]),
      hit: matchClip([/hit/i, /recoil/i, /hurt/i, /damage/i, /impact/i]),
      death: matchClip([/death/i, /die/i, /dead/i, /fall/i]),
    };

    let currentAction: THREE.AnimationAction | null = null;
    let currentState: MiniAnimState | null = null;
    const actionCache = new Map<THREE.AnimationClip, THREE.AnimationAction>();

    const getAction = (clip: THREE.AnimationClip) => {
      let act = actionCache.get(clip);
      if (!act) {
        act = mixer!.clipAction(clip);
        actionCache.set(clip, act);
      }
      return act;
    };

    playAnimation = (state, opts) => {
      const clip =
        clipMap[state] ||
        (state === 'idle' && gltf.animations.length === 1 ? gltf.animations[0] : undefined);
      if (!clip || !mixer) return false;

      const fadeSec = opts?.fadeSec ?? 0.16;
      const shouldLoop = opts?.loop ?? (state === 'idle' || state === 'walk' || state === 'run');
      const nextAction = getAction(clip);

      if (currentAction === nextAction && currentState === state && nextAction.isRunning()) {
        return true;
      }

      nextAction.reset();
      nextAction.setLoop(shouldLoop ? THREE.LoopRepeat : THREE.LoopOnce, shouldLoop ? Infinity : 1);
      nextAction.clampWhenFinished = state === 'death';

      if (currentAction && currentAction !== nextAction) {
        currentAction.fadeOut(fadeSec);
        nextAction.fadeIn(fadeSec).play();
      } else {
        nextAction.play();
      }
      currentAction = nextAction;
      currentState = state;
      return true;
    };

    mixer.addEventListener('finished', () => {
      if (currentState && currentState !== 'death' && currentState !== 'idle') {
        playAnimation?.('idle', { loop: true, fadeSec: 0.2 });
      }
    });

    // Auto-start idle animation if present
    playAnimation('idle', { loop: true, fadeSec: 0.05 });

    tickAnimation = (dtSec: number) => {
      if (mixer && dtSec > 0) {
        mixer.update(Math.min(dtSec, 0.1));
      }
    };
  }

  return {
    id: options.id,
    name: options.name,
    group,
    gridX,
    gridZ,
    sizeSquares,
    color,
    ringMesh,
    tickIdle,
    hasSkeletalAnimations: Boolean(mixer),
    animationNames,
    playAnimation,
    tickAnimation,
    dispose: () => {
      if (mixer) {
        mixer.stopAllAction();
        mixer.uncacheRoot(modelRoot);
      }
      modelRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      disposeBase();
    },
  };
}

/**
 * Builds a 3D tabletop standee from a 2D avatarUrl so any existing MistWalker
 * token or monster works in 3D without requiring a 3D mesh file.
 */
/**
 * Generates a crisp fallback monogram crest texture when a 2D token has no avatarUrl
 * (or the image fails to load) so there is NEVER a blank card or empty space in 3D.
 */
function createMonogramCrestTexture(name: string, color: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 110, 20, 128, 128, 130);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Decorative inner border
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 232);

  // Initials
  const words = (name || 'T').trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0] || 'T').slice(0, 2).toUpperCase();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  ctx.fillText(initials, 128, 118);

  // Bottom nameplate
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(9,9,11,0.78)';
  ctx.fillRect(16, 194, 224, 42);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const shortName = (name || 'Token').slice(0, 16);
  ctx.fillText(shortName, 128, 217);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Computes fast offscreen Canvas Sobel normal + feathered height displacement maps (~4ms)
 * so any 2D token portrait renders as a 2.5D sculpted bas-relief miniature that catches
 * directional 3D dungeon lighting and shadows at $0 cost.
 */
function createBasReliefMapsFromImage(
  img: HTMLImageElement | HTMLCanvasElement | ImageBitmap
): { normalMap: THREE.CanvasTexture; displacementMap: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) return null;
  try {
    sctx.drawImage(img as CanvasImageSource, 0, 0, size, size);
  } catch {
    return null;
  }
  let pixels: Uint8ClampedArray;
  try {
    pixels = sctx.getImageData(0, 0, size, size).data;
  } catch {
    // Cross-origin tainted canvas — fall back gracefully without relief maps
    return null;
  }

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const idx = (y * size + x) * 4;
      const lum = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
      const alpha = pixels[idx + 3] / 255;
      // Soft radial dome feather so the center portrait pops forward while edges stay flush in the frame
      const edgeDist = Math.max(Math.abs(nx), Math.abs(ny));
      const feather = Math.max(0, Math.min(1, (1 - edgeDist) * 4.5));
      const dome = Math.max(0, 1 - (nx * nx + ny * ny) * 0.55);
      height[y * size + x] = (lum * 0.62 + dome * 0.38) * feather * alpha;
    }
  }

  // Displacement canvas
  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = size;
  dispCanvas.height = size;
  const dctx = dispCanvas.getContext('2d')!;
  const dispImg = dctx.createImageData(size, size);

  // Sobel normal canvas
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nctx = normCanvas.getContext('2d')!;
  const normImg = nctx.createImageData(size, size);

  const sample = (x: number, y: number) =>
    height[Math.max(0, Math.min(size - 1, y)) * size + Math.max(0, Math.min(size - 1, x))];

  const strength = 3.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const v = Math.round(height[i] * 255);
      dispImg.data[i * 4] = v;
      dispImg.data[i * 4 + 1] = v;
      dispImg.data[i * 4 + 2] = v;
      dispImg.data[i * 4 + 3] = 255;

      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const gx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const gy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const gz = 1.0;
      const invLen = 1 / Math.hypot(gx, gy, gz);
      normImg.data[i * 4] = Math.round((-gx * invLen * 0.5 + 0.5) * 255);
      normImg.data[i * 4 + 1] = Math.round((gy * invLen * 0.5 + 0.5) * 255);
      normImg.data[i * 4 + 2] = Math.round((gz * invLen * 0.5 + 0.5) * 255);
      normImg.data[i * 4 + 3] = 255;
    }
  }
  dctx.putImageData(dispImg, 0, 0);
  nctx.putImageData(normImg, 0, 0);

  return {
    normalMap: new THREE.CanvasTexture(normCanvas),
    displacementMap: new THREE.CanvasTexture(dispCanvas),
  };
}

export function buildStandeeFromAvatar(
  avatarUrl: string | undefined,
  options: MiniBuildOptions
): LoadedMini {
  const sizeSquares = options.sizeSquares ?? 1;
  const color = options.color ?? '#38bdf8';
  const gridX = options.gridX ?? 0;
  const gridZ = options.gridZ ?? 0;
  const style: StandeeStyle3D = options.standeeStyle ?? 'sculpted_relief';

  const { baseMesh, ringMesh, disposeBase } = createBaseAndRing(sizeSquares, color);
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  let loadedTex: THREE.Texture | null = null;
  let reliefNormalTex: THREE.Texture | null = null;
  let reliefDispTex: THREE.Texture | null = null;
  const fallbackTex = createMonogramCrestTexture(options.name, color);

  const isRelief = style === 'sculpted_relief';
  const artMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fallbackTex ?? undefined,
    roughness: style === 'acrylic_medallion' ? 0.28 : isRelief ? 0.44 : 0.62,
    metalness: style === 'acrylic_medallion' ? 0.14 : isRelief ? 0.16 : 0.04,
    normalScale: isRelief ? new THREE.Vector2(1.15, 1.15) : undefined,
    displacementScale: isRelief ? sizeSquares * 0.13 : undefined,
    transparent: true,
    alphaTest: 0.1,
  });
  disposablesMat.push(artMat);

  if (avatarUrl) {
    texLoader.load(
      resolve3DAssetUrl(avatarUrl),
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedTex = tex;
        artMat.map = tex;
        if (isRelief && tex.image) {
          const maps = createBasReliefMapsFromImage(tex.image);
          if (maps) {
            reliefNormalTex = maps.normalMap;
            reliefDispTex = maps.displacementMap;
            artMat.normalMap = maps.normalMap;
            artMat.displacementMap = maps.displacementMap;
          }
        }
        artMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep monogram crest fallback if image fails
      }
    );
  }

  const group = new THREE.Group();
  group.name = `mini-${options.id}`;
  group.userData = { miniId: options.id, tokenId: options.id, standeeStyle: style };
  group.add(baseMesh, ringMesh);

  if (style === 'sculpted_relief') {
    // 2.5D Sculpted Bas-Relief Miniature on a beveled stone pedestal with metallic rim
    const cardWidth = sizeSquares * 0.84;
    const cardHeight = sizeSquares * 1.12;
    const centerY = 0.14 + cardHeight / 2;

    const plinthGeo = new THREE.CylinderGeometry(sizeSquares * 0.38, sizeSquares * 0.45, 0.14, 16);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.72,
      metalness: 0.28,
    });
    const slabCoreGeo = new THREE.BoxGeometry(cardWidth * 1.06, cardHeight * 1.05, 0.08);
    const slabCoreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).lerp(new THREE.Color(0x18181b), 0.72),
      roughness: 0.5,
      metalness: 0.42,
    });
    const reliefGeo = new THREE.PlaneGeometry(cardWidth, cardHeight, 24, 30);
    disposablesGeo.push(plinthGeo, slabCoreGeo, reliefGeo);
    disposablesMat.push(plinthMat, slabCoreMat);

    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = 0.085;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;

    const coreMesh = new THREE.Mesh(slabCoreGeo, slabCoreMat);
    coreMesh.position.y = centerY;
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;

    const frontRelief = new THREE.Mesh(reliefGeo, artMat);
    frontRelief.position.set(0, centerY, 0.042);
    frontRelief.castShadow = true;
    frontRelief.receiveShadow = true;

    const backRelief = new THREE.Mesh(reliefGeo, artMat);
    backRelief.position.set(0, centerY, -0.042);
    backRelief.rotation.y = Math.PI;
    backRelief.castShadow = true;
    backRelief.receiveShadow = true;

    group.add(plinthMesh, coreMesh, frontRelief, backRelief);
  } else if (style === 'flat_pog') {
    // Flat Tabletop POG / Coin Disc lying on the battlemap
    const radius = sizeSquares * 0.44;
    const coinGeo = new THREE.CylinderGeometry(radius, radius * 1.03, 0.09, 36);
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: 0.35,
      metalness: 0.55,
    });
    const topGeo = new THREE.CircleGeometry(radius * 0.92, 36);
    disposablesGeo.push(coinGeo, topGeo);
    disposablesMat.push(rimMat);

    const coinMesh = new THREE.Mesh(coinGeo, rimMat);
    coinMesh.position.y = 0.055;
    coinMesh.castShadow = true;
    coinMesh.receiveShadow = true;

    const topMesh = new THREE.Mesh(topGeo, artMat);
    topMesh.rotation.x = -Math.PI / 2;
    topMesh.position.y = 0.105;
    topMesh.receiveShadow = true;

    group.add(coinMesh, topMesh);
  } else if (style === 'acrylic_medallion') {
    // Double-Sided Circular Framed Acrylic Medallion Stand-Up
    const radius = sizeSquares * 0.46;
    const centerY = 0.09 + radius;

    const rimGeo = new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, 0.045, 36);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: 0.3,
      metalness: 0.65,
    });
    const faceGeo = new THREE.CircleGeometry(radius * 0.96, 36);
    const slotGeo = new THREE.BoxGeometry(radius * 1.35, 0.1, 0.12);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5, metalness: 0.4 });
    disposablesGeo.push(rimGeo, faceGeo, slotGeo);
    disposablesMat.push(rimMat, slotMat);

    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = centerY;
    rimMesh.castShadow = true;

    const frontFace = new THREE.Mesh(faceGeo, artMat);
    frontFace.position.set(0, centerY, 0.024);

    const backFace = new THREE.Mesh(faceGeo, artMat);
    backFace.position.set(0, centerY, -0.024);
    backFace.rotation.y = Math.PI;

    const slotMesh = new THREE.Mesh(slotGeo, slotMat);
    slotMesh.position.y = 0.075;
    slotMesh.castShadow = true;

    group.add(slotMesh, rimMesh, frontFace, backFace);
  } else {
    // Default: Double-Sided Tabletop Paper Card Stand-Up in a slotted wood/slate standee clip
    const cardWidth = sizeSquares * 0.8;
    const cardHeight = sizeSquares * 1.08;
    const centerY = 0.08 + cardHeight / 2;

    const cardBackingGeo = new THREE.BoxGeometry(cardWidth * 1.04, cardHeight * 1.03, 0.032);
    const cardBackingMat = new THREE.MeshStandardMaterial({
      color: 0xe7dcc6, // warm tabletop cardstock edge
      roughness: 0.72,
      metalness: 0.05,
    });
    const faceGeo = new THREE.PlaneGeometry(cardWidth, cardHeight);
    const clipGeo = new THREE.BoxGeometry(cardWidth * 0.86, 0.1, 0.14);
    const clipMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.45,
      metalness: 0.35,
    });
    disposablesGeo.push(cardBackingGeo, faceGeo, clipGeo);
    disposablesMat.push(cardBackingMat, clipMat);

    const backingMesh = new THREE.Mesh(cardBackingGeo, cardBackingMat);
    backingMesh.position.y = centerY;
    backingMesh.castShadow = true;
    backingMesh.receiveShadow = true;

    const frontCard = new THREE.Mesh(faceGeo, artMat);
    frontCard.position.set(0, centerY, 0.018);

    const backCard = new THREE.Mesh(faceGeo, artMat);
    backCard.position.set(0, centerY, -0.018);
    backCard.rotation.y = Math.PI;

    const clipMesh = new THREE.Mesh(clipGeo, clipMat);
    clipMesh.position.y = 0.075;
    clipMesh.castShadow = true;

    group.add(clipMesh, backingMesh, frontCard, backCard);
  }

  group.position.set(gridX, 0, gridZ);

  return {
    id: options.id,
    name: options.name,
    group,
    gridX,
    gridZ,
    sizeSquares,
    color,
    ringMesh,
    dispose: () => {
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      loadedTex?.dispose();
      reliefNormalTex?.dispose();
      reliefDispTex?.dispose();
      fallbackTex?.dispose();
      disposeBase();
    },
  };
}

/**
 * Loads a 3D mini from Model3DRef (STL/GLB) with IndexedDB caching,
 * falling back to a 2D-avatar tabletop standee if no model3d is present or loading fails.
 */
export async function loadMiniForToken(
  model3d: Model3DRef | undefined,
  avatarUrl: string | undefined,
  options: MiniBuildOptions
): Promise<LoadedMini> {
  if (model3d?.url) {
    // Automatically prefer Draco-compressed .glb for built-in /assets/models3d/*.stl references
    // (preserves 100% compatibility with older Firestore scenes that saved .stl URLs)
    const isBuiltInStl =
      model3d.url.startsWith('/assets/models3d/') && /\.stl(\?.*)?$/i.test(model3d.url);
    const primaryUrl = isBuiltInStl
      ? model3d.url.replace(/\.stl(\?.*)?$/i, '.glb$1')
      : model3d.url;
    const primaryFormat = isBuiltInStl ? 'glb' : model3d.format;

    const mergedOpts: MiniBuildOptions = {
      ...options,
      color: model3d.baseColor || options.color,
      scale: model3d.scale ?? options.scale,
      targetHeightFt: model3d.targetHeightFt ?? options.targetHeightFt,
      rotationOffsetY: model3d.rotationOffsetY ?? options.rotationOffsetY,
      yOffset: model3d.yOffset ?? options.yOffset,
      materialTint: model3d.materialTint ?? options.materialTint,
      opacity: model3d.opacity ?? options.opacity,
      emissiveColor: model3d.emissiveColor ?? options.emissiveColor,
      emissiveIntensity: model3d.emissiveIntensity ?? options.emissiveIntensity,
      idleMotion: model3d.idleMotion ?? options.idleMotion,
    };

    try {
      const buf = await fetchModelBufferWithCache(primaryUrl);
      if (primaryFormat === 'glb' || primaryFormat === 'gltf') {
        return await buildMiniFromGlbBuffer(buf, mergedOpts);
      }
      return buildMiniFromStlBuffer(buf, mergedOpts);
    } catch (primaryErr) {
      if (isBuiltInStl) {
        try {
          const fallbackBuf = await fetchModelBufferWithCache(model3d.url);
          return buildMiniFromStlBuffer(fallbackBuf, mergedOpts);
        } catch {
          // Fall through to standee fallback
        }
      }
      console.warn(`[mini3dLoader] Failed to load 3D model for ${options.name}, using standee fallback:`, primaryErr);
    }
  }
  return buildStandeeFromAvatar(avatarUrl, options);
}
