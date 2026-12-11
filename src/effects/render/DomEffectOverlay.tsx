// src/effects/render/DomEffectOverlay.tsx
// Hardware-Accelerated GPU DOM Video Effects Overlay for MistWalker 4.0
// Features 60 FPS zero-overhead GPU compositing, native VP9 alpha transparency,
// and live animated targeting preview under the cursor while aiming spells.

import React, { useEffect, useCallback, useMemo, useRef } from 'react';
import { X, Sparkles } from 'lucide-react';
import { VttEffectInstance, Jb2aAssetDefinition } from '../types/effect';
import { soundCatalog } from '../db/soundCatalog';
import { getConditionFx, getAuraVideoUrl } from '../db/tokenFxMap';
import { getDirectionalConeOrigin } from '../geometry/coneGeometry';
import { videoCacheManager } from '../engine/VideoCacheManager';

interface DomEffectOverlayProps {
  effects: VttEffectInstance[];
  setEffects?: React.Dispatch<React.SetStateAction<VttEffectInstance[]>>;
  stagePos: { x: number; y: number };
  stageScale: number;
  gridSize: number;
  tokens?: any[];
  combatants?: any[];
  activeEquippedAsset?: Jb2aAssetDefinition | null;
  aimOrigin?: { x: number; y: number } | null;
  aimCurrent?: { x: number; y: number } | null;
  onEffectComplete?: (effectId: string) => void;
  onDispelEffect?: (effectId: string) => void;
  onInspectEffect?: (effect: VttEffectInstance) => void;
  onClearTokenAura?: (tokenId: string, auraName?: string) => void;
  onRemoveTokenBubble?: (tokenId: string, bubbleId: string) => void;
  isDM?: boolean;
}

const AURA_OR_TOKEN_BUFF_KEYWORDS = [
  'spirit guardians',
  'aura of vitality',
  'aura of life',
  'aura of purity',
  'crusader\'s mantle',
  'crusaders mantle',
  'holy aura',
  'circle of power',
  'detect magic',
  'shield of faith',
  'sanctuary',
  'shield',
  'bless',
  'mage armor',
  'armor of agathys',
  'fire shield',
  'shadow of moil',
  'ashardalon\'s stride',
  'ashardalons stride',
  'twilight sanctuary',
  'barkskin',
  'warding bond',
  'hunter\'s mark',
  'hunters mark',
  'globe of invulnerability',
  'antilife shell',
  'antimagic field',
  'healing incense',
  'healing_incense'
];

function isAuraOrTokenLockedEffect(effect: VttEffectInstance): boolean {
  if (effect.attachedTokenId) return true;
  if (effect.paradigm === 'aura') return true;
  const lowerName = (effect.name || '').toLowerCase();
  const lowerKey = (effect.assetKey || '').toLowerCase().replace(/_/g, ' ');
  return AURA_OR_TOKEN_BUFF_KEYWORDS.some(k => lowerName.includes(k) || lowerKey.includes(k));
}

function resolveAttachedToken(
  effect: VttEffectInstance,
  tokens: any[] | undefined,
  gridSize: number
): any | null {
  if (!tokens || tokens.length === 0) return null;

  if (effect.attachedTokenId) {
    const byId = tokens.find((t: any) => t.id === effect.attachedTokenId);
    if (byId) return byId;
  }

  if (!isAuraOrTokenLockedEffect(effect)) {
    return null;
  }

  // Fallback 1: Match by ownerId (token id or token name)
  if (effect.ownerId) {
    const ownerLower = String(effect.ownerId).trim().toLowerCase();
    const byOwner = tokens.find(
      (t: any) => t.id === effect.ownerId || (t.name && t.name.trim().toLowerCase() === ownerLower)
    );
    if (byOwner) return byOwner;
  }

  // Fallback 2: Match by parenthesized target name in effect.name, e.g. "Shield of Faith (Stavros)"
  const parenMatch = (effect.name || '').match(/\(([^)]+)\)\s*$/);
  if (parenMatch && parenMatch[1]) {
    const targetLower = parenMatch[1].trim().toLowerCase();
    const byParen = tokens.find((t: any) => t.name && t.name.trim().toLowerCase() === targetLower);
    if (byParen) return byParen;
  }

  // Fallback 3: Match by casterName
  if (effect.casterName) {
    const casterLower = effect.casterName.trim().toLowerCase();
    const byCaster = tokens.find((t: any) => t.name && t.name.trim().toLowerCase() === casterLower);
    if (byCaster) return byCaster;
  }

  // Fallback 4: Nearest token on the board to the effect's coordinates
  let nearest: any = null;
  let bestDist = Infinity;
  for (const t of tokens) {
    const tRad = ((t.size || 1) * gridSize) / 2;
    const cx = (t.x ?? 0) + tRad;
    const cy = (t.y ?? 0) + tRad;
    const d = Math.hypot((effect.x ?? 0) - cx, (effect.y ?? 0) - cy);
    if (d < bestDist) {
      bestDist = d;
      nearest = t;
    }
  }
  return nearest;
}


const isWildShapeGpuEffect = (effect?: VttEffectInstance): boolean => {
  if (!effect || effect.isPersistent || effect.loop) return false;
  const key = (effect.assetKey || '').toLowerCase();
  const name = (effect.name || '').toLowerCase();
  return (
    key === 'wildshape_transform' ||
    key === 'wildshape_coastal' ||
    key === 'wildshape_revert' ||
    name.includes('wild shape transformation') ||
    name.includes('revert wild shape')
  );
};

const WILDSHAPE_MOTE_VECTORS = [
  { cos: 1, sin: 0, size: 0.068, delay: 0 },
  { cos: 0.866, sin: 0.5, size: 0.052, delay: 40 },
  { cos: 0.5, sin: 0.866, size: 0.064, delay: 20 },
  { cos: 0, sin: 1, size: 0.056, delay: 65 },
  { cos: -0.5, sin: 0.866, size: 0.068, delay: 30 },
  { cos: -0.866, sin: 0.5, size: 0.05, delay: 80 },
  { cos: -1, sin: 0, size: 0.064, delay: 15 },
  { cos: -0.866, sin: -0.5, size: 0.054, delay: 55 },
  { cos: -0.5, sin: -0.866, size: 0.066, delay: 25 },
  { cos: 0, sin: -1, size: 0.056, delay: 75 },
  { cos: 0.5, sin: -0.866, size: 0.062, delay: 35 },
  { cos: 0.866, sin: -0.5, size: 0.05, delay: 60 }
];

const WildShapeGpuEffect: React.FC<{
  effect: VttEffectInstance;
  posX: number;
  posY: number;
  diameter: number;
  onComplete: (effect: VttEffectInstance) => void;
}> = React.memo(({ effect, posX, posY, diameter, onComplete }) => {
  const key = (effect.assetKey || '').toLowerCase();
  const isRevert = key === 'wildshape_revert' || (effect.name || '').toLowerCase().includes('revert');
  const isCoastal =
    key === 'wildshape_coastal' ||
    (effect.label || '').toLowerCase().includes('coast') ||
    (effect.label || '').toLowerCase().includes('eagle') ||
    (effect.label || '').toLowerCase().includes('shark') ||
    (effect.label || '').toLowerCase().includes('octopus') ||
    (effect.label || '').toLowerCase().includes('rum') ||
    (effect.label || '').toLowerCase().includes('polar bear');

  const palette = isCoastal
    ? {
        core: 'rgba(240, 249, 255, 0.98)',
        inner: 'rgba(56, 189, 248, 0.86)',
        mid: 'rgba(20, 184, 166, 0.62)',
        outer: 'rgba(14, 116, 144, 0.34)',
        ring: '#38bdf8',
        ringAccent: '#99f6e4',
        mote: '#bae6fd',
        badgeBg: 'rgba(8, 47, 73, 0.92)',
        badgeBorder: 'rgba(56, 189, 248, 0.85)',
        badgeText: '#e0f2fe'
      }
    : {
        core: 'rgba(247, 254, 231, 0.98)',
        inner: 'rgba(52, 211, 153, 0.86)',
        mid: 'rgba(16, 185, 129, 0.62)',
        outer: 'rgba(6, 95, 70, 0.34)',
        ring: '#34d399',
        ringAccent: '#bef264',
        mote: '#a7f3d0',
        badgeBg: 'rgba(6, 78, 59, 0.92)',
        badgeBorder: 'rgba(52, 211, 153, 0.85)',
        badgeText: '#ecfdf5'
      };

  const effectDiameter = Math.max(diameter * 1.15, 190);
  const radius = effectDiameter * 0.5;
  const totalDurationMs = 1580;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete(effect);
    }, totalDurationMs);
    return () => window.clearTimeout(timer);
  }, [effect, onComplete, totalDurationMs]);

  const cleanBadge = (effect.label || (isRevert ? 'True Form Restored' : 'Wild Shape')).trim();

  return (
    <div
      data-wildshape-fx={isRevert ? 'revert' : isCoastal ? 'coastal' : 'nature'}
      style={{
        position: 'absolute',
        left: `${posX}px`,
        top: `${posY}px`,
        width: `${effectDiameter}px`,
        height: `${effectDiameter}px`,
        transform: 'translate3d(-50%, -50%, 0)',
        pointerEvents: 'none',
        contain: 'layout style',
        zIndex: 60
      }}
    >
      {/* Layer 1: Primary swirling primal vortex (CW) */}
      <div
        className="misty-gpu-layer wildshape-vortex-cw"
        style={{
          borderRadius: '50%',
          background: [
            `radial-gradient(circle at 34% 34%, ${palette.inner} 0%, ${palette.mid} 38%, transparent 68%)`,
            `radial-gradient(circle at 68% 64%, ${palette.mid} 0%, ${palette.outer} 44%, transparent 74%)`,
            `radial-gradient(circle at 50% 50%, ${palette.inner} 0%, ${palette.outer} 52%, transparent 78%)`
          ].join(', ')
        }}
      />

      {/* Layer 2: Counter-rotating spirit mist (CCW) */}
      <div
        className="misty-gpu-layer wildshape-vortex-ccw"
        style={{
          borderRadius: '50%',
          background: [
            `radial-gradient(ellipse 68% 44% at 62% 32%, ${palette.inner} 0%, transparent 65%)`,
            `radial-gradient(ellipse 52% 70% at 32% 66%, ${palette.mid} 0%, transparent 68%)`,
            `radial-gradient(circle at 50% 50%, transparent 30%, ${palette.outer} 56%, transparent 80%)`
          ].join(', ')
        }}
      />

      {/* Layer 3: Expanding shockwave ring */}
      <div
        className="misty-gpu-layer wildshape-shockwave"
        style={{
          borderRadius: '50%',
          border: `3px solid ${palette.ring}`,
          boxShadow: `0 0 22px 4px ${palette.inner}, inset 0 0 18px 2px ${palette.mid}`
        }}
      />

      {/* Layer 4: Concentric Druidic Transmutation Rune Circle */}
      <svg
        viewBox="0 0 100 100"
        className="misty-gpu-layer wildshape-rune-ring"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={palette.ring}
          strokeWidth="1.8"
          strokeDasharray="10 4 2 4"
          strokeLinecap="round"
          opacity="0.95"
        />
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="none"
          stroke={palette.ringAccent}
          strokeWidth="1.3"
          strokeDasharray="6 6"
          strokeLinecap="round"
          opacity="0.88"
        />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <polygon
            key={deg}
            points="50,3 52.4,8.2 50,11.5 47.6,8.2"
            fill={deg % 90 === 0 ? palette.core : palette.ringAccent}
            transform={`rotate(${deg} 50 50)`}
            opacity="0.92"
          />
        ))}
      </svg>

      {/* Layer 5: Peak luminous morph flash right as token portrait & size swap */}
      <div
        className="misty-gpu-layer wildshape-morph-flash"
        style={{
          borderRadius: '50%',
          background: `radial-gradient(circle at 50% 50%, ${palette.core} 0%, ${palette.inner} 32%, ${palette.mid} 56%, transparent 76%)`
        }}
      />

      {/* Layer 6: 12 Radial primal spirit / sea-spray motes */}
      {WILDSHAPE_MOTE_VECTORS.map((m, idx) => {
        const startR = isRevert ? radius * 0.62 : radius * 0.16;
        const midR1 = isRevert ? radius * 0.34 : radius * 0.52;
        const midR2 = isRevert ? radius * 0.72 : radius * 0.86;
        const endR = radius * 1.12;
        const motePx = Math.max(5, effectDiameter * m.size);
        const moteStyle = {
          width: `${motePx}px`,
          height: `${motePx}px`,
          marginLeft: `${-motePx / 2}px`,
          marginTop: `${-motePx / 2}px`,
          background: `radial-gradient(circle, ${palette.core} 0%, ${palette.mote} 45%, transparent 78%)`,
          '--mx0': `${(m.cos * startR).toFixed(1)}px`,
          '--my0': `${(m.sin * startR).toFixed(1)}px`,
          '--mx1': `${(m.cos * midR1).toFixed(1)}px`,
          '--my1': `${(m.sin * midR1).toFixed(1)}px`,
          '--mx2': `${(m.cos * midR2).toFixed(1)}px`,
          '--my2': `${(m.sin * midR2).toFixed(1)}px`,
          '--mx3': `${(m.cos * endR).toFixed(1)}px`,
          '--my3': `${(m.sin * endR).toFixed(1)}px`,
          '--mdur': '1250ms',
          '--mdel': `${m.delay}ms`
        } as React.CSSProperties;
        return <div key={idx} className="misty-mote" style={moteStyle} />;
      })}

      {/* Layer 7: Floating Wild Shape Form Callout */}
      <div
        className="wildshape-callout"
        style={{
          position: 'absolute',
          left: '50%',
          top: '6%',
          whiteSpace: 'nowrap',
          padding: '4px 12px',
          borderRadius: '9999px',
          background: palette.badgeBg,
          border: `1.5px solid ${palette.badgeBorder}`,
          color: palette.badgeText,
          fontSize: '12px',
          fontWeight: 800,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          boxShadow: `0 4px 18px ${palette.outer}`
        }}
      >
        {isRevert ? `↺ ${cleanBadge}` : `✦ Wild Shape: ${cleanBadge}`}
      </div>
    </div>
  );
});

