import * as THREE from 'three';
import { isMonsterToken, type SceneToken } from '../../contract';
import type { LoadedMini } from './mini3dLoader';

const STATUS_GROUP_NAME = 'mw3d-token-status-group';

interface CachedStatusMeta {
  sig: string;
  spriteTex?: THREE.CanvasTexture;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

const miniStatusCache = new WeakMap<LoadedMini, CachedStatusMeta>();

function parseCssColor(cssColor: string | undefined, fallback = '#6366f1'): { hex: number; alpha: number } {
  if (!cssColor) return { hex: 0x6366f1, alpha: 0.35 };
  const trimmed = cssColor.trim();
  const rgbaMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    const r = Math.min(255, Math.max(0, parseInt(rgbaMatch[1], 10)));
    const g = Math.min(255, Math.max(0, parseInt(rgbaMatch[2], 10)));
    const b = Math.min(255, Math.max(0, parseInt(rgbaMatch[3], 10)));
    const a = rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 0.4;
    return { hex: (r << 16) | (g << 8) | b, alpha: Number.isNaN(a) ? 0.4 : a };
  }
  try {
    const c = new THREE.Color(trimmed);
    return { hex: c.getHex(), alpha: 0.38 };
  } catch {
    const c = new THREE.Color(fallback);
    return { hex: c.getHex(), alpha: 0.38 };
  }
}

function buildStatusSignature(
  tok: SceneToken,
  opts: {
    isDm: boolean;
    showHpDisplay: boolean;
    elevWorldY: number;
    isTargetedHover?: boolean;
    isMultiTargeted?: boolean;
  }
): string {
  const curHp = tok.currentHp ?? tok.hp ?? '';
  const maxHp = tok.maxHp ?? '';
  const tempHp = tok.tempHp ?? 0;
  const conds = Array.isArray(tok.conditions) ? tok.conditions.join(',') : '';
  const bubbles = Array.isArray(tok.bubbles)
    ? tok.bubbles.map((b) => `${b.id}:${b.label}:${b.roundsRemaining ?? ''}`).join(',')
    : '';
  const auraR = tok.auraRadius || (Array.isArray(tok.auras) && tok.auras[0]?.radius) || 0;
  const auraC = tok.auraColor || (Array.isArray(tok.auras) && tok.auras[0]?.color) || '';
  const auraO = tok.auraOpacity ?? 0.35;
  const halo = Boolean(tok.haloActive);
  const glow = Boolean(tok.glowLight);
  const fly = Boolean(tok.isFlying);
  const elev = Number(tok.elevation || 0);
  return [
    curHp,
    maxHp,
    tempHp,
    conds,
    bubbles,
    auraR,
    auraC,
    auraO.toFixed(2),
    halo ? '1' : '0',
    glow ? '1' : '0',
    fly ? '1' : '0',
    elev,
    opts.elevWorldY.toFixed(2),
    opts.isDm ? 'dm' : 'pl',
    opts.showHpDisplay ? 'hp1' : 'hp0',
    opts.isTargetedHover ? 'th1' : 'th0',
    opts.isMultiTargeted ? 'mt1' : 'mt0',
  ].join('|');
}

