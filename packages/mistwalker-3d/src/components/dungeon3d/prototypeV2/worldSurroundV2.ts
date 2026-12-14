import * as THREE from 'three';
import type { PrototypeBiomeId } from './biomeBackdropV2';

export interface WorldSurroundV2Handle {
  group: THREE.Group;
  setBiome: (biomeId: PrototypeBiomeId, fogHex: number, horizonHex: number) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

// Deterministic 2D hash / value noise / FBM for reproducible terrain & vista placement
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Signed box distance outside the playable battlemap rectangle (worldW x worldH).
 * Negative inside the map, 0 at the exact map border, positive outside.
 */
function signedOutsideMapDist(x: number, z: number, halfW: number, halfH: number): number {
  const dx = Math.abs(x) - halfW;
  const dz = Math.abs(z) - halfH;
  if (dx <= 0 && dz <= 0) {
    return Math.max(dx, dz);
  }
  const ox = Math.max(dx, 0);
  const oz = Math.max(dz, 0);
  return Math.hypot(ox, oz);
}

/**
 * Computes biome-specific surround terrain height for any world (x, z).
 * Inside the playable map footprint, depresses cleanly below y=0 to avoid any Z-fighting.
 */
function sampleSurroundHeight(
  x: number,
  z: number,
  halfW: number,
  halfH: number,
  biomeId: PrototypeBiomeId
): number {
  const outDist = signedOutsideMapDist(x, z, halfW, halfH);
  if (outDist < -0.4) {
    return -0.65;
  }

  const nLow = fbm2(x * 0.022 + 11.3, z * 0.022 - 7.1, 4);
  const nMid = fbm2(x * 0.065 - 3.7, z * 0.065 + 19.2, 3);
  const ridge = 1.0 - Math.abs(fbm2(x * 0.018 + 4.1, z * 0.018 + 2.7, 3) * 2.0 - 1.0);
  const edgeRamp = smoothstep(-0.25, 4.5, outDist);
  const farRamp = smoothstep(14, 78, outDist);

  if (biomeId === 'crypt_vault') {
    // Subterranean cutaway bedrock: rises right outside the dungeon border into dark carved earth/rock
    const shelfRise = smoothstep(-0.15, 2.2, outDist);
    const plateau = 2.05 + (nMid - 0.5) * 1.15;
    const outerCavernWall = farRamp * (4.5 + ridge * 11.0);
    return THREE.MathUtils.lerp(-0.22, plateau + outerCavernWall, shelfRise);
  }

  if (biomeId === 'stormy_coast') {
    // Rocky coastal shelf dropping into horizon ocean, with dramatic sea cliffs in the far distance
    const coastDrop = smoothstep(0.0, 5.5, outDist);
    const cliffNoise = smoothstep(0.62, 0.84, nLow) * smoothstep(26, 75, outDist);
    const shore = THREE.MathUtils.lerp(-0.12, -1.35 + (nMid - 0.5) * 0.55, coastDrop);
    return shore + cliffNoise * (8.5 + ridge * 12.0);
  }

  if (biomeId === 'volcanic_hell') {
    // Jagged basalt wastes with low magma channels and distant obsidian ridges
    const basalt = -0.35 + (nMid - 0.35) * 2.2 + Math.pow(ridge, 2.2) * (1.8 + farRamp * 15.0);
    return THREE.MathUtils.lerp(-0.22, basalt, edgeRamp);
  }

  if (biomeId === 'three_moons') {
    // Dark rolling moorland climbing into dramatic moonlit mountain ridges
    const hills = (nLow - 0.42) * 3.8 + (nMid - 0.5) * 1.1;
    const peaks = farRamp * (3.2 + Math.pow(ridge, 1.8) * 16.5);
    return THREE.MathUtils.lerp(-0.18, hills + peaks, edgeRamp);
  }

  // sunlit_ruins: warm rolling countryside and distant golden-hour mountain ridges
  const rolling = (nLow - 0.45) * 3.2 + (nMid - 0.5) * 0.9;
  const mountains = farRamp * (2.6 + Math.pow(ridge, 1.7) * 14.5);
  return THREE.MathUtils.lerp(-0.16, rolling + mountains, edgeRamp);
}

interface TerrainPalette {
  low: THREE.Color;
  mid: THREE.Color;
  high: THREE.Color;
  accent: THREE.Color;
  edgeMist: THREE.Color;
  propPrimary: number;
  propSecondary: number;
}

function getBiomeTerrainPalette(biomeId: PrototypeBiomeId): TerrainPalette {
  switch (biomeId) {
    case 'crypt_vault':
      return {
        low: new THREE.Color(0x0b0e14),
        mid: new THREE.Color(0x171c26),
        high: new THREE.Color(0x232a36),
        accent: new THREE.Color(0x090b10),
        edgeMist: new THREE.Color(0x111722),
        propPrimary: 0x1d2330,
        propSecondary: 0x141821,
      };
    case 'three_moons':
      return {
        low: new THREE.Color(0x0c1320),
        mid: new THREE.Color(0x172338),
        high: new THREE.Color(0x283854),
        accent: new THREE.Color(0x1b2d45),
        edgeMist: new THREE.Color(0x162238),
        propPrimary: 0x132033,
        propSecondary: 0x1e2c42,
      };
    case 'volcanic_hell':
      return {
        low: new THREE.Color(0x1a0b08),
        mid: new THREE.Color(0x241512),
        high: new THREE.Color(0x33201c),
        accent: new THREE.Color(0x9a2c0c),
        edgeMist: new THREE.Color(0x2c100a),
        propPrimary: 0x1d1312,
        propSecondary: 0x2b1713,
      };
    case 'stormy_coast':
      return {
        low: new THREE.Color(0x0d1b24),
        mid: new THREE.Color(0x1c2c36),
        high: new THREE.Color(0x2f414d),
        accent: new THREE.Color(0x162936),
        edgeMist: new THREE.Color(0x1a2c38),
        propPrimary: 0x1e2b33,
        propSecondary: 0x2a3b45,
      };
    case 'sunlit_ruins':
    default:
      return {
        low: new THREE.Color(0x2f281c),
        mid: new THREE.Color(0x473c28),
        high: new THREE.Color(0x6b583e),
        accent: new THREE.Color(0x3a4729),
        edgeMist: new THREE.Color(0x4a392a),
        propPrimary: 0x303b22,
        propSecondary: 0x5c4d3b,
      };
  }
}

/**
 * Builds the continuous outer surround terrain mesh + biome-appropriate vertex colors.
 */
function buildSurroundTerrainMesh(
  worldW: number,
  worldH: number,
  biomeId: PrototypeBiomeId
): THREE.Mesh {
  const halfW = worldW * 0.5;
  const halfH = worldH * 0.5;
  const size = Math.max(230, Math.max(worldW, worldH) * 5.2);
  const segs = 112;

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const palette = getBiomeTerrainPalette(biomeId);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleSurroundHeight(x, z, halfW, halfH, biomeId);
    pos.setY(i, y);

    const n = fbm2(x * 0.08 + 5.2, z * 0.08 - 2.9, 3);
    const elevT = smoothstep(-0.4, 8.5, y);

    tmpColor.copy(palette.low).lerp(palette.mid, smoothstep(0.15, 0.72, n));
    tmpColor.lerp(palette.high, elevT * 0.78);

    if (biomeId === 'sunlit_ruins' && y > -0.2 && y < 3.2) {
      // Subtle mossy/grassy patches in low rolling terrain
      tmpColor.lerp(palette.accent, smoothstep(0.45, 0.78, n) * 0.55);
    } else if (biomeId === 'volcanic_hell' && y < 0.05) {
      // Faint ember glow tint along low basalt channels
      tmpColor.lerp(palette.accent, smoothstep(0.55, 0.85, n) * 0.65);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: biomeId === 'volcanic_hell' ? 0.78 : 0.92,
    metalness: biomeId === 'crypt_vault' ? 0.1 : 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'v2-world-surround-terrain';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Builds a soft noise-feathered boundary transition skirt around the 4 map edges
 * so the rectangular 2D battlemap blends organically into the surrounding world.
 */
function buildEdgeFeatherSkirt(
  worldW: number,
  worldH: number,
  biomeId: PrototypeBiomeId,
  fogHex: number
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const margin = 12;
  const geo = new THREE.PlaneGeometry(worldW + margin * 2, worldH + margin * 2, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const palette = getBiomeTerrainPalette(biomeId);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uEdgeColor: { value: palette.edgeMist.clone() },
      uFogColor: { value: new THREE.Color(fogHex) },
      uHalfSize: { value: new THREE.Vector2(worldW * 0.5, worldH * 0.5) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uEdgeColor;
      uniform vec3 uFogColor;
      uniform vec2 uHalfSize;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 d = abs(vWorldPos.xz) - uHalfSize;
        float outside = max(d.x, d.y);

        // Organic noise wobble so the map edge never reads as a razor-straight line
        float n1 = vnoise(vWorldPos.xz * 0.42 + vec2(uTime * 0.03, -uTime * 0.02));
        float n2 = vnoise(vWorldPos.xz * 0.95 - vec2(uTime * 0.02, uTime * 0.025));
        float wobble = (n1 * 0.65 + n2 * 0.35 - 0.5) * 1.45;
        float dist = outside + wobble;

        // Soft bell curve peaking right over the map border seam
        float innerMask = smoothstep(-1.35, 0.25, dist);
        float outerMask = 1.0 - smoothstep(1.6, 8.5, dist);
        float alpha = innerMask * outerMask * (0.62 + 0.32 * n1);
        if (alpha < 0.01) discard;

        vec3 col = mix(uEdgeColor, uFogColor, smoothstep(0.0, 5.5, dist) * 0.65);
        gl_FragColor = vec4(col, alpha * 0.92);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'v2-world-edge-feather';
  mesh.position.y = 0.045;
  mesh.renderOrder = 3;
  return { mesh, material };
}

/**
 * Builds a horizon-scale animated ocean or magma plane for coastal & volcanic biomes.
 * Automatically masks out the playable map rectangle so it never clips through the floor.
 */
function buildHorizonFluidPlane(
  worldW: number,
  worldH: number,
  mode: 'ocean' | 'lava',
  fogHex: number
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const size = Math.max(245, Math.max(worldW, worldH) * 5.6);
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const isLava = mode === 'lava';
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uHalfSize: { value: new THREE.Vector2(worldW * 0.5, worldH * 0.5) },
      uBaseColor: { value: new THREE.Color(isLava ? 0x1a0705 : 0x091a26) },
      uAccentColor: { value: new THREE.Color(isLava ? 0xff5a1f : 0x3b6d85) },
      uFogColor: { value: new THREE.Color(fogHex) },
      uIsLava: { value: isLava ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uHalfSize;
      uniform vec3 uBaseColor;
      uniform vec3 uAccentColor;
      uniform vec3 uFogColor;
      uniform float uIsLava;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // Mask out interior of playable battlemap
        vec2 d = abs(vWorldPos.xz) - uHalfSize;
        float outside = max(d.x, d.y);
        if (outside < -0.1) discard;

        float distFromCenter = length(vWorldPos.xz);
        float fogFactor = 1.0 - exp(-pow(distFromCenter * 0.0125, 2.0));

        vec2 uv1 = vWorldPos.xz * (uIsLava > 0.5 ? 0.12 : 0.18) + vec2(uTime * 0.08, uTime * 0.05);
        vec2 uv2 = vWorldPos.xz * (uIsLava > 0.5 ? 0.24 : 0.34) - vec2(uTime * 0.06, -uTime * 0.09);
        float n = vnoise(uv1) * 0.6 + vnoise(uv2) * 0.4;

        vec3 col;
        if (uIsLava > 0.5) {
          float fissure = smoothstep(0.62, 0.84, n);
          float pulse = 0.75 + 0.25 * sin(uTime * 1.8 + n * 8.0);
          col = mix(uBaseColor, uAccentColor * (1.25 * pulse), fissure);
        } else {
          float crest = smoothstep(0.55, 0.86, n);
          col = mix(uBaseColor, uAccentColor, crest * 0.45);
        }

        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));
        float edgeAlpha = smoothstep(-0.1, 0.9, outside);
        gl_FragColor = vec4(col, edgeAlpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = `v2-horizon-${mode}`;
  mesh.position.y = isLava ? -0.32 : -0.42;
  return { mesh, material };
}

/**
 * Builds instanced 3D parallax vista silhouettes (trees, monoliths, sea stacks, obsidian spires,
 * cavern pillars) outside the playable map so camera orbit produces authentic depth parallax.
 */
function buildVistaSilhouettes(
  worldW: number,
  worldH: number,
  biomeId: PrototypeBiomeId
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  group.name = 'v2-world-vista-silhouettes';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const halfW = worldW * 0.5;
  const halfH = worldH * 0.5;
  const palette = getBiomeTerrainPalette(biomeId);

  // Primary silhouette geometry per biome
  let primaryGeo: THREE.BufferGeometry;
  let secondaryGeo: THREE.BufferGeometry;
  let primaryCount = 95;
  let secondaryCount = 48;

  if (biomeId === 'sunlit_ruins' || biomeId === 'three_moons') {
    // Stylized low-poly tapered pine / cypress + weathered ruin monoliths
    primaryGeo = new THREE.ConeGeometry(1.15, 5.4, 6);
    primaryGeo.translate(0, 2.7, 0);
    secondaryGeo = new THREE.BoxGeometry(1.3, 4.8, 1.3);
    secondaryGeo.translate(0, 2.4, 0);
    primaryCount = 120;
    secondaryCount = 34;
  } else if (biomeId === 'volcanic_hell') {
    // Jagged obsidian spires + fractured basalt columns
    primaryGeo = new THREE.ConeGeometry(1.4, 7.5, 5);
    primaryGeo.translate(0, 3.6, 0);
    secondaryGeo = new THREE.CylinderGeometry(0.9, 1.4, 5.2, 6);
    secondaryGeo.translate(0, 2.6, 0);
    primaryCount = 85;
    secondaryCount = 45;
  } else if (biomeId === 'stormy_coast') {
    // Coastal sea stacks & craggy promontory rocks
    primaryGeo = new THREE.DodecahedronGeometry(2.4, 0);
    primaryGeo.scale(1.0, 2.1, 0.85);
    primaryGeo.translate(0, 2.2, 0);
    secondaryGeo = new THREE.ConeGeometry(2.6, 8.2, 6);
    secondaryGeo.translate(0, 3.5, 0);
    primaryCount = 52;
    secondaryCount = 32;
  } else {
    // crypt_vault: massive rough subterranean cavern pillars & stalagmites ringing the cutaway rock
    primaryGeo = new THREE.CylinderGeometry(1.1, 2.1, 9.5, 7);
    primaryGeo.translate(0, 4.2, 0);
    secondaryGeo = new THREE.DodecahedronGeometry(1.8, 0);
    secondaryGeo.scale(1.3, 0.85, 1.2);
    secondaryGeo.translate(0, 0.9, 0);
    primaryCount = 56;
    secondaryCount = 64;
  }

  geometries.push(primaryGeo, secondaryGeo);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: palette.propPrimary,
    roughness: 0.92,
    metalness: biomeId === 'volcanic_hell' ? 0.18 : 0.04,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: palette.propSecondary,
    roughness: 0.88,
    metalness: 0.08,
  });
  materials.push(primaryMat, secondaryMat);

  const primaryInst = new THREE.InstancedMesh(primaryGeo, primaryMat, primaryCount);
  const secondaryInst = new THREE.InstancedMesh(secondaryGeo, secondaryMat, secondaryCount);
  primaryInst.receiveShadow = false;
  primaryInst.castShadow = false;
  secondaryInst.receiveShadow = false;
  secondaryInst.castShadow = false;

  const dummy = new THREE.Object3D();
  const baseRadius = Math.max(halfW, halfH);

  const placeRing = (
    inst: THREE.InstancedMesh,
    count: number,
    seedOffset: number,
    minClearance: number,
    maxSpread: number,
    scaleMin: number,
    scaleMax: number,
    tiltAmount: number
  ) => {
    let placed = 0;
    for (let attempt = 0; attempt < count * 5 && placed < count; attempt++) {
      const r1 = hash2(attempt * 1.37 + seedOffset, seedOffset * 0.73);
      const r2 = hash2(seedOffset * 1.19, attempt * 2.11 + seedOffset);
      const r3 = hash2(attempt * 0.89, attempt * 1.73 + seedOffset);

      const angle = r1 * Math.PI * 2;
      const dist = baseRadius + minClearance + Math.pow(r2, 1.25) * maxSpread;
      const x = Math.cos(angle) * dist * (halfW >= halfH ? 1.05 : 0.95);
      const z = Math.sin(angle) * dist * (halfH >= halfW ? 1.05 : 0.95);

      const outDist = signedOutsideMapDist(x, z, halfW, halfH);
      if (outDist < minClearance) continue;

      const y = sampleSurroundHeight(x, z, halfW, halfH, biomeId);
      const farBoost = 1.0 + smoothstep(18, 70, outDist) * 1.15;
      const s = THREE.MathUtils.lerp(scaleMin, scaleMax, r3) * farBoost;

      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set(
        (hash2(attempt, 3.1) - 0.5) * tiltAmount,
        hash2(attempt, 7.9) * Math.PI * 2,
        (hash2(attempt, 11.4) - 0.5) * tiltAmount
      );
      dummy.scale.set(
        s * (0.82 + hash2(attempt, 15.2) * 0.36),
        s * (0.85 + hash2(attempt, 19.7) * 0.55),
        s * (0.82 + hash2(attempt, 23.1) * 0.36)
      );
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
  };

  const minClear = biomeId === 'crypt_vault' ? 4.5 : biomeId === 'stormy_coast' ? 11.0 : 5.0;
  const tilt = biomeId === 'volcanic_hell' ? 0.32 : biomeId === 'sunlit_ruins' ? 0.1 : 0.18;

  placeRing(primaryInst, primaryCount, 17, minClear, 64, 0.75, 1.65, tilt);
  placeRing(secondaryInst, secondaryCount, 83, minClear + 2.5, 58, 0.7, 1.5, tilt * 0.8);

  group.add(primaryInst, secondaryInst);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Creates the BG3-inspired World Surround layer:
 * - Continuous biome-matched outer terrain (or subterranean cutaway bedrock for crypts)
 * - Soft noise-feathered map-edge transition skirt
 * - Horizon-scale animated ocean / lava plane where appropriate
 * - Instanced 3D parallax vista silhouettes fading into atmospheric fog
 */
export function createWorldSurroundV2(options: {
  worldW: number;
  worldH: number;
  initialBiome: PrototypeBiomeId;
  initialFogHex: number;
  initialHorizonHex: number;
}): WorldSurroundV2Handle {
  const { worldW, worldH, initialBiome, initialFogHex, initialHorizonHex } = options;
  const group = new THREE.Group();
  group.name = 'v2-world-surround';

  let currentDispose: (() => void) | null = null;
  let edgeMat: THREE.ShaderMaterial | null = null;
  let fluidMat: THREE.ShaderMaterial | null = null;

  const rebuildForBiome = (biomeId: PrototypeBiomeId, fogHex: number, _horizonHex: number) => {
    if (currentDispose) {
      currentDispose();
      currentDispose = null;
    }
    edgeMat = null;
    fluidMat = null;

    const subGroup = new THREE.Group();
    subGroup.name = `v2-world-surround-${biomeId}`;

    const terrainMesh = buildSurroundTerrainMesh(worldW, worldH, biomeId);
    const edgeSkirt = buildEdgeFeatherSkirt(worldW, worldH, biomeId, fogHex);
    const vista = buildVistaSilhouettes(worldW, worldH, biomeId);

    edgeMat = edgeSkirt.material;
    subGroup.add(terrainMesh, edgeSkirt.mesh, vista.group);

    let fluidMesh: THREE.Mesh | null = null;
    if (biomeId === 'stormy_coast' || biomeId === 'volcanic_hell') {
      const fluid = buildHorizonFluidPlane(
        worldW,
        worldH,
        biomeId === 'volcanic_hell' ? 'lava' : 'ocean',
        fogHex
      );
      fluidMesh = fluid.mesh;
      fluidMat = fluid.material;
      subGroup.add(fluid.mesh);
    }

    group.add(subGroup);

    currentDispose = () => {
      group.remove(subGroup);
      terrainMesh.geometry.dispose();
      (terrainMesh.material as THREE.Material).dispose();
      edgeSkirt.mesh.geometry.dispose();
      edgeSkirt.material.dispose();
      vista.dispose();
      if (fluidMesh) {
        fluidMesh.geometry.dispose();
        (fluidMesh.material as THREE.Material).dispose();
      }
    };
  };

  rebuildForBiome(initialBiome, initialFogHex, initialHorizonHex);

  return {
    group,
    setBiome: (biomeId, fogHex, horizonHex) => {
      rebuildForBiome(biomeId, fogHex, horizonHex);
    },
    update: (timeSec) => {
      if (edgeMat) {
        edgeMat.uniforms.uTime.value = timeSec;
      }
      if (fluidMat) {
        fluidMat.uniforms.uTime.value = timeSec;
      }
    },
    dispose: () => {
      if (currentDispose) {
        currentDispose();
        currentDispose = null;
      }
      edgeMat = null;
      fluidMat = null;
    },
  };
}