const isRapidGpuBlinkEffect = (effect?: VttEffectInstance): boolean => {
  if (!effect || effect.isPersistent || effect.loop) return false;
  const key = (effect.assetKey || '').toLowerCase();
  const name = (effect.name || '').toLowerCase();
  return (
    key === 'misty_step' ||
    key === 'fey_step' ||
    key === 'shadow_step' ||
    key === 'clouds_jaunt' ||
    name.includes('misty step') ||
    name.includes('fey step') ||
    name.includes('shadow step') ||
    name.includes("cloud's jaunt") ||
    name.includes('clouds jaunt')
  );
};

interface BlinkPalette {
  core: string;
  inner: string;
  mid: string;
  outer: string;
  ring: string;
  mote: string;
}

const getBlinkPalette = (effect: VttEffectInstance): BlinkPalette => {
  const key = (effect.assetKey || '').toLowerCase();
  const name = (effect.name || '').toLowerCase();
  if (key === 'fey_step' || name.includes('fey step')) {
    return {
      core: 'rgba(253, 244, 255, 0.96)',
      inner: 'rgba(232, 121, 249, 0.78)',
      mid: 'rgba(192, 132, 252, 0.56)',
      outer: 'rgba(139, 92, 246, 0.3)',
      ring: '#e879f9',
      mote: '#f5d0fe'
    };
  }
  if (key === 'shadow_step' || name.includes('shadow step')) {
    return {
      core: 'rgba(224, 231, 255, 0.9)',
      inner: 'rgba(99, 102, 241, 0.75)',
      mid: 'rgba(67, 56, 202, 0.62)',
      outer: 'rgba(30, 27, 75, 0.55)',
      ring: '#818cf8',
      mote: '#c7d2fe'
    };
  }
  if (key === 'clouds_jaunt' || name.includes('jaunt')) {
    return {
      core: 'rgba(255, 255, 255, 0.98)',
      inner: 'rgba(224, 242, 254, 0.84)',
      mid: 'rgba(125, 211, 252, 0.55)',
      outer: 'rgba(56, 189, 248, 0.28)',
      ring: '#e0f2fe',
      mote: '#ffffff'
    };
  }
  // Default Misty Step: silvery-blue arcane mist
  return {
    core: 'rgba(240, 249, 255, 0.98)',
    inner: 'rgba(186, 230, 253, 0.82)',
    mid: 'rgba(129, 140, 248, 0.58)',
    outer: 'rgba(99, 102, 241, 0.28)',
    ring: '#bae6fd',
    mote: '#e0f2fe'
  };
};

// Precomputed 8 radial directions for ethereal silver-blue mist motes (zero per-render trig)
const MISTY_MOTE_VECTORS = [
  { cos: 1, sin: 0, size: 0.068, delay: 0 },
  { cos: 0.707, sin: 0.707, size: 0.052, delay: 30 },
  { cos: 0, sin: 1, size: 0.062, delay: 15 },
  { cos: -0.707, sin: 0.707, size: 0.048, delay: 45 },
  { cos: -1, sin: 0, size: 0.066, delay: 20 },
  { cos: -0.707, sin: -0.707, size: 0.054, delay: 50 },
  { cos: 0, sin: -1, size: 0.06, delay: 10 },
  { cos: 0.707, sin: -0.707, size: 0.05, delay: 35 }
];

const MistyStepGpuEffect: React.FC<{
  effect: VttEffectInstance;
  posX: number;
  posY: number;
  diameter: number;
  onComplete: (effect: VttEffectInstance) => void;
}> = React.memo(({ effect, posX, posY, diameter, onComplete }) => {
  const isDeparture =
    effect.id.includes('depart') ||
    (effect.name || '').toLowerCase().includes('departure');
  const palette = getBlinkPalette(effect);
  const effectDiameter = Math.max(diameter * 1.35, 110);
  const radius = effectDiameter * 0.5;
  const totalDurationMs = isDeparture ? 520 : 660;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete(effect);
    }, totalDurationMs);
    return () => window.clearTimeout(timer);
  }, [effect, onComplete, totalDurationMs]);

  return (
    <div
      style={{
        position: 'absolute',
        left: `${posX}px`,
        top: `${posY}px`,
        width: `${effectDiameter}px`,
        height: `${effectDiameter}px`,
        transform: 'translate3d(-50%, -50%, 0)',
        pointerEvents: 'none',
        contain: 'layout style'
      }}
    >
      {/* Layer 1: Primary swirling silvery-blue mist plume (CW) */}
      <div
        className={`misty-gpu-layer ${isDeparture ? 'misty-depart-plume-cw' : 'misty-arrive-plume-cw'}`}
        style={{
          borderRadius: '50%',
          background: [
            `radial-gradient(circle at 36% 36%, ${palette.inner} 0%, ${palette.mid} 36%, transparent 66%)`,
            `radial-gradient(circle at 66% 62%, ${palette.mid} 0%, ${palette.outer} 42%, transparent 72%)`,
            `radial-gradient(circle at 50% 50%, ${palette.inner} 0%, ${palette.outer} 48%, transparent 76%)`
          ].join(', ')
        }}
      />

      {/* Layer 2: Counter-rotating vapor wisps (CCW) */}
      <div
        className={`misty-gpu-layer ${isDeparture ? 'misty-depart-plume-ccw' : 'misty-arrive-plume-ccw'}`}
        style={{
          borderRadius: '50%',
          background: [
            `radial-gradient(ellipse 65% 45% at 62% 34%, ${palette.inner} 0%, transparent 64%)`,
            `radial-gradient(ellipse 55% 68% at 34% 64%, ${palette.mid} 0%, transparent 68%)`,
            `radial-gradient(circle at 50% 50%, transparent 28%, ${palette.outer} 54%, transparent 78%)`
          ].join(', ')
        }}
      />

      {/* Layer 3: Crisp arcane rune shimmer ring (SVG vector, compositor transform only) */}
      <svg
        viewBox="0 0 100 100"
        className={`misty-gpu-layer ${isDeparture ? 'misty-depart-ring' : 'misty-arrive-ring'}`}
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <circle
          cx="50"
          cy="50"
          r="38"
          fill="none"
          stroke={palette.ring}
          strokeWidth="1.6"
          strokeDasharray="11 6 3 6"
          strokeLinecap="round"
          opacity="0.9"
        />
        <circle
          cx="50"
          cy="50"
          r="28"
          fill="none"
          stroke={palette.core}
          strokeWidth="1.1"
          strokeDasharray="5 9"
          strokeLinecap="round"
          opacity="0.78"
        />
      </svg>

      {/* Layer 4: Peak silvery arcane flash core */}
      <div
        className={`misty-gpu-layer ${isDeparture ? 'misty-depart-flash' : 'misty-arrive-flash'}`}
        style={{
          borderRadius: '50%',
          background: `radial-gradient(circle at 50% 50%, ${palette.core} 0%, ${palette.inner} 28%, ${palette.mid} 52%, transparent 74%)`
        }}
      />

      {/* Layer 5: 8 Drifting silver-blue starlight motes */}
      {MISTY_MOTE_VECTORS.map((m, idx) => {
        const startR = isDeparture ? radius * 0.56 : radius * 0.14;
        const midR1 = isDeparture ? radius * 0.3 : radius * 0.44;
        const midR2 = isDeparture ? radius * 0.62 : radius * 0.72;
        const endR = isDeparture ? radius * 0.82 : radius * 0.94;
        const motePx = Math.max(4, effectDiameter * m.size);
        const moteStyle = {
          width: `${motePx}px`,
          height: `${motePx}px`,
          marginLeft: `${-motePx / 2}px`,
          marginTop: `${-motePx / 2}px`,
          background: `radial-gradient(circle, ${palette.core} 0%, ${palette.mote} 45%, transparent 78%)`,
          '--mx0': `${(m.cos * startR).toFixed(1)}px`,
          '--my0': `${(m.sin * startR).toFixed(1)}px`,
          '--mx1': `${(m.cos * midR1).toFixed(1)}px`,
          '--my1': `${(m.sin * midR1).toFixed(1)}px`,
          '--mx2': `${(m.cos * midR2).toFixed(1)}px`,
          '--my2': `${(m.sin * midR2).toFixed(1)}px`,
          '--mx3': `${(m.cos * endR).toFixed(1)}px`,
          '--my3': `${(m.sin * endR).toFixed(1)}px`,
          '--mdur': `${isDeparture ? 460 : 600}ms`,
          '--mdel': `${m.delay}ms`
        } as React.CSSProperties;
        return <div key={idx} className="misty-mote" style={moteStyle} />;
      })}
    </div>
  );
});

