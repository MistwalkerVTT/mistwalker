import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { resolve3DAssetUrl } from './assetUrl3D';

let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedTorchHaloTex: THREE.CanvasTexture | null = null;
const DARK_CELLAR_HDRI_URL = resolve3DAssetUrl('/assets/dungeon3d/env/castle_zavelstein_cellar_1k.hdr');

/**
 * Builds an instant dark-vault procedural PMREM (charcoal crypt enclosure with
 * two warm amber torch bounce panels and one cold moonlight top slit) so metallic
 * armor and wet stone never flash bright white while the real HDRI streams in.
 */
function buildDarkVaultFallbackEnv(pmrem: THREE.PMREMGenerator): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06080d);

  // Warm torch bounce panels on opposite sides
  const torchPanelGeo = new THREE.PlaneGeometry(4, 3);
  const torchMat1 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9238).multiplyScalar(1.4), side: THREE.DoubleSide });
  const p1 = new THREE.Mesh(torchPanelGeo, torchMat1);
  p1.position.set(8, 2.5, 4);
  p1.lookAt(0, 0, 0);
  envScene.add(p1);

  const torchMat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd96b27).multiplyScalar(0.9), side: THREE.DoubleSide });
  const p2 = new THREE.Mesh(torchPanelGeo, torchMat2);
  p2.position.set(-7, 2.0, -5);
  p2.lookAt(0, 0, 0);
  envScene.add(p2);

  // Subtle cold moonlight slit overhead
  const moonGeo = new THREE.PlaneGeometry(6, 6);
  const moonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6482ad).multiplyScalar(0.85), side: THREE.DoubleSide });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(0, 9, 0);
  moon.rotation.x = Math.PI / 2;
  envScene.add(moon);

  const rt = pmrem.fromScene(envScene, 0.06);
  torchPanelGeo.dispose();
  torchMat1.dispose();
  torchMat2.dispose();
  moonGeo.dispose();
  moonMat.dispose();
  return rt;
}

/**
 * Applies a real CC0 dark medieval cellar HDRI environment map (Castle Zavelstein Cellar)
 * with an instant dark-vault fallback while loading. Gives iron, wet stone, water,
 * and pewter minis authentic dark-fantasy specular reflections.
 */
export function applyDungeonIBL(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  intensity = 0.28
): () => void {
  let disposed = false;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const fallbackRT = buildDarkVaultFallbackEnv(pmrem);
  let activeRT: THREE.WebGLRenderTarget = fallbackRT;
  scene.environment = activeRT.texture;
  (scene as any).environmentIntensity = intensity;

  const loader = new RGBELoader();
  loader.load(
    DARK_CELLAR_HDRI_URL,
    (hdrTex) => {
      if (disposed) {
        hdrTex.dispose();
        return;
      }
      const hdrRT = pmrem.fromEquirectangular(hdrTex);
      hdrTex.dispose();
      if (scene.environment === activeRT.texture) {
        scene.environment = hdrRT.texture;
      }
      activeRT.dispose();
      activeRT = hdrRT;
      pmrem.dispose();
    },
    undefined,
    () => {
      // Keep dark-vault procedural fallback if HDRI fails to load
      pmrem.dispose();
    }
  );

  return () => {
    disposed = true;
    if (scene.environment === activeRT.texture) {
      scene.environment = null;
    }
    activeRT.dispose();
    pmrem.dispose();
  };
}

/**
 * Cached soft radial dark AO texture for grounded contact shadows under minis & props.
 */
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  cachedContactShadowTex = new THREE.CanvasTexture(canvas);
  return cachedContactShadowTex;
}

/**
 * Creates a lightweight contact shadow decal mesh to anchor minis and props visually.
 */
export function createContactShadowDecal(radius = 0.52): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'contact-shadow-decal';
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Cached warm additive glow texture for torch brazier halo sprites.
 */
export function getTorchHaloTexture(): THREE.CanvasTexture {
  if (cachedTorchHaloTex) return cachedTorchHaloTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 224, 140, 0.78)');
  grad.addColorStop(0.35, 'rgba(255, 138, 36, 0.34)');
  grad.addColorStop(1, 'rgba(255, 90, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  cachedTorchHaloTex = new THREE.CanvasTexture(canvas);
  return cachedTorchHaloTex;
}

