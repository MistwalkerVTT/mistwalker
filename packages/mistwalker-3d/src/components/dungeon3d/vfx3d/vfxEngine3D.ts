import * as THREE from 'three';
import type { LoadedMini } from '../mini3dLoader';
import {
  QUALITY_BUDGETS,
  type VfxQualityTier,
  type VfxRecipe3D,
} from './vfxTypes';
import {
  createAftermathDecalMaterial,
  createCastingSigilMaterial,
  createEnergyBeamMaterial,
  createExplosionMaterial,
  createFresnelDomeMaterial,
  createHologramCloneMaterial,
  createImpactFlashMaterial,
  createProjectileTrailMaterial,
  createShockwaveRingMaterial,
  createSlashRibbonMaterial,
  createSmokePlumeMaterial,
  createVerticalPillarMaterial,
  createVolumetricConeMaterial,
} from './vfxShaders';
import {
  ParticleBurst3D,
  SparkStreakBurst3D,
  type UpdatableParticleSystem,
} from './vfxParticlePool';
import { createProceduralLightning3D, type LightningBolt3DHandle } from './vfxLightning3D';
import { getProceduralRuneTexture, videoDecalPool } from './vfxVideoDecalPool';
import { MiniAnimator3D, type CombatHitOutcome } from './vfxMiniAnimator';
import { playSandboxVfxSound } from './vfxAudioSandbox';
import { tryBuildBespokeSpell3D } from './vfxBespokeSpells3D';

export interface PlayVfxRequest {
  id: string;
  recipe: VfxRecipe3D;
  origin: THREE.Vector3;
  target: THREE.Vector3;
  sizeFt?: number;
  isPersistent?: boolean;
  opacity?: number;
  videoUrlOverride?: string;
  casterMini?: LoadedMini | null;
  targetMini?: LoadedMini | null;
  /** Optional token ID to follow in real time for persistent auras (Spirit Guardians, Hex, etc.) */
  attachedTokenId?: string;
  /** Optional combat resolution outcome for tailored hit/crit/miss/block/kill choreography */
  outcome?: CombatHitOutcome;
  /** Optional world-space floating combat text popped at the moment of impact (e.g. "-14", "CRIT! -28", "MISS", "+12 HP") */
  floatingText?: string;
  floatingColor?: string;
  pixelX?: number;
  pixelY?: number;
}

export interface VfxImpactEvent {
  worldPos: THREE.Vector3;
  direction: THREE.Vector3;
  intensity: number;
  pulseStrength: number;
  fovPunchDeg: number;
  isCrit: boolean;
}

interface ActiveVfxInstance {
  id: string;
  recipe: VfxRecipe3D;
  group: THREE.Group;
  attachedTokenId?: string;
  anchorOrigin: THREE.Vector3;
  elapsed: number;
  durationSec: number;
  isPersistent: boolean;
  particles: UpdatableParticleSystem[];
  light?: THREE.PointLight;
  lightBaseIntensity: number;
  lightFadeMode?: 'normal' | 'impact_spike';
  impactSpikeAt?: number;
  videoUrlUsed?: string;
  updateFn: (dt: number, elapsed: number, progress: number) => void;
  disposeExtra?: () => void;
}

interface AftermathDecalInstance {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  elapsed: number;
  durationSec: number;
}

interface FloatingCombatTextInstance {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  tex: THREE.CanvasTexture;
  vel: THREE.Vector3;
  baseScaleX: number;
  baseScaleY: number;
  elapsed: number;
  durationSec: number;
}

/**
 * Volumetric 3-Axis Star Impact Flash (XY + YZ + XZ crossed planes).
 * Reads crisply from Isometric, Hero Dramatic, and Top-Down camera views.
 */
function createVolumetricImpactFlash(size: number, primaryColor: string, coreColor: string) {
  const mat = createImpactFlashMaterial(primaryColor, coreColor);
  const group = new THREE.Group();
  const pXY = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  const pYZ = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  pYZ.rotation.y = Math.PI / 2;
  const pXZ = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  pXZ.rotation.x = Math.PI / 2;
  group.add(pXY, pYZ, pXZ);
  return { group, mat };
}

/**
 * Writhing 3D void tendril mesh for Arms of Hadar / Eldritch tentacles.
 */
function buildVoidTendrilGeometry(length: number, curl: number, thickness = 0.08): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push(
      new THREE.Vector3(
        Math.sin(t * Math.PI * 1.8) * curl * t,
        Math.sin(t * Math.PI) * length * 0.42 + t * 0.35,
        t * length
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 14, thickness, 5, false);
}

function buildCurvedSlashGeometry(radius: number, arcAngle: number, width: number, segments = 28): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const angle = -arcAngle * 0.5 + u * arcAngle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rInner = Math.max(0.1, radius - width);
    const rOuter = radius;

    positions.push(sin * rInner, 0, cos * rInner);
    uvs.push(u, 0);

    positions.push(sin * rOuter, 0.09 * Math.sin(u * Math.PI), cos * rOuter);
    uvs.push(u, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Dynamic 3D ribbon trail mesh (crossed vertical + horizontal ribbons) updated along a curve.
 */
interface DynamicRibbonTrail {
  group: THREE.Group;
  mat: THREE.ShaderMaterial;
  updateFromCurve: (curve: THREE.Curve<THREE.Vector3>, headT: number, tailSpan: number, elapsed: number) => void;
}

function createDynamicRibbonTrail(
  coreColor: string,
  primaryColor: string,
  halfWidth = 0.14,
  segments = 12
): DynamicRibbonTrail {
  const mat = createProjectileTrailMaterial(coreColor, primaryColor);
  const group = new THREE.Group();

  const buildStrip = () => {
    const pos = new Float32Array((segments + 1) * 2 * 3);
    const uv = new Float32Array((segments + 1) * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      uv[i * 4] = u;
      uv[i * 4 + 1] = 0;
      uv[i * 4 + 2] = u;
      uv[i * 4 + 3] = 1;
      if (i < segments) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return { mesh, geo, pos };
  };

  const stripH = buildStrip();
  const stripV = buildStrip();
  group.add(stripH.mesh, stripV.mesh);

  const up = new THREE.Vector3(0, 1, 0);
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const sideH = new THREE.Vector3();
  const sideV = new THREE.Vector3();

  return {
    group,
    mat,
    updateFromCurve(curve, headT, tailSpan, elapsed) {
      mat.uniforms.uTime.value = elapsed;
      const tailT = Math.max(0, headT - tailSpan);
      for (let i = 0; i <= segments; i++) {
        const frac = i / segments;
        const sampleT = THREE.MathUtils.lerp(tailT, headT, frac);
        curve.getPoint(sampleT, pt);
        curve.getTangent(sampleT, tangent).normalize();

        sideH.crossVectors(tangent, up);
        if (sideH.lengthSq() < 1e-4) sideH.set(1, 0, 0);
        else sideH.normalize();
        sideV.crossVectors(sideH, tangent).normalize();

        const w = halfWidth * (0.15 + 0.85 * frac);
        const o = i * 6;
        stripH.pos[o] = pt.x - sideH.x * w;
        stripH.pos[o + 1] = pt.y - sideH.y * w;
        stripH.pos[o + 2] = pt.z - sideH.z * w;
        stripH.pos[o + 3] = pt.x + sideH.x * w;
        stripH.pos[o + 4] = pt.y + sideH.y * w;
        stripH.pos[o + 5] = pt.z + sideH.z * w;

        stripV.pos[o] = pt.x - sideV.x * w;
        stripV.pos[o + 1] = pt.y - sideV.y * w;
        stripV.pos[o + 2] = pt.z - sideV.z * w;
        stripV.pos[o + 3] = pt.x + sideV.x * w;
        stripV.pos[o + 4] = pt.y + sideV.y * w;
        stripV.pos[o + 5] = pt.z + sideV.z * w;
      }
      (stripH.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (stripV.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}

/**
 * Sculpted low-poly battleaxe silhouette for thrown axe / handaxe attacks.
 */
function buildSculptedBattleaxe(primaryColor: string, secondaryColor: string): THREE.Group {
  const grp = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    emissive: new THREE.Color(primaryColor),
    emissiveIntensity: 0.9,
    metalness: 0.85,
    roughness: 0.22,
  });
  const edgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(primaryColor).multiplyScalar(1.9),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
  });
  const haft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.034, 0.72, 8),
    new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.85, metalness: 0.1 })
  );
  grp.add(haft);

  // Twin curved crescent axe blades using ExtrudeGeometry
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.02, 0.08);
  bladeShape.quadraticCurveTo(0.24, 0.22, 0.28, 0.0);
  bladeShape.quadraticCurveTo(0.24, -0.22, 0.02, -0.08);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bladeGeo.center();

  const bladeR = new THREE.Mesh(bladeGeo, metalMat);
  bladeR.position.set(0.14, 0.18, 0);
  const bladeL = new THREE.Mesh(bladeGeo, metalMat);
  bladeL.rotation.y = Math.PI;
  bladeL.position.set(-0.14, 0.18, 0);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.016, 6, 20), edgeMat);
  glowRing.position.y = 0.18;

  grp.add(bladeR, bladeL, glowRing);
  return grp;
}

/**
 * Sculpted glowing spectral greatsword / warhammer silhouette for Spiritual Weapon.
 */
function buildSpectralWeaponMesh(primaryColor: string, secondaryColor: string, coreColor: string): THREE.Group {
  const weap = new THREE.Group();
  const bladeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(primaryColor).multiplyScalar(1.85),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(coreColor).multiplyScalar(2.1),
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hiltMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(secondaryColor).multiplyScalar(1.5),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Tapered diamond-section greatsword blade
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 4), bladeMat);
  blade.scale.set(1.0, 1.0, 0.28);
  blade.position.y = 0.56;

  const fuller = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.72, 6), coreMat);
  fuller.position.y = 0.45;

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.075), hiltMat);
  guard.position.y = 0.08;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.28, 8), hiltMat);
  grip.position.y = -0.08;

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), coreMat);
  pommel.position.y = -0.24;

  weap.add(blade, fuller, guard, grip, pommel);
  return weap;
}

/**
 * Clones the caster mini's actual 3D meshes with a holographic Fresnel shader for Mirror Image.
 */
function buildHologramCloneFromMini(casterMini: LoadedMini, holoMat: THREE.ShaderMaterial): THREE.Group {
  const cloneGrp = new THREE.Group();
  casterMini.group.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(casterMini.group.matrixWorld).invert();
  const relMat = new THREE.Matrix4();

  casterMini.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const m = new THREE.Mesh(mesh.geometry.clone(), holoMat);
      relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
      m.applyMatrix4(relMat);
      cloneGrp.add(m);
    }
  });
  return cloneGrp;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') {
          m.dispose();
        }
      }
    }
  });
}