const applySnappyPlayback = (el: HTMLVideoElement | null, effect?: VttEffectInstance) => {
  if (!el) return;
  try {
    const targetRate = 1.35;
    if (el.playbackRate !== targetRate) {
      el.playbackRate = targetRate;
    }
    if (el.paused) {
      el.play().catch(() => {});
    }
  } catch (err) {
    // ignore
  }
};

// Stable memoized video node so React doesn't detach/re-attach inline refs on every overlay render
const EffectVideoNode: React.FC<{
  effect: VttEffectInstance;
  isAura: boolean;
  finalOpacity: number;
  onEnded: (effect: VttEffectInstance) => void;
}> = React.memo(({ effect, isAura, finalOpacity, onEnded }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastCastTimeRef = useRef<string>(String(effect.castTime || 0));

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const castKey = String(effect.castTime || 0);
    if (lastCastTimeRef.current !== castKey) {
      lastCastTimeRef.current = castKey;
      try {
        el.currentTime = 0;
      } catch {
        // ignore
      }
    }
    applySnappyPlayback(el, effect);
  }, [effect.castTime, effect.videoUrl]);

  const isPortalFade = Boolean(
    effect.fadeInMs ||
    effect.fadeOutMs ||
    effect.assetKey === 'dimension_door' ||
    effect.assetKey === 'arcane_gate' ||
    effect.name?.toLowerCase().includes('dimension door')
  );

  return (
    <video
      ref={videoRef}
      src={videoCacheManager.getCachedBlobUrl(effect.videoUrl)}
      autoPlay
      muted
      playsInline
      preload="auto"
      loop={Boolean(effect.loop || effect.isPersistent)}
      className={isPortalFade ? 'animate-effect-fade-portal' : undefined}
      onLoadedMetadata={(e) => applySnappyPlayback(e.target as HTMLVideoElement, effect)}
      onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement, effect)}
      onError={(e) => console.warn('Effect video load failed:', effect.videoUrl, e)}
      onEnded={() => onEnded(effect)}
      style={{
        width: '100%',
        height: '100%',
        maxWidth: 'none',
        maxHeight: 'none',
        objectFit: isAura ? 'cover' : 'fill',
        opacity: finalOpacity,
        pointerEvents: 'none'
      }}
    />
  );
});

function isIceStormHailEffect(effect: VttEffectInstance): boolean {
  const key = (effect.assetKey || '').toLowerCase();
  const name = (effect.name || '').toLowerCase();
  return (
    key === 'ice_storm' ||
    key === 'sleet_storm' ||
    name.includes('ice storm') ||
    name.includes('sleet storm')
  );
}

/**
 * 60 FPS Canvas Ice Storm: rock-hard hailstones plunging steeply from high overhead
 * into the 20-ft impact zone with icy shatter bursts, expanding frost shock-rings,
 * flying ice splinters, and slanting sleet streaks.
 */
