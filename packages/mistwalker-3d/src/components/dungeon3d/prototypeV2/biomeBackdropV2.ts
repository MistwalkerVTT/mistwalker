import * as THREE from 'three';
import { createWorldSurroundV2 } from './worldSurroundV2';

export type PrototypeBiomeId =
  | 'crypt_vault'
  | 'three_moons'
  | 'volcanic_hell'
  | 'stormy_coast'
  | 'sunlit_ruins';

export type MapFrameStyle = 'world' | 'plinth' | 'abyss' | 'none';

export interface BiomeBackdropConfig {
  id: PrototypeBiomeId;
  label: string;
  zenithHex: number;
  horizonHex: number;
  groundHex: number;
  cloudHex: number;
  fogHex: number;
  fogDensity: number;
  accentHex: number; // celestial disc / lightning / ember tint
  windowShaftHex: number;
  starIntensity: number;
  moonMode: number; // 0 = none, 1 = three moons, 2 = warm sun
  cloudSpeed: number;
  cloudDensity: number;
  dirHex: number;
  dirIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  iblIntensity: number;
}

export const PROTOTYPE_BIOMES: Record<PrototypeBiomeId, BiomeBackdropConfig> = {
  crypt_vault: {
    id: 'crypt_vault',
    label: 'Crypt Vault',
    zenithHex: 0x05070c,
    horizonHex: 0x161d29,
    groundHex: 0x06070a,
    cloudHex: 0x243042,
    fogHex: 0x162030,
    fogDensity: 0.008,
    accentHex: 0xf59e0b,
    windowShaftHex: 0x94a3b8,
    starIntensity: 0.0,
    moonMode: 0,
    cloudSpeed: 0.015,
    cloudDensity: 0.45,
    dirHex: 0xe2e8f0,
    dirIntensity: 1.65,
    hemiSkyHex: 0x94a3b8,
    hemiGroundHex: 0x3b3228,
    hemiIntensity: 0.78,
    iblIntensity: 0.85,
  },
  three_moons: {
    id: 'three_moons',
    label: 'Three Moons',
    zenithHex: 0x050918,
    horizonHex: 0x1c2c4d,
    groundHex: 0x070a14,
    cloudHex: 0x3b5278,
    fogHex: 0x16223b,
    fogDensity: 0.0075,
    accentHex: 0xbae6fd,
    windowShaftHex: 0x7dd3fc,
    starIntensity: 0.85,
    moonMode: 1,
    cloudSpeed: 0.02,
    cloudDensity: 0.42,
    dirHex: 0xdbeafe,
    dirIntensity: 1.72,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x243047,
    hemiIntensity: 0.76,
    iblIntensity: 0.84,
  },
  volcanic_hell: {
    id: 'volcanic_hell',
    label: 'Volcanic Ash',
    zenithHex: 0x140707,
    horizonHex: 0x5c1a0e,
    groundHex: 0x120604,
    cloudHex: 0x9a3412,
    fogHex: 0x30140f,
    fogDensity: 0.009,
    accentHex: 0xff6b2b,
    windowShaftHex: 0xf97316,
    starIntensity: 0.0,
    moonMode: 0,
    cloudSpeed: 0.032,
    cloudDensity: 0.65,
    dirHex: 0xfed7aa,
    dirIntensity: 1.7,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x451a12,
    hemiIntensity: 0.74,
    iblIntensity: 0.8,
  },
  stormy_coast: {
    id: 'stormy_coast',
    label: 'Stormy Coast',
    zenithHex: 0x09131c,
    horizonHex: 0x243b4a,
    groundHex: 0x071017,
    cloudHex: 0x4b6b7c,
    fogHex: 0x1c3140,
    fogDensity: 0.0085,
    accentHex: 0x7dd3fc,
    windowShaftHex: 0x67e8f9,
    starIntensity: 0.15,
    moonMode: 0,
    cloudSpeed: 0.045,
    cloudDensity: 0.72,
    dirHex: 0xe0f2fe,
    dirIntensity: 1.65,
    hemiSkyHex: 0x94a3b8,
    hemiGroundHex: 0x243b47,
    hemiIntensity: 0.78,
    iblIntensity: 0.84,
  },
  sunlit_ruins: {
    id: 'sunlit_ruins',
    label: 'Golden Ruins',
    zenithHex: 0x1e3a5f,
    horizonHex: 0xc27848,
    groundHex: 0x291d14,
    cloudHex: 0xf0b884,
    fogHex: 0x5c4637,
    fogDensity: 0.006,
    accentHex: 0xfde68a,
    windowShaftHex: 0xfef08a,
    starIntensity: 0.0,
    moonMode: 2,
    cloudSpeed: 0.016,
    cloudDensity: 0.36,
    dirHex: 0xffedd5,
    dirIntensity: 1.9,
    hemiSkyHex: 0xfde68a,
    hemiGroundHex: 0x44403c,
    hemiIntensity: 0.84,
    iblIntensity: 0.92,
  },
};