export class VfxEngine3D {
  public readonly rootGroup: THREE.Group;
  public readonly miniAnimator = new MiniAnimator3D();
  private active = new Map<string, ActiveVfxInstance>();
  private aftermathDecals: AftermathDecalInstance[] = [];
  private floatingTexts: FloatingCombatTextInstance[] = [];
  private seenEffectIds = new Set<string>();
  private qualityTier: VfxQualityTier = 'high';
  private enableSandboxAudio: boolean;
  private activeLightCount = 0;
  private onImpactCallback?: (ev: VfxImpactEvent) => void;

  // Camera shake state
  private shakeIntensity = 0;
  private shakeTimer = 0;
  private shakeOffset = new THREE.Vector3();

  constructor(options?: {
    rootGroup?: THREE.Group;
    qualityTier?: VfxQualityTier;
    enableSandboxAudio?: boolean;
    onImpact?: (ev: VfxImpactEvent) => void;
  }) {
    this.rootGroup = options?.rootGroup || new THREE.Group();
    this.qualityTier = options?.qualityTier || 'high';
    this.enableSandboxAudio = Boolean(options?.enableSandboxAudio);
    this.onImpactCallback = options?.onImpact;
  }

  public setQualityTier(tier: VfxQualityTier) {
    this.qualityTier = tier;
  }

  public setSandboxAudioEnabled(enabled: boolean) {
    this.enableSandboxAudio = enabled;
  }

  public setImpactCallback(cb?: (ev: VfxImpactEvent) => void) {
    this.onImpactCallback = cb;
  }

  public hasActiveAnimations(): boolean {
    return (
      this.active.size > 0 ||
      this.aftermathDecals.length > 0 ||
      this.floatingTexts.length > 0 ||
      this.miniAnimator.hasActiveAnimations() ||
      this.shakeTimer > 0
    );
  }

  public getCameraShakeOffset(): THREE.Vector3 {
    return this.shakeOffset;
  }

  public triggerCameraShake(intensity: number, duration = 0.35) {
    const budget = QUALITY_BUDGETS[this.qualityTier];
    if (!budget.shakeEnabled || intensity <= 0) return;
    if (intensity >= this.shakeIntensity) {
      this.shakeIntensity = intensity;
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }
  }

  public hasEffect(id: string): boolean {
    return this.active.has(id);
  }

  public markEffectSeen(id: string): boolean {
    if (this.seenEffectIds.has(id)) return false;
    this.seenEffectIds.add(id);
    return true;
  }

  public pruneMissingEffects(currentIds: Set<string>) {
    for (const [id, inst] of this.active.entries()) {
      if (inst.isPersistent && !currentIds.has(id)) {
        this.removeEffect(id);
      }
    }
    for (const seen of Array.from(this.seenEffectIds)) {
      if (!currentIds.has(seen)) {
        this.seenEffectIds.delete(seen);
      }
    }
  }

  public removeEffect(id: string) {
    const inst = this.active.get(id);
    if (!inst) return;
    this.rootGroup.remove(inst.group);
    for (const p of inst.particles) {
      p.dispose();
    }
    if (inst.light) {
      this.activeLightCount = Math.max(0, this.activeLightCount - 1);
    }
    if (inst.videoUrlUsed) {
      videoDecalPool.release(inst.videoUrlUsed);
    }
    inst.disposeExtra?.();
    disposeObjectTree(inst.group);
    this.active.delete(id);
  }

  public clearAll() {
    for (const id of Array.from(this.active.keys())) {
      this.removeEffect(id);
    }
    for (const dec of this.aftermathDecals) {
      this.rootGroup.remove(dec.mesh);
      dec.mesh.geometry.dispose();
      dec.mat.dispose();
    }
    this.aftermathDecals.length = 0;
    for (const ft of this.floatingTexts) {
      this.rootGroup.remove(ft.sprite);
      ft.mat.dispose();
      ft.tex.dispose();
    }
    this.floatingTexts.length = 0;
    this.seenEffectIds.clear();
    this.miniAnimator.disposeAll();
    this.shakeIntensity = 0;
    this.shakeTimer = 0;
    this.shakeOffset.set(0, 0, 0);
  }

  private spawnAftermathDecal(
    pos: THREE.Vector3,
    radius: number,
    emberColor: string,
    kind: 'scorch' | 'frost' | 'crater' | 'arcane',
    durationSec = 16
  ) {
    if (this.qualityTier === 'low') return;
    // Cap active aftermath decals to keep draw calls tight
    while (this.aftermathDecals.length >= 14) {
      const oldest = this.aftermathDecals.shift()!;
      this.rootGroup.remove(oldest.mesh);
      oldest.mesh.geometry.dispose();
      oldest.mat.dispose();
    }
    const geo = new THREE.PlaneGeometry(radius * 2.2, radius * 2.2);
    geo.rotateX(-Math.PI / 2);
    const mat = createAftermathDecalMaterial(emberColor, kind);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 0.035 + this.aftermathDecals.length * 0.001, pos.z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    this.rootGroup.add(mesh);
    this.aftermathDecals.push({ mesh, mat, elapsed: 0, durationSec });
  }

