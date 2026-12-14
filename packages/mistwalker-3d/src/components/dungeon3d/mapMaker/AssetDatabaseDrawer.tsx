import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Database,
  Flame,
  Hammer,
  Loader2,
  Search,
  Shield,
  Sparkles,
  Users,
  X,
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

export interface AssetDatabaseDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: AssetDatabaseCategory;
  apiBase?: string;
  activeAssetId?: string | null;
  onSelectAsset: (item: AssetDatabaseItem) => void;
  onOpenWallForge?: () => void;
}

const CATEGORY_TABS: Array<{
  id: AssetDatabaseCategory;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'walls', label: 'Walls', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'objects', label: 'Objects', icon: <Box className="w-3.5 h-3.5" /> },
  { id: 'effects', label: 'Effects', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'tokens', label: 'Tokens', icon: <Users className="w-3.5 h-3.5" /> },
];

const AssetCardThumbnail: React.FC<{ item: AssetDatabaseItem }> = ({ item }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [renderedThumb, setRenderedThumb] = useState<string | null>(() =>
    item.thumbnailUrl ? item.thumbnailUrl : getCachedGlbThumbnail(item.glbUrl)
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [loadingGlb, setLoadingGlb] = useState(false);

  useEffect(() => {
    if (item.thumbnailUrl) {
      setRenderedThumb(item.thumbnailUrl);
      setImgFailed(false);
      return;
    }
    if (!item.glbUrl) {
      setRenderedThumb(null);
      return;
    }
    const cached = getCachedGlbThumbnail(item.glbUrl);
    if (cached) {
      setRenderedThumb(cached);
      return;
    }

    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setLoadingGlb(true);
        requestGlbThumbnail(item.glbUrl!).then((dataUrl) => {
          if (!active) return;
          setLoadingGlb(false);
          if (dataUrl) setRenderedThumb(dataUrl);
        });
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [item.thumbnailUrl, item.glbUrl]);

  // Effects get a rich dual-color radial energy preview thumbnail
  if (item.category === 'effects') {
    const p = item.primaryColor || '#f97316';
    const s = item.secondaryColor || '#1e1b4b';
    return (
      <div
        ref={hostRef}
        className="w-full h-24 rounded-lg border border-zinc-800 flex items-center justify-center relative overflow-hidden"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${p}cc 0%, ${s}ee 58%, #090b10 100%)`,
        }}
      >
        <div
          className="w-10 h-10 rounded-full blur-md opacity-75"
          style={{ backgroundColor: p }}
        />
        <Sparkles className="w-6 h-6 text-white/90 absolute drop-shadow" />
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className="w-full h-24 rounded-lg border border-zinc-800 bg-zinc-950/90 flex items-center justify-center relative overflow-hidden"
    >
      {renderedThumb && !imgFailed ? (
        <img
          src={renderedThumb}
          alt={item.label}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-1"
          style={{
            background: `linear-gradient(135deg, ${item.primaryColor || '#334155'}44 0%, #0f172a 100%)`,
          }}
        >
          {loadingGlb ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          ) : item.category === 'walls' ? (
            <Shield className="w-5 h-5 text-zinc-400" />
          ) : item.category === 'tokens' ? (
            <Users className="w-5 h-5 text-zinc-400" />
          ) : (
            <Box className="w-5 h-5 text-zinc-400" />
          )}
          <span className="text-[9px] uppercase tracking-wider text-zinc-400">
            {loadingGlb ? 'Rendering 3D...' : item.glbUrl ? '3D GLB' : 'Procedural'}
          </span>
        </div>
      )}
    </div>
  );
};

export const AssetDatabaseDrawer: React.FC<AssetDatabaseDrawerProps> = ({
  isOpen,
  onClose,
  initialCategory = 'objects',
  apiBase = '/api/3d',
  activeAssetId = null,
  onSelectAsset,
  onOpenWallForge,
}) => {
  const [category, setCategory] = useState<AssetDatabaseCategory>(initialCategory);
  const [query, setQuery] = useState('');
  const [subCategory, setSubCategory] = useState('ALL');
  const [forgedLibrary, setForgedLibrary] = useState<WallForgeLibraryEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialCategory);
    setSubCategory('ALL');
    fetchWallForgeLibrary(apiBase).then(setForgedLibrary);
  }, [isOpen, initialCategory, apiBase]);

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

  const filteredItems = useMemo(
    () => filterAssetDatabase(allItems, category, query, subCategory),
    [allItems, category, query, subCategory]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[115] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl h-[86vh] bg-zinc-950 border border-zinc-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 bg-zinc-900/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-zinc-100">
                3D Asset Database
              </h2>
              <p className="text-xs text-zinc-400">
                Search walls, 3D objects, spell &amp; environment effects, and 3D miniatures — click any card to arm placement
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenWallForge && (
              <button
                onClick={() => {
                  onClose();
                  onOpenWallForge();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-semibold transition"
              >
                <Hammer className="w-3.5 h-3.5" />
                Forge Custom 3D Wall
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs + Search Bar */}
        <div className="px-5 py-3 border-b border-zinc-800 space-y-2.5 bg-zinc-900/40">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setCategory(tab.id);
                      setSubCategory('ALL');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-indigo-500/60 text-white' : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {counts[tab.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${category} by name, material, tag, or style...`}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700/80 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {/* Sub-Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {subCategories.map((sub) => (
              <button
                key={sub}
                onClick={() => setSubCategory(sub)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition ${
                  subCategory === sub
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                {sub === 'ALL' ? 'All' : sub}
              </button>
            ))}
          </div>
        </div>

        {/* Thumbnail Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filteredItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
              <Search className="w-8 h-8 opacity-40" />
              <p className="text-sm">No matching {category} found for "{query}".</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filteredItems.map((item) => {
                const isSelected = activeAssetId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectAsset(item);
                      onClose();
                    }}
                    className={`group text-left rounded-xl p-2 border transition flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-indigo-950/60 border-indigo-400 ring-1 ring-indigo-400/50'
                        : 'bg-zinc-900/70 border-zinc-800 hover:border-amber-400/60 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="relative w-full">
                      <AssetCardThumbnail item={item} />
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-100 truncate group-hover:text-amber-200">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-zinc-400 truncate">
                        {item.subCategory}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
