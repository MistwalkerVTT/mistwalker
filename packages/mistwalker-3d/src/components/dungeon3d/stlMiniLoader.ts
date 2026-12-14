import * as THREE from 'three';
import { applyMiniWashDrybrushShader } from './grimdarkShaders';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

export interface LoadedMini {
  id: string;
  name: string;
  group: THREE.Group;
  gridX: number;
  gridZ: number;
  sizeSquares: number;
  color: string;
  dispose: () => void;
}

const loader = new STLLoader();

/**
 * Parses an STL ArrayBuffer into a grounded, auto-scaled Three.js Group
 * fitted to a D&D tabletop base (1 unit = 5ft square).
 */
export function buildMiniFromStlBuffer(
  buffer: ArrayBuffer,
  options: {
    id: string;
    name: string;
    sizeSquares?: number;
    color?: string;
    gridX?: number;
    gridZ?: number;
  }
): LoadedMini {
  const sizeSquares = options.sizeSquares ?? 1;
  const color = options.color ?? '#f59e0b';
  const gridX = options.gridX ?? 0;
  const gridZ = options.gridZ ?? 0;

  const rawGeo = loader.parse(buffer);
  rawGeo.computeVertexNormals();
  rawGeo.computeBoundingBox();

  const bbox = rawGeo.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bbox.getSize(size);
  bbox.getCenter(center);

  // Many 3D-print STLs are Z-up; detect if Z is noticeably taller than Y and rotate to Y-up
  const isZUp = size.z > size.y * 1.15;
  if (isZUp) {
    rawGeo.rotateX(-Math.PI / 2);
    rawGeo.computeBoundingBox();
    rawGeo.boundingBox!.getSize(size);
    rawGeo.boundingBox!.getCenter(center);
  }

  // Center X/Z at origin and rest bottom on Y = 0
  rawGeo.translate(-center.x, -rawGeo.boundingBox!.min.y, -center.z);

  // Scale footprint to fit ~82% of the token's grid square(s)
  const footprint = Math.max(size.x, size.z, 0.001);
  const targetWidth = sizeSquares * 0.82;
  const scale = targetWidth / footprint;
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
  mesh.position.y = 0.04; // sit atop base disc

  // Tabletop circular base disc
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

  // Selection / team ring
  const ringGeo = new THREE.RingGeometry(baseRadius * 0.88, baseRadius * 1.02, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.048;

  const group = new THREE.Group();
  group.name = `mini-${options.id}`;
  group.userData = { miniId: options.id };
  group.add(baseMesh, ringMesh, mesh);
  group.position.set(gridX, 0, gridZ);

  return {
    id: options.id,
    name: options.name,
    group,
    gridX,
    gridZ,
    sizeSquares,
    color,
    dispose: () => {
      rawGeo.dispose();
      miniMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}