  /**
   * Spawns a crisp world-space 3D floating combat popup (e.g. "-14", "CRIT! -28", "MISS", "+12 HP").
   */
  public spawnCombatText(
    worldPos: THREE.Vector3,
    text: string,
    options?: { color?: string; isCrit?: boolean; isHeal?: boolean; isMiss?: boolean }
  ) {
    if (typeof document === 'undefined' || !text) return;
    const isCrit = Boolean(options?.isCrit);
    const isHeal = Boolean(options?.isHeal);
    const isMiss = Boolean(options?.isMiss);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fontSize = isCrit ? 76 : isMiss ? 54 : 66;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const fill =
        options?.color ||
        (isCrit ? '#fde047' : isHeal ? '#4ade80' : isMiss ? '#cbd5e1' : '#fb923c');

      ctx.lineJoin = 'round';
      ctx.lineWidth = isCrit ? 14 : 11;
      ctx.strokeStyle = 'rgba(9, 9, 11, 0.92)';
      ctx.strokeText(text, canvas.width / 2, canvas.height / 2);

      if (isCrit) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = fill;
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 999;
    sprite.position.set(
      worldPos.x + (Math.random() - 0.5) * 0.28,
      worldPos.y + 1.35,
      worldPos.z + (Math.random() - 0.5) * 0.28
    );

    const baseScaleX = isCrit ? 2.15 : isMiss ? 1.45 : 1.7;
    const baseScaleY = baseScaleX * (canvas.height / canvas.width);
    sprite.scale.set(baseScaleX * 0.4, baseScaleY * 0.4, 1);

    this.rootGroup.add(sprite);
    this.floatingTexts.push({
      sprite,
      mat,
      tex,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.65, isCrit ? 2.3 : 1.75, (Math.random() - 0.5) * 0.65),
      baseScaleX,
      baseScaleY,
      elapsed: 0,
      durationSec: isCrit ? 1.45 : 1.15,
    });
  }

  private emitImpactFeedback(
    worldPos: THREE.Vector3,
    origin: THREE.Vector3,
    intensity: number,
    isCrit: boolean,
    pulseStrength: number,
    fovPunchDeg: number
  ) {
    const dir = new THREE.Vector3().subVectors(worldPos, origin);
    if (dir.lengthSq() < 1e-4) dir.set(0, 1, 0);
    else dir.normalize();

    if (intensity > 0) {
      this.triggerCameraShake(isCrit ? intensity * 1.35 : intensity, isCrit ? 0.42 : 0.3);
    }
    if (this.onImpactCallback) {
      this.onImpactCallback({
        worldPos: worldPos.clone(),
        direction: dir,
        intensity: isCrit ? intensity * 1.35 : intensity,
        pulseStrength: isCrit ? Math.max(0.85, pulseStrength * 1.35) : pulseStrength,
        fovPunchDeg: isCrit ? Math.max(3.2, fovPunchDeg * 1.35) : fovPunchDeg,
        isCrit,
      });
    }
  }

  public play(req: PlayVfxRequest) {
    if (this.active.has(req.id)) {
      this.removeEffect(req.id);
    }

    const { recipe } = req;
    const budget = QUALITY_BUDGETS[this.qualityTier];
    const outcome: CombatHitOutcome = req.outcome ?? 'hit';
    const isCrit = outcome === 'crit';
    const isMiss = outcome === 'miss';
    const isBlock = outcome === 'block';

    const group = new THREE.Group();
    group.userData = {
      effectId: req.id,
      pixelX: req.pixelX,
      pixelY: req.pixelY,
    };

    const sizeSq = Math.max(0.65, (req.sizeFt || recipe.defaultSizeFt || 10) / 5);
    const durationSec = Math.max(0.35, (recipe.durationMs || 1400) / 1000);
    const isPersistent = req.isPersistent ?? Boolean(recipe.isPersistent);
    const baseOpacity = req.opacity ?? 0.95;
    const coreColor = recipe.coreColor || '#ffffff';
    const particleCount = Math.max(8, Math.round((recipe.particleCount || 80) * budget.particleScale * (isCrit ? 1.35 : 1.0)));

    const particles: UpdatableParticleSystem[] = [];
    let light: THREE.PointLight | undefined;
    const lightBaseIntensity = recipe.lightIntensity ?? 0;
    let lightFadeMode: 'normal' | 'impact_spike' = 'normal';
    let impactSpikeAt = 0;

    const tryAddLight = (pos: THREE.Vector3, color: string, intensity: number, distance: number) => {
      if (intensity <= 0 || this.activeLightCount >= budget.maxDynamicLights) return undefined;
      const pl = new THREE.PointLight(new THREE.Color(color), intensity, distance, 1.6);
      pl.position.copy(pos);
      group.add(pl);
      this.activeLightCount++;
      return pl;
    };

    // Determine whether this archetype defers impact SFX/shake until projectile/blade lands
    const isBespokeExplosionVariant =
      recipe.variant === 'icicle_barrage' ||
      recipe.variant === 'sunburst_rays' ||
      recipe.variant === 'void_tentacles';
    const defersImpactCue =
      recipe.archetype === 'homing_projectile' ||
      recipe.archetype === 'slash_ribbon' ||
      (recipe.archetype === 'volumetric_explosion' &&
        !isBespokeExplosionVariant &&
        req.origin.distanceTo(req.target) > 0.7);

    if (!defersImpactCue) {
      if (this.enableSandboxAudio && recipe.soundCue) {
        playSandboxVfxSound(recipe.soundCue);
      }
      if (!isMiss && recipe.shakeIntensity && recipe.shakeIntensity > 0) {
        this.emitImpactFeedback(
          req.target,
          req.origin,
          recipe.shakeIntensity,
          isCrit,
          recipe.shakeIntensity >= 0.2 ? 0.72 : 0.35,
          recipe.shakeIntensity >= 0.2 ? 2.8 : 1.4
        );
      }
    }

    // Trigger procedural mini choreography
    if (req.casterMini && recipe.casterAnim && recipe.casterAnim !== 'none') {
      this.miniAnimator.triggerCaster(req.casterMini, recipe.casterAnim, req.target, recipe.primaryColor);
    }

    const triggerTargetReaction = (delaySec: number) => {
      if (!req.targetMini || !recipe.targetRecoil) return;
      this.miniAnimator.triggerTargetOutcome(
        req.targetMini,
        req.origin,
        outcome,
        recipe.primaryColor,
        delaySec
      );
    };

    let floatingTextFired = false;
    const fireFloatingText = () => {
      if (floatingTextFired || !req.floatingText) return;
      floatingTextFired = true;
      this.spawnCombatText(req.target, req.floatingText, {
        color: req.floatingColor,
        isCrit,
        isHeal: recipe.archetype === 'rising_heal_aura',
        isMiss,
      });
    };

    // Caster anticipation ground sigil helper for major spells
    const attachCasterSigil = (windupSec: number) => {
      if (this.qualityTier === 'low' || isPersistent) return null;
      const sigilGeo = new THREE.PlaneGeometry(1.75, 1.75);
      sigilGeo.rotateX(-Math.PI / 2);
      const sigilMat = createCastingSigilMaterial(recipe.primaryColor, coreColor);
      const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
      sigilMesh.position.set(req.origin.x, req.origin.y + 0.05, req.origin.z);
      group.add(sigilMesh);

      // Subtle inward arcane intake motes at caster
      const intake = new ParticleBurst3D({
        origin: req.origin.clone().add(new THREE.Vector3(0, 0.35, 0)),
        count: Math.max(6, Math.round(particleCount * 0.2)),
        mode: 'implode',
        shape: 'rune',
        colorStart: recipe.primaryColor,
        colorEnd: coreColor,
        spreadRadius: 0.95,
        height: 0.9,
        size: 0.24,
        durationSec: Math.max(0.25, windupSec * 1.1),
      });
      particles.push(intake);
      group.add(intake.object3D);

      return (elapsed: number) => {
        const sp = Math.min(1, elapsed / Math.max(0.15, windupSec));
        sigilMat.uniforms.uTime.value = elapsed;
        sigilMat.uniforms.uProgress.value = sp;
        sigilMat.uniforms.uOpacity.value = baseOpacity * (sp < 1 ? 0.9 : 0);
        sigilMesh.visible = sp < 1;
      };
    };

    let videoUrlUsed: string | undefined;
    let disposeExtra: (() => void) | undefined;
    let updateFn: (dt: number, elapsed: number, progress: number) => void = () => {};

    const attachHybridGroundDecal = (pos: THREE.Vector3, radius: number, url?: string, spinSpeed = 0.35) => {
      const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
      geo.rotateX(-Math.PI / 2);
      const fallbackTex = getProceduralRuneTexture(recipe.primaryColor, recipe.secondaryColor);
      let matTex: THREE.Texture = fallbackTex;
      let handle: ReturnType<typeof videoDecalPool.acquire> | null = null;

      if (url) {
        videoUrlUsed = url;
        handle = videoDecalPool.acquire(url);
        if (handle.isReady() && handle.texture) {
          matTex = handle.texture;
        }
      }

      const mat = new THREE.MeshBasicMaterial({
        map: matTex,
        color: url ? 0xffffff : new THREE.Color(recipe.primaryColor),
        transparent: true,
        opacity: baseOpacity * 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x, pos.y + 0.05, pos.z);
      group.add(mesh);

      return (dt: number, fade: number) => {
        if (handle && handle.isReady() && handle.texture && mat.map !== handle.texture) {
          mat.map = handle.texture;
          mat.color.setHex(0xffffff);
          mat.needsUpdate = true;
        }
        mesh.rotation.y += dt * spinSpeed;
        mat.opacity = baseOpacity * 0.88 * fade;
      };
    };

    // =========================================================================
    // BESPOKE SPELL BUILDERS (18 ICONIC CUSTOM 3D SPELL ANIMATIONS)
    // =========================================================================
    const bespoke = tryBuildBespokeSpell3D({
      recipe,
      origin: req.origin,
      target: req.target,
      sizeSq,
      durationSec,
      isPersistent,
      baseOpacity,
      coreColor,
      particleCount,
      qualityTier: this.qualityTier,
      group,
      particles,
      videoUrl: req.videoUrlOverride || recipe.videoUrl,
      tryAddLight,
      attachHybridGroundDecal,
      attachCasterSigil,
      spawnAftermathDecal: (pos, r, col, kind, dur) => this.spawnAftermathDecal(pos, r, col, kind, dur),
      triggerTargetReaction,
      fireFloatingText,
    });

    if (bespoke) {
      light = bespoke.light;
      updateFn = bespoke.updateFn;
      disposeExtra = bespoke.disposeExtra;
    } else
    // =========================================================================
    // ARCHETYPE BUILDERS (ALL 12 UPGRADED 3D ARCHETYPES)
    // =========================================================================
    switch (recipe.archetype) {
      case 'volumetric_explosion': {
        const radius = Math.max(0.9, sizeSq * 0.55);
        const center = req.target.clone().add(new THREE.Vector3(0, radius * 0.42, 0));
        const isIce = recipe.variant === 'ice_crystal';
        const isVoidTendrils = recipe.variant === 'void_tentacles';
        const isHarmonic =
          !isIce &&
          !isVoidTendrils &&
          (recipe.soundCue === 'thunder_boom' ||
            recipe.soundCue === 'psychic_wave' ||
            recipe.id === 'toll_the_dead');
        const hasTravel = !isVoidTendrils && !isHarmonic && req.origin.distanceTo(req.target) > 0.7;
        const travelFrac = hasTravel ? 0.22 : 0.0;
        const multiCount = Math.max(1, Math.min(4, recipe.multiCount || 1));

        const updateSigil = attachCasterSigil(Math.max(0.28, durationSec * 0.26));

        // Optional streaking Fireball / orb bead flying from caster to target before detonation
        let beadGroup: THREE.Group | null = null;
        let beadCurve: THREE.QuadraticBezierCurve3 | null = null;
        let beadTrail: DynamicRibbonTrail | null = null;
        if (hasTravel) {
          const bStart = req.origin.clone().add(new THREE.Vector3(0, 0.85, 0));
          const bMid = new THREE.Vector3()
            .lerpVectors(bStart, center, 0.5)
            .add(new THREE.Vector3(0, 0.75, 0));
          beadCurve = new THREE.QuadraticBezierCurve3(bStart, bMid, center);
          beadGroup = new THREE.Group();
          const beadCore = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 10, 10),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor).multiplyScalar(2.4) })
          );
          const beadHalo = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 10, 10),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.5),
              transparent: true,
              opacity: 0.65,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          beadGroup.add(beadCore, beadHalo);
          beadGroup.position.copy(bStart);
          group.add(beadGroup);

          beadTrail = createDynamicRibbonTrail(coreColor, recipe.primaryColor, 0.16, 12);
          group.add(beadTrail.group);
        }

        // Branch A: Sonic / Psychic / Toll-the-Dead Harmonic Concentric Wave Rings
        const harmonicRings: Array<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial; delay: number }> = [];
        // Branch B: Arms of Hadar Writhing 3D Void Tendrils
        const tendrils: Array<{ mesh: THREE.Mesh; baseYaw: number; phase: number }> = [];
        // Branch C: Standard + Multi-Detonation (Fire Storm) Volumetric Spheres
        const blastSpheres: Array<{
          mesh: THREE.Mesh;
          mat: THREE.ShaderMaterial;
          delay: number;
          offset: THREE.Vector3;
        }> = [];

        if (isHarmonic) {
          for (let i = 0; i < 3; i++) {
            const rGeo = new THREE.PlaneGeometry(radius * 3.4, radius * 3.4);
            rGeo.rotateX(-Math.PI / 2);
            const rMat = createShockwaveRingMaterial(
              i === 1 ? recipe.secondaryColor : recipe.primaryColor,
              coreColor
            );
            const rMesh = new THREE.Mesh(rGeo, rMat);
            rMesh.position.set(req.target.x, req.target.y + 0.12 + i * 0.36, req.target.z);
            group.add(rMesh);
            harmonicRings.push({ mesh: rMesh, mat: rMat, delay: i * 0.14 });
          }
          // Translucent vertical sonic shell dome
          const domeMat = createFresnelDomeMaterial(recipe.primaryColor, recipe.secondaryColor, { hexGrid: false });
          const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.9, 24, 16), domeMat);
          domeMesh.position.copy(center);
          group.add(domeMesh);
          blastSpheres.push({ mesh: domeMesh, mat: domeMat, delay: 0, offset: new THREE.Vector3() });
        } else if (isVoidTendrils) {
          const tendrilMat = new THREE.MeshStandardMaterial({
            color: '#1e1b4b',
            emissive: new THREE.Color(recipe.primaryColor),
            emissiveIntensity: 1.15,
            roughness: 0.35,
            metalness: 0.2,
            transparent: true,
            opacity: 0.92,
          });
          const tendrilCount = 8;
          for (let i = 0; i < tendrilCount; i++) {
            const yaw = (i / tendrilCount) * Math.PI * 2;
            const tGeo = buildVoidTendrilGeometry(radius * 1.15, 0.38, 0.085);
            const tMesh = new THREE.Mesh(tGeo, tendrilMat);
            tMesh.position.set(req.target.x, req.target.y + 0.15, req.target.z);
            tMesh.rotation.y = yaw;
            group.add(tMesh);
            tendrils.push({ mesh: tMesh, baseYaw: yaw, phase: i * 0.8 });
          }
        } else {
          for (let i = 0; i < multiCount; i++) {
            const off =
              i === 0
                ? new THREE.Vector3()
                : new THREE.Vector3(
                    Math.cos((i / (multiCount - 1)) * Math.PI * 2 + 0.6) * radius * 0.68,
                    0,
                    Math.sin((i / (multiCount - 1)) * Math.PI * 2 + 0.6) * radius * 0.68
                  );
            const sGeo = new THREE.IcosahedronGeometry(radius * (i === 0 ? 1 : 0.78), 4);
            const sMat = createExplosionMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
            const sMesh = new THREE.Mesh(sGeo, sMat);
            sMesh.position.copy(center).add(off);
            sMesh.visible = !hasTravel && i === 0;
            group.add(sMesh);
            blastSpheres.push({ mesh: sMesh, mat: sMat, delay: i * 0.14, offset: off });
          }
        }

        // Dark billowing smoke & soot dome rising behind/after the fire core (NormalBlending)
        let smokeMesh: THREE.Mesh | null = null;
        let smokeMat: THREE.ShaderMaterial | null = null;
        if (!isIce && !isHarmonic && !isVoidTendrils && this.qualityTier !== 'low') {
          smokeMat = createSmokePlumeMaterial('#1a1716', recipe.primaryColor);
          smokeMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.92, 3), smokeMat);
          smokeMesh.position.copy(center);
          smokeMesh.visible = !hasTravel;
          group.add(smokeMesh);
        }

        // Ground shockwave ring
        const shockGeo = new THREE.PlaneGeometry(radius * 3.2, radius * 3.2);
        shockGeo.rotateX(-Math.PI / 2);
        const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
        const shockMesh = new THREE.Mesh(shockGeo, shockMat);
        shockMesh.position.set(req.target.x, req.target.y + 0.07, req.target.z);
        shockMesh.visible = !hasTravel;
        group.add(shockMesh);

        const updateDecal = recipe.videoUrl || req.videoUrlOverride
          ? attachHybridGroundDecal(req.target, radius * 1.15, req.videoUrlOverride || recipe.videoUrl, 0.25)
          : null;

        light = tryAddLight(
          hasTravel ? req.origin.clone().add(new THREE.Vector3(0, 0.9, 0)) : center,
          recipe.primaryColor,
          lightBaseIntensity,
          radius * 5.8
        );
        if (hasTravel) {
          lightFadeMode = 'impact_spike';
          impactSpikeAt = travelFrac;
        }

        let detonated = false;
        const detonate = () => {
          if (detonated) return;
          detonated = true;
          if (beadGroup) beadGroup.visible = false;
          if (beadTrail) beadTrail.group.visible = false;
          if (blastSpheres[0]) blastSpheres[0].mesh.visible = true;
          if (smokeMesh) smokeMesh.visible = true;
          shockMesh.visible = true;
          if (light) light.position.copy(center);

          if (hasTravel) {
            if (this.enableSandboxAudio && recipe.soundCue) {
              playSandboxVfxSound(recipe.soundCue);
            }
            if (!isMiss) {
              this.emitImpactFeedback(
                req.target,
                req.origin,
                recipe.shakeIntensity || 0.26,
                isCrit,
                0.82,
                3.2
              );
            }
          }

          triggerTargetReaction(0);
          fireFloatingText();
          if (isCrit) this.miniAnimator.triggerHitstop(0.055);

          // Velocity-stretched 3D spark streaks
          if (!isIce && !isVoidTendrils && this.qualityTier !== 'low') {
            const streaks = new SparkStreakBurst3D({
              origin: center.clone(),
              count: Math.max(12, Math.round(particleCount * 0.45)),
              colorStart: coreColor,
              colorEnd: recipe.primaryColor,
              speed: radius * 3.8,
              spreadRadius: radius * 0.45,
              lengthScale: 0.09,
              thickness: 0.032,
              durationSec: durationSec * 0.85,
            });
            particles.push(streaks);
            group.add(streaks.object3D);
          }

          // Primary elemental embers, shards, harmonic runes, or imploding void motes
          const burst = new ParticleBurst3D({
            origin: req.target.clone().add(new THREE.Vector3(0, 0.22, 0)),
            count: Math.round(particleCount * 0.75),
            mode: isIce ? 'fall' : isVoidTendrils ? 'implode' : 'burst',
            shape: isIce ? 'shard' : isHarmonic || isVoidTendrils ? 'rune' : 'spark',
            colorStart: coreColor,
            colorEnd: recipe.secondaryColor,
            speed: radius * 2.5,
            spreadRadius: radius * 0.9,
            height: radius * 1.85,
            size: isIce ? 0.44 : 0.36,
            durationSec: durationSec * 0.95,
          });
          particles.push(burst);
          group.add(burst.object3D);

          // Normal-blended rising dark smoke puffs for fire/destructive explosions
          if (!isIce && !isHarmonic && !isVoidTendrils && this.qualityTier !== 'low') {
            const smokePuffs = new ParticleBurst3D({
              origin: req.target.clone().add(new THREE.Vector3(0, 0.3, 0)),
              count: Math.max(10, Math.round(particleCount * 0.32)),
              mode: 'rise',
              shape: 'smoke',
              blending: 'normal',
              sizeOverLife: 'expand',
              colorStart: '#292524',
              colorEnd: '#0c0a09',
              speed: 1.4,
              spreadRadius: radius * 0.85,
              height: radius * 2.2,
              size: radius * 0.78,
              durationSec: durationSec * 1.45,
            });
            particles.push(smokePuffs);
            group.add(smokePuffs.object3D);
          }

          // Persistent fading scorch, frost rime, or arcane aftermath on the dungeon floor
          this.spawnAftermathDecal(
            req.target,
            radius * 0.95,
            recipe.primaryColor,
            isIce ? 'frost' : isHarmonic || isVoidTendrils ? 'arcane' : 'scorch',
            16
          );
        };

        if (!hasTravel) {
          detonate();
        }

        updateFn = (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          if (hasTravel && p < travelFrac && beadGroup && beadCurve && beadTrail) {
            const bt = THREE.MathUtils.clamp(p / travelFrac, 0, 1);
            const bPos = beadCurve.getPoint(bt);
            beadGroup.position.copy(bPos);
            beadTrail.updateFromCurve(beadCurve, bt, 0.32, elapsed);
            if (light) light.position.copy(bPos);
            return;
          }
          if (!detonated) detonate();

          const localP = hasTravel ? THREE.MathUtils.clamp((p - travelFrac) / (1 - travelFrac), 0, 1) : p;

          if (isHarmonic) {
            for (const hr of harmonicRings) {
              const rp = THREE.MathUtils.clamp((localP - hr.delay) / Math.max(0.25, 1 - hr.delay), 0, 1);
              hr.mesh.visible = localP >= hr.delay && rp < 1;
              hr.mat.uniforms.uProgress.value = rp;
              hr.mat.uniforms.uOpacity.value = baseOpacity * (1 - rp * 0.4);
            }
            if (blastSpheres[0]) {
              const dome = blastSpheres[0];
              dome.mesh.scale.setScalar(0.25 + Math.pow(localP, 0.55) * 1.15);
              dome.mat.uniforms.uTime.value = elapsed;
              dome.mat.uniforms.uOpacity.value = baseOpacity * Math.sin(localP * Math.PI) * 0.85;
            }
          } else if (isVoidTendrils) {
            const extend = Math.sin(Math.min(1, localP * 1.1) * Math.PI);
            for (const td of tendrils) {
              td.mesh.scale.set(0.7 + extend * 0.45, 0.6 + extend * 0.6, Math.max(0.05, extend * 1.15));
              td.mesh.rotation.y = td.baseYaw + Math.sin(elapsed * 5.0 + td.phase) * 0.25;
              td.mesh.rotation.x = Math.cos(elapsed * 4.2 + td.phase) * 0.14;
            }
          } else {
            for (const bs of blastSpheres) {
              const sp = THREE.MathUtils.clamp((localP - bs.delay) / Math.max(0.25, 1 - bs.delay), 0, 1);
              bs.mesh.visible = localP >= bs.delay && sp < 1;
              if (!bs.mesh.visible) continue;
              const expand = Math.min(1, Math.pow(sp * 2.7, 0.52));
              bs.mesh.scale.setScalar(0.18 + expand * 0.95);
              bs.mesh.rotation.y += dt * 0.95;
              bs.mat.uniforms.uTime.value = elapsed;
              bs.mat.uniforms.uProgress.value = sp;
              bs.mat.uniforms.uOpacity.value = baseOpacity * (1.0 - Math.pow(sp, 2.2));
            }
          }

          if (smokeMesh && smokeMat) {
            smokeMesh.scale.setScalar(0.32 + Math.pow(localP, 0.65) * 1.18);
            smokeMesh.position.y = center.y + localP * radius * 0.75;
            smokeMesh.rotation.y -= dt * 0.45;
            smokeMat.uniforms.uTime.value = elapsed;
            smokeMat.uniforms.uProgress.value = localP;
            smokeMat.uniforms.uOpacity.value = baseOpacity * 0.72 * Math.sin(Math.min(1, localP * 1.2) * Math.PI);
          }

          shockMat.uniforms.uProgress.value = Math.min(1, localP * 1.4);
          shockMat.uniforms.uOpacity.value = baseOpacity;
          updateDecal?.(dt, 1.0 - localP);
        };
        break;
      }

      case 'energy_beam': {
        const start = req.origin.clone().add(new THREE.Vector3(0, 0.85, 0));
        const end = req.target.clone().add(new THREE.Vector3(0, 0.72, 0));
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = Math.max(0.5, dir.length());
        const beamCount = Math.max(1, Math.min(4, recipe.multiCount || 1));
        const sideAxis = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

        const updateSigil = attachCasterSigil(0.28);
        triggerTargetReaction(0.08);
        fireFloatingText();

        const beams: Array<{ beamGroup: THREE.Group; mat: THREE.ShaderMaterial; delay: number }> = [];
        for (let b = 0; b < beamCount; b++) {
          const spreadIdx = beamCount === 1 ? 0 : (b / (beamCount - 1) - 0.5) * 2;
          const bStart = start.clone().addScaledVector(sideAxis, spreadIdx * 0.18);
          const bEnd = end.clone().addScaledVector(sideAxis, spreadIdx * 0.14).add(new THREE.Vector3(0, (b % 2) * 0.12, 0));
          const bDir = new THREE.Vector3().subVectors(bEnd, bStart);
          const bLen = Math.max(0.5, bDir.length());
          const bMid = new THREE.Vector3().addVectors(bStart, bEnd).multiplyScalar(0.5);
          const bQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bDir.clone().normalize());

          const beamMat = createEnergyBeamMaterial(coreColor, recipe.primaryColor);
          const beamGroup = new THREE.Group();
          beamGroup.position.copy(bMid);
          beamGroup.quaternion.copy(bQuat);

          const ribGeo = new THREE.PlaneGeometry(beamCount > 1 ? 0.5 : 0.68, bLen);
          const rib1 = new THREE.Mesh(ribGeo, beamMat);
          const rib2 = new THREE.Mesh(ribGeo, beamMat);
          rib2.rotation.y = Math.PI / 2;
          const coreCyl = new THREE.Mesh(
            new THREE.CylinderGeometry(beamCount > 1 ? 0.08 : 0.11, beamCount > 1 ? 0.1 : 0.14, bLen, 10, 1, true),
            beamMat
          );
          beamGroup.add(rib1, rib2, coreCyl);
          group.add(beamGroup);
          beams.push({ beamGroup, mat: beamMat, delay: b * 0.14 });
        }

        // 3-Axis volumetric impact star-flash at target
        const impactStar = createVolumetricImpactFlash(1.6, recipe.primaryColor, coreColor);
        impactStar.group.position.copy(end);
        group.add(impactStar.group);

        const impactBurst = new ParticleBurst3D({
          origin: end.clone(),
          count: Math.round(particleCount * 0.7),
          mode: 'burst',
          shape: 'spark',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 3.6,
          spreadRadius: 0.4,
          size: 0.34,
          durationSec: durationSec * 0.9,
        });
        particles.push(impactBurst);
        group.add(impactBurst.object3D);

        if (this.qualityTier !== 'low') {
          const streaks = new SparkStreakBurst3D({
            origin: end.clone(),
            count: Math.max(10, Math.round(particleCount * 0.35)),
            colorStart: coreColor,
            colorEnd: recipe.primaryColor,
            speed: 4.8,
            biasDirection: dir.clone().normalize().negate(),
            durationSec: durationSec * 0.75,
          });
          particles.push(streaks);
          group.add(streaks.object3D);
        }

        light = tryAddLight(end, recipe.primaryColor, lightBaseIntensity, 8.5);

        updateFn = (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          for (const bm of beams) {
            const bp = THREE.MathUtils.clamp((p - bm.delay) / Math.max(0.25, 1 - bm.delay), 0, 1);
            bm.beamGroup.visible = p >= bm.delay && bp < 1;
            if (!bm.beamGroup.visible) continue;
            bm.mat.uniforms.uTime.value = elapsed;
            const pulse = Math.sin(bp * Math.PI);
            bm.mat.uniforms.uOpacity.value = baseOpacity * Math.min(1, pulse * 1.85);
            const thickness = 0.65 + pulse * 0.55;
            bm.beamGroup.scale.set(thickness, 1, thickness);
            bm.beamGroup.rotation.y += dt * 4.5;
          }
          impactStar.mat.uniforms.uProgress.value = Math.min(1, p * 1.35);
          impactStar.mat.uniforms.uOpacity.value = baseOpacity;
          impactStar.group.rotation.y += dt * 3.2;
          impactStar.group.rotation.z += dt * 2.4;
        };
        break;
      }

      case 'procedural_lightning': {
        const isSky = recipe.variant === 'sky_bolt';
        const start = isSky
          ? req.target.clone().add(new THREE.Vector3(0, 7.5, 0))
          : req.origin.clone().add(new THREE.Vector3(0, 0.85, 0));
        const end = req.target.clone().add(new THREE.Vector3(0, 0.6, 0));

        const updateSigil = !isSky ? attachCasterSigil(0.24) : null;
        triggerTargetReaction(0.05);
        fireFloatingText();
        if (isCrit) this.miniAnimator.triggerHitstop(0.05);

        const bolts: LightningBolt3DHandle[] = [];
        const mainBolt = createProceduralLightning3D({
          start,
          end,
          primaryColor: recipe.primaryColor,
          coreColor,
          thickness: isSky ? 0.08 : 0.055,
          forkCount: recipe.multiCount || 3,
        });
        bolts.push(mainBolt);
        group.add(mainBolt.group);

        if (recipe.variant === 'chain_bolt') {
          for (let i = 0; i < 2; i++) {
            const angle = (i === 0 ? 1 : -1) * 0.9 + (Math.random() - 0.5) * 0.3;
            const chainEnd = end
              .clone()
              .add(new THREE.Vector3(Math.cos(angle) * 2.2, 0.1, Math.sin(angle) * 2.2));
            const subBolt = createProceduralLightning3D({
              start: end,
              end: chainEnd,
              primaryColor: recipe.secondaryColor,
              coreColor,
              thickness: 0.04,
              forkCount: 1,
            });
            bolts.push(subBolt);
            group.add(subBolt.group);
          }
        }

        const shockGeo = new THREE.PlaneGeometry(2.8, 2.8);
        shockGeo.rotateX(-Math.PI / 2);
        const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
        const shockMesh = new THREE.Mesh(shockGeo, shockMat);
        shockMesh.position.set(req.target.x, req.target.y + 0.06, req.target.z);
        group.add(shockMesh);

        if (this.qualityTier !== 'low') {
          const streaks = new SparkStreakBurst3D({
            origin: end.clone(),
            count: Math.max(14, Math.round(particleCount * 0.5)),
            colorStart: coreColor,
            colorEnd: recipe.primaryColor,
            speed: 6.2,
            spreadRadius: 0.35,
            lengthScale: 0.1,
            thickness: 0.026,
            durationSec: durationSec * 0.85,
          });
          particles.push(streaks);
          group.add(streaks.object3D);
        }

        const sparks = new ParticleBurst3D({
          origin: end.clone(),
          count: Math.round(particleCount * 0.65),
          mode: 'burst',
          shape: 'spark',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 4.5,
          spreadRadius: 0.45,
          size: 0.3,
          durationSec: durationSec * 0.9,
        });
        particles.push(sparks);
        group.add(sparks.object3D);

        this.spawnAftermathDecal(req.target, 1.15, recipe.primaryColor, 'crater', 14);
        light = tryAddLight(end, recipe.primaryColor, lightBaseIntensity, 12);

        disposeExtra = () => {
          for (const b of bolts) b.dispose();
        };

        updateFn = (_dt, elapsed, p) => {
          updateSigil?.(elapsed);
          const strobe = 0.65 + 0.35 * Math.sin(elapsed * 55.0);
          const fade = (1.0 - Math.pow(p, 2.0)) * strobe;
          for (const b of bolts) {
            b.jitter(elapsed);
            b.setOpacity(Math.max(0, fade * baseOpacity));
          }
          shockMat.uniforms.uProgress.value = Math.min(1, p * 1.4);
          shockMat.uniforms.uOpacity.value = baseOpacity;
        };
        break;
      }

      case 'vertical_pillar': {
        const radius = Math.max(0.55, sizeSq * 0.42);
        const height = 6.2;
        const updateSigil = attachCasterSigil(0.3);
        triggerTargetReaction(0.1);
        fireFloatingText();

        const pillarMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
        const cylGeo = new THREE.CylinderGeometry(radius * 0.85, radius, height, 24, 1, true);
        const cylMesh = new THREE.Mesh(cylGeo, pillarMat);
        cylMesh.position.set(req.target.x, req.target.y + height * 0.5, req.target.z);
        group.add(cylMesh);

        const innerGeo = new THREE.CylinderGeometry(radius * 0.32, radius * 0.42, height, 16, 1, true);
        const innerMesh = new THREE.Mesh(innerGeo, pillarMat);
        innerMesh.position.copy(cylMesh.position);
        group.add(innerMesh);

        const shockGeo = new THREE.PlaneGeometry(radius * 3.4, radius * 3.4);
        shockGeo.rotateX(-Math.PI / 2);
        const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
        const shockMesh = new THREE.Mesh(shockGeo, shockMat);
        shockMesh.position.set(req.target.x, req.target.y + 0.06, req.target.z);
        group.add(shockMesh);

        const spiral = new ParticleBurst3D({
          origin: req.target.clone(),
          count: particleCount,
          mode: 'spiral',
          shape: 'rune',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 3.2,
          spreadRadius: radius * 1.15,
          height: height * 0.85,
          size: 0.36,
          durationSec: durationSec,
          loop: isPersistent,
        });
        particles.push(spiral);
        group.add(spiral.object3D);

        // Dark rising smoke ring at base for Flame Strike / destructive pillars
        if (!isPersistent && this.qualityTier !== 'low' && (recipe.soundCue === 'fire_explosion' || recipe.shakeIntensity)) {
          const smoke = new ParticleBurst3D({
            origin: req.target.clone().add(new THREE.Vector3(0, 0.25, 0)),
            count: Math.max(8, Math.round(particleCount * 0.28)),
            mode: 'rise',
            shape: 'smoke',
            blending: 'normal',
            sizeOverLife: 'expand',
            colorStart: '#292524',
            colorEnd: '#0c0a09',
            speed: 1.5,
            spreadRadius: radius * 1.1,
            height: 2.8,
            size: radius * 0.72,
            durationSec: durationSec * 1.35,
          });
          particles.push(smoke);
          group.add(smoke.object3D);
          this.spawnAftermathDecal(
            req.target,
            radius * 1.1,
            recipe.primaryColor,
            recipe.soundCue === 'fire_explosion' ? 'scorch' : 'arcane',
            15
          );
        }

        light = tryAddLight(
          req.target.clone().add(new THREE.Vector3(0, 1.4, 0)),
          recipe.primaryColor,
          lightBaseIntensity,
          radius * 7
        );

        updateFn = (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          pillarMat.uniforms.uTime.value = elapsed;
          const fade = isPersistent ? 0.88 + 0.12 * Math.sin(elapsed * 3.0) : Math.sin(p * Math.PI);
          pillarMat.uniforms.uOpacity.value = baseOpacity * Math.min(1, fade * 1.4);
          cylMesh.rotation.y += dt * 1.6;
          innerMesh.rotation.y -= dt * 2.4;
          shockMat.uniforms.uProgress.value = isPersistent ? (elapsed * 0.55) % 1 : Math.min(1, p * 1.3);
          shockMat.uniforms.uOpacity.value = baseOpacity * (isPersistent ? 0.5 : 1.0);
        };
        break;
      }

      case 'volumetric_cone': {
        const length = Math.max(2.2, sizeSq * 0.85);
        const mouthRadius = length * 0.46;
        const start = req.origin.clone().add(new THREE.Vector3(0, 0.7, 0));
        const end = req.target.clone().add(new THREE.Vector3(0, 0.65, 0));
        const dir = new THREE.Vector3().subVectors(end, start);
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        dir.normalize();
        const isIce = recipe.soundCue === 'ice_shatter';

        const updateSigil = attachCasterSigil(0.25);
        triggerTargetReaction(0.12);
        fireFloatingText();

        const coneGeo = new THREE.ConeGeometry(mouthRadius, length, 24, 1, true);
        coneGeo.translate(0, -length * 0.5, 0);
        const coneMat = createVolumetricConeMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
        const coneMesh = new THREE.Mesh(coneGeo, coneMat);
        coneMesh.position.copy(start);
        coneMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
        group.add(coneMesh);

        const spray = new ParticleBurst3D({
          origin: start.clone().addScaledVector(dir, length * 0.45),
          count: particleCount,
          mode: 'burst',
          shape: isIce ? 'shard' : 'spark',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: length * 1.25,
          spreadRadius: mouthRadius * 0.65,
          size: 0.38,
          gravity: -1.2,
          durationSec: durationSec * 0.9,
        });
        particles.push(spray);
        group.add(spray.object3D);

        if (!isIce && this.qualityTier !== 'low') {
          const smoke = new ParticleBurst3D({
            origin: start.clone().addScaledVector(dir, length * 0.55),
            count: Math.max(8, Math.round(particleCount * 0.25)),
            mode: 'rise',
            shape: 'smoke',
            blending: 'normal',
            sizeOverLife: 'expand',
            colorStart: '#292524',
            colorEnd: '#0c0a09',
            speed: 1.1,
            spreadRadius: mouthRadius * 0.6,
            height: 1.8,
            size: 0.65,
            durationSec: durationSec * 1.3,
          });
          particles.push(smoke);
          group.add(smoke.object3D);
        }

        light = tryAddLight(start.clone().addScaledVector(dir, length * 0.5), recipe.primaryColor, lightBaseIntensity, length * 2.5);

        updateFn = (_dt, elapsed, p) => {
          updateSigil?.(elapsed);
          coneMat.uniforms.uTime.value = elapsed;
          coneMat.uniforms.uProgress.value = p;
          coneMat.uniforms.uOpacity.value = baseOpacity * (1.0 - Math.pow(p, 2.2));
        };
        break;
      }

      case 'homing_projectile': {
        const count = Math.max(1, recipe.multiCount || 1);
        const start = req.origin.clone().add(new THREE.Vector3(0, 0.85, 0));
        const end = req.target.clone().add(new THREE.Vector3(0, 0.72, 0));
        const isArrow = recipe.variant === 'arrow';
        const isAxe = recipe.variant === 'axe_spin';

        const projMeshes: Array<{
          mesh: THREE.Object3D;
          curve: THREE.QuadraticBezierCurve3;
          trail: DynamicRibbonTrail;
          delay: number;
        }> = [];
        const forward = new THREE.Vector3().subVectors(end, start);
        const dist = Math.max(0.5, forward.length());
        const side = new THREE.Vector3(-forward.z, 0, forward.x).normalize();

        for (let i = 0; i < count; i++) {
          const spreadIdx = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
          const mid = new THREE.Vector3()
            .lerpVectors(start, end, 0.5)
            .addScaledVector(side, spreadIdx * Math.min(1.6, dist * 0.35))
            .add(new THREE.Vector3(0, 0.55 + Math.abs(spreadIdx) * 0.5 + (isArrow ? 0.35 : 0.2), 0));

          const curve = new THREE.QuadraticBezierCurve3(start.clone(), mid, end.clone());

          let mesh: THREE.Object3D;
          if (isArrow) {
            const arrowGrp = new THREE.Group();
            const shaft = new THREE.Mesh(
              new THREE.CylinderGeometry(0.024, 0.024, 0.78, 6),
              new THREE.MeshBasicMaterial({ color: recipe.primaryColor })
            );
            shaft.rotation.x = Math.PI / 2;
            const tip = new THREE.Mesh(
              new THREE.ConeGeometry(0.068, 0.2, 6),
              new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor).multiplyScalar(1.8) })
            );
            tip.rotation.x = Math.PI / 2;
            tip.position.z = 0.44;
            arrowGrp.add(shaft, tip);
            mesh = arrowGrp;
          } else if (isAxe) {
            mesh = buildSculptedBattleaxe(recipe.primaryColor, recipe.secondaryColor);
          } else {
            const orbGrp = new THREE.Group();
            const core = new THREE.Mesh(
              new THREE.SphereGeometry(0.13, 12, 12),
              new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor).multiplyScalar(2.1) })
            );
            const glow = new THREE.Mesh(
              new THREE.SphereGeometry(0.26, 12, 12),
              new THREE.MeshBasicMaterial({
                color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.4),
                transparent: true,
                opacity: 0.58,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              })
            );
            orbGrp.add(core, glow);
            mesh = orbGrp;
          }

          const trail = createDynamicRibbonTrail(
            coreColor,
            recipe.primaryColor,
            isArrow ? 0.075 : isAxe ? 0.14 : 0.12,
            12
          );
          group.add(trail.group);

          mesh.position.copy(start);
          group.add(mesh);
          projMeshes.push({ mesh, curve, trail, delay: i * 0.08 });
        }

        // Muzzle / release ring flash at caster origin
        const muzzleMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
        const muzzleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), muzzleMat);
        muzzleMesh.position.copy(start);
        muzzleMesh.lookAt(end);
        group.add(muzzleMesh);

        // Impact shockwave & 3-axis volumetric flash spawned at destination when projectile arrives
        const impactShockGeo = new THREE.PlaneGeometry(1.75, 1.75);
        impactShockGeo.rotateX(-Math.PI / 2);
        const impactShockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
        const impactShock = new THREE.Mesh(impactShockGeo, impactShockMat);
        impactShock.position.set(req.target.x, req.target.y + 0.07, req.target.z);
        impactShock.visible = false;
        group.add(impactShock);

        const impactStar = createVolumetricImpactFlash(
          isCrit ? 2.0 : 1.5,
          isBlock ? '#fde68a' : recipe.primaryColor,
          coreColor
        );
        impactStar.group.position.copy(end);
        impactStar.group.visible = false;
        group.add(impactStar.group);

        // Play launch whoosh immediately for arrows/axes, defer heavy boom to impact
        if (this.enableSandboxAudio && (isArrow || isAxe) && recipe.soundCue) {
          playSandboxVfxSound(recipe.soundCue);
        }

        const travelEnd = 0.6;
        triggerTargetReaction(durationSec * travelEnd * 0.92);

        let impactSpawned = false;
        light = tryAddLight(start, recipe.primaryColor, lightBaseIntensity, 7.5);
        lightFadeMode = 'impact_spike';
        impactSpikeAt = travelEnd * 0.92;

        updateFn = (dt, elapsed, p) => {
          const muzP = Math.min(1, p * 4.0);
          muzzleMesh.visible = muzP < 1;
          muzzleMat.uniforms.uProgress.value = muzP;
          muzzleMat.uniforms.uOpacity.value = baseOpacity * (1 - muzP);

          for (const pm of projMeshes) {
            const localT = THREE.MathUtils.clamp((p - pm.delay) / (travelEnd - pm.delay), 0, 1);
            if (localT >= 1) {
              pm.mesh.visible = false;
              pm.trail.group.visible = false;
              continue;
            }
            const activeProj = p >= pm.delay;
            pm.mesh.visible = activeProj;
            pm.trail.group.visible = activeProj;
            if (!activeProj) continue;

            const pos = pm.curve.getPoint(localT);
            const tangent = pm.curve.getTangent(localT);
            pm.mesh.position.copy(pos);
            pm.trail.updateFromCurve(pm.curve, localT, isArrow ? 0.24 : 0.34, elapsed);
            if (isAxe) {
              pm.mesh.rotation.x += dt * 18;
            } else {
              pm.mesh.lookAt(pos.clone().add(tangent));
            }
            if (light && pm === projMeshes[0]) {
              light.position.copy(pos);
            }
          }

          if (p >= travelEnd * 0.92 && !impactSpawned) {
            impactSpawned = true;
            fireFloatingText();
            if (light) light.position.copy(end);

            if (this.enableSandboxAudio && recipe.soundCue && !isArrow && !isAxe) {
              playSandboxVfxSound(recipe.soundCue);
            }

            if (!isMiss) {
              impactShock.visible = true;
              impactStar.group.visible = true;
              if (isCrit) this.miniAnimator.triggerHitstop(0.05);
              this.emitImpactFeedback(
                req.target,
                req.origin,
                recipe.shakeIntensity || (isCrit ? 0.22 : 0.08),
                isCrit,
                isCrit ? 0.72 : 0.32,
                isCrit ? 2.6 : 1.1
              );

              if (this.qualityTier !== 'low') {
                const streaks = new SparkStreakBurst3D({
                  origin: end.clone(),
                  count: Math.max(10, Math.round(particleCount * 0.4)),
                  colorStart: coreColor,
                  colorEnd: isBlock ? '#fde68a' : recipe.primaryColor,
                  speed: isCrit ? 5.6 : 4.2,
                  biasDirection: forward.clone().normalize().negate(),
                  durationSec: durationSec * 0.55,
                });
                particles.push(streaks);
                group.add(streaks.object3D);
              }

              const burst = new ParticleBurst3D({
                origin: end.clone(),
                count: Math.round(particleCount * 0.65),
                mode: 'burst',
                shape: 'spark',
                colorStart: coreColor,
                colorEnd: isBlock ? '#fde68a' : recipe.primaryColor,
                speed: 3.4,
                spreadRadius: 0.3,
                size: 0.3,
                durationSec: durationSec * 0.55,
              });
              particles.push(burst);
              group.add(burst.object3D);
            }
          }

          if (impactSpawned && !isMiss) {
            const impP = THREE.MathUtils.clamp((p - travelEnd * 0.92) / (1 - travelEnd * 0.92), 0, 1);
            impactShockMat.uniforms.uProgress.value = impP;
            impactShockMat.uniforms.uOpacity.value = baseOpacity;
            impactStar.mat.uniforms.uProgress.value = Math.min(1, impP * 2.1);
            impactStar.mat.uniforms.uOpacity.value = baseOpacity;
            impactStar.group.rotation.y += dt * 4.0;
            impactStar.group.rotation.z += dt * 3.0;
          }
        };
        break;
      }

      case 'fresnel_dome': {
        const radius = Math.max(0.75, sizeSq * 0.55);
        const isVoid = recipe.variant === 'void_tentacles';
        const isDarkness = recipe.variant === 'darkness_dome';
        const isHex = recipe.variant === 'hex_barrier';
        const isIce = recipe.variant === 'ice_crystal';

        const domeGeo = isIce
          ? new THREE.IcosahedronGeometry(radius, 1)
          : new THREE.SphereGeometry(radius, 28, 20);
        const domeMat = createFresnelDomeMaterial(recipe.primaryColor, recipe.secondaryColor, {
          hexGrid: isHex,
          isVoid,
          isDarkness,
        });
        const domeMesh = new THREE.Mesh(domeGeo, domeMat);
        domeMesh.position.set(req.target.x, req.target.y + Math.min(radius * 0.72, 1.05), req.target.z);
        group.add(domeMesh);

        const updateDecal = recipe.videoUrl || req.videoUrlOverride
          ? attachHybridGroundDecal(req.target, radius * 1.08, req.videoUrlOverride || recipe.videoUrl, isVoid ? -0.45 : 0.25)
          : null;

        const emitter = new ParticleBurst3D({
          origin: req.target.clone(),
          count: particleCount,
          mode: isVoid ? 'implode' : 'orbit',
          shape: isIce ? 'shard' : 'rune',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 1.8,
          spreadRadius: radius * 0.95,
          height: radius * 1.2,
          size: 0.28,
          durationSec: durationSec,
          loop: isPersistent,
        });
        particles.push(emitter);
        group.add(emitter.object3D);

        light = tryAddLight(domeMesh.position, recipe.primaryColor, lightBaseIntensity, radius * 4.5);

        updateFn = (dt, elapsed, p) => {
          domeMat.uniforms.uTime.value = elapsed;
          const intro = Math.min(1, elapsed * 3.5);
          const fade = isPersistent ? intro : intro * (1.0 - Math.pow(p, 2.4));
          domeMat.uniforms.uOpacity.value = baseOpacity * fade;
          domeMesh.scale.setScalar(0.7 + 0.3 * intro);
          domeMesh.rotation.y += dt * (isVoid ? -0.75 : 0.45);
          updateDecal?.(dt, fade);
        };
        break;
      }

      case 'slash_ribbon': {
        const count = Math.max(1, recipe.multiCount || 1);
        const center = req.target.clone().add(new THREE.Vector3(0, 0.72, 0));
        const dir = new THREE.Vector3().subVectors(req.target, req.origin);
        const yaw = dir.lengthSq() > 0.01 ? Math.atan2(dir.x, dir.z) : 0;
        const radius = Math.max(0.85, sizeSq * 0.58);

        const ribbons: Array<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial; delay: number }> = [];
        for (let i = 0; i < count; i++) {
          const arcAngle = recipe.variant === 'triple_claw' ? Math.PI * 0.74 : Math.PI * 0.95;
          const width = recipe.variant === 'triple_claw' ? 0.18 : 0.42;
          const geo = buildCurvedSlashGeometry(radius, arcAngle, width, 28);
          const mat = createSlashRibbonMaterial(recipe.primaryColor, coreColor);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.copy(center);
          mesh.rotation.y = yaw;
          if (recipe.variant === 'cross_slash') {
            mesh.rotation.z = i === 0 ? 0.58 : -0.58;
          } else if (recipe.variant === 'triple_claw') {
            mesh.rotation.z = 0.42;
            mesh.position.y += (i - 1) * 0.22;
          } else {
            mesh.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.34;
          }
          group.add(mesh);
          ribbons.push({ mesh, mat, delay: recipe.variant === 'triple_claw' ? i * 0.04 : i * 0.16 });
        }

        // 3-Axis volumetric star-flash at contact point
        const contactStar = createVolumetricImpactFlash(
          isCrit ? 2.2 : 1.55,
          isBlock ? '#fde68a' : recipe.primaryColor,
          coreColor
        );
        contactStar.group.position.copy(center);
        contactStar.group.visible = false;
        group.add(contactStar.group);

        const impactAt = 0.2;
        triggerTargetReaction(durationSec * impactAt);

        let slashContactFired = false;
        light = tryAddLight(center, recipe.primaryColor, lightBaseIntensity, 7.5);
        lightFadeMode = 'impact_spike';
        impactSpikeAt = impactAt;

        updateFn = (dt, elapsed, p) => {
          for (const r of ribbons) {
            const localP = THREE.MathUtils.clamp((p - r.delay) / Math.max(0.25, 1.0 - r.delay), 0, 1);
            r.mesh.visible = p >= r.delay && localP < 1;
            r.mat.uniforms.uTime.value = elapsed;
            r.mat.uniforms.uProgress.value = localP;
            r.mat.uniforms.uOpacity.value = baseOpacity;
          }

          if (p >= impactAt && !slashContactFired) {
            slashContactFired = true;
            fireFloatingText();
            if (this.enableSandboxAudio && recipe.soundCue) {
              playSandboxVfxSound(recipe.soundCue);
            }

            if (!isMiss) {
              contactStar.group.visible = true;
              const isHeavy = recipe.casterAnim === 'heavy_cleave' || isCrit || (recipe.shakeIntensity ?? 0) >= 0.16;
              if (isHeavy) {
                this.miniAnimator.triggerHitstop(isCrit ? 0.065 : 0.045);
              }
              this.emitImpactFeedback(
                req.target,
                req.origin,
                recipe.shakeIntensity || (isCrit ? 0.24 : 0.1),
                isCrit,
                isCrit ? 0.78 : isHeavy ? 0.42 : 0.18,
                isCrit ? 3.0 : isHeavy ? 1.6 : 0.8
              );

              if (this.qualityTier !== 'low') {
                const streaks = new SparkStreakBurst3D({
                  origin: center.clone(),
                  count: Math.max(12, Math.round(particleCount * (isCrit ? 0.7 : 0.45))),
                  colorStart: coreColor,
                  colorEnd: isBlock ? '#fde68a' : recipe.primaryColor,
                  speed: isCrit ? 6.4 : 4.8,
                  spreadRadius: 0.3,
                  lengthScale: 0.095,
                  thickness: 0.028,
                  durationSec: durationSec * 0.75,
                });
                particles.push(streaks);
                group.add(streaks.object3D);
              }

              const sparks = new ParticleBurst3D({
                origin: center.clone(),
                count: Math.round(particleCount * 0.6),
                mode: 'burst',
                shape: 'spark',
                colorStart: coreColor,
                colorEnd: isBlock ? '#fde68a' : recipe.primaryColor,
                speed: 3.8,
                spreadRadius: 0.4,
                size: 0.32,
                durationSec: durationSec * 0.8,
              });
              particles.push(sparks);
              group.add(sparks.object3D);

              if (isCrit) {
                this.spawnAftermathDecal(req.target, 0.95, recipe.primaryColor, 'crater', 12);
              }
            }
          }

          if (slashContactFired && !isMiss) {
            const flashP = THREE.MathUtils.clamp((p - impactAt) / 0.35, 0, 1);
            contactStar.mat.uniforms.uProgress.value = flashP;
            contactStar.mat.uniforms.uOpacity.value = baseOpacity;
            contactStar.group.rotation.y += dt * 4.5;
            contactStar.group.rotation.z += dt * 3.5;
          }
        };
        break;
      }

      case 'orbiting_construct': {
        const radius = Math.max(0.75, sizeSq * 0.52);
        const count = Math.max(1, recipe.multiCount || 5);
        const orbitPivot = new THREE.Group();
        orbitPivot.position.set(req.target.x, req.target.y, req.target.z);
        group.add(orbitPivot);

        const updateDecal = recipe.videoUrl || req.videoUrlOverride
          ? attachHybridGroundDecal(req.target, radius * 1.05, req.videoUrlOverride || recipe.videoUrl, 0.4)
          : null;

        const constructs: THREE.Object3D[] = [];
        let holoMat: THREE.ShaderMaterial | null = null;

        if (recipe.variant === 'halo') {
          const torus = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.045, 12, 32),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.8),
              transparent: true,
              opacity: 0.92,
              blending: THREE.AdditiveBlending,
            })
          );
          torus.rotation.x = Math.PI / 2;
          torus.position.y = 1.65;
          orbitPivot.add(torus);
          constructs.push(torus);
        } else if (recipe.variant === 'spectral_weapon') {
          const weap = buildSpectralWeaponMesh(recipe.primaryColor, recipe.secondaryColor, coreColor);
          weap.position.set(0.72, 1.15, 0);
          orbitPivot.add(weap);
          constructs.push(weap);
        } else if (recipe.variant === 'mirror_clones') {
          holoMat = createHologramCloneMaterial(recipe.primaryColor);
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const cloneObj: THREE.Object3D = req.casterMini
              ? buildHologramCloneFromMini(req.casterMini, holoMat)
              : new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.72, 6, 12), holoMat);
            cloneObj.position.set(Math.cos(a) * 0.72, req.casterMini ? 0.02 : 0.68, Math.sin(a) * 0.72);
            orbitPivot.add(cloneObj);
            constructs.push(cloneObj);
          }
        } else {
          const isCrown = recipe.variant === 'star_motes';
          const orbitR = isCrown ? 0.58 : radius * 0.78;
          const yBase = isCrown ? 1.55 : 0.95;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const orb = new THREE.Mesh(
              isCrown ? new THREE.OctahedronGeometry(0.11, 0) : new THREE.SphereGeometry(0.16, 10, 10),
              new THREE.MeshBasicMaterial({
                color: new THREE.Color(i % 2 === 0 ? recipe.primaryColor : coreColor).multiplyScalar(1.8),
                transparent: true,
                opacity: 0.92,
                blending: THREE.AdditiveBlending,
              })
            );
            orb.position.set(Math.cos(a) * orbitR, yBase, Math.sin(a) * orbitR);
            orbitPivot.add(orb);
            constructs.push(orb);
          }
        }

        const motes = new ParticleBurst3D({
          origin: req.target.clone(),
          count: particleCount,
          mode: 'orbit',
          shape: 'rune',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          spreadRadius: radius * 0.85,
          height: 1.6,
          size: 0.28,
          durationSec: durationSec,
          loop: isPersistent,
        });
        particles.push(motes);
        group.add(motes.object3D);

        light = tryAddLight(
          req.target.clone().add(new THREE.Vector3(0, 1.2, 0)),
          recipe.primaryColor,
          lightBaseIntensity,
          radius * 4.5
        );

        updateFn = (dt, elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1.0 - Math.pow(p, 2.2);
          orbitPivot.rotation.y += dt * (recipe.variant === 'halo' ? 1.0 : 2.1);
          if (holoMat) {
            holoMat.uniforms.uTime.value = elapsed;
            holoMat.uniforms.uOpacity.value = 0.65 * fade;
          }
          constructs.forEach((c, idx) => {
            c.position.y += Math.sin(elapsed * 3.5 + idx * 1.4) * 0.004;
            if (recipe.variant === 'spectral_weapon') {
              c.rotation.z = Math.sin(elapsed * 5.0) * 0.35;
            }
          });
          updateDecal?.(dt, fade);
        };
        break;
      }

      case 'rising_heal_aura': {
        const radius = Math.max(0.65, sizeSq * 0.5);
        fireFloatingText();
        const updateDecal = attachHybridGroundDecal(
          req.target,
          radius * 1.05,
          req.videoUrlOverride || recipe.videoUrl,
          0.55
        );

        const spiral = new ParticleBurst3D({
          origin: req.target.clone(),
          count: particleCount,
          mode: 'spiral',
          shape: 'rune',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 2.2,
          spreadRadius: radius * 0.9,
          height: 2.4,
          size: 0.36,
          durationSec: durationSec,
          loop: isPersistent,
        });
        particles.push(spiral);
        group.add(spiral.object3D);

        const ringGeo = new THREE.TorusGeometry(radius * 0.72, 0.035, 10, 32);
        ringGeo.rotateX(Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.6),
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(req.target);
        group.add(ringMesh);

        light = tryAddLight(
          req.target.clone().add(new THREE.Vector3(0, 0.9, 0)),
          recipe.primaryColor,
          lightBaseIntensity,
          radius * 5
        );

        updateFn = (dt, elapsed, p) => {
          const cycle = isPersistent ? (elapsed * 0.7) % 1 : p;
          ringMesh.position.y = req.target.y + 0.1 + cycle * 1.9;
          ringMesh.scale.setScalar(0.85 + Math.sin(cycle * Math.PI) * 0.3);
          ringMat.opacity = baseOpacity * Math.sin(cycle * Math.PI);
          updateDecal(dt, isPersistent ? 0.9 : 1.0 - p);
        };
        break;
      }

      case 'two_phase_teleport': {
        const departPillarMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
        const departMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 2.8, 18, 1, true), departPillarMat);
        departMesh.position.set(req.origin.x, req.origin.y + 1.4, req.origin.z);
        group.add(departMesh);

        const arrivePillarMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
        const arriveMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 2.8, 18, 1, true), arrivePillarMat);
        arriveMesh.position.set(req.target.x, req.target.y + 1.4, req.target.z);
        arriveMesh.visible = false;
        group.add(arriveMesh);

        const departBurst = new ParticleBurst3D({
          origin: req.origin.clone(),
          count: Math.round(particleCount * 0.5),
          mode: 'spiral',
          shape: 'rune',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 3.4,
          spreadRadius: 0.75,
          height: 2.2,
          size: 0.34,
          durationSec: durationSec * 0.55,
        });
        particles.push(departBurst);
        group.add(departBurst.object3D);

        let arrivalSpawned = false;
        light = tryAddLight(req.origin.clone().add(new THREE.Vector3(0, 1.0, 0)), recipe.primaryColor, lightBaseIntensity, 8);

        updateFn = (dt, elapsed, p) => {
          departPillarMat.uniforms.uTime.value = elapsed;
          arrivePillarMat.uniforms.uTime.value = elapsed;
          departMesh.rotation.y += dt * 3.0;
          arriveMesh.rotation.y -= dt * 3.0;

          if (p < 0.45) {
            const k = p / 0.45;
            departPillarMat.uniforms.uOpacity.value = baseOpacity * Math.sin(k * Math.PI);
          } else {
            departMesh.visible = false;
            if (!arrivalSpawned) {
              arrivalSpawned = true;
              arriveMesh.visible = true;
              if (light) light.position.set(req.target.x, req.target.y + 1.0, req.target.z);
              const arriveBurst = new ParticleBurst3D({
                origin: req.target.clone(),
                count: Math.round(particleCount * 0.6),
                mode: 'burst',
                shape: 'spark',
                colorStart: coreColor,
                colorEnd: recipe.secondaryColor,
                speed: 3.5,
                spreadRadius: 0.55,
                size: 0.35,
                durationSec: durationSec * 0.6,
              });
              particles.push(arriveBurst);
              group.add(arriveBurst.object3D);
            }
            const k = (p - 0.45) / 0.55;
            arrivePillarMat.uniforms.uOpacity.value = baseOpacity * (1.0 - k);
          }
        };
        break;
      }

      case 'ground_video_decal':
      default: {
        const radius = Math.max(0.75, sizeSq * 0.55);
        const updateDecal = attachHybridGroundDecal(
          req.target,
          radius,
          req.videoUrlOverride || recipe.videoUrl,
          0.3
        );

        let wallMesh: THREE.Mesh | null = null;
        let wallMat: THREE.ShaderMaterial | null = null;
        if (recipe.variant === 'fire_wall' || recipe.variant === 'blade_wall') {
          wallMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
          wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.1, 2.6, 1, 1), wallMat);
          wallMesh.position.set(req.target.x, req.target.y + 1.3, req.target.z);
          const dir = new THREE.Vector3().subVectors(req.target, req.origin);
          if (dir.lengthSq() > 0.01) {
            wallMesh.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2;
          }
          group.add(wallMesh);
        }

        const motes = new ParticleBurst3D({
          origin: req.target.clone(),
          count: particleCount,
          mode: 'rise',
          shape: recipe.variant === 'fire_wall' ? 'spark' : 'orb',
          colorStart: coreColor,
          colorEnd: recipe.primaryColor,
          speed: 1.4,
          spreadRadius: radius * 0.9,
          height: 2.0,
          size: 0.28,
          durationSec: durationSec,
          loop: isPersistent,
        });
        particles.push(motes);
        group.add(motes.object3D);

        light = tryAddLight(
          req.target.clone().add(new THREE.Vector3(0, 0.85, 0)),
          recipe.primaryColor,
          lightBaseIntensity,
          radius * 4.5
        );

        updateFn = (dt, elapsed, p) => {
          const fade = isPersistent ? 0.92 : 1.0 - Math.pow(p, 2.0);
          updateDecal(dt, fade);
          if (wallMat) {
            wallMat.uniforms.uTime.value = elapsed;
            wallMat.uniforms.uOpacity.value = baseOpacity * fade;
          }
        };
        break;
      }
    }

    this.rootGroup.add(group);
    this.active.set(req.id, {
      id: req.id,
      recipe,
      group,
      attachedTokenId: req.attachedTokenId,
      anchorOrigin: req.target.clone(),
      elapsed: 0,
      durationSec,
      isPersistent,
      particles,
      light,
      lightBaseIntensity,
      lightFadeMode,
      impactSpikeAt,
      videoUrlUsed,
      updateFn,
      disposeExtra,
    });
  }

  /**
   * Keeps persistent token-attached 3D spells (e.g. Spirit Guardians, Beacon of Hope, Hex)
   * locked onto their host miniature whenever the token moves in 2D or 3D.
   */
  public syncAttachedPositions(
    getPosition: (tokenId: string) => THREE.Vector3 | null
  ): boolean {
    let moved = false;
    for (const inst of this.active.values()) {
      if (!inst.attachedTokenId) continue;
      const pos = getPosition(inst.attachedTokenId);
      if (!pos) continue;
      const nx = pos.x - inst.anchorOrigin.x;
      const ny = pos.y - inst.anchorOrigin.y;
      const nz = pos.z - inst.anchorOrigin.z;
      if (
        Math.abs(inst.group.position.x - nx) > 1e-4 ||
        Math.abs(inst.group.position.y - ny) > 1e-4 ||
        Math.abs(inst.group.position.z - nz) > 1e-4
      ) {
        inst.group.position.set(nx, ny, nz);
        moved = true;
      }
    }
    return moved;
  }

  public update(dt: number): boolean {
    const clampedDt = Math.min(dt, 0.05);
    const isHitstopped = this.miniAnimator.isHitstopped();
    let anyActive = this.miniAnimator.update(clampedDt);

    // Update camera micro-shake (keeps shaking during hit-stop for visceral weight)
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
      const decay = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.35) : 0;
      this.shakeOffset.set(
        (Math.random() - 0.5) * 2 * decay,
        (Math.random() - 0.5) * 2 * decay,
        (Math.random() - 0.5) * 2 * decay
      );
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
        this.shakeOffset.set(0, 0, 0);
      }
      anyActive = true;
    }

    // Update persistent aftermath floor decals
    for (let i = this.aftermathDecals.length - 1; i >= 0; i--) {
      const dec = this.aftermathDecals[i];
      dec.elapsed += clampedDt;
      const p = Math.min(1, dec.elapsed / dec.durationSec);
      dec.mat.uniforms.uProgress.value = p;
      if (p >= 1) {
        this.rootGroup.remove(dec.mesh);
        dec.mesh.geometry.dispose();
        dec.mat.dispose();
        this.aftermathDecals.splice(i, 1);
      } else {
        anyActive = true;
      }
    }

    // Update world-space 3D floating combat text popups
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.elapsed += clampedDt;
      const p = Math.min(1, ft.elapsed / ft.durationSec);
      ft.vel.y -= 2.4 * clampedDt;
      ft.sprite.position.addScaledVector(ft.vel, clampedDt);
      // Pop-in spring scale then gentle settle
      const pop = p < 0.16 ? 0.55 + Math.sin((p / 0.16) * Math.PI * 0.65) * 0.68 : 1.0 + Math.max(0, 0.25 - p) * 0.5;
      ft.sprite.scale.set(ft.baseScaleX * pop, ft.baseScaleY * pop, 1);
      ft.mat.opacity = p < 0.65 ? 1.0 : 1.0 - (p - 0.65) / 0.35;
      if (p >= 1) {
        this.rootGroup.remove(ft.sprite);
        ft.mat.dispose();
        ft.tex.dispose();
        this.floatingTexts.splice(i, 1);
      } else {
        anyActive = true;
      }
    }

    const toRemove: string[] = [];
    for (const [id, inst] of this.active.entries()) {
      // During hit-stop, briefly pause slash ribbons while letting sparks/particles keep flying
      const effectDt = isHitstopped && inst.recipe.archetype === 'slash_ribbon' ? clampedDt * 0.08 : clampedDt;
      inst.elapsed += effectDt;
      const progress = Math.min(1, inst.elapsed / inst.durationSec);
      inst.updateFn(effectDt, inst.elapsed, progress);

      if (inst.light) {
        if (inst.isPersistent) {
          inst.light.intensity = inst.lightBaseIntensity * (0.85 + 0.15 * Math.sin(inst.elapsed * 5.0));
        } else if (inst.lightFadeMode === 'impact_spike') {
          const spike = inst.impactSpikeAt ?? 0.5;
          if (progress < spike) {
            inst.light.intensity = inst.lightBaseIntensity * 0.45;
          } else {
            const k = (progress - spike) / Math.max(0.05, 1 - spike);
            inst.light.intensity = inst.lightBaseIntensity * 1.45 * (1 - Math.pow(k, 1.5));
          }
        } else {
          inst.light.intensity = inst.lightBaseIntensity * Math.sin(progress * Math.PI);
        }
      }

      let particlesAlive = false;
      for (const p of inst.particles) {
        if (p.update(clampedDt)) {
          particlesAlive = true;
        }
      }

      if (!inst.isPersistent && progress >= 1 && !particlesAlive) {
        toRemove.push(id);
      } else {
        anyActive = true;
      }
    }

    for (const id of toRemove) {
      this.removeEffect(id);
    }

    return anyActive;
  }

  public dispose() {
    this.clearAll();
  }
}
