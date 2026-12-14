import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ClipboardCopy,
  ExternalLink,
  FlipHorizontal2,
  Hammer,
  ImagePlus,
  Loader2,
  Mountain,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type { ForgedWall3DAsset, WallSegment, WallType } from '../../../contract';
import { normalizeWallSegment } from '../wallExtruder';
import { sampleWallStripWithFallbacks } from './wallStripSampler';
import { clusterWallStrips } from './wallClusterEngine';
import { sanitizeForgedWallForPersistence } from './wallForgePersistence';
import {
  deleteWallLibraryEntry,
  fetchWallForgeLibrary,
  generateWallConcept,
  importPersonalGeminiConcept,
  pollMeshyWallTask,
  startMeshyWallForge,
  updateWallLibraryEntry,
} from './wallForgeClient';
import type {
  WallForgeConceptResponse,
  WallForgeLibraryEntry,
  WallStripSampleResult,
} from './wallForgeTypes';

export interface WallForgeInspectorPanelProps {
  apiBase?: string;
  sceneTitle: string;
  mapUrl?: string | null;
  mapWidth: number;
  mapHeight: number;
  gridSize: number;
  walls: WallSegment[];
  forgedWalls: Record<string, ForgedWall3DAsset>;
  selectedWallId: string | null;
  defaultWallMaterial: string;
  onSelectWallId: (wallId: string | null) => void;
  onWallsChange: (nextWalls: WallSegment[]) => void;
  onApplyForgedWall: (wallId: string, asset: ForgedWall3DAsset) => void;
  onApplyForgedWallsBatch: (updates: Record<string, ForgedWall3DAsset>) => void;
  onSnapTopView?: () => void;
}

type SurfaceProfile = 'flat' | 'broken_ruin' | 'rocky_crag';
type WallCat = 'solid' | 'doorway' | 'secret_door' | 'window' | 'half_wall';

function catToWallType(cat: WallCat): WallType {
  if (cat === 'doorway') return 'door';
  if (cat === 'secret_door') return 'secret_door';
  if (cat === 'window') return 'window';
  if (cat === 'half_wall') return 'terrain';
  return 'normal';
}

/**
 * Integrated Live 3D Wall Forge Inspector Panel.
 * Lives directly inside the right-hand 3D Builder Dock and operates straight on the live 3D viewport
 * — no separate screen, no duplicate 2D canvas, no popout!
 */
