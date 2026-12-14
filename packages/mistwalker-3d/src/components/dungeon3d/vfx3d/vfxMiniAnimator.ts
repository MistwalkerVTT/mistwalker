import * as THREE from 'three';
import type { LoadedMini } from '../mini3dLoader';
import type { MiniChoreographyKind } from './vfxTypes';

/**
 * Procedural Rigid-Body Mini Combat Choreography Engine.
 * Animates static STL, GLB, and 2D Standee minis without requiring skeletal rigs:
 *  - Local-axis YXZ orientation so pitch/roll always align with facing direction
 *  - Volume-preserving squash-and-stretch + follow-through
 *  - Hit-stop (impact freeze-frames) for heavy cleaves, smites, and crits
 *  - Outcome-aware target reactions: hit, crit, miss (sidestep dodge), block (brace), kill (topple)
 *  - Spellcast levitation, teleport blink, and Wild Shape / Enlarge scale pulse
 */

export type CombatHitOutcome = 'hit' | 'crit' | 'miss' | 'block' | 'kill';

type InternalMiniAnimKind =
  | MiniChoreographyKind
  | 'target_recoil'
  | 'target_crit'
  | 'target_dodge'
  | 'target_block'
  | 'target_kill';

interface ActiveMiniAnim {
  mini: LoadedMini;
  kind: InternalMiniAnimKind;
  elapsed: number;
  duration: number;
  basePos: THREE.Vector3;
  baseScale: THREE.Vector3;
  baseRotY: number;
  baseRotOrder: THREE.EulerOrder;
  targetPos?: THREE.Vector3;
  flashColor?: THREE.Color;
  emissiveBackups: Array<{ mat: THREE.MeshStandardMaterial; color: THREE.Color; intensity: number }>;
  dodgeSign?: number;
}

function captureEmissiveMaterials(group: THREE.Group) {
  const backups: Array<{ mat: THREE.MeshStandardMaterial; color: THREE.Color; intensity: number }> = [];
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = (obj as THREE.Mesh).material;
      const mats = Array.isArray(m) ? m : [m];
      for (const mat of mats) {
        if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const std = mat as THREE.MeshStandardMaterial;
          backups.push({
            mat: std,
            color: std.emissive.clone(),
            intensity: std.emissiveIntensity,
          });
        }
      }
    }
  });
  return backups;
}

function restoreEmissive(anim: ActiveMiniAnim) {
  for (const b of anim.emissiveBackups) {
    b.mat.emissive.copy(b.color);
    b.mat.emissiveIntensity = b.intensity;
  }
}

export class MiniAnimator3D {
  private active = new Map<string, ActiveMiniAnim>();
  private hitstopRemaining = 0;

  public hasActiveAnimations(): boolean {
    return this.active.size > 0 || this.hitstopRemaining > 0;
  }

  public isAnimating(miniId: string): boolean {
    return this.active.has(miniId);
  }

  /**
   * Brief impact freeze-frame (typically 0.045 - 0.07s) that pauses mini lunge/recoil
   * right at contact while sparks and camera shake continue running.
   */
  public triggerHitstop(durationSec = 0.055) {
    this.hitstopRemaining = Math.max(this.hitstopRemaining, Math.min(0.12, durationSec));
  }

  public isHitstopped(): boolean {
    return this.hitstopRemaining > 0;
  }

  public triggerCaster(
    mini: LoadedMini,
    kind: MiniChoreographyKind,
    targetPos?: THREE.Vector3,
    accentColor?: string
  ) {
    if (kind === 'none') return;
    this.cancelMini(mini.id);

    const durationMap: Record<MiniChoreographyKind, number> = {
      none: 0.1,
      melee_lunge: 0.48,
      heavy_cleave: 0.64,
      rapid_flurry: 0.68,
      ranged_shot: 0.42,
      spell_cast: 0.68,
      teleport_blink: 0.72,
      scale_enlarge: 0.85,
      scale_wildshape: 0.9,
      buff_pulse: 0.55,
    };

    const anim: ActiveMiniAnim = {
      mini,
      kind,
      elapsed: 0,
      duration: durationMap[kind] ?? 0.5,
      basePos: mini.group.position.clone(),
      baseScale: mini.group.scale.clone(),
      baseRotY: mini.group.rotation.y,
      baseRotOrder: mini.group.rotation.order,
      targetPos: targetPos?.clone(),
      flashColor: accentColor ? new THREE.Color(accentColor) : new THREE.Color('#38bdf8'),
      emissiveBackups: captureEmissiveMaterials(mini.group),
    };

    // Use YXZ order so local pitch (X) and roll (Z) always align with mini facing (Y)
    mini.group.rotation.order = 'YXZ';

    if (targetPos) {
      const dx = targetPos.x - anim.basePos.x;
      const dz = targetPos.z - anim.basePos.z;
      if (dx * dx + dz * dz > 0.01) {
        mini.group.rotation.y = Math.atan2(dx, dz);
      }
    }

    this.active.set(mini.id, anim);
    if (kind === 'spell_cast' || kind === 'buff_pulse') {
      mini.playAnimation?.('cast', { loop: false });
    } else if (
      kind === 'melee_lunge' ||
      kind === 'heavy_cleave' ||
      kind === 'rapid_flurry' ||
      kind === 'ranged_shot'
    ) {
      mini.playAnimation?.('attack', { loop: false });
    }
  }

