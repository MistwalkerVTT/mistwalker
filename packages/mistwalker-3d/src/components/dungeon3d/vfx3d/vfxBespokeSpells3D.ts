import * as THREE from 'three';
import type { VfxQualityTier, VfxRecipe3D } from './vfxTypes';
import {
  createFresnelDomeMaterial,
  createShockwaveRingMaterial,
  createSmokePlumeMaterial,
  createVerticalPillarMaterial,
} from './vfxShaders';
import {
  ParticleBurst3D,
  SparkStreakBurst3D,
  type UpdatableParticleSystem,
} from './vfxParticlePool';

export interface BespokeSpellContext {
  recipe: VfxRecipe3D;
  origin: THREE.Vector3;
  target: THREE.Vector3;
  sizeSq: number;
  durationSec: number;
  isPersistent: boolean;
  baseOpacity: number;
  coreColor: string;
  particleCount: number;
  qualityTier: VfxQualityTier;
  group: THREE.Group;
  particles: UpdatableParticleSystem[];
  videoUrl?: string;
  tryAddLight: (pos: THREE.Vector3, color: string, intensity: number, distance: number) => THREE.PointLight | undefined;
  attachHybridGroundDecal: (
    pos: THREE.Vector3,
    radius: number,
    url?: string,
    spinSpeed?: number
  ) => (dt: number, fade: number) => void;
  attachCasterSigil: (windupSec: number) => ((elapsed: number) => void) | null;
  spawnAftermathDecal: (
    pos: THREE.Vector3,
    radius: number,
    emberColor: string,
    kind: 'scorch' | 'frost' | 'crater' | 'arcane',
    durationSec?: number
  ) => void;
  triggerTargetReaction: (delaySec: number) => void;
  fireFloatingText: () => void;
}

export interface BespokeSpellResult {
  light?: THREE.PointLight;
  updateFn: (dt: number, elapsed: number, progress: number) => void;
  disposeExtra?: () => void;
}

function buildWallOrientationYaw(origin: THREE.Vector3, target: THREE.Vector3): number {
  const dir = new THREE.Vector3().subVectors(target, origin);
  if (dir.lengthSq() < 0.01) return 0;
  return Math.atan2(dir.x, dir.z) + Math.PI / 2;
}

function buildMiniSwordGroup(bladeMat: THREE.Material, hiltMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.72, 4), bladeMat);
  blade.scale.set(1.0, 1.0, 0.25);
  blade.position.y = 0.42;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.05), hiltMat);
  guard.position.y = 0.06;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), hiltMat);
  grip.position.y = -0.05;
  g.add(blade, guard, grip);
  return g;
}

function buildSpectralValkyrieGroup(primaryColor: string, coreColor: string): THREE.Group {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(primaryColor).multiplyScalar(1.65),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(coreColor).multiplyScalar(2.1),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Hooded tapering spectral robe torso
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 8, 1, true), bodyMat);
  robe.position.y = 0.0;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), coreMat);
  head.position.y = 0.3;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 16), coreMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.4;

  // Swept spectral wings (left & right)
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.24);
  const wingL = new THREE.Mesh(wingGeo, bodyMat);
  wingL.position.set(-0.18, 0.16, -0.05);
  wingL.rotation.set(0.2, 0.45, 0.35);
  const wingR = new THREE.Mesh(wingGeo, bodyMat);
  wingR.position.set(0.18, 0.16, -0.05);
  wingR.rotation.set(0.2, -0.45, -0.35);

  grp.add(robe, head, halo, wingL, wingR);
  return grp;
}

/**
 * Attempts to construct a bespoke, spell-specific 3D animation for iconic D&D spells.
 * Returns null if the recipe should use the standard archetype builder in VfxEngine3D.
 */
