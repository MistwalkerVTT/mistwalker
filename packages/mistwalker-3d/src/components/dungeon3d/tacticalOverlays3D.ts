import * as THREE from 'three';

export type AoeTemplateShape3D = 'sphere' | 'cone' | 'line' | 'cube';

function createLabelSprite(text: string, borderColor = '#38bdf8'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.90)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    const r = 20;
    const x = 10;
    const y = 12;
    const w = canvas.width - 20;
    const h = canvas.height - 24;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 999;
  sprite.scale.set(3.2, 0.6, 1);
  return sprite;
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          const sm = m as THREE.SpriteMaterial;
          if (sm.map) sm.map.dispose();
          m.dispose();
        });
      } else if (mat) {
        const sm = mat as THREE.SpriteMaterial;
        if (sm.map) sm.map.dispose();
        mat.dispose();
      }
    });
  }
}

/**
 * Standalone 3D measurement ruler (M tool) that measures grid distance in feet & squares
 * between any two world points without moving tokens.
 */
export class StandaloneRuler3D {
  public readonly group: THREE.Group;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'standalone-ruler-3d';
  }

  public update(ox: number, oz: number, tx: number, tz: number, yBase = 0.14) {
    disposeGroupChildren(this.group);

    const dx = tx - ox;
    const dz = tz - oz;
    const distSq = Math.hypot(dx, dz);
    const distFt = Math.round(distSq * 5);

    const startRingGeo = new THREE.RingGeometry(0.18, 0.28, 28);
    startRingGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const startRing = new THREE.Mesh(startRingGeo, ringMat);
    startRing.position.set(ox, yBase, oz);
    startRing.renderOrder = 950;
    this.group.add(startRing);

    const endRing = new THREE.Mesh(startRingGeo.clone(), ringMat.clone());
    endRing.position.set(tx, yBase, tz);
    endRing.renderOrder = 950;
    this.group.add(endRing);

    if (distSq > 0.05) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(ox, yBase + 0.02, oz),
        new THREE.Vector3(tx, yBase + 0.02, tz),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 951;
      this.group.add(line);

      // Tick marks every 5 ft (1 world unit)
      const steps = Math.floor(distSq);
      if (steps > 0 && steps <= 40) {
        const tickGeo = new THREE.CircleGeometry(0.06, 12);
        tickGeo.rotateX(-Math.PI / 2);
        const tickMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          side: THREE.DoubleSide,
          depthTest: false,
        });
        for (let i = 1; i <= steps; i++) {
          const t = i / distSq;
          const tick = new THREE.Mesh(tickGeo, tickMat);
          tick.position.set(ox + dx * t, yBase + 0.03, oz + dz * t);
          tick.renderOrder = 952;
          this.group.add(tick);
        }
      }
    }

    const label = createLabelSprite(`${distFt} ft (${distSq.toFixed(1)} sq)`, '#38bdf8');
    label.position.set((ox + tx) * 0.5, yBase + 0.85, (oz + tz) * 0.5);
    this.group.add(label);
  }

  public clear() {
    disposeGroupChildren(this.group);
  }

  public dispose() {
    disposeGroupChildren(this.group);
  }
}

export function inferAoeShapeFromAsset(asset: any): {
  shape: AoeTemplateShape3D;
  sizeFt: number;
  color: string;
} {
  const rawShape = String(asset?.shape || asset?.targetType || asset?.paradigm || '').toLowerCase();
  const name = String(asset?.name || '').toLowerCase();
  const sizeFt = Math.max(5, Number(asset?.defaultSizeFt) || 20);

  let shape: AoeTemplateShape3D = 'sphere';
  if (rawShape.includes('cone') || name.includes('cone') || name.includes('burning hands') || name.includes('breath')) {
    shape = 'cone';
  } else if (rawShape.includes('line') || rawShape.includes('ray') || name.includes('lightning bolt') || name.includes('beam')) {
    shape = 'line';
  } else if (rawShape.includes('cube') || rawShape.includes('square') || name.includes('thunderwave') || name.includes('entangle')) {
    shape = 'cube';
  }

  let color = '#a855f7';
  if (name.includes('fire') || name.includes('flame') || name.includes('burn') || name.includes('meteor')) {
    color = '#f97316';
  } else if (name.includes('cold') || name.includes('frost') || name.includes('ice')) {
    color = '#38bdf8';
  } else if (name.includes('lightning') || name.includes('thunder') || name.includes('storm')) {
    color = '#facc15';
  } else if (name.includes('heal') || name.includes('radiant') || name.includes('spirit') || name.includes('bless')) {
    color = '#fde047';
  } else if (name.includes('poison') || name.includes('acid') || name.includes('fog') || name.includes('cloud')) {
    color = '#4ade80';
  } else if (name.includes('necrotic') || name.includes('dark') || name.includes('shadow')) {
    color = '#c084fc';
  }

  return { shape, sizeFt, color };
}

export function countTokensInAoe3D(
  tokenWorldPositions: Array<{ id: string; x: number; z: number }>,
  shape: AoeTemplateShape3D,
  sizeFt: number,
  ox: number,
  oz: number,
  tx: number,
  tz: number
): number {
  const sizeSq = Math.max(1, sizeFt / 5);
  if (shape === 'sphere') {
    const r = sizeSq;
    return tokenWorldPositions.filter((p) => Math.hypot(p.x - tx, p.z - tz) <= r + 0.35).length;
  }
  if (shape === 'cube') {
    const half = sizeSq / 2 + 0.35;
    return tokenWorldPositions.filter((p) => Math.abs(p.x - tx) <= half && Math.abs(p.z - tz) <= half).length;
  }
  const dirX = tx - ox;
  const dirZ = tz - oz;
  const len = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / len;
  const nz = dirZ / len;

  if (shape === 'line') {
    return tokenWorldPositions.filter((p) => {
      const vx = p.x - ox;
      const vz = p.z - oz;
      const along = vx * nx + vz * nz;
      if (along < 0 || along > sizeSq + 0.35) return false;
      const perp = Math.abs(vx * -nz + vz * nx);
      return perp <= 0.75;
    }).length;
  }

  // Cone (53.1° D&D cone: half-angle tan = 0.5)
  return tokenWorldPositions.filter((p) => {
    const vx = p.x - ox;
    const vz = p.z - oz;
    const along = vx * nx + vz * nz;
    if (along < 0.1 || along > sizeSq + 0.35) return false;
    const perp = Math.abs(vx * -nz + vz * nx);
    return perp <= along * 0.5 + 0.35;
  }).length;
}

