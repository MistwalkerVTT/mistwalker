import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ClipboardCopy,
  Download,
  ExternalLink,
  FlipHorizontal2,
  Grid,
  Hammer,
  ImagePlus,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Magnet,
  MousePointer,
  Pencil,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ForgedWall3DAsset,
  RoomAnnotation,
  WallSegment,
  WallType,
} from '../../../contract';
import { normalizeWallSegment } from '../wallExtruder';
import { WALL_MATERIALS } from '../materialCatalog';
import {
  findSimilarForgedWall,
  sampleWallStripWithFallbacks,
} from './wallStripSampler';
import { sanitizeForgedWallForPersistence } from './wallForgePersistence';
import {
  buildContactSheetFromClusters,
  clusterWallStrips,
  sliceContactSheetImage,
} from './wallClusterEngine';
import {
  adoptFreeWallMatch,
  deleteWallLibraryEntry,
  fetchWallForgeLibrary,
  generateWallConcept,
  importPersonalGeminiConcept,
  pollMeshyWallTask,
  searchFreeWallMatches,
  startMeshyWallForge,
  updateWallLibraryEntry,
} from './wallForgeClient';
import { WallForgeRoomPreview3D } from './WallForgeRoomPreview3D';
import type {
  ContactSheetBundle,
  FreeWall3DCandidate,
  WallForgeConceptResponse,
  WallForgeFreeSearchResponse,
  WallForgeLibraryEntry,
  WallLine2D,
  WallStripSampleResult,
  WallStyleCluster,
} from './wallForgeTypes';

export interface WallForgeStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** When true, renders inline as a full-workspace studio tab instead of a floating popout modal. */
  inline?: boolean;
  apiBase?: string;
  sceneTitle?: string;
  mapUrl?: string | null;
  mapWidth?: number;
  mapHeight?: number;
  gridSize?: number;
  walls?: WallSegment[];
  zones?: RoomAnnotation[];
  defaultWallMaterial?: string;
  /** Optional wall ID to pre-select when opening from a clicked 3D wall. */
  initialWallId?: string | null;
  /** Existing forged walls in the scene for 0-credit perceptual clustering & reuse. */
  existingForgedWalls?: Record<string, ForgedWall3DAsset>;
  /** Called when walls are drawn, moved, categorized, or deleted inside Wall Forge (syncs live to 3D!). */
  onWallsChange?: (nextWalls: WallSegment[]) => void;
  /** Called when the user confirms applying a forged 3D wall GLB or Relief mesh to a wall segment. */
  onApplyForgedWall?: (wallId: string, asset: ForgedWall3DAsset) => void;
}

const EMPTY_WALLS: WallSegment[] = [];
const EMPTY_ZONES: RoomAnnotation[] = [];
const EMPTY_FORGED_WALLS: Record<string, ForgedWall3DAsset> = {};

const TIER_BADGE_COLORS: Record<number, string> = {
  0: 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40',
  1: 'bg-teal-900/70 text-teal-200 border-teal-500/40',
  2: 'bg-sky-900/70 text-sky-200 border-sky-500/40',
  3: 'bg-amber-900/70 text-amber-200 border-amber-500/40',
  4: 'bg-orange-900/70 text-orange-200 border-orange-500/40',
  5: 'bg-purple-900/70 text-purple-200 border-purple-500/40',
  6: 'bg-rose-900/70 text-rose-200 border-rose-500/40',
};

type EditorTool = 'chain' | 'line' | 'select';
type InspectorTab = 'walls' | 'forge' | 'tune' | 'library';
type WallCategoryOption = 'solid' | 'doorway' | 'secret_door' | 'window' | 'half_wall';

function mapCategoryToWallType(cat: WallCategoryOption): WallType {
  if (cat === 'doorway') return 'door';
  if (cat === 'secret_door') return 'secret_door';
  if (cat === 'window') return 'window';
  if (cat === 'half_wall') return 'terrain';
  return 'normal';
}

const WallOpeningThumb: React.FC<{ kind: WallCategoryOption }> = ({ kind }) => {
  return (
    <svg viewBox="0 0 64 36" className="w-full h-9 rounded bg-slate-950 border border-slate-800">
      {/* Stone masonry backdrop */}
      <rect x="2" y={kind === 'half_wall' ? 18 : 4} width="60" height={kind === 'half_wall' ? 16 : 30} rx="2" fill="#475569" />
      <path
        d={
          kind === 'half_wall'
            ? 'M2 26 H62 M20 18 V26 M42 18 V26 M12 26 V34 M32 26 V34 M52 26 V34'
            : 'M2 14 H62 M2 24 H62 M18 4 V14 M44 4 V14 M10 14 V24 M32 14 V24 M52 14 V24 M20 24 V34 M42 24 V34'
        }
        stroke="#1e293b"
        strokeWidth="1.2"
      />
      {kind === 'doorway' && (
        <>
          <path d="M22 34 V15 C22 10 42 10 42 15 V34 Z" fill="#78350f" stroke="#f59e0b" strokeWidth="1.4" />
          <circle cx="38" cy="24" r="1.4" fill="#fbbf24" />
        </>
      )}
      {kind === 'secret_door' && (
        <>
          <rect x="22" y="10" width="20" height="24" fill="#581c87" fillOpacity="0.45" stroke="#a855f7" strokeWidth="1.3" strokeDasharray="3 2" />
          <circle cx="32" cy="21" r="3" fill="none" stroke="#c084fc" strokeWidth="1.2" />
        </>
      )}
      {kind === 'window' && (
        <>
          <rect x="21" y="10" width="22" height="14" rx="1.5" fill="#0284c7" fillOpacity="0.65" stroke="#38bdf8" strokeWidth="1.4" />
          <path d="M32 10 V24 M21 17 H43" stroke="#bae6fd" strokeWidth="1" />
        </>
      )}
      {kind === 'half_wall' && (
        <rect x="2" y="16" width="60" height="3" rx="1" fill="#94a3b8" />
      )}
    </svg>
  );
};

