import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { ForgedWall3DAsset, WallSegment } from '../../../contract';
import { normalizeWallSegment, pixelToWorld, type WallDisplayMode } from '../wallExtruder';
import { buildReliefPbrTextureSet } from './conceptPbrProcessor';

let sharedLoader: GLTFLoader | null = null;
const glbTemplateCache = new Map<string, Promise<THREE.Group>>();
const reliefTextureCache = new Map<string, THREE.Texture>();

function getWallGlbLoader(): GLTFLoader {
  if (!sharedLoader) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);
    sharedLoader = loader;
  }
  return sharedLoader;
}

export function loadForgedWallTemplate(glbUrl: string): Promise<THREE.Group> {
  const cacheKey = glbUrl.split('?')[0];
  const existing = glbTemplateCache.get(cacheKey);
  if (existing) return existing;

  const promise = new Promise<THREE.Group>((resolve, reject) => {
    getWallGlbLoader().load(
      glbUrl,
      (gltf) => {
        const root = gltf.scene || new THREE.Group();
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        resolve(root);
      },
      undefined,
      (err) => {
        glbTemplateCache.delete(cacheKey);
        reject(err);
      }
    );
  });

  glbTemplateCache.set(cacheKey, promise);
  return promise;
}

function getOrLoadReliefTexture(url: string): THREE.Texture {
  const key = url.split('?')[0];
  const existing = reliefTextureCache.get(key);
  if (existing) return existing;
  const loader = new THREE.TextureLoader();
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  reliefTextureCache.set(key, tex);
  return tex;
}

function resolveTargetWallHeight(forged: ForgedWall3DAsset, displayMode: WallDisplayMode): number {
  const baseH = forged.heightWorld ?? 1.9;
  const catMult = forged.wallCategory === 'half_wall' ? 0.52 : 1.0;
  const h = baseH * catMult;
  return displayMode === 'cutaway' ? Math.min(0.85, h * 0.45) : h;
}

/**
 * Deterministic 3D multi-octave FBM noise in [-1, 1] for sculpting organic rocky mountain
 * faces, flared cliff bases, and jagged/crumbled wall silhouettes without external deps.
 */
export function evaluateRockNoise(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 1.9 + y * 1.3 + z * 2.1) * Math.cos(x * 1.1 - y * 2.2 + z * 1.7);
  const n2 =
    Math.sin(x * 4.3 - y * 3.7 + z * 3.1 + 1.4) * Math.cos(x * 3.5 + y * 4.1 - z * 2.9);
  const n3 = Math.sin(x * 8.7 + y * 7.9 - z * 6.3 + 2.7);
  return n1 * 0.58 + n2 * 0.29 + n3 * 0.13;
}

/**
 * Builds a subdivided 3D organic rock or crumbled ruin wall BufferGeometry.
 * - `rocky_crag`: uneven bulging outcrops/crevices on front & back, flared cliff base, jagged ridge top.
 * - `broken_ruin`: straight architectural faces with weathered crumbled top silhouette.
 */