export const WallForgeInspectorPanel: React.FC<WallForgeInspectorPanelProps> = ({
  apiBase = '/api/3d',
  sceneTitle,
  mapUrl,
  mapWidth,
  mapHeight,
  gridSize,
  walls,
  forgedWalls,
  selectedWallId,
  defaultWallMaterial,
  onSelectWallId,
  onWallsChange,
  onApplyForgedWall,
  onApplyForgedWallsBatch,
  onSnapTopView,
}) => {
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [stripDepthPx, setStripDepthPx] = useState<number>(Math.max(48, Math.round(gridSize * 1.15)));
  const [preferredSide, setPreferredSide] = useState<1 | -1>(-1);
  const [defaultProfile, setDefaultProfile] = useState<SurfaceProfile>('flat');
  const [customPrompt, setCustomPrompt] = useState('');

  const [autoProgress, setAutoProgress] = useState<{
    label: string;
    current: number;
    total: number;
  } | null>(null);
  const cancelRef = useRef(false);
  const [busy, setBusy] = useState<null | 'batch' | 'ai' | 'meshy'>(null);
  const [meshyPct, setMeshyPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [heroConcept, setHeroConcept] = useState<WallForgeConceptResponse | null>(null);
  const [manualWebOpen, setManualWebOpen] = useState(false);
  const [library, setLibrary] = useState<WallForgeLibraryEntry[]>([]);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const flash = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600);
  };

  useEffect(() => {
    fetchWallForgeLibrary(apiBase).then(setLibrary);
  }, [apiBase]);

  useEffect(() => {
    if (!mapUrl) {
      setLoadedImg(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedImg(img);
    img.onerror = () => setLoadedImg(null);
    img.src = mapUrl;
  }, [mapUrl]);

  const normalizedWalls = useMemo(
    () => walls.map((w) => normalizeWallSegment(w)).filter((w): w is NonNullable<typeof w> => Boolean(w)),
    [walls]
  );

  const selectedWall = useMemo(
    () => (selectedWallId ? normalizedWalls.find((w) => w.id === selectedWallId) || null : null),
    [selectedWallId, normalizedWalls]
  );
  const selectedForged = selectedWallId ? forgedWalls[selectedWallId] || null : null;

  const selectedSample = useMemo<WallStripSampleResult | null>(() => {
    if (!selectedWall) return null;
    return sampleWallStripWithFallbacks(
      {
        id: selectedWall.id,
        x1: selectedWall.x1,
        y1: selectedWall.y1,
        x2: selectedWall.x2,
        y2: selectedWall.y2,
        wallType: selectedWall.wallType,
      },
      {
        sourceImage: loadedImg,
        mapWidth,
        mapHeight,
        gridSize,
        allWalls: walls,
        stripDepthPx,
        preferredSide,
      }
    );
  }, [selectedWall, loadedImg, mapWidth, mapHeight, gridSize, walls, stripDepthPx, preferredSide]);

  const patchSelectedForged = (patch: Partial<ForgedWall3DAsset>) => {
    if (!selectedWallId) return;
    const cur = forgedWalls[selectedWallId];
    if (!cur) return;
    onApplyForgedWall(selectedWallId, sanitizeForgedWallForPersistence({ ...cur, ...patch }));
  };

  // Apply surface profile to ALL forged walls at once (super handy for making a whole cavern rocky!)
  const applyProfileToAllForged = (profile: SurfaceProfile) => {
    setDefaultProfile(profile);
    const keys = Object.keys(forgedWalls);
    if (keys.length === 0) return;
    const next: Record<string, ForgedWall3DAsset> = {};
    for (const k of keys) {
      next[k] = sanitizeForgedWallForPersistence({
        ...forgedWalls[k],
        surfaceProfile: profile,
      });
    }
    onApplyForgedWallsBatch(next);
    flash(`Set all ${keys.length} forged walls to ${profile.replace('_', ' ')}`);
  };

  // 1-CLICK AUTOMATION: Auto-Forge Entire Map ($0 Instant PBR Relief + Optional Rocky Crag)
  const handleAutoForgeAllInstant = async () => {
    if (normalizedWalls.length === 0) {
      setErrorMsg('No walls on this map yet. Draw walls first or load a campaign map.');
      return;
    }
    setErrorMsg(null);
    cancelRef.current = false;
    setBusy('batch');
    try {
      setAutoProgress({
        label: `Sampling & clustering ${normalizedWalls.length} walls...`,
        current: 0,
        total: 6,
      });
      await new Promise((r) => setTimeout(r, 20));

      const samples = normalizedWalls.map((w) =>
        sampleWallStripWithFallbacks(
          { id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, wallType: w.wallType },
          {
            sourceImage: loadedImg,
            mapWidth,
            mapHeight,
            gridSize,
            allWalls: walls,
            stripDepthPx,
            preferredSide,
          }
        )
      );
      const clusters = clusterWallStrips(samples, 78, 6);
      const batchUpdates: Record<string, ForgedWall3DAsset> = {};

      for (let i = 0; i < clusters.length; i++) {
        if (cancelRef.current) break;
        const c = clusters[i];
        setAutoProgress({
          label: `Style ${c.slotLetter} (${i + 1}/${clusters.length}) -> ${c.memberWallIds.length} walls`,
          current: i + 1,
          total: clusters.length,
        });
        if (!c.stripDataUrl) continue;

        const imported = await importPersonalGeminiConcept(c.stripDataUrl, null, {
          apiBase,
          sceneTitle,
          materialLabel: defaultWallMaterial,
          title: `${sceneTitle} · Style ${c.slotLetter}`,
        });

        c.memberWallIds.forEach((wid, idx) => {
          const wNorm = normalizedWalls.find((nw) => nw.id === wid);
          batchUpdates[wid] = sanitizeForgedWallForPersistence({
            wallId: wid,
            renderMode: 'relief',
            reliefTextureUrl: imported.conceptImageUrl,
            conceptImageUrl: imported.conceptImageUrl,
            sourceStripUrl: imported.conceptImageUrl,
            source: 'relief_zero_credit',
            fallbackTier: c.fallbackTier,
            fallbackReason: `Auto-Forged Style ${c.slotLetter} ($0 Instant PBR)`,
            materialTag: defaultWallMaterial,
            surfaceProfile: defaultProfile,
            cragIntensity: defaultProfile === 'rocky_crag' ? 0.65 : 0.45,
            heightWorld: 1.9,
            thicknessWorld: defaultProfile === 'rocky_crag' ? 0.55 : 0.34,
            reliefDepth: 0.18,
            autoTrimBg: false,
            cornerCap: true,
            tilingMode: 'tile',
            bayLengthWorld: 2.5,
            mirrorX: idx % 2 === 1,
            stripHash: c.stripHash,
            geometryAnchor: wNorm
              ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
              : undefined,
            createdAt: Date.now(),
          });
        });
      }

      onApplyForgedWallsBatch(batchUpdates);
      fetchWallForgeLibrary(apiBase).then(setLibrary);
      flash(`Auto-forged ${Object.keys(batchUpdates).length} walls ($0 Instant PBR)!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Auto-forge failed.');
    } finally {
      setAutoProgress(null);
      setBusy(null);
    }
  };

  // 1-CLICK AI UPGRADE: Cluster into max 6 styles and upgrade via Nano Banana Pro
  const handleAutoUpgradeAI = async () => {
    if (normalizedWalls.length === 0) return;
    setErrorMsg(null);
    cancelRef.current = false;
    setBusy('batch');
    try {
      setAutoProgress({
        label: `Clustering ${normalizedWalls.length} walls for AI...`,
        current: 0,
        total: 6,
      });
      await new Promise((r) => setTimeout(r, 20));

      const samples = normalizedWalls.map((w) =>
        sampleWallStripWithFallbacks(
          { id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, wallType: w.wallType },
          {
            sourceImage: loadedImg,
            mapWidth,
            mapHeight,
            gridSize,
            allWalls: walls,
            stripDepthPx,
            preferredSide,
          }
        )
      );
      const sampleById = new Map<string, WallStripSampleResult>(samples.map((s) => [s.wallId, s]));
      const clusters = clusterWallStrips(samples, 78, 6);
      const batchUpdates: Record<string, ForgedWall3DAsset> = {};

      for (let i = 0; i < clusters.length; i++) {
        if (cancelRef.current) break;
        const c = clusters[i];
        const rep = sampleById.get(c.representativeWallId);
        if (!rep) continue;
        setAutoProgress({
          label: `AI Style ${c.slotLetter} (${i + 1}/${clusters.length}) -> ${c.memberWallIds.length} walls`,
          current: i + 1,
          total: clusters.length,
        });

        const concept = await generateWallConcept(rep, {
          apiBase,
          sceneTitle,
          materialLabel: defaultWallMaterial,
          gridSize,
          customPrompt,
        });

        c.memberWallIds.forEach((wid, idx) => {
          const wNorm = normalizedWalls.find((nw) => nw.id === wid);
          batchUpdates[wid] = sanitizeForgedWallForPersistence({
            wallId: wid,
            renderMode: 'relief',
            reliefTextureUrl: concept.conceptImageUrl,
            conceptImageUrl: concept.conceptImageUrl,
            sourceStripUrl: concept.sourceStripUrl,
            source: 'relief_zero_credit',
            fallbackTier: c.fallbackTier,
            fallbackReason: `AI Style ${c.slotLetter} (${concept.modelUsed})`,
            materialTag: concept.analysis.material,
            surfaceProfile: defaultProfile,
            cragIntensity: defaultProfile === 'rocky_crag' ? 0.65 : 0.45,
            heightWorld: 1.9,
            thicknessWorld: defaultProfile === 'rocky_crag' ? 0.55 : 0.34,
            reliefDepth: 0.18,
            autoTrimBg: true,
            cornerCap: true,
            tilingMode: 'tile',
            bayLengthWorld: 2.5,
            mirrorX: idx % 2 === 1,
            stripHash: c.stripHash,
            geometryAnchor: wNorm
              ? { x1: wNorm.x1, y1: wNorm.y1, x2: wNorm.x2, y2: wNorm.y2 }
              : undefined,
            createdAt: Date.now(),
          });
        });
      }

      onApplyForgedWallsBatch(batchUpdates);
      fetchWallForgeLibrary(apiBase).then(setLibrary);
      flash(`AI upgraded ${Object.keys(batchUpdates).length} walls from ${clusters.length} styles!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI upgrade failed.');
    } finally {
      setAutoProgress(null);
      setBusy(null);
    }
  };

  // Hero Single-Wall AI Polish
  const handleHeroPolishAI = async () => {
    if (!selectedSample || !selectedWall) return;
    setErrorMsg(null);
    setBusy('ai');
    try {
      const concept = await generateWallConcept(selectedSample, {
        apiBase,
        sceneTitle,
        materialLabel: defaultWallMaterial,
        gridSize,
        customPrompt,
      });
      setHeroConcept(concept);
      onApplyForgedWall(
        selectedWall.id,
        sanitizeForgedWallForPersistence({
          wallId: selectedWall.id,
          renderMode: 'relief',
          reliefTextureUrl: concept.conceptImageUrl,
          conceptImageUrl: concept.conceptImageUrl,
          sourceStripUrl: concept.sourceStripUrl,
          source: 'relief_zero_credit',
          fallbackTier: selectedSample.fallbackTier,
          fallbackReason: `Hero AI Polish (${concept.modelUsed})`,
          materialTag: concept.analysis.material,
          surfaceProfile: selectedForged?.surfaceProfile || defaultProfile,
          cragIntensity: selectedForged?.cragIntensity ?? 0.55,
          heightWorld: selectedForged?.heightWorld ?? 1.9,
          thicknessWorld: selectedForged?.thicknessWorld ?? 0.36,
          reliefDepth: selectedForged?.reliefDepth ?? 0.18,
          autoTrimBg: true,
          cornerCap: true,
          geometryAnchor: {
            x1: selectedWall.x1,
            y1: selectedWall.y1,
            x2: selectedWall.x2,
            y2: selectedWall.y2,
          },
          createdAt: Date.now(),
        })
      );
      flash('Applied Hero AI wall live in 3D!');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Hero AI polish failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmMeshyHero = async () => {
    if (!heroConcept || !selectedWall) return;
    setErrorMsg(null);
    setBusy('meshy');
    setMeshyPct(5);
    try {
      const started = await startMeshyWallForge(heroConcept.wallSlug, { apiBase, polycount: 18000 });
      if (started.cached && started.glbUrl) {
        patchSelectedForged({ renderMode: 'glb', glbUrl: started.glbUrl, source: 'meshy' });
        setBusy(null);
        flash('Applied cached Meshy .GLB!');
        return;
      }
      if (!started.taskId) throw new Error('No Meshy taskId returned.');
      for (let i = 1; i <= 90; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const polled = await pollMeshyWallTask(started.taskId, started.slug, heroConcept.analysis, { apiBase });
        setMeshyPct(polled.progress || Math.min(95, i * 3));
        if (polled.status === 'SUCCEEDED' && polled.glbUrl) {
          patchSelectedForged({ renderMode: 'glb', glbUrl: polled.glbUrl, source: 'meshy' });
          fetchWallForgeLibrary(apiBase).then(setLibrary);
          flash('Forged & applied Meshy .GLB live!');
          setBusy(null);
          return;
        }
        if (!polled.success || polled.status === 'FAILED' || polled.status === 'EXPIRED') {
          throw new Error(polled.error || `Meshy ${polled.status}`);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Meshy forge failed.');
      setBusy(null);
    }
  };

  const handleImportManualImage = async (dataUrl: string) => {
    if (!selectedWall) {
      setErrorMsg('Click a wall in the 3D viewport first to import onto it.');
      return;
    }
    setBusy('ai');
    try {
      const imported = await importPersonalGeminiConcept(dataUrl, selectedSample, {
        apiBase,
        sceneTitle,
        materialLabel: defaultWallMaterial,
      });
      setHeroConcept(imported);
      onApplyForgedWall(
        selectedWall.id,
        sanitizeForgedWallForPersistence({
          wallId: selectedWall.id,
          renderMode: 'relief',
          reliefTextureUrl: imported.conceptImageUrl,
          conceptImageUrl: imported.conceptImageUrl,
          source: 'relief_zero_credit',
          fallbackTier: selectedSample?.fallbackTier ?? 0,
          fallbackReason: 'Imported from Personal Gemini ($0)',
          surfaceProfile: selectedForged?.surfaceProfile || defaultProfile,
          autoTrimBg: true,
          cornerCap: true,
          geometryAnchor: {
            x1: selectedWall.x1,
            y1: selectedWall.y1,
            x2: selectedWall.x2,
            y2: selectedWall.y2,
          },
          createdAt: Date.now(),
        })
      );
      fetchWallForgeLibrary(apiBase).then(setLibrary);
      flash('Imported Personal Gemini wall live onto 3D scene!');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Import failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 text-zinc-100">
      {toastMsg && (
        <div className="px-2.5 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-[11px] text-emerald-200 font-medium">
          {toastMsg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-[11px] text-rose-200">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. 1-CLICK AUTOMATED WHOLE-MAP FORGE */}
      <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-950/40 via-zinc-950 to-emerald-950/30 border border-amber-500/40 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Live Wall Forge ({normalizedWalls.length})
          </span>
          {onSnapTopView && (
            <button
              onClick={onSnapTopView}
              className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              title="Snap 3D camera to Top-Down view for easy wall drawing"
            >
              Top View
            </button>
          )}
        </div>

        {/* Default Surface Profile (Flat / Broken Ruin / Rocky Mountain Crag) */}
        <div className="space-y-1">
          <div className="text-[10px] text-zinc-400 flex items-center gap-1">
            <Mountain className="w-3 h-3 text-amber-400" />
            Wall Surface Shape (applies to map):
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['flat', 'Flat Stone'],
                ['broken_ruin', 'Broken Ruin'],
                ['rocky_crag', 'Rocky Crag'],
              ] as Array<[SurfaceProfile, string]>
            ).map(([prof, label]) => (
              <button
                key={prof}
                onClick={() => applyProfileToAllForged(prof)}
                className={`py-1 px-1 rounded text-[10px] font-semibold border transition ${
                  defaultProfile === prof
                    ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {autoProgress ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-amber-200">
              <span className="truncate flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                {autoProgress.label}
              </span>
              <button
                onClick={() => {
                  cancelRef.current = true;
                }}
                className="px-1.5 py-0.5 rounded bg-rose-600/50 text-white text-[9px] font-bold"
              >
                Stop
              </button>
            </div>
            <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                style={{
                  width: `${Math.max(10, Math.round((autoProgress.current / Math.max(1, autoProgress.total)) * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              disabled={normalizedWalls.length === 0 || busy !== null}
              onClick={handleAutoForgeAllInstant}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-zinc-950 font-bold text-[11px] shadow transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Forge All {normalizedWalls.length} Walls ($0 PBR)
            </button>
            <button
              disabled={normalizedWalls.length === 0 || busy !== null}
              onClick={handleAutoUpgradeAI}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/50 text-amber-200 font-semibold text-[11px] transition"
            >
              <Hammer className="w-3 h-3" />
              Auto-Upgrade Top Styles (AI)
            </button>
          </div>
        )}
      </div>

      {/* 2. SELECTED 3D WALL LIVE INSPECTOR */}
      <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Selected 3D Wall
          </span>
          {selectedWall && (
            <button
              onClick={() => onSelectWallId(null)}
              className="text-[10px] text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        {!selectedWall ? (
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Left-click any wall directly in the 3D viewport to sample its pixels, sculpt it into a <strong>Rocky Crag</strong>, adjust its height/relief, or polish it as a Hero Wall.
          </p>
        ) : (
          <div className="space-y-2">
            {selectedSample?.stripDataUrl && (
              <div className="rounded-md overflow-hidden border border-zinc-800 bg-black max-h-16 flex items-center justify-center">
                <img src={selectedSample.stripDataUrl} alt="Wall strip" className="w-full h-full object-contain" />
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>
                Tier {selectedSample?.fallbackTier ?? 0} · Score {selectedSample?.metrics.usableScore ?? 0}/100
              </span>
              <button
                onClick={() => setPreferredSide((s) => (s === -1 ? 1 : -1))}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                <FlipHorizontal2 className="w-3 h-3" />
                Flip
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
              <span>Depth</span>
              <input
                type="range"
                min={24}
                max={180}
                value={stripDepthPx}
                onChange={(e) => setStripDepthPx(Number(e.target.value))}
                className="flex-1 accent-amber-500"
              />
              <span className="w-8 text-right text-zinc-200">{stripDepthPx}px</span>
            </div>

            {/* Wall Type */}
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  ['solid', 'Solid'],
                  ['doorway', 'Door'],
                  ['secret_door', 'Secret'],
                  ['window', 'Win'],
                  ['half_wall', 'Half'],
                ] as Array<[WallCat, string]>
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  onClick={() => {
                    const wt = catToWallType(cat);
                    onWallsChange(
                      walls.map((w) => (w.id === selectedWall.id ? { ...w, wallType: wt } : w))
                    );
                    patchSelectedForged({ wallCategory: cat });
                  }}
                  className={`py-1 rounded text-[9px] font-semibold border ${
                    (selectedForged?.wallCategory || 'solid') === cat
                      ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Live Transform & Rocky Crag Sliders (when wall is forged) */}
            {selectedForged && (
              <div className="space-y-1.5 pt-1 border-t border-zinc-800 text-[10px]">
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['flat', 'Flat'],
                      ['broken_ruin', 'Ruin'],
                      ['rocky_crag', 'Rocky Crag'],
                    ] as Array<[SurfaceProfile, string]>
                  ).map(([prof, label]) => (
                    <button
                      key={prof}
                      onClick={() => patchSelectedForged({ surfaceProfile: prof })}
                      className={`py-1 rounded font-semibold border ${
                        (selectedForged.surfaceProfile || 'flat') === prof
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {(selectedForged.surfaceProfile === 'rocky_crag' ||
                  selectedForged.surfaceProfile === 'broken_ruin') && (
                  <label className="flex items-center gap-2 text-zinc-300">
                    <span className="w-16">Crag</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1.1}
                      step={0.05}
                      value={selectedForged.cragIntensity ?? 0.6}
                      onChange={(e) => patchSelectedForged({ cragIntensity: Number(e.target.value) })}
                      className="flex-1 accent-amber-500"
                    />
                  </label>
                )}

                <label className="flex items-center gap-2 text-zinc-300">
                  <span className="w-16">Height</span>
                  <input
                    type="range"
                    min={0.8}
                    max={4.0}
                    step={0.1}
                    value={selectedForged.heightWorld ?? 1.9}
                    onChange={(e) => patchSelectedForged({ heightWorld: Number(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                  <span className="w-9 text-right">{((selectedForged.heightWorld ?? 1.9) * 5).toFixed(0)}ft</span>
                </label>

                <label className="flex items-center gap-2 text-zinc-300">
                  <span className="w-16">Thick</span>
                  <input
                    type="range"
                    min={0.16}
                    max={0.95}
                    step={0.02}
                    value={selectedForged.thicknessWorld ?? 0.34}
                    onChange={(e) => patchSelectedForged({ thicknessWorld: Number(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                </label>

                <label className="flex items-center gap-2 text-zinc-300">
                  <span className="w-16">Relief</span>
                  <input
                    type="range"
                    min={0.02}
                    max={0.38}
                    step={0.02}
                    value={selectedForged.reliefDepth ?? 0.16}
                    onChange={(e) => patchSelectedForged({ reliefDepth: Number(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <button
                    onClick={() =>
                      patchSelectedForged({
                        tilingMode: selectedForged.tilingMode === 'tile' ? 'stretch' : 'tile',
                      })
                    }
                    className="py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-200"
                  >
                    Fit: {selectedForged.tilingMode === 'tile' ? 'Tile' : 'Stretch'}
                  </button>
                  <button
                    onClick={() => patchSelectedForged({ mirrorX: !selectedForged.mirrorX })}
                    className="py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-200"
                  >
                    Mirror: {selectedForged.mirrorX ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {/* Hero Polish Actions */}
            <div className="flex items-center gap-1 pt-1">
              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Hero note (skull arch...)"
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[10px] text-zinc-100"
              />
              <button
                disabled={busy !== null}
                onClick={handleHeroPolishAI}
                className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-bold text-[10px]"
              >
                {busy === 'ai' ? '...' : 'AI Polish'}
              </button>
            </div>

            {heroConcept && (
              <button
                disabled={busy !== null}
                onClick={handleConfirmMeshyHero}
                className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-[11px]"
              >
                {busy === 'meshy' ? `Forging .GLB (${meshyPct}%)...` : 'Confirm Meshy .GLB for Hero Wall'}
              </button>
            )}

            {/* Collapsible $0 Personal Gemini Web Bridge */}
            <button
              onClick={() => setManualWebOpen((v) => !v)}
              className="w-full text-left text-[10px] text-zinc-400 hover:text-zinc-200 pt-0.5 flex justify-between"
            >
              <span>Manual Personal Gemini ($0 Web)</span>
              <span>{manualWebOpen ? '▲' : '▼'}</span>
            </button>
            {manualWebOpen && (
              <div className="space-y-1.5 pt-1">
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      if (selectedSample?.stripDataUrl) {
                        const a = document.createElement('a');
                        a.href = selectedSample.stripDataUrl;
                        a.download = `wall_${selectedWall.id}.png`;
                        a.click();
                      }
                      navigator.clipboard
                        ?.writeText(
                          `Reconstruct this top-down dungeon wall strip as a 3D sculpted tabletop terrain wall on a dark studio background. ${customPrompt}`
                        )
                        .catch(() => {});
                      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
                    }}
                    className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Open Gemini
                  </button>
                  <button
                    onClick={() => importInputRef.current?.click()}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px]"
                  >
                    <ImagePlus className="w-3 h-3" />
                    Import
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => {
                        if (typeof r.result === 'string') handleImportManualImage(r.result);
                      };
                      r.readAsDataURL(f);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. SAVED WALL LIBRARY */}
      <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          <span>Wall Library ({library.length})</span>
          <button
            onClick={() => fetchWallForgeLibrary(apiBase).then(setLibrary)}
            className="text-zinc-400 hover:text-white"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
        {library.length === 0 ? (
          <p className="text-[10px] text-zinc-500">Auto-forge a map to populate reusable walls here.</p>
        ) : (
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {library.slice(0, 12).map((entry) => (
              <div
                key={entry.slug}
                className="flex items-center gap-1.5 p-1 rounded-lg bg-zinc-900 border border-zinc-800"
              >
                {entry.conceptImageUrl || entry.reliefTextureUrl ? (
                  <img
                    src={entry.conceptImageUrl || entry.reliefTextureUrl}
                    alt={entry.title}
                    className="w-9 h-8 rounded object-cover bg-black shrink-0"
                  />
                ) : (
                  <div className="w-9 h-8 rounded bg-zinc-800 flex items-center justify-center shrink-0">
                    <Box className="w-3.5 h-3.5 text-zinc-500" />
                  </div>
                )}
                <span className="text-[10px] text-zinc-200 truncate flex-1">{entry.title}</span>
                <button
                  onClick={async () => {
                    const next = await updateWallLibraryEntry(
                      entry.slug,
                      { favorite: !entry.favorite },
                      apiBase
                    );
                    setLibrary(next);
                  }}
                  className={`p-0.5 ${entry.favorite ? 'text-amber-400' : 'text-zinc-500'}`}
                >
                  <Star className="w-3 h-3" />
                </button>
                {selectedWall && (
                  <button
                    onClick={() =>
                      onApplyForgedWall(
                        selectedWall.id,
                        sanitizeForgedWallForPersistence({
                          wallId: selectedWall.id,
                          renderMode: entry.glbUrl ? 'glb' : 'relief',
                          glbUrl: entry.glbUrl,
                          reliefTextureUrl: entry.reliefTextureUrl || entry.conceptImageUrl,
                          conceptImageUrl: entry.conceptImageUrl,
                          source: entry.glbUrl ? 'local_cache' : 'relief_zero_credit',
                          fallbackTier: 0,
                          fallbackReason: `Assigned from Wall Library (${entry.title})`,
                          surfaceProfile: defaultProfile,
                          cornerCap: true,
                          createdAt: Date.now(),
                        })
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 text-[9px] font-bold"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={async () => {
                    const next = await deleteWallLibraryEntry(entry.slug, apiBase);
                    setLibrary(next);
                  }}
                  className="p-0.5 text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