const IceStormHailEffect: React.FC<{
  effect: VttEffectInstance;
  posX: number;
  posY: number;
  diameter: number;
  onComplete: (id: string) => void;
}> = React.memo(({ effect, posX, posY, diameter, onComplete }) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const completedRef = React.useRef(false);

  // Extra vertical headroom above the circle so hailstones visibly plunge from high overhead
  const padTop = Math.round(diameter * 0.55);
  const padSide = Math.round(diameter * 0.12);
  const canvasW = Math.max(120, Math.round(diameter + padSide * 2));
  const canvasH = Math.max(120, Math.round(diameter + padTop + padSide));
  const centerX = canvasW / 2;
  const centerY = padTop + diameter / 2;
  const radius = diameter / 2;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderW = Math.min(canvasW, 960);
    const scaleRatio = renderW / canvasW;
    const renderH = Math.round(canvasH * scaleRatio);
    canvas.width = Math.round(renderW * dpr);
    canvas.height = Math.round(renderH * dpr);
    ctx.setTransform(dpr * scaleRatio, 0, 0, dpr * scaleRatio, 0, 0);

    interface Hailstone {
      tx: number;
      ty: number;
      startX: number;
      startY: number;
      progress: number;
      speed: number;
      size: number;
      delay: number;
      impacted: boolean;
      impactAge: number;
      shards: Array<{ vx: number; vy: number; len: number; rot: number }>;
    }

    interface SleetStreak {
      x: number;
      y: number;
      len: number;
      speed: number;
      alpha: number;
    }

    const spawnHailstone = (initialDelay = 0): Hailstone => {
      // Uniform point inside the circular 20-ft zone
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (radius * 0.92);
      const tx = centerX + Math.cos(a) * r;
      const ty = centerY + Math.sin(a) * r;
      // Plunge steeply from high above-right (wind-angled overhead hail)
      const fallHeight = radius * (1.25 + Math.random() * 0.85);
      const windSkew = fallHeight * (0.22 + Math.random() * 0.14);
      const shardCount = 5 + Math.floor(Math.random() * 4);
      const shards = Array.from({ length: shardCount }, () => {
        const sa = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 95;
        return {
          vx: Math.cos(sa) * sp,
          vy: Math.sin(sa) * sp,
          len: 4 + Math.random() * 7,
          rot: sa
        };
      });
      return {
        tx,
        ty,
        startX: tx + windSkew,
        startY: ty - fallHeight,
        progress: 0,
        speed: 2.3 + Math.random() * 1.4,
        size: Math.max(4, radius * (0.028 + Math.random() * 0.026)),
        delay: initialDelay,
        impacted: false,
        impactAge: 0,
        shards
      };
    };

    const hailstones: Hailstone[] = Array.from({ length: 42 }, (_, idx) =>
      spawnHailstone((idx / 42) * 1.1 + Math.random() * 0.25)
    );

    const sleet: SleetStreak[] = Array.from({ length: 55 }, () => {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radius * 0.98;
      return {
        x: centerX + Math.cos(a) * r,
        y: centerY + Math.sin(a) * r - Math.random() * padTop,
        len: 16 + Math.random() * 24,
        speed: 480 + Math.random() * 340,
        alpha: 0.25 + Math.random() * 0.4
      };
    });

    const isLooping = Boolean(effect.isPersistent && effect.loop);
    const totalDuration = 3.8; // seconds for instantaneous Ice Storm barrage
    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      if (!isLooping && elapsed >= totalDuration) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete(effect.id);
        }
        return;
      }

      // Envelope: quick ramp in (0.2s), full pounding storm, smooth frost fade out (last 0.7s)
      const fadeIn = Math.min(1, elapsed / 0.22);
      const fadeOut = isLooping ? 1 : Math.max(0, Math.min(1, (totalDuration - elapsed) / 0.7));
      const masterAlpha = fadeIn * fadeOut;
      const stormActive = isLooping || elapsed < totalDuration - 0.85;

      ctx.clearRect(0, 0, canvasW, canvasH);

      // 1. Subtle translucent frosted storm ground perimeter + icy mist
      ctx.save();
      const groundGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.1, centerX, centerY, radius);
      groundGrad.addColorStop(0, `rgba(186, 230, 253, ${0.14 * masterAlpha})`);
      groundGrad.addColorStop(0.65, `rgba(56, 189, 248, ${0.16 * masterAlpha})`);
      groundGrad.addColorStop(0.92, `rgba(14, 165, 233, ${0.24 * masterAlpha})`);
      groundGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Swirling icy edge ring
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.42 * masterAlpha})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -elapsed * 55;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 0.97, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Wind-driven diagonal sleet streaks falling into the zone
      ctx.save();
      ctx.lineCap = 'round';
      for (const s of sleet) {
        s.x -= s.speed * 0.28 * dt;
        s.y += s.speed * dt;
        const dx = s.x - centerX;
        const dy = s.y - centerY;
        if (s.y > centerY + radius || (dy > 0 && Math.hypot(dx, dy) > radius * 1.05)) {
          if (stormActive) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * radius * 0.95;
            s.x = centerX + Math.cos(a) * r + padTop * 0.28;
            s.y = centerY + Math.sin(a) * r - padTop * (0.4 + Math.random() * 0.6);
          }
        }
        ctx.strokeStyle = `rgba(224, 242, 254, ${s.alpha * masterAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.len * 0.28, s.y - s.len);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Heavy plunging hailstones + ground shatter impacts
      for (let i = 0; i < hailstones.length; i++) {
        const h = hailstones[i];
        if (h.delay > 0) {
          h.delay -= dt;
          continue;
        }

        if (!h.impacted) {
          h.progress += h.speed * dt;
          if (h.progress >= 1) {
            h.progress = 1;
            h.impacted = true;
            h.impactAge = 0;
          } else {
            // Accelerating fall curve (gravity)
            const t = h.progress * h.progress;
            const x = h.startX + (h.tx - h.startX) * t;
            const y = h.startY + (h.ty - h.startY) * t;

            // Ground target shadow shrinking & darkening as hailstone nears impact
            ctx.fillStyle = `rgba(15, 23, 42, ${0.32 * t * masterAlpha})`;
            ctx.beginPath();
            ctx.ellipse(h.tx, h.ty, h.size * (1.8 - t * 0.8), h.size * (1.0 - t * 0.4), 0, 0, Math.PI * 2);
            ctx.fill();

            // Bright icy motion-blur trail from above
            const tailT = Math.max(0, t - 0.22);
            const tailX = h.startX + (h.tx - h.startX) * tailT;
            const tailY = h.startY + (h.ty - h.startY) * tailT;
            const trailGrad = ctx.createLinearGradient(tailX, tailY, x, y);
            trailGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
            trailGrad.addColorStop(0.6, `rgba(125, 211, 252, ${0.55 * masterAlpha})`);
            trailGrad.addColorStop(1, `rgba(255, 255, 255, ${0.95 * masterAlpha})`);
            ctx.strokeStyle = trailGrad;
            ctx.lineWidth = h.size * 0.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(x, y);
            ctx.stroke();

            // Jagged gleaming hailstone chunk
            ctx.save();
            ctx.translate(x, y);
            ctx.fillStyle = `rgba(240, 249, 255, ${0.98 * masterAlpha})`;
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.9 * masterAlpha})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -h.size * 1.15);
            ctx.lineTo(h.size * 0.85, -h.size * 0.25);
            ctx.lineTo(h.size * 0.6, h.size * 0.95);
            ctx.lineTo(-h.size * 0.7, h.size * 0.75);
            ctx.lineTo(-h.size * 0.9, -h.size * 0.35);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // Ground impact shatter burst + expanding frost shock-ring + flying ice splinters
          h.impactAge += dt;
          const impactDur = 0.42;
          const u = h.impactAge / impactDur;
          if (u >= 1) {
            if (stormActive) {
              hailstones[i] = spawnHailstone(Math.random() * 0.18);
            }
          } else {
            const inv = 1 - u;
            // Bright white-cyan flash on impact
            if (u < 0.35) {
              const flashA = (1 - u / 0.35) * 0.85 * masterAlpha;
              const fg = ctx.createRadialGradient(h.tx, h.ty, 0, h.tx, h.ty, h.size * 3.4);
              fg.addColorStop(0, `rgba(255, 255, 255, ${flashA})`);
              fg.addColorStop(0.5, `rgba(125, 211, 252, ${flashA * 0.6})`);
              fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = fg;
              ctx.beginPath();
              ctx.arc(h.tx, h.ty, h.size * 3.4, 0, Math.PI * 2);
              ctx.fill();
            }

            // Expanding icy shock-ring on the ground
            ctx.strokeStyle = `rgba(186, 230, 253, ${0.75 * inv * masterAlpha})`;
            ctx.lineWidth = Math.max(1, 2.6 * inv);
            ctx.beginPath();
            ctx.arc(h.tx, h.ty, h.size * (0.9 + u * 4.2), 0, Math.PI * 2);
            ctx.stroke();

            // Flying ice splinters
            ctx.strokeStyle = `rgba(240, 249, 255, ${0.9 * inv * masterAlpha})`;
            ctx.lineWidth = 2;
            for (const sh of h.shards) {
              const sx = h.tx + sh.vx * u * 0.45;
              const sy = h.ty + sh.vy * u * 0.45 - Math.sin(u * Math.PI) * 14;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + Math.cos(sh.rot) * sh.len * inv, sy + Math.sin(sh.rot) * sh.len * inv);
              ctx.stroke();
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effect.id, effect.isPersistent, effect.loop, canvasW, canvasH, centerX, centerY, radius, padTop, onComplete]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        left: `${posX - centerX}px`,
        top: `${posY - centerY}px`,
        width: `${canvasW}px`,
        height: `${canvasH}px`,
        pointerEvents: 'none',
        mixBlendMode: 'screen'
      }}
    />
  );
});

function isHoldPersonEffect(effect: VttEffectInstance): boolean {
  const key = (effect.assetKey || '').toLowerCase();
  const name = (effect.name || '').toLowerCase();
  return (
    key === 'hold_person' ||
    key === 'hold_monster' ||
    name.includes('hold person') ||
    name.includes('hold monster')
  );
}

/**
 * 60 FPS Canvas Hold Person / Hold Monster:
 * - Contracting golden-violet arcane stasis sigil
 * - 4 interlocking glowing spectral binding chains snapping across the target
 * - Central glowing binding lock glyph + crackling stasis sparks
 * - Works as both a crisp burst (before badge handoff) and a persistent pulsing cage
 */
const HoldPersonChainsEffect: React.FC<{
  effect: VttEffectInstance;
  posX: number;
  posY: number;
  diameter: number;
  onComplete: (id: string) => void;
}> = React.memo(({ effect, posX, posY, diameter, onComplete }) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const completedRef = React.useRef(false);

  const canvasSize = Math.max(120, Math.round(diameter * 1.35));
  const center = canvasSize / 2;
  const radius = diameter * 0.48;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const renderSize = Math.min(canvasSize, 720);
    const scaleRatio = renderSize / canvasSize;
    canvas.width = Math.round(renderSize * dpr);
    canvas.height = Math.round(renderSize * dpr);
    ctx.setTransform(dpr * scaleRatio, 0, 0, dpr * scaleRatio, 0, 0);

    const isMonsterHold =
      (effect.assetKey || '').toLowerCase() === 'hold_monster' ||
      (effect.name || '').toLowerCase().includes('hold monster');
    const isLooping = Boolean(effect.isPersistent && effect.loop);
    const totalDuration = 2.8;
    const startTime = performance.now();
    let rafId = 0;

    // 4 heavy forged golden chains snapping inward from the 4 diagonal corners (6 for Hold Monster)
    const chainCornerAngles = isMonsterHold
      ? [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4, 0, Math.PI]
      : [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

    interface GoldenMote {
      angle: number;
      dist: number;
      driftSpeed: number;
      size: number;
      phase: number;
    }

    const motes: GoldenMote[] = Array.from({ length: 24 }, (_, i) => ({
      angle: (i / 24) * Math.PI * 2 + Math.random() * 0.25,
      dist: radius * (0.28 + Math.random() * 0.88),
      driftSpeed: 0.45 + Math.random() * 0.95,
      size: 1.8 + Math.random() * 2.8,
      phase: Math.random() * Math.PI * 2
    }));

    // Draws a single forged golden chain snapping inward from outer corner toward the central seal
    const drawDiagonalForgedChain = (
      cornerAngle: number,
      snapProgress: number,
      pulse: number,
      alpha: number
    ) => {
      if (snapProgress <= 0) return;
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(cornerAngle);

      // Ease-out snap inward from outer anchor (radius * 1.18) to inner seal (radius * 0.16)
      const eased = 1 - Math.pow(1 - Math.min(1, snapProgress), 3);
      const outerX = radius * 1.16;
      const innerTargetX = radius * 0.14;
      const currentTipX = outerX - (outerX - innerTargetX) * eased;
      const chainLen = Math.max(0, outerX - currentTipX);

      // Warm golden aura beneath forged chain
      const auraGrad = ctx.createLinearGradient(currentTipX, 0, outerX, 0);
      auraGrad.addColorStop(0, `rgba(255, 251, 235, ${0.72 * alpha * pulse})`);
      auraGrad.addColorStop(0.55, `rgba(245, 158, 11, ${0.46 * alpha})`);
      auraGrad.addColorStop(1, 'rgba(217, 119, 6, 0.08)');
      ctx.strokeStyle = auraGrad;
      ctx.lineWidth = Math.max(8, radius * 0.2);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(currentTipX, 0);
      ctx.lineTo(outerX, 0);
      ctx.stroke();

      // Heavy forged interlocking golden chain links
      const linkLen = Math.max(10, radius * 0.22);
      const linkHalfW = Math.max(3.6, radius * 0.082);
      const step = linkLen * 0.68;
      const count = Math.max(2, Math.floor(chainLen / step) + 1);

      for (let i = 0; i < count; i++) {
        const lx = outerX - i * step;
        if (lx < currentTipX - linkLen * 0.2) break;
        const isFlat = i % 2 === 0;
        const linkAlpha = alpha * (0.7 + 0.3 * (1 - i / Math.max(1, count)));

        ctx.save();
        ctx.translate(lx, 0);
        if (isFlat) {
          // Dark bronze bevel shadow for forged-metal weight
          ctx.strokeStyle = `rgba(120, 53, 15, ${0.88 * linkAlpha})`;
          ctx.lineWidth = Math.max(3.4, radius * 0.072);
          ctx.beginPath();
          ctx.ellipse(0, 0, linkLen * 0.46, linkHalfW, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Forged gold body
          ctx.strokeStyle = `rgba(245, 158, 11, ${0.98 * linkAlpha})`;
          ctx.lineWidth = Math.max(2.2, radius * 0.048);
          ctx.beginPath();
          ctx.ellipse(0, 0, linkLen * 0.46, linkHalfW, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Specular sunlit highlight
          ctx.strokeStyle = `rgba(254, 249, 195, ${0.92 * linkAlpha})`;
          ctx.lineWidth = Math.max(1.1, radius * 0.022);
          ctx.beginPath();
          ctx.ellipse(0, -linkHalfW * 0.12, linkLen * 0.38, linkHalfW * 0.78, 0, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          // Edge-on forged connector bar
          ctx.strokeStyle = `rgba(120, 53, 15, ${0.9 * linkAlpha})`;
          ctx.lineWidth = Math.max(4, radius * 0.082);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-linkLen * 0.32, 0);
          ctx.lineTo(linkLen * 0.32, 0);
          ctx.stroke();

          ctx.strokeStyle = `rgba(253, 224, 71, ${0.98 * linkAlpha})`;
          ctx.lineWidth = Math.max(2.2, radius * 0.046);
          ctx.beginPath();
          ctx.moveTo(-linkLen * 0.3, 0);
          ctx.lineTo(linkLen * 0.3, 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Outer golden anchor rivet on the celestial perimeter ring
      const anchorR = Math.max(3.5, radius * 0.068);
      ctx.fillStyle = `rgba(254, 243, 199, ${0.96 * alpha})`;
      ctx.strokeStyle = `rgba(180, 83, 9, ${0.95 * alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(outerX, 0, anchorR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      if (!isLooping && elapsed >= totalDuration) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete(effect.id);
        }
        return;
      }

      const fadeIn = Math.min(1, elapsed / 0.16);
      const fadeOut = isLooping ? 1 : Math.max(0, Math.min(1, (totalDuration - elapsed) / 0.55));
      const masterAlpha = fadeIn * fadeOut;
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 4.8);

      // Seal slam-in during first 0.36s
      const slamT = Math.min(1, elapsed / 0.36);
      const ringScale = 1.28 - 0.28 * (1 - Math.pow(1 - slamT, 3));

      ctx.clearRect(0, 0, canvasSize, canvasSize);

      // 1. Warm radiant golden sanctuary glow directly beneath the target
      const bgGrad = ctx.createRadialGradient(center, center, radius * 0.1, center, center, radius * 1.18);
      bgGrad.addColorStop(0, `rgba(254, 249, 195, ${0.26 * masterAlpha * pulse})`);
      bgGrad.addColorStop(0.5, `rgba(245, 158, 11, ${0.2 * masterAlpha * pulse})`);
      bgGrad.addColorStop(0.85, `rgba(217, 119, 6, ${0.14 * masterAlpha})`);
      bgGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(center, center, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // 2. Pulsing Celestial Seal Glyph beneath the target
      ctx.save();
      ctx.translate(center, center);
      ctx.scale(ringScale, ringScale);

      // Outer celestial ring (slow clockwise rotation)
      ctx.save();
      ctx.rotate(elapsed * 0.35);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.88 * masterAlpha * pulse})`;
      ctx.lineWidth = Math.max(2.2, radius * 0.044);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.04, 0, Math.PI * 2);
      ctx.stroke();

      // Sacred dashed halo ring
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.72 * masterAlpha})`;
      ctx.lineWidth = Math.max(1.4, radius * 0.026);
      ctx.setLineDash([10, 6, 3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 8-pointed celestial sun-star glyph inscribed inside the seal
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.52 * masterAlpha * pulse})`;
      ctx.lineWidth = Math.max(1.3, radius * 0.024);
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        const offset = pass * (Math.PI / 4);
        for (let i = 0; i <= 4; i++) {
          const a = offset + (i / 4) * Math.PI * 2;
          const px = Math.cos(a) * radius * 0.88;
          const py = Math.sin(a) * radius * 0.88;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Inner counter-rotating radiant ring
      ctx.save();
      ctx.rotate(-elapsed * 0.55);
      ctx.strokeStyle = `rgba(254, 243, 199, ${0.75 * masterAlpha * pulse})`;
      ctx.lineWidth = Math.max(1.6, radius * 0.03);
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();

      // 3. Heavy forged golden chains snapping inward from the four diagonal corners
      chainCornerAngles.forEach((angle, idx) => {
        const delay = 0.04 + idx * 0.055;
        const cProg = Math.max(0, Math.min(1, (elapsed - delay) / 0.26));
        drawDiagonalForgedChain(angle, cProg, pulse, masterAlpha);
      });

      // 4. Crisp metallic chain-lock flash burst when the 4 chains slam shut (0.30s–0.78s)
      if (elapsed >= 0.3 && elapsed <= 0.78) {
        const burstU = (elapsed - 0.3) / 0.48;
        const inv = 1 - burstU;

        // Expanding radiant gold shockwave ring
        ctx.strokeStyle = `rgba(255, 251, 235, ${0.95 * inv * masterAlpha})`;
        ctx.lineWidth = Math.max(1.6, 4.5 * inv);
        ctx.beginPath();
        ctx.arc(center, center, radius * (0.18 + burstU * 1.18), 0, Math.PI * 2);
        ctx.stroke();

        // Crisp 4-point metallic cross-flare at the lock point
        ctx.save();
        ctx.translate(center, center);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.92 * inv * masterAlpha})`;
        ctx.lineWidth = Math.max(1.5, 3.2 * inv);
        ctx.lineCap = 'round';
        const rayLen = radius * (0.32 + 0.55 * Math.sin(burstU * Math.PI));
        for (let r = 0; r < 4; r++) {
          const a = (r * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * rayLen, Math.sin(a) * rayLen);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Central radiant golden lock medallion where the 4 chains bind
      if (elapsed > 0.28) {
        const lockAlpha = Math.min(1, (elapsed - 0.28) / 0.18) * masterAlpha;
        const lockR = Math.max(8, radius * 0.19);
        const lockGrad = ctx.createRadialGradient(center, center, 0, center, center, lockR * 2.1);
        lockGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * lockAlpha})`);
        lockGrad.addColorStop(0.4, `rgba(253, 224, 71, ${0.88 * lockAlpha * pulse})`);
        lockGrad.addColorStop(0.75, `rgba(245, 158, 11, ${0.42 * lockAlpha})`);
        lockGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = lockGrad;
        ctx.beginPath();
        ctx.arc(center, center, lockR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Forged golden lock ring + inner diamond seal
        ctx.save();
        ctx.translate(center, center);
        ctx.strokeStyle = `rgba(254, 243, 199, ${0.96 * lockAlpha})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, lockR * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.95 * lockAlpha})`;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-lockR * 0.44, -lockR * 0.44, lockR * 0.88, lockR * 0.88);
        ctx.restore();
      }

      // 6. Floating golden radiant motes
      for (const m of motes) {
        const a = m.angle + elapsed * m.driftSpeed * 0.35;
        const r = m.dist * (0.9 + 0.1 * Math.sin(elapsed * 2.6 + m.phase));
        const mx = center + Math.cos(a) * r;
        const my = center + Math.sin(a) * r - ((elapsed * 12 * m.driftSpeed) % (radius * 0.32));
        const shimmer = 0.3 + 0.7 * Math.max(0, Math.sin(elapsed * 5.5 + m.phase));
        ctx.fillStyle =
          m.phase > Math.PI
            ? `rgba(255, 251, 235, ${shimmer * masterAlpha})`
            : `rgba(253, 224, 71, ${shimmer * masterAlpha})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.size * (0.65 + 0.35 * shimmer), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effect.id, effect.assetKey, effect.name, effect.isPersistent, effect.loop, canvasSize, center, radius, onComplete]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        left: `${posX - center}px`,
        top: `${posY - center}px`,
        width: `${canvasSize}px`,
        height: `${canvasSize}px`,
        pointerEvents: 'none',
        mixBlendMode: 'screen'
      }}
    />
  );
});

