import * as THREE from 'three';

export type TestZoneTheme = 'dark_studio' | 'neutral_lit';

export interface TestZoneStageHandle {
  group: THREE.Group;
  setTheme: (theme: TestZoneTheme) => void;
  setGridVisible: (visible: boolean) => void;
  setRangeRingsVisible: (visible: boolean) => void;
  setRangeCenter: (x: number, z: number) => void;
  dispose: () => void;
}

export const TEST_ZONE_PRESET_ID = 'test-zone';
export const TEST_ZONE_GRID_SIZE = 24; // 24×24 squares (120 ft × 120 ft)

/**
 * Creates a completely flat, zero-variable 3D test arena for verifying
 * character animations, kinematics, and 3D spell VFX without map relief,
 * walls, doors, props, water, fog, or dungeon lighting clutter.
 *
 * 1 world unit = 1 tactical 5 ft square.
 */
export function createTestZoneStage3D(options?: {
  size?: number;
  theme?: TestZoneTheme;
  showGrid?: boolean;
  showRangeRings?: boolean;
}): TestZoneStageHandle {
  const size = options?.size ?? TEST_ZONE_GRID_SIZE;
  const initialTheme: TestZoneTheme = options?.theme ?? 'dark_studio';

  const group = new THREE.Group();
  group.name = 'TestZoneStage3D';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Flat matte shadow-receiving floor plane (y = 0)
  const floorGeo = new THREE.PlaneGeometry(size, size);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: initialTheme === 'dark_studio' ? 0x161922 : 0x3b4252,
    roughness: 0.92,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  floorMesh.position.y = 0;
  floorMesh.name = 'TestZoneFloor';
  group.add(floorMesh);
  geometries.push(floorGeo);
  materials.push(floorMat);

  // Subtle perimeter border line so the 120×120 ft stage boundary is crisp
  const half = size * 0.5;
  const borderPts = [
    new THREE.Vector3(-half, 0.008, -half),
    new THREE.Vector3(half, 0.008, -half),
    new THREE.Vector3(half, 0.008, half),
    new THREE.Vector3(-half, 0.008, half),
    new THREE.Vector3(-half, 0.008, -half),
  ];
  const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
  const borderMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.35,
  });
  const borderLine = new THREE.Line(borderGeo, borderMat);
  group.add(borderLine);
  geometries.push(borderGeo);
  materials.push(borderMat);

  // 2. Clean 5 ft tactical grid (major lines every 5 squares = 25 ft)
  const gridGroup = new THREE.Group();
  gridGroup.name = 'TestZoneGrid';

  const minorVerts: number[] = [];
  const majorVerts: number[] = [];
  for (let i = -half; i <= half; i += 1) {
    const isMajor = i === 0 || Math.abs(i) % 5 === 0;
    const target = isMajor ? majorVerts : minorVerts;
    // Line parallel to Z
    target.push(i, 0.005, -half, i, 0.005, half);
    // Line parallel to X
    target.push(-half, 0.005, i, half, 0.005, i);
  }

  const minorGeo = new THREE.BufferGeometry();
  minorGeo.setAttribute('position', new THREE.Float32BufferAttribute(minorVerts, 3));
  const minorMat = new THREE.LineBasicMaterial({
    color: initialTheme === 'dark_studio' ? 0x334155 : 0x64748b,
    transparent: true,
    opacity: 0.38,
  });
  gridGroup.add(new THREE.LineSegments(minorGeo, minorMat));
  geometries.push(minorGeo);
  materials.push(minorMat);

  const majorGeo = new THREE.BufferGeometry();
  majorGeo.setAttribute('position', new THREE.Float32BufferAttribute(majorVerts, 3));
  const majorMat = new THREE.LineBasicMaterial({
    color: initialTheme === 'dark_studio' ? 0x64748b : 0x94a3b8,
    transparent: true,
    opacity: 0.55,
  });
  gridGroup.add(new THREE.LineSegments(majorGeo, majorMat));
  geometries.push(majorGeo);
  materials.push(majorMat);

  gridGroup.visible = options?.showGrid ?? true;
  group.add(gridGroup);

  // 3. Concentric AoE measurement rings (10 ft = 2 sq, 20 ft = 4 sq, 30 ft = 6 sq)
  const ringsGroup = new THREE.Group();
  ringsGroup.name = 'TestZoneRangeRings';

  const ringSpecs: Array<{ radiusSq: number; color: number; opacity: number }> = [
    { radiusSq: 2, color: 0x38bdf8, opacity: 0.42 }, // 10 ft
    { radiusSq: 4, color: 0xf59e0b, opacity: 0.45 }, // 20 ft (Fireball radius)
    { radiusSq: 6, color: 0xa78bfa, opacity: 0.35 }, // 30 ft
  ];

  for (const spec of ringSpecs) {
    const ringGeo = new THREE.RingGeometry(spec.radiusSq - 0.035, spec.radiusSq + 0.035, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: spec.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.01;
    ringsGroup.add(ringMesh);
    geometries.push(ringGeo);
    materials.push(ringMat);
  }

  // Subtle center crosshair inside the rings
  const crossGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.35, 0.012, 0),
    new THREE.Vector3(0.35, 0.012, 0),
    new THREE.Vector3(0, 0.012, -0.35),
    new THREE.Vector3(0, 0.012, 0.35),
  ]);
  const crossMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.6,
  });
  ringsGroup.add(new THREE.LineSegments(crossGeo, crossMat));
  geometries.push(crossGeo);
  materials.push(crossMat);

  ringsGroup.visible = options?.showRangeRings ?? true;
  group.add(ringsGroup);

  const setTheme = (theme: TestZoneTheme) => {
    if (theme === 'dark_studio') {
      floorMat.color.setHex(0x161922);
      minorMat.color.setHex(0x334155);
      minorMat.opacity = 0.38;
      majorMat.color.setHex(0x64748b);
      majorMat.opacity = 0.55;
    } else {
      floorMat.color.setHex(0x3b4252);
      minorMat.color.setHex(0x64748b);
      minorMat.opacity = 0.45;
      majorMat.color.setHex(0x94a3b8);
      majorMat.opacity = 0.65;
    }
  };

  return {
    group,
    setTheme,
    setGridVisible: (visible: boolean) => {
      gridGroup.visible = visible;
    },
    setRangeRingsVisible: (visible: boolean) => {
      ringsGroup.visible = visible;
    },
    setRangeCenter: (x: number, z: number) => {
      ringsGroup.position.set(x, 0, z);
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
