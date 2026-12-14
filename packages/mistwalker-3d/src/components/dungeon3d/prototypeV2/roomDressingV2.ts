import * as THREE from 'three';
import type { WallSegment } from '../../../contract';
import { normalizeWallSegment, pixelToWorld, type WallDisplayMode } from '../wallExtruder';

export interface RoomDressingV2Handle {
  group: THREE.Group;
  dispose: () => void;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Prototype V2 Automatic Environmental Storytelling & Micro-Clutter:
 * - Instanced fallen stone rubble & pebbles hugging solid wall bases (single draw call)
 * - Silky translucent woven cobwebs tucked into upper 90° wall corners (full wall mode)
 * Strictly non-blocking: stays within 0.15..0.30 units of wall edges so tile centers remain clear.
 */
export function buildRoomDressingV2(
  walls: WallSegment[],
  options: {
    mapWidth: number;
    mapHeight: number;
    gridSize: number;
    displayMode: WallDisplayMode;
  }
): RoomDressingV2Handle {
  const { mapWidth, mapHeight, gridSize, displayMode } = options;
  const group = new THREE.Group();
  group.name = 'v2-room-dressing';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  if (displayMode === 'wireframe' || walls.length === 0) {
    return {
      group,
      dispose: () => {},
    };
  }

  const wallHeight = displayMode === 'cutaway' ? 0.82 : 2.02;

  interface EdgeRef {
    id: string;
    p1: THREE.Vector3;
    p2: THREE.Vector3;
    dir: THREE.Vector3;
    normal: THREE.Vector3;
    len: number;
  }

  const solidEdges: EdgeRef[] = [];
  const endpointMap = new Map<string, Array<{ pos: THREE.Vector3; outDir: THREE.Vector3 }>>();

  for (const raw of walls) {
    const w = normalizeWallSegment(raw);
    if (!w || w.wallType === 'door' || w.wallType === 'secret_door') continue;
    const p1 = pixelToWorld(w.x1, w.y1, mapWidth, mapHeight, gridSize);
    const p2 = pixelToWorld(w.x2, w.y2, mapWidth, mapHeight, gridSize);
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.35) continue;

    const dir = new THREE.Vector3(dx / len, 0, dz / len);
    const normal = new THREE.Vector3(-dir.z, 0, dir.x);
    solidEdges.push({ id: w.id, p1, p2, dir, normal, len });

    const k1 = `${p1.x.toFixed(1)}_${p1.z.toFixed(1)}`;
    const k2 = `${p2.x.toFixed(1)}_${p2.z.toFixed(1)}`;
    const list1 = endpointMap.get(k1) || [];
    list1.push({ pos: p1, outDir: dir.clone() });
    endpointMap.set(k1, list1);

    const list2 = endpointMap.get(k2) || [];
    list2.push({ pos: p2, outDir: dir.clone().negate() });
    endpointMap.set(k2, list2);
  }

  // 1. Instanced Fallen Rubble & Pebbles along solid wall bases
  const rubbleTransforms: Array<{
    pos: THREE.Vector3;
    rot: THREE.Euler;
    scale: THREE.Vector3;
    colorHex: number;
  }> = [];

  const rubblePalette = [0x475569, 0x57534e, 0x3f3f46, 0x64748b, 0x52525b];