function getAuraVisualMeta(nameOrKey?: string) {
  const n = (nameOrKey || '').toLowerCase();

  // Only draw a boundary circle on the specific auras explicitly requested:
  // Aura of Protection -> White boundary circle
  if (n.includes('aura of protection') || n === 'aura_of_protection') {
    return { isCircleAura: true, borderColor: '#ffffff', glowColor: 'rgba(255, 255, 255, 0.4)', opacity: 0.35 };
  }
  // Aura of Courage -> Red boundary circle
  if (n.includes('aura of courage') || n === 'aura_of_courage') {
    return { isCircleAura: true, borderColor: '#ef4444', glowColor: 'rgba(239, 68, 68, 0.4)', opacity: 0.35 };
  }
  // Antilife Shell -> Blue boundary circle
  if (n.includes('antilife') || n.includes('anti-life') || n === 'antilife_shell') {
    return { isCircleAura: true, borderColor: '#3b82f6', glowColor: 'rgba(59, 130, 246, 0.5)', opacity: 0.8 };
  }
  // Fog Cloud -> 20% reduced opacity (0.8) so tokens and terrain remain slightly visible underneath
  if (n.includes('fog cloud') || n === 'fog_cloud') {
    return { isCircleAura: false, borderColor: '', glowColor: '', opacity: 0.8 };
  }

  // All other animations (Misty Step, Toll the Dead, Sacred Flame, Healing Word, Mass Healing Word,
  // Cure Wounds, Amulet of the Drunkard, Spirit Guardians, Bless, Sanctuary, etc.) do NOT draw a boundary circle
  return { isCircleAura: false, borderColor: '', glowColor: '', opacity: 1.0 };
}

