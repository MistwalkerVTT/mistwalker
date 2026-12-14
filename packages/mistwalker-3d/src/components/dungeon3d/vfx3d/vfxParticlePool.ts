import * as THREE from 'three';

export type ParticleMotionMode =
  | 'burst'       // Radial outward burst with gravity
  | 'rise'        // Rising embers / healing motes / smoke
  | 'spiral'      // Spiraling upward vortex (pillars, heals, teleports)
  | 'orbit'       // Orbiting particles around center (auras, Spirit Guardians, Crown of Stars)
  | 'fall'        // Falling hail / snow / debris (Ice Storm, Cone of Cold)
  | 'implode';    // Sucking inward (Hunger of Hadar, Void, Disintegrate)

export type ParticleShapeKind = 'orb' | 'spark' | 'smoke' | 'shard' | 'rune';

export interface ParticleEmitterConfig {
  origin: THREE.Vector3;
  count: number;
  mode: ParticleMotionMode;
  colorStart: string;
  colorEnd: string;
  speed?: number;
  spreadRadius?: number;
  height?: number;
  size?: number;
  gravity?: number;
  durationSec: number;
  loop?: boolean;
  /** Elemental particle silhouette (default 'orb') */
  shape?: ParticleShapeKind;
  /** 'normal' for dark billowing smoke/soot; 'additive' for glowing magic/sparks */
  blending?: 'additive' | 'normal';
  /** Size curve over particle lifetime */
  sizeOverLife?: 'constant' | 'shrink' | 'expand' | 'pulse';
}

interface ParticleState {
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  orbitRadius: number;
  orbitSpeed: number;
  age: number;
  life: number;
  baseSize: number;
  spin: number;
  spinSpeed: number;
}

const SHAPE_TO_ID: Record<ParticleShapeKind, number> = {
  orb: 0,
  spark: 1,
  smoke: 2,
  shard: 3,
  rune: 4,
};

export interface UpdatableParticleSystem {
  readonly object3D: THREE.Object3D;
  finished: boolean;
  update(dt: number): boolean;
  dispose(): void;
}

export class ParticleBurst3D implements UpdatableParticleSystem {
  public readonly points: THREE.Points;
  public readonly object3D: THREE.Object3D;
  public readonly loop: boolean;
  private readonly geo: THREE.BufferGeometry;
  private readonly mat: THREE.ShaderMaterial;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly alphas: Float32Array;
  private readonly rotations: Float32Array;
  private readonly states: ParticleState[];
  private readonly config: ParticleEmitterConfig;
  private readonly cStart: THREE.Color;
  private readonly cEnd: THREE.Color;
  private elapsed = 0;
  public finished = false;

