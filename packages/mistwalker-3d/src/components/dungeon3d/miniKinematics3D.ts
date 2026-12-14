import * as THREE from 'three';
import type { LoadedMini } from './mini3dLoader';

interface WalkAnim {
  mini: LoadedMini;
  waypoints: Array<{ x: number; y: number; z: number }>;
  segmentIdx: number;
  segmentT: number;
  speedUnitsPerSec: number;
  stepAccum: number;
  onStep?: () => void;
  onComplete?: () => void;
}

interface LungeAnim {
  mini: LoadedMini;
  origin: THREE.Vector3;
  targetDir: THREE.Vector3;
  elapsed: number;
  duration: number;
  onImpact?: () => void;
  impactFired: boolean;
}

interface RecoilAnim {
  mini: LoadedMini;
  origin: THREE.Vector3;
  pushDir: THREE.Vector3;
  elapsed: number;
  duration: number;
}

/**
 * Procedural Video-Game Kinematics ("Juice") Controller for 3D GLB/STL Minis:
 * - Smooth A* walk cycles with stride bob, hip sway, turn-to-face, and footstep audio
 * - Subtle idle breathing & flying hover
 * - Kinetic attack lunges, hitstop freeze-frame, knockback recoil, and death topple
 */
export class MiniKinematics3D {
  private walks = new Map<string, WalkAnim>();
  private lunges = new Map<string, LungeAnim>();
  private recoils = new Map<string, RecoilAnim>();
  private deadIds = new Set<string>();
  private hitstopLeft = 0;

  public triggerHitstop(durationSec = 0.055): void {
    this.hitstopLeft = Math.max(this.hitstopLeft, durationSec);
  }

  public startWalk(
    mini: LoadedMini,
    waypoints: Array<{ x: number; y: number; z: number }>,
    options?: { speed?: number; onStep?: () => void; onComplete?: () => void }
  ): void {
    if (waypoints.length === 0) {
      options?.onComplete?.();
      return;
    }
    const startPt = {
      x: mini.group.position.x,
      y: mini.group.position.y,
      z: mini.group.position.z,
    };
    this.walks.set(mini.id, {
      mini,
      waypoints: [startPt, ...waypoints],
      segmentIdx: 0,
      segmentT: 0,
      speedUnitsPerSec: options?.speed ?? 6.2,
      stepAccum: 0,
      onStep: options?.onStep,
      onComplete: options?.onComplete,
    });
    mini.playAnimation?.('walk', { loop: true });
  }

  public startAttackLunge(
    mini: LoadedMini,
    targetWorldPos: THREE.Vector3,
    onImpact?: () => void
  ): void {
    const dir = targetWorldPos.clone().sub(mini.group.position);
    dir.y = 0;
    if (dir.lengthSq() > 0.001) {
      dir.normalize();
      mini.group.rotation.y = Math.atan2(dir.x, dir.z);
    } else {
      dir.set(0, 0, 1);
    }
    this.lunges.set(mini.id, {
      mini,
      origin: mini.group.position.clone(),
      targetDir: dir,
      elapsed: 0,
      duration: 0.34,
      onImpact,
      impactFired: false,
    });
    mini.playAnimation?.('attack', { loop: false });
  }

  public startHitRecoil(mini: LoadedMini, fromWorldPos: THREE.Vector3): void {
    const dir = mini.group.position.clone().sub(fromWorldPos);
    dir.y = 0;
    if (dir.lengthSq() > 0.001) dir.normalize();
    else dir.set(0, 0, -1);

    this.recoils.set(mini.id, {
      mini,
      origin: mini.group.position.clone(),
      pushDir: dir,
      elapsed: 0,
      duration: 0.24,
    });
    mini.playAnimation?.('hit', { loop: false });
  }

  public markDead(miniId: string): void {
    this.deadIds.add(miniId);
    this.walks.delete(miniId);
    this.lunges.delete(miniId);
  }

  public clearAll(): void {
    this.walks.clear();
    this.lunges.clear();
    this.recoils.clear();
    this.deadIds.clear();
    this.hitstopLeft = 0;
  }

  public isWalking(miniId?: string): boolean {
    if (miniId) return this.walks.has(miniId);
    return this.walks.size > 0;
  }