  public triggerTargetRecoil(mini: LoadedMini, fromPos: THREE.Vector3, flashColor = '#ef4444', delaySec = 0) {
    this.triggerTargetOutcome(mini, fromPos, 'hit', flashColor, delaySec);
  }

  public triggerTargetOutcome(
    mini: LoadedMini,
    fromPos: THREE.Vector3,
    outcome: CombatHitOutcome,
    flashColor = '#ef4444',
    delaySec = 0
  ) {
    this.cancelMini(mini.id);
    const kindMap: Record<CombatHitOutcome, InternalMiniAnimKind> = {
      hit: 'target_recoil',
      crit: 'target_crit',
      miss: 'target_dodge',
      block: 'target_block',
      kill: 'target_kill',
    };
    const durMap: Record<CombatHitOutcome, number> = {
      hit: 0.42,
      crit: 0.56,
      miss: 0.38,
      block: 0.34,
      kill: 0.72,
    };

    const anim: ActiveMiniAnim = {
      mini,
      kind: kindMap[outcome],
      elapsed: -Math.max(0, delaySec),
      duration: durMap[outcome],
      basePos: mini.group.position.clone(),
      baseScale: mini.group.scale.clone(),
      baseRotY: mini.group.rotation.y,
      baseRotOrder: mini.group.rotation.order,
      targetPos: fromPos.clone(),
      flashColor: new THREE.Color(outcome === 'block' ? '#fde68a' : flashColor),
      emissiveBackups: captureEmissiveMaterials(mini.group),
      dodgeSign: Math.random() > 0.5 ? 1 : -1,
    };

    mini.group.rotation.order = 'YXZ';
    this.active.set(mini.id, anim);
    if (outcome === 'kill') {
      mini.playAnimation?.('death', { loop: false });
    } else if (outcome === 'hit' || outcome === 'crit') {
      mini.playAnimation?.('hit', { loop: false });
    }
  }

  public cancelMini(miniId: string) {
    const existing = this.active.get(miniId);
    if (!existing) return;
    existing.mini.group.position.copy(existing.basePos);
    existing.mini.group.scale.copy(existing.baseScale);
    existing.mini.group.rotation.x = 0;
    existing.mini.group.rotation.z = 0;
    existing.mini.group.rotation.order = existing.baseRotOrder;
    restoreEmissive(existing);
    this.active.delete(miniId);
  }

  public update(dt: number): boolean {
    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining = Math.max(0, this.hitstopRemaining - dt);
      return true;
    }

    if (this.active.size === 0) return false;
    const finished: string[] = [];

