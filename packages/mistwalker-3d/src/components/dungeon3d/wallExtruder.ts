import * as THREE from 'three';
import type { WallSegment, WallType, DoorState } from '../../contract';
import { getMaterialDef, getMaterialPbrBundle, type DungeonMaterialDef } from './materialCatalog';
import { applyGrimdarkSurfaceShader } from './grimdarkShaders';

function ensureUv1(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geo.attributes.uv1 && geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv);
  }
  return geo;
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
      ? new THREE.Vector2(bundle.normalScale, bundle.normalScale)
      : undefined,
    bumpMap: !hasPbr ? bundle?.map ?? null : null,
    bumpScale: !hasPbr ? matDef.bumpScale : 0,
    roughnessMap: bundle?.armMap ?? null,
    aoMap: bundle?.armMap ?? null,
    aoMapIntensity: bundle?.aoMapIntensity ?? 1.15,
    metalnessMap: matDef.metalness >= 0.5 ? bundle?.armMap ?? null : null,
    roughness: hasPbr ? Math.min(1, Math.max(0.75, matDef.roughness)) : matDef.roughness,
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

export type WallDisplayMode = 'full' | 'cutaway' | 'wireframe';
export type WallStyle = 'stone' | 'cavern';

function hashWallVariant(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 3;
}

export interface WallFadeEntry {
  midpoint: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
}

export interface ExtrudedWallsResult {
  group: THREE.Group;
  doorMeshes: Map<string, THREE.Object3D>;
  fadeEntries: WallFadeEntry[];
  dispose: () => void;
}

export interface NormalizedWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  wallType: WallType;
  doorState: DoorState;
  materialId?: string;
}

let cachedBaseWallTexture: THREE.Texture | null = null;

export function getBaseStoneWallTexture(): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  if (!cachedBaseWallTexture) {
    const loader = new THREE.TextureLoader();
    cachedBaseWallTexture = loader.load('/assets/dungeon3d/wall_stone.jpg');
    cachedBaseWallTexture.colorSpace = THREE.SRGBColorSpace;
    cachedBaseWallTexture.wrapS = THREE.RepeatWrapping;
    cachedBaseWallTexture.wrapT = THREE.RepeatWrapping;
  }
  return cachedBaseWallTexture;
}

export function normalizeWallSegment(wall: WallSegment): NormalizedWall | null {
  let x1: number | undefined;
  let y1: number | undefined;
  let x2: number | undefined;
  let y2: number | undefined;

  if (wall.p1 && wall.p2) {
    x1 = wall.p1.x;
    y1 = wall.p1.y;
    x2 = wall.p2.x;
    y2 = wall.p2.y;
  } else if (
    typeof wall.x1 === 'number' &&
    typeof wall.y1 === 'number' &&
    typeof wall.x2 === 'number' &&
    typeof wall.y2 === 'number'
  ) {
    x1 = wall.x1;
    y1 = wall.y1;
    x2 = wall.x2;
    y2 = wall.y2;
  } else if (Array.isArray(wall.points) && wall.points.length >= 4) {
    x1 = wall.points[0];
    y1 = wall.points[1];
    x2 = wall.points[2];
    y2 = wall.points[3];
  }

  if (
    x1 === undefined ||
    y1 === undefined ||
    x2 === undefined ||
    y2 === undefined ||
    Number.isNaN(x1) ||
    Number.isNaN(y1) ||
    Number.isNaN(x2) ||
    Number.isNaN(y2)
  ) {
    return null;
  }

  const wallType = (wall.wallType || wall.type || 'normal') as WallType;
  const doorState: DoorState = wall.doorState
    ? wall.doorState
    : wall.isOpen
      ? 'open'
      : 'closed';

  return {
    id: wall.id,
    x1,
    y1,
    x2,
    y2,
    wallType,
    doorState,
    materialId: wall.materialId,
  };
}

export function pixelToWorld(
  px: number,
  py: number,
  mapWidth: number,
  mapHeight: number,
  gridSize: number
): THREE.Vector3 {
  const worldX = (px - mapWidth / 2) / gridSize;
  const worldZ = (py - mapHeight / 2) / gridSize;
  return new THREE.Vector3(worldX, 0, worldZ);
}

export function worldToPixel(
  worldX: number,
  worldZ: number,
  mapWidth: number,
  mapHeight: number,
  gridSize: number
): { x: number; y: number } {
  return {
    x: worldX * gridSize + mapWidth / 2,
    y: worldZ * gridSize + mapHeight / 2,
  };
}