export function buildOrganicRockWallGeometry(
  worldLen: number,
  targetHeight: number,
  thickness: number,
  profile: 'broken_ruin' | 'rocky_crag',
  cragIntensity = 0.55,
  seedOffset = 0
): THREE.BufferGeometry {
  const segsX = Math.min(84, Math.max(18, Math.round(worldLen * 12)));
  const segsY = Math.min(36, Math.max(10, Math.round(targetHeight * 10)));
  const segsZ = profile === 'rocky_crag' ? 4 : 2;
  const geo = new THREE.BoxGeometry(worldLen, targetHeight, thickness, segsX, segsY, segsZ);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfLen = worldLen / 2;
  const halfH = targetHeight / 2;
  const halfThick = thickness / 2;
  const amp = Math.max(0.05, Math.min(1.2, cragIntensity));

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalized height 0 (floor) .. 1 (top)
    const yNorm = Math.max(0, Math.min(1, (y + halfH) / Math.max(0.01, targetHeight)));
    // Softly taper displacement near the very ends (x = ±halfLen) so adjacent walls join cleanly
    const endDist = 1 - Math.abs(x) / Math.max(0.01, halfLen);
    const endTaper = Math.min(1, endDist * 4.5);

    const nFace = evaluateRockNoise(x + seedOffset, y * 1.15, z * 1.5);
    const nRidge = evaluateRockNoise(x * 0.85 + seedOffset + 11.3, 2.5, 0.7);

    if (profile === 'rocky_crag') {
      // 1. Non-flat bulging rock outcrops & recessed crevices along Z
      const sideSign = z >= 0 ? 1 : -1;
      const baseFlare = Math.pow(1 - yNorm, 1.8) * (0.28 * amp);
      const faceOutcrop = (nFace * 0.42 * amp + baseFlare) * endTaper;
      z += sideSign * faceOutcrop;

      // 2. Subtle horizontal strata shift along X
      x += evaluateRockNoise(x * 0.7, y * 2.1 + seedOffset, z) * 0.08 * amp * endTaper;

      // 3. Jagged mountain-side top ridge (never drops below 60% height)
      if (yNorm > 0.55) {
        const topFactor = (yNorm - 0.55) / 0.45;
        y += nRidge * 0.34 * amp * targetHeight * topFactor * endTaper;
      }
      // Keep bottom firmly grounded at y = -halfH
      if (yNorm < 0.02) y = -halfH;
      // Prevent thin inversion
      if (Math.abs(z) < halfThick * 0.25) {
        z = sideSign * halfThick * 0.25;
      }
    } else {
      // broken_ruin: weathered crumbled top edge, subtle masonry irregularity
      if (yNorm > 0.65) {
        const topFactor = (yNorm - 0.65) / 0.35;
        const dip = Math.min(0.08, nRidge * 0.32 * amp);
        y += dip * targetHeight * topFactor * endTaper;
      }
      z += nFace * 0.05 * amp * endTaper;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clones a loaded GLB wall template and normalizes + aligns it precisely along a 2D wall segment.
 * Supports stretch/tile bays, horizontal mirroring, wall categories (half_wall), and Y-offset.
 */
export function buildAlignedForgedWallInstance(
  template: THREE.Group,
  wall: WallSegment,
  forged: ForgedWall3DAsset,
  opts: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
  }
): THREE.Group | null {
  const norm = normalizeWallSegment(wall);
  if (!norm) return null;

  const p1 = pixelToWorld(norm.x1, norm.y1, opts.mapWidth, opts.mapHeight, opts.gridSize);
  const p2 = pixelToWorld(norm.x2, norm.y2, opts.mapWidth, opts.mapHeight, opts.gridSize);
  const dx = p2.x - p1.x;
  const dz = p2.z - p1.z;
  const worldLen = Math.hypot(dx, dz);
  if (worldLen < 0.08) return null;

  const targetHeight = resolveTargetWallHeight(forged, opts.displayMode);
  const targetThickness = forged.thicknessWorld ?? 0.45;
  const yOffset = forged.yOffsetWorld ?? 0;

  const measureClone = template.clone(true);
  measureClone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(measureClone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rotated90 = size.z > size.x * 1.15;
  const modelLen = Math.max(0.01, rotated90 ? size.z : size.x);
  const modelHeight = Math.max(0.01, size.y);
  const modelDepth = Math.max(0.01, rotated90 ? size.x : size.z);

  const isTiled = forged.tilingMode === 'tile';
  const bayTarget = Math.max(1.0, forged.bayLengthWorld ?? 2.5);
  const bayCount = isTiled ? Math.max(1, Math.round(worldLen / bayTarget)) : 1;
  const bayWidth = worldLen / bayCount;

  const worldWrapper = new THREE.Group();
  worldWrapper.name = `forged-wall-${norm.id}`;
  worldWrapper.userData = { wallId: norm.id, isForgedWall3D: true };
  worldWrapper.position.set((p1.x + p2.x) / 2, yOffset, (p1.z + p2.z) / 2);
  worldWrapper.rotation.y = -Math.atan2(dz, dx);

  for (let i = 0; i < bayCount; i++) {
    const clone = i === 0 ? measureClone : template.clone(true);
    const innerPivot = new THREE.Group();
    clone.position.set(-center.x, -box.min.y, -center.z);
    if (rotated90) {
      innerPivot.rotation.y = Math.PI / 2;
    }
    innerPivot.add(clone);

    const scaleX = bayWidth / modelLen;
    const scaleY = targetHeight / modelHeight;
    const scaleZ = Math.min(scaleX * 1.15, Math.max(0.28, targetThickness / modelDepth));

    const flipThisBay = Boolean(forged.mirrorX) !== (isTiled && i % 2 === 1);
    const bayContainer = new THREE.Group();
    bayContainer.scale.set(flipThisBay ? -scaleX : scaleX, scaleY, scaleZ);
    if (forged.facingSign === -1) {
      bayContainer.rotation.y = Math.PI;
    }
    bayContainer.position.x = -worldLen / 2 + (i + 0.5) * bayWidth;
    bayContainer.add(innerPivot);
    worldWrapper.add(bayContainer);
  }

  return worldWrapper;
}

/**
 * Zero-Credit PBR 3D Relief Wall Builder.
 * Mounts immediately with the raw texture, then asynchronously upgrades to an auto-trimmed
 * Albedo + Sobel Tangent-Space Normal Map + Normalized Depth Displacement Map (0 Meshy credits!).
 */
export function buildReliefWallInstance(
  wall: WallSegment,
  forged: ForgedWall3DAsset,
  opts: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
  }
): THREE.Group | null {
  const texUrl = forged.reliefTextureUrl || forged.conceptImageUrl || forged.sourceStripUrl;
  if (!texUrl) return null;

  const norm = normalizeWallSegment(wall);
  if (!norm) return null;

  const p1 = pixelToWorld(norm.x1, norm.y1, opts.mapWidth, opts.mapHeight, opts.gridSize);
  const p2 = pixelToWorld(norm.x2, norm.y2, opts.mapWidth, opts.mapHeight, opts.gridSize);
  const dx = p2.x - p1.x;
  const dz = p2.z - p1.z;
  const worldLen = Math.hypot(dx, dz);
  if (worldLen < 0.08) return null;

  const targetHeight = resolveTargetWallHeight(forged, opts.displayMode);
  const thickness = forged.thicknessWorld ?? 0.28;
  const yOffset = forged.yOffsetWorld ?? 0;
  const dispDepth = forged.reliefDepth ?? 0.14;
  const repeatX =
    forged.tilingMode === 'tile'
      ? Math.max(1, Math.round(worldLen / Math.max(1.0, forged.bayLengthWorld ?? 2.5)))
      : 1;

  const applyUvTransform = (tex: THREE.Texture) => {
    tex.repeat.set(forged.mirrorX ? -repeatX : repeatX, 1);
    tex.offset.x = forged.mirrorX ? repeatX : 0;
    tex.needsUpdate = true;
    return tex;
  };

  const baseTex = applyUvTransform(getOrLoadReliefTexture(texUrl).clone());

  const faceMat = new THREE.MeshStandardMaterial({
    map: baseTex,
    bumpMap: baseTex,
    bumpScale: dispDepth * 0.55,
    displacementMap: baseTex,
    displacementScale: dispDepth,
    displacementBias: -dispDepth * 0.35,
    roughness: 0.84,
    metalness: 0.08,
    wireframe: opts.displayMode === 'wireframe',
  });

  // Upgrade to auto-trimmed Albedo + real Sobel Normal Map + Normalized Depth Map
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    buildReliefPbrTextureSet(texUrl, {
      autoTrimBg: forged.autoTrimBg !== false,
      brightness: forged.brightness ?? 1.0,
    })
      .then((pbr) => {
        faceMat.map = applyUvTransform(pbr.albedoMap.clone());
        faceMat.normalMap = applyUvTransform(pbr.normalMap.clone());
        faceMat.normalScale = new THREE.Vector2(1.4, 1.4);
        faceMat.bumpMap = null;
        faceMat.displacementMap = applyUvTransform(pbr.depthMap.clone());
        faceMat.needsUpdate = true;
      })
      .catch(() => {
        // keep base fallback texture
      });
  }

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x3b3730,
    roughness: 0.92,
    metalness: 0.05,
    wireframe: opts.displayMode === 'wireframe',
  });

  const segsX = Math.min(96, Math.max(24, Math.round(worldLen * 16)));
  const segsY = Math.min(48, Math.max(16, Math.round(targetHeight * 16)));

  const group = new THREE.Group();
  group.name = `forged-relief-wall-${norm.id}`;
  group.userData = { wallId: norm.id, isForgedWall3D: true, isReliefWall: true };
  group.position.set((p1.x + p2.x) / 2, yOffset, (p1.z + p2.z) / 2);
  group.rotation.y = -Math.atan2(dz, dx);

  const profile = forged.surfaceProfile || 'flat';
  if (profile === 'rocky_crag' || profile === 'broken_ruin') {
    const seed = norm.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 0.17;
    const organicGeo = buildOrganicRockWallGeometry(
      worldLen,
      targetHeight,
      Math.max(thickness, profile === 'rocky_crag' ? 0.52 : thickness),
      profile,
      forged.cragIntensity ?? 0.55,
      seed
    );
    const organicMesh = new THREE.Mesh(organicGeo, faceMat);
    organicMesh.position.y = targetHeight / 2;
    organicMesh.castShadow = true;
    organicMesh.receiveShadow = true;
    group.add(organicMesh);
    return group;
  }

  const coreMesh = new THREE.Mesh(
    new THREE.BoxGeometry(worldLen, targetHeight, thickness),
    coreMat
  );
  coreMesh.position.y = targetHeight / 2;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  const faceGeo = new THREE.PlaneGeometry(worldLen, targetHeight, segsX, segsY);
  const frontMesh = new THREE.Mesh(faceGeo, faceMat);
  frontMesh.position.set(0, targetHeight / 2, thickness / 2 + 0.01);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  group.add(frontMesh);

  const backMesh = new THREE.Mesh(faceGeo, faceMat);
  backMesh.position.set(0, targetHeight / 2, -(thickness / 2 + 0.01));
  backMesh.rotation.y = Math.PI;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  group.add(backMesh);

  return group;
}