export function tryBuildBespokeSpell3D(ctx: BespokeSpellContext): BespokeSpellResult | null {
  const {
    recipe,
    origin,
    target,
    sizeSq,
    durationSec,
    isPersistent,
    baseOpacity,
    coreColor,
    particleCount,
    qualityTier,
    group,
    particles,
    videoUrl,
    tryAddLight,
    attachHybridGroundDecal,
    attachCasterSigil,
    spawnAftermathDecal,
    triggerTargetReaction,
    fireFloatingText,
  } = ctx;

  const lightBaseIntensity = recipe.lightIntensity ?? 0;

  switch (recipe.variant) {
    // =========================================================================
    // 1. BLADE BARRIER — Wall of 18 whirling 3D metallic greatswords & sparks
    // =========================================================================
    case 'blade_wall': {
      const wallLen = Math.max(2.6, sizeSq * 1.05);
      const yaw = buildWallOrientationYaw(origin, target);
      const wallGroup = new THREE.Group();
      wallGroup.position.copy(target);
      wallGroup.rotation.y = yaw;
      group.add(wallGroup);

      const updateDecal = attachHybridGroundDecal(target, wallLen * 0.55, videoUrl, 0.25);

      const bladeMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        emissive: new THREE.Color(recipe.primaryColor),
        emissiveIntensity: 0.9,
        metalness: 0.92,
        roughness: 0.18,
      });
      const hiltMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: new THREE.Color(recipe.secondaryColor),
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.25,
      });

      const swordCount = qualityTier === 'low' ? 10 : 18;
      const swords: Array<{ pivot: THREE.Group; spinSpeed: number; baseY: number; phase: number }> = [];
      for (let i = 0; i < swordCount; i++) {
        const frac = i / (swordCount - 1) - 0.5;
        const pivot = new THREE.Group();
        const baseY = 0.55 + (i % 3) * 0.58;
        pivot.position.set(frac * wallLen, baseY, (Math.random() - 0.5) * 0.35);
        const sword = buildMiniSwordGroup(bladeMat, hiltMat);
        sword.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.55;
        pivot.add(sword);
        wallGroup.add(pivot);
        swords.push({
          pivot,
          spinSpeed: (8.5 + (i % 4) * 2.2) * (i % 2 === 0 ? 1 : -1),
          baseY,
          phase: i * 0.7,
        });
      }

      const sparks = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.9, 0)),
        count: particleCount,
        mode: 'rise',
        shape: 'spark',
        colorStart: coreColor,
        colorEnd: recipe.secondaryColor,
        speed: 2.2,
        spreadRadius: wallLen * 0.45,
        height: 2.2,
        size: 0.3,
        durationSec,
        loop: isPersistent,
      });
      particles.push(sparks);
      group.add(sparks.object3D);

      const light = tryAddLight(
        target.clone().add(new THREE.Vector3(0, 1.2, 0)),
        recipe.secondaryColor,
        lightBaseIntensity,
        wallLen * 2.5
      );

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 0.95 : 1 - Math.pow(p, 2.2);
          for (const s of swords) {
            s.pivot.rotation.y += dt * s.spinSpeed;
            s.pivot.rotation.x += dt * s.spinSpeed * 0.35;
            s.pivot.position.y = s.baseY + Math.sin(elapsed * 4.5 + s.phase) * 0.14;
            s.pivot.scale.setScalar(Math.max(0.01, fade));
          }
          updateDecal(dt, fade);
        },
      };
    }

    // =========================================================================
    // 2. WALL OF FIRE — Multi-layered 3D flame curtain + dark smoke canopy
    // =========================================================================
    case 'fire_wall': {
      const wallLen = Math.max(2.6, sizeSq * 1.05);
      const yaw = buildWallOrientationYaw(origin, target);
      const wallGroup = new THREE.Group();
      wallGroup.position.copy(target);
      wallGroup.rotation.y = yaw;
      group.add(wallGroup);

      const flameMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
      const pillarCount = qualityTier === 'low' ? 4 : 7;
      const flamePillars: THREE.Mesh[] = [];
      for (let i = 0; i < pillarCount; i++) {
        const frac = i / (pillarCount - 1) - 0.5;
        const h = 2.4 + (i % 2) * 0.55;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 14, 1, true), flameMat);
        cyl.position.set(frac * wallLen, h * 0.5, (i % 2 === 0 ? 1 : -1) * 0.12);
        wallGroup.add(cyl);
        flamePillars.push(cyl);
      }

      // Billowing dark smoke canopy along the upper edge
      const smokeMat = qualityTier !== 'low' ? createSmokePlumeMaterial('#1c1917', recipe.primaryColor) : null;
      const smokeCanopy: THREE.Mesh[] = [];
      if (smokeMat) {
        for (let i = 0; i < 4; i++) {
          const frac = i / 3 - 0.5;
          const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 2), smokeMat);
          sm.position.set(frac * wallLen * 0.88, 2.55, 0);
          wallGroup.add(sm);
          smokeCanopy.push(sm);
        }
      }

      const embers = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.4, 0)),
        count: particleCount,
        mode: 'rise',
        shape: 'spark',
        colorStart: coreColor,
        colorEnd: recipe.secondaryColor,
        speed: 2.3,
        spreadRadius: wallLen * 0.48,
        height: 3.1,
        size: 0.34,
        durationSec,
        loop: isPersistent,
      });
      particles.push(embers);
      group.add(embers.object3D);

      spawnAftermathDecal(target, wallLen * 0.5, recipe.primaryColor, 'scorch', 18);
      const light = tryAddLight(
        target.clone().add(new THREE.Vector3(0, 1.3, 0)),
        recipe.primaryColor,
        lightBaseIntensity,
        wallLen * 3.0
      );

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 0.94 : 1 - Math.pow(p, 2.0);
          flameMat.uniforms.uTime.value = elapsed * 1.35;
          flameMat.uniforms.uOpacity.value = baseOpacity * fade;
          flamePillars.forEach((fp, idx) => {
            fp.rotation.y += dt * (idx % 2 === 0 ? 1.8 : -2.1);
            fp.scale.y = 0.92 + Math.sin(elapsed * 6.5 + idx) * 0.14;
          });
          if (smokeMat) {
            smokeMat.uniforms.uTime.value = elapsed;
            smokeMat.uniforms.uProgress.value = 0.35 + Math.sin(elapsed * 1.2) * 0.15;
            smokeMat.uniforms.uOpacity.value = 0.62 * fade;
            smokeCanopy.forEach((sm, idx) => {
              sm.rotation.y += dt * 0.45 * (idx % 2 === 0 ? 1 : -1);
            });
          }
        },
      };
    }

    // =========================================================================
    // 3. ENTANGLE — 12 twisting 3D thorny emerald vines erupting from floor
    // =========================================================================
    case 'entangle_vines': {
      const radius = Math.max(0.95, sizeSq * 0.55);
      const updateDecal = attachHybridGroundDecal(target, radius * 1.05, videoUrl, 0.15);

      const vineMat = new THREE.MeshStandardMaterial({
        color: '#15803d',
        emissive: new THREE.Color(recipe.primaryColor),
        emissiveIntensity: 0.45,
        roughness: 0.65,
        metalness: 0.08,
      });

      const vineCount = qualityTier === 'low' ? 7 : 12;
      const vines: Array<{ mesh: THREE.Mesh; phase: number; baseYaw: number }> = [];
      for (let i = 0; i < vineCount; i++) {
        const angle = (i / vineCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const rStart = radius * (0.35 + Math.random() * 0.58);
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 7; s++) {
          const t = s / 7;
          const spiralA = angle + t * 2.4;
          const r = rStart * (1 - t * 0.55);
          pts.push(
            new THREE.Vector3(
              Math.cos(spiralA) * r,
              t * (1.25 + (i % 3) * 0.25),
              Math.sin(spiralA) * r
            )
          );
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.048, 5, false), vineMat);
        mesh.position.copy(target);
        group.add(mesh);
        vines.push({ mesh, phase: i * 0.85, baseYaw: 0 });
      }

      const pollen = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.25, 0)),
        count: particleCount,
        mode: 'rise',
        shape: 'rune',
        colorStart: recipe.secondaryColor,
        colorEnd: recipe.primaryColor,
        speed: 0.9,
        spreadRadius: radius * 0.95,
        height: 1.8,
        size: 0.26,
        durationSec,
        loop: isPersistent,
      });
      particles.push(pollen);
      group.add(pollen.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 0.8, 0)), recipe.primaryColor, lightBaseIntensity, radius * 4);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const grow = Math.min(1, elapsed * 2.8);
          const fade = isPersistent ? grow : grow * (1 - Math.pow(p, 2.4));
          for (const v of vines) {
            v.mesh.scale.set(fade, Math.max(0.05, fade), fade);
            v.mesh.rotation.y = v.baseYaw + Math.sin(elapsed * 1.9 + v.phase) * 0.08;
          }
          updateDecal(dt, fade * 0.85);
        },
      };
    }

    // =========================================================================
    // 4. WEB — 3D multi-height radial spiderweb silk lattice
    // =========================================================================
    case 'web_lattice': {
      const radius = Math.max(0.95, sizeSq * 0.55);
      const webGroup = new THREE.Group();
      webGroup.position.copy(target);
      group.add(webGroup);

      const silkMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.2),
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });

      const spokes = 10;
      const tiers = [0.22, 0.72, 1.28];
      for (const tierY of tiers) {
        // Radial anchor strands
        for (let i = 0; i < spokes; i++) {
          const a = (i / spokes) * Math.PI * 2 + tierY * 0.35;
          const p0 = new THREE.Vector3(0, tierY * 0.85, 0);
          const pMid = new THREE.Vector3(Math.cos(a) * radius * 0.5, tierY * 0.78, Math.sin(a) * radius * 0.5);
          const p1 = new THREE.Vector3(Math.cos(a) * radius, tierY * 1.05, Math.sin(a) * radius);
          const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
          webGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.014, 4, false), silkMat));
        }
        // Concentric sagging rings
        for (const rFrac of [0.35, 0.65, 0.94]) {
          const ringPts: THREE.Vector3[] = [];
          for (let i = 0; i <= spokes; i++) {
            const a = (i / spokes) * Math.PI * 2 + tierY * 0.35;
            ringPts.push(
              new THREE.Vector3(
                Math.cos(a) * radius * rFrac,
                tierY + Math.sin(i * 2.1) * 0.06,
                Math.sin(a) * radius * rFrac
              )
            );
          }
          const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
          webGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ringCurve, 24, 0.012, 4, true), silkMat));
        }
      }

      const silkMotes = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.6, 0)),
        count: Math.round(particleCount * 0.7),
        mode: 'orbit',
        shape: 'orb',
        colorStart: '#ffffff',
        colorEnd: recipe.secondaryColor,
        spreadRadius: radius * 0.9,
        height: 1.3,
        size: 0.18,
        durationSec,
        loop: isPersistent,
      });
      particles.push(silkMotes);
      group.add(silkMotes.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 0.8, 0)), recipe.primaryColor, lightBaseIntensity, radius * 3.5);

      return {
        light,
        updateFn: (_dt, elapsed, p) => {
          const intro = Math.min(1, elapsed * 3.2);
          const fade = isPersistent ? intro : intro * (1 - Math.pow(p, 2.2));
          webGroup.scale.setScalar(0.35 + 0.65 * intro);
          silkMat.opacity = 0.78 * fade * (0.9 + 0.1 * Math.sin(elapsed * 3.0));
        },
      };
    }

    // =========================================================================
    // 5. SPIRIT GUARDIANS — 5 sculpted spectral valkyries weaving in 3D orbits
    // =========================================================================
    case 'spirit_valkyries': {
      const radius = Math.max(0.95, sizeSq * 0.52);
      const count = Math.max(3, recipe.multiCount || 5);
      const pivot = new THREE.Group();
      pivot.position.copy(target);
      group.add(pivot);

      const updateDecal = attachHybridGroundDecal(target, radius * 1.05, videoUrl, 0.45);

      const valkyries: Array<{ obj: THREE.Group; baseAngle: number; orbitR: number; yBase: number }> = [];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const v = buildSpectralValkyrieGroup(i % 2 === 0 ? recipe.primaryColor : recipe.secondaryColor, coreColor);
        const orbitR = radius * (0.68 + (i % 2) * 0.16);
        const yBase = 0.85 + (i % 3) * 0.28;
        v.position.set(Math.cos(a) * orbitR, yBase, Math.sin(a) * orbitR);
        v.rotation.y = -a;
        pivot.add(v);
        valkyries.push({ obj: v, baseAngle: a, orbitR, yBase });
      }

      const motes = new ParticleBurst3D({
        origin: target.clone(),
        count: particleCount,
        mode: 'orbit',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        spreadRadius: radius * 0.9,
        height: 1.7,
        size: 0.3,
        durationSec,
        loop: isPersistent,
      });
      particles.push(motes);
      group.add(motes.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.2, 0)), recipe.primaryColor, lightBaseIntensity, radius * 4.8);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1 - Math.pow(p, 2.2);
          pivot.rotation.y += dt * 1.95;
          for (const vk of valkyries) {
            const bob = Math.sin(elapsed * 3.8 + vk.baseAngle * 2) * 0.24;
            const rWave = vk.orbitR + Math.cos(elapsed * 2.4 + vk.baseAngle) * 0.16;
            vk.obj.position.set(Math.cos(vk.baseAngle) * rWave, vk.yBase + bob, Math.sin(vk.baseAngle) * rWave);
            vk.obj.rotation.z = Math.sin(elapsed * 3.8 + vk.baseAngle) * 0.18;
            vk.obj.scale.setScalar(Math.max(0.01, fade));
          }
          updateDecal(dt, fade);
        },
      };
    }

    // =========================================================================
    // 6. HYPNOTIC PATTERN — Counter-rotating iridescent 3D torus-knot ribbons
    // =========================================================================
    case 'hypnotic_ribbons': {
      const radius = Math.max(0.85, sizeSq * 0.5);
      const updateDecal = attachHybridGroundDecal(target, radius * 1.05, videoUrl, 0.35);

      const knotMat1 = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.6),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        wireframe: false,
      });
      const knotMat2 = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(1.6),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const knot1 = new THREE.Mesh(new THREE.TorusKnotGeometry(radius * 0.58, 0.055, 72, 8, 2, 3), knotMat1);
      knot1.position.set(target.x, target.y + 1.35, target.z);
      const knot2 = new THREE.Mesh(new THREE.TorusKnotGeometry(radius * 0.42, 0.04, 64, 8, 3, 5), knotMat2);
      knot2.position.copy(knot1.position);
      group.add(knot1, knot2);

      const shimmer = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.4, 0)),
        count: particleCount,
        mode: 'orbit',
        shape: 'rune',
        colorStart: recipe.primaryColor,
        colorEnd: recipe.secondaryColor,
        spreadRadius: radius * 0.95,
        height: 2.1,
        size: 0.3,
        durationSec,
        loop: isPersistent,
      });
      particles.push(shimmer);
      group.add(shimmer.object3D);

      const light = tryAddLight(knot1.position, recipe.primaryColor, lightBaseIntensity, radius * 5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1 - Math.pow(p, 2.2);
          knot1.rotation.y += dt * 1.3;
          knot1.rotation.x += dt * 0.55;
          knot2.rotation.y -= dt * 1.85;
          knot2.rotation.z += dt * 0.7;

          // Smooth prismatic hue shift
          knotMat1.color.setHSL((elapsed * 0.18) % 1, 0.92, 0.62).multiplyScalar(1.55);
          knotMat2.color.setHSL((elapsed * 0.18 + 0.45) % 1, 0.92, 0.62).multiplyScalar(1.55);
          knotMat1.opacity = 0.85 * fade;
          knotMat2.opacity = 0.78 * fade;
          updateDecal(dt, fade);
        },
      };
    }

    // =========================================================================
    // 7. ICE STORM — 20 falling 3D icicle spears + shattering frost spikes
    // =========================================================================
    case 'icicle_barrage': {
      const radius = Math.max(1.0, sizeSq * 0.55);
      const updateSigil = attachCasterSigil(0.26);
      triggerTargetReaction(0.18);
      fireFloatingText();

      const iceMat = new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        emissive: new THREE.Color(recipe.primaryColor),
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.9,
      });

      const spearCount = qualityTier === 'low' ? 10 : 20;
      const spears: Array<{
        mesh: THREE.Mesh;
        x: number;
        z: number;
        delay: number;
        startY: number;
        landed: boolean;
      }> = [];

      const spearGeo = new THREE.ConeGeometry(0.09, 0.85, 5);
      spearGeo.rotateX(Math.PI); // tip pointing downward

      for (let i = 0; i < spearCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius * 0.95;
        const x = target.x + Math.cos(a) * r;
        const z = target.z + Math.sin(a) * r;
        const mesh = new THREE.Mesh(spearGeo, iceMat);
        mesh.position.set(x, target.y + 7.5, z);
        mesh.visible = false;
        group.add(mesh);
        spears.push({
          mesh,
          x,
          z,
          delay: (i / spearCount) * 0.48,
          startY: target.y + 6.5 + Math.random() * 2.5,
          landed: false,
        });
      }

      const shockGeo = new THREE.PlaneGeometry(radius * 3.0, radius * 3.0);
      shockGeo.rotateX(-Math.PI / 2);
      const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
      const shockMesh = new THREE.Mesh(shockGeo, shockMat);
      shockMesh.position.set(target.x, target.y + 0.06, target.z);
      group.add(shockMesh);

      const hail = new ParticleBurst3D({
        origin: target.clone(),
        count: particleCount,
        mode: 'fall',
        shape: 'shard',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        speed: 4.5,
        spreadRadius: radius * 1.05,
        height: 4.8,
        size: 0.36,
        durationSec: durationSec * 0.95,
      });
      particles.push(hail);
      group.add(hail.object3D);

      spawnAftermathDecal(target, radius * 1.05, recipe.primaryColor, 'frost', 18);
      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.4, 0)), recipe.primaryColor, lightBaseIntensity, radius * 5);

      return {
        light,
        updateFn: (_dt, elapsed, p) => {
          updateSigil?.(elapsed);
          for (const sp of spears) {
            if (p < sp.delay) continue;
            const localT = THREE.MathUtils.clamp((p - sp.delay) / 0.24, 0, 1);
            sp.mesh.visible = true;
            if (localT < 1) {
              const y = THREE.MathUtils.lerp(sp.startY, target.y + 0.28, localT * localT);
              sp.mesh.position.set(sp.x, y, sp.z);
              sp.mesh.scale.setScalar(1);
            } else {
              // Stick briefly in ground then melt/shrink away
              if (!sp.landed) {
                sp.landed = true;
                sp.mesh.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4);
              }
              const meltT = THREE.MathUtils.clamp((p - (sp.delay + 0.24)) / 0.35, 0, 1);
              sp.mesh.position.set(sp.x, target.y + 0.22, sp.z);
              sp.mesh.scale.setScalar(Math.max(0.001, 1 - meltT));
              if (meltT >= 1) sp.mesh.visible = false;
            }
          }
          shockMat.uniforms.uProgress.value = Math.min(1, p * 1.3);
          shockMat.uniforms.uOpacity.value = baseOpacity * 0.85;
        },
      };
    }

    // =========================================================================
    // 8. FOG CLOUD / INCENSE CLOUD — Layered volumetric 3D drifting mist bank
    // =========================================================================
    case 'volumetric_fog': {
      const radius = Math.max(1.0, sizeSq * 0.55);
      const updateDecal = attachHybridGroundDecal(target, radius * 1.05, videoUrl, 0.12);
      const isIncense = recipe.id === 'healing_incense';

      const cloudMat = createSmokePlumeMaterial(
        isIncense ? '#fef3c7' : '#64748b',
        isIncense ? recipe.primaryColor : '#94a3b8'
      );

      const cloudCount = qualityTier === 'low' ? 5 : 9;
      const clouds: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number; baseScale: number }> = [];
      for (let i = 0; i < cloudCount; i++) {
        const a = (i / cloudCount) * Math.PI * 2;
        const r = i === 0 ? 0 : radius * (0.38 + (i % 3) * 0.2);
        const sc = i === 0 ? radius * 0.72 : radius * (0.42 + (i % 2) * 0.16);
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 2), cloudMat);
        const bp = new THREE.Vector3(target.x + Math.cos(a) * r, target.y + 0.55 + (i % 3) * 0.22, target.z + Math.sin(a) * r);
        m.position.copy(bp);
        m.scale.set(1.2, 0.68, 1.2);
        group.add(m);
        clouds.push({ mesh: m, basePos: bp, phase: i * 1.1, baseScale: 1 });
      }

      const puffs = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.35, 0)),
        count: Math.round(particleCount * 0.65),
        mode: 'rise',
        shape: isIncense ? 'rune' : 'smoke',
        blending: isIncense ? 'additive' : 'normal',
        sizeOverLife: 'expand',
        colorStart: isIncense ? coreColor : '#94a3b8',
        colorEnd: isIncense ? recipe.primaryColor : '#334155',
        speed: 0.75,
        spreadRadius: radius * 0.9,
        height: 2.0,
        size: isIncense ? 0.32 : radius * 0.7,
        durationSec,
        loop: isPersistent,
      });
      particles.push(puffs);
      group.add(puffs.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.0, 0)), recipe.primaryColor, lightBaseIntensity, radius * 4.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const intro = Math.min(1, elapsed * 2.2);
          const fade = isPersistent ? intro : intro * (1 - Math.pow(p, 2.0));
          cloudMat.uniforms.uTime.value = elapsed * 0.65;
          cloudMat.uniforms.uProgress.value = 0.25 + Math.sin(elapsed * 0.7) * 0.1;
          cloudMat.uniforms.uOpacity.value = (isIncense ? 0.45 : 0.64) * fade;
          for (const c of clouds) {
            c.mesh.rotation.y += dt * 0.28;
            c.mesh.position.x = c.basePos.x + Math.sin(elapsed * 0.8 + c.phase) * 0.22;
            c.mesh.position.z = c.basePos.z + Math.cos(elapsed * 0.7 + c.phase) * 0.22;
          }
          updateDecal(dt, fade * 0.75);
        },
      };
    }

    // =========================================================================
    // 9. HOLD PERSON / HOLD MONSTER — Interlocking 3D glowing rune rings & chains
    // =========================================================================
    case 'spectral_chains': {
      const updateSigil = attachCasterSigil(0.24);
      triggerTargetReaction(0.1);
      fireFloatingText();

      const chainPivot = new THREE.Group();
      chainPivot.position.set(target.x, target.y + 0.78, target.z);
      group.add(chainPivot);

      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.85),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const accentMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(1.8),
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const rings: THREE.Mesh[] = [];
      const tilts: Array<[number, number, number]> = [
        [Math.PI / 2, 0, 0],
        [Math.PI / 2 + 0.48, 0.35, 0],
        [Math.PI / 2 - 0.48, -0.35, 0],
      ];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.56 + i * 0.06, 0.032, 8, 28),
          i === 1 ? accentMat : ringMat
        );
        ring.rotation.set(tilts[i][0], tilts[i][1], tilts[i][2]);
        chainPivot.add(ring);
        rings.push(ring);
      }

      // 4 glowing vertical binding bars snapping inward around torso
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 6), accentMat);
        bar.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
        chainPivot.add(bar);
      }

      const motes = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.5, 0)),
        count: particleCount,
        mode: 'orbit',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        spreadRadius: 0.72,
        height: 1.2,
        size: 0.26,
        durationSec,
        loop: isPersistent,
      });
      particles.push(motes);
      group.add(motes.object3D);

      const light = tryAddLight(chainPivot.position, recipe.primaryColor, lightBaseIntensity, 5.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          // Snap tightly inward from 1.75x -> 1.0x in the first 0.25s
          const snap = Math.min(1, elapsed * 4.2);
          const scale = THREE.MathUtils.lerp(1.75, 1.0, 1 - Math.pow(1 - snap, 3));
          const fade = isPersistent ? 0.92 + 0.08 * Math.sin(elapsed * 4.5) : 1 - Math.pow(p, 2.2);
          chainPivot.scale.setScalar(scale);
          rings[0].rotation.z += dt * 1.4;
          rings[1].rotation.z -= dt * 1.8;
          rings[2].rotation.z += dt * 1.1;
          ringMat.opacity = 0.92 * fade;
          accentMat.opacity = 0.88 * fade;
        },
      };
    }

    // =========================================================================
    // 10. BANISHMENT — Swirling vertical planar rift tear + imploding starlight
    // =========================================================================
    case 'planar_rift': {
      const updateSigil = attachCasterSigil(0.25);
      triggerTargetReaction(0.15);
      fireFloatingText();

      const riftGroup = new THREE.Group();
      riftGroup.position.set(target.x, target.y + 1.15, target.z);
      riftGroup.lookAt(origin.x, target.y + 1.15, origin.z);
      group.add(riftGroup);

      // Dark void rift core
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#090314',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const riftCore = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), coreMat);
      riftCore.scale.set(0.55, 1.45, 1);

      // Blazing outer dimensional rim
      const rimMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(2.1),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const riftRim = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.96, 32), rimMat);
      riftRim.scale.set(0.58, 1.48, 1);

      const innerRimMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(2.2),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const innerRim = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.65, 28), innerRimMat);
      innerRim.scale.set(0.56, 1.42, 1);

      riftGroup.add(riftCore, riftRim, innerRim);

      const implosion = new ParticleBurst3D({
        origin: riftGroup.position.clone(),
        count: particleCount,
        mode: 'implode',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        spreadRadius: 1.85,
        height: 1.6,
        size: 0.34,
        durationSec: durationSec * 0.85,
      });
      particles.push(implosion);
      group.add(implosion.object3D);

      const light = tryAddLight(riftGroup.position, recipe.primaryColor, lightBaseIntensity, 7.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          // Tear open rapidly, hold, then snap shut
          const openClose = p < 0.22 ? p / 0.22 : p < 0.78 ? 1.0 : (1 - p) / 0.22;
          const eased = Math.max(0.01, Math.sin(openClose * Math.PI * 0.5));
          riftGroup.scale.set(eased, 0.4 + 0.6 * eased, 1);
          riftRim.rotation.z += dt * 3.5;
          innerRim.rotation.z -= dt * 5.0;
          coreMat.opacity = 0.92 * eased;
          rimMat.opacity = 0.95 * eased;
          innerRimMat.opacity = 0.9 * eased;
        },
      };
    }

    // =========================================================================
    // 11. COUNTERSPELL / DISPEL MAGIC — Shattering hexagonal arcane prism
    // =========================================================================
    case 'counterspell_shatter': {
      triggerTargetReaction(0.18);
      fireFloatingText();

      const mid = new THREE.Vector3().lerpVectors(origin, target, 0.65);
      mid.y += 1.0;

      // Hexagonal arcane prism shield that flashes then shatters
      const prismMat = createFresnelDomeMaterial(recipe.primaryColor, recipe.secondaryColor, { hexGrid: true });
      const prismMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 6), prismMat);
      prismMesh.position.copy(mid);
      prismMesh.lookAt(target.x, mid.y, target.z);
      prismMesh.rotateX(Math.PI / 2);
      group.add(prismMesh);

      // 28 spinning triangular glass shards flying outward on shatter
      const shardCount = qualityTier === 'low' ? 14 : 28;
      const shardGeo = new THREE.TetrahedronGeometry(0.14, 0);
      const shardMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(coreColor).multiplyScalar(1.8),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shards: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; rotVel: THREE.Vector3 }> = [];
      for (let i = 0; i < shardCount; i++) {
        const m = new THREE.Mesh(shardGeo, shardMat);
        m.position.copy(mid);
        m.visible = false;
        group.add(m);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 2.4 + Math.random() * 3.8;
        shards.push({
          mesh: m,
          vel: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 0.8, Math.sin(phi) * Math.sin(theta) * spd),
          rotVel: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        });
      }

      const ringGeo = new THREE.PlaneGeometry(3.0, 3.0);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(mid.x, target.y + 0.08, mid.z);
      group.add(ringMesh);

      let shattered = false;
      const light = tryAddLight(mid, recipe.primaryColor, lightBaseIntensity, 7.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          prismMat.uniforms.uTime.value = elapsed;
          const shatterAt = 0.26;
          if (p < shatterAt) {
            const k = p / shatterAt;
            prismMesh.visible = true;
            prismMesh.scale.setScalar(0.5 + k * 0.65);
            prismMat.uniforms.uOpacity.value = baseOpacity * (0.7 + k * 0.3);
            // Reverse shockwave (inward canceling ring)
            ringMat.uniforms.uProgress.value = 1 - k;
            ringMat.uniforms.uOpacity.value = baseOpacity * 0.85;
          } else {
            prismMesh.visible = false;
            if (!shattered) {
              shattered = true;
              const streaks = new SparkStreakBurst3D({
                origin: mid.clone(),
                count: Math.max(12, Math.round(particleCount * 0.45)),
                colorStart: coreColor,
                colorEnd: recipe.primaryColor,
                speed: 5.2,
                durationSec: durationSec * 0.65,
              });
              particles.push(streaks);
              group.add(streaks.object3D);
            }
            const sp = (p - shatterAt) / (1 - shatterAt);
            shardMat.opacity = 0.92 * (1 - sp);
            for (const sh of shards) {
              sh.mesh.visible = true;
              sh.vel.y -= 6.5 * dt;
              sh.mesh.position.addScaledVector(sh.vel, dt);
              sh.mesh.rotation.x += sh.rotVel.x * dt;
              sh.mesh.rotation.y += sh.rotVel.y * dt;
              sh.mesh.rotation.z += sh.rotVel.z * dt;
              sh.mesh.scale.setScalar(Math.max(0.01, 1 - sp * 0.8));
            }
            ringMat.uniforms.uProgress.value = sp;
            ringMat.uniforms.uOpacity.value = baseOpacity * (1 - sp);
          }
        },
      };
    }

    // =========================================================================
    // 12. HUNTER'S MARK — Rotating 3D crosshair reticle + downward chevron
    // =========================================================================
    case 'hunters_mark': {
      const markGroup = new THREE.Group();
      markGroup.position.set(target.x, target.y + 1.85, target.z);
      group.add(markGroup);

      const retMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.9),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const accentMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(2.0),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const reticle = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 28), retMat);
      ring.rotation.x = Math.PI / 2;
      reticle.add(ring);

      // 4 inward crosshair ticks
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), accentMat);
        tick.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
        tick.rotation.y = -a;
        reticle.add(tick);
      }

      // Downward-pointing targeting chevron arrow
      const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), accentMat);
      chevron.rotation.x = Math.PI;
      chevron.position.y = 0.28;

      markGroup.add(reticle, chevron);

      const motes = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 1.2, 0)),
        count: Math.round(particleCount * 0.6),
        mode: 'orbit',
        shape: 'rune',
        colorStart: recipe.secondaryColor,
        colorEnd: recipe.primaryColor,
        spreadRadius: 0.55,
        height: 0.8,
        size: 0.22,
        durationSec,
        loop: isPersistent,
      });
      particles.push(motes);
      group.add(motes.object3D);

      const light = tryAddLight(markGroup.position, recipe.primaryColor, lightBaseIntensity, 4.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1 - Math.pow(p, 2.2);
          reticle.rotation.y += dt * 2.2;
          chevron.position.y = 0.28 + Math.sin(elapsed * 5.0) * 0.1;
          chevron.rotation.y -= dt * 3.0;
          retMat.opacity = 0.92 * fade;
          accentMat.opacity = 0.95 * fade;
        },
      };
    }

    // =========================================================================
    // 13. HEX / BESTOW CURSE — Crimson/violet cursed sigil + dripping shadows
    // =========================================================================
    case 'hex_curse': {
      const hexGroup = new THREE.Group();
      hexGroup.position.set(target.x, target.y + 1.75, target.z);
      group.add(hexGroup);

      const sigilMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.8),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const eyeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(2.0),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const outerHex = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.028, 6, 6), sigilMat);
      outerHex.rotation.x = Math.PI / 2;
      const innerHex = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 6), eyeMat);
      innerHex.rotation.x = Math.PI / 2;
      innerHex.rotation.z = Math.PI / 6;
      const cursedEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sigilMat);
      cursedEye.scale.set(1.2, 0.8, 0.45);
      cursedEye.position.y = 0.18;

      hexGroup.add(outerHex, innerHex, cursedEye);

      // Dripping downward shadow motes
      const drips = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.2, 0)),
        count: particleCount,
        mode: 'fall',
        shape: 'rune',
        colorStart: recipe.primaryColor,
        colorEnd: recipe.secondaryColor,
        speed: 1.35,
        spreadRadius: 0.52,
        height: 1.75,
        size: 0.26,
        durationSec,
        loop: isPersistent,
      });
      particles.push(drips);
      group.add(drips.object3D);

      const light = tryAddLight(hexGroup.position, recipe.primaryColor, lightBaseIntensity, 4.8);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1 - Math.pow(p, 2.2);
          outerHex.rotation.z += dt * 1.4;
          innerHex.rotation.z -= dt * 2.2;
          cursedEye.rotation.y += dt * 2.6;
          cursedEye.position.y = 0.18 + Math.sin(elapsed * 4.0) * 0.06;
          sigilMat.opacity = 0.9 * fade;
          eyeMat.opacity = 0.92 * fade;
        },
      };
    }

    // =========================================================================
    // 14. HUNGER OF HADAR — Abyssal pitch-black dome + writhing tentacles + eyes
    // =========================================================================
    case 'hunger_abyss': {
      const radius = Math.max(1.0, sizeSq * 0.55);
      const updateDecal = attachHybridGroundDecal(target, radius * 1.08, videoUrl, -0.45);

      const domeMat = createFresnelDomeMaterial(recipe.primaryColor, recipe.secondaryColor, { isVoid: true });
      const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), domeMat);
      domeMesh.position.set(target.x, target.y + Math.min(radius * 0.72, 1.05), target.z);
      group.add(domeMesh);

      const tentacleMat = new THREE.MeshStandardMaterial({
        color: '#090314',
        emissive: new THREE.Color(recipe.primaryColor),
        emissiveIntensity: 0.95,
        roughness: 0.4,
      });

      const tendrilCount = qualityTier === 'low' ? 6 : 10;
      const tendrils: Array<{ mesh: THREE.Mesh; baseYaw: number; phase: number }> = [];
      for (let i = 0; i < tendrilCount; i++) {
        const yaw = (i / tendrilCount) * Math.PI * 2;
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 6; s++) {
          const t = s / 6;
          pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 1.5) * 0.25, t * 0.65, radius * 0.55 + t * radius * 0.68));
        }
        const tMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.075, 5, false), tentacleMat);
        tMesh.position.set(target.x, target.y + 0.35, target.z);
        tMesh.rotation.y = yaw;
        group.add(tMesh);
        tendrils.push({ mesh: tMesh, baseYaw: yaw, phase: i * 0.9 });
      }

      // Blinking abyssal eyes peering from the dark event horizon
      const eyeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(coreColor).multiplyScalar(2.4),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      const eyes: Array<{ mesh: THREE.Mesh; phase: number }> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
        eye.scale.set(1.5, 0.7, 0.7);
        eye.position.set(
          target.x + Math.cos(a) * radius * 0.86,
          target.y + 0.65 + (i % 3) * 0.32,
          target.z + Math.sin(a) * radius * 0.86
        );
        group.add(eye);
        eyes.push({ mesh: eye, phase: i * 1.7 });
      }

      const voidMotes = new ParticleBurst3D({
        origin: target.clone(),
        count: particleCount,
        mode: 'implode',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        spreadRadius: radius * 1.15,
        height: radius * 1.2,
        size: 0.28,
        durationSec,
        loop: isPersistent,
      });
      particles.push(voidMotes);
      group.add(voidMotes.object3D);

      const light = tryAddLight(domeMesh.position, recipe.primaryColor, lightBaseIntensity, radius * 4.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const intro = Math.min(1, elapsed * 3.0);
          const fade = isPersistent ? intro : intro * (1 - Math.pow(p, 2.2));
          domeMat.uniforms.uTime.value = elapsed;
          domeMat.uniforms.uOpacity.value = baseOpacity * fade;
          domeMesh.rotation.y -= dt * 0.65;
          for (const td of tendrils) {
            td.mesh.rotation.y = td.baseYaw + Math.sin(elapsed * 3.2 + td.phase) * 0.22;
            td.mesh.rotation.x = Math.cos(elapsed * 2.6 + td.phase) * 0.14;
            td.mesh.scale.setScalar(Math.max(0.01, fade));
          }
          for (const ey of eyes) {
            const blink = Math.sin(elapsed * 2.4 + ey.phase) > -0.75 ? 1 : 0.08;
            ey.mesh.scale.set(1.5 * fade, 0.7 * blink * fade, 0.7 * fade);
          }
          updateDecal(dt, fade);
        },
      };
    }

    // =========================================================================
    // 15. HASTE / ZEPHYR STRIKE — High-speed spiral wind-shear ribbons
    // =========================================================================
    case 'haste_vortex': {
      const vortexPivot = new THREE.Group();
      vortexPivot.position.copy(target);
      group.add(vortexPivot);

      const windMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.9),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const goldMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(2.0),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      for (let i = 0; i < 4; i++) {
        const pts: THREE.Vector3[] = [];
        const baseA = (i / 4) * Math.PI * 2;
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const a = baseA + t * Math.PI * 2.6;
          const r = 0.68 - t * 0.22;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0.1 + t * 1.65, Math.sin(a) * r));
        }
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.026, 4, false),
          i % 2 === 0 ? windMat : goldMat
        );
        vortexPivot.add(tube);
      }

      const speedMotes = new ParticleBurst3D({
        origin: target.clone(),
        count: particleCount,
        mode: 'spiral',
        shape: 'spark',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        speed: 3.6,
        spreadRadius: 0.72,
        height: 1.9,
        size: 0.26,
        durationSec,
        loop: isPersistent,
      });
      particles.push(speedMotes);
      group.add(speedMotes.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.0, 0)), recipe.primaryColor, lightBaseIntensity, 5.0);

      return {
        light,
        updateFn: (dt, _elapsed, p) => {
          const fade = isPersistent ? 1.0 : 1 - Math.pow(p, 2.0);
          vortexPivot.rotation.y += dt * 7.8;
          windMat.opacity = 0.85 * fade;
          goldMat.opacity = 0.85 * fade;
        },
      };
    }

    // =========================================================================
    // 16. RAGE / FRENZY — Erupting crimson fissure + rising flame tongues
    // =========================================================================
    case 'rage_fissure': {
      const updateDecal = attachHybridGroundDecal(target, 1.05, videoUrl, 0.6);
      spawnAftermathDecal(target, 1.0, recipe.primaryColor, 'crater', 14);

      const flameMat = createVerticalPillarMaterial(coreColor, recipe.primaryColor, recipe.secondaryColor);
      const auraCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 1.9, 18, 1, true), flameMat);
      auraCyl.position.set(target.x, target.y + 0.95, target.z);
      group.add(auraCyl);

      const shockGeo = new THREE.PlaneGeometry(2.6, 2.6);
      shockGeo.rotateX(-Math.PI / 2);
      const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
      const shockMesh = new THREE.Mesh(shockGeo, shockMat);
      shockMesh.position.set(target.x, target.y + 0.08, target.z);
      group.add(shockMesh);

      const furySparks = new ParticleBurst3D({
        origin: target.clone().add(new THREE.Vector3(0, 0.15, 0)),
        count: particleCount,
        mode: 'rise',
        shape: 'spark',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        speed: 3.1,
        spreadRadius: 0.78,
        height: 2.3,
        size: 0.34,
        durationSec,
        loop: isPersistent,
      });
      particles.push(furySparks);
      group.add(furySparks.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.0, 0)), recipe.primaryColor, lightBaseIntensity, 6.0);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          const fade = isPersistent ? 0.9 : 1 - Math.pow(p, 2.0);
          flameMat.uniforms.uTime.value = elapsed * 1.8;
          flameMat.uniforms.uOpacity.value = baseOpacity * fade * 0.85;
          auraCyl.rotation.y += dt * 3.4;
          const pulse = isPersistent ? (elapsed * 0.85) % 1 : p;
          shockMat.uniforms.uProgress.value = pulse;
          shockMat.uniforms.uOpacity.value = baseOpacity * (1 - pulse * 0.5);
          updateDecal(dt, fade);
        },
      };
    }

    // =========================================================================
    // 17. SUNBURST — Blazing overhead solar orb + volumetric 3D god-ray shafts
    // =========================================================================
    case 'sunburst_rays': {
      const radius = Math.max(1.2, sizeSq * 0.55);
      const sunCenter = target.clone().add(new THREE.Vector3(0, 2.1, 0));
      const updateSigil = attachCasterSigil(0.28);
      triggerTargetReaction(0.15);
      fireFloatingText();

      const sunPivot = new THREE.Group();
      sunPivot.position.copy(sunCenter);
      group.add(sunPivot);

      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(coreColor).multiplyScalar(2.6),
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rayMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(1.9),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), coreMat);
      sunPivot.add(sunOrb);

      // 14 radial volumetric 3D god-ray cones piercing outward
      const rayCount = qualityTier === 'low' ? 8 : 14;
      const rayGeo = new THREE.ConeGeometry(0.32, radius * 2.1, 8, 1, true);
      rayGeo.translate(0, radius * 1.05, 0);
      for (let i = 0; i < rayCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / rayCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).normalize();
        const ray = new THREE.Mesh(rayGeo, rayMat);
        ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        sunPivot.add(ray);
      }

      const shockGeo = new THREE.PlaneGeometry(radius * 3.5, radius * 3.5);
      shockGeo.rotateX(-Math.PI / 2);
      const shockMat = createShockwaveRingMaterial(recipe.primaryColor, coreColor);
      const shockMesh = new THREE.Mesh(shockGeo, shockMat);
      shockMesh.position.set(target.x, target.y + 0.08, target.z);
      group.add(shockMesh);

      const solarSparks = new ParticleBurst3D({
        origin: sunCenter.clone(),
        count: particleCount,
        mode: 'burst',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        speed: radius * 2.4,
        spreadRadius: 0.6,
        size: 0.4,
        gravity: -1.2,
        durationSec: durationSec * 0.95,
      });
      particles.push(solarSparks);
      group.add(solarSparks.object3D);

      const light = tryAddLight(sunCenter, recipe.primaryColor, lightBaseIntensity, radius * 7);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          const swell = p < 0.25 ? 0.3 + (p / 0.25) * 0.9 : 1.2 - ((p - 0.25) / 0.75) * 0.3;
          const fade = 1 - Math.pow(p, 2.2);
          sunPivot.scale.setScalar(Math.max(0.05, swell));
          sunPivot.rotation.y += dt * 1.1;
          sunPivot.rotation.x += dt * 0.45;
          coreMat.opacity = 0.98 * fade;
          rayMat.opacity = 0.55 * fade;
          shockMat.uniforms.uProgress.value = Math.min(1, p * 1.35);
          shockMat.uniforms.uOpacity.value = baseOpacity;
        },
      };
    }

    // =========================================================================
    // 18. REVIVIFY / RESURRECTION — Twin ascending radiant DNA-like helix ribbons
    // =========================================================================
    case 'revivify_helix': {
      const updateSigil = attachCasterSigil(0.28);
      fireFloatingText();

      const helixPivot = new THREE.Group();
      helixPivot.position.copy(target);
      group.add(helixPivot);

      const matA = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.primaryColor).multiplyScalar(2.0),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const matB = new THREE.MeshBasicMaterial({
        color: new THREE.Color(recipe.secondaryColor).multiplyScalar(1.9),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      for (let strand = 0; strand < 2; strand++) {
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 20; s++) {
          const t = s / 20;
          const a = strand * Math.PI + t * Math.PI * 4.0;
          const r = 0.65 * (1 - t * 0.35);
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0.1 + t * 3.8, Math.sin(a) * r));
        }
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.045, 6, false),
          strand === 0 ? matA : matB
        );
        helixPivot.add(tube);
      }

      const riseRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 10, 32), matA);
      riseRing.rotation.x = Math.PI / 2;
      riseRing.position.copy(target);
      group.add(riseRing);

      const motes = new ParticleBurst3D({
        origin: target.clone(),
        count: particleCount,
        mode: 'spiral',
        shape: 'rune',
        colorStart: coreColor,
        colorEnd: recipe.primaryColor,
        speed: 2.5,
        spreadRadius: 0.85,
        height: 3.6,
        size: 0.36,
        durationSec,
      });
      particles.push(motes);
      group.add(motes.object3D);

      const light = tryAddLight(target.clone().add(new THREE.Vector3(0, 1.4, 0)), recipe.primaryColor, lightBaseIntensity, 7.5);

      return {
        light,
        updateFn: (dt, elapsed, p) => {
          updateSigil?.(elapsed);
          const fade = Math.sin(p * Math.PI);
          helixPivot.rotation.y += dt * 3.2;
          helixPivot.scale.y = Math.min(1, p * 2.2);
          riseRing.position.y = target.y + 0.15 + p * 3.1;
          riseRing.scale.setScalar(0.85 + Math.sin(p * Math.PI) * 0.45);
          matA.opacity = 0.92 * fade;
          matB.opacity = 0.9 * fade;
        },
      };
    }

    default:
      return null;
  }
}