export const DomEffectOverlay: React.FC<DomEffectOverlayProps> = React.memo(({
  effects,
  setEffects,
  stagePos,
  stageScale,
  gridSize,
  tokens,
  combatants,
  activeEquippedAsset,
  aimOrigin,
  aimCurrent,
  onEffectComplete,
  onDispelEffect,
  onInspectEffect,
  onClearTokenAura,
  onRemoveTokenBubble,
  isDM = false
}) => {
  // Lifetime expiration timer for non-persistent single-shot blasts (e.g. 5s fallback)
  useEffect(() => {
    if (!setEffects || effects.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const expired = effects.filter(e => !e.isPersistent && !e.loop && e.durationMs && (now - e.castTime > e.durationMs));
      if (expired.length > 0) {
        setEffects(prev => prev.filter(e => !expired.some(x => x.id === e.id)));
        expired.forEach(e => onEffectComplete?.(e.id));
      }
    }, 500);

    return () => clearInterval(interval);
  }, [effects, setEffects, onEffectComplete]);

  const handleEnded = useCallback((effect: VttEffectInstance) => {
    if (effect.isPersistent || effect.loop) return;

    // Check if projectile has an impact explosion burst
    if (effect.paradigm === 'projectile' || effect.paradigm === 'ray') {
      if (effect.trajectory?.burstOnImpact && effect.trajectory.burstVideoUrl && effect.trajectory.burstVideoUrl !== effect.videoUrl && setEffects) {
        const burstEffect: VttEffectInstance = {
          id: `eff_burst_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: `${effect.name} Impact`,
          label: `${effect.name} Impact`,
          assetKey: effect.assetKey,
          videoUrl: effect.trajectory.burstVideoUrl,
          thumbUrl: effect.thumbUrl,
          paradigm: 'point',
          x: effect.targetX ?? effect.x,
          y: effect.targetY ?? effect.y,
          sizeFt: effect.sizeFt,
          rotation: 0,
          opacity: 1.0,
          blendMode: effect.blendMode,
          isPersistent: false,
          loop: false,
          castTime: Date.now(),
          durationMs: 3500,
          soundKey: effect.trajectory.burstSoundKey || effect.soundKey,
          color: effect.color
        };
        setEffects(prev => [...prev.filter(e => e.id !== effect.id), burstEffect]);
        if (burstEffect.soundKey) {
          soundCatalog.play(burstEffect.soundKey);
        }
        return;
      }
    }

    // Cleanly remove completed effect
    if (setEffects) {
      setEffects(prev => prev.filter(e => e.id !== effect.id));
    }
    onEffectComplete?.(effect.id);
  }, [setEffects, onEffectComplete]);

  const hasEffects = Boolean(effects && effects.length > 0);
  const hasAimPreview = Boolean(activeEquippedAsset && aimCurrent);

  // Pre-warm equipped spell WebMs into RAM (blob: URL) while the player is aiming
  // so casting has 0ms network latency and instant local memory decode.
  useEffect(() => {
    if (!activeEquippedAsset) return;
    const urls = [
      activeEquippedAsset.webm,
      activeEquippedAsset.departureWebm,
      activeEquippedAsset.arrivalWebm,
      activeEquippedAsset.projectileWebm,
      activeEquippedAsset.burstWebm
    ].filter(Boolean) as string[];
    urls.forEach(u => {
      videoCacheManager.warmBlobUrl(u);
    });
  }, [activeEquippedAsset]);

  // Pre-filter tokens into active buckets so 95% of plain monster tokens are skipped in O(1)
  const { haloTokens, auraTokens, conditionTokensWithList } = useMemo(() => {
    const halos: any[] = [];
    const auras: any[] = [];
    const conds: Array<{ token: any; conditions: string[] }> = [];

    if (tokens && tokens.length > 0) {
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (!t) continue;
        if (t.haloActive) {
          halos.push(t);
        }
        if ((Array.isArray(t.auras) && t.auras.length > 0) || (t.auraRadius && t.auraRadius > 0)) {
          auras.push(t);
        }
        const tConds = Array.isArray(t.conditions) && t.conditions.length > 0 ? t.conditions : null;
        let matchedCombConds: string[] | null = null;
        if (combatants && combatants.length > 0) {
          const matched = combatants.find((c: any) =>
            c.id === t.id ||
            c.tokenId === t.id ||
            (c.name && t.name && c.name.toLowerCase().trim() === t.name.toLowerCase().trim())
          );
          if (Array.isArray(matched?.conditions) && matched.conditions.length > 0) {
            matchedCombConds = matched.conditions;
          }
        }
        if (tConds || matchedCombConds) {
          const set = new Set<string>();
          tConds?.forEach((c: string) => { if (c) set.add(c); });
          matchedCombConds?.forEach((c: string) => { if (c) set.add(c); });
          if (set.size > 0) {
            conds.push({ token: t, conditions: Array.from(set) });
          }
        }
      }
    }
    return { haloTokens: halos, auraTokens: auras, conditionTokensWithList: conds };
  }, [tokens, combatants]);

  const hasActiveTokenDomFx = haloTokens.length > 0 || auraTokens.length > 0 || conditionTokensWithList.length > 0;

  if (!hasEffects && !hasAimPreview && !hasActiveTokenDomFx) return null;

  return (
    <div
      id="mistwalker-dom-effects-overlay-viewport"
      className="absolute inset-0 pointer-events-none overflow-hidden select-none z-[35]"
      style={{ isolation: 'isolate' }}
    >
      <div
        id="mistwalker-dom-effects-overlay-world"
        className="absolute top-0 left-0 pointer-events-none"
        style={{
          transform: `translate3d(${stagePos.x}px, ${stagePos.y}px, 0) scale(${stageScale})`,
          transformOrigin: '0 0',
          willChange: 'transform'
        }}
      >
        {/* 0. Glowing Halos above token heads (toggled per token via token menu) */}
        {haloTokens.map((token) => {
          const tokenWidth = gridSize * (token.size || 1);
          const haloW = tokenWidth * 0.62;
          const haloH = tokenWidth * 0.2;
          const centerX = (token.x ?? 0) + tokenWidth / 2;
          const topY = (token.y ?? 0) - haloH * 0.15;
          return (
            <div
              key={`halo-${token.id}`}
              className="animate-token-halo"
              style={{
                position: 'absolute',
                left: `${centerX}px`,
                top: `${topY}px`,
                width: `${haloW}px`,
                height: `${haloH}px`,
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                border: `${Math.max(2, tokenWidth * 0.045)}px solid rgba(253, 230, 138, 0.95)`,
                background: 'radial-gradient(ellipse at center, rgba(254, 243, 199, 0.25) 0%, rgba(251, 191, 36, 0.08) 70%, transparent 100%)',
                boxShadow: '0 0 14px 4px rgba(251, 191, 36, 0.75), 0 0 34px 10px rgba(253, 224, 71, 0.4), inset 0 0 10px 2px rgba(254, 240, 138, 0.7)',
                pointerEvents: 'none'
              }}
            />
          );
        })}

        {/* 1. Animated Token Auras (Looping JB2A runes, spirit guardians, cold auras, nature swirls) */}
        {auraTokens.map((token) => {
          const tokenSize = token.size || 1;
          const tokenWidth = gridSize * tokenSize;
          const tokenRadius = tokenWidth / 2;
          const centerX = (token.x ?? 0) + tokenRadius;
          const centerY = (token.y ?? 0) + tokenRadius;

          const auras: any[] = [];
          if (Array.isArray(token.auras) && token.auras.length > 0) {
            auras.push(...token.auras);
          } else if (token.auraRadius && token.auraRadius > 0) {
            auras.push({
              radius: token.auraRadius,
              color: token.auraColor,
              opacity: token.auraOpacity,
              name: token.auraName,
              videoUrl: token.videoUrl || (token as any).auraVideoUrl
            });
          }

          if (auras.length === 0) return null;

          // Avoid duplicating the video if an active HUD-cast effect for the same aura is already attached to this token
          const attachedEffectsOnToken = effects.filter(
            e => (e.isPersistent || e.loop) && resolveAttachedToken(e, tokens, gridSize)?.id === token.id
          );

          return auras.map((aura, idx) => {
            const auraFt = aura.radius || 10;
            const auraName = (aura.name || '').toLowerCase();
            const auraVideo = aura.videoUrl || getAuraVideoUrl(aura.name, aura.color);
            if (!auraVideo) return null;

            const alreadyRenderedByEffect = attachedEffectsOnToken.some(
              e => e.videoUrl === auraVideo ||
                   (auraName && (e.name.toLowerCase().includes(auraName) || auraName.includes(e.name.toLowerCase())))
            );
            if (alreadyRenderedByEffect) return null;

            const auraPixelRadius = tokenRadius + (auraFt / 5) * gridSize;
            const auraDiameter = auraPixelRadius * 2;
            const meta = getAuraVisualMeta(aura.name, aura.color);
            const auraOpacity = typeof aura.opacity === 'number' ? aura.opacity : meta.opacity;

            return (
              <div
                key={`aura-${token.id}-${idx}-${auraVideo}`}
                style={{
                  position: 'absolute',
                  left: `${centerX}px`,
                  top: `${centerY}px`,
                  width: `${auraDiameter}px`,
                  height: `${auraDiameter}px`,
                  transform: 'translate(-50%, -50%) translateZ(0)',
                  borderRadius: '50%',
                  border: meta.isCircleAura ? `2px solid ${meta.borderColor}` : undefined,
                  boxShadow: meta.isCircleAura ? `0 0 12px 2px ${meta.glowColor}, inset 0 0 8px 1px ${meta.glowColor}` : undefined,
                  pointerEvents: 'none',
                  overflow: 'hidden'
                }}
              >
                <video
                  src={auraVideo}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement)}
                  onError={(e) => console.warn('Aura video load failed:', auraVideo, e)}
                  style={{
                    width: '100%',
                    height: '100%',
                    maxWidth: 'none',
                    maxHeight: 'none',
                    objectFit: 'cover',
                    opacity: auraOpacity,
                    pointerEvents: 'none'
                  }}
                />
              </div>
            );
          });
        })}

        {/* 2. Active In-World Visual Effects (Hardware-accelerated native transparent WebMs) */}
        {effects.map((effect) => {
          const sizeFt = effect.sizeFt || 20;

          // A. Ranged Projectile / Trajectory Beam (.stretchTo paradigm)
          if (effect.paradigm === 'projectile' || effect.paradigm === 'ray') {
            const startX = effect.originX ?? effect.x;
            const startY = effect.originY ?? effect.y;
            const targetX = effect.targetX ?? effect.x;
            const targetY = effect.targetY ?? effect.y;
            const dx = targetX - startX;
            const dy = targetY - startY;
            const distance = Math.max(10, Math.hypot(dx, dy));
            const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
            const beamWidth = /_05ft_|_600x400/i.test(effect.videoUrl || '') ? Math.max(gridSize * 1.6, distance) * 3 : /_30ft_|_1600x400/i.test(effect.videoUrl || '') ? Math.max(gridSize * 1.6, distance) * (1600 / 1200) : Math.max(gridSize * 1.6, distance) * 1.25;
            const beamHeight = /_05ft_|_600x400/i.test(effect.videoUrl || '') ? Math.max(gridSize * 2.8, Math.min(gridSize * 4.8, Math.max(gridSize * 1.6, distance) * 1.15)) : Math.max(gridSize * 2.4, Math.min(gridSize * 4.2, Math.max(gridSize * 1.6, distance) * 0.45));
            const projAnchorX = /_05ft_|_600x400/i.test(effect.videoUrl || '') ? '33.333%' : /_30ft_|_1600x400/i.test(effect.videoUrl || '') ? '12.5%' : '10%';

            return (
              <video
                key={effect.id}
                src={effect.videoUrl}
                autoPlay
                muted
                playsInline
                preload="auto"
                onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement, effect)}
                onError={(e) => console.warn('Effect video load failed:', effect.videoUrl, e)}
                onEnded={() => handleEnded(effect)}
                style={{
                  position: 'absolute',
                  left: `${startX}px`,
                  top: `${startY}px`,
                  width: `${beamWidth}px`,
                  height: `${beamHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${beamWidth}px`,
                  minHeight: `${beamHeight}px`,
                  transform: `translate(-${projAnchorX}, -50%) rotate(${angleDeg}deg) translateZ(0)`,
                  transformOrigin: `${projAnchorX} 50%`,
                  objectFit: 'fill',
                  opacity: effect.opacity ?? 1.0,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          // B. Cone Spells (Burning Hands, Cone of Cold)
          if (effect.paradigm === 'cone') {
            const isMeleeSwing = Boolean(effect.assetKey?.startsWith('attack_') || effect.assetKey === 'flurry_of_blows' || /Melee|Unarmed_Attacks|Claws/i.test(effect.videoUrl || ''));
            const coneLength = isMeleeSwing ? Math.max(gridSize * 3.6, (sizeFt / 5) * gridSize) : Math.max(gridSize * 3.2, (sizeFt / 5) * gridSize * 1.35);
            const coneAnchorX = isMeleeSwing ? '35%' : '15%';
            const coneSpread = isMeleeSwing ? coneLength * 0.75 : coneLength;
            return (
              <video
                key={effect.id}
                src={effect.videoUrl}
                autoPlay
                muted
                playsInline
                preload="auto"
                loop={Boolean(effect.loop || effect.isPersistent)}
                onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement, effect)}
                onError={(e) => console.warn('Effect video load failed:', effect.videoUrl, e)}
                onEnded={() => handleEnded(effect)}
                style={{
                  position: 'absolute',
                  left: `${effect.x}px`,
                  top: `${effect.y}px`,
                  width: `${coneLength}px`,
                  height: `${coneSpread}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${coneLength}px`,
                  minHeight: `${coneSpread}px`,
                  transform: `translate(-${coneAnchorX}, -50%) rotate(${effect.rotation || 0}deg) translateZ(0)`,
                  transformOrigin: `${coneAnchorX} 50%`,
                  objectFit: 'fill',
                  opacity: effect.opacity ?? 1.0,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          // C. Line Spells (Lightning Bolt, Sunbeam)
          if (effect.paradigm === 'line') {
            const lineLength = Math.max(gridSize * 4, (sizeFt / 5) * gridSize);
            const beamHeight = Math.max(gridSize * 2.2, lineLength * 0.22);
            const isSunbeam = effect.assetKey === 'sunbeam' || effect.name?.toLowerCase().includes('sunbeam');
            const isLightningBolt = effect.assetKey === 'lightning_bolt' || effect.name?.toLowerCase().includes('lightning bolt');
            const beamFilter = isSunbeam
              ? 'hue-rotate(-150deg) saturate(2.4) brightness(1.6)'
              : undefined;
            return (
              <video
                key={effect.id}
                src={videoCacheManager.getCachedBlobUrl(effect.videoUrl)}
                autoPlay
                muted
                playsInline
                preload="auto"
                loop={Boolean(effect.loop || effect.isPersistent)}
                onLoadedMetadata={(e) => {
                  const vid = e.target as HTMLVideoElement;
                  // LightningBolt_01 WebM has a pre-flash (0.1-0.4s) + main bolt (0.7-1.1s);
                  // start directly at the single decisive bolt strike so it only casts once.
                  if (isLightningBolt && !vid.dataset.trimmedStart) {
                    vid.dataset.trimmedStart = '1';
                    try {
                      vid.currentTime = 0.62;
                    } catch {
                      // ignore
                    }
                  }
                  applySnappyPlayback(vid, effect);
                }}
                onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement, effect)}
                onTimeUpdate={isLightningBolt ? (e) => {
                  const vid = e.target as HTMLVideoElement;
                  if (vid.currentTime >= 1.45 && !vid.dataset.endedOnce) {
                    vid.dataset.endedOnce = '1';
                    vid.pause();
                    handleEnded(effect);
                  }
                } : undefined}
                onError={(e) => console.warn('Effect video load failed:', effect.videoUrl, e)}
                onEnded={() => handleEnded(effect)}
                style={{
                  position: 'absolute',
                  left: `${effect.x}px`,
                  top: `${effect.y}px`,
                  width: `${lineLength}px`,
                  height: `${beamHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${lineLength}px`,
                  minHeight: `${beamHeight}px`,
                  transform: `translate(-10%, -50%) rotate(${effect.rotation || 0}deg) translateZ(0)`,
                  transformOrigin: '10% 50%',
                  objectFit: 'fill',
                  opacity: effect.opacity ?? 1.0,
                  filter: beamFilter,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          // D. Point / Sphere / Circle / Aura (Fireball, Darkness, Fog Cloud, Web, Spirit Guardians, Shield of Faith, Sanctuary)
          const attachedToken = resolveAttachedToken(effect, tokens, gridSize);
          const attachedTokenSize = attachedToken ? (attachedToken.size || 1) : 1;
          const attachedTokenRadius = (attachedTokenSize * gridSize) / 2;
          const posX = attachedToken ? (attachedToken.x ?? 0) + attachedTokenRadius : effect.x;
          const posY = attachedToken ? (attachedToken.y ?? 0) + attachedTokenRadius : effect.y;
          const rawSizeFt = effect.sizeFt || 5;
          const pixelDiameter = attachedToken
            ? (attachedTokenRadius + (rawSizeFt / 5) * gridSize) * 2
            : Math.max(gridSize * 1.5, ((rawSizeFt * 2) / 5) * gridSize);

          // Compositor-thread GPU Druid Wild Shape Transformation FX (0ms startup, works in all views)
          if (isWildShapeGpuEffect(effect)) {
            return (
              <WildShapeGpuEffect
                key={effect.id}
                effect={effect}
                posX={posX}
                posY={posY}
                diameter={pixelDiameter}
                onComplete={handleEnded}
              />
            );
          }

          // Compositor-thread GPU Misty Step / Rapid Arcane Blink FX (0ms startup, 0% CPU video decode)
          if (isRapidGpuBlinkEffect(effect)) {
            return (
              <MistyStepGpuEffect
                key={effect.id}
                effect={effect}
                posX={posX}
                posY={posY}
                diameter={pixelDiameter}
                onComplete={handleEnded}
              />
            );
          }

          // 60 FPS Canvas Ice Storm / Sleet Storm: pounding hailstones plunging from above with icy impact bursts
          if (isIceStormHailEffect(effect)) {
            return (
              <IceStormHailEffect
                key={effect.id}
                effect={effect}
                posX={posX}
                posY={posY}
                diameter={pixelDiameter}
                onComplete={handleEnded}
              />
            );
          }

          // 60 FPS Canvas Hold Person / Hold Monster: interlocking golden-violet spectral binding chains & stasis cage
          if (isHoldPersonEffect(effect)) {
            return (
              <HoldPersonChainsEffect
                key={effect.id}
                effect={effect}
                posX={posX}
                posY={posY}
                diameter={pixelDiameter}
                onComplete={handleEnded}
              />
            );
          }

          const meta = getAuraVisualMeta(effect.name || effect.assetKey);
          const isAura = effect.paradigm === 'aura' || Boolean(attachedToken) || meta.isCircleAura;
          const finalOpacity = (effect.opacity !== undefined && effect.opacity !== 1.0) ? effect.opacity : meta.opacity;

          return (
            <div
              key={effect.id}
              style={{
                position: 'absolute',
                left: `${posX}px`,
                top: `${posY}px`,
                width: `${pixelDiameter}px`,
                height: `${pixelDiameter}px`,
                transform: `translate(-50%, -50%) rotate(${effect.rotation || 0}deg) translateZ(0)`,
                transformOrigin: '50% 50%',
                borderRadius: meta.isCircleAura ? '50%' : undefined,
                border: meta.isCircleAura ? `2px solid ${meta.borderColor}` : undefined,
                boxShadow: meta.isCircleAura ? `0 0 12px 2px ${meta.glowColor}, inset 0 0 8px 1px ${meta.glowColor}` : undefined,
                pointerEvents: 'none',
                overflow: meta.isCircleAura ? 'hidden' : undefined
              }}
            >
              <EffectVideoNode
                effect={effect}
                isAura={isAura}
                finalOpacity={finalOpacity}
                onEnded={handleEnded}
              />
            </div>
          );
        })}

        {/* 2b. Direct On-Map Clickable Title & Dispel Pins for Persistent / Looping Spell Animations (or ANY active effect when DM) */}
        {effects.map((effect) => {
          if (!onDispelEffect && !onInspectEffect) return null;
          // DM can always dispel any effect on the board; players see dispel pins for persistent/looping effects
          if (!isDM && !effect.isPersistent && !effect.loop) return null;

          const attachedToken = resolveAttachedToken(effect, tokens, gridSize);
          const attachedTokenSize = attachedToken ? (attachedToken.size || 1) : 1;
          const attachedTokenRadius = (attachedTokenSize * gridSize) / 2;

          const posX = attachedToken ? (attachedToken.x ?? 0) + attachedTokenRadius : effect.x;
          const posY = attachedToken ? (attachedToken.y ?? 0) + attachedTokenRadius : effect.y;

          const radiusPx = attachedToken
            ? attachedTokenRadius + 12
            : (effect.sizeFt / 5) * gridSize;

          // Vertically stack dispel badges when multiple auras/spells are attached to the same token or position
          const matchingEffects = effects.filter(e => {
            if (!isDM && !e.isPersistent && !e.loop) return false;
            const otherAttached = resolveAttachedToken(e, tokens, gridSize);
            if (attachedToken && otherAttached) {
              return otherAttached.id === attachedToken.id;
            }
            return !attachedToken && !otherAttached && Math.hypot((e.x ?? 0) - (effect.x ?? 0), (e.y ?? 0) - (effect.y ?? 0)) < 15;
          });
          const stackIdx = matchingEffects.findIndex(e => e.id === effect.id);
          const stackOffset = stackIdx > 0 ? stackIdx * 28 : 0;

          const topY = posY - radiusPx - 6 - stackOffset;

          return (
            <div
              key={`dispel-${effect.id}`}
              className="absolute pointer-events-auto group/dispel z-[40]"
              style={{
                left: `${posX}px`,
                top: `${topY}px`,
                transform: 'translate(-50%, -100%)',
              }}
            >
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/95 hover:bg-zinc-900 border border-purple-500/50 hover:border-purple-400 shadow-lg transition-colors select-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectEffect?.(effect);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onInspectEffect?.(effect);
                  }}
                  className="flex items-center gap-1.5 px-1 py-0.5 rounded-full text-purple-200 hover:text-amber-300 transition-colors cursor-pointer group/title"
                  title={`Click to open ${effect.name} description & roll dice`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 group-hover/title:bg-amber-400 animate-pulse shrink-0" />
                  <span className="text-[10px] font-mono font-bold truncate max-w-[140px] group-hover/title:underline underline-offset-2">
                    {effect.name}
                  </span>
                  {effect.castAtLevel && effect.castAtLevel > (effect.baseLevel ?? 0) && (
                    <span className="px-1 py-0.1 rounded bg-fuchsia-950/90 border border-fuchsia-400/60 text-[8px] font-mono font-bold text-fuchsia-200 shrink-0">
                      Lvl {effect.castAtLevel}
                    </span>
                  )}
                </button>
                {onDispelEffect && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDispelEffect(effect.id);
                    }}
                    className="p-0.5 rounded-full hover:bg-red-500/30 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    title={isDM ? `DM Dispel / Remove ${effect.name}` : `Dispel ${effect.name} (Keep other active animations)`}
                    aria-label={`Dispel ${effect.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* 2c. Direct On-Map Clickable Title Pins for Token-Equipped Auras (token.auraRadius / token.auras) */}
        {auraTokens.map((token) => {
          if (!onInspectEffect && !onClearTokenAura) return null;

          const auras: any[] = [];
          if (Array.isArray(token.auras) && token.auras.length > 0) {
            auras.push(...token.auras);
          } else if (token.auraRadius && token.auraRadius > 0) {
            auras.push({
              radius: token.auraRadius,
              color: token.auraColor,
              opacity: token.auraOpacity,
              name: token.auraName || 'Magical Aura',
              videoUrl: token.videoUrl || (token as any).auraVideoUrl
            });
          }

          if (auras.length === 0) return null;

          const tokenSize = token.size || 1;
          const tokenRadius = (tokenSize * gridSize) / 2;
          const posX = (token.x ?? 0) + tokenRadius;
          const posY = (token.y ?? 0) + tokenRadius;
          const radiusPx = tokenRadius + 12;

          // Count how many persistent effects are already stacked above this token so we don't overlap
          const attachedEffectsOnToken = effects.filter(
            e => (e.isPersistent || e.loop) && resolveAttachedToken(e, tokens, gridSize)?.id === token.id
          );

          return auras.map((aura, idx) => {
            const auraName = aura.name || 'Magical Aura';
            // Skip if an attached effect with the same name is already displaying a pill for this token
            const alreadyShownByEffect = attachedEffectsOnToken.some(
              e => e.name.toLowerCase().includes(auraName.toLowerCase()) || auraName.toLowerCase().includes(e.name.toLowerCase())
            );
            if (alreadyShownByEffect) return null;

            const stackOffset = (attachedEffectsOnToken.length + idx) * 28;
            const topY = posY - radiusPx - 6 - stackOffset;
            const syntheticEffect: VttEffectInstance = {
              id: `token_aura_${token.id}_${idx}`,
              name: auraName,
              label: auraName,
              assetKey: auraName.toLowerCase().replace(/\s+/g, '_'),
              videoUrl: aura.videoUrl || '',
              paradigm: 'aura',
              x: posX,
              y: posY,
              attachedTokenId: token.id,
              sizeFt: aura.radius || 10,
              rotation: 0,
              opacity: aura.opacity ?? 0.4,
              blendMode: 'screen',
              isPersistent: true,
              loop: true,
              castTime: Date.now(),
              casterName: token.name
            };

            return (
              <div
                key={`token-aura-pill-${token.id}-${idx}`}
                className="absolute pointer-events-auto group/dispel z-[40]"
                style={{
                  left: `${posX}px`,
                  top: `${topY}px`,
                  transform: 'translate(-50%, -100%)',
                }}
              >
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/95 hover:bg-zinc-900 border border-indigo-500/50 hover:border-indigo-400 shadow-lg transition-colors select-none">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectEffect?.(syntheticEffect);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onInspectEffect?.(syntheticEffect);
                    }}
                    className="flex items-center gap-1.5 px-1 py-0.5 rounded-full text-indigo-200 hover:text-amber-300 transition-colors cursor-pointer group/title"
                    title={`Click to open ${auraName} description & roll dice`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 group-hover/title:bg-amber-400 animate-pulse shrink-0" />
                    <span className="text-[10px] font-mono font-bold truncate max-w-[140px] group-hover/title:underline underline-offset-2">
                      {auraName}
                    </span>
                  </button>
                  {onClearTokenAura && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearTokenAura(token.id, auraName);
                      }}
                      className="p-0.5 rounded-full hover:bg-red-500/30 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                      title={isDM ? `DM Remove ${auraName}` : `Remove ${auraName}`}
                      aria-label={`Remove ${auraName}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          });
        })}

        {/* 2c. Token Status & Lasting Debuff Badges are cleanly rendered in Konva with clear crisp icons */}

        {/* 3. Animated Token Condition Overlays (Dizzy stars, poison clouds, charm hearts, fear, ice, fire, skulls) */}
        {conditionTokensWithList.map(({ token, conditions }) => {
          const tokenSize = token.size || 1;
          const tokenWidth = gridSize * tokenSize;
          const tokenRadius = tokenWidth / 2;
          const centerX = (token.x ?? 0) + tokenRadius;
          const centerY = (token.y ?? 0) + tokenRadius;

          return conditions.map((conditionName) => {
            const fx = getConditionFx(conditionName);
            if (!fx) return null;

            const condDiameter = tokenWidth * (fx.sizeMultiplier || 1.25);
            const offsetY = tokenWidth * (fx.yOffset || 0);

            return (
              <video
                key={`cond-${token.id}-${fx.condition}`}
                src={fx.videoUrl}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onLoadedData={(e) => applySnappyPlayback(e.target as HTMLVideoElement)}
                onError={(e) => console.warn('Condition video load failed:', fx.videoUrl, e)}
                style={{
                  position: 'absolute',
                  left: `${centerX}px`,
                  top: `${centerY + offsetY}px`,
                  width: `${condDiameter}px`,
                  height: `${condDiameter}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${condDiameter}px`,
                  minHeight: `${condDiameter}px`,
                  transform: 'translate(-50%, -50%) translateZ(0)',
                  transformOrigin: '50% 50%',
                  objectFit: 'contain',
                  opacity: fx.opacity ?? 0.9,
                  pointerEvents: 'none'
                }}
              />
            );
          });
        })}

        {/* 4. Live Animated Targeting Preview (Follows mouse cursor while aiming spells) */}
        {hasAimPreview && activeEquippedAsset && aimCurrent && (activeEquippedAsset.isPersistent || activeEquippedAsset.paradigm === 'aura') && (() => {
          const previewSize = activeEquippedAsset.defaultSizeFt || 20;

          // A. Point / Sphere / Aura preview
          if (activeEquippedAsset.paradigm === 'point' || activeEquippedAsset.shape === 'circle' || activeEquippedAsset.paradigm === 'aura') {
            const isAuraAsset = Boolean(
              activeEquippedAsset.paradigm === 'aura' ||
              activeEquippedAsset.shape === 'aura' ||
              activeEquippedAsset.targetType === 'aura' ||
              activeEquippedAsset.targetType === 'self' ||
              AURA_OR_TOKEN_BUFF_KEYWORDS.some(k => activeEquippedAsset.name.toLowerCase().includes(k))
            );
            const isSelfOrCasterAura = Boolean(
              activeEquippedAsset.targetType === 'aura' ||
              activeEquippedAsset.targetType === 'self' ||
              ['spirit_guardians', 'aura_of_vitality', 'aura_of_life', 'holy_aura', 'detect_magic', 'shield', 'armor_of_agathys'].includes(activeEquippedAsset.id)
            );

            // For auras, lock the preview to the caster token (or hovered token for targeted buffs) instead of floating on map squares
            let previewAnchor = isAuraAsset && aimOrigin ? aimOrigin : aimCurrent;
            let anchorTokenRadius = gridSize / 2;
            if (isAuraAsset && tokens && tokens.length > 0) {
              const refPoint = isSelfOrCasterAura && aimOrigin ? aimOrigin : aimCurrent;
              const matchedTok = tokens.find((t: any) => {
                const tRad = ((t.size || 1) * gridSize) / 2;
                const cx = (t.x ?? 0) + tRad;
                const cy = (t.y ?? 0) + tRad;
                return Math.hypot(refPoint.x - cx, refPoint.y - cy) <= tRad + 15;
              }) || (aimOrigin ? tokens.find((t: any) => {
                const tRad = ((t.size || 1) * gridSize) / 2;
                const cx = (t.x ?? 0) + tRad;
                const cy = (t.y ?? 0) + tRad;
                return Math.hypot(aimOrigin.x - cx, aimOrigin.y - cy) <= tRad + 15;
              }) : null);

              if (matchedTok) {
                anchorTokenRadius = ((matchedTok.size || 1) * gridSize) / 2;
                previewAnchor = {
                  x: (matchedTok.x ?? 0) + anchorTokenRadius,
                  y: (matchedTok.y ?? 0) + anchorTokenRadius
                };
              }
            }

            const previewDiameter = isAuraAsset
              ? (previewSize >= 10
                  ? (anchorTokenRadius + (previewSize / 5) * gridSize) * 2
                  : Math.max(anchorTokenRadius * 3, ((previewSize * 2) / 5) * gridSize))
              : ((previewSize * 2) / 5) * gridSize;
            const previewVideo = activeEquippedAsset.loopWebm || activeEquippedAsset.webm;
            return (
              <video
                key="aim-preview-point"
                src={previewVideo}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                style={{
                  position: 'absolute',
                  left: `${previewAnchor.x}px`,
                  top: `${previewAnchor.y}px`,
                  width: `${previewDiameter}px`,
                  height: `${previewDiameter}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${previewDiameter}px`,
                  minHeight: `${previewDiameter}px`,
                  transform: 'translate(-50%, -50%) translateZ(0)',
                  transformOrigin: '50% 50%',
                  objectFit: 'fill',
                  opacity: 0.8,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          // B. Cone / Line preview from origin to cursor
          if (aimOrigin && (activeEquippedAsset.paradigm === 'cone' || activeEquippedAsset.paradigm === 'line')) {
            const dx = aimCurrent.x - aimOrigin.x;
            const dy = aimCurrent.y - aimOrigin.y;
            const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
            const isCone = activeEquippedAsset.paradigm === 'cone';
            const length = (previewSize / 5) * gridSize;
            const spreadOrHeight = isCone ? length : Math.max(gridSize, length / 10);
            let previewX = aimOrigin.x;
            let previewY = aimOrigin.y;
            let previewAngle = angleDeg;
            let projAnchorX = '0px';

            if (isCone) {
              const coneOrig = getDirectionalConeOrigin(aimOrigin, aimCurrent, tokens, gridSize);
              previewX = coneOrig.x;
              previewY = coneOrig.y;
              previewAngle = Math.atan2(aimCurrent.y - coneOrig.tokenCenter.y, aimCurrent.x - coneOrig.tokenCenter.x) * (180 / Math.PI);
              projAnchorX = '15%';
            }

            return (
              <video
                key="aim-preview-directional"
                src={activeEquippedAsset.webm}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                style={{
                  position: 'absolute',
                  left: `${previewX}px`,
                  top: `${previewY}px`,
                  width: `${length}px`,
                  height: `${spreadOrHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${length}px`,
                  minHeight: `${spreadOrHeight}px`,
                  transform: `translate(-${projAnchorX}, -50%) rotate(${previewAngle}deg) translateZ(0)`,
                  transformOrigin: `${projAnchorX} 50%`,
                  objectFit: 'fill',
                  opacity: 0.8,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          // C. Projectile beam preview stretching from origin to cursor
          if (aimOrigin && (activeEquippedAsset.paradigm === 'projectile' || activeEquippedAsset.paradigm === 'ray')) {
            const dx = aimCurrent.x - aimOrigin.x;
            const dy = aimCurrent.y - aimOrigin.y;
            const distance = Math.max(20, Math.hypot(dx, dy));
            const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
            const videoUrl = activeEquippedAsset.projectileWebm || activeEquippedAsset.webm;
            const beamHeight = Math.max(gridSize * 0.8, Math.min(gridSize * 2, distance * 0.25));
            const projAnchorX = '0px';

            return (
              <video
                key="aim-preview-projectile"
                src={videoUrl}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                style={{
                  position: 'absolute',
                  left: `${aimOrigin.x}px`,
                  top: `${aimOrigin.y}px`,
                  width: `${distance}px`,
                  height: `${beamHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  minWidth: `${distance}px`,
                  minHeight: `${beamHeight}px`,
                  transform: `translate(-${projAnchorX}, -50%) rotate(${angleDeg}deg) translateZ(0)`,
                  transformOrigin: `${projAnchorX} 50%`,
                  objectFit: 'fill',
                  opacity: 0.8,
                  pointerEvents: 'none'
                }}
              />
            );
          }

          return null;
        })()}
      </div>
    </div>
  );
});