  for (const edge of solidEdges) {
    const seed = hashStr(edge.id);
    // Scatter 1-3 rubble clusters per ~2.5 tiles of wall
    const clusters = Math.min(4, Math.floor(edge.len / 1.9));
    for (let c = 0; c < clusters; c++) {
      const h = (seed + c * 73) % 1000;
      if (h % 3 === 0) continue; // keep some walls clean for natural rhythm
      const t = 0.18 + (((h * 19) % 64) / 100);
      const side = (h % 2 === 0 ? 1 : -1);
      const baseX = edge.p1.x + edge.dir.x * (edge.len * t);
      const baseZ = edge.p1.z + edge.dir.z * (edge.len * t);

      // 3-4 small stones per cluster
      const stoneCount = 3 + (h % 2);
      for (let s = 0; s < stoneCount; s++) {
        const sh = (h * 31 + s * 97) % 1000;
        const alongOff = (((sh % 100) / 100) - 0.5) * 0.34;
        const outOff = (0.14 + ((sh % 17) / 100)) * side;
        const px = baseX + edge.dir.x * alongOff + edge.normal.x * outOff;
        const pz = baseZ + edge.dir.z * alongOff + edge.normal.z * outOff;
        const baseScale = s === 0 ? 0.085 : 0.045 + ((sh % 35) / 1000);
        rubbleTransforms.push({
          pos: new THREE.Vector3(px, baseScale * 0.42, pz),
          rot: new THREE.Euler(
            (sh % 628) / 100,
            ((sh * 3) % 628) / 100,
            ((sh * 7) % 628) / 100
          ),
          scale: new THREE.Vector3(
            baseScale * (0.9 + ((sh % 5) * 0.14)),
            baseScale * (0.55 + ((sh % 4) * 0.12)),
            baseScale * (0.85 + (((sh * 2) % 5) * 0.14))
          ),
          colorHex: rubblePalette[sh % rubblePalette.length],
        });
      }
    }
  }

  if (rubbleTransforms.length > 0) {
    const rubbleGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const rubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.06,
    });
    geometries.push(rubbleGeo);
    materials.push(rubbleMat);

    const instMesh = new THREE.InstancedMesh(rubbleGeo, rubbleMat, rubbleTransforms.length);
    instMesh.castShadow = false;
    instMesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    rubbleTransforms.forEach((item, i) => {
      dummy.position.copy(item.pos);
      dummy.rotation.copy(item.rot);
      dummy.scale.copy(item.scale);
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(item.colorHex);
      instMesh.setColorAt(i, tmpColor);
    });
    instMesh.instanceMatrix.needsUpdate = true;
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    group.add(instMesh);
  }

  // 2. Silky Woven Corner Cobwebs in upper 90° wall corners (full wall mode only)
  if (displayMode === 'full') {
    const webMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {},
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          // Triangular barycentric mask (corner at 0,0; edges along u and v)
          float sum = vUv.x + vUv.y;
          if (sum > 0.98) discard;

          // Concentric curved silk rings + radial anchor strands
          float r = length(vUv);
          float angle = atan(vUv.y, vUv.x);
          float rings = smoothstep(0.76, 0.96, abs(sin(r * 24.0)));
          float spokes = smoothstep(0.84, 0.98, abs(sin(angle * 7.0)));
          float strands = max(rings * 0.75, spokes * 0.85);

          // Soft catenary outer edge fade
          float edgeFade = 1.0 - smoothstep(0.68, 0.96, sum);
          float alpha = (0.09 + strands * 0.34) * edgeFade;
          if (alpha < 0.02) discard;

          gl_FragColor = vec4(0.82, 0.86, 0.92, alpha);
        }
      `,
    });
    materials.push(webMat);

    // Reusable triangular cobweb BufferGeometry spanning from corner (0,0,0) along +X and +Z
    const webSize = 0.56;
    const webGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, 0,
      webSize, -0.14, 0,
      0, -0.14, webSize,
    ]);
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      0, 1,
    ]);
    webGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    webGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    webGeo.computeVertexNormals();
    geometries.push(webGeo);

    let webCount = 0;
    for (const [key, entries] of endpointMap.entries()) {
      if (entries.length < 2 || webCount >= 48) continue;
      if (hashStr(key) % 2 !== 0) continue; // ~50% of corners get webs

      const a = entries[0];
      const b = entries[1];
      const dot = Math.abs(a.outDir.dot(b.outDir));
      if (dot > 0.35) continue; // only roughly perpendicular corners

      // Build basis matrix aligning +X to a.outDir and +Z to b.outDir
      const xAxis = a.outDir.clone().normalize();
      const zAxis = b.outDir.clone().normalize();
      const yAxis = new THREE.Vector3(0, 1, 0);
      const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);

      const webMesh = new THREE.Mesh(webGeo, webMat);
      webMesh.position.set(
        a.pos.x + (xAxis.x + zAxis.x) * 0.11,
        wallHeight * 0.84,
        a.pos.z + (xAxis.z + zAxis.z) * 0.11
      );
      webMesh.quaternion.setFromRotationMatrix(basis);
      webMesh.renderOrder = 3;
      group.add(webMesh);
      webCount++;
    }
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