/**
 * Heuristically picks the best matching Prototype V2 biome for a scene title / map URL.
 */
export function inferBiomeFromScene(
  sceneTitle?: string,
  mapUrl?: string,
  waterMode?: string
): PrototypeBiomeId {
  const hay = `${sceneTitle || ''} ${mapUrl || ''}`.toLowerCase();
  if (waterMode === 'lava' || /volcan|lava|inferno|hell|avernus|wasteland|stygian|vecna|citadel/.test(hay)) {
    return 'volcanic_hell';
  }
  if (/lagoon|coast|sea|harbor|ship|ocean|sunken/.test(hay)) {
    return 'stormy_coast';
  }
  if (/coliseum|ridge|outlook|stables|conservatory|courtyard|ruin/.test(hay)) {
    return 'sunlit_ruins';
  }
  if (/moon|lunar|sanctum|tower|reflection|astral|night/.test(hay)) {
    return 'three_moons';
  }
  return 'crypt_vault';
}

export interface BiomeBackdropV2Handle {
  group: THREE.Group;
  applyBiome: (
    biomeId: PrototypeBiomeId,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    lights: {
      dirLight: THREE.DirectionalLight | null;
      hemiLight: THREE.HemisphereLight | null;
    }
  ) => void;
  setFrameStyle: (style: MapFrameStyle) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

function buildBiomeIBL(
  renderer: THREE.WebGLRenderer,
  cfg: BiomeBackdropConfig
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(cfg.horizonHex);

  // Upper sky dome panel
  const skyGeo = new THREE.SphereGeometry(12, 16, 12);
  const skyMat = new THREE.MeshBasicMaterial({
    color: cfg.zenithHex,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Key directional bounce panel
  const keyGeo = new THREE.PlaneGeometry(7, 5);
  const keyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.dirHex).multiplyScalar(1.8),
    side: THREE.DoubleSide,
  });
  const keyPanel = new THREE.Mesh(keyGeo, keyMat);
  keyPanel.position.set(8, 6, 6);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  // Accent rim bounce panel
  const rimGeo = new THREE.PlaneGeometry(6, 4);
  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.accentHex).multiplyScalar(1.35),
    side: THREE.DoubleSide,
  });
  const rimPanel = new THREE.Mesh(rimGeo, rimMat);
  rimPanel.position.set(-8, 3, -6);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  // Ground bounce plane
  const groundGeo = new THREE.PlaneGeometry(18, 18);
  const groundMat = new THREE.MeshBasicMaterial({
    color: cfg.groundHex,
    side: THREE.DoubleSide,
  });
  const groundPanel = new THREE.Mesh(groundGeo, groundMat);
  groundPanel.position.set(0, -5, 0);
  groundPanel.rotation.x = -Math.PI / 2;
  envScene.add(groundPanel);

  const rt = pmrem.fromScene(envScene, 0.05);
  skyGeo.dispose();
  skyMat.dispose();
  keyGeo.dispose();
  keyMat.dispose();
  rimGeo.dispose();
  rimMat.dispose();
  groundGeo.dispose();
  groundMat.dispose();
  pmrem.dispose();
  return rt;
}

/**
 * Builds the Tabletop Diorama Plinth (carved dark-slate frame + antique bronze trim + rivets)
 * around a worldW x worldH battlemap.
 */
