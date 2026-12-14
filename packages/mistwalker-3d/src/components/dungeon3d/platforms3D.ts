import * as THREE from 'three';
import { elevationFtToWorldY, type BlueprintPlatform } from './dungeonBlueprint';

export interface BuiltPlatformsResult {
  group: THREE.Group;
  getPlatformHeightAt: (wx: number, wz: number) => number | null;
  update?: (elapsedSec: number) => void;
  triggerVortexTileAt?: (gx: number, gz: number) => 'safe' | 'trap' | null;
  dispose: () => void;
}

type MagicSchool = 'evocation' | 'transmutation' | 'abjuration' | 'conjuration' | 'divination' | 'enchantment' | 'illusion' | 'necromancy';

interface SchoolVisual {
  color: string;
  emissive: number;
  glyph: string;
  safe: boolean;
}

const SCHOOL_VISUALS: Record<MagicSchool, SchoolVisual> = {
  evocation: { color: '#ef4444', emissive: 0xdc2626, glyph: '✦', safe: true },
  transmutation: { color: '#f59e0b', emissive: 0xd97706, glyph: '◈', safe: true },
  abjuration: { color: '#3b82f6', emissive: 0x2563eb, glyph: '⬡', safe: false },
  conjuration: { color: '#a855f7', emissive: 0x9333ea, glyph: '❖', safe: false },
  divination: { color: '#06b6d4', emissive: 0x0891b2, glyph: '◎', safe: false },
  enchantment: { color: '#ec4899', emissive: 0xdb2777, glyph: '✧', safe: false },
  illusion: { color: '#6366f1', emissive: 0x4f46e5, glyph: '☾', safe: false },
  necromancy: { color: '#22c55e', emissive: 0x16a34a, glyph: '☠', safe: false },
};

const DECOY_SCHOOLS: MagicSchool[] = [
  'abjuration',
  'conjuration',
  'divination',
  'enchantment',
  'illusion',
  'necromancy',
];

/**
 * Deterministic safe path across a 10x4 (or WxD) Eight-Schools rune bridge:
 * Winding red (Evocation) & orange (Transmutation) path from col 0 to col W-1.
 */
function pickSchoolForTile(col: number, row: number, cols: number, rows: number): MagicSchool {
  const safeRowByCol = [1, 1, 2, 2, 1, 0, 1, 2, 2, 1];
  const targetRow = safeRowByCol[col % safeRowByCol.length] % Math.max(1, rows);
  const prevTargetRow = col > 0 ? safeRowByCol[(col - 1) % safeRowByCol.length] % Math.max(1, rows) : targetRow;
  const isConnector =
    row === targetRow ||
    (col > 0 && row === prevTargetRow && Math.abs(targetRow - prevTargetRow) === 1 && col % 2 === 1);
  if (isConnector) {
    return (col + row) % 2 === 0 ? 'evocation' : 'transmutation';
  }
  return DECOY_SCHOOLS[(col * 3 + row * 5 + cols) % DECOY_SCHOOLS.length];
}

