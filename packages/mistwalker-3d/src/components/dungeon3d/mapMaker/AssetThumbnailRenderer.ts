import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Shared, lightweight offscreen Three.js studio thumbnail renderer for .GLB assets
 * (Objects, Forged Walls, and 3D Token Minis).
 *
 * Uses a single reusable 160x160 WebGLRenderer + sequential queue so scrolling through
 * 100+ items never spawns multiple WebGL contexts or stalls the main 3D viewport!
 */
const THUMB_SIZE = 160;
const thumbMemoryCache = new Map<string, string>();
const thumbInFlight = new Map<string, Promise<string | null>>();

type QueueJob = {
  url: string;
  resolve: (dataUrl: string | null) => void;
};

const renderQueue: QueueJob[] = [];
let isProcessing = false;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedLoader: GLTFLoader | null = null;

function ensureStudioContext() {
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    sharedRenderer.setSize(THUMB_SIZE, THUMB_SIZE);
    sharedRenderer.setPixelRatio(1);
    sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedRenderer.toneMappingExposure = 1.25;
  }

  if (!sharedScene) {
    sharedScene = new THREE.Scene();
    sharedScene.add(new THREE.AmbientLight(0xe2e8f0, 0.85));
    const key = new THREE.DirectionalLight(0xfff4d6, 2.2);
    key.position.set(3, 5, 4);
    sharedScene.add(key);
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rim.position.set(-4, 2, -3);
    sharedScene.add(rim);
  }

  if (!sharedCamera) {
    sharedCamera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
  }

  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    sharedLoader.setDRACOLoader(draco);
  }
}

async function processNextJob() {
  if (isProcessing) return;
  const job = renderQueue.shift();
  if (!job) return;

  isProcessing = true;
  try {
    ensureStudioContext();
    const renderer = sharedRenderer!;
    const scene = sharedScene!;
    const camera = sharedCamera!;
    const loader = sharedLoader!;

    const gltf = await new Promise<any>((resolve, reject) => {
      loader.load(job.url, resolve, undefined, reject);
    });

    const root: THREE.Object3D = gltf.scene || new THREE.Group();
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const scale = 1.65 / maxDim;

    const pivot = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    pivot.add(root);
    pivot.rotation.y = Math.PI * 0.18;

    scene.add(pivot);
    camera.position.set(0, 0.45, 3.15);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);

    const dataUrl = renderer.domElement.toDataURL('image/webp', 0.82);

    // Clean up geometry & materials immediately to keep GPU memory flat
    scene.remove(pivot);
    pivot.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat?.dispose?.());
      }
    });

    thumbMemoryCache.set(job.url, dataUrl);
    job.resolve(dataUrl);
  } catch {
    job.resolve(null);
  } finally {
    isProcessing = false;
    if (renderQueue.length > 0) {
      setTimeout(processNextJob, 16);
    }
  }
}

/**
 * Returns a cached or lazily rendered 160x160 WebP studio thumbnail for any .GLB URL.
 */
export function requestGlbThumbnail(glbUrl: string): Promise<string | null> {
  if (!glbUrl || typeof window === 'undefined') return Promise.resolve(null);
  const cached = thumbMemoryCache.get(glbUrl);
  if (cached) return Promise.resolve(cached);

  const pending = thumbInFlight.get(glbUrl);
  if (pending) return pending;

  const p = new Promise<string | null>((resolve) => {
    renderQueue.push({ url: glbUrl, resolve });
    processNextJob();
  }).finally(() => {
    thumbInFlight.delete(glbUrl);
  });

  thumbInFlight.set(glbUrl, p);
  return p;
}

export function getCachedGlbThumbnail(glbUrl?: string): string | null {
  if (!glbUrl) return null;
  return thumbMemoryCache.get(glbUrl) || null;
}