/**
 * Live 3D AoE spell preview template snapped to cursor while a spell is equipped.
 */
export class SpellAoePreview3D {
  public readonly group: THREE.Group;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'spell-aoe-preview-3d';
  }

  public update(opts: {
    shape: AoeTemplateShape3D;
    sizeFt: number;
    originX: number;
    originZ: number;
    targetX: number;
    targetZ: number;
    spellName: string;
    color: string;
    hitCount: number;
    yBase?: number;
  }) {
    disposeGroupChildren(this.group);

    const yBase = opts.yBase ?? 0.12;
    const sizeSq = Math.max(1, opts.sizeFt / 5);
    const col = new THREE.Color(opts.color);

    const fillMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });

    let labelX = opts.targetX;
    let labelZ = opts.targetZ;

    if (opts.shape === 'sphere') {
      const discGeo = new THREE.CircleGeometry(sizeSq, 48);
      discGeo.rotateX(-Math.PI / 2);
      const disc = new THREE.Mesh(discGeo, fillMat);
      disc.position.set(opts.targetX, yBase, opts.targetZ);
      this.group.add(disc);

      const ringGeo = new THREE.RingGeometry(Math.max(0.05, sizeSq - 0.1), sizeSq, 48);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthTest: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(opts.targetX, yBase + 0.02, opts.targetZ);
      this.group.add(ring);

      const domeGeo = new THREE.SphereGeometry(sizeSq, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const domeWire = new THREE.LineSegments(new THREE.WireframeGeometry(domeGeo), edgeMat);
      domeWire.position.set(opts.targetX, yBase, opts.targetZ);
      domeGeo.dispose();
      this.group.add(domeWire);
    } else if (opts.shape === 'cube') {
      const boxGeo = new THREE.BoxGeometry(sizeSq, Math.min(sizeSq, 3), sizeSq);
      const boxMesh = new THREE.Mesh(boxGeo, fillMat);
      boxMesh.position.set(opts.targetX, yBase + Math.min(sizeSq, 3) * 0.5, opts.targetZ);
      this.group.add(boxMesh);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), edgeMat);
      edges.position.copy(boxMesh.position);
      this.group.add(edges);
    } else if (opts.shape === 'cone') {
      const halfWidth = sizeSq * 0.5;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(sizeSq, -halfWidth);
      shape.lineTo(sizeSq, halfWidth);
      shape.closePath();

      const coneGeo = new THREE.ShapeGeometry(shape);
      coneGeo.rotateX(-Math.PI / 2);
      const angle = Math.atan2(opts.targetZ - opts.originZ, opts.targetX - opts.originX);
      const coneMesh = new THREE.Mesh(coneGeo, fillMat);
      coneMesh.position.set(opts.originX, yBase + 0.02, opts.originZ);
      coneMesh.rotation.y = -angle;
      this.group.add(coneMesh);

      const coneEdges = new THREE.LineSegments(new THREE.EdgesGeometry(coneGeo), edgeMat);
      coneEdges.position.copy(coneMesh.position);
      coneEdges.rotation.copy(coneMesh.rotation);
      this.group.add(coneEdges);

      labelX = opts.originX + Math.cos(angle) * (sizeSq * 0.65);
      labelZ = opts.originZ + Math.sin(angle) * (sizeSq * 0.65);
    } else {
      // Line (5-ft wide beam)
      const angle = Math.atan2(opts.targetZ - opts.originZ, opts.targetX - opts.originX);
      const linePlaneGeo = new THREE.PlaneGeometry(sizeSq, 1.0);
      linePlaneGeo.rotateX(-Math.PI / 2);
      linePlaneGeo.translate(sizeSq * 0.5, 0, 0);
      const lineMesh = new THREE.Mesh(linePlaneGeo, fillMat);
      lineMesh.position.set(opts.originX, yBase + 0.02, opts.originZ);
      lineMesh.rotation.y = -angle;
      this.group.add(lineMesh);

      const lineEdges = new THREE.LineSegments(new THREE.EdgesGeometry(linePlaneGeo), edgeMat);
      lineEdges.position.copy(lineMesh.position);
      lineEdges.rotation.copy(lineMesh.rotation);
      this.group.add(lineEdges);

      labelX = opts.originX + Math.cos(angle) * (sizeSq * 0.5);
      labelZ = opts.originZ + Math.sin(angle) * (sizeSq * 0.5);
    }

    const targetsText = opts.hitCount > 0 ? ` • ${opts.hitCount} target${opts.hitCount === 1 ? '' : 's'}` : '';
    const sprite = createLabelSprite(`${opts.spellName} (${opts.sizeFt} ft${targetsText})`, opts.color);
    sprite.position.set(labelX, yBase + 1.1, labelZ);
    sprite.scale.set(3.8, 0.65, 1);
    this.group.add(sprite);
  }

  public clear() {
    disposeGroupChildren(this.group);
  }

  public dispose() {
    disposeGroupChildren(this.group);
  }
}