  constructor(config: ParticleEmitterConfig) {
    this.config = config;
    this.loop = Boolean(config.loop);
    this.cStart = new THREE.Color(config.colorStart);
    this.cEnd = new THREE.Color(config.colorEnd);

    const count = Math.max(4, Math.floor(config.count));
    this.positions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.sizes = new Float32Array(count);
    this.alphas = new Float32Array(count);
    this.rotations = new Float32Array(count);
    this.states = new Array(count);

    for (let i = 0; i < count; i++) {
      this.states[i] = {
        vx: 0,
        vy: 0,
        vz: 0,
        angle: 0,
        orbitRadius: 0.5,
        orbitSpeed: 2,
        age: 0,
        life: 1,
        baseSize: config.size ?? 0.35,
        spin: 0,
        spinSpeed: 0,
      };
      this.resetParticle(i, this.loop ? Math.random() : 0);
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    this.geo.setAttribute('aRotation', new THREE.BufferAttribute(this.rotations, 1));

    const shapeId = SHAPE_TO_ID[config.shape ?? 'orb'];
    const isNormalBlend = config.blending === 'normal' || config.shape === 'smoke';

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uShape: { value: shapeId },
        uIsNormalBlend: { value: isNormalBlend ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aRotation;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRotation;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vRotation = aRotation;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (185.0 / max(-mvPosition.z, 1.0)), 2.0, 128.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uShape;
        uniform float uIsNormalBlend;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRotation;

        void main() {
          vec2 c = (gl_PointCoord - vec2(0.5)) * 2.0;
          float cs = cos(vRotation);
          float sn = sin(vRotation);
          vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
          float r = length(c);

          float mask = 0.0;
          float coreBoost = 0.0;

          if (uShape < 0.5) {
            // 0: Soft glowing orb
            if (r > 1.0) discard;
            mask = exp(-r * r * 3.8);
            coreBoost = mask * 0.9;
          } else if (uShape < 1.5) {
            // 1: Sharp directional spark diamond
            float d = abs(rc.x) * 2.4 + abs(rc.y) * 0.9;
            if (d > 1.0) discard;
            mask = pow(1.0 - d, 1.7);
            coreBoost = pow(1.0 - d, 3.0) * 1.6;
          } else if (uShape < 2.5) {
            // 2: Soft billowing smoke puff
            if (r > 1.0) discard;
            float puff = sin(rc.x * 3.1 + 1.2) * sin(rc.y * 3.1 - 0.7) * 0.14;
            mask = smoothstep(1.0, 0.12, r + puff) * 0.72;
            coreBoost = 0.0;
          } else if (uShape < 3.5) {
            // 3: Crystalline shard / ice splinter
            float d = max(abs(rc.x) * 2.2 + abs(rc.y) * 0.75, abs(rc.y));
            if (d > 1.0) discard;
            mask = smoothstep(1.0, 0.25, d);
            coreBoost = smoothstep(0.6, 0.0, d) * 1.1;
          } else {
            // 4: 4-point holy/arcane rune mote
            if (r > 1.0) discard;
            float starH = exp(-abs(rc.y) * 7.0) * exp(-abs(rc.x) * 2.2);
            float starV = exp(-abs(rc.x) * 7.0) * exp(-abs(rc.y) * 2.2);
            float dotC = exp(-r * r * 6.5);
            mask = clamp(starH + starV + dotC, 0.0, 1.0);
            coreBoost = dotC * 1.3;
          }

          if (mask * vAlpha < 0.01) discard;
          vec3 finalCol = uIsNormalBlend > 0.5
            ? vColor
            : vColor * (1.15 + coreBoost);
          gl_FragColor = vec4(finalCol, clamp(mask * vAlpha, 0.0, 0.95));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: isNormalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.object3D = this.points;
  }

  private resetParticle(i: number, initialFraction: number) {
    const cfg = this.config;
    const speed = cfg.speed ?? 3.0;
    const spread = cfg.spreadRadius ?? 1.0;
    const height = cfg.height ?? 2.5;
    const baseSize = cfg.size ?? 0.35;
    const st = this.states[i];

    const life = cfg.durationSec * (0.55 + Math.random() * 0.45);
    st.life = Math.max(0.2, life);
    st.age = initialFraction * st.life;
    st.angle = Math.random() * Math.PI * 2;
    st.orbitRadius = spread * (0.35 + Math.random() * 0.65);
    st.orbitSpeed = (1.6 + Math.random() * 2.2) * (Math.random() > 0.5 ? 1 : -1);
    st.baseSize = baseSize * (0.65 + Math.random() * 0.85);
    st.spin = Math.random() * Math.PI * 2;
    st.spinSpeed = (Math.random() - 0.5) * (cfg.shape === 'smoke' ? 1.4 : 4.5);

    const idx = i * 3;
    const ox = cfg.origin.x;
    const oy = cfg.origin.y;
    const oz = cfg.origin.z;

    if (cfg.mode === 'burst') {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.35 + Math.random() * 0.85);
      st.vx = Math.sin(phi) * Math.cos(theta) * spd;
      st.vy = Math.abs(Math.cos(phi)) * spd * 1.1 + 0.6;
      st.vz = Math.sin(phi) * Math.sin(theta) * spd;
      this.positions[idx] = ox + (Math.random() - 0.5) * spread * 0.35;
      this.positions[idx + 1] = oy + Math.random() * 0.35;
      this.positions[idx + 2] = oz + (Math.random() - 0.5) * spread * 0.35;
    } else if (cfg.mode === 'rise' || cfg.mode === 'spiral') {
      const r = Math.sqrt(Math.random()) * spread;
      this.positions[idx] = ox + Math.cos(st.angle) * r;
      this.positions[idx + 1] = oy + (this.loop ? Math.random() * height : Math.random() * 0.25);
      this.positions[idx + 2] = oz + Math.sin(st.angle) * r;
      st.vx = (Math.random() - 0.5) * 0.45;
      st.vy = speed * (0.65 + Math.random() * 0.7);
      st.vz = (Math.random() - 0.5) * 0.45;
    } else if (cfg.mode === 'orbit') {
      this.positions[idx] = ox + Math.cos(st.angle) * st.orbitRadius;
      this.positions[idx + 1] = oy + 0.15 + Math.random() * height;
      this.positions[idx + 2] = oz + Math.sin(st.angle) * st.orbitRadius;
      st.vx = 0;
      st.vy = (Math.random() - 0.5) * 0.35;
      st.vz = 0;
    } else if (cfg.mode === 'fall') {
      const r = Math.sqrt(Math.random()) * spread;
      this.positions[idx] = ox + Math.cos(st.angle) * r;
      this.positions[idx + 1] = oy + height * (0.6 + Math.random() * 0.6);
      this.positions[idx + 2] = oz + Math.sin(st.angle) * r;
      st.vx = (Math.random() - 0.5) * 0.6;
      st.vy = -speed * (0.8 + Math.random() * 0.6);
      st.vz = (Math.random() - 0.5) * 0.6;
    } else {
      // implode
      const r = spread * (0.65 + Math.random() * 0.55);
      const px = Math.cos(st.angle) * r;
      const py = (Math.random() - 0.2) * height;
      const pz = Math.sin(st.angle) * r;
      this.positions[idx] = ox + px;
      this.positions[idx + 1] = oy + Math.max(0.1, py);
      this.positions[idx + 2] = oz + pz;
      st.vx = -px / Math.max(st.life, 0.25);
      st.vy = -py / Math.max(st.life, 0.25);
      st.vz = -pz / Math.max(st.life, 0.25);
    }

    this.sizes[i] = st.baseSize;
    this.rotations[i] = st.spin;
    this.colors[idx] = this.cStart.r;
    this.colors[idx + 1] = this.cStart.g;
    this.colors[idx + 2] = this.cStart.b;
    this.alphas[i] = 1.0;
  }

  public setOrigin(pos: THREE.Vector3) {
    this.config.origin.copy(pos);
  }

  public update(dt: number): boolean {
    this.elapsed += dt;
    const cfg = this.config;
    const gravity = cfg.gravity ?? (cfg.mode === 'burst' ? -4.5 : 0);
    const sizeCurve = cfg.sizeOverLife ?? (cfg.shape === 'smoke' ? 'expand' : 'shrink');
    const count = this.states.length;
    let alive = 0;

    for (let i = 0; i < count; i++) {
      const st = this.states[i];
      st.age += dt;
      if (st.age >= st.life) {
        if (this.loop) {
          this.resetParticle(i, 0);
        } else {
          this.alphas[i] = 0;
          continue;
        }
      }
      alive++;
      const t = Math.min(1, st.age / st.life);
      const idx = i * 3;
      st.spin += st.spinSpeed * dt;
      this.rotations[i] = st.spin;

      if (cfg.mode === 'orbit') {
        st.angle += st.orbitSpeed * dt;
        this.positions[idx] = cfg.origin.x + Math.cos(st.angle) * st.orbitRadius;
        this.positions[idx + 1] += Math.sin(this.elapsed * 3.0 + i) * 0.15 * dt;
        this.positions[idx + 2] = cfg.origin.z + Math.sin(st.angle) * st.orbitRadius;
      } else if (cfg.mode === 'spiral') {
        st.angle += st.orbitSpeed * 1.4 * dt;
        const radius = st.orbitRadius * (1.0 - t * 0.35);
        this.positions[idx] = cfg.origin.x + Math.cos(st.angle) * radius;
        this.positions[idx + 1] += st.vy * dt;
        this.positions[idx + 2] = cfg.origin.z + Math.sin(st.angle) * radius;
      } else {
        st.vy += gravity * dt;
        this.positions[idx] += st.vx * dt;
        this.positions[idx + 1] += st.vy * dt;
        this.positions[idx + 2] += st.vz * dt;
        if (cfg.mode === 'burst' && this.positions[idx + 1] < cfg.origin.y + 0.04) {
          this.positions[idx + 1] = cfg.origin.y + 0.04;
          st.vy = Math.abs(st.vy) * 0.35;
          st.vx *= 0.7;
          st.vz *= 0.7;
        }
      }

      // Size over lifetime
      if (sizeCurve === 'expand') {
        this.sizes[i] = st.baseSize * (0.55 + t * 1.35);
      } else if (sizeCurve === 'shrink') {
        this.sizes[i] = st.baseSize * (1.0 - t * 0.55);
      } else if (sizeCurve === 'pulse') {
        this.sizes[i] = st.baseSize * (0.6 + Math.sin(t * Math.PI) * 0.7);
      }

      // Color & alpha interpolation
      this.colors[idx] = THREE.MathUtils.lerp(this.cStart.r, this.cEnd.r, t);
      this.colors[idx + 1] = THREE.MathUtils.lerp(this.cStart.g, this.cEnd.g, t);
      this.colors[idx + 2] = THREE.MathUtils.lerp(this.cStart.b, this.cEnd.b, t);
      const fadeIn = Math.min(1, t * 5.0);
      const fadeOut = 1.0 - Math.pow(t, 1.8);
      this.alphas[i] = fadeIn * fadeOut;
    }

    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aRotation as THREE.BufferAttribute).needsUpdate = true;

    if (!this.loop && (alive === 0 || this.elapsed >= cfg.durationSec * 1.15)) {
      this.finished = true;
      return false;
    }
    return true;
  }

  public dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

/**
 * Velocity-Aligned 3D Stretched Spark Streaks (InstancedMesh).
 * Renders crisp directional sparks that stretch along their 3D flight velocity and bounce off dungeon floors.
 */
export interface SparkStreakConfig {
  origin: THREE.Vector3;
  count: number;
  colorStart: string;
  colorEnd: string;
  speed?: number;
  spreadRadius?: number;
  gravity?: number;
  lengthScale?: number;
  thickness?: number;
  durationSec: number;
  biasDirection?: THREE.Vector3;
}

interface StreakState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
}

export class SparkStreakBurst3D implements UpdatableParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  public readonly object3D: THREE.Object3D;
  public finished = false;

