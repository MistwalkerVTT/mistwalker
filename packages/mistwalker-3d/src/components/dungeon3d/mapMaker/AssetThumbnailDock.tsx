import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronRight,
  Flame,
  Hammer,
  Layers,
  Loader2,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  buildAssetDatabase,
  filterAssetDatabase,
  type AssetDatabaseCategory,
  type AssetDatabaseItem,
} from './assetDatabase';
import { getCachedGlbThumbnail, requestGlbThumbnail } from './AssetThumbnailRenderer';
import { fetchWallForgeLibrary } from '../wallForge/wallForgeClient';
import type { WallForgeLibraryEntry } from '../wallForge/wallForgeTypes';

export type RightDockTab = 'add' | 'walls' | 'outliner' | 'fx';

export interface AssetThumbnailDockProps {
  apiBase?: string;
  activeTab?: RightDockTab;
  onTabChange?: (tab: RightDockTab) => void;
  activeCategory?: AssetDatabaseCategory;
  onCategoryChange?: (cat: AssetDatabaseCategory) => void;
  activeAssetId?: string | null;
  onSelectAsset: (item: AssetDatabaseItem) => void;
  onClearArmed?: () => void;
  onOpenWallForge?: () => void;
  onCollapse?: () => void;
  /** Embedded Live Wall Forge inspector panel rendered when activeTab === 'walls'. */
  wallForgeSlot?: React.ReactNode;
  /** Embedded Live Scene Outliner panel rendered when activeTab === 'outliner'. */
  outlinerSlot?: React.ReactNode;
  /** Embedded Granular FX & Atmosphere panel rendered when activeTab === 'fx'. */
  fxSlot?: React.ReactNode;
}

const DOCK_TABS: Array<{
  id: AssetDatabaseCategory;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'objects', label: 'Objects', icon: <Box className="w-3 h-3" /> },
  { id: 'tokens', label: 'Models', icon: <Users className="w-3 h-3" /> },
  { id: 'effects', label: 'Effects', icon: <Flame className="w-3 h-3" /> },
  { id: 'walls', label: 'Walls', icon: <Shield className="w-3 h-3" /> },
];

const DockCardThumb: React.FC<{ item: AssetDatabaseItem }> = ({ item }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [thumb, setThumb] = useState<string | null>(() =>
    item.thumbnailUrl ? item.thumbnailUrl : getCachedGlbThumbnail(item.glbUrl)
  );
  const [imgErr, setImgErr] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (item.thumbnailUrl) {
      setThumb(item.thumbnailUrl);
      setImgErr(false);
      return;
    }
    if (!item.glbUrl) {
      setThumb(null);
      return;
    }
    const cached = getCachedGlbThumbnail(item.glbUrl);
    if (cached) {
      setThumb(cached);
      return;
    }
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let alive = true;
    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        obs.disconnect();
        setLoading(true);
        requestGlbThumbnail(item.glbUrl!).then((dataUrl) => {
          if (!alive) return;
          setLoading(false);
          if (dataUrl) setThumb(dataUrl);
        });
      },
      { rootMargin: '100px' }
    );
    obs.observe(el);
    return () => {
      alive = false;
      obs.disconnect();
    };
  }, [item.thumbnailUrl, item.glbUrl]);

  if (item.category === 'effects') {
    const p = item.primaryColor || '#f97316';
    const s = item.secondaryColor || '#1e1b4b';
    return (
      <div
        ref={hostRef}
        className="w-full h-20 rounded-md border border-zinc-800 flex items-center justify-center relative overflow-hidden"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${p}cc 0%, ${s}ee 60%, #090b10 100%)`,
        }}
      >
        {thumb && !imgErr ? (
          <img
            src={thumb}
            alt={item.label}
            loading="lazy"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Sparkles className="w-5 h-5 text-white/90 drop-shadow" />
        )}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className="w-full h-20 rounded-md border border-zinc-800 bg-zinc-950 flex items-center justify-center relative overflow-hidden"
    >
      {thumb && !imgErr ? (
        <img
          src={thumb}
          alt={item.label}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-0.5"
          style={{
            background: `linear-gradient(135deg, ${item.primaryColor || '#334155'}44 0%, #0f172a 100%)`,
          }}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
          ) : item.category === 'tokens' ? (
            <Users className="w-4 h-4 text-zinc-400" />
          ) : item.category === 'walls' ? (
            <Shield className="w-4 h-4 text-zinc-400" />
          ) : (
            <Box className="w-4 h-4 text-zinc-400" />
          )}
          <span className="text-[8px] uppercase tracking-wider text-zinc-400">
            {loading ? '3D...' : item.glbUrl ? 'GLB' : 'Proc'}
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Docked right-hand 3D Models & Objects Thumbnail Menu for 3D Builder Mode.
 * Always visible alongside the 3D viewport so you can browse thumbnails and click-to-place
 * without opening a blocking modal.
 */
