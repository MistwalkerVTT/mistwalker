import * as THREE from 'three';
import type { DungeonProp } from '../props3d';

export interface TorchFlamesV2Handle {
  group: THREE.Group;
  setAccentColor: (hex: number) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Prototype V2 Animated Shader Torch Flames + Rising Brazier Embers + Altar God-Rays.
 * Overlays living noise-distorted shader flames and rising ember motes directly onto
 * torch braziers, plus subtle volumetric light shafts above altars.
 */
export function createTorchFlamesV2(options: {
  props: DungeonProp[];
  gridW: number;
  gridH: number;
  accentHex?: number;
}): TorchFlamesV2Handle {
  const { props, gridW, gridH, accentHex = 0x7dd3fc } = options;
  const group = new THREE.Group();
  group.name = 'v2-torch-flames-and-rays';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const torches = props.filter((p) => p.type === 'torch');
  const altars = props.filter((p) => p.type === 'altar');

  const timeUniform = { value: 0 };
  const accentUniform = { value: new THREE.Color(accentHex) };

  // 1. Animated Volumetric Shader Flames for every torch brazier
  if (torches.length > 0) {
    // Subdivided teardrop/cone geometry so vertex displacement sways smoothly
    const flameGeo = new THREE.ConeGeometry(0.16, 0.48, 12, 10, true);
    flameGeo.translate(0, 0.24, 0);
    geometries.push(flameGeo);

    torches.forEach((torch, idx) => {
      const wx = torch.gx - gridW / 2 + 0.5;
      const wz = torch.gz - gridH / 2 + 0.5;
      const phase = idx * 2.17 + torch.gx * 0.73 + torch.gz * 1.19;

      const flameMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: timeUniform,
          uPhase: { value: phase },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vUv;
          varying float vHeight;

          void main() {
            vUv = uv;
            vHeight = clamp(position.y / 0.48, 0.0, 1.0);
            vec3 p = position;

            // Organic wind sway & turbulent flicker increasing toward the flame tip
            float t = uTime * 5.2 + uPhase;
            float swayX = sin(t + vHeight * 3.8) * 0.065 * vHeight * vHeight;
            float swayZ = cos(t * 0.85 + vHeight * 4.2 + 1.3) * 0.065 * vHeight * vHeight;
            float puff = 1.0 + sin(t * 1.9 - vHeight * 6.0) * 0.14 * vHeight;

            p.x = p.x * puff + swayX;
            p.z = p.z * puff + swayZ;
            p.y *= 0.92 + 0.16 * sin(t * 2.4);

            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vUv;
          varying float vHeight;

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
            float scroll = uTime * 3.1 + uPhase;
            float n1 = vnoise(vec2(vUv.x * 5.0, vHeight * 4.5 - scroll));
            float n2 = vnoise(vec2(vUv.x * 9.5 + 3.1, vHeight * 7.5 - scroll * 1.45));
            float flameNoise = n1 * 0.62 + n2 * 0.38;

            // Ragged flickering flame silhouette tapering cleanly at tip
            float shape = smoothstep(0.15, 0.72, flameNoise + (1.0 - vHeight) * 0.62);
            float baseFade = smoothstep(0.0, 0.14, vHeight);
            float tipFade = 1.0 - smoothstep(0.55, 1.0, vHeight);
            float alpha = shape * baseFade * tipFade * 0.92;
            if (alpha < 0.02) discard;

            // Color ramp: white-gold core -> vivid orange -> deep crimson licks
            vec3 core = vec3(1.6, 1.35, 0.72);
            vec3 mid = vec3(1.35, 0.48, 0.06);
            vec3 tip = vec3(0.85, 0.12, 0.02);
            vec3 col = mix(core, mid, smoothstep(0.08, 0.52, vHeight));
            col = mix(col, tip, smoothstep(0.48, 0.92, vHeight));

            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      materials.push(flameMat);

      const flameMesh = new THREE.Mesh(flameGeo, flameMat);
      flameMesh.position.set(wx, 0.56, wz);
      flameMesh.renderOrder = 5;
      group.add(flameMesh);
    });

    // 2. Rising Brazier Ember Sparks (single GPU Points draw call across all torches)
    const sparksPerTorch = 8;
    const totalSparks = torches.length * sparksPerTorch;
    const positions = new Float32Array(totalSparks * 3);
    const phases = new Float32Array(totalSparks);
    const sizes = new Float32Array(totalSparks);

    torches.forEach((torch, tIdx) => {
      const wx = torch.gx - gridW / 2 + 0.5;
      const wz = torch.gz - gridH / 2 + 0.5;
      for (let s = 0; s < sparksPerTorch; s++) {
        const i = tIdx * sparksPerTorch + s;
        const seed = (tIdx * 31 + s * 17) % 97;
        const ang = (seed / 97) * Math.PI * 2;
        const r = 0.04 + ((seed * 13) % 100) / 1000;
        positions[i * 3] = wx + Math.cos(ang) * r;
        positions[i * 3 + 1] = 0.68;
        positions[i * 3 + 2] = wz + Math.sin(ang) * r;
        phases[i] = (s / sparksPerTorch) + (tIdx * 0.37);
        sizes[i] = 2.0 + (s % 3) * 1.1;
      }
    });

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sparkGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometries.push(sparkGeo);

    const sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: timeUniform,
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        varying float vLife;

        void main() {
          float life = fract(uTime * 0.62 + aPhase);
          vLife = life;
          vec3 p = position;
          p.y += life * 1.15;
          p.x += sin(uTime * 3.2 + aPhase * 12.0) * 0.14 * life;
          p.z += cos(uTime * 2.8 + aPhase * 9.0) * 0.14 * life;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * (1.0 - life * 0.55) * (16.0 / max(-mv.z, 1.5));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          float fade = smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
          vec3 col = mix(vec3(1.5, 1.1, 0.45), vec3(1.2, 0.35, 0.05), vLife);
          gl_FragColor = vec4(col, glow * fade * 0.9);
        }
      `,
    });
    materials.push(sparkMat);

    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    sparks.renderOrder = 6;
    sparks.userData = { isGlobalSparks: true };
    group.add(sparks);
  }

  // 3. Subtle Volumetric Overhead God-Ray Shafts above Altars
  if (altars.length > 0) {
    const shaftGeo = new THREE.CylinderGeometry(0.45, 1.45, 6.2, 16, 1, true);
    shaftGeo.translate(0, 3.1, 0);
    geometries.push(shaftGeo);

    const shaftMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: accentUniform,
        uTime: timeUniform,
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          // Soft grazing-angle fade so cylinder edges never look hard
          float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.7);
          float verticalFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          float shimmer = 0.85 + 0.15 * sin(uTime * 1.1 + vUv.x * 12.56);
          float alpha = edge * verticalFade * shimmer * 0.11;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
    materials.push(shaftMat);

    altars.forEach((altar) => {
      const wx = altar.gx - gridW / 2 + 0.5;
      const wz = altar.gz - gridH / 2 + 0.5;
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.set(wx, 0.05, wz);
      shaft.rotation.z = 0.14;
      shaft.rotation.x = -0.1;
      shaft.renderOrder = 4;
      group.add(shaft);
    });
  }

  return {
    group,
    setAccentColor: (hex: number) => {
      accentUniform.value.setHex(hex);
    },
    update: (timeSec: number) => {
      timeUniform.value = timeSec;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
