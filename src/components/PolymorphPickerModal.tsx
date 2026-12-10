import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, Shield, Sparkles, Swords, Wind, X } from 'lucide-react';
import { POLYMORPH_FORMS, PolymorphForm } from '../data/polymorphForms';

interface PolymorphPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  targetIsEnemy?: boolean;
  isAlreadyPolymorphed?: boolean;
  currentFormName?: string;
  onSelectForm: (form: PolymorphForm) => void;
  onRevertForm?: () => void;
}

export const PolymorphPickerModal: React.FC<PolymorphPickerModalProps> = ({
  isOpen,
  onClose,
  targetName,
  targetIsEnemy = false,
  isAlreadyPolymorphed = false,
  currentFormName,
  onSelectForm,
  onRevertForm
}) => {
  const [tab, setTab] = useState<'all' | 'harmless' | 'combat' | 'utility'>(() =>
    targetIsEnemy ? 'harmless' : 'combat'
  );
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return POLYMORPH_FORMS.filter((f) => {
      if (tab !== 'all' && f.category !== tab) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.tagline.toLowerCase().includes(q) ||
        f.attacksSummary.toLowerCase().includes(q) ||
        f.sizeLabel.toLowerCase().includes(q)
      );
    });
  }, [tab, search]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[280] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-zinc-950 border border-fuchsia-500/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 bg-gradient-to-r from-fuchsia-950/60 via-zinc-900/90 to-zinc-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-fuchsia-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Polymorph: <span className="text-fuchsia-300">{targetName}</span>
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                Choose a beast form — transforms token portrait, size, HP, AC, and speed immediately.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAlreadyPolymorphed && onRevertForm && (
              <button
                type="button"
                onClick={onRevertForm}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Revert {currentFormName ? `from ${currentFormName}` : 'to Original'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
              aria-label="Close Polymorph picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs + Search */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'harmless', label: '🐑 Enemy Shutdown (CR 0)' },
              { id: 'combat', label: '🦖 Combat Beasts (CR 1–8)' },
              { id: 'utility', label: '🦅 Flight & Utility' },
              { id: 'all', label: `All Forms (${POLYMORPH_FORMS.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-100 shadow-sm'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search beast form..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-fuchsia-400/60"
            />
          </div>
        </div>

        {/* Forms Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((form) => (
            <button
              key={form.id}
              type="button"
              onClick={() => onSelectForm(form)}
              className="group text-left p-3 rounded-2xl bg-zinc-900/80 hover:bg-fuchsia-950/35 border border-zinc-800 hover:border-fuchsia-400/60 transition flex flex-col gap-2.5 cursor-pointer shadow-sm hover:shadow-fuchsia-500/10"
            >
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-fuchsia-400/40 group-hover:border-fuchsia-300 shrink-0 bg-zinc-800">
                  <img
                    src={form.avatarUrl}
                    alt={form.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sm text-white group-hover:text-fuchsia-200 truncate">
                      {form.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-zinc-800 text-fuchsia-300 border border-zinc-700 shrink-0">
                      CR {form.cr}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-mono text-zinc-300">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      HP {form.hp}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-0.5">
                      <Shield className="w-2.5 h-2.5" /> {form.ac}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {form.sizeLabel} ({form.tokenSize}×{form.tokenSize})
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 leading-snug">{form.tagline}</p>

              <div className="mt-auto pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                <span className="truncate flex items-center gap-1 text-zinc-300">
                  <Swords className="w-3 h-3 text-fuchsia-400 shrink-0" />
                  {form.attacksSummary}
                </span>
                <span className="shrink-0 flex items-center gap-0.5 text-sky-300 font-mono">
                  <Wind className="w-3 h-3" /> {form.speedLabel}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
