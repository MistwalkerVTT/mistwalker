import * as THREE from 'three';

/**
 * Reusable GLSL Shaders for Native 3D Volumetric Effects.
 * Designed to pair with ACESFilmicToneMapping and selective UnrealBloomPass
 * (values > 1.0 trigger crisp HDR emissive bloom on high quality).
 */

const SIMPLEX_NOISE_3D_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/**
 * 1. Volumetric Displaced Explosion Sphere with Black-Body Cooling (Fireball, Sunburst, Shatter, Circle of Death)
 * Uses NormalBlending with HDR emissive core so dark charred outer soot contrasts crisply against glowing fire.
 */
export function createExplosionMaterial(
  coreColor: string,
  primaryColor: string,
  secondaryColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      ${SIMPLEX_NOISE_3D_GLSL}
      uniform float uTime;
      uniform float uProgress;
      varying float vNoise;
      varying float vFresnel;
      varying float vLocalY;
      void main() {
        float n = snoise(normal * 2.4 + vec3(0.0, -uTime * 3.1, uTime * 1.2));
        float n2 = snoise(normal * 5.4 + vec3(uTime * 2.4, -uTime * 1.8, 0.0)) * 0.48;
        float n3 = snoise(normal * 10.0 - vec3(0.0, uTime * 3.5, 0.0)) * 0.2;
        vNoise = (n + n2 + n3) * 0.42 + 0.5;
        float disp = (n * 0.28 + n2 * 0.14) * (0.35 + uProgress * 0.95);
        vec3 pos = position + normal * disp;
        vLocalY = pos.y;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vec3 viewDir = normalize(-mvPos.xyz);
        vec3 worldNormal = normalize(normalMatrix * normal);
        vFresnel = pow(1.0 - max(dot(viewDir, worldNormal), 0.0), 1.9);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uOpacity;
      varying float vNoise;
      varying float vFresnel;
      varying float vLocalY;
      void main() {
        // Black-body heat curve: hot incandescent core -> primary flame -> crimson -> dark charred smoke
        float cooling = uProgress * 0.85;
        float heat = clamp(vNoise * (1.35 - cooling) + (1.0 - vFresnel) * 0.28, 0.0, 1.0);
        vec3 soot = vec3(0.04, 0.035, 0.04);
        vec3 col = mix(soot, uSecondaryColor * 1.15, smoothstep(0.14, 0.42, heat));
        col = mix(col, uPrimaryColor * 1.65, smoothstep(0.38, 0.72, heat));
        col = mix(col, uCoreColor * 2.5, smoothstep(0.7, 0.96, heat));
        // Dissolve organically from coolest regions first
        float dissolve = smoothstep(uProgress * 1.1 - 0.18, uProgress * 1.1 + 0.14, vNoise + 0.1);
        float alpha = (1.0 - dissolve) * uOpacity * clamp(0.62 + 0.35 * heat + 0.2 * (1.0 - vFresnel), 0.0, 1.0);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.98));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 1b. Dark Billowing Smoke & Soot Plume Shader (NormalBlending for dramatic contrast behind HDR fire/sparks)
 */
export function createSmokePlumeMaterial(
  smokeColor = '#1c1917',
  emberTint = '#ea580c'
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uSmokeColor: { value: new THREE.Color(smokeColor) },
      uEmberTint: { value: new THREE.Color(emberTint) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      ${SIMPLEX_NOISE_3D_GLSL}
      uniform float uTime;
      uniform float uProgress;
      varying float vNoise;
      varying float vFresnel;
      void main() {
        float n = snoise(normal * 2.1 + vec3(0.0, -uTime * 1.1, uTime * 0.6));
        float n2 = snoise(normal * 4.5 + vec3(uTime * 0.9)) * 0.45;
        vNoise = (n + n2) * 0.45 + 0.5;
        vec3 pos = position + normal * (n * 0.25 + n2 * 0.12) * (0.4 + uProgress * 0.8);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vec3 viewDir = normalize(-mvPos.xyz);
        vec3 worldNormal = normalize(normalMatrix * normal);
        vFresnel = pow(1.0 - abs(dot(viewDir, worldNormal)), 1.5);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uSmokeColor;
      uniform vec3 uEmberTint;
      uniform float uOpacity;
      varying float vNoise;
      varying float vFresnel;
      void main() {
        // Subtle under-lit ember glow early, cooling to dense charcoal smoke
        float glow = (1.0 - smoothstep(0.0, 0.55, uProgress)) * pow(vNoise, 2.5) * 0.45;
        vec3 col = uSmokeColor * (0.7 + 0.6 * vNoise) + uEmberTint * glow;
        float edgeSoft = 1.0 - smoothstep(0.45, 1.0, vFresnel);
        float erode = smoothstep(uProgress * 1.15 - 0.25, uProgress * 1.15 + 0.15, vNoise + 0.18);
        float alpha = (1.0 - erode) * edgeSoft * uOpacity * (1.0 - smoothstep(0.68, 1.0, uProgress));
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  });
}

/**
 * 2. Fresnel Hex-Grid / Energy Dome Shader (Shield, Wall of Force, Sanctuary, Armor of Agathys, Silence)
 */
export function createFresnelDomeMaterial(
  primaryColor: string,
  secondaryColor: string,
  options?: { hexGrid?: boolean; isVoid?: boolean; isDarkness?: boolean }
): THREE.ShaderMaterial {
  const hexMode = options?.hexGrid ? 1.0 : 0.0;
  const voidMode = options?.isVoid ? 1.0 : 0.0;
  const darknessMode = options?.isDarkness ? 1.0 : 0.0;
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
      uOpacity: { value: 0.85 },
      uHexMode: { value: hexMode },
      uVoidMode: { value: voidMode },
      uDarknessMode: { value: darknessMode },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uOpacity;
      uniform float uHexMode;
      uniform float uVoidMode;
      uniform float uDarknessMode;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying vec3 vLocalPos;

      float hexDist(vec2 p) {
        p = abs(p);
        float c = dot(p, normalize(vec2(1.0, 1.73205)));
        return max(c, p.x);
      }

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float scan = sin(vLocalPos.y * 12.0 - uTime * 3.5) * 0.5 + 0.5;

        if (uDarknessMode > 0.5) {
          float rim = pow(fresnel, 1.5) * 0.65;
          vec3 col = mix(vec3(0.01, 0.01, 0.03), uSecondaryColor * 0.6, rim);
          gl_FragColor = vec4(col, uOpacity * (0.78 + 0.18 * fresnel));
          return;
        }

        if (uVoidMode > 0.5) {
          float swirl = sin(atan(vLocalPos.z, vLocalPos.x) * 6.0 + vLocalPos.y * 5.0 - uTime * 2.8) * 0.5 + 0.5;
          vec3 col = mix(vec3(0.01, 0.0, 0.04), uPrimaryColor * 1.4, fresnel * (0.55 + 0.45 * swirl));
          col += uSecondaryColor * pow(swirl, 4.0) * fresnel * 1.5;
          gl_FragColor = vec4(col, uOpacity * (0.76 + 0.22 * fresnel));
          return;
        }

        float gridLine = 0.0;
        if (uHexMode > 0.5) {
          vec2 g = vUv * vec2(18.0, 10.0);
          vec2 r = vec2(1.0, 1.73205);
          vec2 h = r * 0.5;
          vec2 a = mod(g, r) - h;
          vec2 b = mod(g - h, r) - h;
          vec2 gv = length(a) < length(b) ? a : b;
          float d = hexDist(gv);
          gridLine = smoothstep(0.42, 0.49, d) * 0.7;
        }

        vec3 col = mix(uSecondaryColor, uPrimaryColor * 1.5, clamp(fresnel + gridLine * 0.5 + scan * 0.15, 0.0, 1.0));
        float alpha = (0.14 + fresnel * 0.78 + gridLine * 0.35 + scan * 0.08) * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: options?.isVoid || options?.isDarkness ? THREE.NormalBlending : THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 3. Volumetric Energy Beam / Plasma Ribbon Shader (Eldritch Blast, Disintegrate, Sunbeam, Finger of Death)
 */
export function createEnergyBeamMaterial(
  coreColor: string,
  primaryColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float distFromCenter = abs(vUv.x - 0.5) * 2.0;
        float core = exp(-distFromCenter * distFromCenter * 10.0);
        float pulse = sin(vUv.y * 22.0 - uTime * 28.0) * 0.2 + 0.8;
        float helix = sin(vUv.y * 14.0 - uTime * 18.0 + vUv.x * 6.283) * 0.5 + 0.5;
        float edgeFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        vec3 col = mix(uPrimaryColor * 1.3, uCoreColor * 2.1, core) * (0.75 + 0.35 * helix) * pulse;
        float alpha = (core * 0.9 + (1.0 - distFromCenter) * 0.45) * edgeFade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 4. Vertical Swirling Pillar Shader (Flame Strike, Moonbeam, Sacred Flame, Revivify, Banishment)
 */
export function createVerticalPillarMaterial(
  coreColor: string,
  primaryColor: string,
  secondaryColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float spiral1 = sin(vUv.x * 18.8495 + vUv.y * 10.0 - uTime * 6.5) * 0.5 + 0.5;
        float spiral2 = sin(vUv.x * 12.5663 - vUv.y * 14.0 + uTime * 5.0) * 0.5 + 0.5;
        float streaks = pow(spiral1 * 0.65 + spiral2 * 0.35, 1.6);
        float verticalFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.65);
        vec3 col = mix(uSecondaryColor, uPrimaryColor * 1.4, streaks);
        col = mix(col, uCoreColor * 1.9, pow(streaks, 3.0) * edgeSoft);
        float alpha = (0.28 + 0.72 * streaks) * verticalFade * edgeSoft * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 5. Volumetric Directional Cone Shader (Cone of Cold, Thunderwave, Burning Hands)
 */
export function createVolumetricConeMaterial(
  coreColor: string,
  primaryColor: string,
  secondaryColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // vUv.y = 1 at apex, 0 at wide mouth (Cylinder/ConeGeometry)
        float dist = 1.0 - vUv.y;
        float wave = sin(dist * 24.0 - uTime * 16.0 + sin(vUv.x * 18.84) * 1.2) * 0.5 + 0.5;
        float wave2 = sin(dist * 38.0 - uTime * 24.0 - vUv.x * 12.56) * 0.5 + 0.5;
        float combined = wave * 0.65 + wave2 * 0.35;
        float frontMask = smoothstep(uProgress * 1.35 + 0.08, uProgress * 1.35 - 0.12, dist);
        float tailFade = smoothstep(0.0, 0.14, dist) * smoothstep(1.0, 0.68, dist);
        // Grazing-angle soft fade prevents harsh geometric cone silhouettes
        float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.55);
        vec3 col = mix(uSecondaryColor, uPrimaryColor * 1.45, combined);
        col = mix(col, uCoreColor * 2.1, (1.0 - dist) * 0.7 * combined);
        float alpha = (0.28 + 0.65 * combined) * frontMask * tailFade * edgeSoft * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 6. Expanding Ground Shockwave Ring Shader
 */
export function createShockwaveRingMaterial(primaryColor: string, coreColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uPrimaryColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5);
        float r = length(c) * 2.0;
        float ringRadius = uProgress * 0.96;
        float thickness = mix(0.18, 0.05, uProgress);
        float band = exp(-pow((r - ringRadius) / max(thickness, 0.02), 2.0));
        float innerGlow = smoothstep(ringRadius, ringRadius - 0.35, r) * 0.22 * (1.0 - uProgress);
        vec3 col = mix(uPrimaryColor * 1.4, uCoreColor * 2.0, band);
        float alpha = (band * 0.95 + innerGlow) * (1.0 - uProgress * 0.85) * uOpacity;
        if (alpha < 0.01 || r > 1.0) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 7. Curved 3D Weapon Slash Ribbon Shader (Noisy flame/wind-shear erosion + razor HDR leading edge)
 */
export function createSlashRibbonMaterial(
  primaryColor: string,
  coreColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uPrimaryColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // Leading edge sweeps along vUv.x from 0 -> 1
        float head = uProgress * 1.48;
        float tail = head - 0.72;
        float along = smoothstep(tail, head - 0.06, vUv.x) * smoothstep(head + 0.03, head - 0.015, vUv.x);

        // Scrolling turbulent streaks along the blade wake
        float n1 = vnoise(vec2(vUv.x * 10.0 - uTime * 14.0, vUv.y * 5.0));
        float n2 = vnoise(vec2(vUv.x * 22.0 - uTime * 22.0, vUv.y * 12.0));
        float streakNoise = n1 * 0.65 + n2 * 0.35;

        // Razor-sharp outer blade edge (vUv.y = 1) + eroded turbulent trailing wake
        float sharpCore = smoothstep(0.76, 0.99, vUv.y);
        float wake = pow(vUv.y, 1.35) * smoothstep(0.22, 0.78, streakNoise + vUv.y * 0.42);
        float tipTaper = sin(clamp((vUv.x - tail) / max(head - tail, 0.01), 0.0, 1.0) * 3.14159);

        vec3 col = mix(uPrimaryColor * 1.55, uCoreColor * 2.6, clamp(sharpCore + streakNoise * 0.35 * vUv.y, 0.0, 1.0));
        float fadeOut = 1.0 - smoothstep(0.72, 1.0, uProgress);
        float alpha = along * max(wake, sharpCore) * (0.45 + 0.55 * tipTaper) * fadeOut * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 8. Dynamic 3D Projectile Ribbon Trail Shader (Magic Missile, Fire Bolt, Arrows, Axes)
 */
export function createProjectileTrailMaterial(
  coreColor: string,
  primaryColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // vUv.x: 0 = tail, 1 = head; vUv.y: 0..1 across width
        float centerDist = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-centerDist * centerDist * 7.5);
        float ripple = sin(vUv.x * 26.0 - uTime * 34.0) * 0.2 + 0.8;
        float tailFade = pow(vUv.x, 1.6) * smoothstep(1.0, 0.92, vUv.x);
        vec3 col = mix(uPrimaryColor * 1.45, uCoreColor * 2.3, core * vUv.x) * ripple;
        float alpha = (core * 0.85 + (1.0 - centerDist) * 0.35) * tailFade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 9. Caster Anticipation Ground Sigil Shader (Spinning arcane rune ring during wind-up)
 */
export function createCastingSigilMaterial(
  primaryColor: string,
  coreColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uPrimaryColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5);
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float angle = atan(c.y, c.x);

        float outerRing = exp(-pow((r - 0.88) / 0.045, 2.0));
        float innerRing = exp(-pow((r - 0.56) / 0.035, 2.0));
        // Procedural notched rune ticks around the ring
        float runes = step(0.35, sin(angle * 12.0 + uTime * 3.5)) * exp(-pow((r - 0.72) / 0.08, 2.0));
        // Sacred geometry star spokes
        float star = pow(abs(cos(angle * 3.0 - uTime * 2.2)), 14.0) * smoothstep(0.88, 0.25, r);
        float chargeFill = smoothstep(uProgress, uProgress - 0.15, r) * 0.22;

        float pattern = outerRing + innerRing * 0.85 + runes * 0.75 + star * 0.65 + chargeFill;
        vec3 col = mix(uPrimaryColor * 1.5, uCoreColor * 2.2, clamp(outerRing + star, 0.0, 1.0));
        float fade = smoothstep(0.0, 0.2, uProgress) * (1.0 - smoothstep(0.75, 1.0, uProgress));
        float alpha = pattern * fade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 10. Persistent Battlefield Aftermath Ground Decal (Scorch crater, frost rime, arcane burn)
 */
export function createAftermathDecalMaterial(
  emberColor: string,
  kind: 'scorch' | 'frost' | 'crater' | 'arcane'
): THREE.ShaderMaterial {
  const modeVal = kind === 'frost' ? 1.0 : kind === 'crater' ? 2.0 : kind === 'arcane' ? 3.0 : 0.0;
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uEmberColor: { value: new THREE.Color(emberColor) },
      uMode: { value: modeVal },
      uOpacity: { value: 0.9 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uEmberColor;
      uniform float uMode;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 c = vUv - vec2(0.5);
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float angle = atan(c.y, c.x);

        float n = vnoise(vUv * 8.0) * 0.65 + vnoise(vUv * 18.0) * 0.35;
        float rays = pow(abs(sin(angle * 7.0 + n * 3.0)), 6.0);
        float radialMask = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.38);

        // Cooling glow fades faster than the dark scorch/frost mark
        float heatFade = pow(1.0 - smoothstep(0.0, 0.55, uProgress), 1.6);
        float lifeFade = 1.0 - smoothstep(0.65, 1.0, uProgress);

        vec3 baseCol = vec3(0.03, 0.025, 0.025);
        if (uMode > 0.5 && uMode < 1.5) {
          // Frost rime
          baseCol = vec3(0.65, 0.88, 1.0) * (0.55 + 0.45 * rays);
        } else if (uMode > 1.5 && uMode < 2.5) {
          // Cracked stone crater
          baseCol = mix(vec3(0.02, 0.02, 0.025), vec3(0.14, 0.13, 0.12), 1.0 - rays);
        } else if (uMode > 2.5) {
          // Arcane burn
          baseCol = vec3(0.06, 0.02, 0.12);
        }

        vec3 col = baseCol + uEmberColor * (1.4 * heatFade * (rays * 0.65 + (1.0 - r) * 0.55) * n);
        float alpha = radialMask * (0.52 + 0.38 * rays) * lifeFade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 11. Directional Impact Star-Flash Shader (Melee hit, crit, or metallic parry spark)
 */
export function createImpactFlashMaterial(
  primaryColor: string,
  coreColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryColor) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uPrimaryColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        // Anisotropic 4-point cross flare + central hot bloom
        float crossH = exp(-abs(c.y) * 14.0) * exp(-abs(c.x) * 2.2);
        float crossV = exp(-abs(c.x) * 14.0) * exp(-abs(c.y) * 2.2);
        float core = exp(-r * r * 12.0);
        float star = clamp(crossH + crossV + core * 1.4, 0.0, 1.5);
        float fade = (1.0 - smoothstep(0.15, 1.0, uProgress));
        vec3 col = mix(uPrimaryColor * 1.6, uCoreColor * 2.8, clamp(core, 0.0, 1.0));
        float alpha = star * fade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * 12. Holographic Fresnel Clone Shader (Used for Mirror Image cloning real casterMini geometry)
 */
export function createHologramCloneMaterial(primaryColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(primaryColor) },
      uOpacity: { value: 0.65 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vLocalY;
      void main() {
        vLocalY = position.y;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vLocalY;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.0);
        float scan = sin(vLocalY * 32.0 - uTime * 8.0) * 0.25 + 0.75;
        vec3 col = uColor * (1.2 + fresnel * 1.4) * scan;
        float alpha = (0.18 + fresnel * 0.72) * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