  private readonly geo: THREE.BufferGeometry;
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly states: StreakState[];
  private readonly config: SparkStreakConfig;
  private readonly cStart: THREE.Color;
  private readonly cEnd: THREE.Color;
  private readonly tmpColor = new THREE.Color();
  private readonly tmpMatrix = new THREE.Matrix4();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpScale = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly upAxis = new THREE.Vector3(0, 1, 0);
  private elapsed = 0;

  constructor(config: SparkStreakConfig) {
    this.config = config;
    const count = Math.max(4, Math.floor(config.count));
    this.cStart = new THREE.Color(config.colorStart).multiplyScalar(2.2);
    this.cEnd = new THREE.Color(config.colorEnd).multiplyScalar(1.3);

    // Crossed quad geometry so streaks stay visible from every 3D camera angle
    const g1 = new THREE.PlaneGeometry(1, 1);
    const g2 = new THREE.PlaneGeometry(1, 1);
    g2.rotateY(Math.PI / 2);

    const pos1 = g1.attributes.position.array as Float32Array;
    const pos2 = g2.attributes.position.array as Float32Array;
    const mergedPos = new Float32Array(pos1.length + pos2.length);
    mergedPos.set(pos1, 0);
    mergedPos.set(pos2, pos1.length);

    const idx1 = g1.index!.array;
    const idx2 = g2.index!.array;
    const mergedIdx: number[] = [];
    for (let i = 0; i < idx1.length; i++) mergedIdx.push(idx1[i]);
    const vertOffset = pos1.length / 3;
    for (let i = 0; i < idx2.length; i++) mergedIdx.push(idx2[i] + vertOffset);

    g1.dispose();
    g2.dispose();

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    this.geo.setIndex(mergedIdx);

    this.mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, count);
    this.mesh.frustumCulled = false;
    this.object3D = this.mesh;

