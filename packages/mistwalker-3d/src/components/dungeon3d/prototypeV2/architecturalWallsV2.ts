import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WallSegment, WallType } from '../../../contract';
import { getMaterialDef, getMaterialPbrBundle, type DungeonMaterialDef } from '../materialCatalog';
import { applyGrimdarkSurfaceShader } from '../grimdarkShaders';
import {
  normalizeWallSegment,
  pixelToWorld,
  type ExtrudedWallsResult,
  type WallDisplayMode,
  type WallFadeEntry,
  type WallStyle,
} from '../wallExtruder';

const ORGANIC_MATERIAL_IDS = new Set([
  'cavern_rock',
  'canyon_cliff',
  'volcanic_rock',
  'obsidian',
  'hedge',
]);

function ensureUv1(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geo.attributes.uv1 && geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv);
  }
  return geo;
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pseudoNoise3(x: number, y: number, z: number): number {
  const s1 = Math.sin(x * 2.31 + y * 1.73 + z * 2.97) * 0.52;
  const s2 = Math.sin(x * 5.17 - y * 3.89 + z * 4.41) * 0.28;
  const s3 = Math.cos(x * 8.93 + y * 6.11 - z * 7.37) * 0.20;
  return s1 + s2 + s3;
}

function createPbrWallMaterial(
  matDef: DungeonMaterialDef,
  repeatX: number,
  repeatY: number,
  variant: number,
  isWireframe: boolean,
  withSurfaceShader = true
): THREE.MeshStandardMaterial {
  const bundle = isWireframe ? null : getMaterialPbrBundle(matDef, repeatX, repeatY, variant);
  const hasPbr = Boolean(bundle?.normalMap);
  const mat = new THREE.MeshStandardMaterial({
    color: bundle?.map ? matDef.baseColor : matDef.trimColor ?? 0x475569,
    map: bundle?.map ?? null,
    normalMap: bundle?.normalMap ?? null,
    normalScale: bundle?.normalMap
      ? new THREE.Vector2(bundle.normalScale * 1.1, bundle.normalScale * 1.1)
      : undefined,
    bumpMap: !hasPbr ? bundle?.map ?? null : null,
    bumpScale: !hasPbr ? matDef.bumpScale : 0,
    roughnessMap: bundle?.armMap ?? null,
    aoMap: bundle?.armMap ?? null,
    aoMapIntensity: bundle?.aoMapIntensity ?? 1.2,
    metalnessMap: matDef.metalness >= 0.5 ? bundle?.armMap ?? null : null,
    roughness: hasPbr ? Math.min(1, Math.max(0.72, matDef.roughness)) : matDef.roughness,
    metalness: matDef.metalness,
    emissive: matDef.emissive ? new THREE.Color(matDef.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: matDef.emissiveIntensity ?? 0,
    transparent: Boolean(matDef.transparent),
    opacity: matDef.opacity ?? 1,
    wireframe: isWireframe,
  });

  if (!isWireframe && withSurfaceShader && bundle?.map) {
    applyGrimdarkSurfaceShader(mat, {
      mode: 'wall',
      heightMap: bundle.dispMap,
      pomScale: bundle.pomScale,
    });
  }
  return mat;
}

/**
 * Builds a sculpted, organic 3D rock/cliff wall segment using subdivided geometry
 * displaced by deterministic 3D trig-noise, tapering slightly toward the crest.
 */
function createOrganicRockWallGeometry(
  length: number,
  height: number,
  thickness: number,
  seed: number
): THREE.BufferGeometry {
  const segX = Math.max(4, Math.min(24, Math.round(length * 3.5)));
  const segY = Math.max(4, Math.round(height * 3.5));
  const segZ = 2;
  const geo = new THREE.BoxGeometry(length, height, thickness * 1.38, segX, segY, segZ);
  const pos = geo.attributes.position;
  const halfH = height / 2;
  const seedOff = (seed % 997) * 0.13;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalized height 0 (bottom) .. 1 (top)
    const hNorm = (y + halfH) / Math.max(height, 0.01);
    const n = pseudoNoise3(x + seedOff, y * 1.4, z * 1.8 + seedOff);
    const nCrest = pseudoNoise3(x * 1.7 + seedOff, 2.5, seedOff * 0.7);

    // Wider base footing, narrower craggy top
    const taper = THREE.MathUtils.lerp(1.22, 0.76, hNorm);
    z = z * taper + Math.sign(z || 1) * n * 0.085;

    // Slight uneven jagged crest on top vertices
    if (hNorm > 0.88) {
      y += nCrest * 0.14;
    }
    // Subtle lateral rock jut
    x += pseudoNoise3(x * 0.9, y * 1.8, seedOff) * 0.03;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return ensureUv1(geo);
}

/**
 * Builds a Gothic pointed-arch stone header that frames doorways with real silhouette depth.
 */
function createGothicArchHeaderGeometry(
  span: number,
  archHeight: number,
  depth: number
): THREE.BufferGeometry {
  const halfW = span / 2;
  const outerHalfW = halfW + 0.14;
  const totalH = archHeight + 0.24;

  const shape = new THREE.Shape();
  shape.moveTo(-outerHalfW, 0);
  shape.lineTo(-outerHalfW, totalH);
  shape.lineTo(outerHalfW, totalH);
  shape.lineTo(outerHalfW, 0);
  shape.lineTo(halfW, 0);
  // Pointed gothic arch cutout underneath
  shape.quadraticCurveTo(halfW * 0.72, archHeight * 0.78, 0, archHeight);
  shape.quadraticCurveTo(-halfW * 0.72, archHeight * 0.78, -halfW, 0);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });
  extrude.translate(0, 0, -depth / 2);
  return ensureUv1(extrude);
}

