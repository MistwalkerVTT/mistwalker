import * as THREE from 'three';
import type { AnimatedFeatureLike } from '../../contract';
import { pixelToWorld } from './wallExtruder';

export interface AnimatedFeatureWorldCoords {
  wx: number;
  wz: number;
  pixelX: number;
  pixelY: number;
  radiusWorld: number;
  /** Local polygon offsets in world units (dx, dz) relative to (wx, wz), when polygonPoints is defined */
  polygonWorld?: Array<[number, number]>;
}

/**
 * Pure coordinate converter: maps a MistWalker 2D percentage-based AnimatedFeature
 * to exact 3D world coordinates (matching pixelToWorld with < 0.001 grid error).
 */
export function animatedFeaturePercentToWorld(
  feat: AnimatedFeatureLike,
  exactMapW: number,
  exactMapH: number,
  cellPx: number
): AnimatedFeatureWorldCoords {
  const safeCell = Math.max(1, cellPx);
  const rawX = Number(feat.x) || 0;
  const rawY = Number(feat.y) || 0;
  const isPct = rawX <= 100 && rawY <= 100;
  const pixelX = isPct ? (rawX / 100) * exactMapW : rawX;
  const pixelY = isPct ? (rawY / 100) * exactMapH : rawY;
  const center = pixelToWorld(pixelX, pixelY, exactMapW, exactMapH, safeCell);

  const rawRadius = Math.max(0.25, Number(feat.radius) || 2);
  const radiusPx = isPct ? (rawRadius / 100) * exactMapW : rawRadius;
  const radiusWorld = Math.max(0.25, radiusPx / safeCell);

  let polygonWorld: Array<[number, number]> | undefined;
  if (Array.isArray(feat.polygonPoints) && feat.polygonPoints.length >= 6) {
    polygonWorld = [];
    for (let i = 0; i + 1 < feat.polygonPoints.length; i += 2) {
      const dxPct = Number(feat.polygonPoints[i]) || 0;
      const dyPct = Number(feat.polygonPoints[i + 1]) || 0;
      const px = pixelX + (isPct ? (dxPct / 100) * exactMapW : dxPct);
      const py = pixelY + (isPct ? (dyPct / 100) * exactMapH : dyPct);
      const wPt = pixelToWorld(px, py, exactMapW, exactMapH, safeCell);
      polygonWorld.push([wPt.x - center.x, wPt.z - center.z]);
    }
  }

  return {
    wx: center.x,
    wz: center.z,
    pixelX,
    pixelY,
    radiusWorld,
    polygonWorld,
  };
}

interface ManagedFeatureEntry {
  id: string;
  type: AnimatedFeatureLike['type'];
  group: THREE.Group;
  pixelX: number;
  pixelY: number;
  uniforms: Array<{ uTime: { value: number } }>;
  rotators: Array<{ obj: THREE.Object3D; speed: number }>;
  flickerLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>;
  speed: number;
}

const DEFAULT_COLORS: Record<AnimatedFeatureLike['type'], string> = {
  water: '#38bdf8',
  lava: '#f97316',
  torch: '#f59e0b',
  arcane: '#a855f7',
  fog: '#94a3b8',
  toxic: '#22c55e',
};

