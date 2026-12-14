import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type CameraPresetMode = 'isometric' | 'dramatic' | 'topdown';

/**
 * Cinematic Camera Director for MistWalker 3D:
 * - Smooth preset transitions (Tactical Isometric / Hero Dramatic / Top-Down Command)
 * - Smooth target focus for combat & room events
 * - Visceral micro camera shake on crits, secret doors, and AoE spells
 */
export class CameraDirector3D {
  private desiredPos: THREE.Vector3 | null = null;
  private desiredTarget: THREE.Vector3 | null = null;
  private transitionElapsed = 0;
  private shakeIntensity = 0;
  private shakeTimeLeft = 0;
  private shakeDuration = 0.25;
  private lastShakeOffset = new THREE.Vector3();

  // Directional impact kick & FOV punch
  private kickDir = new THREE.Vector3();
  private kickIntensity = 0;
  private kickTimeLeft = 0;
  private kickDuration = 0.22;
  private lastKickOffset = new THREE.Vector3();

  private fovPunchPeak = 0;
  private fovPunchElapsed = 0;
  private fovPunchDuration = 0.26;
  private lastFovDelta = 0;

  public setPreset(
    preset: CameraPresetMode,
    controls: OrbitControls,
    worldSpan = 18
  ): void {
    const t = controls.target.clone();
    this.desiredTarget = t;
    this.transitionElapsed = 0;
    const minDist = Math.max(2, (controls.minDistance || 2) + 0.5);
    const maxDist = Number.isFinite(controls.maxDistance)
      ? Math.max(minDist, controls.maxDistance - 0.5)
      : 55;
    const dist = Math.max(10, Math.min(28, worldSpan * 0.72));

    let offset: THREE.Vector3;
    if (preset === 'isometric') {
      offset = new THREE.Vector3(0, dist * 0.92, dist * 0.86);
    } else if (preset === 'dramatic') {
      offset = new THREE.Vector3(dist * 0.35, dist * 0.42, dist * 0.68);
    } else {
      // topdown command view — respect OrbitControls minPolarAngle & maxDistance so it never bounces
      const topDist = THREE.MathUtils.clamp(dist * 1.35, minDist, maxDist);
      const phi = Math.max(controls.minPolarAngle + 0.015, 0.05);
      offset = new THREE.Vector3(0, topDist * Math.cos(phi), topDist * Math.sin(phi));
    }

    const clampedLen = THREE.MathUtils.clamp(offset.length(), minDist, maxDist);
    offset.setLength(clampedLen);
    this.desiredPos = t.clone().add(offset);
  }

  public focusOn(
    targetX: number,
    targetY: number,
    targetZ: number,
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls
  ): void {
    const offset = camera.position.clone().sub(controls.target);
    this.desiredTarget = new THREE.Vector3(targetX, targetY, targetZ);
    this.desiredPos = this.desiredTarget.clone().add(offset);
    this.transitionElapsed = 0;
  }

  public cancelTransition(): void {
    this.desiredPos = null;
    this.desiredTarget = null;
    this.transitionElapsed = 0;
  }

  public triggerShake(intensity = 0.22, durationSec = 0.28): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(0.05, durationSec);
    this.shakeTimeLeft = Math.max(this.shakeTimeLeft, durationSec);
  }

  /**
   * Directional camera punch away from an impact vector (more visceral than pure random jitter).
   */
  public triggerDirectionalKick(
    directionWorld: THREE.Vector3,
    intensity = 0.28,
    durationSec = 0.24
  ): void {
    if (directionWorld.lengthSq() > 1e-6) {
      this.kickDir.copy(directionWorld).normalize();
    } else {
      this.kickDir.set(0, 1, 0);
    }
    this.kickIntensity = Math.max(this.kickIntensity, intensity);
    this.kickDuration = Math.max(0.08, durationSec);
    this.kickTimeLeft = Math.max(this.kickTimeLeft, durationSec);
  }

  /**
   * Subtle FOV punch (e.g. +2.5 to +4 deg) that expands on impact and springs smoothly back.
   */
  public triggerFovPunch(deltaDeg = 2.8, durationSec = 0.26): void {
    this.fovPunchPeak = Math.max(this.fovPunchPeak, Math.min(6, Math.abs(deltaDeg)));
    this.fovPunchElapsed = 0;
    this.fovPunchDuration = Math.max(0.1, durationSec);
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls
  ): void {
    // Remove previous frame's transient offsets before applying damping/transitions
    if (this.lastShakeOffset.lengthSq() > 0) {
      camera.position.sub(this.lastShakeOffset);
      this.lastShakeOffset.set(0, 0, 0);
    }
    if (this.lastKickOffset.lengthSq() > 0) {
      camera.position.sub(this.lastKickOffset);
      this.lastKickOffset.set(0, 0, 0);
    }
    if (Math.abs(this.lastFovDelta) > 1e-4) {
      camera.fov -= this.lastFovDelta;
      this.lastFovDelta = 0;
      camera.updateProjectionMatrix();
    }

    if (this.desiredPos && this.desiredTarget) {
      this.transitionElapsed += Math.min(dt, 0.1);
      const lerpAlpha = 1 - Math.exp(-6.5 * Math.min(dt, 0.1));
      camera.position.lerp(this.desiredPos, lerpAlpha);
      controls.target.lerp(this.desiredTarget, lerpAlpha);

      if (
        (camera.position.distanceTo(this.desiredPos) < 0.05 &&
          controls.target.distanceTo(this.desiredTarget) < 0.05) ||
        this.transitionElapsed > 1.35
      ) {
        this.desiredPos = null;
        this.desiredTarget = null;
        this.transitionElapsed = 0;
      }
    }

    if (this.shakeTimeLeft > 0) {
      this.shakeTimeLeft = Math.max(0, this.shakeTimeLeft - dt);
      const decay = this.shakeTimeLeft / this.shakeDuration;
      const amp = this.shakeIntensity * decay * decay;
      this.lastShakeOffset.set(
        (Math.random() - 0.5) * 2 * amp,
        (Math.random() - 0.5) * 1.4 * amp,
        (Math.random() - 0.5) * 2 * amp
      );
      camera.position.add(this.lastShakeOffset);
      if (this.shakeTimeLeft <= 0) {
        this.shakeIntensity = 0;
      }
    }

    if (this.kickTimeLeft > 0) {
      this.kickTimeLeft = Math.max(0, this.kickTimeLeft - dt);
      const t = 1 - this.kickTimeLeft / this.kickDuration;
      // Fast snap-out followed by smooth spring return
      const curve = Math.sin(t * Math.PI) * (1 - t * 0.35);
      this.lastKickOffset.copy(this.kickDir).multiplyScalar(this.kickIntensity * curve);
      camera.position.add(this.lastKickOffset);
      if (this.kickTimeLeft <= 0) {
        this.kickIntensity = 0;
      }
    }

    if (this.fovPunchPeak > 0.001) {
      this.fovPunchElapsed += dt;
      const p = Math.min(1, this.fovPunchElapsed / this.fovPunchDuration);
      const curve = Math.sin(p * Math.PI) * (1 - p * 0.25);
      this.lastFovDelta = this.fovPunchPeak * curve;
      camera.fov += this.lastFovDelta;
      camera.updateProjectionMatrix();
      if (p >= 1) {
        this.fovPunchPeak = 0;
      }
    }
  }
}
