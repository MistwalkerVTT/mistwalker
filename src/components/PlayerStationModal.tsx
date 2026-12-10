import React from 'react';
import { Tv, Monitor, Shield, Swords, ArrowRight, Hammer } from 'lucide-react';

export type PlayerStationMode = 'tv_table' | 'remote_player';

interface PlayerStationModalProps {
  isOpen: boolean;
  onSelectStation: (mode: PlayerStationMode) => void;
  onEnterArena?: () => void;
  onOpenForgeBeyond?: () => void;
  characterName?: string;
}

export const PlayerStationModal: React.FC<PlayerStationModalProps> = ({
  isOpen,
  onSelectStation,
  onEnterArena,
  onOpenForgeBeyond,
  characterName
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-zinc-950/95 border border-zinc-800 rounded-3xl p-4 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.95)] flex flex-col items-center text-center ring-1 ring-white/10">
        {/* Subtle top amber glow */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-500/70 to-transparent" />

        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-zinc-900/90 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 sm:mb-4 shadow-lg shadow-amber-500/10 shrink-0">
          <Shield className="w-5 h-5 sm:w-7 sm:h-7" />
        </div>

        <h2 className="text-lg sm:text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500 font-mono tracking-tight mb-1">
          Player Waiting Menu & Mode Select
        </h2>
        <p className="text-[11px] sm:text-xs text-zinc-400 max-w-md font-sans mb-4 sm:mb-6">
          Link to the Dungeon Master&apos;s live campaign, open ForgeBeyond to build or manage your character sheet, or enter the Battle Arena while you wait.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full">
          {/* Option 1: Remote Player View with D&D Beyond Tactical HUD (Link to DM) */}
          <button
            type="button"
            onClick={() => onSelectStation('remote_player')}
            className="group p-3.5 sm:p-5 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-amber-500/60 transition-all text-left flex flex-col justify-between cursor-pointer relative overflow-hidden transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-amber-950/20"
          >
            <div className="space-y-2.5 sm:space-y-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                <Monitor className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white font-mono group-hover:text-amber-300 flex items-center gap-1.5 flex-wrap">
                  <span>Link to DM (Choose Hero)</span>
                  <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded text-[9px]">
                    DDB HUD
                  </span>
                </h3>
                <p className="text-[11px] text-zinc-400 font-sans mt-1 leading-relaxed">
                  Join the Dungeon Master&apos;s live battlemap. Choose your active character, access your D&D Beyond HUD, spells, targeting & vision.
                </p>
              </div>
            </div>

            <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-amber-400 font-bold">
              <span>{characterName ? `Play as ${characterName} (or Switch)` : 'Choose Active Character'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
          </button>

          {/* Option 2: In-Person TV Table (Link to DM Shared Display) */}
          <button
            type="button"
            onClick={() => onSelectStation('tv_table')}
            className="group p-3.5 sm:p-5 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/60 transition-all text-left flex flex-col justify-between cursor-pointer relative overflow-hidden transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-emerald-950/20"
          >
            <div className="space-y-2.5 sm:space-y-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <Tv className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white font-mono group-hover:text-emerald-300">
                  Link to DM (Digital TV Table)
                </h3>
                <p className="text-[11px] text-zinc-400 font-sans mt-1 leading-relaxed">
                  For shared in-person table displays. Fullscreen DM battlemap, shared party vision, personal HUD hidden.
                </p>
              </div>
            </div>

            <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-emerald-400 font-bold">
              <span>Enter TV Table</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
          </button>
        </div>

        {/* Row 2: Stand-Alone Battle Arena & ForgeBeyond Character Builder */}
        {(onEnterArena || onOpenForgeBeyond) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-3 sm:mt-4 w-full">
            {onEnterArena && (
              <button
                type="button"
                onClick={onEnterArena}
                className="group p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-rose-950/50 via-zinc-900/95 to-amber-950/40 hover:from-rose-900/50 hover:to-amber-900/50 border border-amber-500/50 hover:border-amber-400 transition-all text-left flex flex-col justify-between cursor-pointer relative overflow-hidden transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-amber-950/30"
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/40">
                    <Swords className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-white font-mono group-hover:text-amber-300 flex items-center gap-1.5 flex-wrap">
                      <span>Battle Arena &amp; Lobby</span>
                      <span className="px-1.5 py-0.2 bg-rose-500/20 text-rose-300 border border-rose-500/40 rounded text-[9px] uppercase">
                        1v1 • 2v2 • NPCs
                      </span>
                    </h3>
                    <p className="text-[11px] text-zinc-400 font-sans mt-1 leading-relaxed">
                      Turn-based Colosseum with Initiative, autonomous NPC AI, full HUD, and 3D dice—separate from the DM&apos;s campaign.
                    </p>
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-zinc-800/90 flex items-center justify-between text-xs font-mono text-amber-300 font-bold">
                  <span>Open Arena Lobby</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                </div>
              </button>
            )}

            {onOpenForgeBeyond && (
              <button
                type="button"
                onClick={onOpenForgeBeyond}
                className="group p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-red-950/60 via-zinc-900/95 to-amber-950/35 hover:from-red-900/60 hover:to-amber-900/45 border border-red-500/50 hover:border-red-400 transition-all text-left flex flex-col justify-between cursor-pointer relative overflow-hidden transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-red-950/30"
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-500/20 text-red-300 flex items-center justify-center border border-red-400/40">
                    <Hammer className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-white font-mono group-hover:text-red-300 flex items-center gap-1.5 flex-wrap">
                      <span>ForgeBeyond</span>
                      <span className="px-1.5 py-0.2 bg-red-500/20 text-red-300 border border-red-500/40 rounded text-[9px] uppercase">
                        5e Builder • Sheet
                      </span>
                    </h3>
                    <p className="text-[11px] text-zinc-400 font-sans mt-1 leading-relaxed">
                      Create, level up, and manage your D&amp;D 5e character sheets, spells, compendium, PDF export &amp; live cloud sync.
                    </p>
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-zinc-800/90 flex items-center justify-between text-xs font-mono text-red-300 font-bold">
                  <span>Open ForgeBeyond</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                </div>
              </button>
            )}
          </div>
        )}

        <div className="mt-4 sm:mt-5 text-[10px] sm:text-[11px] font-mono text-zinc-500">
          Tip: You can switch between the DM Campaign, Battle Arena, and ForgeBeyond at any time from the left sidebar.
        </div>
      </div>
    </div>
  );
};
