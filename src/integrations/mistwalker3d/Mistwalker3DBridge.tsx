import React, { Suspense, useCallback, useMemo, useState } from 'react';
import { AlertTriangle, Box, Hammer, Play, RotateCcw } from 'lucide-react';
import type {
  AnimatedFeature,
  CampaignMode,
  RevealPoint,
  RoomAnnotation,
  VisionConfig,
  WallSegment,
  WeatherEffectType,
} from '../../types';
import type { Scene3DState } from '@mistwalker/3d/campaigns';
import { getOptimizedBattlemapUrl, type MapPerformanceTier } from '../../lib/mapOptimizer';

interface Viewport3DErrorBoundaryProps {
  onFallbackTo2D?: () => void;
  onRetry: () => void;
  children: React.ReactNode;
}

interface Viewport3DErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  autoRetried: boolean;
}

class Viewport3DErrorBoundary extends React.Component<
  Viewport3DErrorBoundaryProps,
  Viewport3DErrorBoundaryState
> {
  constructor(props: Viewport3DErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '', autoRetried: false };
  }

  static getDerivedStateFromError(error: Error): Partial<Viewport3DErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected 3D viewport error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[MistWalker 3D] Viewport ErrorBoundary caught:', error, info);
    // One automatic soft-recovery retry for transient WebGL/chunk hiccups so users stay in 3D
    if (!this.state.autoRetried) {
      window.setTimeout(() => {
        this.setState({ hasError: false, errorMessage: '', autoRetried: true });
        this.props.onRetry();
      }, 400);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-zinc-950 p-6">
          <div className="max-w-md w-full rounded-xl bg-zinc-900 border border-rose-500/40 p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto w-10 h-10 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-100">
                3D Viewport Interrupted
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Your 2D tabletop, tokens, and campaign state are completely safe.
              </p>
              {this.state.errorMessage && (
                <p className="text-[11px] font-mono text-rose-300/80 bg-zinc-950/70 rounded px-2 py-1 mt-2 break-words">
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reload 3D
              </button>
              {this.props.onFallbackTo2D && (
                <button
                  type="button"
                  onClick={this.props.onFallbackTo2D}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
                >
                  Switch to 2D
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const Viewport3DLoadScreen: React.FC<{
  title?: string;
  subtitle?: string;
}> = ({ title, subtitle = 'Initializing 3D Engine & Shaders…' }) => (
  <div className="w-full h-full relative overflow-hidden flex items-center justify-center bg-zinc-950 select-none">
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(147, 51, 234, 0.22) 0%, rgba(15, 23, 42, 0.72) 45%, rgba(9, 9, 11, 0.98) 100%)',
      }}
    />
    <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full px-6 space-y-5">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-purple-500/25 border-t-purple-400 animate-spin" />
        <div
          className="absolute inset-2 rounded-full border-2 border-sky-400/20 border-b-sky-400 animate-spin"
          style={{ animationDirection: 'reverse', animationDuration: '1.8s' }}
        />
        <div className="w-11 h-11 rounded-xl bg-purple-600/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_24px_rgba(168,85,247,0.35)]">
          <Box className="w-5 h-5 text-purple-300 animate-pulse" />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-purple-300/90">
          MistWalker 3D Tabletop
        </div>
        {title && (
          <h3 className="text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug">
            {title}
          </h3>
        )}
        <p className="text-xs font-mono text-zinc-400">{subtitle}</p>
      </div>

      <div className="w-64 h-1.5 rounded-full bg-zinc-800/90 overflow-hidden border border-zinc-700/60">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-purple-500 via-sky-400 to-purple-500 animate-pulse" />
      </div>
    </div>
  </div>
);

declare const __MISTWALKER_3D_ENABLED__: boolean | undefined;

/**
 * True ONLY when MistWalker 3.0 is built/run with VITE_ENABLE_3D=true
 * and the sibling ../Mistwalker 3D module is present on disk.
 * Always false on Render production builds until explicitly enabled.
 */
export const isMistwalker3DEnabled: boolean =
  typeof __MISTWALKER_3D_ENABLED__ !== 'undefined' && Boolean(__MISTWALKER_3D_ENABLED__);

const RENDER_MODE_STORAGE_PREFIX = 'mw_render_mode_';
const DM_3D_SUBMODE_STORAGE_KEY = 'mw_3d_dm_submode';

/**
 * Restores the user's last explicitly selected viewport mode ('2d' | '3d') for DM or Player view.
 * Always falls back to '2d' if 3D is not enabled in the current build.
 */
export function getInitialRenderMode(role: 'dm' | 'player'): '2d' | '3d' {
  if (!isMistwalker3DEnabled || typeof window === 'undefined') return '2d';
  try {
    const saved = window.localStorage.getItem(`${RENDER_MODE_STORAGE_PREFIX}${role}`);
    if (saved === '3d' || saved === '2d') return saved;
  } catch {
    // Ignore storage access errors in restricted iframes/private browsing
  }
  return '2d';
}

/**
 * Persists the user's explicit 2D/3D viewport mode selection so refreshes, reloads,
 * and crash recoveries restore the last selected mode.
 */
export function persistRenderMode(role: 'dm' | 'player', mode: '2d' | '3d'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${RENDER_MODE_STORAGE_PREFIX}${role}`, mode);
  } catch {
    // Ignore storage quota/access errors
  }
}

/**
 * Restores the DM's last selected 3D submode ('run' = Play, 'creator' = Create).
 */
export function getInitialCampaignMode(): CampaignMode {
  if (!isMistwalker3DEnabled || typeof window === 'undefined') return 'run';
  try {
    const saved = window.localStorage.getItem(DM_3D_SUBMODE_STORAGE_KEY);
    if (saved === 'creator' || saved === 'run') return saved;
  } catch {
    // ignore storage errors
  }
  return 'run';
}

/**
 * Persists the DM's Play / Create mode choice so refreshes restore the last selected submode.
 */
export function persistCampaignMode(mode: CampaignMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DM_3D_SUBMODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

const LazyDungeon3DViewport = React.lazy(() =>
  import('@mistwalker/3d').then((m) => ({ default: m.Dungeon3DViewport }))
);

const LazyDungeon3DSandbox = React.lazy(() =>
  import('@mistwalker/3d').then((m) => ({ default: m.Dungeon3DSandbox }))
);

export interface Mistwalker3DViewportBridgeProps {
  sceneId: string;
  sceneTitle: string;
  mapUrl?: string;
  mapWidth?: number;
  mapHeight?: number;
  gridSize?: number;
  gridOffsetX?: number;
  gridOffsetY?: number;
  walls: WallSegment[];
  tokens: any[];
  roomAnnotations?: RoomAnnotation[];
  boardAnimatedFeatures?: AnimatedFeature[];
  scene3d?: Scene3DState;
  activeCombatantId?: string | null;
  selectedTokenId?: string | null;
  panToolActive?: boolean;
  isDm: boolean;
  campaignMode?: CampaignMode;
  activeEquippedAsset?: any;
  effects?: any[];
  isFogVisible?: boolean;
  reveals?: RevealPoint[];
  polygonReveals?: number[][];
  visionConfig?: VisionConfig;
  fogResetKey?: number;
  claimedTokenId?: string | null;
  // Host state setters (passed cleanly from App.tsx or PlayerView.tsx)
  setTokens: React.Dispatch<React.SetStateAction<any[]>>;
  setWalls: React.Dispatch<React.SetStateAction<WallSegment[]>>;
  setScene3d?: (next: Scene3DState | undefined) => void;
  onMoveToken?: (id: string, px: number, py: number) => void;
  onDragMoveToken?: (id: string, px: number, py: number) => void;
  onSelectToken?: (id: string | null) => void;
  onSelectZone?: (zone: RoomAnnotation) => void;
  onSaveScene?: () => void;
  onCastSpell?: (originPx: { x: number; y: number }, targetPx: { x: number; y: number }) => void;
  onToggleFog?: (vis: boolean) => void;
  onResetFog?: () => void;
  onAddReveal?: (rev: RevealPoint) => void;
  onRemoveRevealsAt?: (px: number, py: number, rad: number) => void;
  onAddPolygonReveal?: (poly: number[]) => void;
  onVisionConfigChange?: (next: VisionConfig) => void;
  // v3.1 Combat Targeting, Context Menu, Map Pings, Weather & Camera Hooks
  activeTargetingAction?: any;
  multiTargetTokens?: any[];
  onTargetToken?: (tokenId: string) => void;
  onCancelTargeting?: () => void;
  onOpenTokenContextMenu?: (tokenId: string, clientX: number, clientY: number) => void;
  mapPings?: any[];
  onTriggerPing?: (worldPxX: number, worldPxY: number, pullCamera: boolean) => void;
  cameraFocusTarget?: { x: number; y: number; tick: number } | null;
  performanceMode?: MapPerformanceTier;
  showHpDisplay?: boolean;
  boardWeatherEffect?: WeatherEffectType | string;
  mapRotation?: number;
  isShaking?: boolean;
  exploredPolygons?: number[][];
  onExploredPolygonsChange?: React.Dispatch<React.SetStateAction<number[][]>>;
  onFallbackTo2D?: () => void;
  onRequestCreatorMode?: () => void;
}

/**
 * Thin, self-contained adapter that bridges MistWalker 3.0 state into @mistwalker/3d.
 * Keeps App.tsx and PlayerView.tsx free of 3D boilerplate.
 */
export const Mistwalker3DViewportHost: React.FC<Mistwalker3DViewportBridgeProps> = ({
  setTokens,
  setWalls,
  setScene3d,
  onMoveToken,
  onFallbackTo2D,
  onRequestCreatorMode,
  isDm,
  ...rest
}) => {
  const [remountKey, setRemountKey] = useState(0);
  const optimizedMapUrl = useMemo(
    () =>
      rest.mapUrl
        ? getOptimizedBattlemapUrl(rest.mapUrl, {
            performanceMode: rest.performanceMode || 'ultra',
            preserveExactDimensions: true,
            hasTrueDimensions: Boolean(rest.mapWidth && rest.mapHeight),
          })
        : undefined,
    [rest.mapUrl, rest.performanceMode, rest.mapWidth, rest.mapHeight]
  );
  const handleMoveToken = useCallback(
    (id: string, px: number, py: number) => {
      if (onMoveToken) {
        onMoveToken(id, px, py);
      } else {
        setTokens((prev) => prev.map((t) => (t.id === id ? { ...t, x: px, y: py } : t)));
      }
    },
    [onMoveToken, setTokens]
  );

  const handleRotateToken = useCallback(
    (id: string, rot: number) => {
      setTokens((prev) => prev.map((t) => (t.id === id ? { ...t, rotationY: rot } : t)));
    },
    [setTokens]
  );

  const handleChangeTokenElevation = useCallback(
    (id: string, elevationFt: number, isFlying: boolean) => {
      setTokens((prev) =>
        prev.map((t) => (t.id === id ? { ...t, elevation: elevationFt, isFlying } : t))
      );
    },
    [setTokens]
  );

  const handleToggleDoor = useCallback(
    (wallId: string) => {
      setWalls((prev) =>
        prev.map((w) => {
          if (w.id !== wallId) return w;
          if (!isDm && w.doorState === 'locked') return w;
          const nextOpen = w.doorState !== 'open';
          return {
            ...w,
            doorState: nextOpen ? 'open' : 'closed',
            blocksLight: !nextOpen,
            blocksSight: !nextOpen,
            blocksMovement: !nextOpen,
          };
        })
      );
    },
    [setWalls, isDm]
  );

  if (!isMistwalker3DEnabled) return null;

  return (
    <div className="flex-1 w-full h-full min-w-0">
      <Viewport3DErrorBoundary
        onFallbackTo2D={onFallbackTo2D}
        onRetry={() => setRemountKey((k) => k + 1)}
      >
        <Suspense
          fallback={
            <Viewport3DLoadScreen
              title={rest.sceneTitle}
              subtitle="Loading 3D Engine & Shaders…"
            />
          }
        >
          <LazyDungeon3DViewport
            key={remountKey}
            {...rest}
            mapUrl={optimizedMapUrl}
            isDm={isDm}
            onMoveToken={handleMoveToken}
            onRotateToken={handleRotateToken}
            onChangeTokenElevation={handleChangeTokenElevation}
            onToggleDoor={handleToggleDoor}
            onWallsChange={isDm ? setWalls : undefined}
            onScene3DChange={setScene3d}
            onRequestCreatorMode={isDm ? onRequestCreatorMode : undefined}
          />
        </Suspense>
      </Viewport3DErrorBoundary>
    </div>
  );
};

/**
 * Standalone 3D Sandbox launcher (?dungeon3d=1) wired with MistWalker 3.0's Firestore campaign loader.
 */
export const Mistwalker3DSandboxHost: React.FC = () => {
  const loadCampaigns = useCallback(async () => {
    const { getCampaignsList } = await import('../../lib/firebase');
    return getCampaignsList();
  }, []);

  if (!isMistwalker3DEnabled) return null;

  return (
    <Suspense
      fallback={
        <div className="w-screen h-screen">
          <Viewport3DLoadScreen subtitle="Loading MistWalker 3D Sandbox…" />
        </div>
      }
    >
      <LazyDungeon3DSandbox loadCampaigns={loadCampaigns} apiBase="/api/3d" />
    </Suspense>
  );
};

/**
 * Compact 2D / 3D switcher pill + optional DM 3D Play / Create toggle.
 * Renders nothing when 3D add-on is disabled.
 */
export const Mistwalker3DModeToggle: React.FC<{
  renderMode: '2d' | '3d';
  onRenderModeChange: (mode: '2d' | '3d') => void;
  campaignMode?: CampaignMode;
  onCampaignModeChange?: (mode: CampaignMode) => void;
  compact?: boolean;
  className?: string;
}> = ({
  renderMode,
  onRenderModeChange,
  campaignMode,
  onCampaignModeChange,
  compact = false,
  className = '',
}) => {
  if (!isMistwalker3DEnabled) return null;

  const show3DSubmode = renderMode === '3d' && Boolean(onCampaignModeChange);

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {show3DSubmode && (
        <div
          className="flex items-center p-0.5 rounded-xl bg-zinc-900/90 border border-zinc-700/80 backdrop-blur shadow-xl"
          title="Switch between 3D Play Mode (live session + 2D HUD) and 3D Create Mode (full 3D world builder)"
        >
          <button
            type="button"
            id="btn-3d-mode-play"
            onClick={() => onCampaignModeChange?.('run')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
              campaignMode !== 'creator'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Play className="w-3 h-3" />
            <span>Play</span>
          </button>
          <button
            type="button"
            id="btn-3d-mode-create"
            onClick={() => onCampaignModeChange?.('creator')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
              campaignMode === 'creator'
                ? 'bg-amber-600 text-white shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Hammer className="w-3 h-3" />
            <span>Create</span>
          </button>
        </div>
      )}

      <div className="flex items-center p-0.5 rounded-xl bg-zinc-900/90 border border-zinc-700/80 backdrop-blur shadow-xl">
        <button
          type="button"
          id="btn-viewport-2d"
          onClick={() => onRenderModeChange('2d')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
            renderMode === '2d'
              ? 'bg-sky-600 text-white shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          2D
        </button>
        <button
          type="button"
          id="btn-viewport-3d"
          onClick={() => onRenderModeChange('3d')}
          title="MistWalker 3D Add-On Viewport"
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
            renderMode === '3d'
              ? 'bg-purple-600 text-white shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Box className="w-3 h-3" />
          <span>{compact ? '3D' : '3D Tabletop'}</span>
        </button>
      </div>
    </div>
  );
};
