import React, { useState } from 'react';
import {
  Dices,
  DoorOpen,
  Eye,
  KeyRound,
  Lock,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  RpBrainMode,
  RpQuickAction,
  RpTarget,
  SessionDiceMode,
} from '../types/rpEngine';

interface RpActionBarProps {
  activeCharacterName: string;
  selectedTarget: RpTarget;
  brainMode: RpBrainMode;
  diceMode: SessionDiceMode;
  isDm: boolean;
  onBrainModeChange: (mode: RpBrainMode) => void;
  onDiceModeChange: (mode: SessionDiceMode) => void;
  onTriggerAction: (quickAction: RpQuickAction, intentText?: string) => void;
}

export const RpActionBar: React.FC<RpActionBarProps> = ({
  activeCharacterName,
  selectedTarget,
  brainMode,
  diceMode,
  isDm,
  onBrainModeChange,
  onDiceModeChange,
  onTriggerAction,
}) => {
  const [intent, setIntent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent.trim()) return;
    onTriggerAction('custom', intent.trim());
    setIntent('');
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[900] w-[min(94vw,760px)] rounded-2xl border border-amber-500/30 bg-slate-950/92 backdrop-blur-md shadow-2xl px-3.5 py-2.5 text-slate-100">
      {/* Top Status & Toggles Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800/80 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 font-semibold text-amber-200">
            <Sparkles className="w-3 h-3" />
            {activeCharacterName}
          </span>
          <span className="text-slate-400">
            Target: <strong className="text-slate-200">{selectedTarget.label}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Session Dice Mode Toggle */}
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onDiceModeChange('auto')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                diceMode === 'auto'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Automatically roll checks with MistWalker's built-in dice roller"
            >
              <Dices className="w-3 h-3 inline mr-1" />
              Auto-Roll
            </button>
            <button
              type="button"
              onClick={() => onDiceModeChange('manual')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                diceMode === 'manual'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Enter physical dice rolls manually (still allows rolling in-game anytime)"
            >
              Manual Dice
            </button>
          </div>

          {/* AI-DM vs DM Co-Pilot Toggle */}
          {isDm && (
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => onBrainModeChange('ai_dm')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                  brainMode === 'ai_dm'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Solo / Auto-DM
              </button>
              <button
                type="button"
                onClick={() => onBrainModeChange('dm_copilot')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                  brainMode === 'dm_copilot'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                DM Co-Pilot
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Action Chips */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {selectedTarget.kind === 'door' && (
          <>
            <button
              type="button"
              onClick={() => onTriggerAction('pick_lock')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-amber-200"
            >
              <Lock className="w-3 h-3" /> Pick Lock
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('force_open')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-rose-200"
            >
              <DoorOpen className="w-3 h-3" /> Force Open
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('unlock_with_key')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-emerald-200"
            >
              <KeyRound className="w-3 h-3" /> Use Key
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('inspect')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-sky-200"
            >
              <Eye className="w-3 h-3" /> Inspect
            </button>
          </>
        )}

        {selectedTarget.kind === 'trap' && (
          <>
            <button
              type="button"
              onClick={() => onTriggerAction('disarm_trap')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-emerald-200"
            >
              <Wrench className="w-3 h-3" /> Disarm Trap
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('trigger_safely')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-amber-200"
            >
              <ShieldAlert className="w-3 h-3" /> Trigger Safely
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('bypass_trap')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-indigo-200"
            >
              Bypass
            </button>
            <button
              type="button"
              onClick={() => onTriggerAction('inspect')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-sky-200"
            >
              <Eye className="w-3 h-3" /> Inspect
            </button>
          </>
        )}

        {selectedTarget.kind === 'room' && (
          <button
            type="button"
            onClick={() => onTriggerAction('search_traps')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] text-amber-200"
          >
            <Eye className="w-3 h-3" /> Search for Traps &amp; Secret Doors
          </button>
        )}
      </div>

      {/* Freeform "What do you do?" Input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
          placeholder='What do you do? (e.g. "I wedge a crowbar into the door" or "I toss flour to spot tripwires")'
          className="flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!intent.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition"
        >
          <Send className="w-3.5 h-3.5" />
          Act
        </button>
      </form>
    </div>
  );
};
