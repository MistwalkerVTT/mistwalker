import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Eye, ExternalLink, Minimize2, Maximize2, User, X } from 'lucide-react';
import type { ForgedWall3DAsset, WallSegment } from '../../../contract';
import { buildExtrudedWalls, normalizeWallSegment, pixelToWorld } from '../wallExtruder';
import {
  buildAlignedForgedWallInstance,
  buildCornerPillarsForWalls,
  buildReliefWallInstance,
  loadForgedWallTemplate,
} from './forgedWallMeshLoader';

export interface WallForgeRoomPreview3DProps {
  walls: WallSegment[];
  forgedWalls: Record<string, ForgedWall3DAsset>;
  selectedWallIds: string[];
  mapUrl?: string | null;
  mapWidth: number;
  mapHeight: number;
  gridSize: number;
  defaultWallMaterial?: string;
}

/**
 * Builds a clean 5.8 ft humanoid scale figure (1.16 world units tall, 1 grid square = 5 ft)
 * so the DM can immediately judge wall height, doorway clearance, and stone relief scale.
 */
function createHeroScaleFigure(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hero-scale-figure-5ft';

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
    metalness: 0.25,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.45,
    metalness: 0.15,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
  });

  // 1-square (5 ft) miniature base disc
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.08, 24), baseMat);
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Torso + cloak silhouette (~5.8 ft total height = 1.16 world units)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 14), bodyMat);
  torso.position.y = 0.44;
  torso.castShadow = true;
  g.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), bodyMat);
  head.position.y = 0.96;
  head.castShadow = true;
  g.add(head);

  return g;
}