export const AssetThumbnailDock: React.FC<AssetThumbnailDockProps> = ({
  apiBase = '/api/3d',
  activeTab = 'add',
  onTabChange,
  activeCategory,
  onCategoryChange,
  activeAssetId = null,
  onSelectAsset,
  onClearArmed,
  onOpenWallForge,
  onCollapse,
  wallForgeSlot,
  outlinerSlot,
  fxSlot,
}) => {
  const [internalTab, setInternalTab] = useState<RightDockTab>(activeTab);
  const currentDockTab = onTabChange ? activeTab : internalTab;
  const setDockTab = (t: RightDockTab) => {
    if (onTabChange) onTabChange(t);
    else setInternalTab(t);
  };
  const [internalCategory, setInternalCategory] = useState<AssetDatabaseCategory>('objects');
  const category = activeCategory ?? internalCategory;
  const setCategory = (next: AssetDatabaseCategory) => {
    setInternalCategory(next);
    onCategoryChange?.(next);
  };
  const [query, setQuery] = useState('');
  const [subCategory, setSubCategory] = useState('ALL');
  const [forgedLibrary, setForgedLibrary] = useState<WallForgeLibraryEntry[]>([]);

  useEffect(() => {
    fetchWallForgeLibrary(apiBase).then(setForgedLibrary);
  }, [apiBase]);

  const allItems = useMemo(() => buildAssetDatabase(forgedLibrary), [forgedLibrary]);

  const counts = useMemo(() => {
    const c: Record<AssetDatabaseCategory, number> = {
      walls: 0,
      objects: 0,
      effects: 0,
      tokens: 0,
    };
    for (const item of allItems) c[item.category]++;
    return c;
  }, [allItems]);

  const subCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of allItems) {
      if (item.category === category) set.add(item.subCategory);
    }
    return ['ALL', ...Array.from(set)];
  }, [allItems, category]);

  const filtered = useMemo(
    () => filterAssetDatabase(allItems, category, query, subCategory),
    [allItems, category, query, subCategory]
  );

  return (
    <aside className="w-80 shrink-0 h-full bg-zinc-900/95 border-l border-zinc-800 flex flex-col overflow-hidden text-zinc-100 select-none">
      {/* Header + 4-Tab Unified Builder Dock Switcher */}
      <div className="px-2.5 pt-2 pb-1.5 border-b border-zinc-800 bg-zinc-950/80 space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5" />
            3D Studio Inspector
          </div>
          {onCollapse && (
            <button
              onClick={onCollapse}
              className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
              title="Hide 3D Studio Inspector"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1 text-[10px]">
          {(
            [
              ['add', 'Add', <Box className="w-3 h-3" key="a" />],
              ['walls', 'Walls', <Hammer className="w-3 h-3" key="w" />],
              ['outliner', 'Scene', <Layers className="w-3 h-3" key="o" />],
              ['fx', 'FX', <Sliders className="w-3 h-3" key="f" />],
            ] as Array<[RightDockTab, string, React.ReactNode]>
          ).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setDockTab(id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg border font-bold transition ${
                currentDockTab === id
                  ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </div>

      {currentDockTab === 'walls' && wallForgeSlot ? (
        wallForgeSlot
      ) : currentDockTab === 'outliner' && outlinerSlot ? (
        outlinerSlot
      ) : currentDockTab === 'fx' && fxSlot ? (
        fxSlot
      ) : (
        <>
          {/* Category Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-zinc-800 bg-zinc-950/40">
        {DOCK_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setCategory(tab.id);
                setSubCategory('ALL');
                setQuery('');
              }}
              className={`flex flex-col items-center justify-center py-1 px-1 rounded-lg border text-[10px] font-semibold transition ${
                active
                  ? 'bg-indigo-600/35 border-indigo-400/70 text-indigo-100'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <span className="flex items-center gap-0.5">
                {tab.icon}
                {tab.label}
              </span>
              <span className="text-[9px] text-zinc-400">{counts[tab.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Search + Sub-Category Filter */}
      <div className="px-2.5 py-2 border-b border-zinc-800 space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${category}...`}
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
          />
        </div>
        <select
          value={subCategory}
          onChange={(e) => setSubCategory(e.target.value)}
          className="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300 focus:outline-none focus:border-amber-400"
        >
          {subCategories.map((sub) => (
            <option key={sub} value={sub}>
              {sub === 'ALL' ? `All ${category} (${counts[category]})` : sub}
            </option>
          ))}
        </select>

        {activeAssetId && onClearArmed && (
          <button
            onClick={onClearArmed}
            className="w-full py-1 px-2 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-semibold"
          >
            Stop Placing (Esc)
          </button>
        )}

        {category === 'walls' && onOpenWallForge && (
          <button
            onClick={onOpenWallForge}
            className="w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-semibold"
          >
            <Hammer className="w-3 h-3" />
            Open Wall Forge
          </button>
        )}
      </div>

      {/* 2-Column Thumbnail Grid */}
      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500">
            No matching {category}.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((item) => {
              const selected = activeAssetId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectAsset(item)}
                  className={`group text-left p-1.5 rounded-lg border transition flex flex-col gap-1 ${
                    selected
                      ? 'bg-indigo-950/70 border-indigo-400 ring-1 ring-indigo-400/50'
                      : 'bg-zinc-950/70 border-zinc-800 hover:border-amber-400/60 hover:bg-zinc-900'
                  }`}
                >
                  <div className="relative w-full">
                    <DockCardThumb item={item} />
                    {selected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-zinc-100 truncate group-hover:text-amber-200">
                    {item.label}
                  </div>
                  <div className="text-[9px] text-zinc-500 truncate">{item.subCategory}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}
    </aside>
  );
};