/**
 * Builds a tapered Gothic stone buttress geometry (wider at base, stepped shoulder at top).
 */
function createButtressGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile in YZ, then extruded along X
  shape.moveTo(-depth / 2, 0);
  shape.lineTo(depth / 2, 0);
  shape.lineTo(depth / 2, height * 0.45);
  shape.lineTo(depth * 0.34, height * 0.56);
  shape.lineTo(depth * 0.34, height * 0.88);
  shape.lineTo(depth * 0.2, height);
  shape.lineTo(-depth * 0.2, height);
  shape.lineTo(-depth * 0.34, height * 0.88);
  shape.lineTo(-depth * 0.34, height * 0.56);
  shape.lineTo(-depth / 2, height * 0.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return ensureUv1(geo);
}

/**
 * Prototype V2 Architectural & Organic Wall Builder.
 * Replaces flat BoxGeometry slabs with:
 * - Chamfered octagonal corner bastions with stepped capitals (or sculpted rock spires for caverns)
 * - Periodic tapered stone buttresses & stepped cornices + weathered crenellations
 * - Sculpted 3D noise-displaced organic rock walls for cavern/cliff/volcanic materials
 * - Pointed Gothic stone archways over doorways
 * - Mullioned stained-glass windows with subtle volumetric light shafts
 */