export const WallForgeRoomPreview3D: React.FC<WallForgeRoomPreview3DProps> = ({
  walls,
  forgedWalls,
  selectedWallIds,
  mapUrl,
  mapWidth,
  mapHeight,
  gridSize,
  defaultWallMaterial = 'ashlar_stone',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const floorGroupRef = useRef<THREE.Group | null>(null);
  const wallsRootRef = useRef<THREE.Group | null>(null);
  const heroRef = useRef<THREE.Group | null>(null);

  const [soloSelected, setSoloSelected] = useState(false);
  const [showHeroScale, setShowHeroScale] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [poppedOut, setPoppedOut] = useState(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const isHoveredRef = useRef<boolean>(false);

  // Initialize persistent Three.js preview viewport once
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const width = el.clientWidth || 480;
    const height = el.clientHeight || 220;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(0, 6.5, 8.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minDistance = 1.8;
    controls.maxDistance = 60;
    // Match MistWalker 3D game controls: Left-Drag = Pan across floor, Right-Drag = Orbit, Scroll = Zoom
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controlsRef.current = controls;

    const preventCtx = (e: MouseEvent) => e.preventDefault();
    renderer.domElement.addEventListener('contextmenu', preventCtx);

    // Warm dungeon studio lighting so Sobel normal maps and GLB sculpts pop
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffe9c2, 2.2);
    keyLight.position.set(8, 12, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    const floorGroup = new THREE.Group();
    floorGroupRef.current = floorGroup;
    scene.add(floorGroup);

    const wallsRoot = new THREE.Group();
    wallsRootRef.current = wallsRoot;
    scene.add(wallsRoot);

    const hero = createHeroScaleFigure();
    heroRef.current = hero;
    scene.add(hero);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const moveVec = new THREE.Vector3();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Game-style WASD / Arrow panning + Q/E camera orbit when hovered or popped out
      const keys = pressedKeysRef.current;
      if (keys.size > 0) {
        const panSpeed = Math.max(4, camera.position.distanceTo(controls.target) * 0.75) * dt;
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 1e-6) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, camera.up).normalize();
        moveVec.set(0, 0, 0);

        if (keys.has('w') || keys.has('arrowup')) moveVec.add(forwardVec);
        if (keys.has('s') || keys.has('arrowdown')) moveVec.sub(forwardVec);
        if (keys.has('d') || keys.has('arrowright')) moveVec.add(rightVec);
        if (keys.has('a') || keys.has('arrowleft')) moveVec.sub(rightVec);

        if (moveVec.lengthSq() > 0) {
          moveVec.normalize().multiplyScalar(panSpeed);
          camera.position.add(moveVec);
          controls.target.add(moveVec);
        }

        // Q / E rotate around target
        const rotStep = (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0);
        if (rotStep !== 0) {
          const offset = camera.position.clone().sub(controls.target);
          offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotStep * 1.6 * dt);
          camera.position.copy(controls.target).add(offset);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        setPoppedOut(false);
        return;
      }
      if (!isHoveredRef.current) return;
      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        pressedKeysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const ro = new ResizeObserver(() => {
      if (!el || disposed) return;
      const w = el.clientWidth || 480;
      const h = el.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('contextmenu', preventCtx);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update battlemap floor plane
  useEffect(() => {
    const fg = floorGroupRef.current;
    if (!fg) return;
    while (fg.children.length > 0) fg.remove(fg.children[0]);

    const worldW = Math.max(4, mapWidth / Math.max(24, gridSize));
    const worldH = Math.max(4, mapHeight / Math.max(24, gridSize));

    const floorMat = new THREE.MeshStandardMaterial({
      color: mapUrl ? 0xffffff : 0x1e293b,
      roughness: 0.92,
      metalness: 0.04,
    });
    if (mapUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(mapUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        floorMat.map = tex;
        floorMat.needsUpdate = true;
      });
    }
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), floorMat);
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    fg.add(plane);

    const grid = new THREE.GridHelper(
      Math.max(worldW, worldH),
      Math.round(Math.max(worldW, worldH)),
      0x334155,
      0x1e293b
    );
    grid.position.y = 0.01;
    fg.add(grid);
  }, [mapUrl, mapWidth, mapHeight, gridSize]);

  // Rebuild live 3D room/solo walls + auto-corner pillars + hero scale placement
  useEffect(() => {
    const wr = wallsRootRef.current;
    if (!wr) return;
    while (wr.children.length > 0) wr.remove(wr.children[0]);

    const selectedSet = new Set(selectedWallIds);
    const visibleWalls =
      soloSelected && selectedSet.size > 0
        ? walls.filter((w) => selectedSet.has(w.id))
        : walls;

    const reliefEntries = visibleWalls
      .map((w) => ({ wall: w, asset: forgedWalls[w.id] }))
      .filter(
        (e): e is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(
            e.asset &&
              e.asset.renderMode === 'relief' &&
              (e.asset.reliefTextureUrl || e.asset.conceptImageUrl || e.asset.sourceStripUrl)
          )
      );
    const glbEntries = visibleWalls
      .map((w) => ({ wall: w, asset: forgedWalls[w.id] }))
      .filter(
        (e): e is { wall: WallSegment; asset: ForgedWall3DAsset } =>
          Boolean(e.asset && e.asset.renderMode !== 'relief' && e.asset.glbUrl)
      );

    const reliefIds = new Set(reliefEntries.map((e) => e.wall.id));
    const glbIds = new Set(glbEntries.map((e) => e.wall.id));
    const standardWalls = visibleWalls.filter((w) => !reliefIds.has(w.id) && !glbIds.has(w.id));

    const built = buildExtrudedWalls(standardWalls, {
      mapWidth,
      mapHeight,
      gridSize,
      displayMode: 'full',
      defaultWallMaterial,
    });
    wr.add(built.group);

    // Mount 0-credit PBR Relief walls immediately
    for (const { wall, asset } of reliefEntries) {
      const inst = buildReliefWallInstance(wall, asset, {
        mapWidth,
        mapHeight,
        gridSize,
        displayMode: 'full',
      });
      if (inst) wr.add(inst);
    }

    // Mount auto-corner pillars where forged walls meet
    const cornersGroup = buildCornerPillarsForWalls(visibleWalls, forgedWalls, {
      mapWidth,
      mapHeight,
      gridSize,
      displayMode: 'full',
    });
    wr.add(cornersGroup);

    // Amber floor selection highlight under selected walls
    const highlightMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
    });
    let focusPos: THREE.Vector3 | null = null;
    for (const w of visibleWalls) {
      if (!selectedSet.has(w.id)) continue;
      const n = normalizeWallSegment(w);
      if (!n) continue;
      const p1 = pixelToWorld(n.x1, n.y1, mapWidth, mapHeight, gridSize);
      const p2 = pixelToWorld(n.x2, n.y2, mapWidth, mapHeight, gridSize);
      const len = Math.max(0.2, Math.hypot(p2.x - p1.x, p2.z - p1.z));
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.55), highlightMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = Math.atan2(p2.z - p1.z, p2.x - p1.x);
      strip.position.set((p1.x + p2.x) / 2, 0.03, (p1.z + p2.z) / 2);
      wr.add(strip);
      if (!focusPos) {
        focusPos = new THREE.Vector3((p1.x + p2.x) / 2, 0.8, (p1.z + p2.z) / 2);
      }
    }

    // Position 5ft Hero Scale Figure right beside the focused wall
    if (heroRef.current) {
      heroRef.current.visible = showHeroScale;
      if (focusPos) {
        heroRef.current.position.set(focusPos.x, 0, focusPos.z + 1.0);
      } else {
        heroRef.current.position.set(0, 0, 1.2);
      }
    }

    if (focusPos && controlsRef.current && cameraRef.current) {
      controlsRef.current.target.copy(focusPos);
      controlsRef.current.update();
    }

    let cancelled = false;
    for (const { wall, asset } of glbEntries) {
      loadForgedWallTemplate(asset.glbUrl!)
        .then((tpl) => {
          if (cancelled) return;
          const inst = buildAlignedForgedWallInstance(tpl, wall, asset, {
            mapWidth,
            mapHeight,
            gridSize,
            displayMode: 'full',
          });
          if (inst && !cancelled) wr.add(inst);
        })
        .catch(() => {
          // ignore preview load errors
        });
    }

    return () => {
      cancelled = true;
      built.dispose();
    };
  }, [
    walls,
    forgedWalls,
    selectedWallIds,
    soloSelected,
    showHeroScale,
    mapWidth,
    mapHeight,
    gridSize,
    defaultWallMaterial,
  ]);

  const applyCameraPreset = (preset: 'iso' | 'hero' | 'top') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const t = ctrl.target;
    if (preset === 'top') {
      cam.position.set(t.x, 14, t.z + 0.01);
    } else if (preset === 'hero') {
      cam.position.set(t.x + 2.5, 2.6, t.z + 4.8);
    } else {
      cam.position.set(t.x + 5.5, 7.2, t.z + 7.5);
    }
    ctrl.update();
  };

  return (
    <div
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        pressedKeysRef.current.clear();
      }}
      className={
        poppedOut
          ? 'fixed inset-6 z-[140] rounded-2xl border border-amber-500/60 bg-[#0b0e14] shadow-2xl flex flex-col overflow-hidden'
          : `relative border-t border-slate-800 bg-[#0b0e14] flex flex-col transition-all ${
              expanded ? 'h-80' : 'h-48'
            }`
      }
    >
      {/* Top Overlay Controls */}
      <div className="absolute top-2 left-2 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700/80 text-[10px] font-semibold text-amber-300">
            Live 3D Room Preview ({walls.length} walls)
          </span>
          <div className="flex items-center gap-0.5 p-0.5 rounded bg-slate-950/90 border border-slate-700/80 text-[10px]">
            {(
              [
                ['iso', 'Iso'],
                ['hero', 'Hero'],
                ['top', 'Top'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => applyCameraPreset(id)}
                className="px-1.5 py-0.5 rounded text-slate-300 hover:text-amber-200 hover:bg-slate-800 transition"
                title={`Snap camera to ${label} view`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 pointer-events-auto">
          <button
            onClick={() => setSoloSelected((v) => !v)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border transition ${
              soloSelected
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                : 'bg-slate-950/90 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Show only the selected wall(s) or the whole room"
          >
            <Eye className="w-3 h-3" />
            {soloSelected ? 'Solo Wall' : 'Whole Room'}
          </button>
          <button
            onClick={() => setShowHeroScale((v) => !v)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border transition ${
              showHeroScale
                ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                : 'bg-slate-950/90 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Toggle 5 ft Hero Scale Mini next to the selected wall"
          >
            <User className="w-3 h-3" />
            5ft Scale
          </button>
          {!poppedOut && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="p-1 rounded bg-slate-950/90 border border-slate-700 text-slate-300 hover:text-white"
              title={expanded ? 'Shrink docked 3D preview' : 'Expand docked 3D preview'}
            >
              {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>
          )}
          <button
            onClick={() => setPoppedOut((v) => !v)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
              poppedOut
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-950/90 border-amber-500/50 text-amber-200 hover:bg-amber-500/20'
            }`}
            title={poppedOut ? 'Dock 3D preview back into Wall Forge (Esc)' : 'Pop out Live 3D Room Preview full-screen'}
          >
            {poppedOut ? (
              <>
                <X className="w-3 h-3" />
                Dock
              </>
            ) : (
              <>
                <ExternalLink className="w-3 h-3" />
                Pop Out
              </>
            )}
          </button>
        </div>
      </div>

      <div ref={hostRef} className="w-full h-full" />

      {/* Game-style Controls Hint */}
      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] text-slate-400 pointer-events-none">
        WASD / Left-Drag: Pan · Right-Drag / Q-E: Orbit · Scroll: Zoom
      </div>
    </div>
  );
};