export const WallForgeStudioModal: React.FC<WallForgeStudioModalProps> = ({
  isOpen,
  onClose,
  inline = false,
  apiBase = '/api/3d',
  sceneTitle = 'Dungeon Map',
  mapUrl = null,
  mapWidth = 1536,
  mapHeight = 1024,
  gridSize = 64,
  walls = EMPTY_WALLS,
  zones = EMPTY_ZONES,
  defaultWallMaterial = 'Weathered Dungeon Stone',
  initialWallId = null,
  existingForgedWalls = EMPTY_FORGED_WALLS,
  onWallsChange,
  onApplyForgedWall,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const conceptImportInputRef = useRef<HTMLInputElement | null>(null);
  const contactSheetImportRef = useRef<HTMLInputElement | null>(null);

  // Local fallback wall list when parent doesn't supply onWallsChange
  const [localWalls, setLocalWalls] = useState<WallSegment[]>(walls);
  useEffect(() => {
    setLocalWalls(walls);
  }, [walls]);

  const activeWalls = onWallsChange ? walls : localWalls;
  const commitWalls = useCallback(
    (next: WallSegment[]) => {
      if (onWallsChange) {
        onWallsChange(next);
      } else {
        setLocalWalls(next);
      }
    },
    [onWallsChange]
  );

  const normalizedWalls = useMemo(() => {
    return activeWalls
      .map((w) => normalizeWallSegment(w))
      .filter((w): w is NonNullable<typeof w> => Boolean(w));
  }, [activeWalls]);

  // Map image & pan/zoom viewport state
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: mapWidth, h: mapHeight });
  const [customMapName, setCustomMapName] = useState<string | null>(null);
  const [customMapUrl, setCustomMapUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panDragRef = useRef<{ startX: number; startY: number; origPanX: number; origPanY: number } | null>(null);

  // 2D Wall Editor state
  const [tool, setTool] = useState<EditorTool>('chain');
  const [snapGrid, setSnapGrid] = useState<boolean>(false);
  const [snapVertex, setSnapVertex] = useState<boolean>(true);
  const [selectedWallIds, setSelectedWallIds] = useState<string[]>([]);
  const [chainAnchor, setChainAnchor] = useState<{ x: number; y: number } | null>(null);
  const [hoverMapPt, setHoverMapPt] = useState<{ x: number; y: number; snappedVertex?: boolean } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [draggingHandle, setDraggingHandle] = useState<{ wallId: string; end: 'p1' | 'p2' } | null>(null);

  // Sampling & Inspector state
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('walls');
  const [stripDepthPx, setStripDepthPx] = useState<number>(Math.max(44, Math.round(gridSize * 1.15)));
  const [preferredSide, setPreferredSide] = useState<1 | -1>(-1);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [similarityThreshold] = useState<number>(82);

  // Clustering & Contact Sheet state
  const [clusters, setClusters] = useState<WallStyleCluster[]>([]);
  const [contactSheet, setContactSheet] = useState<ContactSheetBundle | null>(null);

  // Gemini Engine state
  const [geminiMode, setGeminiMode] = useState<'personal_web' | 'api_auto'>('personal_web');
  const [personalApiKey, setPersonalApiKey] = useState<string>(() => {
    try {
      return window.localStorage.getItem('mw3d_personal_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [copiedPromptToast, setCopiedPromptToast] = useState<boolean>(false);

  // Forge Pipeline state
  const [sampleResult, setSampleResult] = useState<WallStripSampleResult | null>(null);
  const [conceptResult, setConceptResult] = useState<WallForgeConceptResponse | null>(null);
  const [freeSearchResult, setFreeSearchResult] = useState<WallForgeFreeSearchResponse | null>(null);
  const [finalGlbUrl, setFinalGlbUrl] = useState<string | null>(null);
  const [finalRenderMode, setFinalRenderMode] = useState<'glb' | 'relief'>('relief');
  const [finalReliefUrl, setFinalReliefUrl] = useState<string | null>(null);
  const [finalSource, setFinalSource] = useState<
    'local_cache' | 'free_library' | 'meshy' | 'relief_zero_credit'
  >('relief_zero_credit');
  const [finalScore, setFinalScore] = useState<number | undefined>(undefined);
  const [autoAlternateMirror, setAutoAlternateMirror] = useState<boolean>(true);

  // Architectural & PBR tuning controls
  const [wallCategory, setWallCategory] = useState<WallCategoryOption>('solid');
  const [heightWorld, setHeightWorld] = useState<number>(1.9);
  const [thicknessWorld, setThicknessWorld] = useState<number>(0.34);
  const [reliefDepth, setReliefDepth] = useState<number>(0.16);
  const [yOffsetWorld, setYOffsetWorld] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(1.0);
  const [autoTrimBg, setAutoTrimBg] = useState<boolean>(true);
  const [cornerCap, setCornerCap] = useState<boolean>(true);
  const [tilingMode, setTilingMode] = useState<'stretch' | 'tile'>('stretch');
  const [mirrorX, setMirrorX] = useState<boolean>(false);

  // Wall Library Manager state
  const [libraryEntries, setLibraryEntries] = useState<WallForgeLibraryEntry[]>([]);
  const [libSearch, setLibSearch] = useState<string>('');
  const [libFavOnly, setLibFavOnly] = useState<boolean>(false);
  const [renamingSlug, setRenamingSlug] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');

  const [busyStage, setBusyStage] = useState<
    null | 'concept' | 'search' | 'adopt' | 'meshy' | 'batch'
  >(null);
  const [autoProgress, setAutoProgress] = useState<{
    active: boolean;
    label: string;
    current: number;
    total: number;
  } | null>(null);
  const cancelAutoRef = useRef<boolean>(false);
  const [manualGeminiOpen, setManualGeminiOpen] = useState<boolean>(false);
  const [meshyProgress, setMeshyProgress] = useState<number>(0);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const flashBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  // Primary selected wall line (first of selectedWallIds)
  const primaryWallId = selectedWallIds[0] || null;
  const primaryWall = useMemo<WallLine2D | null>(() => {
    if (!primaryWallId) return null;
    const found = normalizedWalls.find((w) => w.id === primaryWallId);
    if (!found) return null;
    return {
      id: found.id,
      x1: found.x1,
      y1: found.y1,
      x2: found.x2,
      y2: found.y2,
      wallType: found.wallType,
    };
  }, [primaryWallId, normalizedWalls]);

  // Sync tuning sliders whenever primary selected forged wall changes
  useEffect(() => {
    if (!primaryWallId) return;
    const f = existingForgedWalls[primaryWallId];
    if (!f) return;
    setWallCategory(f.wallCategory || 'solid');
    setHeightWorld(f.heightWorld ?? 1.9);
    setThicknessWorld(f.thicknessWorld ?? 0.34);
    setReliefDepth(f.reliefDepth ?? 0.16);
    setYOffsetWorld(f.yOffsetWorld ?? 0);
    setBrightness(f.brightness ?? 1.0);
    setAutoTrimBg(f.autoTrimBg !== false);
    setCornerCap(f.cornerCap !== false);
    setTilingMode(f.tilingMode || 'stretch');
    setMirrorX(Boolean(f.mirrorX));
  }, [primaryWallId, existingForgedWalls]);

  // Load battlemap image & library when opened
  useEffect(() => {
    if (!isOpen) return;
    fetchWallForgeLibrary(apiBase).then(setLibraryEntries);

    const activeSrc = customMapUrl || mapUrl;
    if (!activeSrc) {
      setLoadedImg(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setLoadedImg(img);
      setImgDims({
        w: customMapUrl ? img.naturalWidth || 1536 : mapWidth || img.naturalWidth || 1536,
        h: customMapUrl ? img.naturalHeight || 1024 : mapHeight || img.naturalHeight || 1024,
      });
    };
    img.onerror = () => setLoadedImg(null);
    img.src = activeSrc;
  }, [isOpen, mapUrl, customMapUrl, mapWidth, mapHeight, apiBase]);

  // Pre-select wall if opened with initialWallId
  useEffect(() => {
    if (!isOpen || !initialWallId) return;
    setSelectedWallIds([initialWallId]);
    setTool('select');
  }, [isOpen, initialWallId]);

  // Keyboard shortcuts: Esc ends chain; Delete removes selected walls
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        setChainAnchor(null);
        setDragStart(null);
        setDragCurrent(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWallIds.length > 0) {
        const delSet = new Set(selectedWallIds);
        commitWalls(activeWalls.filter((w) => !delSet.has(w.id)));
        setSelectedWallIds([]);
        flashBanner(`Deleted ${delSet.size} wall(s)`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, selectedWallIds, activeWalls, commitWalls, flashBanner]);

  // Re-run Stage 1 strip sampler whenever primary wall, map, depth, or side changes
  useEffect(() => {
    if (!isOpen || !primaryWall) {
      setSampleResult(null);
      return;
    }
    const res = sampleWallStripWithFallbacks(primaryWall, {
      sourceImage: loadedImg,
      mapWidth: imgDims.w,
      mapHeight: imgDims.h,
      gridSize,
      allWalls: activeWalls,
      zones,
      stripDepthPx,
      preferredSide,
    });
    setSampleResult(res);
  }, [isOpen, primaryWall, loadedImg, imgDims, gridSize, activeWalls, zones, stripDepthPx, preferredSide]);

  // Coordinate transform helpers (Pan + Zoom)
  const getViewTransform = useCallback(
    (cw: number, ch: number) => {
      const baseScale = Math.min(cw / Math.max(1, imgDims.w), ch / Math.max(1, imgDims.h));
      const scale = baseScale * zoom;
      const offsetX = (cw - imgDims.w * scale) / 2 + pan.x;
      const offsetY = (ch - imgDims.h * scale) / 2 + pan.y;
      return { scale, offsetX, offsetY };
    },
    [imgDims, zoom, pan]
  );

  const applySnap = useCallback(
    (rawX: number, rawY: number, ignoreWallId?: string) => {
      let x = Math.max(0, Math.min(imgDims.w, rawX));
      let y = Math.max(0, Math.min(imgDims.h, rawY));
      let snappedVertex = false;

      if (snapVertex) {
        const snapDist = Math.max(14, gridSize * 0.3) / Math.max(0.5, zoom);
        let bestD = snapDist;
        for (const w of normalizedWalls) {
          if (w.id === ignoreWallId) continue;
          for (const pt of [
            { x: w.x1, y: w.y1 },
            { x: w.x2, y: w.y2 },
          ]) {
            const d = Math.hypot(pt.x - x, pt.y - y);
            if (d < bestD) {
              bestD = d;
              x = pt.x;
              y = pt.y;
              snappedVertex = true;
            }
          }
        }
      }

      if (!snappedVertex && snapGrid) {
        const step = Math.max(16, gridSize / 2);
        x = Math.round(x / step) * step;
        y = Math.round(y / step) * step;
      }

      return { x, y, snappedVertex };
    },
    [imgDims, snapVertex, snapGrid, gridSize, zoom, normalizedWalls]
  );

  const canvasEventToMapCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const { scale, offsetX, offsetY } = getViewTransform(canvas.width, canvas.height);
      return {
        x: (cx - offsetX) / scale,
        y: (cy - offsetY) / scale,
        cx,
        cy,
      };
    },
    [getViewTransform]
  );

  // Render interactive 2D Battlemap + Walls + Selection Handles + Sample Box + Chain Preview
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(0, 0, cw, ch);

    const { scale, offsetX, offsetY } = getViewTransform(cw, ch);
    const toCanvas = (x: number, y: number) => ({
      x: offsetX + x * scale,
      y: offsetY + y * scale,
    });

    if (loadedImg) {
      ctx.drawImage(loadedImg, offsetX, offsetY, imgDims.w * scale, imgDims.h * scale);
    }

    // Subtle grid when snapGrid is active or no map loaded
    if (snapGrid || !loadedImg) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= imgDims.w; gx += gridSize) {
        const p = toCanvas(gx, 0);
        ctx.beginPath();
        ctx.moveTo(p.x, offsetY);
        ctx.lineTo(p.x, offsetY + imgDims.h * scale);
        ctx.stroke();
      }
      for (let gy = 0; gy <= imgDims.h; gy += gridSize) {
        const p = toCanvas(0, gy);
        ctx.beginPath();
        ctx.moveTo(offsetX, p.y);
        ctx.lineTo(offsetX + imgDims.w * scale, p.y);
        ctx.stroke();
      }
    }

    const selectedSet = new Set(selectedWallIds);

    // Draw all walls
    for (const n of normalizedWalls) {
      const p1 = toCanvas(n.x1, n.y1);
      const p2 = toCanvas(n.x2, n.y2);
      const isSelected = selectedSet.has(n.id);
      const isForged = Boolean(existingForgedWalls[n.id]);

      ctx.strokeStyle = isSelected
        ? '#ef4444'
        : isForged
          ? '#10b981'
          : 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = isSelected ? 5 : isForged ? 3.5 : 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Draggable endpoint handles on selected walls
      if (isSelected) {
        for (const pt of [p1, p2]) {
          ctx.fillStyle = '#fef2f2';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Tier 3 ray-cast line
    if (sampleResult?.rayCastLine) {
      const r1 = toCanvas(sampleResult.rayCastLine.x1, sampleResult.rayCastLine.y1);
      const r2 = toCanvas(sampleResult.rayCastLine.x2, sampleResult.rayCastLine.y2);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r1.x, r1.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Sampled strip box
    if (sampleResult?.sampledBox) {
      const b = sampleResult.sampledBox;
      const c = toCanvas(b.cx, b.cy);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(b.angleRad);
      ctx.fillStyle = sampleResult.isSyntheticReference
        ? 'rgba(245, 158, 11, 0.22)'
        : 'rgba(16, 185, 129, 0.22)';
      ctx.strokeStyle = sampleResult.isSyntheticReference ? '#f59e0b' : '#10b981';
      ctx.lineWidth = 2;
      ctx.fillRect((-b.width * scale) / 2, (-b.depth * scale) / 2, b.width * scale, b.depth * scale);
      ctx.strokeRect((-b.width * scale) / 2, (-b.depth * scale) / 2, b.width * scale, b.depth * scale);
      ctx.restore();
    }

    // Live rubber-band preview (Line drag OR Polyline chain)
    const previewA = dragStart || (tool === 'chain' ? chainAnchor : null);
    const previewB = dragCurrent || (tool === 'chain' && chainAnchor ? hoverMapPt : null);
    if (previewA && previewB) {
      const p1 = toCanvas(previewA.x, previewA.y);
      const p2 = toCanvas(previewB.x, previewB.y);
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Magnetic snap indicator ring
    if (hoverMapPt?.snappedVertex && (tool === 'chain' || tool === 'line' || draggingHandle)) {
      const sp = toCanvas(hoverMapPt.x, hoverMapPt.y);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [
    isOpen,
    loadedImg,
    imgDims,
    gridSize,
    snapGrid,
    normalizedWalls,
    selectedWallIds,
    existingForgedWalls,
    sampleResult,
    dragStart,
    dragCurrent,
    chainAnchor,
    hoverMapPt,
    tool,
    draggingHandle,
    getViewTransform,
  ]);

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((z) => Math.max(0.5, Math.min(4.5, Number((z * factor).toFixed(2)))));
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Middle-click or Alt+Click pans the 2D battlemap
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      e.preventDefault();
      panDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      return;
    }

    // Right-click finishes a polyline chain cleanly
    if (e.button === 2) {
      setChainAnchor(null);
      return;
    }

    const raw = canvasEventToMapCoords(e);
    if (!raw) return;

    if (tool === 'select') {
      // 1. Check draggable endpoint handles on already-selected walls first
      const handleRadius = 16 / Math.max(0.5, zoom);
      for (const w of normalizedWalls) {
        if (!selectedWallIds.includes(w.id)) continue;
        if (Math.hypot(raw.x - w.x1, raw.y - w.y1) <= handleRadius) {
          setDraggingHandle({ wallId: w.id, end: 'p1' });
          return;
        }
        if (Math.hypot(raw.x - w.x2, raw.y - w.y2) <= handleRadius) {
          setDraggingHandle({ wallId: w.id, end: 'p2' });
          return;
        }
      }

      // 2. Hit-test wall segments (Shift+Click multi-selects!)
      let bestId: string | null = null;
      let bestDist = 22 / Math.max(0.5, zoom);
      for (const n of normalizedWalls) {
        const dx = n.x2 - n.x1;
        const dy = n.y2 - n.y1;
        const lenSq = Math.max(1, dx * dx + dy * dy);
        const t = Math.max(0, Math.min(1, ((raw.x - n.x1) * dx + (raw.y - n.y1) * dy) / lenSq));
        const d = Math.hypot(raw.x - (n.x1 + t * dx), raw.y - (n.y1 + t * dy));
        if (d < bestDist) {
          bestDist = d;
          bestId = n.id;
        }
      }
      if (bestId) {
        if (e.shiftKey) {
          setSelectedWallIds((prev) =>
            prev.includes(bestId!) ? prev.filter((id) => id !== bestId) : [...prev, bestId!]
          );
        } else {
          setSelectedWallIds([bestId]);
        }
        setStatusError(null);
      } else if (!e.shiftKey) {
        setSelectedWallIds([]);
      }
      return;
    }

    const snapped = applySnap(raw.x, raw.y);

    if (tool === 'chain') {
      if (!chainAnchor) {
        setChainAnchor({ x: snapped.x, y: snapped.y });
      } else {
        const dist = Math.hypot(snapped.x - chainAnchor.x, snapped.y - chainAnchor.y);
        if (dist >= 12) {
          const newId = `wf_wall_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
          const newWall: WallSegment = {
            id: newId,
            x1: chainAnchor.x,
            y1: chainAnchor.y,
            x2: snapped.x,
            y2: snapped.y,
            wallType: mapCategoryToWallType(wallCategory),
            blocksLight: true,
            blocksSight: true,
            blocksMovement: true,
          };
          commitWalls([...activeWalls, newWall]);
          setSelectedWallIds([newId]);
          setChainAnchor({ x: snapped.x, y: snapped.y });
        }
      }
      return;
    }

    // Single Line drag
    setDragStart({ x: snapped.x, y: snapped.y });
    setDragCurrent({ x: snapped.x, y: snapped.y });
    setStatusError(null);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (panDragRef.current) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setPan({ x: panDragRef.current.origPanX + dx, y: panDragRef.current.origPanY + dy });
      return;
    }

    const raw = canvasEventToMapCoords(e);
    if (!raw) return;

    if (draggingHandle) {
      const snapped = applySnap(raw.x, raw.y, draggingHandle.wallId);
      setHoverMapPt(snapped);
      commitWalls(
        activeWalls.map((w) => {
          if (w.id !== draggingHandle.wallId) return w;
          const n = normalizeWallSegment(w);
          if (!n) return w;
          return draggingHandle.end === 'p1'
            ? { ...w, x1: snapped.x, y1: snapped.y, x2: n.x2, y2: n.y2, p1: undefined, p2: undefined }
            : { ...w, x1: n.x1, y1: n.y1, x2: snapped.x, y2: snapped.y, p1: undefined, p2: undefined };
        })
      );
      return;
    }

    const snapped = applySnap(raw.x, raw.y);
    setHoverMapPt(snapped);
    if (dragStart) {
      setDragCurrent({ x: snapped.x, y: snapped.y });
    }
  };

  const handleCanvasMouseUp = () => {
    panDragRef.current = null;
    if (draggingHandle) {
      setDraggingHandle(null);
      return;
    }
    if (!dragStart || !dragCurrent) return;
    const dist = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y);
    if (dist >= 12) {
      const newId = `wf_wall_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const newWall: WallSegment = {
        id: newId,
        x1: dragStart.x,
        y1: dragStart.y,
        x2: dragCurrent.x,
        y2: dragCurrent.y,
        wallType: mapCategoryToWallType(wallCategory),
        blocksLight: true,
        blocksSight: true,
        blocksMovement: true,
      };
      commitWalls([...activeWalls, newWall]);
      setSelectedWallIds([newId]);
    }
    setDragStart(null);
    setDragCurrent(null);
  };

  const handleUploadMap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setCustomMapUrl(dataUrl);
      setCustomMapName(file.name.replace(/\.[^.]+$/, ''));
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    reader.readAsDataURL(file);
  };

  // Helper: sample all walls and condense into at most 6 clean room styles
  const sampleAndClusterAllWalls = useCallback(() => {
    const samples: WallStripSampleResult[] = normalizedWalls.map((w) =>
      sampleWallStripWithFallbacks(
        { id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, wallType: w.wallType },
        {
          sourceImage: loadedImg,
          mapWidth: imgDims.w,
          mapHeight: imgDims.h,
          gridSize,
          allWalls: activeWalls,
          zones,
          stripDepthPx,
          preferredSide,
        }
      )
    );
    const grouped = clusterWallStrips(samples, 78, 6);
    setClusters(grouped);
    return { samples, grouped };
  }, [normalizedWalls, loadedImg, imgDims, gridSize, activeWalls, zones, stripDepthPx, preferredSide]);

  // 1-CLICK AUTOMATION #1: Auto-Forge Entire Map ($0 Instant PBR Relief — zero API calls, zero manual steps!)
  const handleAutoForgeEntireMapInstant = async () => {
    if (!onApplyForgedWall || normalizedWalls.length === 0) {
      setStatusError('No walls found to auto-forge.');
      return;
    }
    setStatusError(null);
    cancelAutoRef.current = false;
    setBusyStage('batch');
    try {
      setAutoProgress({
        active: true,
        label: `Sampling & clustering ${normalizedWalls.length} walls into room styles...`,
        current: 0,
        total: 6,
      });
      // Yield 1 frame so progress bar paints immediately
      await new Promise((r) => setTimeout(r, 20));

      const { grouped } = sampleAndClusterAllWalls();
      const totalStyles = grouped.length;
      let totalApplied = 0;

      for (let i = 0; i < totalStyles; i++) {
        if (cancelAutoRef.current) break;
        const cluster = grouped[i];
        setAutoProgress({
          active: true,
          label: `Forging Style ${cluster.slotLetter} (${i + 1}/${totalStyles}) -> ${cluster.memberWallIds.length} walls...`,
          current: i + 1,
          total: totalStyles,
        });

        if (!cluster.stripDataUrl) continue;

        // Save the extracted battlemap strip as a reusable PBR Relief wall texture on disk ($0!)
        const imported = await importPersonalGeminiConcept(cluster.stripDataUrl, null, {
          apiBase,
          sceneTitle: customMapName || sceneTitle,
          materialLabel: defaultWallMaterial,
          title: `${customMapName || sceneTitle} · Style ${cluster.slotLetter}`,
        });

        cluster.memberWallIds.forEach((wid, idx) => {
          const wNorm = normalizedWalls.find((nw) => nw.id === wid);
          const asset = sanitizeForgedWallForPersistence({
            wallId: wid,
            renderMode: 'relief',
            reliefTextureUrl: imported.conceptImageUrl,
            conceptImageUrl: imported.conceptImageUrl,
            sourceStripUrl: imported.conceptImageUrl,
            source: 'relief_zero_credit',
            fallbackTier: cluster.fallbackTier,
            fallbackReason: `Auto-Forged Style ${cluster.slotLetter} ($0 Instant PBR Relief)`,
            materialTag: defaultWallMaterial,
            wallCategory,
            heightWorld,
            thicknessWorld,
            reliefDepth,
            yOffsetWorld,
            brightness,
            autoTrimBg: false, // direct battlemap strip is already edge-to-edge masonry!
            cornerCap,
            tilingMode: 'tile',
            bayLengthWorld: 2.5,
            mirrorX: idx % 2 === 1,
            stripHash: cluster.stripHash,
            geometryAnchor: wNorm
              ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
              : undefined,
            createdAt: Date.now(),
          });
          onApplyForgedWall(wid, asset);
          totalApplied++;
        });
      }

      fetchWallForgeLibrary(apiBase).then(setLibraryEntries);
      flashBanner(
        cancelAutoRef.current
          ? `Stopped early — auto-forged ${totalApplied} walls.`
          : `Auto-forged all ${totalApplied} walls across ${totalStyles} styles ($0 Instant PBR)!`
      );
    } catch (err: any) {
      setStatusError(err?.message || 'Auto-forge failed.');
    } finally {
      setAutoProgress(null);
      setBusyStage(null);
    }
  };

  // 1-CLICK AUTOMATION #2: Auto-Upgrade Top Room Styles with Nano Banana Pro AI (only ~4-6 calls for 177 walls!)
  const handleAutoForgeAllStylesWithAI = async () => {
    if (!onApplyForgedWall || normalizedWalls.length === 0) {
      setStatusError('No walls found to auto-forge.');
      return;
    }
    setStatusError(null);
    cancelAutoRef.current = false;
    setBusyStage('batch');
    try {
      setAutoProgress({
        active: true,
        label: `Clustering ${normalizedWalls.length} walls into top room styles...`,
        current: 0,
        total: 6,
      });
      await new Promise((r) => setTimeout(r, 20));

      const { samples, grouped } = sampleAndClusterAllWalls();
      const sampleById = new Map<string, WallStripSampleResult>(
        samples.map((s) => [s.wallId, s])
      );
      const totalStyles = grouped.length;
      let totalApplied = 0;

      for (let i = 0; i < totalStyles; i++) {
        if (cancelAutoRef.current) break;
        const cluster = grouped[i];
        const repSample = sampleById.get(cluster.representativeWallId);
        if (!repSample) continue;

        setAutoProgress({
          active: true,
          label: `AI Rendering Style ${cluster.slotLetter} (${i + 1}/${totalStyles}) for ${cluster.memberWallIds.length} walls...`,
          current: i + 1,
          total: totalStyles,
        });

        const concept = await generateWallConcept(repSample, {
          apiBase,
          sceneTitle: customMapName || sceneTitle,
          materialLabel: defaultWallMaterial,
          gridSize,
          customPrompt,
          geminiApiKey: personalApiKey || undefined,
        });

        cluster.memberWallIds.forEach((wid, idx) => {
          const wNorm = normalizedWalls.find((nw) => nw.id === wid);
          const asset = sanitizeForgedWallForPersistence({
            wallId: wid,
            renderMode: 'relief',
            reliefTextureUrl: concept.conceptImageUrl,
            conceptImageUrl: concept.conceptImageUrl,
            sourceStripUrl: concept.sourceStripUrl,
            source: 'relief_zero_credit',
            fallbackTier: cluster.fallbackTier,
            fallbackReason: `AI Auto-Forged Style ${cluster.slotLetter} (${concept.modelUsed})`,
            materialTag: concept.analysis.material,
            features: concept.analysis.features,
            wallCategory,
            heightWorld,
            thicknessWorld,
            reliefDepth,
            yOffsetWorld,
            brightness,
            autoTrimBg: true,
            cornerCap,
            tilingMode: 'tile',
            bayLengthWorld: 2.5,
            mirrorX: idx % 2 === 1,
            stripHash: cluster.stripHash,
            geometryAnchor: wNorm
              ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
              : undefined,
            createdAt: Date.now(),
          });
          onApplyForgedWall(wid, asset);
          totalApplied++;
        });
      }

      fetchWallForgeLibrary(apiBase).then(setLibraryEntries);
      flashBanner(
        cancelAutoRef.current
          ? `Stopped early — AI upgraded ${totalApplied} walls.`
          : `AI Auto-Forged all ${totalApplied} walls from just ${totalStyles} styles!`
      );
    } catch (err: any) {
      setStatusError(err?.message || 'AI Auto-Forge failed. Try $0 Instant PBR or check Gemini key.');
    } finally {
      setAutoProgress(null);
      setBusyStage(null);
    }
  };

  // Smart Room Clustering across all drawn walls
  const handleAutoClusterRoom = () => {
    if (normalizedWalls.length === 0) {
      setStatusError('Draw at least 1 wall first to run room clustering.');
      return;
    }
    setStatusError(null);
    const { grouped } = sampleAndClusterAllWalls();
    setContactSheet(null);
    flashBanner(
      `Grouped ${normalizedWalls.length} walls into ${grouped.length} style cluster(s)!`
    );
  };

  // Build $0 Personal Gemini 2x2 / 3x2 Contact Sheet from Clusters
  const handleBuildContactSheet = async (openGemini: boolean) => {
    const activeClusters = clusters.length > 0 ? clusters : (() => {
      const samples = normalizedWalls.map((w) =>
        sampleWallStripWithFallbacks(
          { id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, wallType: w.wallType },
          {
            sourceImage: loadedImg,
            mapWidth: imgDims.w,
            mapHeight: imgDims.h,
            gridSize,
            allWalls: activeWalls,
            zones,
            stripDepthPx,
            preferredSide,
          }
        )
      );
      const c = clusterWallStrips(samples, 78);
      setClusters(c);
      return c;
    })();

    if (activeClusters.length === 0) {
      setStatusError('Draw at least 1 wall before building a Contact Sheet.');
      return;
    }
    setStatusError(null);
    setBusyStage('batch');
    try {
      const sheet = await buildContactSheetFromClusters(activeClusters, defaultWallMaterial);
      setContactSheet(sheet);

      // Copy unified contact-sheet prompt + download sheet PNG
      try {
        await navigator.clipboard.writeText(sheet.prompt);
        setCopiedPromptToast(true);
        setTimeout(() => setCopiedPromptToast(false), 2500);
      } catch {
        // ignore clipboard error
      }
      const a = document.createElement('a');
      a.href = sheet.dataUrl;
      a.download = `wall_forge_contact_sheet_${sheet.cols}x${sheet.rows}.png`;
      a.click();

      if (openGemini) {
        window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
      }
      flashBanner(`Contact Sheet (${sheet.slots.length} clusters) downloaded & prompt copied!`);
    } catch (err: any) {
      setStatusError(err?.message || 'Failed to build contact sheet.');
    } finally {
      setBusyStage(null);
    }
  };

  // Auto-slice a pasted Gemini Contact Sheet and apply each cluster to all its member walls!
  const handleImportContactSheetResult = useCallback(
    async (sheetDataUrl: string) => {
      if (!contactSheet || !onApplyForgedWall) return;
      setBusyStage('batch');
      setStatusError(null);
      try {
        const slices = await sliceContactSheetImage(
          sheetDataUrl,
          contactSheet.cols,
          contactSheet.rows,
          contactSheet.slots.length
        );
        let appliedCount = 0;
        for (let i = 0; i < slices.length && i < contactSheet.slots.length; i++) {
          const slot = contactSheet.slots[i];
          const imported = await importPersonalGeminiConcept(slices[i], null, {
            apiBase,
            sceneTitle: customMapName || sceneTitle,
            materialLabel: defaultWallMaterial,
            title: `${customMapName || sceneTitle} · Wall ${slot.slotLetter}`,
          });
          slot.memberWallIds.forEach((wid, idx) => {
            const wNorm = normalizedWalls.find((nw) => nw.id === wid);
            const asset = sanitizeForgedWallForPersistence({
              wallId: wid,
              renderMode: 'relief',
              reliefTextureUrl: imported.conceptImageUrl,
              conceptImageUrl: imported.conceptImageUrl,
              source: 'relief_zero_credit',
              fallbackTier: 0,
              fallbackReason: `Batch Contact Sheet Cell ${slot.slotLetter} ($0 Personal Gemini)`,
              materialTag: imported.analysis.material,
              wallCategory,
              heightWorld,
              thicknessWorld,
              reliefDepth,
              yOffsetWorld,
              brightness,
              autoTrimBg,
              cornerCap,
              tilingMode,
              bayLengthWorld: 2.5,
              mirrorX: autoAlternateMirror ? idx % 2 === 1 : mirrorX,
              geometryAnchor: wNorm
                ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
                : undefined,
              createdAt: Date.now(),
            });
            onApplyForgedWall(wid, asset);
            appliedCount++;
          });
        }
        fetchWallForgeLibrary(apiBase).then(setLibraryEntries);
        flashBanner(`Auto-sliced ${slices.length} clusters & applied to ${appliedCount} 3D walls ($0)!`);
      } catch (err: any) {
        setStatusError(err?.message || 'Failed to slice & import contact sheet.');
      } finally {
        setBusyStage(null);
      }
    },
    [
      contactSheet,
      onApplyForgedWall,
      apiBase,
      customMapName,
      sceneTitle,
      defaultWallMaterial,
      normalizedWalls,
      wallCategory,
      heightWorld,
      thicknessWorld,
      reliefDepth,
      yOffsetWorld,
      brightness,
      autoTrimBg,
      cornerCap,
      tilingMode,
      autoAlternateMirror,
      mirrorX,
      flashBanner,
    ]
  );

  const buildPersonalGeminiPrompt = useCallback(() => {
    if (!sampleResult) return '';
    const squares = Math.max(1, Math.round(sampleResult.wallLengthPx / Math.max(24, gridSize)));
    const feet = squares * 5;
    const base = sampleResult.isSyntheticReference
      ? `Using the attached top-down dungeon reference patch, synthesize a matching companion 3D sculpted tabletop terrain wall segment (${squares} grid squares wide / ${feet} ft) in the exact same stone masonry, weathering, moss, and lighting palette (${defaultWallMaterial}).`
      : `Reconstruct the attached cropped top-down 2D dungeon battlemap wall strip as a sculpted 3D tabletop miniature terrain wall segment (${squares} grid squares wide / ${feet} ft). Preserve every visible detail in exact left-to-right order (recessed doorways, stone blocks, flanking columns, skull brackets, cracks, cobwebs, moss, and lighting).`;
    return [
      base,
      'Render as a single standalone horizontal 3D miniature terrain wall resting on a thin flat stone base strip, photographed from a slight 3/4 front hero angle on a clean dark charcoal studio grid background, realistic PBR weathered stone textures, no text, no characters, no roof.',
      customPrompt.trim() ? `Extra detail: ${customPrompt.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }, [sampleResult, gridSize, defaultWallMaterial, customPrompt]);

  const handleDownloadStripImage = () => {
    if (!sampleResult?.stripDataUrl) return;
    const a = document.createElement('a');
    a.href = sampleResult.stripDataUrl;
    a.download = `wall_strip_${sampleResult.wallId}.png`;
    a.click();
  };

  const handleCopyPromptAndOpenGemini = async (openTab: boolean) => {
    const prompt = buildPersonalGeminiPrompt();
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPromptToast(true);
      setTimeout(() => setCopiedPromptToast(false), 2500);
    } catch {
      // ignore clipboard error
    }
    if (openTab) {
      handleDownloadStripImage();
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
    }
  };

  const handleImportConceptFileOrDataUrl = useCallback(
    async (dataUrl: string) => {
      if (!dataUrl) return;
      if (contactSheet && inspectorTab === 'forge') {
        // If user has an active contact sheet waiting, slice it automatically
        await handleImportContactSheetResult(dataUrl);
        return;
      }
      setStatusError(null);
      setFinalGlbUrl(null);
      setFreeSearchResult(null);
      setBusyStage('concept');
      try {
        const imported = await importPersonalGeminiConcept(dataUrl, sampleResult, {
          apiBase,
          sceneTitle: customMapName || sceneTitle,
          materialLabel: defaultWallMaterial,
        });
        setConceptResult(imported);
        setFinalRenderMode('relief');
        setFinalReliefUrl(imported.conceptImageUrl);
        setFinalSource('relief_zero_credit');
        fetchWallForgeLibrary(apiBase).then(setLibraryEntries);

        setBusyStage('search');
        const freeRes = await searchFreeWallMatches(imported.wallSlug, imported.analysis, {
          apiBase,
          threshold: similarityThreshold,
          geminiApiKey: personalApiKey || undefined,
        });
        setFreeSearchResult(freeRes);
      } catch (err: any) {
        setStatusError(err?.message || 'Failed to import personal Gemini image.');
      } finally {
        setBusyStage(null);
      }
    },
    [
      contactSheet,
      inspectorTab,
      handleImportContactSheetResult,
      sampleResult,
      apiBase,
      customMapName,
      sceneTitle,
      defaultWallMaterial,
      similarityThreshold,
      personalApiKey,
    ]
  );

  // Global Ctrl+V paste handler for images copied from gemini.google.com
  useEffect(() => {
    if (!isOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (!blob) continue;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              handleImportConceptFileOrDataUrl(reader.result);
            }
          };
          reader.readAsDataURL(blob);
          e.preventDefault();
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, handleImportConceptFileOrDataUrl]);

  const handleRunNanoBananaAndFreeSearch = async () => {
    if (!sampleResult) return;
    setStatusError(null);
    setFinalGlbUrl(null);
    setFreeSearchResult(null);
    setBusyStage('concept');
    try {
      const concept = await generateWallConcept(sampleResult, {
        apiBase,
        sceneTitle: customMapName || sceneTitle,
        materialLabel: defaultWallMaterial,
        gridSize,
        customPrompt,
        geminiApiKey: personalApiKey || undefined,
      });
      setConceptResult(concept);
      setFinalRenderMode('relief');
      setFinalReliefUrl(concept.conceptImageUrl);
      setFinalSource('relief_zero_credit');

      setBusyStage('search');
      const freeRes = await searchFreeWallMatches(concept.wallSlug, concept.analysis, {
        apiBase,
        threshold: similarityThreshold,
        geminiApiKey: personalApiKey || undefined,
      });
      setFreeSearchResult(freeRes);
    } catch (err: any) {
      setStatusError(err?.message || 'Wall concept generation failed.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleAdoptFreeCandidate = async (candidate: FreeWall3DCandidate) => {
    if (!conceptResult) return;
    setStatusError(null);
    setBusyStage('adopt');
    try {
      const adopted = await adoptFreeWallMatch(
        conceptResult.wallSlug,
        candidate,
        conceptResult.analysis,
        { apiBase }
      );
      setFinalGlbUrl(adopted.glbUrl);
      setFinalRenderMode('glb');
      setFinalSource(adopted.source);
      setFinalScore(candidate.similarityScore);
      fetchWallForgeLibrary(apiBase).then(setLibraryEntries);
    } catch (err: any) {
      setStatusError(err?.message || 'Could not adopt free 3D match.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleConfirmMeshyForge = async () => {
    if (!conceptResult) return;
    setStatusError(null);
    setBusyStage('meshy');
    setMeshyProgress(5);
    try {
      const started = await startMeshyWallForge(conceptResult.wallSlug, {
        apiBase,
        polycount: 18000,
      });
      if (started.cached && started.glbUrl) {
        setFinalGlbUrl(started.glbUrl);
        setFinalRenderMode('glb');
        setFinalSource('meshy');
        setMeshyProgress(100);
        setBusyStage(null);
        return;
      }
      if (!started.taskId) throw new Error('Meshy did not return a taskId.');

      for (let attempts = 1; attempts <= 90; attempts++) {
        await new Promise((r) => setTimeout(r, 3000));
        const polled = await pollMeshyWallTask(
          started.taskId,
          started.slug,
          conceptResult.analysis,
          { apiBase, stripHash: sampleResult?.stripHash }
        );
        setMeshyProgress(polled.progress || Math.min(95, attempts * 3));
        if (polled.status === 'SUCCEEDED' && polled.glbUrl) {
          setFinalGlbUrl(polled.glbUrl);
          setFinalRenderMode('glb');
          setFinalSource('meshy');
          setMeshyProgress(100);
          fetchWallForgeLibrary(apiBase).then(setLibraryEntries);
          setBusyStage(null);
          return;
        }
        if (!polled.success || polled.status === 'FAILED' || polled.status === 'EXPIRED') {
          throw new Error(polled.error || `Meshy task ${polled.status}`);
        }
      }
      throw new Error('Meshy wall forge timed out.');
    } catch (err: any) {
      setStatusError(err?.message || 'Meshy 3D forge failed.');
      setBusyStage(null);
    }
  };

  // Apply current forged result (GLB or 0-credit PBR Relief) to ALL selected walls!
  const handleApplyToSelectedWalls = (
    overrideAsset?: Partial<ForgedWall3DAsset>
  ) => {
    if (!onApplyForgedWall || selectedWallIds.length === 0) return;
    const targetMode = overrideAsset?.renderMode || finalRenderMode;
    const targetGlb = overrideAsset?.glbUrl ?? (targetMode === 'glb' ? finalGlbUrl || undefined : undefined);
    const targetRelief =
      overrideAsset?.reliefTextureUrl ??
      (targetMode === 'relief' ? finalReliefUrl || conceptResult?.conceptImageUrl || undefined : undefined);

    if (!targetGlb && !targetRelief) return;

    selectedWallIds.forEach((wid, idx) => {
      const wNorm = normalizedWalls.find((nw) => nw.id === wid);
      const asset = sanitizeForgedWallForPersistence({
        wallId: wid,
        glbUrl: targetGlb,
        renderMode: targetMode,
        reliefTextureUrl: targetRelief,
        conceptImageUrl: overrideAsset?.conceptImageUrl ?? conceptResult?.conceptImageUrl,
        sourceStripUrl: overrideAsset?.sourceStripUrl ?? conceptResult?.sourceStripUrl,
        source: overrideAsset?.source ?? finalSource,
        fallbackTier: sampleResult?.fallbackTier ?? 0,
        fallbackReason: sampleResult?.fallbackReason || 'Applied in Wall Forge V2',
        similarityScore: finalScore,
        materialTag: overrideAsset?.materialTag ?? conceptResult?.analysis?.material,
        features: overrideAsset?.features ?? conceptResult?.analysis?.features,
        facingSign: sampleResult?.facingSign ?? 1,
        wallCategory,
        heightWorld,
        thicknessWorld,
        reliefDepth,
        yOffsetWorld,
        brightness,
        autoTrimBg,
        cornerCap,
        tilingMode,
        bayLengthWorld: 2.5,
        mirrorX: selectedWallIds.length > 1 && autoAlternateMirror ? idx % 2 === 1 : mirrorX,
        stripHash: overrideAsset?.stripHash ?? sampleResult?.stripHash,
        geometryAnchor: wNorm
          ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
          : undefined,
        createdAt: Date.now(),
      });
      onApplyForgedWall(wid, asset);
    });
    flashBanner(`Applied 3D wall to ${selectedWallIds.length} selected wall(s)!`);
  };

  // Live-update Transform & Tune sliders directly onto already-forged selected walls
  const patchSelectedForgedWalls = useCallback(
    (patch: Partial<ForgedWall3DAsset>) => {
      if (!onApplyForgedWall || selectedWallIds.length === 0) return;
      for (const wid of selectedWallIds) {
        const cur = existingForgedWalls[wid];
        if (!cur) continue;
        onApplyForgedWall(wid, sanitizeForgedWallForPersistence({ ...cur, ...patch }));
      }
    },
    [onApplyForgedWall, selectedWallIds, existingForgedWalls]
  );

  const similarSceneMatch = sampleResult?.stripHash
    ? findSimilarForgedWall(sampleResult.stripHash, existingForgedWalls, primaryWall?.id, 80)
    : null;

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return libraryEntries.filter((e) => {
      if (libFavOnly && !e.favorite) return false;
      if (!q) return true;
      const hay = `${e.title} ${e.material || ''} ${(e.tags || []).join(' ')} ${(e.features || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [libraryEntries, libSearch, libFavOnly]);

  if (!isOpen) return null;

  const shellContent = (
    <div
      className={
        inline
          ? 'w-full h-full bg-slate-900 flex flex-col overflow-hidden text-slate-100 pt-14'
          : 'w-full max-w-6xl h-[90vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100'
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950/75">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Hammer className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100">
              3D Wall Forge Studio V2
            </h2>
            <p className="text-[11px] text-slate-400">
              Chain-draw 2D walls · Auto-cluster room · $0 Personal Gemini Contact Sheets · Live 3D PBR Preview
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {statusBanner && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-[11px] font-medium">
              {statusBanner}
            </span>
          )}
          {!inline && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              title="Close Wall Forge Studio"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* LEFT PANE: Interactive 2D Wall Editor + Live 3D Room Preview */}
        <div className="lg:col-span-7 flex flex-col border-r border-slate-800 bg-slate-950/40 overflow-hidden">
          {/* 2D Editor Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-slate-800 bg-slate-900/80 text-[11px]">
            <button
              onClick={() => {
                setTool('chain');
                setChainAnchor(null);
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border font-medium transition ${
                tool === 'chain'
                  ? 'bg-red-600/30 border-red-500/70 text-red-100'
                  : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
              title="Click vertices around a room to draw connected walls (Right-click or Esc to end)"
            >
              <Link2 className="w-3.5 h-3.5" />
              Chain
            </button>
            <button
              onClick={() => {
                setTool('line');
                setChainAnchor(null);
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border font-medium transition ${
                tool === 'line'
                  ? 'bg-red-600/30 border-red-500/70 text-red-100'
                  : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
              title="Click-drag a single wall segment"
            >
              <Pencil className="w-3.5 h-3.5" />
              Line
            </button>
            <button
              onClick={() => {
                setTool('select');
                setChainAnchor(null);
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border font-medium transition ${
                tool === 'select'
                  ? 'bg-amber-600/30 border-amber-500/70 text-amber-100'
                  : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
              title="Select/multi-select walls (Shift+Click) and drag endpoint handles"
            >
              <MousePointer className="w-3.5 h-3.5" />
              Select ({selectedWallIds.length})
            </button>

            <div className="h-4 w-px bg-slate-700 mx-0.5" />

            <button
              onClick={() => setSnapVertex((v) => !v)}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border transition ${
                snapVertex
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-800/60 border-slate-700 text-slate-400'
              }`}
              title="Snap endpoints to nearby wall corners"
            >
              <Magnet className="w-3 h-3" />
              Corners
            </button>
            <button
              onClick={() => setSnapGrid((v) => !v)}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border transition ${
                snapGrid
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-slate-800/60 border-slate-700 text-slate-400'
              }`}
              title="Snap endpoints to grid lines"
            >
              <Grid className="w-3 h-3" />
              Grid
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800/70 border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              <Upload className="w-3 h-3" />
              Map
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadMap}
            />

            {/* Pan/Zoom & Strip Depth */}
            <div className="ml-auto flex items-center gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-1 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Zoom out"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-slate-200"
                title="Reset pan & zoom"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(4.5, Number((z + 0.25).toFixed(2))))}
                className="p-1 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Zoom in"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
              <button
                onClick={() => setPreferredSide((s) => (s === -1 ? 1 : -1))}
                className="flex items-center gap-1 px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Flip which side of the line to sample first"
              >
                <FlipHorizontal2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* 2D Battlemap Canvas */}
          <div className="flex-1 relative flex items-center justify-center p-2 overflow-hidden min-h-[240px]">
            <canvas
              ref={canvasRef}
              width={960}
              height={540}
              onWheel={handleCanvasWheel}
              onContextMenu={(e) => e.preventDefault()}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              className="max-w-full max-h-full rounded-lg border border-slate-800 cursor-crosshair shadow-inner"
            />
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/90 border border-slate-700/80 text-[10px] text-slate-300 pointer-events-none">
              {tool === 'chain'
                ? chainAnchor
                  ? 'Click next corner to continue chain · Right-click or Esc to finish'
                  : 'Click first corner to start chaining walls around a room · Scroll to zoom · Alt+Drag to pan'
                : tool === 'line'
                  ? 'Click & drag to draw a wall · Scroll to zoom · Alt+Drag to pan'
                  : 'Click or Shift+Click walls · Drag red endpoint handles · Del to delete'}
            </div>
          </div>

          {/* Live 3D Room Preview with 5ft Hero Scale Mini */}
          <WallForgeRoomPreview3D
            walls={activeWalls}
            forgedWalls={existingForgedWalls}
            selectedWallIds={selectedWallIds}
            mapUrl={customMapUrl || mapUrl}
            mapWidth={imgDims.w}
            mapHeight={imgDims.h}
            gridSize={gridSize}
            defaultWallMaterial={defaultWallMaterial}
          />
        </div>

        {/* RIGHT PANE: 4-Tab Wall Forge Studio Inspector */}
        <div className="lg:col-span-5 flex flex-col overflow-hidden bg-slate-900/70">
          {/* Inspector Sub-Tabs */}
          <div className="grid grid-cols-4 gap-1 p-2 border-b border-slate-800 bg-slate-950/60 text-[11px]">
            {(
              [
                ['walls', `Walls (${normalizedWalls.length})`, <Layers className="w-3.5 h-3.5" key="w" />],
                ['forge', 'Forge', <Sparkles className="w-3.5 h-3.5" key="f" />],
                ['tune', 'Tune', <Sliders className="w-3.5 h-3.5" key="t" />],
                ['library', `Library (${libraryEntries.length})`, <Box className="w-3.5 h-3.5" key="l" />],
              ] as Array<[InspectorTab, string, React.ReactNode]>
            ).map(([tabId, label, icon]) => (
              <button
                key={tabId}
                onClick={() => setInspectorTab(tabId)}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg font-semibold border transition ${
                  inspectorTab === tabId
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                {icon}
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {statusError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{statusError}</span>
              </div>
            )}

            {/* ============================================================
                TAB 1: WALLS & SMART ROOM CLUSTERS
               ============================================================ */}
            {inspectorTab === 'walls' && (
              <div className="space-y-3">
                {/* Smart Room Clustering Card */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      Smart Room Clustering
                    </span>
                    <button
                      onClick={handleAutoClusterRoom}
                      className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-semibold transition"
                    >
                      Auto-Cluster Room
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Groups visually similar walls together so you only forge 1 hero wall + 1 shared stone wall for an entire room.
                  </p>

                  {clusters.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {clusters.map((c) => (
                        <div
                          key={c.clusterId}
                          className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/90 border border-slate-800"
                        >
                          {c.stripDataUrl ? (
                            <img
                              src={c.stripDataUrl}
                              alt={c.label}
                              className="w-14 h-9 rounded object-cover bg-black shrink-0"
                            />
                          ) : (
                            <div
                              className="w-14 h-9 rounded shrink-0"
                              style={{ backgroundColor: c.dominantHex }}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {c.label}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Avg Score {c.avgScore}/100 · Tier {c.fallbackTier}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedWallIds(c.memberWallIds);
                              setTool('select');
                              setInspectorTab('forge');
                            }}
                            className="px-2 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 text-indigo-100 text-[10px] font-semibold shrink-0"
                          >
                            Select ({c.memberWallIds.length})
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          setInspectorTab('forge');
                          handleBuildContactSheet(false);
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-[11px] font-semibold transition"
                      >
                        Build $0 Personal Gemini Contact Sheet ({clusters.length} clusters)
                      </button>
                    </div>
                  )}
                </div>

                {/* Wall Category Visual Thumbnail Selector for Selected Walls */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Wall Type / Opening ({selectedWallIds.length} selected)
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        ['solid', 'Solid'],
                        ['doorway', 'Door'],
                        ['secret_door', 'Secret'],
                        ['window', 'Window'],
                        ['half_wall', 'Half'],
                      ] as Array<[WallCategoryOption, string]>
                    ).map(([cat, label]) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setWallCategory(cat);
                          const wt = mapCategoryToWallType(cat);
                          if (selectedWallIds.length > 0) {
                            const sel = new Set(selectedWallIds);
                            commitWalls(
                              activeWalls.map((w) => (sel.has(w.id) ? { ...w, wallType: wt } : w))
                            );
                            patchSelectedForgedWalls({ wallCategory: cat });
                          }
                        }}
                        className={`flex flex-col items-center gap-1 p-1 rounded-lg text-[10px] font-semibold border transition ${
                          wallCategory === cat
                            ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 ring-1 ring-amber-400/40'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                        }`}
                      >
                        <WallOpeningThumb kind={cat} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Wall Material Style Thumbnails */}
                  <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Wall Material Presets ({WALL_MATERIALS.length})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                      {WALL_MATERIALS.map((mat) => {
                        const thumbUrl = mat.pbrSet
                          ? `/assets/dungeon3d/pbr/${mat.pbrSet.id}/diff.jpg`
                          : mat.textureUrl || null;
                        const selectedMat =
                          primaryWall && activeWalls.find((w) => w.id === primaryWall.id)?.materialId === mat.id;
                        return (
                          <button
                            key={mat.id}
                            onClick={() => {
                              if (selectedWallIds.length > 0) {
                                const sel = new Set(selectedWallIds);
                                commitWalls(
                                  activeWalls.map((w) =>
                                    sel.has(w.id) ? { ...w, materialId: mat.id } : w
                                  )
                                );
                                flashBanner(`Applied "${mat.label}" to ${selectedWallIds.length} wall(s)`);
                              }
                            }}
                            className={`flex flex-col gap-1 p-1 rounded-lg border text-left transition ${
                              selectedMat
                                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-amber-400/50'
                            }`}
                          >
                            <div
                              className="w-full h-10 rounded overflow-hidden border border-black/40"
                              style={{
                                background: `linear-gradient(135deg, ${mat.swatch}cc 0%, #0f172a 100%)`,
                              }}
                            >
                              {thumbUrl && (
                                <img
                                  src={thumbUrl}
                                  alt={mat.label}
                                  loading="lazy"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <span className="text-[9px] font-medium truncate">{mat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Persistent Wall List */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Scene Walls ({normalizedWalls.length})
                    </span>
                    {normalizedWalls.length > 0 && (
                      <button
                        onClick={() =>
                          setSelectedWallIds(
                            selectedWallIds.length === normalizedWalls.length
                              ? []
                              : normalizedWalls.map((w) => w.id)
                          )
                        }
                        className="text-[10px] text-amber-300 hover:underline"
                      >
                        {selectedWallIds.length === normalizedWalls.length ? 'Clear' : 'Select All'}
                      </button>
                    )}
                  </div>
                  {normalizedWalls.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No walls yet. Use <strong>Chain</strong> or <strong>Line</strong> on the left to draw your room!
                    </p>
                  ) : (
                    <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                      {normalizedWalls.map((w, idx) => {
                        const isSel = selectedWallIds.includes(w.id);
                        const forged = existingForgedWalls[w.id];
                        const lenFt = Math.round((Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / Math.max(24, gridSize)) * 5);
                        return (
                          <div
                            key={w.id}
                            onClick={(e) => {
                              if (e.shiftKey) {
                                setSelectedWallIds((prev) =>
                                  prev.includes(w.id) ? prev.filter((id) => id !== w.id) : [...prev, w.id]
                                );
                              } else {
                                setSelectedWallIds([w.id]);
                              }
                            }}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-xs transition ${
                              isSel
                                ? 'bg-red-950/40 border-red-500/60 text-red-100'
                                : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-slate-500 w-5">#{idx + 1}</span>
                            <span className="flex-1 truncate font-medium">
                              {lenFt} ft · {w.wallType}
                            </span>
                            {forged ? (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                {forged.renderMode === 'relief' ? 'PBR Relief' : '3D GLB'}
                              </span>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-500">
                                Box
                              </span>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                commitWalls(activeWalls.filter((item) => item.id !== w.id));
                                setSelectedWallIds((prev) => prev.filter((id) => id !== w.id));
                              }}
                              className="p-1 rounded hover:bg-rose-900/60 text-slate-500 hover:text-rose-300"
                              title="Delete wall"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================
                TAB 2: FORGE (1-CLICK AUTOMATED WHOLE-MAP & HERO WALL FORGE)
               ============================================================ */}
            {inspectorTab === 'forge' && (
              <div className="space-y-3">
                {/* 1-CLICK AUTOMATED WHOLE-MAP FORGE */}
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-950/50 via-slate-950/90 to-emerald-950/40 border border-amber-500/45 space-y-2.5 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      1-Click Automated Forge
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold">
                      {normalizedWalls.length} walls -&gt; {clusters.length || Math.min(6, Math.max(1, normalizedWalls.length))} styles
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Automatically samples every wall, clusters the entire dungeon into up to 6 room styles, generates Sobel PBR Normal &amp; Depth maps, and builds all 3D walls + corner pillars in one click.
                  </p>

                  {autoProgress?.active ? (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-amber-200">
                        <span className="truncate flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          {autoProgress.label}
                        </span>
                        <button
                          onClick={() => {
                            cancelAutoRef.current = true;
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600/40 hover:bg-rose-600/70 text-rose-100 text-[10px] font-bold shrink-0"
                        >
                          Stop
                        </button>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                          style={{
                            width: `${Math.max(8, Math.round((autoProgress.current / Math.max(1, autoProgress.total)) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        disabled={normalizedWalls.length === 0 || busyStage !== null}
                        onClick={handleAutoForgeEntireMapInstant}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 font-bold text-xs shadow-md transition"
                      >
                        <Sparkles className="w-4 h-4" />
                        Auto-Forge All {normalizedWalls.length} Walls ($0 Instant PBR)
                      </button>

                      <button
                        disabled={normalizedWalls.length === 0 || busyStage !== null}
                        onClick={handleAutoForgeAllStylesWithAI}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/50 text-amber-200 font-semibold text-xs transition"
                        title="Automatically clusters the map into up to 6 styles and upgrades every wall using Nano Banana Pro AI"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        Auto-Upgrade Top {clusters.length || Math.min(6, Math.max(1, normalizedWalls.length))} Styles with Nano Banana Pro AI
                      </button>
                    </div>
                  )}
                </div>

                {/* Strip Sample + Depth Slider (for single Hero Wall polish) */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Hero Wall Polish ({selectedWallIds.length} selected)
                    </span>
                    {sampleResult && (
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          TIER_BADGE_COLORS[sampleResult.fallbackTier] || TIER_BADGE_COLORS[0]
                        }`}
                      >
                        Tier {sampleResult.fallbackTier} · {sampleResult.metrics.usableScore}/100
                      </span>
                    )}
                  </div>

                  {sampleResult ? (
                    <>
                      {sampleResult.stripDataUrl && (
                        <div className="rounded-lg overflow-hidden border border-slate-800 bg-black flex items-center justify-center max-h-24">
                          <img
                            src={sampleResult.stripDataUrl}
                            alt="Sampled wall strip"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>Strip Depth</span>
                        <input
                          type="range"
                          min={24}
                          max={180}
                          value={stripDepthPx}
                          onChange={(e) => setStripDepthPx(Number(e.target.value))}
                          className="flex-1 accent-amber-500"
                        />
                        <span className="text-slate-200 w-9 text-right">{stripDepthPx}px</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={customPrompt}
                          onChange={(e) => setCustomPrompt(e.target.value)}
                          placeholder="Optional hero note (e.g. skull doorway, mossy arch)..."
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
                        />
                        <button
                          disabled={busyStage !== null}
                          onClick={handleRunNanoBananaAndFreeSearch}
                          className="px-2.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] shrink-0 transition"
                        >
                          {busyStage === 'concept' || busyStage === 'search' ? 'Working...' : 'AI Polish'}
                        </button>
                      </div>

                      {similarSceneMatch && onApplyForgedWall && (
                        <div className="p-2 rounded-lg bg-emerald-950/50 border border-emerald-500/40 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-emerald-200">
                            Matches forged wall ({similarSceneMatch.similarity}%) · 0 Credits
                          </span>
                          <button
                            onClick={() => handleApplyToSelectedWalls(similarSceneMatch.asset)}
                            className="px-2 py-1 rounded bg-emerald-600/40 hover:bg-emerald-600/60 text-white font-semibold text-[10px]"
                          >
                            Reuse Free
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Select any single wall on the 2D canvas if you want to custom-polish a hero doorway or centerpiece.
                    </p>
                  )}
                </div>

                {/* Collapsible Manual Personal Gemini ($0 Web Bridge) & Custom API Key */}
                <div className="rounded-xl bg-slate-950/50 border border-slate-800 overflow-hidden">
                  <button
                    onClick={() => setManualGeminiOpen((v) => !v)}
                    className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-semibold text-slate-300 hover:bg-slate-900/70 transition"
                  >
                    <span>Manual Personal Gemini ($0 Web Bridge) &amp; API Key</span>
                    <span className="text-slate-500">{manualGeminiOpen ? 'Hide' : 'Expand'}</span>
                  </button>

                  {manualGeminiOpen && (
                    <div className="p-3 pt-1 border-t border-slate-800 space-y-2.5">
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                        <button
                          onClick={() => setGeminiMode('personal_web')}
                          className={`py-1 px-2 rounded-md font-semibold transition ${
                            geminiMode === 'personal_web'
                              ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/50'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Personal Gemini ($0)
                        </button>
                        <button
                          onClick={() => setGeminiMode('api_auto')}
                          className={`py-1 px-2 rounded-md font-semibold transition ${
                            geminiMode === 'api_auto'
                              ? 'bg-amber-600/30 text-amber-200 border border-amber-500/50'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Personal API Key
                        </button>
                      </div>

                      {geminiMode === 'personal_web' ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              disabled={!sampleResult}
                              onClick={() => handleCopyPromptAndOpenGemini(true)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-[11px]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Single Strip -&gt; Gemini
                            </button>
                            <button
                              disabled={!sampleResult}
                              onClick={() => handleCopyPromptAndOpenGemini(false)}
                              className="flex items-center gap-1 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px]"
                            >
                              <ClipboardCopy className="w-3.5 h-3.5" />
                              {copiedPromptToast ? 'Copied!' : 'Prompt'}
                            </button>
                          </div>

                          <button
                            disabled={normalizedWalls.length === 0 || busyStage !== null}
                            onClick={() => handleBuildContactSheet(true)}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-teal-600/25 hover:bg-teal-600/40 border border-teal-500/40 text-teal-100 font-semibold text-[11px]"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            Contact Sheet ({clusters.length || Math.min(6, normalizedWalls.length)} styles) -&gt; Gemini
                          </button>

                          {contactSheet && (
                            <div className="p-2 rounded-lg bg-teal-950/40 border border-teal-500/40 space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-teal-200">
                                <span>
                                  Sheet Ready ({contactSheet.cols}x{contactSheet.rows} · {contactSheet.slots.length} styles)
                                </span>
                                <button onClick={() => setContactSheet(null)} className="text-slate-400 hover:text-white">
                                  Clear
                                </button>
                              </div>
                              <img
                                src={contactSheet.dataUrl}
                                alt="Contact sheet"
                                className="w-full max-h-24 object-contain rounded bg-black"
                              />
                            </div>
                          )}

                          <div
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              const file = e.dataTransfer.files?.[0];
                              if (!file || !file.type.startsWith('image/')) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  handleImportConceptFileOrDataUrl(reader.result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                            onClick={() =>
                              (contactSheet ? contactSheetImportRef : conceptImportInputRef).current?.click()
                            }
                            className="cursor-pointer rounded-lg border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-slate-950/70 p-2.5 text-center transition"
                          >
                            <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-200">
                              <ImagePlus className="w-3.5 h-3.5" />
                              {contactSheet
                                ? 'Paste (Ctrl+V) or Drop Gemini Contact Sheet to Auto-Slice'
                                : 'Paste (Ctrl+V) or Drop Gemini Image'}
                            </div>
                            <input
                              ref={conceptImportInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    handleImportConceptFileOrDataUrl(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                            <input
                              ref={contactSheetImportRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    handleImportContactSheetResult(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <input
                            type="password"
                            value={personalApiKey}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPersonalApiKey(val);
                              try {
                                window.localStorage.setItem('mw3d_personal_gemini_key', val);
                              } catch {
                                // ignore
                              }
                            }}
                            placeholder="Optional AI Studio free-tier key (blank = local .env)"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Concept Preview + Free Match Gate + Apply to Selected Wall(s) */}
                {conceptResult && (
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-emerald-500/40 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-emerald-300">
                        2. Ready Concept ({conceptResult.analysis.title})
                      </span>
                      <span className="text-[10px] text-slate-400">{conceptResult.modelUsed}</span>
                    </div>
                    <img
                      src={conceptResult.conceptImageUrl}
                      alt={conceptResult.analysis.title}
                      className="w-full max-h-40 object-contain rounded-lg bg-black border border-slate-800"
                    />

                    {/* Free 3D Matches */}
                    {freeSearchResult && freeSearchResult.candidates.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                          <Search className="w-3 h-3" />
                          Free 3D Matches
                        </div>
                        <div className="space-y-1 max-h-28 overflow-y-auto">
                          {freeSearchResult.candidates.slice(0, 3).map((cand) => (
                            <div
                              key={cand.id}
                              className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px]"
                            >
                              <span className="truncate text-slate-200">
                                {cand.title} ({cand.similarityScore}%)
                              </span>
                              <button
                                onClick={() => handleAdoptFreeCandidate(cand)}
                                className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 text-[10px] font-semibold shrink-0"
                              >
                                Use Free
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Multi-select auto-mirror toggle + Apply Relief OR Confirm Meshy */}
                    {selectedWallIds.length > 1 && (
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoAlternateMirror}
                          onChange={(e) => setAutoAlternateMirror(e.target.checked)}
                          className="accent-amber-500"
                        />
                        Auto-alternate Mirror X across {selectedWallIds.length} selected walls
                      </label>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={selectedWallIds.length === 0}
                        onClick={() =>
                          handleApplyToSelectedWalls({
                            renderMode: 'relief',
                            reliefTextureUrl: conceptResult.conceptImageUrl,
                            source: 'relief_zero_credit',
                          })
                        }
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Apply PBR Relief ({selectedWallIds.length})
                      </button>
                      <button
                        disabled={busyStage !== null}
                        onClick={handleConfirmMeshyForge}
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs transition"
                      >
                        {busyStage === 'meshy' ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Meshy {meshyProgress}%
                          </>
                        ) : (
                          <>
                            <Hammer className="w-3.5 h-3.5" />
                            Confirm Meshy .GLB
                          </>
                        )}
                      </button>
                    </div>

                    {finalGlbUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() =>
                            handleApplyToSelectedWalls({
                              renderMode: 'glb',
                              glbUrl: finalGlbUrl,
                              source: finalSource,
                            })
                          }
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                        >
                          Apply Forged .GLB to {selectedWallIds.length} Wall(s)
                        </button>
                        <a
                          href={finalGlbUrl}
                          download={`${conceptResult.wallSlug}.glb`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Download .GLB"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================
                TAB 3: TRANSFORM & TUNE (LIVE 3D SLIDERS)
               ============================================================ */}
            {inspectorTab === 'tune' && (
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Live 3D Wall Transform &amp; PBR Cleanup
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {selectedWallIds.length} wall(s)
                  </span>
                </div>

                {[
                  {
                    label: `Height (${(heightWorld * 5).toFixed(1)} ft)`,
                    min: 0.8,
                    max: 4.0,
                    step: 0.1,
                    val: heightWorld,
                    set: (v: number) => {
                      setHeightWorld(v);
                      patchSelectedForgedWalls({ heightWorld: v });
                    },
                  },
                  {
                    label: `Thickness (${thicknessWorld.toFixed(2)})`,
                    min: 0.14,
                    max: 0.9,
                    step: 0.02,
                    val: thicknessWorld,
                    set: (v: number) => {
                      setThicknessWorld(v);
                      patchSelectedForgedWalls({ thicknessWorld: v });
                    },
                  },
                  {
                    label: `PBR Relief Depth (${reliefDepth.toFixed(2)})`,
                    min: 0.02,
                    max: 0.35,
                    step: 0.01,
                    val: reliefDepth,
                    set: (v: number) => {
                      setReliefDepth(v);
                      patchSelectedForgedWalls({ reliefDepth: v });
                    },
                  },
                  {
                    label: `Y-Offset (${(yOffsetWorld * 5).toFixed(1)} ft)`,
                    min: -1.0,
                    max: 2.0,
                    step: 0.1,
                    val: yOffsetWorld,
                    set: (v: number) => {
                      setYOffsetWorld(v);
                      patchSelectedForgedWalls({ yOffsetWorld: v });
                    },
                  },
                  {
                    label: `Brightness (${Math.round(brightness * 100)}%)`,
                    min: 0.6,
                    max: 1.5,
                    step: 0.05,
                    val: brightness,
                    set: (v: number) => {
                      setBrightness(v);
                      patchSelectedForgedWalls({ brightness: v });
                    },
                  },
                ].map((slider) => (
                  <div key={slider.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>{slider.label}</span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={slider.val}
                      onChange={(e) => slider.set(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <button
                    onClick={() => {
                      const next = tilingMode === 'tile' ? 'stretch' : 'tile';
                      setTilingMode(next);
                      patchSelectedForgedWalls({ tilingMode: next });
                    }}
                    className={`py-1.5 px-2 rounded-lg border font-medium ${
                      tilingMode === 'tile'
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    Fit: {tilingMode === 'tile' ? 'Tile Bays' : 'Stretch'}
                  </button>
                  <button
                    onClick={() => {
                      const next = !mirrorX;
                      setMirrorX(next);
                      patchSelectedForgedWalls({ mirrorX: next });
                    }}
                    className={`py-1.5 px-2 rounded-lg border font-medium ${
                      mirrorX
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    Mirror X: {mirrorX ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={() => {
                      const next = !autoTrimBg;
                      setAutoTrimBg(next);
                      patchSelectedForgedWalls({ autoTrimBg: next });
                    }}
                    className={`py-1.5 px-2 rounded-lg border font-medium ${
                      autoTrimBg
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Auto-Trim BG: {autoTrimBg ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={() => {
                      const next = !cornerCap;
                      setCornerCap(next);
                      patchSelectedForgedWalls({ cornerCap: next });
                    }}
                    className={`py-1.5 px-2 rounded-lg border font-medium ${
                      cornerCap
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Corner Pillars: {cornerCap ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {/* ============================================================
                TAB 4: WALL LIBRARY MANAGER
               ============================================================ */}
            {inspectorTab === 'library' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={libSearch}
                      onChange={(e) => setLibSearch(e.target.value)}
                      placeholder="Search saved walls..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                    />
                  </div>
                  <button
                    onClick={() => setLibFavOnly((v) => !v)}
                    className={`p-1.5 rounded-lg border ${
                      libFavOnly
                        ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                    title="Filter favorites only"
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => fetchWallForgeLibrary(apiBase).then(setLibraryEntries)}
                    className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    title="Refresh library"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                {filteredLibrary.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 rounded-xl border border-dashed border-slate-800">
                    No saved walls yet. Import a Personal Gemini image or forge a wall to build your reusable library!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredLibrary.map((entry) => (
                      <div
                        key={entry.slug}
                        className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-2.5"
                      >
                        {entry.conceptImageUrl || entry.reliefTextureUrl ? (
                          <img
                            src={entry.conceptImageUrl || entry.reliefTextureUrl}
                            alt={entry.title}
                            className="w-14 h-12 rounded-lg object-cover bg-black shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-12 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                            <Box className="w-5 h-5 text-slate-500" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          {renamingSlug === entry.slug ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onKeyDown={async (e) => {
                                  if (e.key === 'Enter' && renameDraft.trim()) {
                                    const list = await updateWallLibraryEntry(
                                      entry.slug,
                                      { title: renameDraft.trim() },
                                      apiBase
                                    );
                                    setLibraryEntries(list);
                                    setRenamingSlug(null);
                                  }
                                }}
                                autoFocus
                                className="w-full px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500 text-xs text-white"
                              />
                            </div>
                          ) : (
                            <div
                              onDoubleClick={() => {
                                setRenamingSlug(entry.slug);
                                setRenameDraft(entry.title);
                              }}
                              className="text-xs font-semibold text-slate-100 truncate cursor-text"
                              title="Double-click to rename"
                            >
                              {entry.title}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-400 truncate">
                            {entry.renderMode === 'relief' || !entry.glbUrl ? 'PBR Relief ($0)' : '3D .GLB'} · {entry.material || entry.source}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={async () => {
                              const list = await updateWallLibraryEntry(
                                entry.slug,
                                { favorite: !entry.favorite },
                                apiBase
                              );
                              setLibraryEntries(list);
                            }}
                            className={`p-1 rounded ${
                              entry.favorite ? 'text-amber-400' : 'text-slate-500 hover:text-amber-300'
                            }`}
                            title="Toggle favorite"
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={selectedWallIds.length === 0}
                            onClick={() =>
                              handleApplyToSelectedWalls({
                                renderMode: entry.glbUrl ? 'glb' : 'relief',
                                glbUrl: entry.glbUrl,
                                reliefTextureUrl: entry.reliefTextureUrl || entry.conceptImageUrl,
                                conceptImageUrl: entry.conceptImageUrl,
                                source: entry.glbUrl ? 'local_cache' : 'relief_zero_credit',
                                materialTag: entry.material,
                                stripHash: entry.stripHash,
                              })
                            }
                            className="px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 disabled:opacity-40 text-emerald-200 text-[10px] font-semibold"
                            title="Assign to selected wall(s)"
                          >
                            Assign
                          </button>
                          <button
                            onClick={async () => {
                              const list = await deleteWallLibraryEntry(entry.slug, apiBase);
                              setLibraryEntries(list);
                            }}
                            className="p-1 rounded text-slate-500 hover:text-rose-400"
                            title="Delete from library"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (inline) return shellContent;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      {shellContent}
    </div>
  );
};
