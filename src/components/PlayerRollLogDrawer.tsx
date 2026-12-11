import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Dices, X, Trash2, Sparkles, Flame, Heart, Shield, ScrollText } from 'lucide-react';
import type { DdbDiceRollEvent } from './DdbLiveRollOverlay';

export interface PlayerRollLogEntry {
  id: string;
  characterName: string;
  avatarUrl?: string;
  action: string;
  rollType?: string;
  formula?: string;
  total: number;
  modifier?: number;
  dice?: Array<{ type?: string; sides?: number; result: number }>;
  isCritical?: boolean;
  isFumble?: boolean;
  damageType?: string;
  source?: string;
  timestamp: number;
}

const STORAGE_KEY = 'mistwalker_player_roll_log_v1';
const MAX_ENTRIES = 60;

interface PlayerRollLogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  socket?: any;
  myCharacterName?: string;
  onUnreadCountChange?: (count: number) => void;
}

function formatRollTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const PlayerRollLogDrawer: React.FC<PlayerRollLogDrawerProps> = ({
  isOpen,
  onClose,
  socket,
  myCharacterName,
  onUnreadCountChange
}) => {
  const [entries, setEntries] = useState<PlayerRollLogEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, MAX_ENTRIES);
      }
    } catch {
      // Ignore storage parse error
    }
    return [];
  });
  const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const isOpenRef = useRef<boolean>(isOpen);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      setUnreadCount(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (onUnreadCountChange) {
      onUnreadCountChange(unreadCount);
    }
  }, [unreadCount, onUnreadCountChange]);

  // Persist entries to sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    } catch {
      // Ignore quota errors
    }
  }, [entries]);

  // Seed seenIds from initial entries
  useEffect(() => {
    entries.forEach((e) => seenIdsRef.current.add(e.id));
  }, []);

  // Listen for all rolls (local + D&D Beyond + ForgeBeyond + DM + party)
  useEffect(() => {
    const appendRoll = (raw: DdbDiceRollEvent | any) => {
      if (!raw || typeof raw !== 'object') return;
      const total = typeof raw.total === 'number' ? raw.total : Number(raw.total);
      if (Number.isNaN(total)) return;

      const now = Date.now();
      const charName = String(raw.characterName || raw.rollerName || 'Adventurer').trim();
      const actionLabel = String(raw.action || raw.label || raw.rollType || 'Roll').trim();
      const id = String(raw.id || `roll-${charName}-${actionLabel}-${total}-${Math.floor(now / 1500)}`);

      if (seenIdsRef.current.has(id)) return;
      seenIdsRef.current.add(id);
      if (seenIdsRef.current.size > 200) {
        const first = seenIdsRef.current.values().next().value;
        if (first) seenIdsRef.current.delete(first);
      }

      const actionLower = actionLabel.toLowerCase();
      const isHealOrDmg =
        raw.rollType === 'heal' ||
        raw.rollType === 'damage' ||
        actionLower.includes('heal') ||
        actionLower.includes('damage');

      const diceArr: Array<{ type?: string; sides?: number; result: number }> = Array.isArray(raw.dice)
        ? raw.dice
            .map((d: any) => ({
              type: d?.type,
              sides: d?.sides,
              result: typeof d?.result === 'number' ? d.result : Number(d?.value ?? d?.result ?? 0)
            }))
            .filter((d: any) => !Number.isNaN(d.result))
        : [];

      const isCritical =
        !isHealOrDmg &&
        Boolean(raw.isCritical || diceArr.some((d) => (d.sides === 20 || d.type === 'd20') && d.result === 20));
      const isFumble =
        !isHealOrDmg &&
        Boolean(raw.isFumble || diceArr.some((d) => (d.sides === 20 || d.type === 'd20') && d.result === 1));

      const entry: PlayerRollLogEntry = {
        id,
        characterName: charName,
        avatarUrl: raw.avatarUrl,
        action: actionLabel,
        rollType: raw.rollType,
        formula: raw.formula || raw.diceNotation,
        total,
        modifier: typeof raw.modifier === 'number' ? raw.modifier : undefined,
        dice: diceArr.length > 0 ? diceArr : undefined,
        isCritical,
        isFumble,
        damageType: raw.damageType,
        source: raw.source,
        timestamp: typeof raw.timestamp === 'number' ? raw.timestamp : now
      };

      setEntries((prev) => {
        // Secondary dedupe: ignore identical character+action+total within 1.5s
        const dup = prev.find(
          (p) =>
            p.characterName === entry.characterName &&
            p.action === entry.action &&
            p.total === entry.total &&
            Math.abs(p.timestamp - entry.timestamp) < 1500
        );
        if (dup) return prev;
        return [entry, ...prev].slice(0, MAX_ENTRIES);
      });

      if (!isOpenRef.current) {
        setUnreadCount((c) => Math.min(99, c + 1));
      }
    };

    const handleWindowRoll = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      appendRoll(detail);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('mistwalker:roll-logged', handleWindowRoll);
    }

    const activeSocket = socket || (typeof window !== 'undefined' ? (window as any).__mistwalkerSocket : null);
    if (activeSocket) {
      activeSocket.on('DDB_DICE_ROLLED', appendRoll);
      activeSocket.on('SYNC_LOCAL_DICE_ROLL', appendRoll);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('mistwalker:roll-logged', handleWindowRoll);
      }
      if (activeSocket) {
        activeSocket.off('DDB_DICE_ROLLED', appendRoll);
        activeSocket.off('SYNC_LOCAL_DICE_ROLL', appendRoll);
      }
    };
  }, [socket]);

  const filteredEntries = useMemo(() => {
    if (filterMode === 'all' || !myCharacterName) return entries;
    const myLower = myCharacterName.toLowerCase().trim();
    const myFirst = myLower.split(/[\s(]/)[0];
    return entries.filter((e) => {
      const cLower = e.characterName.toLowerCase().trim();
      return cLower === myLower || cLower.includes(myLower) || (myFirst.length >= 3 && cLower.startsWith(myFirst));
    });
  }, [entries, filterMode, myCharacterName]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-x-3 top-14 bottom-24 sm:inset-x-auto sm:top-16 sm:right-4 sm:bottom-32 z-[150] sm:w-[360px] flex flex-col rounded-2xl bg-zinc-950/95 backdrop-blur-md border border-amber-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden pointer-events-auto animate-in slide-in-from-right duration-200"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-zinc-800/90 bg-zinc-900/70 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
            <Dices className="w-4 h-4 text-amber-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-mono font-extrabold text-amber-200 tracking-wide uppercase">
              Roll Log
            </h3>
            <p className="text-[10px] font-mono text-zinc-400 truncate">
              {filteredEntries.length} {filteredEntries.length === 1 ? 'roll' : 'rolls'} this session
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEntries([]);
                seenIdsRef.current.clear();
              }}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Clear Roll Log"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close Roll Log"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      {myCharacterName && (
        <div className="px-3 py-1.5 border-b border-zinc-800/80 bg-zinc-900/40 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`flex-1 py-1 rounded-lg font-mono text-[10px] font-bold transition-all cursor-pointer ${
              filterMode === 'all'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            All Party ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('mine')}
            className={`flex-1 py-1 rounded-lg font-mono text-[10px] font-bold transition-all cursor-pointer truncate px-2 ${
              filterMode === 'mine'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            My Rolls
          </button>
        </div>
      )}

      {/* Roll List */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-2.5 space-y-2">
        {filteredEntries.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4">
            <ScrollText className="w-8 h-8 text-zinc-700 mb-2" />
            <p className="text-xs font-mono font-bold text-zinc-400">No rolls logged yet</p>
            <p className="text-[11px] font-sans text-zinc-500 mt-1">
              Rolls from your HUD, 3D Dice Tray, D&amp;D Beyond, and ForgeBeyond will appear here live.
            </p>
          </div>
        ) : (
          filteredEntries.map((item) => {
            const isHeal =
              item.rollType === 'heal' ||
              (item.damageType || '').toLowerCase().includes('heal') ||
              item.action.toLowerCase().includes('heal');
            const isDamage = item.rollType === 'damage' || Boolean(item.damageType && !isHeal);

            const totalClass = item.isCritical
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
              : item.isFumble
                ? 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                : isHeal
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : isDamage
                    ? 'bg-orange-950/80 border-orange-500/50 text-orange-300'
                    : 'bg-amber-950/70 border-amber-500/50 text-amber-200';

            const diceBreakdown = item.dice
              ? item.dice.map((d) => `${d.type || (d.sides ? `d${d.sides}` : '')}:${d.result}`).join(', ')
              : '';

            return (
              <div
                key={item.id}
                className="rounded-xl bg-zinc-900/80 border border-zinc-800/90 hover:border-zinc-700 px-3 py-2 flex items-center justify-between gap-2.5 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-mono font-bold text-zinc-100 truncate">
                      {item.characterName}
                    </span>
                    {item.isCritical && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-mono font-extrabold text-emerald-300 shrink-0">
                        <Sparkles className="w-2.5 h-2.5" />
                        CRIT
                      </span>
                    )}
                    {item.isFumble && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-500/20 border border-rose-400/50 text-[9px] font-mono font-extrabold text-rose-300 shrink-0">
                        NAT 1
                      </span>
                    )}
                    <span className="text-[9px] font-mono text-zinc-500 ml-auto shrink-0">
                      {formatRollTime(item.timestamp)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isHeal ? (
                      <Heart className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : isDamage ? (
                      <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                    ) : (
                      <Shield className="w-3 h-3 text-amber-400/80 shrink-0" />
                    )}
                    <span className="text-xs font-sans font-medium text-zinc-300 truncate">
                      {item.action}
                    </span>
                  </div>

                  {(item.formula || diceBreakdown || item.damageType) && (
                    <div className="flex items-center flex-wrap gap-1.5 mt-1 text-[10px] font-mono text-zinc-400">
                      {item.formula && (
                        <span className="px-1.5 py-0.2 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
                          {item.formula}
                        </span>
                      )}
                      {diceBreakdown && <span className="text-zinc-500 truncate">[{diceBreakdown}]</span>}
                      {item.damageType && (
                        <span className="text-orange-300/90 capitalize">{item.damageType}</span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={`min-w-[44px] h-11 px-2 rounded-xl border flex items-center justify-center font-mono text-lg font-extrabold shrink-0 ${totalClass}`}
                >
                  {item.total}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
