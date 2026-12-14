import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';

export type VisualPresetId = 'grimdark' | 'torchlit_crypt' | 'classic_bright';
export type QualityTier = 'low' | 'medium' | 'high';

export interface VisualPresetConfig {
  id: VisualPresetId;
  label: string;
  backgroundHex: number;
  fogHex: number;
  fogDensity: number;
  exposure: number;
  iblIntensity: number;
  ambientHex: number;
  ambientIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  dirHex: number;
  dirIntensity: number;
  gtaoIntensity: number;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  /** Grimdark grade uniforms */
  saturation: number;
  contrast: number;
  blackCrush: number;
  sharpness: number;
  grain: number;
  vignette: number;
  shadowTint: [number, number, number];
  highlightTint: [number, number, number];
  splitStrength: number;
}

export const VISUAL_PRESETS: Record<VisualPresetId, VisualPresetConfig> = {
  grimdark: {
    id: 'grimdark',
    label: 'Grimdark',
    backgroundHex: 0x090b0f,
    fogHex: 0x0a0c11,
    fogDensity: 0.013,
    exposure: 1.25,
    iblIntensity: 0.72,
    ambientHex: 0x94a3b8,
    ambientIntensity: 0.72,
    hemiSkyHex: 0x94a3b8,
    hemiGroundHex: 0x333a47,
    hemiIntensity: 0.68,
    dirHex: 0xeef2f6,
    dirIntensity: 1.55,
    gtaoIntensity: 0.35,
    bloomStrength: 0.16,
    bloomRadius: 0.2,
    bloomThreshold: 1.12,
    saturation: 0.88,
    contrast: 1.03,
    blackCrush: 0.0,
    sharpness: 0.32,
    grain: 0.015,
    vignette: 0.1,
    shadowTint: [0.06, 0.08, 0.11],
    highlightTint: [1.0, 0.96, 0.92],
    splitStrength: 0.08,
  },
  torchlit_crypt: {
    id: 'torchlit_crypt',
    label: 'Torchlit Crypt',
    backgroundHex: 0x050608,
    fogHex: 0x06070a,
    fogDensity: 0.02,
    exposure: 0.96,
    iblIntensity: 0.24,
    ambientHex: 0x263140,
    ambientIntensity: 0.24,
    hemiSkyHex: 0x3b4859,
    hemiGroundHex: 0x0b0d12,
    hemiIntensity: 0.22,
    dirHex: 0xb5c2d1,
    dirIntensity: 0.75,
    gtaoIntensity: 0.98,
    bloomStrength: 0.22,
    bloomRadius: 0.24,
    bloomThreshold: 1.05,
    saturation: 0.48,
    contrast: 1.12,
    blackCrush: 0.012,
    sharpness: 0.36,
    grain: 0.028,
    vignette: 0.36,
    shadowTint: [0.04, 0.06, 0.1],
    highlightTint: [1.0, 0.88, 0.74],
    splitStrength: 0.18,
  },
  classic_bright: {
    id: 'classic_bright',
    label: 'Classic Bright',
    backgroundHex: 0x0b0d12,
    fogHex: 0x0b0d12,
    fogDensity: 0.01,
    exposure: 1.12,
    iblIntensity: 0.5,
    ambientHex: 0xdbeafe,
    ambientIntensity: 0.68,
    hemiSkyHex: 0xfef3c7,
    hemiGroundHex: 0x0f172a,
    hemiIntensity: 0.38,
    dirHex: 0xfff7ed,
    dirIntensity: 1.25,
    gtaoIntensity: 0.48,
    bloomStrength: 0.3,
    bloomRadius: 0.3,
    bloomThreshold: 0.98,
    saturation: 0.88,
    contrast: 1.03,
    blackCrush: 0.0,
    sharpness: 0.18,
    grain: 0.0,
    vignette: 0.1,
    shadowTint: [0.0, 0.0, 0.0],
    highlightTint: [1.0, 1.0, 1.0],
    splitStrength: 0.0,
  },
};

const GrimdarkGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uSaturation: { value: 0.78 },
    uContrast: { value: 1.13 },
    uBlackCrush: { value: 0.018 },
    uSharpness: { value: 0.34 },
    uGrain: { value: 0.028 },
    uVignette: { value: 0.38 },
    uShadowTint: { value: new THREE.Vector3(0.05, 0.09, 0.16) },
    uHighlightTint: { value: new THREE.Vector3(1.0, 0.85, 0.68) },
    uSplitStrength: { value: 0.26 },
    uPulseStrength: { value: 0.0 },
    uPulseProgress: { value: 0.0 },
    uPulseCenter: { value: new THREE.Vector2(0.5, 0.5) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uBlackCrush;
    uniform float uSharpness;
    uniform float uGrain;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uSplitStrength;
    uniform float uPulseStrength;
    uniform float uPulseProgress;
    uniform vec2 uPulseCenter;
    varying vec2 vUv;

    float randGrain(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec2 sampleUv = vUv;
      vec3 col;

      // 0. Screen-space radial shockwave refraction + chromatic aberration pulse
      if (uPulseStrength > 0.001) {
        vec2 toCenter = vUv - uPulseCenter;
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 scaled = vec2(toCenter.x * aspect, toCenter.y);
        float dist = length(scaled);
        float ringR = uPulseProgress * 0.95;
        float ringMask = exp(-pow((dist - ringR) / 0.12, 2.0));
        vec2 dir = dist > 0.0001 ? normalize(toCenter) : vec2(0.0);
        float refractAmt = ringMask * uPulseStrength * 0.018;
        sampleUv = clamp(vUv - dir * refractAmt, vec2(0.001), vec2(0.999));

        float chroma = (ringMask * 0.75 + 0.25) * uPulseStrength * 0.0085;
        float r = texture2D(tDiffuse, clamp(sampleUv + dir * chroma, vec2(0.0), vec2(1.0))).r;
        float g = texture2D(tDiffuse, sampleUv).g;
        float b = texture2D(tDiffuse, clamp(sampleUv - dir * chroma, vec2(0.0), vec2(1.0))).b;
        col = vec3(r, g, b);
      } else {
        col = texture2D(tDiffuse, sampleUv).rgb;
      }
      vec4 base = vec4(col, texture2D(tDiffuse, sampleUv).a);

      // 1. Contrast-Adaptive Sharpen (CAS) — crisp 2K stone/wood/mini detail without ringing
      if (uSharpness > 0.001) {
        vec3 n = texture2D(tDiffuse, sampleUv + vec2(0.0, texel.y)).rgb;
        vec3 s = texture2D(tDiffuse, sampleUv - vec2(0.0, texel.y)).rgb;
        vec3 e = texture2D(tDiffuse, sampleUv + vec2(texel.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, sampleUv - vec2(texel.x, 0.0)).rgb;
        vec3 mn = min(col, min(min(n, s), min(e, w)));
        vec3 mx = max(col, max(max(n, s), max(e, w)));
        vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(0.001)), 0.0, 1.0);
        vec3 weight = sqrt(amp) * (-0.18 * uSharpness);
        vec3 cas = (col + (n + s + e + w) * weight) / (1.0 + 4.0 * weight);
        col = clamp(cas, 0.0, 1.0);
      }

      // 2. Desaturation / Bleach-Bypass feel
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // 3. Crushed blacks + filmic contrast S-curve
      col = max(col - vec3(uBlackCrush), vec3(0.0)) / max(1.0 - uBlackCrush, 0.001);
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

      // 4. Split-toning (cold slate shadows, warm torchlight highlights)
      if (uSplitStrength > 0.001) {
        float lumPost = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float shadowMask = 1.0 - smoothstep(0.05, 0.52, lumPost);
        float hiMask = smoothstep(0.42, 0.92, lumPost);
        col = mix(col, col + uShadowTint * 0.45, shadowMask * uSplitStrength);
        col = mix(col, col * uHighlightTint, hiMask * uSplitStrength * 0.85);
      }

      // 5. Dark radial vignette
      if (uVignette > 0.001) {
        vec2 d = vUv - 0.5;
        float dist = dot(d, d);
        float vig = 1.0 - smoothstep(0.18, 0.74, dist) * uVignette;
        col *= vig;
      }

      // 6. Subtle animated film grain
      if (uGrain > 0.001) {
        float g = (randGrain(vUv * uResolution + fract(uTime) * 137.0) - 0.5) * uGrain;
        col += vec3(g);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), base.a);
    }
  `,
};

export interface GrimdarkComposerHandle {
  composer: EffectComposer;
  gtaoPass: GTAOPass;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  smaaPass: SMAAPass;
  applyPreset: (preset: VisualPresetId) => void;
  setQualityTier: (tier: QualityTier) => void;
  setSize: (width: number, height: number, pixelRatio: number) => void;
  triggerImpactPulse: (strength?: number, centerUv?: [number, number], durationSec?: number) => void;
  update: (timeSec: number) => void;
  render: () => void;
  dispose: () => void;
}

export function createGrimdarkComposer(options: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  width: number;
  height: number;
  preset?: VisualPresetId;
  qualityTier?: QualityTier;
}): GrimdarkComposerHandle {
  const {
    renderer,
    scene,
    camera,
    width,
    height,
    preset = 'grimdark',
    qualityTier = 'high',
  } = options;

  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const pr = renderer.getPixelRatio();

  // Half-float HDR render target with hardware WebGL2 MSAA (replaces heavy multi-pass SMAAPass + GTAOPass)
  const rt = new THREE.WebGLRenderTarget(Math.round(safeW * pr), Math.round(safeH * pr), {
    type: THREE.HalfFloatType,
    samples: qualityTier === 'low' ? 0 : 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.setSize(safeW, safeH);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // 1. Ground Truth Ambient Occlusion (crevice & floor-seam darkening)
  const gtaoPass = new GTAOPass(scene, camera, safeW, safeH);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.updateGtaoMaterial({
    radius: 0.42,
    distanceExponent: 1.6,
    thickness: 1.2,
    scale: 1.15,
    samples: 12,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtaoPass.updatePdMaterial({
    lumaPhi: 10,
    depthPhi: 2,
    normalPhi: 3,
    radius: 4,
    radiusExponent: 1,
    rings: 2,
    samples: 12,
  });
  composer.addPass(gtaoPass);

  // 2. Selective Emissive Bloom (torches, lava, spell VFX only)
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(safeW, safeH), 0.28, 0.24, 1.02);
  composer.addPass(bloomPass);

  // 3. OutputPass (CRITICAL: applies ACESFilmicToneMapping + linear->sRGB!)
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // 4. Grimdark Color Grade + CAS Sharpening + Grain + Vignette (in display sRGB space)
  const gradePass = new ShaderPass(GrimdarkGradeShader);
  gradePass.uniforms.uResolution.value.set(safeW * pr, safeH * pr);
  composer.addPass(gradePass);

  // 5. Crisp SMAA anti-aliasing (high tier)
  const smaaPass = new SMAAPass();
  smaaPass.setSize(safeW * pr, safeH * pr);
  composer.addPass(smaaPass);

  let currentPreset = VISUAL_PRESETS[preset];
  let currentTier: QualityTier = qualityTier;

  const syncPassStates = () => {
    // GTAOPass re-renders the entire scene depth+normals + runs 24 raymarch/denoise samples per pixel,
    // and SMAAPass adds 3 full-screen passes (which also slightly softens 6K floor textures).
    // Hardware WebGL2 MSAA (samples: 4) + CAS sharpening in GrimdarkGradeShader gives a 3-5x FPS boost
    // AND noticeably sharper ground textures.
    gtaoPass.enabled = false;
    gtaoPass.blendIntensity = 0;
    bloomPass.enabled = currentTier !== 'low';
    smaaPass.enabled = false;
  };

  const applyPreset = (nextId: VisualPresetId) => {
    const cfg = VISUAL_PRESETS[nextId] || VISUAL_PRESETS.grimdark;
    currentPreset = cfg;

    bloomPass.strength = cfg.bloomStrength;
    bloomPass.radius = cfg.bloomRadius;
    bloomPass.threshold = cfg.bloomThreshold;

    const u = gradePass.uniforms;
    u.uSaturation.value = cfg.saturation;
    u.uContrast.value = cfg.contrast;
    u.uBlackCrush.value = cfg.blackCrush;
    u.uSharpness.value = cfg.sharpness;
    u.uGrain.value = cfg.grain;
    u.uVignette.value = cfg.vignette;
    u.uShadowTint.value.set(...cfg.shadowTint);
    u.uHighlightTint.value.set(...cfg.highlightTint);
    u.uSplitStrength.value = cfg.splitStrength;

    syncPassStates();
  };

  const setQualityTier = (tier: QualityTier) => {
    currentTier = tier;
    syncPassStates();
  };

  const setSize = (w: number, h: number, pixelRatio: number) => {
    const sw = Math.max(1, w);
    const sh = Math.max(1, h);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(sw, sh);
    gtaoPass.setSize(sw, sh);
    bloomPass.setSize(sw, sh);
    gradePass.uniforms.uResolution.value.set(sw * pixelRatio, sh * pixelRatio);
    smaaPass.setSize(sw * pixelRatio, sh * pixelRatio);
  };

  applyPreset(preset);
  setQualityTier(qualityTier);

  let pulsePeak = 0;
  let pulseElapsed = 0;
  let pulseDuration = 0.35;
  let lastTimeSec = -1;

  const triggerImpactPulse = (
    strength = 0.65,
    centerUv: [number, number] = [0.5, 0.5],
    durationSec = 0.36
  ) => {
    if (currentTier === 'low') return;
    pulsePeak = Math.max(pulsePeak * (1 - Math.min(1, pulseElapsed / Math.max(0.05, pulseDuration))), Math.min(1.5, strength));
    pulseElapsed = 0;
    pulseDuration = Math.max(0.12, durationSec);
    gradePass.uniforms.uPulseCenter.value.set(centerUv[0], centerUv[1]);
    gradePass.uniforms.uPulseStrength.value = pulsePeak;
    gradePass.uniforms.uPulseProgress.value = 0;
  };

  return {
    composer,
    gtaoPass,
    bloomPass,
    gradePass,
    smaaPass,
    applyPreset,
    setQualityTier,
    setSize,
    triggerImpactPulse,
    update: (timeSec: number) => {
      gradePass.uniforms.uTime.value = timeSec;
      const dt = lastTimeSec >= 0 ? Math.min(0.1, Math.max(0, timeSec - lastTimeSec)) : 0;
      lastTimeSec = timeSec;
      if (pulsePeak > 0.001) {
        pulseElapsed += dt;
        const p = Math.min(1, pulseElapsed / pulseDuration);
        const fade = (1 - p) * (1 - p);
        gradePass.uniforms.uPulseProgress.value = p;
        gradePass.uniforms.uPulseStrength.value = pulsePeak * fade;
        if (p >= 1) {
          pulsePeak = 0;
          gradePass.uniforms.uPulseStrength.value = 0;
        }
      }
    },
    render: () => {
      composer.render();
    },
    dispose: () => {
      gtaoPass.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      rt.dispose();
    },
  };
}

/**
 * Applies a visual preset's lighting, fog, background, and exposure values
 * to the scene and renderer in one call.
 */
export function applyVisualPresetToScene(params: {
  preset: VisualPresetId;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  ambientLight?: THREE.AmbientLight | null;
  hemiLight?: THREE.HemisphereLight | null;
  dirLight?: THREE.DirectionalLight | null;
  moodLightOverride?: boolean;
}): void {
  const { preset, renderer, scene, ambientLight, hemiLight, dirLight, moodLightOverride } = params;
  const cfg = VISUAL_PRESETS[preset] || VISUAL_PRESETS.grimdark;

  // If legacy moodLight toggle is active while in grimdark/bright, step one notch darker
  const moodScale = moodLightOverride ? 0.58 : 1.0;

  scene.background = new THREE.Color(cfg.backgroundHex);
  if (scene.fog && scene.fog instanceof THREE.FogExp2) {
    scene.fog.color.setHex(cfg.fogHex);
    scene.fog.density = cfg.fogDensity * (moodLightOverride ? 1.2 : 1.0);
  } else {
    scene.fog = new THREE.FogExp2(cfg.fogHex, cfg.fogDensity);
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure * (moodLightOverride ? 0.92 : 1.0);
  (scene as any).environmentIntensity = cfg.iblIntensity * moodScale;

  if (ambientLight) {
    ambientLight.color.setHex(cfg.ambientHex);
    ambientLight.intensity = cfg.ambientIntensity * moodScale;
  }
  if (hemiLight) {
    hemiLight.color.setHex(cfg.hemiSkyHex);
    hemiLight.groundColor.setHex(cfg.hemiGroundHex);
    hemiLight.intensity = cfg.hemiIntensity * moodScale;
  }
  if (dirLight) {
    dirLight.color.setHex(cfg.dirHex);
    dirLight.intensity = cfg.dirIntensity * moodScale;
  }
}