export function buildExtrudedWalls(
  walls: WallSegment[],
  options: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
    wallStyle?: WallStyle;
    defaultWallMaterial?: string;
    defaultDoorMaterial?: string;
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
  } = options;

  const group = new THREE.Group();
  group.name = 'dungeon-walls';

  const doorMeshes = new Map<string, THREE.Object3D>();
  const fadeEntries: WallFadeEntry[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const isWireframe = displayMode === 'wireframe';
  const fullWallHeight = displayMode === 'cutaway' ? 0.78 : 1.9;
  const wallThickness = wallStyle === 'cavern' ? 0.24 : 0.18;

  const defaultDef = getMaterialDef(defaultWallMaterial);
  const trimMat = new THREE.MeshStandardMaterial({
    color: defaultDef.trimColor ?? 0x64748b,
    roughness: 0.78,
    metalness: 0.12,
    wireframe: isWireframe,
  });
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.95,
    metalness: 0.05,
    wireframe: isWireframe,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
    wireframe: isWireframe,
  });
  const doorLockedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.55,
    metalness: 0.35,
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

  materials.push(trimMat, terrainMat, glassMat, doorLockedMat, secretDoorMat);

  const cornerKeys = new Set<string>();
  const pillarGeo = ensureUv1(
    new THREE.BoxGeometry(
      wallThickness * 1.24,
      fullWallHeight,
      wallThickness * 1.24
    )
  );
  const pillarCapGeo = new THREE.BoxGeometry(
    wallThickness * 1.38,
    0.07,
    wallThickness * 1.38
  );
  geometries.push(pillarGeo, pillarCapGeo);

  const addCornerPillar = (
    wx: number,
    wz: number,
    matDef: ReturnType<typeof getMaterialDef>,
    wallId: string,
    variant = 0
  ) => {
    const key = `${wx.toFixed(2)}_${wz.toFixed(2)}`;
    if (cornerKeys.has(key)) return;
    cornerKeys.add(key);

    const cornerMat = createPbrWallMaterial(
      matDef,
      0.5,
      fullWallHeight / 1.8,
      variant,
      isWireframe,
      true
    );
    const cornerCapMat = new THREE.MeshStandardMaterial({
      color: matDef.trimColor ?? 0x334155,
      roughness: 0.85,
      metalness: 0.12,
      wireframe: isWireframe,
    });
    materials.push(cornerMat, cornerCapMat);

    const pillar = new THREE.Mesh(pillarGeo, cornerMat);
    pillar.position.set(wx, fullWallHeight / 2, wz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    pillar.userData = { wallId, isWall: true };

    const cap = new THREE.Mesh(pillarCapGeo, cornerCapMat);
    cap.position.set(wx, fullWallHeight + 0.035, wz);
    cap.castShadow = false;
    cap.receiveShadow = true;
    cap.userData = { wallId, isWall: true };

    group.add(pillar, cap);
    if (displayMode === 'full') {
      fadeEntries.push({
        midpoint: new THREE.Vector3(wx, fullWallHeight / 2, wz),
        materials: [cornerMat, cornerCapMat],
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

    if (wall.wallType === 'terrain') {
      const h = Math.min(fullWallHeight, 0.48);
      const geo = new THREE.BoxGeometry(length, h, wallThickness * 1.35);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.position.set(midX, h / 2, midZ);
      mesh.rotation.y = angle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { wallId: wall.id, wallType: wall.wallType };
      group.add(mesh);
      continue;
    }

    if (wall.wallType === 'window') {
      const matDef = getMaterialDef(wall.materialId || defaultWallMaterial);
      const sillH = fullWallHeight * 0.42;
      const paneH = fullWallHeight * 0.42;
      const lintelH = fullWallHeight * 0.16;

      const segStoneMat = createPbrWallMaterial(
        matDef,
        length / 1.8,
        sillH / 1.8,
        hashWallVariant(wall.id),
        isWireframe,
        true
      );
      materials.push(segStoneMat);

      const sillGeo = ensureUv1(new THREE.BoxGeometry(length, sillH, wallThickness));
      const paneGeo = new THREE.BoxGeometry(length, paneH, wallThickness * 0.35);
      const lintelGeo = new THREE.BoxGeometry(length, lintelH, wallThickness);
      geometries.push(sillGeo, paneGeo, lintelGeo);

      const sill = new THREE.Mesh(sillGeo, segStoneMat);
      sill.position.set(midX, sillH / 2, midZ);
      sill.rotation.y = angle;
      sill.castShadow = true;
      sill.receiveShadow = true;
      sill.userData = { wallId: wall.id, wallType: wall.wallType };

      const pane = new THREE.Mesh(paneGeo, glassMat);
      pane.position.set(midX, sillH + paneH / 2, midZ);
      pane.rotation.y = angle;

      const lintel = new THREE.Mesh(lintelGeo, trimMat);
      lintel.position.set(midX, sillH + paneH + lintelH / 2, midZ);
      lintel.rotation.y = angle;
      lintel.castShadow = true;

      group.add(sill, pane, lintel);
      addCornerPillar(p1.x, p1.z, matDef, wall.id);
      addCornerPillar(p2.x, p2.z, matDef, wall.id);
      continue;
    }

    if (wall.wallType === 'door' || wall.wallType === 'secret_door') {
      const doorHeight = fullWallHeight * 0.88;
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
          vBar.castShadow = false;
          vBar.userData = { wallId: wall.id, wallType: wall.wallType, isDoor: true };
          pivot.add(vBar);
        }
        for (const hy of [doorHeight * 0.25, doorHeight * 0.75, doorHeight - 0.04]) {
          const hBar = new THREE.Mesh(hBarGeo, barMat);
          hBar.position.set(length / 2, hy, 0);
          hBar.castShadow = false;
          hBar.userData = { wallId: wall.id, wallType: wall.wallType, isDoor: true };
          pivot.add(hBar);
        }
      } else {
        const doorGeo = ensureUv1(new THREE.BoxGeometry(length, doorHeight + doorDepthPad, wallThickness * 0.65));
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

      // Architectural overhead stone lintel beam spanning the doorway opening
      const lintelH = Math.max(0.14, fullWallHeight - doorHeight);
      const doorLintelGeo = new THREE.BoxGeometry(length + wallThickness * 0.6, lintelH, wallThickness * 1.18);
      geometries.push(doorLintelGeo);
      const doorLintel = new THREE.Mesh(doorLintelGeo, trimMat);
      doorLintel.position.set(midX, doorHeight + lintelH / 2, midZ);
      doorLintel.rotation.y = angle;
      doorLintel.castShadow = true;
      doorLintel.receiveShadow = true;
      doorLintel.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };
      group.add(doorLintel);

      const jambMatDef = getMaterialDef(defaultWallMaterial);
      addCornerPillar(p1.x, p1.z, jambMatDef, wall.id);
      addCornerPillar(p2.x, p2.z, jambMatDef, wall.id);
      continue;
    }

    // Standard / solid wall with per-segment 2K PBR material, POM + rising damp, architectural plinth + cornice, and Wall Fade support
    const matDef = getMaterialDef(wall.materialId || defaultWallMaterial);
    const variant = hashWallVariant(wall.id);
    const segStoneMat = createPbrWallMaterial(
      matDef,
      length / 1.8,
      fullWallHeight / 1.8,
      variant,
      isWireframe,
      true
    );
    const segCapMat = new THREE.MeshStandardMaterial({
      color: matDef.trimColor ?? 0x334155,
      roughness: 0.86,
      metalness: 0.12,
      wireframe: isWireframe,
    });
    materials.push(segStoneMat, segCapMat);

    const wallGeo = ensureUv1(new THREE.BoxGeometry(length, fullWallHeight + 0.16, wallThickness));
    const plinthGeo = new THREE.BoxGeometry(length + 0.03, 0.34, wallThickness * 1.32);
    const capGeo = new THREE.BoxGeometry(length + 0.04, 0.08, wallThickness * 1.24);
    geometries.push(wallGeo, plinthGeo, capGeo);

    const wallMesh = new THREE.Mesh(wallGeo, segStoneMat);
    wallMesh.position.set(midX, (fullWallHeight - 0.16) / 2, midZ);
    wallMesh.rotation.y = angle;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    wallMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };

    // Recessed stone baseboard plinth extending -0.15 below y=0 to seal terrain relief seams
    const plinthMesh = new THREE.Mesh(plinthGeo, segCapMat);
    plinthMesh.position.set(midX, 0.02, midZ);
    plinthMesh.rotation.y = angle;
    plinthMesh.castShadow = false;
    plinthMesh.receiveShadow = true;
    plinthMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };

    const capMesh = new THREE.Mesh(capGeo, segCapMat);
    capMesh.position.set(midX, fullWallHeight + 0.04, midZ);
    capMesh.rotation.y = angle;
    capMesh.castShadow = false;
    capMesh.receiveShadow = true;
    capMesh.userData = { wallId: wall.id, wallType: wall.wallType, isWall: true };

    group.add(wallMesh, plinthMesh, capMesh);
    if (displayMode === 'full') {
      fadeEntries.push({
        midpoint: new THREE.Vector3(midX, fullWallHeight / 2, midZ),
        materials: [segStoneMat, segCapMat],
      });
    }

    addCornerPillar(p1.x, p1.z, matDef, wall.id, variant);
    addCornerPillar(p2.x, p2.z, matDef, wall.id, variant);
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