export interface SharedWallCorner {
  x: number;
  y: number;
  maxHeight: number;
  maxThickness: number;
  yOffset: number;
}

/**
 * Pure corner junction detector: finds vertices where 2+ walls meet within `snapPx`
 * so auto-corner stone pillars seal hexagonal/rectangular room seams cleanly.
 */
export function detectSharedWallCorners(
  walls: WallSegment[],
  forgedWalls: Record<string, ForgedWall3DAsset>,
  gridSize: number,
  displayMode: WallDisplayMode = 'full'
): SharedWallCorner[] {
  const snapPx = Math.max(14, gridSize * 0.35);
  const buckets: Array<{
    x: number;
    y: number;
    count: number;
    maxHeight: number;
    maxThickness: number;
    yOffset: number;
  }> = [];

  for (const w of walls) {
    const forged = forgedWalls[w.id];
    if (!forged || forged.cornerCap === false) continue;
    const norm = normalizeWallSegment(w);
    if (!norm) continue;

    const h = resolveTargetWallHeight(forged, displayMode);
    const th = forged.thicknessWorld ?? 0.36;
    const yo = forged.yOffsetWorld ?? 0;

    for (const pt of [
      { x: norm.x1, y: norm.y1 },
      { x: norm.x2, y: norm.y2 },
    ]) {
      const existing = buckets.find((b) => Math.hypot(b.x - pt.x, b.y - pt.y) <= snapPx);
      if (existing) {
        existing.x = (existing.x * existing.count + pt.x) / (existing.count + 1);
        existing.y = (existing.y * existing.count + pt.y) / (existing.count + 1);
        existing.count++;
        existing.maxHeight = Math.max(existing.maxHeight, h);
        existing.maxThickness = Math.max(existing.maxThickness, th);
        existing.yOffset = Math.min(existing.yOffset, yo);
      } else {
        buckets.push({
          x: pt.x,
          y: pt.y,
          count: 1,
          maxHeight: h,
          maxThickness: th,
          yOffset: yo,
        });
      }
    }
  }

  return buckets
    .filter((b) => b.count >= 2)
    .map(({ x, y, maxHeight, maxThickness, yOffset }) => ({
      x,
      y,
      maxHeight,
      maxThickness,
      yOffset,
    }));
}

