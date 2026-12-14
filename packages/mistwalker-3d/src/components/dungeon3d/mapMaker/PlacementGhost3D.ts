import * as THREE from 'three';

export interface PlacementGhostHandle {
  group: THREE.Group;
  update: (opts: {
    visible: boolean;
    worldX: number;
    worldZ: number;
    rotationY: number;
    footprintSquares?: number;
    colorHex?: number;
  }) => void;
  dispose: () => void;
}

/**
 * Translucent 3D Ghost Placement Cursor (footprint ring + forward-facing directional arrow)
 * that tracks the mouse on the floor whenever an asset is armed from the Thumbnail Menu.
 */
export function createPlacementGhost3D(): PlacementGhostHandle {
  const group = new THREE.Group();
  group.name = 'builder-placement-ghost';
  group.visible = false;

  const ringGeo = new THREE.RingGeometry(0.42, 0.5, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  const discGeo = new THREE.CircleGeometry(0.42, 36);
  const discMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  group.add(disc);

  // Forward-facing directional arrow so the user sees exact facing rotation (press R to rotate)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.72);
  arrowShape.lineTo(0.22, 0.36);
  arrowShape.lineTo(0.08, 0.36);
  arrowShape.lineTo(0.08, 0.12);
  arrowShape.lineTo(-0.08, 0.12);
  arrowShape.lineTo(-0.08, 0.36);
  arrowShape.lineTo(-0.22, 0.36);
  arrowShape.closePath();

  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const arrow = new THREE.Mesh(arrowGeo, arrowMat);
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.y = 0.06;
  group.add(arrow);

  return {
    group,
    update({ visible, worldX, worldZ, rotationY, footprintSquares = 1, colorHex = 0x38bdf8 }) {
      group.visible = visible;
      if (!visible) return;
      group.position.set(worldX, 0, worldZ);
      group.rotation.y = rotationY;
      const s = Math.max(0.65, footprintSquares);
      group.scale.set(s, 1, s);
      ringMat.color.setHex(colorHex);
      discMat.color.setHex(colorHex);
    },
    dispose() {
      ringGeo.dispose();
      ringMat.dispose();
      discGeo.dispose();
      discMat.dispose();
      arrowGeo.dispose();
      arrowMat.dispose();
    },
  };
}

export interface SelectionRingHandle {
  group: THREE.Group;
  update: (opts: { visible: boolean; worldX: number; worldZ: number; scale?: number }) => void;
  dispose: () => void;
}

/**
 * Glowing amber floor selection ring rendered under the currently selected 3D object or miniature.
 */
export function createSelectionRing3D(): SelectionRingHandle {
  const group = new THREE.Group();
  group.name = 'builder-selection-ring';
  group.visible = false;

  const ringGeo = new THREE.RingGeometry(0.46, 0.56, 40);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.055;
  group.add(ring);

  return {
    group,
    update({ visible, worldX, worldZ, scale = 1 }) {
      group.visible = visible;
      if (!visible) return;
      group.position.set(worldX, 0, worldZ);
      const s = Math.max(0.75, scale);
      group.scale.set(s, 1, s);
    },
    dispose() {
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}
