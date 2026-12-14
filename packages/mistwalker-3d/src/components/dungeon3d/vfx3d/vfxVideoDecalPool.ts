import * as THREE from 'three';

/**
 * Pooled HTML5 Video -> THREE.VideoTexture manager for MistWalker 3.0 /jb2a/*.webm
 * ground decals, floor runes, and D&D 5e condition rings.
 *
 * Gracefully falls back to a procedural glowing rune ring if a video URL fails to load
 * or is unavailable in the current environment.
 */

interface PooledVideoEntry {
  url: string;
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  refCount: number;
  ready: boolean;
  failed: boolean;
}

class VideoDecalPoolManager {
  private entries = new Map<string, PooledVideoEntry>();

  public acquire(url: string): { texture: THREE.VideoTexture | null; isReady: () => boolean; hasFailed: () => boolean } {
    if (!url || typeof document === 'undefined') {
      return { texture: null, isReady: () => false, hasFailed: () => true };
    }

    let entry = this.entries.get(url);
    if (!entry) {
      const video = document.createElement('video');
      video.src = url;
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';

      const texture = new THREE.VideoTexture(video);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.colorSpace = THREE.SRGBColorSpace;

      entry = {
        url,
        video,
        texture,
        refCount: 0,
        ready: false,
        failed: false,
      };

      const targetEntry = entry;
      video.addEventListener('canplay', () => {
        targetEntry.ready = true;
        targetEntry.failed = false;
        video.play().catch(() => {});
      });
      video.addEventListener('error', () => {
        targetEntry.failed = true;
      });

      video.load();
      video.play().catch(() => {});
      this.entries.set(url, entry);
    }

    entry.refCount++;
    if (entry.ready && entry.video.paused) {
      entry.video.play().catch(() => {});
    }

    const captured = entry;
    return {
      texture: captured.texture,
      isReady: () => captured.ready,
      hasFailed: () => captured.failed,
    };
  }

  public release(url: string) {
    const entry = this.entries.get(url);
    if (!entry) return;
    entry.refCount = Math.max(0, entry.refCount - 1);
    if (entry.refCount === 0) {
      try {
        entry.video.pause();
      } catch {
        // ignore
      }
    }
  }

  public disposeAll() {
    for (const entry of this.entries.values()) {
      try {
        entry.video.pause();
        entry.video.removeAttribute('src');
        entry.video.load();
      } catch {
        // ignore
      }
      entry.texture.dispose();
    }
    this.entries.clear();
  }
}

export const videoDecalPool = new VideoDecalPoolManager();

/**
 * Creates a procedural fallback arcane rune texture on an offscreen canvas
 * so ground decals & condition rings still look crisp even before/without WebM video load.
 */
const fallbackRuneCache = new Map<string, THREE.CanvasTexture>();

export function getProceduralRuneTexture(primaryColor: string, secondaryColor: string): THREE.CanvasTexture {
  const key = `${primaryColor}_${secondaryColor}`;
  const cached = fallbackRuneCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    // Soft radial aura
    const grad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.48);
    grad.addColorStop(0, `${primaryColor}55`);
    grad.addColorStop(0.65, `${secondaryColor}33`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Outer & inner arcane rings
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Geometric rune star
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(a) * size * 0.34;
      const y = cy + Math.sin(a) * size * 0.34;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  fallbackRuneCache.set(key, tex);
  return tex;
}