/**
 * Builds sculpted beveled stone corner pillars at every shared wall junction.
 */
export function buildCornerPillarsForWalls(
  walls: WallSegment[],
  forgedWalls: Record<string, ForgedWall3DAsset>,
  opts: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
  }
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'forged-wall-corner-pillars';

  const corners = detectSharedWallCorners(walls, forgedWalls, opts.gridSize, opts.displayMode);
  if (corners.length === 0) return group;

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.88,
    metalness: 0.08,
    wireframe: opts.displayMode === 'wireframe',
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x78716c,
    roughness: 0.82,
    metalness: 0.1,
    wireframe: opts.displayMode === 'wireframe',
  });

  for (const c of corners) {
    const pos = pixelToWorld(c.x, c.y, opts.mapWidth, opts.mapHeight, opts.gridSize);
    const radius = Math.max(0.2, c.maxThickness * 0.62);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.94, radius * 1.04, c.maxHeight, 8),
      pillarMat
    );
    shaft.position.set(pos.x, c.yOffset + c.maxHeight / 2, pos.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.12, radius * 1.18, 0.14, 8),
      capMat
    );
    plinth.position.set(pos.x, c.yOffset + 0.07, pos.z);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.16, radius * 1.0, 0.12, 8),
      capMat
    );
    crown.position.set(pos.x, c.yOffset + c.maxHeight - 0.06, pos.z);
    crown.castShadow = true;
    crown.receiveShadow = true;
    group.add(crown);
  }

  return group;
}