  public update(
    dt: number,
    elapsedSec: number,
    allMinis: LoadedMini[],
    isExternallyAnimated?: (miniId: string) => boolean
  ): void {
    if (this.hitstopLeft > 0) {
      this.hitstopLeft = Math.max(0, this.hitstopLeft - dt);
      return;
    }

    // 1. Update walking minis
    for (const [id, anim] of Array.from(this.walks.entries())) {
      const a = anim.waypoints[anim.segmentIdx];
      const b = anim.waypoints[anim.segmentIdx + 1];
      if (!b) {
        this.walks.delete(id);
        anim.mini.group.rotation.z = 0;
        anim.mini.playAnimation?.('idle', { loop: true });
        anim.onComplete?.();
        continue;
      }

      const segDist = Math.max(0.05, Math.hypot(b.x - a.x, b.z - a.z));
      anim.segmentT += (anim.speedUnitsPerSec * dt) / segDist;
      anim.stepAccum += anim.speedUnitsPerSec * dt;

      if (anim.stepAccum >= 0.85) {
        anim.stepAccum = 0;
        anim.onStep?.();
      }

      // Smooth turn-to-face movement vector
      const targetYaw = Math.atan2(b.x - a.x, b.z - a.z);
      const curYaw = anim.mini.group.rotation.y;
      let diff = targetYaw - curYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      anim.mini.group.rotation.y = curYaw + diff * Math.min(1, dt * 14);

      if (anim.segmentT >= 1) {
        anim.segmentIdx++;
        anim.segmentT = 0;
        anim.mini.group.position.set(b.x, b.y, b.z);
        anim.mini.gridX = b.x;
        anim.mini.gridZ = b.z;
        if (anim.segmentIdx >= anim.waypoints.length - 1) {
          this.walks.delete(id);
          anim.mini.group.rotation.z = 0;
          anim.mini.playAnimation?.('idle', { loop: true });
          anim.onComplete?.();
        }
      } else {
        const t = anim.segmentT;
        const x = THREE.MathUtils.lerp(a.x, b.x, t);
        const y = THREE.MathUtils.lerp(a.y, b.y, t);
        const z = THREE.MathUtils.lerp(a.z, b.z, t);
        const hasRig = Boolean(anim.mini.hasSkeletalAnimations);
        const strideBob = hasRig ? 0 : Math.abs(Math.sin(t * Math.PI * 2)) * 0.12;
        anim.mini.group.position.set(x, y + strideBob, z);
        anim.mini.group.rotation.z = hasRig ? 0 : Math.sin(t * Math.PI * 2) * 0.08;
        anim.mini.gridX = x;
        anim.mini.gridZ = z;
      }
    }

    // 2. Update attack lunges
    for (const [id, anim] of Array.from(this.lunges.entries())) {
      anim.elapsed += dt;
      const p = Math.min(1, anim.elapsed / anim.duration);
      // Anticipation back -> sharp forward strike -> ease return
      let offset = 0;
      if (p < 0.25) {
        offset = -0.18 * (p / 0.25);
      } else if (p < 0.55) {
        const strikeT = (p - 0.25) / 0.3;
        offset = -0.18 + 0.72 * Math.sin(strikeT * Math.PI * 0.5);
        if (!anim.impactFired && strikeT >= 0.8) {
          anim.impactFired = true;
          anim.onImpact?.();
        }
      } else {
        const retT = (p - 0.55) / 0.45;
        offset = 0.54 * (1 - retT);
      }
      anim.mini.group.position.set(
        anim.origin.x + anim.targetDir.x * offset,
        anim.origin.y + Math.max(0, offset) * 0.14,
        anim.origin.z + anim.targetDir.z * offset
      );
      if (p >= 1) {
        anim.mini.group.position.copy(anim.origin);
        this.lunges.delete(id);
      }
    }

    // 3. Update hit recoils
    for (const [id, anim] of Array.from(this.recoils.entries())) {
      anim.elapsed += dt;
      const p = Math.min(1, anim.elapsed / anim.duration);
      const kick = Math.sin(p * Math.PI) * 0.24;
      anim.mini.group.position.set(
        anim.origin.x + anim.pushDir.x * kick,
        anim.origin.y + kick * 0.1,
        anim.origin.z + anim.pushDir.z * kick
      );
      anim.mini.group.rotation.z = Math.sin(p * Math.PI) * 0.16;
      if (p >= 1) {
        anim.mini.group.position.copy(anim.origin);
        anim.mini.group.rotation.z = 0;
        this.recoils.delete(id);
      }
    }

    // 4. Subtle idle breathing & smooth death topple for all minis
    for (let i = 0; i < allMinis.length; i++) {
      const m = allMinis[i];
      if (this.deadIds.has(m.id)) {
        m.group.rotation.z += (Math.PI * 0.48 - m.group.rotation.z) * Math.min(1, dt * 8);
        m.group.scale.y = Math.max(0.75, m.group.scale.y - dt * 0.4);
        continue;
      }
      if (
        !this.walks.has(m.id) &&
        !this.lunges.has(m.id) &&
        !this.recoils.has(m.id) &&
        !isExternallyAnimated?.(m.id)
      ) {
        const breath = 1 + Math.sin(elapsedSec * 2.4 + i * 1.1) * 0.018;
        const bx = Number(m.group.userData?.baseScaleX ?? 1);
        const by = Number(m.group.userData?.baseScaleY ?? 1);
        const bz = Number(m.group.userData?.baseScaleZ ?? 1);
        m.group.scale.set(bx, by * breath, bz);
      }
    }
  }
}
