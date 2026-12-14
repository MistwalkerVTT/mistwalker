import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

export type TransformGizmoMode = 'translate' | 'rotate' | 'scale';

export interface TransformGizmoHandle {
  controls: TransformControls;
  helper: THREE.Object3D;
  attach: (object: THREE.Object3D | null) => void;
  setMode: (mode: TransformGizmoMode) => void;
  setSnap: (enabled: boolean) => void;
  isDragging: () => boolean;
  isPointerOver: () => boolean;
  dispose: () => void;
}

export interface CreateTransformGizmoOptions {
  camera: THREE.Camera;
  domElement: HTMLElement;
  scene: THREE.Scene;
  onDraggingChanged: (dragging: boolean) => void;
  onTransformCommit: (object: THREE.Object3D) => void;
}

/**
 * Interactive 3D Transform Gizmo (Move arrows, 3-axis Rotate rings, Uniform/Axis Scale handles)
 * built on Three.js r186 TransformControls (`getHelper()`).
 */
export function createTransformGizmo3D({
  camera,
  domElement,
  scene,
  onDraggingChanged,
  onTransformCommit,
}: CreateTransformGizmoOptions): TransformGizmoHandle {
  const controls = new TransformControls(camera, domElement);
  controls.setSize(0.85);
  controls.setSpace('local');

  const helper = controls.getHelper();
  helper.visible = false;
  scene.add(helper);

  let dragging = false;

  const handleDraggingChanged = (event: { value: unknown }) => {
    const nextDragging = Boolean(event.value);
    const wasDragging = dragging;
    dragging = nextDragging;
    onDraggingChanged(nextDragging);
    if (wasDragging && !nextDragging && controls.object) {
      onTransformCommit(controls.object);
    }
  };

  controls.addEventListener('dragging-changed', handleDraggingChanged);

  return {
    controls,
    helper,
    attach(object: THREE.Object3D | null) {
      if (!object) {
        controls.detach();
        helper.visible = false;
        return;
      }
      controls.attach(object);
      helper.visible = true;
    },
    setMode(mode: TransformGizmoMode) {
      controls.setMode(mode);
      // World space feels most natural for Move (floor X/Z + vertical Y); local space for Rotate & Stretch
      controls.setSpace(mode === 'translate' ? 'world' : 'local');
    },
    setSnap(enabled: boolean) {
      if (enabled) {
        controls.setTranslationSnap(0.5);
        controls.setRotationSnap(Math.PI / 12); // 15 deg
        controls.setScaleSnap(0.1);
      } else {
        controls.setTranslationSnap(null);
        controls.setRotationSnap(null);
        controls.setScaleSnap(null);
      }
    },
    isDragging() {
      return dragging;
    },
    isPointerOver() {
      return Boolean(controls.object && controls.axis !== null);
    },
    dispose() {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
      controls.detach();
      scene.remove(helper);
      controls.dispose();
    },
  };
}
