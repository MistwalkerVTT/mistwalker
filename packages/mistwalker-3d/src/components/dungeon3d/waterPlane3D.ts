import * as THREE from 'three';

export type WaterSurfaceMode = 'off' | 'water' | 'lava' | 'arcane';

export interface WaterPlaneHandle {
  mesh: THREE.Mesh;
  setMode: (mode: WaterSurfaceMode) => void;
  setWaterLevel: (y: number) => void;
  setReliefScale: (scale: number) => void;
  setHeightTexture: (tex: THREE.DataTexture | null) => void;
  setFogMask: (tex: THREE.Texture | null, active: boolean) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Real-time animated Water / Lava / Arcane Mist surface shader plane.
 * Samples the terrain heightTexture in fragment space to compute exact depth,
 * discard dry ground, and render animated shoreline foam/crust where terrain meets liquid.
 */
export function createWaterPlane3D(options: {
  worldW: number;
  worldH: number;
  waterLevel?: number;
  reliefScale?: number;
  mode?: WaterSurfaceMode;
  heightTexture?: THREE.DataTexture | null;
}): WaterPlaneHandle {
  const {
    worldW,
    worldH,
    waterLevel = 0.21,
    reliefScale = 0.75,
    mode = 'water',
    heightTexture = null,
  } = options;

  const geo = new THREE.PlaneGeometry(worldW, worldH, 1, 1);
  geo.rotateX(-Math.PI / 2);

  // 1x1 fallback black texture when heightTexture isn't ready yet
  const fallbackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
  fallbackTex.needsUpdate = true;

  const modeToFloat = (m: WaterSurfaceMode): number => {
    if (m === 'lava') return 1.0;
    if (m === 'arcane') return 2.0;
    return 0.0;
  };

  const uniforms = {
    uTime: { value: 0 },
    uWaterLevel: { value: waterLevel },
    uReliefScale: { value: reliefScale },
    uHasHeightMap: { value: heightTexture ? 1.0 : 0.0 },
    uHeightMap: { value: heightTexture || fallbackTex },
    uWorldSize: { value: new THREE.Vector2(worldW, worldH) },
    uMode: { value: modeToFloat(mode) },
    uFogMap: { value: fallbackTex as THREE.Texture },
    uFogActive: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWaterLevel;
      uniform float uReliefScale;
      uniform float uHasHeightMap;
      uniform sampler2D uHeightMap;
      uniform vec2 uWorldSize;
      uniform float uMode;
      uniform sampler2D uFogMap;
      uniform float uFogActive;

      varying vec2 vUv;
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
          mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        if (uHasHeightMap < 0.5) discard;

        // Avoid flooding outer dark cavern rock border (keep liquid inside dungeon bounds cleanly)
        vec2 edgeDist = min(vUv, 1.0 - vUv);
        if (min(edgeDist.x, edgeDist.y) < 0.02) discard;

        float rawH = texture2D(uHeightMap, vUv).r;
        float terrainH = rawH * uReliefScale;
        float depth = uWaterLevel - terrainH;

        // Discard dry stone / raised platforms
        if (depth <= 0.002) discard;

        vec2 wp = vWorldPos.xz;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);

        // Dual-scrolling ripple waves
        float w1 = fbm(wp * 1.45 + vec2(uTime * 0.28, uTime * 0.17));
        float w2 = fbm(wp * 2.65 - vec2(uTime * 0.21, -uTime * 0.25));
        float wave = w1 * 0.55 + w2 * 0.45;

        // Perturbed surface normal for specular & Fresnel
        vec3 N = normalize(vec3((w1 - 0.5) * 0.32, 1.0, (w2 - 0.5) * 0.32));
        float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 3.0);
        vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(N, halfDir), 0.0), 48.0);

        // Animated shoreline foam / lava crust band
        float shoreWave = sin(depth * 75.0 - uTime * 3.4 + wave * 6.0) * 0.5 + 0.5;
        float shoreBand = (1.0 - smoothstep(0.0, 0.055, depth)) * (0.55 + 0.45 * shoreWave);
        float depthFactor = clamp(depth / 0.16, 0.0, 1.0);

        vec3 col;
        float alpha;

        if (uMode < 0.5) {
          // Underground Water (shallow turquoise -> deep abyssal indigo + Fresnel + foam)
          vec3 shallowCol = vec3(0.09, 0.36, 0.44);
          vec3 deepCol = vec3(0.03, 0.10, 0.17);
          vec3 skyRefl = vec3(0.32, 0.52, 0.68);
          col = mix(shallowCol, deepCol, depthFactor);
          col += vec3(0.08, 0.16, 0.20) * (wave - 0.45);
          col = mix(col, skyRefl, fresnel * 0.48);
          col += vec3(0.85, 0.94, 1.0) * spec * 0.65;
          col = mix(col, vec3(0.76, 0.92, 0.96), shoreBand * 0.65);
          alpha = clamp(0.68 + depthFactor * 0.26 + shoreBand * 0.2, 0.0, 0.95);
        } else if (uMode < 1.5) {
          // Molten Lava (bright glowing veins + dark basalt crust + selective bloom pop)
          float crust = smoothstep(0.38, 0.72, wave);
          vec3 darkBasalt = vec3(0.14, 0.05, 0.03);
          vec3 moltenOrange = vec3(1.15, 0.36, 0.04);
          vec3 moltenCore = vec3(1.55, 0.88, 0.22);
          col = mix(darkBasalt, moltenOrange, crust);
          col = mix(col, moltenCore, smoothstep(0.68, 0.92, wave));
          col = mix(col, vec3(1.35, 0.58, 0.12), shoreBand * 0.75);
          alpha = clamp(0.88 + depthFactor * 0.12, 0.0, 0.98);
        } else {
          // Arcane Lunar Rift (deep midnight-indigo abyss + electric violet swirls + cyan energy veins)
          vec3 deepArcane = vec3(0.03, 0.04, 0.14);
          vec3 violetMid = vec3(0.18, 0.07, 0.36);
          vec3 cyanVein = vec3(0.14, 0.56, 0.88);
          float swirl = smoothstep(0.32, 0.72, wave);
          float vein = smoothstep(0.68, 0.90, wave);
          col = mix(deepArcane, violetMid, swirl * 0.85);
          col = mix(col, cyanVein, vein * 0.75 + fresnel * 0.25);
          col = mix(col, vec3(0.28, 0.72, 0.98), shoreBand * 0.55);
          alpha = clamp(0.80 + depthFactor * 0.16, 0.0, 0.95);
        }

        // Smooth feather at very edge so intersection never aliases
        float edgeFeather = smoothstep(0.002, 0.016, depth);
        float outAlpha = alpha * edgeFeather;

        // BG3 Player Fog of War: hide unexplored liquid completely & dim explored memory
        if (uFogActive > 0.5) {
          float fAlpha = texture2D(uFogMap, vUv).a;
          if (fAlpha > 0.88) discard;
          col = mix(col, vec3(0.008, 0.010, 0.016), smoothstep(0.08, 0.84, fAlpha));
          outAlpha *= (1.0 - smoothstep(0.68, 0.88, fAlpha));
        }

        gl_FragColor = vec4(col, outAlpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dungeon-water-plane';
  mesh.position.y = waterLevel;
  mesh.renderOrder = 2;
  mesh.visible = mode !== 'off';

  return {
    mesh,
    setMode: (nextMode: WaterSurfaceMode) => {
      mesh.visible = nextMode !== 'off';
      if (nextMode !== 'off') {
        uniforms.uMode.value = modeToFloat(nextMode);
      }
    },
    setWaterLevel: (y: number) => {
      uniforms.uWaterLevel.value = y;
      mesh.position.y = y;
    },
    setReliefScale: (scale: number) => {
      uniforms.uReliefScale.value = scale;
    },
    setHeightTexture: (tex: THREE.DataTexture | null) => {
      uniforms.uHeightMap.value = tex || fallbackTex;
      uniforms.uHasHeightMap.value = tex ? 1.0 : 0.0;
    },
    setFogMask: (tex: THREE.Texture | null, active: boolean) => {
      uniforms.uFogMap.value = tex || fallbackTex;
      uniforms.uFogActive.value = tex && active ? 1.0 : 0.0;
    },
    update: (timeSec: number) => {
      uniforms.uTime.value = timeSec;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      fallbackTex.dispose();
    },
  };
}
