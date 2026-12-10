import { StrictMode, lazy, Suspense, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { CrashRecoveryBoundary } from './components/CrashRecoveryBoundary';
import { IntroScreen } from './components/IntroScreen.tsx';
import { isMistwalker3DEnabled, Mistwalker3DSandboxHost } from './integrations/mistwalker3d/Mistwalker3DBridge';

const App = lazy(() => import('./App.tsx'));
const PlayerView = lazy(() => import('./components/PlayerView.tsx'));
const ForgeBeyondApp = lazy(() => import('./forgebeyond/App.tsx').then(m => ({ default: m.App })));

// Global safeguard for CanvasRenderingContext2D.prototype.drawImage to prevent
// uncaught fatal exceptions when an image/canvas element has width or height of 0.
if (typeof window !== 'undefined' && window.CanvasRenderingContext2D) {
  const origDrawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image: any, ...args: any[]) {
    if (!image) return;
    const w = image.width ?? image.naturalWidth ?? image.videoWidth;
    const h = image.height ?? image.naturalHeight ?? image.videoHeight;
    if (typeof w === 'number' && w <= 0) return;
    if (typeof h === 'number' && h <= 0) return;
    try {
      return (origDrawImage as any).apply(this, [image, ...args]);
    } catch (err: any) {
      if (err?.message?.includes('width or height of 0')) {
        return;
      }
      throw err;
    }
  };

  // Global non-fatal error guards to prevent canvas or audio glitches from unmounting UI
  window.addEventListener('error', (event) => {
    if (event?.message?.includes('ResizeObserver') || event?.message?.includes('CanvasRenderingContext2D')) {
      event.preventDefault();
      console.warn('[MistWalker Safeguard] Caught non-fatal canvas/layout exception:', event.message);
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (event?.reason?.message?.includes('play()') || event?.reason?.name === 'AbortError') {
      event.preventDefault();
      console.warn('[MistWalker Safeguard] Handled non-fatal media rejection:', event.reason);
    }
  });
}

const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
const isForgeBeyondDirect = Boolean(
  pathname === '/forgebeyond' ||
  pathname.startsWith('/forgebeyond/') ||
  (searchParams && searchParams.get('view') === 'forgebeyond')
);
const isPlayerView = searchParams ? (searchParams.get('view') === 'player' || searchParams.get('player') === 'true') : false;
const isDungeon3D = isMistwalker3DEnabled && Boolean(searchParams && (searchParams.get('dungeon3d') === '1' || searchParams.get('view') === 'dungeon3d'));

const INTRO_SEEN_KEY = 'mistwalker_intro_seen_session';

// The cinematic intro shows on a fresh DM-side load. Direct player links (?view=player) and
// reloads within the same session go straight to the app.
const shouldShowIntro = (): boolean => {
  if (typeof window === 'undefined' || isPlayerView) return false;
  if (searchParams?.get('skipIntro') === '1' || searchParams?.get('view') === 'dm') return false;
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
  } catch {
    return true;
  }
};

function Root() {
  if (isForgeBeyondDirect) {
    return (
      <CrashRecoveryBoundary fallbackTitle="ForgeBeyond Interrupted">
        <Suspense
          fallback={
            <div className="w-screen h-screen bg-[#0f1419] flex flex-col items-center justify-center gap-3 text-slate-300 font-mono text-xs">
              <div className="w-10 h-10 rounded-full border-2 border-red-500/30 border-t-red-500 animate-spin" />
              <span>Loading ForgeBeyond…</span>
            </div>
          }
        >
          <ForgeBeyondApp
            embedded={false}
            onExitToMistWalker={() => {
              window.location.href = '/?view=player';
            }}
          />
        </Suspense>
      </CrashRecoveryBoundary>
    );
  }
  if (isDungeon3D) {
    return (
      <CrashRecoveryBoundary>
        <Mistwalker3DSandboxHost />
      </CrashRecoveryBoundary>
    );
  }
  const initialIntro = useState<boolean>(shouldShowIntro)[0];
  const [introMounted, setIntroMounted] = useState<boolean>(initialIntro);
  const [appRevealed, setAppRevealed] = useState<boolean>(!initialIntro);
  const [currentMode, setCurrentMode] = useState<'dm' | 'player'>(() => isPlayerView ? 'player' : 'dm');

  // Warm up only the active mode's bundle during idle time (avoids downloading both DM + Player bundles on startup)
  useEffect(() => {
    if (!initialIntro) return;
    let timerId: number | null = null;
    let idleId: number | null = null;
    const warmUp = () => {
      if (currentMode === 'player') {
        import('./components/PlayerView.tsx').catch(() => undefined);
      } else {
        import('./App.tsx').catch(() => undefined);
      }
    };
    const win = typeof window !== 'undefined' ? (window as any) : null;
    if (win && typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(warmUp, { timeout: 1200 });
    } else if (win) {
      timerId = win.setTimeout(warmUp, 600);
    }
    return () => {
      if (idleId !== null && win && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, [initialIntro, currentMode]);

  return (
    <CrashRecoveryBoundary fallbackTitle={currentMode === 'player' ? "MistWalker Player View Interrupted" : "MistWalker DM View Interrupted"}>
      <style>{`
        @keyframes mw-menu-emerge {
          0% {
            opacity: 0;
            transform: scale(0.92) rotate(-2.5deg);
            filter: blur(14px) brightness(0.35);
          }
          100% {
            opacity: 1;
            transform: scale(1) rotate(0deg);
            filter: blur(0px) brightness(1);
          }
        }
      `}</style>
      {appRevealed && (
        <div
          style={
            initialIntro && introMounted
              ? {
                  animation: 'mw-menu-emerge 1.9s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  backgroundColor: '#050508'
                }
              : undefined
          }
        >
          <Suspense fallback={<div className="h-screen w-screen bg-[#050508]" />}>
            {currentMode === 'player' ? <PlayerView /> : <App />}
          </Suspense>
        </div>
      )}
      {introMounted && (
        <IntroScreen
          onSelectDm={() => {
            try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* ignore */ }
            setCurrentMode('dm');
            setAppRevealed(true);
          }}
          onSelectPlayer={() => {
            try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* ignore */ }
            // Switch in-place (no page reload) so the spoken greeting keeps playing
            const url = new URL(window.location.href);
            url.searchParams.set('view', 'player');
            window.history.replaceState({}, '', url.toString());
            setCurrentMode('player');
            setAppRevealed(true);
          }}
          onFinished={() => setIntroMounted(false)}
        />
      )}
    </CrashRecoveryBoundary>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-zinc-950 text-amber-400 font-mono text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading MistWalker...</span>
        </div>
      </div>
    }>
      <Root />
    </Suspense>
  </StrictMode>,
);