export function buildArchitecturalWallsV2(
  walls: WallSegment[],
  options: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
    wallStyle?: WallStyle;
    defaultWallMaterial?: string;
    defaultDoorMaterial?: string;
    windowShaftColor?: number;
  }
): ExtrudedWallsResult {
  const {
    mapWidth,
    mapHeight,
    gridSize,
    displayMode,
    wallStyle = 'stone',
    defaultWallMaterial = wallStyle === 'cavern' ? 'cavern_rock' : 'ashlar_stone',
    defaultDoorMaterial = 'door_oak',
    windowShaftColor = 0x7dd3fc,
  } = options;

  const group = new THREE.Group();
  group.name = 'dungeon-walls-v2';

  const doorMeshes = new Map<string, THREE.Object3D>();
  const fadeEntries: WallFadeEntry[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const isWireframe = displayMode === 'wireframe';
  const isFull = displayMode === 'full';
  const fullWallHeight = displayMode === 'cutaway' ? 0.82 : 2.02;
  const wallThickness = wallStyle === 'cavern' ? 0.26 : 0.2;

  const defaultDef = getMaterialDef(defaultWallMaterial);

  const trimMat = new THREE.MeshStandardMaterial({
    color: defaultDef.trimColor ?? 0x475569,
    roughness: 0.82,
    metalness: 0.14,
    wireframe: isWireframe,
  });
  const ironMullionMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.42,
    metalness: 0.85,
    wireframe: isWireframe,
  });
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.94,
    metalness: 0.05,
    wireframe: isWireframe,
  });
  const stainedGlassMat = new THREE.MeshStandardMaterial({
    color: windowShaftColor,
    emissive: new THREE.Color(windowShaftColor),
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    wireframe: isWireframe,
  });
  const lightShaftMat = new THREE.MeshBasicMaterial({
    color: windowShaftColor,
    transparent: true,
    opacity: 0.085,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const doorLockedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.55,
    metalness: 0.38,
    wireframe: isWireframe,
  });
  const secretDoorMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.7,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85,
    wireframe: isWireframe,
  });

  materials.push(
    trimMat,
    ironMullionMat,
    terrainMat,
    stainedGlassMat,
    lightShaftMat,
    doorLockedMat,
    secretDoorMat
  );

  // Shared architectural corner bastion geometries (8-sided chamfered stone pillar + stepped plinth & corbel capital)
  const bastionRadius = wallThickness * 0.76;
  const bastionShaftGeo = ensureUv1(
    new THREE.CylinderGeometry(bastionRadius * 0.94, bastionRadius * 1.06, fullWallHeight + 0.14, 8)
  );
  bastionShaftGeo.rotateY(Math.PI / 8);

  const bastionBaseGeo = new THREE.CylinderGeometry(
    bastionRadius * 1.18,
    bastionRadius * 1.32,
    0.26,
    8
  );
  bastionBaseGeo.rotateY(Math.PI / 8);

  const bastionCapGeo = new THREE.CylinderGeometry(
    bastionRadius * 1.28,
    bastionRadius * 1.04,
    0.14,
    8
  );
  bastionCapGeo.rotateY(Math.PI / 8);

  const bastionFinialGeo = new THREE.CylinderGeometry(
    bastionRadius * 0.45,
    bastionRadius * 0.92,
    0.12,
    8
  );
  bastionFinialGeo.rotateY(Math.PI / 8);

  // Organic boulder spire for cavern corners
  const rockCornerGeo = ensureUv1(new THREE.DodecahedronGeometry(wallThickness * 0.92, 1));
  {
    const rp = rockCornerGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const rx = rp.getX(i);
      const ry = rp.getY(i);
      const rz = rp.getZ(i);
      const n = 1 + pseudoNoise3(rx * 4, ry * 3, rz * 4) * 0.22;
      rp.setXYZ(i, rx * n, ry * (fullWallHeight / (wallThickness * 1.85)) * n, rz * n);
    }
    rockCornerGeo.computeVertexNormals();
  }

  // Tapered buttress shared geometry
  const buttressGeo = createButtressGeometry(0.16, fullWallHeight * 0.94, wallThickness * 2.05);

  geometries.push(
    bastionShaftGeo,
    bastionBaseGeo,
    bastionCapGeo,
    bastionFinialGeo,
    rockCornerGeo,
    buttressGeo
  );

  const cornerKeys = new Set<string>();
  const addCornerBastion = (
    wx: number,
    wz: number,
    matDef: DungeonMaterialDef,
    wallId: string,
    variant: number,
    isOrganic: boolean
  ) => {
    const key = `${wx.toFixed(2)}_${wz.toFixed(2)}`;
    if (cornerKeys.has(key)) return;
    cornerKeys.add(key);

    const cornerMat = createPbrWallMaterial(
      matDef,
      0.65,
      fullWallHeight / 1.8,
      variant,
      isWireframe,
      true
    );
    const cornerTrimMat = new THREE.MeshStandardMaterial({
      color: matDef.trimColor ?? 0x334155,
      roughness: 0.84,
      metalness: 0.14,
      wireframe: isWireframe,
    });
    materials.push(cornerMat, cornerTrimMat);

    if (isOrganic) {
      const rock = new THREE.Mesh(rockCornerGeo, cornerMat);
      rock.position.set(wx, fullWallHeight * 0.48, wz);
      rock.rotation.y = (hashId(key) % 360) * (Math.PI / 180);
      rock.castShadow = true;
      rock.receiveShadow = true;
      rock.userData = { wallId, isWall: true };
      group.add(rock);
      if (isFull) {
        fadeEntries.push({
          midpoint: new THREE.Vector3(wx, fullWallHeight / 2, wz),
          materials: [cornerMat],
        });
      }
      return;
    }

    const shaft = new THREE.Mesh(bastionShaftGeo, cornerMat);
    shaft.position.set(wx, (fullWallHeight - 0.14) / 2, wz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    shaft.userData = { wallId, isWall: true };

    const base = new THREE.Mesh(bastionBaseGeo, cornerTrimMat);
    base.position.set(wx, 0.06, wz);
    base.receiveShadow = true;
    base.userData = { wallId, isWall: true };

    const cap = new THREE.Mesh(bastionCapGeo, cornerTrimMat);
    cap.position.set(wx, fullWallHeight + 0.04, wz);
    cap.receiveShadow = true;
    cap.userData = { wallId, isWall: true };

    group.add(shaft, base, cap);

    if (isFull) {
      const finial = new THREE.Mesh(bastionFinialGeo, cornerTrimMat);
      finial.position.set(wx, fullWallHeight + 0.16, wz);
      finial.receiveShadow = true;
      finial.userData = { wallId, isWall: true };
      group.add(finial);

      fadeEntries.push({
        midpoint: new THREE.Vector3(wx, fullWallHeight / 2, wz),
        materials: [cornerMat, cornerTrimMat],
      });
    }
  };

  for (const raw of walls) {
    const wall = normalizeWallSegment(raw);
    if (!wall) continue;

    const p1 = pixelToWorld(wall.x1, wall.y1, mapWidth, mapHeight, gridSize);
    const p2 = pixelToWorld(wall.x2, wall.y2, mapWidth, mapHeight, gridSize);
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.05) continue;

    const angle = -Math.atan2(dz, dx);
    const midX = (p1.x + p2.x) / 2;
    const midZ = (p1.z + p2.z) / 2;
    const seed = hashId(wall.id);
    const variant = seed % 3;

    if (wall.wallType === 'terrain') {
      const h = Math.min(fullWallHeight, 0.52);
      const geo = createOrganicRockWallGeometry(length, h, wallThickness * 1.25, seed);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.position.set(midX, h / 2 - 0.04, midZ);
      mesh.rotation.y = angle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { wallId: wall.id, wallType: wall.wallType };
      group.add(mesh);
      continue;
    }

    if (wall.wallType === 'window') {
      const matDef = getMaterialDef(wall.materialId || defaultWallMaterial);
      const isOrganic = wallStyle === 'cavern' || ORGANIC_MATERIAL_IDS.has(matDef.id);
      const sillH = fullWallHeight * 0.4;
      const paneH = fullWallHeight * 0.44;
      const lintelH = fullWallHeight * 0.16;

      const segStoneMat = createPbrWallMaterial(
        matDef,
        length / 1.8,
        sillH / 1.8,
        variant,
        isWireframe,
        true
      );
      materials.push(segStoneMat);

      const sillGeo = ensureUv1(new THREE.BoxGeometry(length, sillH + 0.14, wallThickness));
      const sillLedgeGeo = new THREE.BoxGeometry(length + 0.06, 0.07, wallThickness * 1.48);
      const paneGeo = new THREE.BoxGeometry(length, paneH, wallThickness * 0.25);
      const lintelGeo = new THREE.BoxGeometry(length + 0.08, lintelH, wallThickness * 1.26);
      geometries.push(sillGeo, sillLedgeGeo, paneGeo, lintelGeo);

      const winGroup = new THREE.Group();
      winGroup.position.set(midX, 0, midZ);
      winGroup.rotation.y = angle;
      winGroup.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };

      const sill = new THREE.Mesh(sillGeo, segStoneMat);
      sill.position.y = (sillH - 0.14) / 2;
      sill.castShadow = true;
      sill.receiveShadow = true;
      sill.userData = { wallId: wall.id, wallType: wall.wallType };

      const sillLedge = new THREE.Mesh(sillLedgeGeo, trimMat);
      sillLedge.position.y = sillH + 0.01;
      sillLedge.receiveShadow = true;

      const pane = new THREE.Mesh(paneGeo, stainedGlassMat);
      pane.position.y = sillH + paneH / 2;

      const lintel = new THREE.Mesh(lintelGeo, trimMat);
      lintel.position.y = sillH + paneH + lintelH / 2;
      lintel.castShadow = true;
      lintel.receiveShadow = true;

      winGroup.add(sill, sillLedge, pane, lintel);

      // Forged-iron Gothic mullions (vertical bars + horizontal transom)
      const numMullions = Math.max(1, Math.floor(length * 2.2));
      const vBarGeo = new THREE.BoxGeometry(0.032, paneH, wallThickness * 0.45);
      const hBarGeo = new THREE.BoxGeometry(length, 0.032, wallThickness * 0.45);
      geometries.push(vBarGeo, hBarGeo);
      for (let m = 1; m <= numMullions; m++) {
        const mx = -length / 2 + (m / (numMullions + 1)) * length;
        const vBar = new THREE.Mesh(vBarGeo, ironMullionMat);
        vBar.position.set(mx, sillH + paneH / 2, 0);
        winGroup.add(vBar);
      }
      const hBar = new THREE.Mesh(hBarGeo, ironMullionMat);
      hBar.position.set(0, sillH + paneH * 0.56, 0);
      winGroup.add(hBar);

      // Subtle volumetric light shaft streaming from the window in full mode
      if (isFull && !isWireframe) {
        const shaftGeo = new THREE.PlaneGeometry(Math.max(0.4, length * 0.85), 2.4);
        geometries.push(shaftGeo);
        const shaftA = new THREE.Mesh(shaftGeo, lightShaftMat);
        shaftA.position.set(0, sillH + paneH * 0.25, 0.72);
        shaftA.rotation.x = -Math.PI * 0.28;
        shaftA.renderOrder = 4;
        const shaftB = new THREE.Mesh(shaftGeo, lightShaftMat);
        shaftB.position.set(0, sillH + paneH * 0.25, -0.72);
        shaftB.rotation.x = Math.PI * 0.28;
        shaftB.renderOrder = 4;
        winGroup.add(shaftA, shaftB);
      }

      group.add(winGroup);
      addCornerBastion(p1.x, p1.z, matDef, wall.id, variant, isOrganic);
      addCornerBastion(p2.x, p2.z, matDef, wall.id, variant, isOrganic);
      continue;
    }

    if (wall.wallType === 'door' || wall.wallType === 'secret_door') {
      const doorHeight = fullWallHeight * 0.84;
      const doorDepthPad = 0.14;
      const pivot = new THREE.Group();
      pivot.position.set(p1.x, 0, p1.z);
      pivot.rotation.y = angle + (wall.doorState === 'open' ? Math.PI * 0.45 : 0);
      pivot.userData = { wallId: wall.id, wallType: wall.wallType, doorState: wall.doorState };

      const resolvedDoorId =
        wall.materialId || (wall.wallType === 'secret_door' ? 'door_stone' : defaultDoorMaterial);
      const doorDef = getMaterialDef(resolvedDoorId);

      if (doorDef.pattern === 'portcullis') {
        const barMat = new THREE.MeshStandardMaterial({
          color: doorDef.baseColor,
          roughness: doorDef.roughness,
          metalness: doorDef.metalness,
          wireframe: isWireframe,
        });
        materials.push(barMat);

        const numBars = Math.max(3, Math.round(length * 4));
        const vBarGeo = new THREE.CylinderGeometry(0.025, 0.025, doorHeight + doorDepthPad, 6);
        const hBarGeo = new THREE.BoxGeometry(length, 0.045, 0.06);
        geometries.push(vBarGeo, hBarGeo);

        for (let b = 0; b < numBars; b++) {
          const bx = ((b + 0.5) / numBars) * length;
          const vBar = new THREE.Mesh(vBarGeo, barMat);
          vBar.position.set(bx, (doorHeight - doorDepthPad) / 2, 0);
          vBar.userData = { wallId: wall.id, wallType: wall.wallType, isDoor: true };
          pivot.add(vBar);
        }
        for (const hy of [doorHeight * 0.25, doorHeight * 0.75, doorHeight - 0.04]) {
          const hBar = new THREE.Mesh(hBarGeo, barMat);
          hBar.position.set(length / 2, hy, 0);
          hBar.userData = { wallId: wall.id, wallType: wall.wallType, isDoor: true };
          pivot.add(hBar);
        }
      } else {
        const doorGeo = ensureUv1(
          new THREE.BoxGeometry(length, doorHeight + doorDepthPad, wallThickness * 0.65)
        );
        geometries.push(doorGeo);

        const doorMat =
          wall.wallType === 'secret_door' && !wall.materialId
            ? secretDoorMat
            : wall.doorState === 'locked' && !wall.materialId
              ? doorLockedMat
              : createPbrWallMaterial(doorDef, 1, 1, 0, isWireframe, false);
        if (doorMat !== secretDoorMat && doorMat !== doorLockedMat) {
          materials.push(doorMat);
        }

        const doorMesh = new THREE.Mesh(doorGeo, doorMat);
        doorMesh.position.set(length / 2, (doorHeight - doorDepthPad) / 2, 0);
        doorMesh.castShadow = true;
        doorMesh.receiveShadow = true;
        doorMesh.userData = { wallId: wall.id, wallType: wall.wallType, isDoor: true };
        pivot.add(doorMesh);
      }

      group.add(pivot);
      doorMeshes.set(wall.id, pivot);

      // Gothic pointed stone archway over the doorway opening
      const archRise = Math.min(0.42, length * 0.34);
      const archGeo = createGothicArchHeaderGeometry(
        Math.max(0.4, length * 0.92),
        archRise,
        wallThickness * 1.24
      );
      geometries.push(archGeo);
      const archMesh = new THREE.Mesh(archGeo, trimMat);
      archMesh.position.set(midX, doorHeight - archRise * 0.45, midZ);
      archMesh.rotation.y = angle;
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      archMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };
      group.add(archMesh);

      const jambMatDef = getMaterialDef(defaultWallMaterial);
      const jambOrganic = wallStyle === 'cavern' || ORGANIC_MATERIAL_IDS.has(jambMatDef.id);
      addCornerBastion(p1.x, p1.z, jambMatDef, wall.id, variant, jambOrganic);
      addCornerBastion(p2.x, p2.z, jambMatDef, wall.id, variant, jambOrganic);
      continue;
    }

    // Standard / solid wall
    const matDef = getMaterialDef(wall.materialId || defaultWallMaterial);
    const isOrganic = wallStyle === 'cavern' || ORGANIC_MATERIAL_IDS.has(matDef.id);

    const segStoneMat = createPbrWallMaterial(
      matDef,
      length / 1.8,
      fullWallHeight / 1.8,
      variant,
      isWireframe,
      true
    );
    const segTrimMat = new THREE.MeshStandardMaterial({
      color: matDef.trimColor ?? 0x334155,
      roughness: 0.85,
      metalness: 0.14,
      wireframe: isWireframe,
    });
    materials.push(segStoneMat, segTrimMat);

    if (isOrganic) {
      const rockGeo = createOrganicRockWallGeometry(
        length,
        fullWallHeight + 0.18,
        wallThickness,
        seed
      );
      geometries.push(rockGeo);
      const rockMesh = new THREE.Mesh(rockGeo, segStoneMat);
      rockMesh.position.set(midX, (fullWallHeight - 0.16) / 2, midZ);
      rockMesh.rotation.y = angle;
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      rockMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };
      group.add(rockMesh);

      if (isFull) {
        fadeEntries.push({
          midpoint: new THREE.Vector3(midX, fullWallHeight / 2, midZ),
          materials: [segStoneMat],
        });
      }

      addCornerBastion(p1.x, p1.z, matDef, wall.id, variant, true);
      addCornerBastion(p2.x, p2.z, matDef, wall.id, variant, true);
      continue;
    }

    // Architectural masonry wall: core + stepped plinth + overhanging cornice + periodic buttresses + weathered merlons
    const segGroup = new THREE.Group();
    segGroup.position.set(midX, 0, midZ);
    segGroup.rotation.y = angle;
    segGroup.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };

    const wallGeo = ensureUv1(new THREE.BoxGeometry(length, fullWallHeight + 0.16, wallThickness));
    geometries.push(wallGeo);

    const wallMesh = new THREE.Mesh(wallGeo, segStoneMat);
    wallMesh.position.y = (fullWallHeight - 0.16) / 2;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    wallMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };
    segGroup.add(wallMesh);

    // Batch all decorative trim (plinths + cornice + buttresses + weathered merlons) into ONE draw call per wall
    const trimParts: THREE.BufferGeometry[] = [];
    const plinthLowerGeo = new THREE.BoxGeometry(length + 0.04, 0.24, wallThickness * 1.46);
    plinthLowerGeo.translate(0, -0.02, 0);
    trimParts.push(plinthLowerGeo);

    const plinthUpperGeo = new THREE.BoxGeometry(length + 0.02, 0.14, wallThickness * 1.26);
    plinthUpperGeo.translate(0, 0.16, 0);
    trimParts.push(plinthUpperGeo);

    const corniceGeo = new THREE.BoxGeometry(length + 0.06, 0.1, wallThickness * 1.38);
    corniceGeo.translate(0, fullWallHeight + 0.04, 0);
    trimParts.push(corniceGeo);

    // Periodic stone buttresses along longer walls (>= 1.8 tiles)
    if (length >= 1.8) {
      const buttressCount = Math.floor(length / 2.1);
      for (let b = 1; b <= buttressCount; b++) {
        const bx = -length / 2 + (b / (buttressCount + 1)) * length;
        const bGeo = buttressGeo.clone();
        bGeo.translate(bx, 0, 0);
        trimParts.push(bGeo);
      }
    }

    // Weathered crenellated merlons on top of full walls to break the flat box horizon
    if (isFull && length >= 1.1) {
      const merlonSpacing = 0.72;
      const count = Math.max(1, Math.floor((length - 0.35) / merlonSpacing));
      const merlonW = 0.34;
      const merlonD = wallThickness * 1.14;
      for (let m = 0; m < count; m++) {
        const mHash = (seed + m * 131) % 17;
        if (mHash === 0) continue; // missing/crumbled battlement stone
        const mHeight = mHash < 4 ? 0.11 : 0.19;
        const merlonGeo = new THREE.BoxGeometry(merlonW, mHeight, merlonD);
        const mx = -((count - 1) * merlonSpacing) / 2 + m * merlonSpacing;
        merlonGeo.translate(mx, fullWallHeight + 0.09 + mHeight / 2, 0);
        trimParts.push(merlonGeo);
      }
    }

    // Normalize index state & attributes (BoxGeometry is indexed, ExtrudeGeometry buttress is non-indexed)
    const normalizedTrimParts = trimParts.map((part) => {
      const nonIndexed = part.index ? part.toNonIndexed() : part;
      if (nonIndexed !== part) part.dispose();
      if (nonIndexed.getAttribute('uv1')) nonIndexed.deleteAttribute('uv1');
      return nonIndexed;
    });
    const mergedTrimGeo = mergeGeometries(normalizedTrimParts, false);
    normalizedTrimParts.forEach((p) => p.dispose());
    if (mergedTrimGeo) {
      geometries.push(mergedTrimGeo);
      const trimMesh = new THREE.Mesh(mergedTrimGeo, segTrimMat);
      trimMesh.castShadow = false; // Main wallMesh already casts the full solid wall shadow
      trimMesh.receiveShadow = true;
      trimMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };
      segGroup.add(trimMesh);
    }

    group.add(segGroup);
    if (isFull) {
      fadeEntries.push({
        midpoint: new THREE.Vector3(midX, fullWallHeight / 2, midZ),
        materials: [segStoneMat, segTrimMat],
      });
    }

    addCornerBastion(p1.x, p1.z, matDef, wall.id, variant, false);
    addCornerBastion(p2.x, p2.z, matDef, wall.id, variant, false);
  }

  return {
    group,
    doorMeshes,
    fadeEntries,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
