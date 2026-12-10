import React, { Suspense, useCallback, useMemo, useState } from 'react';
import { AlertTriangle, Box, RotateCcw } from 'lucide-react';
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
}

class Viewport3DErrorBoundary extends React.Component<
  Viewport3DErrorBoundaryProps,
  Viewport3DErrorBoundaryState
> {
  constructor(props: Viewport3DErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): Viewport3DErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected 3D viewport error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[MistWalker 3D] Viewport ErrorBoundary caught:', error, info);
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

declare const __MISTWALKER_3D_ENABLED__: boolean | undefined;

/**
 * True ONLY when MistWalker 3.0 is built/run with VITE_ENABLE_3D=true
 * and the sibling ../Mistwalker 3D module is present on disk.
 * Always false on Render production builds until explicitly enabled.
 */
export const isMistwalker3DEnabled: boolean =
  typeof __MISTWALKER_3D_ENABLED__ !== 'undefined' && Boolean(__MISTWALKER_3D_ENABLED__);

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
  isDm,
  ...rest
}) => {
  const [remountKey, setRemountKey] = useState(0);
  const optimizedMapUrl = useMemo(
    () =>
      rest.mapUrl
        ? getOptimizedBattlemapUrl(rest.mapUrl, {
            performanceMode: rest.performanceMode,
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
            <div className="w-full h-full flex items-center justify-center bg-zinc-950 text-zinc-400 text-sm font-mono">
              Loading MistWalker 3D Viewport…
            </div>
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
        <div className="w-screen h-screen flex items-center justify-center bg-zinc-950 text-zinc-400 text-sm font-mono">
          Loading MistWalker 3D Sandbox…
        </div>
      }
    >
      <LazyDungeon3DSandbox loadCampaigns={loadCampaigns} apiBase="/api/3d" />
    </Suspense>
  );
};

/**
 * Compact 2D / 3D switcher pill. Renders nothing when 3D add-on is disabled.
 */
export const Mistwalker3DModeToggle: React.FC<{
  renderMode: '2d' | '3d';
  onRenderModeChange: (mode: '2d' | '3d') => void;
  compact?: boolean;
  className?: string;
}> = ({ renderMode, onRenderModeChange, compact = false, className = '' }) => {
  if (!isMistwalker3DEnabled) return null;

  return (
    <div
      className={`flex items-center p-0.5 rounded-xl bg-zinc-900/90 border border-zinc-700/80 backdrop-blur shadow-xl ${className}`}
    >
      <button
        type="button"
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
  );
};