function disposeMiniStatusGroup(mini: LoadedMini) {
  const existing = mini.group.getObjectByName(STATUS_GROUP_NAME);
  if (existing) {
    mini.group.remove(existing);
  }
  const meta = miniStatusCache.get(mini);
  if (meta) {
    meta.spriteTex?.dispose();
    meta.geometries.forEach((g) => g.dispose());
    meta.materials.forEach((m) => m.dispose());
    miniStatusCache.delete(mini);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function buildOverheadBillboardTexture(
  tok: SceneToken,
  opts: { isDm: boolean; showHpDisplay: boolean }
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const isEnemy = isMonsterToken(tok);
  const canShowHp = opts.showHpDisplay && (opts.isDm || !isEnemy);
  const maxHp = Number(tok.maxHp ?? tok.hp ?? 0);
  const curHp = Number(tok.currentHp ?? tok.hp ?? maxHp);
  const tempHp = Number(tok.tempHp ?? 0);
  const hasHp = canShowHp && maxHp > 0;

  const conditions = Array.isArray(tok.conditions) ? tok.conditions.slice(0, 4) : [];
  const bubbles = Array.isArray(tok.bubbles) ? tok.bubbles.slice(0, 4) : [];
  const elevFt = Number(tok.elevation || 0);
  const showFlyTag = Boolean(tok.isFlying || elevFt !== 0);

  if (!hasHp && conditions.length === 0 && bubbles.length === 0 && !showFlyTag) {
    return null;
  }

  const W = 256;
  const H = 112;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, W, H);

  let cursorY = H - 8;

  // 1. HP Bar (bottom-most element of billboard)
  if (hasHp) {
    const barW = 176;
    const barH = 22;
    const barX = (W - barW) / 2;
    const barY = cursorY - barH;

    // Dark glass frame
    ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
    drawRoundedRect(ctx, barX, barY, barW, barH, 7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isEnemy ? 'rgba(239, 68, 68, 0.7)' : 'rgba(52, 211, 153, 0.75)';
    ctx.stroke();

    // Fill percentage
    const pct = Math.max(0, Math.min(1, curHp / Math.max(1, maxHp)));
    const innerPad = 3;
    const fillW = Math.round((barW - innerPad * 2) * pct);
    if (fillW > 0) {
      ctx.fillStyle = isEnemy
        ? '#ef4444'
        : pct > 0.5
        ? '#10b981'
        : pct > 0.25
        ? '#f59e0b'
        : '#ef4444';
      drawRoundedRect(ctx, barX + innerPad, barY + innerPad, fillW, barH - innerPad * 2, 4);
      ctx.fill();
    }

    // Text label
    ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    const hpText = tempHp > 0 ? `${curHp}+${tempHp}/${maxHp}` : `${curHp}/${maxHp}`;
    ctx.fillText(hpText, W / 2, barY + barH / 2 + 0.5);

    cursorY = barY - 6;
  }

  // 2. Condition & Flight Pills row
  const pills: Array<{ text: string; bg: string; border: string; fg: string }> = [];
  if (showFlyTag) {
    const sign = elevFt > 0 ? `+${elevFt}ft` : `${elevFt}ft`;
    pills.push({
      text: `🪽 ${elevFt !== 0 ? sign : 'FLY'}`,
      bg: 'rgba(12, 74, 110, 0.92)',
      border: '#38bdf8',
      fg: '#e0f2fe',
    });
  }
  for (const c of conditions) {
    pills.push({
      text: c.slice(0, 10),
      bg: 'rgba(136, 19, 55, 0.92)',
      border: '#fb7185',
      fg: '#ffe4e6',
    });
  }

  if (pills.length > 0) {
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    const pillH = 19;
    const gap = 5;
    const widths = pills.map((p) => Math.min(92, Math.max(36, ctx.measureText(p.text).width + 14)));
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (pills.length - 1);
    let px = (W - totalW) / 2;
    const py = cursorY - pillH;

    for (let i = 0; i < pills.length; i++) {
      const p = pills[i];
      const pw = widths[i];
      ctx.fillStyle = p.bg;
      drawRoundedRect(ctx, px, py, pw, pillH, 6);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = p.border;
      ctx.stroke();

      ctx.fillStyle = p.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, px + pw / 2, py + pillH / 2 + 0.5);
      px += pw + gap;
    }
    cursorY = py - 5;
  }

  // 3. Spell Status Bubbles row (top row)
  if (bubbles.length > 0) {
    const bSize = 24;
    const gap = 6;
    const totalW = bubbles.length * bSize + (bubbles.length - 1) * gap;
    let bx = (W - totalW) / 2;
    const by = Math.max(2, cursorY - bSize);

    for (const b of bubbles) {
      ctx.fillStyle = 'rgba(24, 24, 27, 0.92)';
      ctx.beginPath();
      ctx.arc(bx + bSize / 2, by + bSize / 2, bSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = b.color || '#34d399';
      ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      const iconText = b.icon || (b.label ? b.label.slice(0, 2).toUpperCase() : '✨');
      ctx.fillText(iconText, bx + bSize / 2, by + bSize / 2 + 1);

      bx += bSize + gap;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Synchronizes 3D token status attachments on a LoadedMini:
 * - Floating billboard HUD (HP bar, condition pills, spell status bubbles, flight altitude badge)
 * - 3D Magical Aura ground ring & translucent boundary cylinder (`auraRadius`, `auraColor`)
 * - 3D Flight ground footprint ring & vertical tether line (`isFlying`, `elevation`)
 * - Stavros Halo / Glow Light golden crown & dynamic point light (`haloActive`, `glowLight`)
 * - Creature targeting / multi-target selection rings
 */
export function syncTokenStatus3D(
  mini: LoadedMini,
  tok: SceneToken,
  opts: {
    isDm: boolean;
    showHpDisplay: boolean;
    elevWorldY: number;
    isTargetedHover?: boolean;
    isMultiTargeted?: boolean;
    targetingIsHeal?: boolean;
  }
): void {
  const sig = buildStatusSignature(tok, opts);
  const cached = miniStatusCache.get(mini);
  if (cached && cached.sig === sig) {
    return;
  }

  disposeMiniStatusGroup(mini);

  const group = new THREE.Group();
  group.name = STATUS_GROUP_NAME;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const sizeSq = Math.max(1, tok.size || 1);
  const headHeight = Math.max(1.35, sizeSq * 1.15);

  // 1. Floating Overhead Billboard (HP bar, Conditions, Spell Bubbles, Flight Tag)
  const spriteTex = buildOverheadBillboardTexture(tok, {
    isDm: opts.isDm,
    showHpDisplay: opts.showHpDisplay,
  });
  if (spriteTex) {
    const spriteMat = new THREE.SpriteMaterial({
      map: spriteTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    materials.push(spriteMat);
    const sprite = new THREE.Sprite(spriteMat);
    const scaleW = Math.max(1.45, Math.min(2.6, sizeSq * 1.35));
    sprite.scale.set(scaleW, scaleW * (112 / 256), 1);
    sprite.position.set(0, headHeight + 0.42, 0);
    sprite.renderOrder = 25;
    group.add(sprite);
  }

  // 2. 3D Magical Aura Ring & Subtle Translucent Boundary Cylinder
  const primaryAura = Array.isArray(tok.auras) && tok.auras.length > 0 ? tok.auras[0] : null;
  const auraRadiusFt = Number(tok.auraRadius || primaryAura?.radius || 0);
  if (auraRadiusFt > 0) {
    const radiusUnits = Math.max(0.8, auraRadiusFt / 5 + sizeSq * 0.5);
    const parsed = parseCssColor(tok.auraColor || primaryAura?.color, '#6366f1');
    const opacity = Math.min(0.65, Math.max(0.15, tok.auraOpacity ?? primaryAura?.opacity ?? parsed.alpha));

    // Ground fill disc
    const fillGeo = new THREE.CircleGeometry(radiusUnits, 48);
    fillGeo.rotateX(-Math.PI / 2);
    const fillMat = new THREE.MeshBasicMaterial({
      color: parsed.hex,
      transparent: true,
      opacity: opacity * 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    geometries.push(fillGeo);
    materials.push(fillMat);
    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.position.y = -opts.elevWorldY + 0.035;
    fillMesh.renderOrder = 4;
    group.add(fillMesh);

    // Crisp outer boundary ring
    const ringGeo = new THREE.RingGeometry(Math.max(0.1, radiusUnits - 0.11), radiusUnits, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: parsed.hex,
      transparent: true,
      opacity: Math.min(0.92, opacity * 1.65),
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    geometries.push(ringGeo);
    materials.push(ringMat);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = -opts.elevWorldY + 0.045;
    ringMesh.renderOrder = 5;
    group.add(ringMesh);
  }

  // 3. 3D Flight & Multi-Height Elevation Ground Footprint + Vertical Tether
  if (opts.elevWorldY > 0.08 || tok.isFlying) {
    const baseRad = sizeSq * 0.46;
    const footGeo = new THREE.RingGeometry(baseRad * 0.78, baseRad * 0.98, 32);
    footGeo.rotateX(-Math.PI / 2);
    const footMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    geometries.push(footGeo);
    materials.push(footMat);
    const footMesh = new THREE.Mesh(footGeo, footMat);
    footMesh.position.y = -opts.elevWorldY + 0.03;
    group.add(footMesh);

    if (opts.elevWorldY > 0.1) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -opts.elevWorldY + 0.03, 0),
        new THREE.Vector3(0, 0.02, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
      });
      geometries.push(lineGeo);
      materials.push(lineMat);
      group.add(new THREE.Line(lineGeo, lineMat));
    }
  }

  // 4. Stavros Halo & Glow Light (Golden Crown + Warm 3D PointLight)
  if (tok.haloActive || tok.glowLight) {
    const haloGeo = new THREE.TorusGeometry(sizeSq * 0.28, 0.032, 12, 32);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
    });
    geometries.push(haloGeo);
    materials.push(haloMat);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, headHeight + 0.12, 0);
    group.add(haloMesh);

    const light = new THREE.PointLight(0xfde68a, tok.glowLight ? 2.1 : 1.35, tok.glowLight ? 9.5 : 5.5, 1.6);
    light.position.set(0, headHeight * 0.85, 0);
    group.add(light);
  }

  // 5. Creature Targeting / Multi-Target Highlight Reticle Ring
  if (opts.isTargetedHover || opts.isMultiTargeted) {
    const retRad = sizeSq * 0.62;
    const retColor = opts.isMultiTargeted
      ? 0x22d3ee
      : opts.targetingIsHeal
      ? 0x34d399
      : 0xf43f5e;
    const retGeo = new THREE.RingGeometry(retRad * 0.84, retRad, 36);
    retGeo.rotateX(-Math.PI / 2);
    const retMat = new THREE.MeshBasicMaterial({
      color: retColor,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    geometries.push(retGeo);
    materials.push(retMat);
    const retMesh = new THREE.Mesh(retGeo, retMat);
    retMesh.position.y = 0.06;
    retMesh.renderOrder = 15;
    group.add(retMesh);
  }

  mini.group.add(group);
  miniStatusCache.set(mini, {
    sig,
    spriteTex: spriteTex || undefined,
    geometries,
    materials,
  });
}