const SURFACE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vLocalPos;
  void main() {
    vUv = uv;
    vLocalPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SURFACE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uMode; // 0=water, 1=toxic, 2=lava, 3=arcane, 4=fog
  uniform float uRadius;
  uniform float uIsPolygon;
  varying vec2 vUv;
  varying vec2 vLocalPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vLocalPos / max(uRadius, 0.001);
    float dist = length(p);
    float edgeMask = uIsPolygon > 0.5 ? 0.92 : smoothstep(1.0, 0.62, dist);
    if (edgeMask <= 0.01) discard;

    float t = uTime;
    vec3 col = uColor;
    float alpha = uOpacity * edgeMask;

    if (uMode < 0.5) {
      // Water ripples
      float r1 = sin(dist * 14.0 - t * 2.4) * 0.5 + 0.5;
      float n = noise(vLocalPos * 2.2 + vec2(t * 0.35, -t * 0.28));
      float shimmer = smoothstep(0.62, 0.92, r1 * 0.5 + n * 0.6);
      col = mix(uColor * 0.55, vec3(0.85, 0.97, 1.0), shimmer * 0.65);
      alpha *= 0.55 + shimmer * 0.35;
    } else if (uMode < 1.5) {
      // Toxic boiling acid
      float n1 = noise(vLocalPos * 2.6 + vec2(t * 0.4, t * 0.25));
      float n2 = noise(vLocalPos * 5.2 - vec2(t * 0.55, -t * 0.35));
      float bubbles = smoothstep(0.72, 0.94, n1 * 0.55 + n2 * 0.55);
      col = mix(uColor * 0.45, vec3(0.75, 1.0, 0.45), bubbles);
      alpha *= 0.68 + bubbles * 0.32;
    } else if (uMode < 2.5) {
      // Lava cracks
      float n = noise(vLocalPos * 2.0 + vec2(t * 0.2, t * 0.15));
      float glow = smoothstep(0.35, 0.85, n);
      col = mix(vec3(0.35, 0.05, 0.02), vec3(1.0, 0.72, 0.18), glow);
      alpha *= 0.8 + glow * 0.2;
    } else if (uMode < 3.5) {
      // Arcane vortex / portal
      float angle = atan(p.y, p.x);
      float spiral = sin(angle * 4.0 + dist * 10.0 - t * 3.0) * 0.5 + 0.5;
      float ring = smoothstep(0.08, 0.0, abs(dist - 0.78)) + smoothstep(0.06, 0.0, abs(dist - 0.42));
      float core = exp(-dist * 3.2);
      col = mix(uColor * 0.7, vec3(1.0), clamp(ring * 0.6 + core * 0.55 + spiral * 0.25, 0.0, 1.0));
      alpha *= clamp(0.35 + spiral * 0.35 + ring * 0.55 + core * 0.45, 0.0, 1.0);
    } else {
      // Drifting fog / phantasmal darkness
      float n1 = noise(vLocalPos * 1.15 + vec2(t * 0.16, t * 0.09));
      float n2 = noise(vLocalPos * 2.3 - vec2(t * 0.11, -t * 0.14));
      float cloud = clamp(n1 * 0.6 + n2 * 0.4, 0.0, 1.0);
      col = mix(uColor * 0.65, uColor * 1.15, cloud);
      alpha *= (0.4 + cloud * 0.6);
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

function createSurfaceGeometry(coords: AnimatedFeatureWorldCoords): {
  geometry: THREE.BufferGeometry;
  isPolygon: boolean;
} {
  if (coords.polygonWorld && coords.polygonWorld.length >= 3) {
    const shape = new THREE.Shape();
    coords.polygonWorld.forEach(([dx, dz], i) => {
      // Shape is in XY; we rotateX(-PI/2) so +Y in shape maps to -Z in world
      if (i === 0) shape.moveTo(dx, -dz);
      else shape.lineTo(dx, -dz);
    });
    shape.closePath();
    return { geometry: new THREE.ShapeGeometry(shape, 8), isPolygon: true };
  }
  return {
    geometry: new THREE.CircleGeometry(coords.radiusWorld, 36),
    isPolygon: false,
  };
}

/**
 * Materializes all 6 MistWalker 2D `boardAnimatedFeatures` types
 * (`water`, `lava`, `torch`, `arcane`, `fog`, `toxic`) into live animated 3D meshes
 * aligned 1:1 with the 2D battlemap.
 */
export class AnimatedFeatures3DManager {
  public readonly group = new THREE.Group();
  private entries: ManagedFeatureEntry[] = [];
  private signature = '';

  constructor() {
    this.group.name = 'AnimatedFeatures3DGroup';
  }

  public sync(
    features: AnimatedFeatureLike[] | undefined,
    exactMapW: number,
    exactMapH: number,
    cellPx: number,
    getTerrainHeight?: (wx: number, wz: number) => number
  ): void {
    const list = Array.isArray(features) ? features : [];
    const nextSig = JSON.stringify({
      exactMapW,
      exactMapH,
      cellPx,
      list: list.map((f) => [
        f.id,
        f.type,
        f.x,
        f.y,
        f.radius,
        f.color,
        f.opacity,
        f.intensity,
        f.speed,
        f.polygonPoints,
      ]),
    });
    if (nextSig === this.signature) return;
    this.signature = nextSig;

    this.clearEntries();

    // Limit dynamic PointLights so large dungeons stay fast on integrated GPUs
    let lightBudget = 10;

    for (const feat of list) {
      const coords = animatedFeaturePercentToWorld(feat, exactMapW, exactMapH, cellPx);
      const baseY = getTerrainHeight ? getTerrainHeight(coords.wx, coords.wz) : 0;
      const colorHex = feat.color || DEFAULT_COLORS[feat.type] || '#38bdf8';
      const color = new THREE.Color(colorHex);
      const opacity = THREE.MathUtils.clamp(feat.opacity ?? 0.72, 0.12, 0.95);
      const intensity = THREE.MathUtils.clamp(feat.intensity ?? 1.0, 0.35, 2.2);
      const speed = THREE.MathUtils.clamp(feat.speed ?? 1.0, 0.2, 3.0);

      const fGroup = new THREE.Group();
      fGroup.position.set(coords.wx, baseY, coords.wz);
      fGroup.userData = {
        featureId: feat.id,
        featureType: feat.type,
        pixelX: coords.pixelX,
        pixelY: coords.pixelY,
      };

      const entry: ManagedFeatureEntry = {
        id: feat.id,
        type: feat.type,
        group: fGroup,
        pixelX: coords.pixelX,
        pixelY: coords.pixelY,
        uniforms: [],
        rotators: [],
        flickerLights: [],
        speed,
      };

      if (feat.type === 'torch') {
        // Stylized flickering 3D flame core + soft outer halo + flickering light
        const flameGeo = new THREE.ConeGeometry(0.14, 0.42, 10);
        const flameMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.y = 0.55;
        fGroup.add(flame);

        const haloGeo = new THREE.CircleGeometry(Math.min(1.4, coords.radiusWorld * 0.65), 24);
        const haloMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.22 * opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.04;
        fGroup.add(halo);

        entry.rotators.push({ obj: flame, speed: 2.2 });

        if (lightBudget > 0) {
          lightBudget--;
          const light = new THREE.PointLight(color, 1.45 * intensity, Math.max(3.5, coords.radiusWorld * 3.2), 1.6);
          light.position.y = 0.85;
          fGroup.add(light);
          entry.flickerLights.push({
            light,
            baseIntensity: 1.45 * intensity,
            phase: (coords.wx * 1.7 + coords.wz * 2.3) % 6.28,
          });
        }
      } else {
        const modeMap: Record<Exclude<AnimatedFeatureLike['type'], 'torch'>, number> = {
          water: 0,
          toxic: 1,
          lava: 2,
          arcane: 3,
          fog: 4,
        };
        const { geometry, isPolygon } = createSurfaceGeometry(coords);
        const uniforms = {
          uTime: { value: 0 },
          uColor: { value: color },
          uOpacity: { value: opacity },
          uMode: { value: modeMap[feat.type] ?? 0 },
          uRadius: { value: coords.radiusWorld },
          uIsPolygon: { value: isPolygon ? 1.0 : 0.0 },
        };
        const mat = new THREE.ShaderMaterial({
          vertexShader: SURFACE_VERT,
          fragmentShader: SURFACE_FRAG,
          uniforms,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: feat.type === 'arcane' || feat.type === 'lava' ? THREE.AdditiveBlending : THREE.NormalBlending,
        });
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = feat.type === 'fog' ? 0.28 : 0.05;
        fGroup.add(mesh);
        entry.uniforms.push(uniforms);

        // Extra 3D depth ring for arcane portals/vortices
        if (feat.type === 'arcane') {
          const ringGeo = new THREE.RingGeometry(coords.radiusWorld * 0.72, coords.radiusWorld * 0.82, 32);
          const ringMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.55 * opacity,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.1;
          fGroup.add(ring);
          entry.rotators.push({ obj: ring, speed: 0.8 * speed });

          if (lightBudget > 0) {
            lightBudget--;
            const light = new THREE.PointLight(color, 1.3 * intensity, Math.max(4, coords.radiusWorld * 2.8), 1.5);
            light.position.y = 0.9;
            fGroup.add(light);
            entry.flickerLights.push({
              light,
              baseIntensity: 1.3 * intensity,
              phase: (coords.wx + coords.wz) % 6.28,
            });
          }
        } else if ((feat.type === 'toxic' || feat.type === 'lava') && lightBudget > 0) {
          lightBudget--;
          const light = new THREE.PointLight(color, 1.1 * intensity, Math.max(4, coords.radiusWorld * 2.2), 1.6);
          light.position.y = 0.75;
          fGroup.add(light);
          entry.flickerLights.push({
            light,
            baseIntensity: 1.1 * intensity,
            phase: (coords.wx * 0.9 + coords.wz * 1.1) % 6.28,
          });
        }
      }

      this.group.add(fGroup);
      this.entries.push(entry);
    }
  }

  public hasActiveFeatures(): boolean {
    return this.entries.length > 0;
  }

  public update(dt: number): boolean {
    if (this.entries.length === 0) return false;
    const clampedDt = Math.min(dt, 0.05);
    const now = performance.now() * 0.001;
    for (const entry of this.entries) {
      if (!entry.group.visible) continue;
      for (const u of entry.uniforms) {
        u.uTime.value += clampedDt * entry.speed;
      }
      for (const r of entry.rotators) {
        r.obj.rotation.z += clampedDt * r.speed;
      }
      for (const fl of entry.flickerLights) {
        const pulse = 0.86 + 0.14 * Math.sin(now * 5.2 * entry.speed + fl.phase) * Math.cos(now * 2.7 + fl.phase);
        fl.light.intensity = fl.baseIntensity * pulse;
      }
    }
    return true;
  }

  public updateVisibility(isVisibleAtPixel: ((px: number, py: number) => boolean) | null): void {
    for (const entry of this.entries) {
      entry.group.visible = isVisibleAtPixel ? isVisibleAtPixel(entry.pixelX, entry.pixelY) : true;
    }
  }

  private clearEntries(): void {
    for (const entry of this.entries) {
      entry.group.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      this.group.remove(entry.group);
    }
    this.entries = [];
  }

  public dispose(): void {
    this.clearEntries();
    this.signature = '';
  }
}
