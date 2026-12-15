// src/hooks/useRpTrapEngine.ts
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { adjudicateRpAction } from '../services/rpTrapEngine';
import type {
  RpBrainMode,
  RpCharacterSnapshot,
  RpMutation,
  RpQuickAction,
  RpResolutionResult,
  RpRuling,
  RpTarget,
  SessionDiceMode,
} from '../types/rpEngine';

const DICE_MODE_KEY = 'mistwalker_session_dice_mode';
const BRAIN_MODE_KEY = 'mistwalker_rp_brain_mode';

function readStoredDiceMode(): SessionDiceMode {
  if (typeof window === 'undefined') return 'auto';
  const stored = localStorage.getItem(DICE_MODE_KEY);
  return stored === 'manual' ? 'manual' : 'auto';
}

function readStoredBrainMode(): RpBrainMode {
  if (typeof window === 'undefined') return 'ai_dm';
  const stored = localStorage.getItem(BRAIN_MODE_KEY);
  return stored === 'dm_copilot' ? 'dm_copilot' : 'ai_dm';
}

export interface UseRpTrapEngineOptions {
  onMutateDoor?: (doorId: string, newState: 'open' | 'closed' | 'locked', revealSecret?: boolean) => void;
  onMutateTrap?: (trapId: string, action: 'disarm' | 'reveal' | 'trigger', mutation: RpMutation) => void;
  onRoomAlert?: (label: string) => void;
}

export function useRpTrapEngine(options: UseRpTrapEngineOptions = {}) {
  const [diceMode, setDiceModeState] = useState<SessionDiceMode>(readStoredDiceMode);
  const [brainMode, setBrainModeState] = useState<RpBrainMode>(readStoredBrainMode);
  const [selectedTarget, setSelectedTarget] = useState<RpTarget>({
    kind: 'room',
    id: 'current_room',
    label: 'Current Room',
  });
  const [activeRuling, setActiveRuling] = useState<RpRuling | null>(null);
  const [history, setHistory] = useState<RpResolutionResult[]>([]);
  const [attemptsByTarget, setAttemptsByTarget] = useState<Record<string, number>>({});

  const setDiceMode = useCallback((mode: SessionDiceMode) => {
    setDiceModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DICE_MODE_KEY, mode);
    }
    toast.info(
      mode === 'auto'
        ? 'Dice Mode: In-Game Auto-Roll enabled'
        : 'Dice Mode: Manual Dice enabled (Roll In-Game still available anytime)'
    );
  }, []);

  const setBrainMode = useCallback((mode: RpBrainMode) => {
    setBrainModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem(BRAIN_MODE_KEY, mode);
    }
    toast.info(
      mode === 'ai_dm'
        ? 'RP Engine: Solo / Auto-DM Mode'
        : 'RP Engine: DM Co-Pilot Approval Mode'
    );
  }, []);

  const triggerAction = useCallback(
    (character: RpCharacterSnapshot, quickAction: RpQuickAction, intentText?: string, overrideTarget?: RpTarget) => {
      const target = overrideTarget || selectedTarget;
      const priorAttempts = attemptsByTarget[target.id] ?? 0;
      const ruling = adjudicateRpAction({
        target,
        character,
        quickAction,
        intentText,
        priorAttempts,
      });
      setActiveRuling(ruling);
      return ruling;
    },
    [selectedTarget, attemptsByTarget]
  );

  const handleResolve = useCallback(
    (result: RpResolutionResult) => {
      setHistory((prev) => [result, ...prev].slice(0, 50));

      const targetId = result.ruling.target.id;
      if (result.outcome === 'failure' || result.outcome === 'auto_fail') {
        setAttemptsByTarget((prev) => ({ ...prev, [targetId]: (prev[targetId] ?? 0) + 1 }));
      } else if (result.outcome === 'success' || result.outcome === 'partial' || result.outcome === 'auto_success') {
        setAttemptsByTarget((prev) => {
          if (!prev[targetId]) return prev;
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }

      for (const mutation of result.appliedMutations) {
        switch (mutation.type) {
          case 'unlock_door':
          case 'open_door':
          case 'break_door':
            if (mutation.targetId && options.onMutateDoor) {
              options.onMutateDoor(mutation.targetId, 'open');
            }
            break;
          case 'reveal_secret_door':
            if (mutation.targetId && options.onMutateDoor) {
              options.onMutateDoor(mutation.targetId, 'closed', true);
            }
            break;
          case 'disarm_trap':
            if (mutation.targetId && options.onMutateTrap) {
              options.onMutateTrap(mutation.targetId, 'disarm', mutation);
            }
            break;
          case 'reveal_trap':
            if (mutation.targetId && options.onMutateTrap) {
              options.onMutateTrap(mutation.targetId, 'reveal', mutation);
            }
            break;
          case 'trigger_trap':
            if (mutation.targetId && options.onMutateTrap) {
              options.onMutateTrap(mutation.targetId, 'trigger', mutation);
            }
            break;
          case 'alert_room':
            if (options.onRoomAlert) {
              options.onRoomAlert(mutation.label);
            } else {
              toast.warning(mutation.label);
            }
            break;
          default:
            break;
        }
      }
    },
    [options]
  );

  const closeRuling = useCallback(() => {
    setActiveRuling(null);
  }, []);

  return {
    diceMode,
    setDiceMode,
    brainMode,
    setBrainMode,
    selectedTarget,
    setSelectedTarget,
    activeRuling,
    triggerAction,
    handleResolve,
    closeRuling,
    history,
    attemptsByTarget,
    currentTargetAttempts: attemptsByTarget[selectedTarget.id] ?? 0,
  };
}