export interface DungeonAtmosphereHandle {
  group: THREE.Group;
  setMode: (mode: 'dust' | 'embers' | 'arcane') => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Lightweight GPU particle atmosphere: drifting dungeon dust motes / rising lava embers.
 */
export function createDungeonAtmosphere(options: {
  worldW: number;
  worldH: number;
  count?: number;
  mode?: 'dust' | 'embers' | 'arcane';
}): DungeonAtmosphereHandle {
  const { worldW, worldH, count = 220, mode = 'dust' } = options;
  const group = new THREE.Group();
  group.name = 'dungeon-atmosphere';

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * worldW * 0.92;
    positions[i * 3 + 1] = 0.35 + Math.random() * 3.8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * worldH * 0.92;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 1.6 + Math.random() * 2.8;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const colorForMode = (m: 'dust' | 'embers' | 'arcane') => {
    if (m === 'embers') return new THREE.Color(0xff7b24);
    if (m === 'arcane') return new THREE.Color(0x67e8f9);
    return new THREE.Color(0xfde68a);
  };

  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: colorForMode(mode) },
    uRiseSpeed: { value: mode === 'embers' ? 0.55 : 0.14 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uRiseSpeed;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 + aPhase) * 0.35;
        p.z += cos(uTime * 0.38 + aPhase * 1.3) * 0.35;
        p.y = 0.3 + mod(p.y + uTime * uRiseSpeed + aPhase * 0.25, 4.2);

        float fadeTop = 1.0 - smoothstep(3.2, 4.4, p.y);
        float fadeBot = smoothstep(0.3, 0.85, p.y);
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.1 + aPhase * 3.0);
        vAlpha = fadeTop * fadeBot * twinkle * 0.52;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * (18.0 / max(-mvPosition.z, 1.5));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = pow(1.0 - d * 2.0, 1.8);
        gl_FragColor = vec4(uColor, glow * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  return {
    group,
    setMode: (nextMode) => {
      uniforms.uColor.value.copy(colorForMode(nextMode));
      uniforms.uRiseSpeed.value = nextMode === 'embers' ? 0.55 : 0.14;
    },
    update: (timeSec) => {
      uniforms.uTime.value = timeSec;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface DungeonGroundMistHandle {
  mesh: THREE.Mesh;
  setIntensity: (opacity: number) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Low-lying animated dungeon floor mist (drifting 2-layer FBM fog hugging y=0.14).
 * Uses depthWrite: false and soft radial falloff so it never obscures tokens or grid.
 */
export function createDungeonGroundMist(options: {
  worldW: number;
  worldH: number;
  opacity?: number;
  color?: number;
}): DungeonGroundMistHandle {
  const { worldW, worldH, opacity = 0.22, color = 0x1e293b } = options;
  const geo = new THREE.PlaneGeometry(worldW * 1.15, worldH * 1.15, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: opacity },
    uColor: { value: new THREE.Color(color) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(13.4, 7.8);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p1 = vWorldPos.xz * 0.14 + vec2(uTime * 0.025, uTime * 0.014);
        vec2 p2 = vWorldPos.xz * 0.24 - vec2(uTime * 0.018, -uTime * 0.022);
        float wisp = fbm(p1) * 0.6 + fbm(p2) * 0.4;
        float mist = smoothstep(0.38, 0.78, wisp);

        // Soft edge fade near map boundary
        vec2 edge = abs(vUv - 0.5) * 2.0;
        float borderFade = 1.0 - smoothstep(0.68, 1.0, max(edge.x, edge.y));

        float alpha = mist * borderFade * uOpacity;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dungeon-ground-mist';
  mesh.position.y = 0.14;
  mesh.renderOrder = 2;

  return {
    mesh,
    setIntensity: (nextOpacity: number) => {
      uniforms.uOpacity.value = nextOpacity;
      mesh.visible = nextOpacity > 0.005;
    },
    update: (timeSec: number) => {
      uniforms.uTime.value = timeSec;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