function buildDioramaPlinthGroup(worldW: number, worldH: number): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'v2-diorama-plinth';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const frameBorder = 0.65;
  const plinthHeight = 0.72;
  const outerW = worldW + frameBorder * 2;
  const outerH = worldH + frameBorder * 2;

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    roughness: 0.82,
    metalness: 0.16,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8a6d3b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const underVoidMat = new THREE.MeshBasicMaterial({ color: 0x050608 });
  materials.push(slateMat, bronzeMat, underVoidMat);

  // Solid base slab underneath the map so hovering or low camera angles never see hollow underside
  const slabGeo = new THREE.BoxGeometry(outerW, plinthHeight, outerH);
  geometries.push(slabGeo);
  const slab = new THREE.Mesh(slabGeo, slateMat);
  slab.position.set(0, -plinthHeight / 2 - 0.04, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // Raised beveled outer lip rails (4 sides)
  const lipH = 0.14;
  const lipY = -0.01;
  const northSouthGeo = new THREE.BoxGeometry(outerW + 0.14, lipH, frameBorder * 0.78);
  const eastWestGeo = new THREE.BoxGeometry(frameBorder * 0.78, lipH, worldH);
  geometries.push(northSouthGeo, eastWestGeo);

  const railN = new THREE.Mesh(northSouthGeo, slateMat);
  railN.position.set(0, lipY, -(worldH / 2 + frameBorder * 0.52));
  railN.receiveShadow = true;
  const railS = new THREE.Mesh(northSouthGeo, slateMat);
  railS.position.set(0, lipY, worldH / 2 + frameBorder * 0.52);
  railS.receiveShadow = true;
  const railW = new THREE.Mesh(eastWestGeo, slateMat);
  railW.position.set(-(worldW / 2 + frameBorder * 0.52), lipY, 0);
  railW.receiveShadow = true;
  const railE = new THREE.Mesh(eastWestGeo, slateMat);
  railE.position.set(worldW / 2 + frameBorder * 0.52, lipY, 0);
  railE.receiveShadow = true;
  group.add(railN, railS, railW, railE);

  // Antique bronze inlaid trim strips framing the battlemap edge
  const trimH = 0.045;
  const trimW = 0.075;
  const trimY = 0.068;
  const trimNSGeo = new THREE.BoxGeometry(worldW + trimW * 2, trimH, trimW);
  const trimEWGeo = new THREE.BoxGeometry(trimW, trimH, worldH);
  geometries.push(trimNSGeo, trimEWGeo);

  const trimN = new THREE.Mesh(trimNSGeo, bronzeMat);
  trimN.position.set(0, trimY, -(worldH / 2 + trimW * 0.55));
  const trimS = new THREE.Mesh(trimNSGeo, bronzeMat);
  trimS.position.set(0, trimY, worldH / 2 + trimW * 0.55);
  const trimWMesh = new THREE.Mesh(trimEWGeo, bronzeMat);
  trimWMesh.position.set(-(worldW / 2 + trimW * 0.55), trimY, 0);
  const trimEMesh = new THREE.Mesh(trimEWGeo, bronzeMat);
  trimEMesh.position.set(worldW / 2 + trimW * 0.55, trimY, 0);
  group.add(trimN, trimS, trimWMesh, trimEMesh);

  // Corner bronze medallions
  const cornerGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.16, 8);
  geometries.push(cornerGeo);
  const cx = worldW / 2 + frameBorder * 0.52;
  const cz = worldH / 2 + frameBorder * 0.52;
  for (const [sx, sz] of [
    [-cx, -cz],
    [cx, -cz],
    [-cx, cz],
    [cx, cz],
  ]) {
    const corner = new THREE.Mesh(cornerGeo, bronzeMat);
    corner.position.set(sx, 0.02, sz);
    group.add(corner);
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Builds a feathered mist/abyss horizon skirt that blends the rectangular map edge smoothly into fog.
 */
function buildAbyssSkirtGroup(worldW: number, worldH: number, fogHex: number): {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'v2-abyss-skirt';

  const skirtW = worldW * 3.2;
  const skirtH = worldH * 3.2;
  const geo = new THREE.PlaneGeometry(skirtW, skirtH, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(fogHex) },
      uTime: { value: 0 },
      uInnerHalf: { value: new THREE.Vector2(worldW * 0.48, worldH * 0.48) },
      uOuterHalf: { value: new THREE.Vector2(worldW * 0.5 + 10.0, worldH * 0.5 + 10.0) },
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
      uniform vec3 uColor;
      uniform float uTime;
      uniform vec2 uInnerHalf;
      uniform vec2 uOuterHalf;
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
        vec2 d = abs(vWorldPos.xz) - uInnerHalf;
        float outside = max(d.x, d.y);
        // Smooth mist hugging the border and fading out into the sky dome
        float innerFade = smoothstep(-1.4, 0.85, outside);
        float outerFade = 1.0 - smoothstep(4.5, 14.0, outside);
        float swirl = vnoise(vWorldPos.xz * 0.28 + vec2(uTime * 0.08, -uTime * 0.05));
        float alpha = innerFade * outerFade * (0.55 + 0.4 * swirl);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * (0.85 + 0.3 * swirl), alpha * 0.88);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = -0.02;
  mesh.renderOrder = 2;
  group.add(mesh);

  return {
    group,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

/**
 * Creates the Prototype V2 Biome Sky Dome + Matching IBL + Diorama Plinth / Abyss Framing handle.
 */
export function createBiomeBackdropV2(options: {
  worldW: number;
  worldH: number;
  initialBiome?: PrototypeBiomeId;
  initialFrameStyle?: MapFrameStyle;
}): BiomeBackdropV2Handle {
  const {
    worldW,
    worldH,
    initialBiome = 'three_moons',
    initialFrameStyle = 'world',
  } = options;

  const group = new THREE.Group();
  group.name = 'prototype-v2-backdrop';

  const initCfg = PROTOTYPE_BIOMES[initialBiome];

  // 1. Procedural Biome Sky Dome (radius 135, always inside camera far=250)
  const skyGeo = new THREE.SphereGeometry(135, 32, 20);
  const skyUniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(initCfg.zenithHex) },
    uHorizon: { value: new THREE.Color(initCfg.horizonHex) },
    uGround: { value: new THREE.Color(initCfg.groundHex) },
    uCloud: { value: new THREE.Color(initCfg.cloudHex) },
    uAccent: { value: new THREE.Color(initCfg.accentHex) },
    uStarIntensity: { value: initCfg.starIntensity },
    uMoonMode: { value: initCfg.moonMode },
    uCloudSpeed: { value: initCfg.cloudSpeed },
    uCloudDensity: { value: initCfg.cloudDensity },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uCloud;
      uniform vec3 uAccent;
      uniform float uStarIntensity;
      uniform float uMoonMode;
      uniform float uCloudSpeed;
      uniform float uCloudDensity;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise2D(p);
          p = r * p * 2.04 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;

        // Vertical sky/horizon/ground gradient
        vec3 sky = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizon, uGround, pow(clamp(-h, 0.0, 1.0), 0.45));

        // Subtle atmospheric horizon glow band
        float horizonGlow = exp(-abs(h) * 7.5);
        sky += uAccent * horizonGlow * 0.14;

        // Drifting FBM cloud deck in upper hemisphere
        if (h > -0.05) {
          vec2 cloudUv = d.xz / (max(h, 0.08) + 0.35);
          float c1 = fbm(cloudUv * 1.15 + vec2(uTime * uCloudSpeed, uTime * uCloudSpeed * 0.45));
          float c2 = fbm(cloudUv * 2.4 - vec2(uTime * uCloudSpeed * 0.6, -uTime * uCloudSpeed * 0.3));
          float cloudMask = smoothstep(0.42, 0.82, c1 * 0.68 + c2 * 0.32) * smoothstep(-0.02, 0.28, h);
          sky = mix(sky, uCloud, cloudMask * uCloudDensity);
        }

        // Starfield (Three Moons / Night)
        if (uStarIntensity > 0.01 && h > 0.06) {
          vec2 starUv = floor(d.xz / (h + 0.18) * 140.0);
          float s = hash21(starUv);
          if (s > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 200.0);
            sky += vec3(0.85, 0.92, 1.0) * smoothstep(0.06, 0.35, h) * uStarIntensity * twinkle;
          }
        }

        // Celestial discs: Three Moons (mode 1) or Golden Sun (mode 2)
        if (uMoonMode > 0.5 && uMoonMode < 1.5) {
          vec3 m1Dir = normalize(vec3(0.42, 0.46, -0.78));
          vec3 m2Dir = normalize(vec3(0.24, 0.38, -0.89));
          vec3 m3Dir = normalize(vec3(0.56, 0.33, -0.76));
          float m1 = smoothstep(0.9965, 0.9985, dot(d, m1Dir));
          float m2 = smoothstep(0.9982, 0.9993, dot(d, m2Dir));
          float m3 = smoothstep(0.9987, 0.9995, dot(d, m3Dir));
          float halo = pow(max(dot(d, m1Dir), 0.0), 28.0) * 0.25;
          sky += vec3(0.86, 0.94, 1.0) * m1 * 1.15;
          sky += vec3(0.95, 0.78, 0.72) * m2 * 0.95;
          sky += vec3(0.72, 0.95, 0.88) * m3 * 0.85;
          sky += uAccent * halo;
        } else if (uMoonMode >= 1.5) {
          vec3 sunDir = normalize(vec3(0.55, 0.34, -0.76));
          float sunDisc = smoothstep(0.996, 0.9985, dot(d, sunDir));
          float sunHalo = pow(max(dot(d, sunDir), 0.0), 14.0) * 0.42;
          sky += vec3(1.0, 0.94, 0.78) * sunDisc * 1.4;
          sky += uAccent * sunHalo;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'v2-biome-skydome';
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;
  group.add(skyMesh);

  // 2. Map Edge Framing: BG3 World Surround, Diorama Plinth & Abyss Mist Skirt
  const worldSurround = createWorldSurroundV2({
    worldW,
    worldH,
    initialBiome,
    initialFogHex: initCfg.fogHex,
    initialHorizonHex: initCfg.horizonHex,
  });
  const plinth = buildDioramaPlinthGroup(worldW, worldH);
  const abyss = buildAbyssSkirtGroup(worldW, worldH, initCfg.fogHex);
  group.add(worldSurround.group, plinth.group, abyss.group);

  let currentBiomeId: PrototypeBiomeId = initialBiome;

  const applyFrameVisibility = (style: MapFrameStyle) => {
    worldSurround.group.visible = style === 'world';
    plinth.group.visible = style === 'plinth';
    abyss.group.visible = style === 'abyss';
  };
  applyFrameVisibility(initialFrameStyle);

  let activeIblRT: THREE.WebGLRenderTarget | null = null;
  let savedPrevEnv: THREE.Texture | null = null;
  let savedPrevEnvIntensity: number | undefined;
  let activeScene: THREE.Scene | null = null;

  return {
    group,
    applyBiome: (biomeId, renderer, scene, lights) => {
      const cfg = PROTOTYPE_BIOMES[biomeId];
      skyUniforms.uZenith.value.setHex(cfg.zenithHex);
      skyUniforms.uHorizon.value.setHex(cfg.horizonHex);
      skyUniforms.uGround.value.setHex(cfg.groundHex);
      skyUniforms.uCloud.value.setHex(cfg.cloudHex);
      skyUniforms.uAccent.value.setHex(cfg.accentHex);
      skyUniforms.uStarIntensity.value = cfg.starIntensity;
      skyUniforms.uMoonMode.value = cfg.moonMode;
      skyUniforms.uCloudSpeed.value = cfg.cloudSpeed;
      skyUniforms.uCloudDensity.value = cfg.cloudDensity;
      abyss.material.uniforms.uColor.value.setHex(cfg.fogHex);
      if (biomeId !== currentBiomeId) {
        currentBiomeId = biomeId;
        worldSurround.setBiome(biomeId, cfg.fogHex, cfg.horizonHex);
      }

      // Sync scene fog & directional/hemisphere lights to match biome sky
      scene.background = new THREE.Color(cfg.fogHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(cfg.fogHex);
        scene.fog.density = cfg.fogDensity;
      }
      if (lights.dirLight) {
        lights.dirLight.color.setHex(cfg.dirHex);
        lights.dirLight.intensity = cfg.dirIntensity;
      }
      if (lights.hemiLight) {
        lights.hemiLight.color.setHex(cfg.hemiSkyHex);
        lights.hemiLight.groundColor.setHex(cfg.hemiGroundHex);
        lights.hemiLight.intensity = cfg.hemiIntensity;
      }

      // Build and swap biome-matched PMREM IBL
      if (!activeScene) {
        activeScene = scene;
        savedPrevEnv = scene.environment;
        savedPrevEnvIntensity = (scene as any).environmentIntensity;
      }
      const nextRT = buildBiomeIBL(renderer, cfg);
      scene.environment = nextRT.texture;
      (scene as any).environmentIntensity = cfg.iblIntensity;
      if (activeIblRT) {
        activeIblRT.dispose();
      }
      activeIblRT = nextRT;
    },
    setFrameStyle: (style) => {
      applyFrameVisibility(style);
    },
    update: (timeSec) => {
      skyUniforms.uTime.value = timeSec;
      abyss.material.uniforms.uTime.value = timeSec;
      if (worldSurround.group.visible) {
        worldSurround.update(timeSec);
      }
    },
    dispose: () => {
      if (activeScene && activeIblRT && activeScene.environment === activeIblRT.texture) {
        activeScene.environment = savedPrevEnv;
        if (savedPrevEnvIntensity !== undefined) {
          (activeScene as any).environmentIntensity = savedPrevEnvIntensity;
        }
      }
      if (activeIblRT) {
        activeIblRT.dispose();
        activeIblRT = null;
      }
      skyGeo.dispose();
      skyMat.dispose();
      worldSurround.dispose();
      plinth.dispose();
      abyss.dispose();
    },
  };
}