    for (const [id, anim] of this.active.entries()) {
      anim.elapsed += dt;
      if (anim.elapsed < 0) continue; // delayed recoil waiting for projectile/slash impact

      const t = Math.min(1, anim.elapsed / anim.duration);
      const g = anim.mini.group;
      const bs = anim.baseScale;

      // World direction vector toward target (or forward)
      const dir = new THREE.Vector3(0, 0, 1);
      if (anim.targetPos) {
        dir.subVectors(anim.targetPos, anim.basePos);
        dir.y = 0;
        if (dir.lengthSq() > 0.0001) dir.normalize();
      }
      const side = new THREE.Vector3(-dir.z, 0, dir.x);

      if (anim.kind === 'melee_lunge' || anim.kind === 'heavy_cleave') {
        const isHeavy = anim.kind === 'heavy_cleave';
        const lungeDist = isHeavy ? 0.62 : 0.44;
        let offset = 0;
        let pitch = 0;
        let roll = 0;
        let lift = 0;
        let squashY = 1.0;

        if (t < 0.25) {
          // Anticipation wind-up with subtle crouch squash
          const k = t / 0.25;
          const ease = Math.sin(k * Math.PI * 0.5);
          offset = -0.16 * ease;
          pitch = -(isHeavy ? 0.26 : 0.18) * ease;
          roll = (isHeavy ? -0.16 : -0.08) * ease;
          squashY = 1.0 - (isHeavy ? 0.14 : 0.08) * ease;
        } else if (t < 0.52) {
          // Explosive forward lunge with stretch
          const k = (t - 0.25) / 0.27;
          const ease = Math.sin(k * Math.PI * 0.5);
          offset = THREE.MathUtils.lerp(-0.16, lungeDist, ease);
          pitch = THREE.MathUtils.lerp(isHeavy ? -0.26 : -0.18, isHeavy ? 0.3 : 0.24, k);
          roll = THREE.MathUtils.lerp(isHeavy ? -0.16 : -0.08, isHeavy ? 0.18 : 0.1, k);
          lift = Math.sin(k * Math.PI) * (isHeavy ? 0.32 : 0.14);
          squashY = 1.0 + Math.sin(k * Math.PI) * (isHeavy ? 0.14 : 0.08);
        } else {
          // Follow-through settle back to stance
          const k = (t - 0.52) / 0.48;
          const ease = 1 - Math.pow(1 - k, 2.2);
          offset = THREE.MathUtils.lerp(lungeDist, 0, ease);
          pitch = THREE.MathUtils.lerp(isHeavy ? 0.3 : 0.24, 0, ease);
          roll = THREE.MathUtils.lerp(isHeavy ? 0.18 : 0.1, 0, ease);
          squashY = 1.0 - Math.sin(k * Math.PI) * 0.05;
        }
        const squashXZ = 1.0 / Math.sqrt(Math.max(0.6, squashY));
        g.position.set(anim.basePos.x + dir.x * offset, anim.basePos.y + lift, anim.basePos.z + dir.z * offset);
        g.scale.set(bs.x * squashXZ, bs.y * squashY, bs.z * squashXZ);
        g.rotation.x = pitch;
        g.rotation.z = roll;
      } else if (anim.kind === 'rapid_flurry') {
        const jab = Math.abs(Math.sin(t * Math.PI * 3.0));
        const offset = jab * 0.36;
        const twist = Math.sin(t * Math.PI * 6.0) * 0.24;
        const stretch = 1.0 + jab * 0.07;
        const inv = 1.0 / Math.sqrt(stretch);
        g.position.set(anim.basePos.x + dir.x * offset, anim.basePos.y + jab * 0.09, anim.basePos.z + dir.z * offset);
        g.scale.set(bs.x * inv, bs.y * stretch, bs.z * inv);
        g.rotation.x = jab * 0.16;
        g.rotation.z = twist;
      } else if (anim.kind === 'ranged_shot') {
        const kick = t < 0.38 ? -0.14 * (t / 0.38) : -0.2 * Math.sin(((t - 0.38) / 0.62) * Math.PI);
        const squashY = t < 0.38 ? 1.0 - 0.06 * (t / 0.38) : 1.0 + 0.05 * Math.sin(((t - 0.38) / 0.62) * Math.PI);
        const inv = 1.0 / Math.sqrt(squashY);
        g.position.set(anim.basePos.x + dir.x * kick, anim.basePos.y, anim.basePos.z + dir.z * kick);
        g.scale.set(bs.x * inv, bs.y * squashY, bs.z * inv);
        g.rotation.x = kick * 0.7;
      } else if (anim.kind === 'spell_cast' || anim.kind === 'buff_pulse') {
        const arc = Math.sin(t * Math.PI);
        const stretch = 1.0 + arc * 0.08;
        const inv = 1.0 / Math.sqrt(stretch);
        g.position.set(anim.basePos.x, anim.basePos.y + arc * 0.26, anim.basePos.z);
        g.scale.set(bs.x * inv, bs.y * stretch, bs.z * inv);
        g.rotation.x = -arc * 0.12; // subtle arcane lean-back while channeling
        const pulse = arc * 0.95;
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + pulse;
        }
      } else if (anim.kind === 'teleport_blink') {
        const s = t < 0.5 ? 1.0 - t * 1.9 : (t - 0.5) * 2.0;
        const clamped = Math.max(0.05, s);
        g.scale.set(bs.x * clamped, bs.y * (1.0 + (1.0 - clamped) * 0.9), bs.z * clamped);
        const glow = Math.sin(t * Math.PI) * 1.3;
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + glow;
        }
      } else if (anim.kind === 'scale_enlarge' || anim.kind === 'scale_wildshape') {
        const pulse = Math.sin(t * Math.PI);
        const scaleBoost = 1.0 + pulse * 0.35;
        g.scale.copy(bs).multiplyScalar(scaleBoost);
        g.position.set(anim.basePos.x, anim.basePos.y + pulse * 0.22, anim.basePos.z);
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + pulse * 1.1;
        }
      } else if (anim.kind === 'target_dodge') {
        // Quick lateral sidestep + lean away without red hit flash
        const dodge = Math.sin(t * Math.PI);
        const sgn = anim.dodgeSign ?? 1;
        g.position.set(
          anim.basePos.x + side.x * dodge * 0.34 * sgn,
          anim.basePos.y + dodge * 0.08,
          anim.basePos.z + side.z * dodge * 0.34 * sgn
        );
        g.rotation.z = -dodge * 0.26 * sgn;
      } else if (anim.kind === 'target_block') {
        // Braced parry stance: minimal knockback + brief golden metallic rim flash
        const brace = Math.sin(t * Math.PI);
        g.position.set(
          anim.basePos.x - dir.x * brace * 0.1,
          anim.basePos.y,
          anim.basePos.z - dir.z * brace * 0.1
        );
        g.scale.set(bs.x * (1 + brace * 0.06), bs.y * (1 - brace * 0.08), bs.z * (1 + brace * 0.06));
        const flash = Math.max(0, 1.0 - t * 3.0) * 1.1;
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + flash;
        }
      } else if (anim.kind === 'target_recoil' || anim.kind === 'target_crit') {
        const isCrit = anim.kind === 'target_crit';
        const jolt = Math.sin(t * Math.PI);
        const knockback = -jolt * (isCrit ? 0.42 : 0.26);
        const squashY = 1.0 - jolt * (isCrit ? 0.16 : 0.09);
        const inv = 1.0 / Math.sqrt(Math.max(0.65, squashY));
        g.position.set(
          anim.basePos.x + dir.x * knockback,
          anim.basePos.y + jolt * (isCrit ? 0.16 : 0.08),
          anim.basePos.z + dir.z * knockback
        );
        g.scale.set(bs.x * inv, bs.y * squashY, bs.z * inv);
        g.rotation.x = -jolt * (isCrit ? 0.28 : 0.14);
        g.rotation.z = Math.sin(t * Math.PI * (isCrit ? 4 : 3)) * (isCrit ? 0.2 : 0.14) * (1 - t);
        const flash = Math.max(0, 1.0 - t * (isCrit ? 1.8 : 2.2)) * (isCrit ? 2.0 : 1.35);
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + flash;
        }
      } else if (anim.kind === 'target_kill') {
        // Dramatic killing-blow knockback + topple + fading hit flash
        const ease = 1 - Math.pow(1 - t, 2.4);
        const knockback = -ease * 0.46;
        g.position.set(
          anim.basePos.x + dir.x * knockback,
          anim.basePos.y + Math.sin(t * Math.PI) * 0.14,
          anim.basePos.z + dir.z * knockback
        );
        g.rotation.x = -ease * 1.15;
        g.rotation.z = Math.sin(t * Math.PI * 2) * 0.18 * (1 - t);
        const flash = Math.max(0, 1.0 - t * 2.0) * 1.8;
        for (const b of anim.emissiveBackups) {
          b.mat.emissive.copy(anim.flashColor!);
          b.mat.emissiveIntensity = b.intensity + flash;
        }
      }

      if (t >= 1) {
        g.position.copy(anim.basePos);
        g.scale.copy(bs);
        g.rotation.x = 0;
        g.rotation.z = 0;
        g.rotation.order = anim.baseRotOrder;
        restoreEmissive(anim);
        finished.push(id);
      }
    }

    for (const id of finished) {
      this.active.delete(id);
    }

    return this.active.size > 0 || this.hitstopRemaining > 0;
  }

  public disposeAll() {
    this.hitstopRemaining = 0;
    for (const id of Array.from(this.active.keys())) {
      this.cancelMini(id);
    }
  }
}