function createRuneTileTexture(school: MagicSchool): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const vis = SCHOOL_VISUALS[school];

  // Gritty weathered dark limestone flagstone base
  const stoneGrad = ctx.createRadialGradient(size * 0.45, size * 0.45, 8, size / 2, size / 2, size * 0.72);
  stoneGrad.addColorStop(0, '#4a4643');
  stoneGrad.addColorStop(0.7, '#343130');
  stoneGrad.addColorStop(1, '#1e1c1e');
  ctx.fillStyle = stoneGrad;
  ctx.fillRect(0, 0, size, size);

  // Chiseled stone grain & micro-cracks
  for (let i = 0; i < 260; i++) {
    const x = (i * 53 + 17) % size;
    const y = (i * 97 + 11) % size;
    const w = (i % 3) + 1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,250,240,0.055)' : 'rgba(10,8,12,0.22)';
    ctx.fillRect(x, y, w, w);
  }
  ctx.strokeStyle = 'rgba(12, 10, 14, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(12, 22);
  ctx.lineTo(28, 34);
  ctx.lineTo(24, 48);
  ctx.moveTo(106, 94);
  ctx.lineTo(90, 84);
  ctx.stroke();

  // Deep chiseled outer bevel border
  ctx.strokeStyle = 'rgba(14, 12, 18, 0.92)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);
  ctx.strokeStyle = 'rgba(145, 140, 132, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, size - 22, size - 22);

  // Subtle etched arcane inlay circle (only the inlay carries school color)
  ctx.strokeStyle = vis.color;
  ctx.globalAlpha = vis.safe ? 0.82 : 0.65;
  ctx.lineWidth = 2.4;
  ctx.shadowColor = vis.color;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 32, 0, Math.PI * 2);
  ctx.stroke();

  // Corner tick inlays
  ctx.lineWidth = 2;
  ctx.globalAlpha = vis.safe ? 0.55 : 0.35;
  ctx.strokeRect(17, 17, size - 34, size - 34);

  // Crisp glowing carved central school glyph
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = vis.color;
  ctx.shadowColor = vis.color;
  ctx.shadowBlur = 14;
  ctx.font = 'bold 42px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(vis.glyph, size / 2, size / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCosmicStarscapeTexture(variant: 'deep' | 'nebula' | 'stars'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  if (variant === 'deep') {
    // Deep pitch-black singularity fading through rich cosmic indigo/violet to transparent edge
    const bg = ctx.createRadialGradient(half, half, 14, half, half, half - 4);
    bg.addColorStop(0, 'rgba(3, 1, 10, 0.98)');
    bg.addColorStop(0.22, 'rgba(24, 10, 58, 0.94)');
    bg.addColorStop(0.55, 'rgba(59, 18, 118, 0.78)');
    bg.addColorStop(0.84, 'rgba(35, 14, 78, 0.42)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(half, half, half - 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wispy swirling cosmic nebula arms (magenta, ultraviolet, royal indigo, electric cyan highlights)
  if (variant === 'deep' || variant === 'nebula') {
    ctx.save();
    ctx.translate(half, half);
    const armCount = variant === 'deep' ? 4 : 6;
    const palettes = [
      'rgba(168, 85, 247, 0.28)',
      'rgba(217, 70, 239, 0.22)',
      'rgba(99, 102, 241, 0.26)',
      'rgba(56, 189, 248, 0.16)',
    ];
    for (let arm = 0; arm < armCount; arm++) {
      const baseAngle = (arm * Math.PI * 2) / armCount + (variant === 'nebula' ? 0.5 : 0);
      for (let t = 4; t <= 44; t++) {
        const frac = t / 44;
        const r = 18 + frac * (half - 34);
        const a = baseAngle + frac * Math.PI * 2.55;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        const puffR = (1 - frac * 0.45) * (variant === 'nebula' ? 24 : 32);
        const g = ctx.createRadialGradient(x, y, 1, x, y, puffR);
        g.addColorStop(0, palettes[arm % palettes.length]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Crisp twinkling cosmic starfield swirling along the galaxy arms
  const starCount = variant === 'stars' ? 320 : 180;
  const starColors = ['#ffffff', '#f5d0fe', '#c4b5fd', '#bae6fd', '#fde68a'];
  let seed = variant === 'deep' ? 1337 : variant === 'nebula' ? 4242 : 9001;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const r = 18 + Math.pow(rand(), 0.72) * (half - 28);
    const angle = rand() * Math.PI * 2;
    const x = half + Math.cos(angle) * r;
    const y = half + Math.sin(angle) * r;
    const starR = rand() > 0.9 ? 2.2 : rand() > 0.65 ? 1.3 : 0.75;
    const col = starColors[Math.floor(rand() * starColors.length)];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.45 + rand() * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, starR, 0, Math.PI * 2);
    ctx.fill();

    // Cross-flare on brightest hero stars
    if (starR > 1.8) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 5.5, y);
      ctx.lineTo(x + 5.5, y);
      ctx.moveTo(x, y - 5.5);
      ctx.lineTo(x, y + 5.5);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds true 3D architectural platforms (elevated archer balconies, wooden bridges
 * with railings, stepped stone daises, and suspended Eight-Schools rune tile bridges
 * over animated gravity vortex chasms) with strictly non-overlapping geometry.
 */
export function buildElevatedPlatforms3D(
  platforms: BlueprintPlatform[],
  gridW: number,
  gridH: number
): BuiltPlatformsResult {
  const group = new THREE.Group();
  group.name = 'dungeon-elevated-platforms';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const texLoader = new THREE.TextureLoader();
  const loadTiledTex = (url: string, repX: number, repY: number) => {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    textures.push(tex);
    return tex;
  };

  const woodRailMat = new THREE.MeshStandardMaterial({
    color: 0x5c391e,
    roughness: 0.82,
    metalness: 0.06,
  });
  const stoneWallMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
    metalness: 0.08,
  });
  materials.push(woodRailMat, stoneWallMat);

  interface WorldPlatformBounds {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    topY: number;
  }
  const worldBounds: WorldPlatformBounds[] = [];

  interface RuneTileEntry {
    gx: number;
    gz: number;
    safe: boolean;
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    restY: number;
    baseEmissive: number;
    fallingSince: number | null;
    pulseUntil: number;
  }
  const runeTiles: RuneTileEntry[] = [];
  const vortexSpinners: Array<{ mesh: THREE.Mesh; speed: number }> = [];
  const vortexMotes: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number; maxY: number }> = [];
  let lastElapsed = 0;

  for (const p of platforms) {
    const cx = p.gx + p.widthSquares / 2 - gridW / 2;
    const cz = p.gz + p.depthSquares / 2 - gridH / 2;
    const topY = elevationFtToWorldY(p.elevationFt);

    worldBounds.push({
      minX: cx - p.widthSquares / 2,
      maxX: cx + p.widthSquares / 2,
      minZ: cz - p.depthSquares / 2,
      maxZ: cz + p.depthSquares / 2,
      topY,
    });

    if (p.style === 'rune_tile_bridge') {
      // Suspended 3D stone tile bridge floating over open abyss (no solid base below!)
      const tileH = 0.24;
      const tileGap = 0.035;
      const cols = Math.max(1, Math.round(p.tileCols ?? p.widthSquares));
      const rows = Math.max(1, Math.round(p.tileRows ?? p.depthSquares));
      const tileW = p.widthSquares / cols;
      const tileD = p.depthSquares / rows;
      const tileGeo = new THREE.BoxGeometry(tileW - tileGap, tileH, tileD - tileGap);
      geometries.push(tileGeo);

      const safeSet = new Set((p.safeTiles || []).map(([c, r]) => `${c},${r}`));
      const schoolTexCache = new Map<MagicSchool, THREE.CanvasTexture>();
      const artSliceTextures: THREE.Texture[] = [];
      const baseArtTex = p.tileTextureUrl
        ? texLoader.load(p.tileTextureUrl, (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            for (const st of artSliceTextures) {
              st.image = loadedTex.image;
              st.needsUpdate = true;
            }
          })
        : null;
      if (baseArtTex) {
        baseArtTex.colorSpace = THREE.SRGBColorSpace;
        baseArtTex.minFilter = THREE.LinearMipmapLinearFilter;
        baseArtTex.magFilter = THREE.LinearFilter;
        textures.push(baseArtTex);
      }

      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          let isSafe: boolean;
          let topMat: THREE.MeshStandardMaterial;
          let baseEmissive: number;

          if (baseArtTex) {
            isSafe = safeSet.has(`${col},${row}`);
            // Dedicated texture handle for exact UV slice of this individual tile
            const sliceTex = new THREE.Texture();
            sliceTex.colorSpace = THREE.SRGBColorSpace;
            sliceTex.wrapS = THREE.ClampToEdgeWrapping;
            sliceTex.wrapT = THREE.ClampToEdgeWrapping;
            sliceTex.repeat.set(1 / cols, 1 / rows);
            sliceTex.offset.set(col / cols, 1 - (row + 1) / rows);
            if (baseArtTex.image) {
              sliceTex.image = baseArtTex.image;
              sliceTex.needsUpdate = true;
            }
            artSliceTextures.push(sliceTex);
            textures.push(sliceTex);

            baseEmissive = isSafe ? 0.34 : 0.16;
            topMat = new THREE.MeshStandardMaterial({
              color: 0xf5f5f4,
              map: sliceTex,
              emissive: new THREE.Color(0xffffff),
              emissiveMap: sliceTex,
              emissiveIntensity: baseEmissive,
              roughness: 0.78,
              metalness: 0.08,
            });
          } else {
            const school = pickSchoolForTile(col, row, cols, rows);
            const vis = SCHOOL_VISUALS[school];
            isSafe = vis.safe;
            let tex = schoolTexCache.get(school);
            if (!tex) {
              tex = createRuneTileTexture(school);
              schoolTexCache.set(school, tex);
              textures.push(tex);
            }
            baseEmissive = vis.safe ? 0.14 : 0.08;
            topMat = new THREE.MeshStandardMaterial({
              color: 0xe7e5e4,
              map: tex,
              emissive: new THREE.Color(vis.emissive),
              emissiveIntensity: baseEmissive,
              roughness: 0.78,
              metalness: 0.08,
            });
          }

          const sideMat = new THREE.MeshStandardMaterial({
            color: 0x2c2930,
            roughness: 0.9,
            metalness: 0.08,
          });
          materials.push(sideMat, topMat);

          // BoxGeometry face order: +X, -X, +Y (top), -Y (bottom), +Z, -Z
          const tileMesh = new THREE.Mesh(tileGeo, [
            sideMat,
            sideMat,
            topMat,
            sideMat,
            sideMat,
            sideMat,
          ]);
          const tgx = Math.floor(p.gx + col * tileW);
          const tgz = Math.floor(p.gz + row * tileD);
          const wx = p.gx + (col + 0.5) * tileW - gridW / 2;
          const wz = p.gz + (row + 0.5) * tileD - gridH / 2;
          const jitterY = (((col * 17 + row * 31) % 7) - 3) * 0.003;
          const restY = topY - tileH / 2 + jitterY;
          tileMesh.position.set(wx, restY, wz);
          tileMesh.castShadow = true;
          tileMesh.receiveShadow = true;
          tileMesh.userData = {
            platformId: p.id,
            elevationFt: p.elevationFt,
            safeTile: isSafe,
          };
          group.add(tileMesh);

          runeTiles.push({
            gx: tgx,
            gz: tgz,
            safe: isSafe,
            mesh: tileMesh,
            mat: topMat,
            restY,
            baseEmissive,
            fallingSince: null,
            pulseUntil: 0,
          });
        }
      }

      // Carved stone underside abutment corbels anchoring the bridge ends to the cliffs
      const corbelGeo = new THREE.BoxGeometry(0.45, 0.36, p.depthSquares + 0.1);
      geometries.push(corbelGeo);
      for (const side of [-1, 1]) {
        const corbel = new THREE.Mesh(corbelGeo, stoneWallMat);
        corbel.position.set(cx + side * (p.widthSquares / 2 - 0.18), topY - tileH - 0.18, cz);
        corbel.castShadow = true;
        group.add(corbel);
      }
    } else if (p.style === 'timber_bridge') {
      const slabH = 0.14;
      const woodTex = loadTiledTex(
        '/assets/dungeon3d/wood_weathered_planks.jpg',
        Math.max(1, p.widthSquares * 0.5),
        Math.max(1, p.depthSquares * 0.5)
      );
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0xd6b594,
        map: woodTex,
        bumpMap: woodTex,
        bumpScale: 0.04,
        roughness: 0.84,
        metalness: 0.04,
      });
      materials.push(deckMat);

      const deckGeo = new THREE.BoxGeometry(p.widthSquares, slabH, p.depthSquares);
      geometries.push(deckGeo);
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.set(cx, topY - slabH / 2, cz);
      deck.castShadow = true;
      deck.receiveShadow = true;
      deck.userData = { platformId: p.id, elevationFt: p.elevationFt };
      group.add(deck);
    } else {
      // Stone balcony / dais: non-overlapping base masonry block + textured top flagstone cap
      const capH = 0.1;
      const bodyH = Math.max(0.16, topY - capH);

      const wallTex = loadTiledTex(
        '/assets/dungeon3d/wall_stone.jpg',
        Math.max(1, Math.max(p.widthSquares, p.depthSquares) * 0.5),
        Math.max(1, bodyH * 0.8)
      );
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        map: wallTex,
        bumpMap: wallTex,
        bumpScale: 0.04,
        roughness: 0.88,
        metalness: 0.06,
      });

      const floorTex = loadTiledTex(
        '/assets/dungeon3d/floor_stone.jpg',
        Math.max(1, p.widthSquares * 0.5),
        Math.max(1, p.depthSquares * 0.5)
      );
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        map: floorTex,
        bumpMap: floorTex,
        bumpScale: 0.035,
        roughness: 0.78,
        metalness: 0.08,
      });
      materials.push(bodyMat, capMat);

      const bodyGeo = new THREE.BoxGeometry(p.widthSquares, bodyH, p.depthSquares);
      geometries.push(bodyGeo);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.set(cx, bodyH / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData = { platformId: p.id, elevationFt: p.elevationFt };
      group.add(body);

      const capGeo = new THREE.BoxGeometry(p.widthSquares + 0.08, capH, p.depthSquares + 0.08);
      geometries.push(capGeo);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(cx, topY - capH / 2, cz);
      cap.castShadow = true;
      cap.receiveShadow = true;
      cap.userData = { platformId: p.id, elevationFt: p.elevationFt };
      group.add(cap);

      // Architectural stepped stone buttresses on tall cliffs (>= 10 ft)
      if (p.elevationFt >= 10) {
        const buttressGeo = new THREE.BoxGeometry(0.42, bodyH * 0.92, 0.42);
        const plinthGeo = new THREE.BoxGeometry(p.widthSquares + 0.32, 0.22, p.depthSquares + 0.32);
        geometries.push(buttressGeo, plinthGeo);
        const plinth = new THREE.Mesh(plinthGeo, bodyMat);
        plinth.position.set(cx, 0.11, cz);
        plinth.receiveShadow = true;
        group.add(plinth);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const b = new THREE.Mesh(buttressGeo, bodyMat);
            b.position.set(
              cx + sx * (p.widthSquares / 2 - 0.12),
              (bodyH * 0.92) / 2,
              cz + sz * (p.depthSquares / 2 - 0.12)
            );
            b.castShadow = true;
            group.add(b);
          }
        }
      }
    }

    // Live animated cosmic starscape vortex strictly contained INSIDE a raised 3D stone pit rim
    if (p.vortexBelow) {
      const pitInnerR = Math.min(p.widthSquares * 0.44, 5.75);
      const pitOuterR = pitInnerR + 0.85;
      const pitRimH = 0.72;
      const vortexR = pitInnerR - 0.12;

      // 1. Raised 3D Octagonal Stone Pit Rim Parapet (brings pit edges physically upward!)
      const rimShape = new THREE.Shape();
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * pitOuterR;
        const y = Math.sin(a) * pitOuterR;
        if (i === 0) rimShape.moveTo(x, y);
        else rimShape.lineTo(x, y);
      }
      rimShape.closePath();

      const pitHole = new THREE.Path();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * pitInnerR;
        const y = Math.sin(a) * pitInnerR;
        if (i === 0) pitHole.moveTo(x, y);
        else pitHole.lineTo(x, y);
      }
      pitHole.closePath();
      rimShape.holes.push(pitHole);

      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: pitRimH,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      rimGeo.rotateX(-Math.PI / 2);
      geometries.push(rimGeo);

      const rimTex = loadTiledTex('/assets/dungeon3d/wall_stone.jpg', 0.35, 0.35);
      const rimMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        map: rimTex,
        bumpMap: rimTex,
        bumpScale: 0.04,
        roughness: 0.86,
        metalness: 0.1,
      });
      materials.push(rimMat);

      const pitRimMesh = new THREE.Mesh(rimGeo, rimMat);
      pitRimMesh.position.set(cx, 0.02, cz);
      pitRimMesh.castShadow = true;
      pitRimMesh.receiveShadow = true;
      group.add(pitRimMesh);

      // Subtle glowing arcane inner liner ring hugging the inside of the pit rim
      const linerGeo = new THREE.RingGeometry(pitInnerR - 0.18, pitInnerR + 0.02, 8);
      const linerMat = new THREE.MeshBasicMaterial({
        color: 0x7c3aed,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      geometries.push(linerGeo);
      materials.push(linerMat);
      const liner = new THREE.Mesh(linerGeo, linerMat);
      liner.rotation.x = -Math.PI / 2;
      liner.rotation.z = Math.PI / 8;
      liner.position.set(cx, 0.16, cz);
      group.add(liner);

      // 2. Cosmic Swirling Purple Starscape (3-layer parallax strictly inside pitInnerR)
      const deepTex = createCosmicStarscapeTexture('deep');
      const nebulaTex = createCosmicStarscapeTexture('nebula');
      const starsTex = createCosmicStarscapeTexture('stars');
      textures.push(deepTex, nebulaTex, starsTex);

      // Pitch-black cosmic singularity core
      const coreGeo = new THREE.CircleGeometry(vortexR * 0.22, 32);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x020108 });
      geometries.push(coreGeo);
      materials.push(coreMat);
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.rotation.x = -Math.PI / 2;
      core.position.set(cx, 0.04, cz);
      group.add(core);

      const tiers = [
        { r: vortexR, y: 0.06, tex: deepTex, op: 0.96, speed: 0.18, additive: false },
        { r: vortexR * 0.96, y: 0.19, tex: nebulaTex, op: 0.88, speed: -0.34, additive: true },
        { r: vortexR * 0.92, y: 0.34, tex: starsTex, op: 0.92, speed: 0.48, additive: true },
      ];
      for (const tier of tiers) {
        const ringGeo = new THREE.CircleGeometry(tier.r, 40);
        const ringMat = new THREE.MeshBasicMaterial({
          map: tier.tex,
          transparent: true,
          opacity: tier.op,
          blending: tier.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        });
        geometries.push(ringGeo);
        materials.push(ringMat);
        const disc = new THREE.Mesh(ringGeo, ringMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.set(cx, tier.y, cz);
        group.add(disc);
        vortexSpinners.push({ mesh: disc, speed: tier.speed });
      }

      // Dual violet & magenta cosmic uplights contained inside the chasm
      const uplightMain = new THREE.PointLight(0x9333ea, 4.8, vortexR * 2.5, 1.5);
      uplightMain.position.set(cx, Math.max(0.75, topY * 0.45), cz);
      group.add(uplightMain);

      const uplightStar = new THREE.PointLight(0xc084fc, 2.4, vortexR * 2.0, 1.7);
      uplightStar.position.set(cx, 0.35, cz);
      group.add(uplightStar);

      // 72 tiny glowing 3D starlight motes spiraling inside the pit
      const moteGeo = new THREE.OctahedronGeometry(0.045, 0);
      const moteMats = [
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }),
      ];
      geometries.push(moteGeo);
      materials.push(...moteMats);
      for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * Math.PI * 2;
        const r = 0.65 + ((i * 37) % 100) / 100 * (vortexR - 0.85);
        const bx = cx + Math.cos(angle) * r;
        const bz = cz + Math.sin(angle) * r;
        const m = new THREE.Mesh(moteGeo, moteMats[i % moteMats.length]);
        m.position.set(bx, 0.25, bz);
        group.add(m);
        vortexMotes.push({
          mesh: m,
          baseX: bx,
          baseZ: bz,
          phase: i * 0.43,
          maxY: Math.max(1.2, topY - 0.14),
        });
      }
    }

    // Support posts for wooden bridges
    if (p.style === 'timber_bridge') {
      const postH = Math.max(0.4, topY - 0.14);
      const postGeo = new THREE.BoxGeometry(0.16, postH, 0.16);
      geometries.push(postGeo);
      const corners = [
        [-p.widthSquares / 2 + 0.16, -p.depthSquares / 2 + 0.16],
        [p.widthSquares / 2 - 0.16, -p.depthSquares / 2 + 0.16],
        [-p.widthSquares / 2 + 0.16, p.depthSquares / 2 - 0.16],
        [p.widthSquares / 2 - 0.16, p.depthSquares / 2 - 0.16],
      ];
      for (const [ox, oz] of corners) {
        const post = new THREE.Mesh(postGeo, woodRailMat);
        post.position.set(cx + ox, postH / 2, cz + oz);
        post.castShadow = true;
        group.add(post);
      }
    }

    // Optional timber/stone side railings (leaves ends open for walk-on access)
    if (p.hasRailings) {
      const railH = 0.48;
      const alongZ = p.depthSquares >= p.widthSquares;
      if (alongZ) {
        const railGeo = new THREE.BoxGeometry(0.1, 0.08, p.depthSquares);
        geometries.push(railGeo);
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(railGeo, p.style === 'timber_bridge' ? woodRailMat : stoneWallMat);
          rail.position.set(cx + side * (p.widthSquares / 2 - 0.08), topY + railH, cz);
          rail.castShadow = true;
          group.add(rail);
        }
      } else {
        const railGeo = new THREE.BoxGeometry(p.widthSquares, 0.08, 0.1);
        geometries.push(railGeo);
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(railGeo, p.style === 'timber_bridge' ? woodRailMat : stoneWallMat);
          rail.position.set(cx, topY + railH, cz + side * (p.depthSquares / 2 - 0.08));
          rail.castShadow = true;
          group.add(rail);
        }
      }
    }
  }

  const getPlatformHeightAt = (wx: number, wz: number): number | null => {
    let best: number | null = null;
    for (const b of worldBounds) {
      if (wx >= b.minX && wx <= b.maxX && wz >= b.minZ && wz <= b.maxZ) {
        if (best === null || b.topY > best) best = b.topY;
      }
    }
    return best;
  };

  const update = (elapsedSec: number) => {
    lastElapsed = elapsedSec;
    for (const s of vortexSpinners) {
      s.mesh.rotation.z = elapsedSec * s.speed;
    }
    for (const m of vortexMotes) {
      const cycle = ((elapsedSec * 0.35 + m.phase) % 1 + 1) % 1;
      const swirlAngle = elapsedSec * 0.65 + m.phase;
      m.mesh.position.x = m.baseX + Math.cos(swirlAngle) * 0.22;
      m.mesh.position.z = m.baseZ + Math.sin(swirlAngle) * 0.22;
      m.mesh.position.y = 0.12 + cycle * m.maxY;
      m.mesh.rotation.y = elapsedSec * 1.4 + m.phase;
    }
    for (const t of runeTiles) {
      if (t.fallingSince !== null) {
        const dt = elapsedSec - t.fallingSince;
        if (dt < 2.8) {
          // Plunge and tumble into the vortex
          const fallT = Math.min(1.3, dt);
          t.mesh.position.y = Math.max(-0.5, t.restY - 2.6 * fallT * fallT);
          t.mesh.rotation.x = fallT * 1.6;
          t.mesh.rotation.z = fallT * 1.1;
          t.mat.emissiveIntensity = 0.9;
        } else {
          // Magically reform tile back into the bridge
          t.fallingSince = null;
          t.mesh.position.y = t.restY;
          t.mesh.rotation.set(0, 0, 0);
          t.mat.emissiveIntensity = t.baseEmissive;
        }
      } else if (t.pulseUntil > elapsedSec) {
        t.mat.emissiveIntensity = 0.85;
      } else {
        t.mat.emissiveIntensity = t.baseEmissive + Math.sin(elapsedSec * 2.2 + t.gx * 0.7 + t.gz) * 0.06;
      }
    }
  };

  const triggerVortexTileAt = (gx: number, gz: number): 'safe' | 'trap' | null => {
    const rx = Math.round(gx);
    const rz = Math.round(gz);
    const tile = runeTiles.find((t) => t.gx === rx && t.gz === rz);
    if (!tile) return null;
    if (tile.safe) {
      tile.pulseUntil = lastElapsed + 1.5;
      return 'safe';
    }
    tile.fallingSince = lastElapsed;
    return 'trap';
  };

  return {
    group,
    getPlatformHeightAt,
    update,
    triggerVortexTileAt,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
