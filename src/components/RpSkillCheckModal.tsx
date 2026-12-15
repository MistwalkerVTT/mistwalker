import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Dices,
  ShieldAlert,
  Sparkles,
  X,
  AlertTriangle,
  Sliders,
} from 'lucide-react';
import type {
  RpAdvantageState,
  RpBrainMode,
  RpCharacterSnapshot,
  RpResolutionResult,
  RpRuling,
  RpTrapSaveResult,
  SessionDiceMode,
} from '../types/rpEngine';
import { getCharacterModifier, resolveRpRuling, resolveTrapSave } from '../services/rpTrapEngine';

interface RpSkillCheckModalProps {
  ruling: RpRuling | null;
  character: RpCharacterSnapshot;
  brainMode: RpBrainMode;
  diceMode: SessionDiceMode;
  isDm: boolean;
  onResolve: (result: RpResolutionResult) => void;
  onClose: () => void;
}

export const RpSkillCheckModal: React.FC<RpSkillCheckModalProps> = ({
  ruling,
  character,
  brainMode,
  diceMode,
  isDm,
  onResolve,
  onClose,
}) => {
  const [dmApproved, setDmApproved] = useState(false);
  const [editedDc, setEditedDc] = useState<number>(15);
  const [editedAdv, setEditedAdv] = useState<RpAdvantageState>('normal');
  const [manualInput, setManualInput] = useState<string>('');
  const [manualInput2, setManualInput2] = useState<string>('');
  const [result, setResult] = useState<RpResolutionResult | null>(null);
  const [trapSaveResult, setTrapSaveResult] = useState<RpTrapSaveResult | null>(null);
  const [manualSaveInput, setManualSaveInput] = useState<string>('');

  useEffect(() => {
    if (!ruling) return;
    setDmApproved(brainMode === 'ai_dm' || !isDm);
    setEditedDc(ruling.check?.dc ?? 15);
    setEditedAdv(ruling.check?.advantage ?? 'normal');
    setManualInput('');
    setManualInput2('');
    setResult(null);
    setTrapSaveResult(null);
    setManualSaveInput('');
  }, [ruling, brainMode, isDm]);

  // Escape key closes modal
  useEffect(() => {
    if (!ruling) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ruling, onClose]);

  // Auto-resolve immediately when approved & in-game auto-roll is active (or auto_success/auto_fail)
  useEffect(() => {
    if (!ruling || !dmApproved || result) return;

    const effectiveRuling: RpRuling = ruling.check
      ? {
          ...ruling,
          check: {
            ...ruling.check,
            dc: editedDc,
            advantage: editedAdv,
          },
        }
      : ruling;

    if (
      effectiveRuling.resolution === 'auto_success' ||
      effectiveRuling.resolution === 'auto_fail'
    ) {
      const res = resolveRpRuling({
        ruling: effectiveRuling,
        character,
        rolledVia: 'auto',
      });
      setResult(res);
      onResolve(res);
      return;
    }

    if (diceMode === 'auto') {
      const res = resolveRpRuling({
        ruling: effectiveRuling,
        character,
        rolledVia: 'auto',
      });
      setResult(res);
      onResolve(res);
    }
  }, [ruling, dmApproved, diceMode, result, editedDc, editedAdv, character, onResolve]);

  if (!ruling) return null;

  const effectiveRuling: RpRuling = ruling.check
    ? {
        ...ruling,
        check: {
          ...ruling.check,
          dc: editedDc,
          advantage: editedAdv,
        },
      }
    : ruling;

  const modifier = effectiveRuling.check
    ? getCharacterModifier(character, effectiveRuling.check.ability, effectiveRuling.check.skill)
    : 0;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const d1 = parseInt(manualInput, 10);
    if (Number.isNaN(d1) || d1 < 1 || d1 > 20) return;

    let chosenD20 = d1;
    const advState = effectiveRuling.check?.advantage ?? 'normal';
    if (advState !== 'normal') {
      const d2 = parseInt(manualInput2, 10);
      if (!Number.isNaN(d2) && d2 >= 1 && d2 <= 20) {
        chosenD20 = advState === 'advantage' ? Math.max(d1, d2) : Math.min(d1, d2);
      }
    }

    const res = resolveRpRuling({
      ruling: effectiveRuling,
      character,
      manualD20: chosenD20,
      rolledVia: 'manual',
    });
    setResult(res);
    onResolve(res);
  };

  const handleInGameRoll = () => {
    const res = resolveRpRuling({
      ruling: effectiveRuling,
      character,
      rolledVia: diceMode === 'manual' ? 'in_game_override' : 'auto',
    });
    setResult(res);
    onResolve(res);
  };

  const outcomeBadge =
    result?.outcome === 'success' || result?.outcome === 'auto_success'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : result?.outcome === 'partial'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/30 bg-slate-950/95 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <Dices className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-amber-100">
                {ruling.actionLabel}
              </h3>
              <p className="text-[11px] text-slate-400">
                {ruling.characterName} → {ruling.target.label} •{' '}
                <span className="text-emerald-400">Zero-Token Local Engine</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Player Intent & Creative Tag */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs text-slate-300 space-y-2">
            <div className="italic text-slate-200">"{ruling.intent}"</div>
            <div className="flex flex-wrap items-center gap-2">
              {ruling.creativeTag && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                  <Sparkles className="w-3 h-3" />
                  {ruling.creativeTag}
                </span>
              )}
              {ruling.resourceCost && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] text-amber-200">
                  <AlertTriangle className="w-3 h-3" />
                  Cost: {ruling.resourceCost.label}
                </span>
              )}
            </div>
          </div>

          {/* DM Co-Pilot Approval Step */}
          {!dmApproved && isDm && brainMode === 'dm_copilot' && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Sliders className="w-4 h-4" />
                DM Co-Pilot Ruling Approval
              </div>

              {ruling.check ? (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-400">Target DC ({ruling.check.skill})</span>
                    <input
                      type="number"
                      min={5}
                      max={30}
                      value={editedDc}
                      onChange={(e) => setEditedDc(Number(e.target.value) || 15)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Advantage State</span>
                    <select
                      value={editedAdv}
                      onChange={(e) => setEditedAdv(e.target.value as RpAdvantageState)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-100"
                    >
                      <option value="advantage">Advantage (2d20kh1)</option>
                      <option value="normal">Normal (1d20)</option>
                      <option value="disadvantage">Disadvantage (2d20kl1)</option>
                    </select>
                  </label>
                </div>
              ) : (
                <p className="text-xs text-slate-300">
                  Suggested Ruling: <strong className="text-emerald-300">{ruling.resolution}</strong>
                </p>
              )}

              {ruling.check?.reason && (
                <p className="text-[11px] text-slate-400">{ruling.check.reason}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={onClose}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Deny
                </button>
                <button
                  onClick={() => setDmApproved(true)}
                  className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Approve &amp; Resolve
                </button>
              </div>
            </div>
          )}

          {/* Manual Dice Prompt (with always-available Roll In-Game button) */}
          {dmApproved && !result && effectiveRuling.check && diceMode === 'manual' && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-200">
                  {effectiveRuling.check.skill} ({effectiveRuling.check.ability}) Check
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                  DC {effectiveRuling.check.dc} •{' '}
                  {effectiveRuling.check.advantage === 'advantage'
                    ? 'Advantage'
                    : effectiveRuling.check.advantage === 'disadvantage'
                    ? 'Disadvantage'
                    : 'Normal'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{effectiveRuling.check.reason}</p>

              <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  placeholder={effectiveRuling.check.advantage !== 'normal' ? 'Die 1 (1-20)' : 'Enter physical d20 (1-20)'}
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
                {effectiveRuling.check.advantage !== 'normal' && (
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    placeholder="Die 2 (1-20)"
                    value={manualInput2}
                    onChange={(e) => setManualInput2(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                )}
                <span className="text-xs font-mono text-slate-400">
                  {modifier >= 0 ? `+${modifier}` : modifier}
                </span>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Submit Roll
                </button>
              </form>

              <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                <span className="text-[11px] text-slate-400">Prefer MistWalker to roll this check?</span>
                <button
                  type="button"
                  onClick={handleInGameRoll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
                >
                  <Dices className="w-3.5 h-3.5" />
                  Roll In-Game
                </button>
              </div>
            </div>
          )}

          {/* Resolution Result */}
          {result && (
            <div className="space-y-3">
              <div className={`rounded-xl border p-4 space-y-2 ${outcomeBadge}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                    {result.outcome === 'failure' || result.outcome === 'auto_fail' ? (
                      <ShieldAlert className="w-4 h-4" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    {result.outcome.replace('_', ' ')}
                  </div>
                  {typeof result.rollTotal === 'number' && effectiveRuling.check && (
                    <div className="text-xs font-mono">
                      d20({result.naturalRoll}) {result.modifier! >= 0 ? `+ ${result.modifier}` : `- ${Math.abs(result.modifier!)}`} ={' '}
                      <strong className="text-sm">{result.rollTotal}</strong> vs DC {effectiveRuling.check.dc}
                    </div>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-slate-100">{result.narration}</p>
              </div>

              {result.appliedMutations.length > 0 && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-[11px] text-slate-300">
                  <span className="font-semibold text-slate-400 uppercase tracking-wider mr-2">
                    World Effects:
                  </span>
                  {result.appliedMutations.map((m) => m.label).join(' • ')}
                </div>
              )}

              {/* Inline Trap Saving Throw & Damage Card (QoL #1) */}
              {(() => {
                const triggeredTrap = result.appliedMutations.find((m) => m.type === 'trigger_trap');
                if (!triggeredTrap) return null;
                const saveAbility = triggeredTrap.saveAbility ?? 'dex';
                const saveDc = triggeredTrap.saveDc ?? 14;
                const damageFormula = triggeredTrap.damageFormula ?? '2d6';

                const runTrapSave = (manualD20?: number) => {
                  const saveRes = resolveTrapSave({
                    trapLabel: ruling.target.label,
                    character,
                    damageFormula,
                    saveDc,
                    saveAbility,
                    manualD20,
                  });
                  setTrapSaveResult(saveRes);
                };

                return (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-rose-200">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                        Trap Triggered! {saveAbility.toUpperCase()} Save (DC {saveDc}) • {damageFormula}
                      </span>
                    </div>

                    {!trapSaveResult ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {diceMode === 'manual' && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const val = parseInt(manualSaveInput, 10);
                              if (!Number.isNaN(val) && val >= 1 && val <= 20) runTrapSave(val);
                            }}
                            className="flex items-center gap-1.5 flex-1"
                          >
                            <input
                              type="number"
                              min={1}
                              max={20}
                              required
                              placeholder="Manual Save d20"
                              value={manualSaveInput}
                              onChange={(e) => setManualSaveInput(e.target.value)}
                              className="w-36 rounded-lg border border-rose-500/40 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                              Apply Save
                            </button>
                          </form>
                        )}
                        <button
                          type="button"
                          onClick={() => runTrapSave()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                        >
                          <Dices className="w-3.5 h-3.5" />
                          Roll {saveAbility.toUpperCase()} Save In-Game
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-rose-500/30 bg-slate-950/70 p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between font-semibold">
                          <span className={trapSaveResult.saved ? 'text-emerald-300' : 'text-rose-300'}>
                            {trapSaveResult.saved ? 'SAVED (Half Damage)' : 'FAILED SAVE (Full Damage)'}
                          </span>
                          <span className="font-mono text-amber-300">
                            -{trapSaveResult.finalDamage} HP
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300">{trapSaveResult.narration}</p>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex justify-end">
                <button
                  onClick={onClose}
                  className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
