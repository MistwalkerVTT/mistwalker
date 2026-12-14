import * as THREE from 'three';

/**
 * Procedural 3D Tapered Multi-Branch Jagged Lightning Generator.
 * Produces volumetric multi-strand 3D lightning tubes (bright HDR core + glowing outer halo
 * + tapered primary forks + micro sub-branches + origin/impact crackling arc orbs)
 * that look dramatic from any 3D camera angle.
 */

export interface LightningBolt3DHandle {
  group: THREE.Group;
  jitter: (elapsedSec: number) => void;
  setOpacity: (alpha: number) => void;
  dispose: () => void;
}

function generateJaggedPoints(
  start: THREE.Vector3,
  end: THREE.Vector3,
  segments: number,
  jitterScale: number
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = Math.max(0.1, dir.length());
  const up = Math.abs(dir.clone().normalize().y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sideA = new THREE.Vector3().crossVectors(dir, up).normalize();
  const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    if (i > 0 && i < segments) {
      const envelope = Math.sin(t * Math.PI);
      const disp = jitterScale * Math.min(len * 0.16, 0.85) * envelope;
      p.addScaledVector(sideA, (Math.random() - 0.5) * 2 * disp);
      p.addScaledVector(sideB, (Math.random() - 0.5) * 2 * disp);
    }
    pts.push(p);
  }
  return pts;
}

/**
 * Builds a TubeGeometry whose radius tapers smoothly from startRadius to endRadius along its length.
 */
function buildTaperedTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  startRadius: number,
  endRadius: number,
  radialSegments = 5
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, pt);
    const radius = THREE.MathUtils.lerp(startRadius, endRadius, u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();
      positions.push(
        pt.x + radius * normal.x,
        pt.y + radius * normal.y,
        pt.z + radius * normal.z
      );
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

export function createProceduralLightning3D(options: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  primaryColor: string;
  coreColor?: string;
  thickness?: number;
  forkCount?: number;
}): LightningBolt3DHandle {
  const group = new THREE.Group();
  const segments = 14;
  const thickness = options.thickness ?? 0.055;
  const forkCount = options.forkCount ?? 2;

  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(options.coreColor || '#ffffff').multiplyScalar(2.1),
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(options.primaryColor).multiplyScalar(1.5),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const forkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(options.primaryColor).multiplyScalar(1.45),
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Persistent origin & impact crackling arc orbs
  const orbGeo = new THREE.SphereGeometry(thickness * 2.8, 10, 10);
  const orbHaloGeo = new THREE.SphereGeometry(thickness * 5.2, 10, 10);
  const startOrb = new THREE.Mesh(orbGeo, coreMat);
  startOrb.position.copy(options.start);
  const endOrb = new THREE.Mesh(orbGeo, coreMat);
  endOrb.position.copy(options.end);
  const endHalo = new THREE.Mesh(orbHaloGeo, haloMat);
  endHalo.position.copy(options.end);
  group.add(startOrb, endOrb, endHalo);

  const meshes: THREE.Mesh[] = [];

  const rebuild = () => {
    for (const m of meshes) {
      group.remove(m);
      m.geometry.dispose();
    }
    meshes.length = 0;

    const mainPts = generateJaggedPoints(options.start, options.end, segments, 1.0);
    const mainCurve = new THREE.CatmullRomCurve3(mainPts);

    const coreGeo = buildTaperedTubeGeometry(mainCurve, segments * 2, thickness * 1.15, thickness * 0.72, 5);
    const haloGeo = buildTaperedTubeGeometry(mainCurve, segments * 2, thickness * 2.9, thickness * 2.1, 6);

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    group.add(coreMesh, haloMesh);
    meshes.push(coreMesh, haloMesh);

    const forward = new THREE.Vector3().subVectors(options.end, options.start).normalize();
    const totalLen = Math.max(0.5, options.start.distanceTo(options.end));

    // Add crackling tapered side forks + secondary micro sub-branches
    for (let f = 0; f < forkCount; f++) {
      const branchIdx = Math.floor(segments * (0.2 + Math.random() * 0.55));
      const branchStart = mainPts[branchIdx];
      const forkLen = totalLen * (0.22 + Math.random() * 0.24);
      const branchEnd = branchStart
        .clone()
        .addScaledVector(forward, forkLen * 0.55)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * forkLen * 1.1,
            (Math.random() - 0.4) * forkLen * 0.65,
            (Math.random() - 0.5) * forkLen * 1.1
          )
        );
      const forkPts = generateJaggedPoints(branchStart, branchEnd, 6, 1.15);
      const forkCurve = new THREE.CatmullRomCurve3(forkPts);
      const forkGeo = buildTaperedTubeGeometry(forkCurve, 10, thickness * 0.65, thickness * 0.12, 4);
      const forkMesh = new THREE.Mesh(forkGeo, forkMat);
      group.add(forkMesh);
      meshes.push(forkMesh);

      // Secondary micro-branch off mid-fork for fractal detail
      if (Math.random() < 0.7) {
        const subStart = forkPts[Math.min(forkPts.length - 2, 3)];
        const subLen = forkLen * 0.45;
        const subEnd = subStart.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * subLen * 1.4,
            (Math.random() - 0.5) * subLen,
            (Math.random() - 0.5) * subLen * 1.4
          )
        );
        const subPts = generateJaggedPoints(subStart, subEnd, 4, 1.2);
        const subCurve = new THREE.CatmullRomCurve3(subPts);
        const subGeo = buildTaperedTubeGeometry(subCurve, 6, thickness * 0.34, thickness * 0.06, 3);
        const subMesh = new THREE.Mesh(subGeo, forkMat);
        group.add(subMesh);
        meshes.push(subMesh);
      }
    }

    // Pulse contact arc orbs slightly
    const pulse = 0.8 + Math.random() * 0.55;
    startOrb.scale.setScalar(pulse * 0.85);
    endOrb.scale.setScalar(pulse * 1.15);
    endHalo.scale.setScalar(pulse * 1.25);
  };

  rebuild();

  let lastJitterTick = 0;

  return {
    group,
    jitter(elapsedSec: number) {
      if (elapsedSec - lastJitterTick >= 0.055) {
        lastJitterTick = elapsedSec;
        rebuild();
      }
    },
    setOpacity(alpha: number) {
      coreMat.opacity = 0.98 * alpha;
      haloMat.opacity = 0.55 * alpha;
      forkMat.opacity = 0.78 * alpha;
    },
    dispose() {
      for (const m of meshes) {
        group.remove(m);
        m.geometry.dispose();
      }
      meshes.length = 0;
      group.remove(startOrb, endOrb, endHalo);
      orbGeo.dispose();
      orbHaloGeo.dispose();
      coreMat.dispose();
      haloMat.dispose();
      forkMat.dispose();
    },
  };
}