    const speed = config.speed ?? 5.5;
    const spread = config.spreadRadius ?? 0.25;
    this.states = new Array(count);

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.4 + Math.random() * 0.9);
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.abs(Math.cos(phi)) * spd * 0.95 + 1.1,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      if (config.biasDirection) {
        vel.addScaledVector(config.biasDirection, speed * (0.4 + Math.random() * 0.5));
      }
      const pos = config.origin.clone().add(
        new THREE.Vector3(
          (Math.random() - 0.5) * spread,
          Math.random() * spread * 0.5,
          (Math.random() - 0.5) * spread
        )
      );
      this.states[i] = {
        pos,
        vel,
        age: 0,
        life: Math.max(0.18, config.durationSec * (0.45 + Math.random() * 0.55)),
      };
      this.mesh.setColorAt(i, this.cStart);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.update(0.001);
  }

  public update(dt: number): boolean {
    this.elapsed += dt;
    const gravity = this.config.gravity ?? -9.5;
    const lenScale = this.config.lengthScale ?? 0.085;
    const thickness = this.config.thickness ?? 0.028;
    const floorY = Math.max(0.03, this.config.origin.y - 0.65);
    let alive = 0;

    for (let i = 0; i < this.states.length; i++) {
      const st = this.states[i];
      st.age += dt;
      if (st.age >= st.life) {
        this.tmpScale.set(0, 0, 0);
        this.tmpMatrix.compose(st.pos, this.tmpQuat, this.tmpScale);
        this.mesh.setMatrixAt(i, this.tmpMatrix);
        continue;
      }
      alive++;
      const t = st.age / st.life;

      st.vel.y += gravity * dt;
      st.vel.multiplyScalar(1 - Math.min(0.4, dt * 1.4));
      st.pos.addScaledVector(st.vel, dt);

      if (st.pos.y < floorY) {
        st.pos.y = floorY;
        st.vel.y = Math.abs(st.vel.y) * 0.42;
        st.vel.x *= 0.65;
        st.vel.z *= 0.65;
      }

      const spd = st.vel.length();
      if (spd > 0.05) {
        this.tmpDir.copy(st.vel).divideScalar(spd);
        this.tmpQuat.setFromUnitVectors(this.upAxis, this.tmpDir);
      } else {
        this.tmpQuat.identity();
      }

      const fade = 1 - t * t;
      const streakLen = Math.max(thickness * 2, spd * lenScale * fade);
      this.tmpScale.set(thickness * fade, streakLen, thickness * fade);
      this.tmpMatrix.compose(st.pos, this.tmpQuat, this.tmpScale);
      this.mesh.setMatrixAt(i, this.tmpMatrix);

      this.tmpColor.lerpColors(this.cStart, this.cEnd, t).multiplyScalar(fade);
      this.mesh.setColorAt(i, this.tmpColor);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    if (alive === 0 || this.elapsed >= this.config.durationSec * 1.15) {
      this.finished = true;
      return false;
    }
    return true;
  }

  public dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
