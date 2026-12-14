import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Scroll,
  HelpCircle,
  Image as ImageIcon,
  Map as MapIcon,
  FileText,
  Eye,
  EyeOff,
  Send,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Lock,
  Unlock,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Users,
  UserCheck,
  Compass,
  Feather,
  Volume2,
  Award,
  KeyRound,
  Search,
  ChevronDown,
  Globe
} from 'lucide-react';
import { toast } from 'sonner';
import {
  HandoutItem,
  HandoutCategory,
  HandoutThemeStyle,
  HandoutRecipientOption,
  SharedQuestItem,
  SharedJournalEntry,
  ActiveHandoutPresentation,
  HandoutsJournalState,
  DEFAULT_STARTER_HANDOUTS,
  DEFAULT_STARTER_QUESTS,
  DEFAULT_STARTER_JOURNAL
} from '../types/handout';
import { uploadAndRegisterAsset } from '../lib/firebase';

const STORAGE_KEY = 'mistwalker_handouts_journal_v1';
const PLAYER_KEPT_HANDOUTS_PREFIX = 'mistwalker_player_kept_handouts_v1_';

function getPlayerVaultKey(characterName?: string | null): string {
  const clean = (characterName || 'party')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'party';
  return `${PLAYER_KEPT_HANDOUTS_PREFIX}${clean}`;
}

function loadPlayerKeptHandouts(characterName?: string | null): HandoutItem[] {
  try {
    const raw = localStorage.getItem(getPlayerVaultKey(characterName));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePlayerKeptHandouts(characterName: string | null | undefined, handouts: HandoutItem[]) {
  try {
    localStorage.setItem(getPlayerVaultKey(characterName), JSON.stringify(handouts));
  } catch {}
}

function mergeKeptHandouts(existingKept: HandoutItem[], incomingVisible: HandoutItem[]): HandoutItem[] {
  const map = new Map<string, HandoutItem>();
  for (const h of existingKept) {
    if (h?.id) map.set(h.id, { ...h, isSharedWithParty: true });
  }
  for (const h of incomingVisible) {
    if (h?.id) {
      map.set(h.id, { ...h, isSharedWithParty: true });
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

/**
 * Synthesizes a subtle parchment / chime sound effect using Web Audio API
 */
export function playHandoutSound(type: 'reveal' | 'solve' | 'note' = 'reveal') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'solve') {
      // Triumphant arcane chord
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.06 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.06 + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.76);
      });
    } else {
      // Warm mystic chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = type === 'reveal' ? 587.33 : 440;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.18);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.56);
    }

    setTimeout(() => {
      try {
        ctx.close();
      } catch {}
    }, 950);
  } catch {
    // Ignore autoplay restrictions
  }
}

function loadInitialState(): HandoutsJournalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        handouts: Array.isArray(parsed.handouts) ? parsed.handouts : DEFAULT_STARTER_HANDOUTS,
        quests: Array.isArray(parsed.quests) ? parsed.quests : DEFAULT_STARTER_QUESTS,
        journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : DEFAULT_STARTER_JOURNAL,
        activePresentation: null
      };
    }
  } catch {}
  return {
    handouts: DEFAULT_STARTER_HANDOUTS,
    quests: DEFAULT_STARTER_QUESTS,
    journalEntries: DEFAULT_STARTER_JOURNAL,
    activePresentation: null
  };
}

function normalizeRecipientName(name?: string | null): string {
  return (name || '').trim().toLowerCase();
}

export function isHandoutVisibleToPlayer(
  handout: HandoutItem,
  role: 'dm' | 'player',
  characterName?: string | null
): boolean {
  if (role === 'dm') return true;
  if (!handout.isSharedWithParty) return false;
  if (handout.visibleToCharacterNames && handout.visibleToCharacterNames.length > 0) {
    const myName = normalizeRecipientName(characterName);
    if (!myName) return false;
    return handout.visibleToCharacterNames.some((n) => normalizeRecipientName(n) === myName);
  }
  return true;
}

export function isPresentationVisibleToPlayer(
  presentation: ActiveHandoutPresentation | null | undefined,
  role: 'dm' | 'player',
  characterName?: string | null
): boolean {
  if (!presentation || !presentation.handout) return false;
  if (role === 'dm') return true;
  const targets =
    presentation.targetCharacterNames && presentation.targetCharacterNames.length > 0
      ? presentation.targetCharacterNames
      : presentation.handout.visibleToCharacterNames || [];
  if (targets.length > 0) {
    const myName = normalizeRecipientName(characterName);
    if (!myName) return false;
    return targets.some((t) => normalizeRecipientName(t) === myName);
  }
  return true;
}

export function useHandoutsJournalSystem(options: {
  role: 'dm' | 'player';
  currentCharacterName?: string;
  socketRef: React.MutableRefObject<any>;
  activeChapterId?: string;
  chapterHandouts?: HandoutItem[];
  onPersistHandouts?: (handouts: HandoutItem[]) => void;
}) {
  const { role, currentCharacterName, socketRef, activeChapterId, chapterHandouts, onPersistHandouts } = options;
  const [state, setState] = useState<HandoutsJournalState>(loadInitialState);
  const [inspectedHandout, setInspectedHandout] = useState<HandoutItem | null>(null);
  const [hasUnreadUpdate, setHasUnreadUpdate] = useState(false);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const deletedHandoutIdsRef = useRef<Set<string>>(new Set());

  const latestCharNameRef = useRef(currentCharacterName);
  useEffect(() => {
    latestCharNameRef.current = currentCharacterName;
  }, [currentCharacterName]);

  // Hydrate this player's personal kept-handouts vault whenever they claim/switch characters
  useEffect(() => {
    if (role !== 'player') return;
    const kept = loadPlayerKeptHandouts(currentCharacterName);
    if (kept.length === 0) return;
    setState((prev) => {
      const map = new Map<string, HandoutItem>();
      prev.handouts.forEach((h) => {
        if (h?.id) map.set(h.id, h);
      });
      kept.forEach((h) => {
        if (h?.id && !map.has(h.id)) {
          map.set(h.id, { ...h, isSharedWithParty: true });
        }
      });
      return {
        ...prev,
        handouts: Array.from(map.values())
      };
    });
  }, [role, currentCharacterName]);

  // Whenever the active chapter changes or chapterHandouts are provided from campaign doc, merge them in
  useEffect(() => {
    if (!chapterHandouts || chapterHandouts.length === 0) return;
    setState((prev) => {
      const map = new Map<string, HandoutItem>();
      prev.handouts.forEach((h) => {
        if (!deletedHandoutIdsRef.current.has(h.id)) map.set(h.id, h);
      });
      chapterHandouts.forEach((h) => {
        if (!deletedHandoutIdsRef.current.has(h.id)) map.set(h.id, h);
      });
      return {
        ...prev,
        handouts: Array.from(map.values())
      };
    });
  }, [chapterHandouts]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          handouts: state.handouts,
          quests: state.quests,
          journalEntries: state.journalEntries
        })
      );
    } catch {}
  }, [state.handouts, state.quests, state.journalEntries]);

  const emitSync = useCallback(
    (nextState: Partial<HandoutsJournalState>) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit('HANDOUTS_SYNC', nextState);
      }
    },
    [socketRef]
  );

  const emitFullSync = useCallback(() => {
    const current = stateRef.current;
    emitSync({
      handouts: current.handouts,
      quests: current.quests,
      journalEntries: current.journalEntries
    });
  }, [emitSync]);

  // Listen for socket events when socket connects or updates
  const handleRemoteSync = useCallback(
    (payload: Partial<HandoutsJournalState>) => {
      if (!payload) return;
      const charName = latestCharNameRef.current;
      let shouldFlagUnread = false;

      setState((prev) => {
        let nextHandouts = Array.isArray(payload.handouts) ? payload.handouts : prev.handouts;

        // In Player View, NEVER lose handouts already received & kept in this player's customized journal
        if (role === 'player' && Array.isArray(payload.handouts)) {
          const existingKept = loadPlayerKeptHandouts(charName);
          const incomingVisible = payload.handouts
            .filter((h) => isHandoutVisibleToPlayer(h, 'player', charName))
            .map((h) => ({ ...h, isSharedWithParty: true }));
          const mergedKept = mergeKeptHandouts(existingKept, incomingVisible);
          savePlayerKeptHandouts(charName, mergedKept);

          const byId = new Map<string, HandoutItem>();
          payload.handouts.forEach((h) => {
            if (h?.id) byId.set(h.id, h);
          });
          mergedKept.forEach((h) => {
            if (h?.id) {
              // Ensure kept handouts stay visible even if unshared or cleared on a scene change
              byId.set(h.id, { ...h, isSharedWithParty: true });
            }
          });
          nextHandouts = Array.from(byId.values());
        }

        const nextQuests = Array.isArray(payload.quests) ? payload.quests : prev.quests;
        const nextJournalEntries = Array.isArray(payload.journalEntries) ? payload.journalEntries : prev.journalEntries;

        let nextPresentation = prev.activePresentation;
        if (payload.activePresentation !== undefined) {
          if (payload.activePresentation === null) {
            nextPresentation = null;
          } else if (isPresentationVisibleToPlayer(payload.activePresentation, role, charName)) {
            nextPresentation = payload.activePresentation;
            shouldFlagUnread = true;
          } else if (
            prev.activePresentation?.handout?.id === payload.activePresentation.handout?.id
          ) {
            // Previously visible presentation was narrowed to other players; clear it for this player
            nextPresentation = null;
          }
        }

        if (role === 'dm') {
          shouldFlagUnread = true;
        } else {
          if (Array.isArray(payload.handouts)) {
            const prevVisibleSig = prev.handouts
              .filter((h) => isHandoutVisibleToPlayer(h, role, charName))
              .map((h) => `${h.id}:${h.updatedAt}`)
              .join('|');
            const nextVisibleSig = nextHandouts
              .filter((h) => isHandoutVisibleToPlayer(h, role, charName))
              .map((h) => `${h.id}:${h.updatedAt}`)
              .join('|');
            if (nextVisibleSig !== prevVisibleSig && nextVisibleSig.length > 0) {
              shouldFlagUnread = true;
            }
          }
          if (Array.isArray(payload.quests) || Array.isArray(payload.journalEntries)) {
            shouldFlagUnread = true;
          }
        }

        return {
          handouts: nextHandouts,
          quests: nextQuests,
          journalEntries: nextJournalEntries,
          activePresentation: nextPresentation
        };
      });

      if (shouldFlagUnread) {
        setHasUnreadUpdate(true);
      }
    },
    [role]
  );

  const handleRemotePresent = useCallback(
    (presentation: ActiveHandoutPresentation | null) => {
      if (!presentation || !presentation.handout) {
        setState((prev) => ({ ...prev, activePresentation: null }));
        return;
      }

      // Enforce per-player targeting (and keep private whispers off unclaimed / TV table screens)
      if (!isPresentationVisibleToPlayer(presentation, role, latestCharNameRef.current)) {
        return;
      }

      const charName = latestCharNameRef.current;
      const targets =
        presentation.targetCharacterNames && presentation.targetCharacterNames.length > 0
          ? presentation.targetCharacterNames
          : presentation.handout.visibleToCharacterNames || [];
      const keptHandout: HandoutItem = {
        ...presentation.handout,
        isSharedWithParty: true,
        ...(targets.length > 0 ? { visibleToCharacterNames: targets } : {})
      };

      if (role === 'player') {
        const existingKept = loadPlayerKeptHandouts(charName);
        const mergedKept = mergeKeptHandouts(existingKept, [keptHandout]);
        savePlayerKeptHandouts(charName, mergedKept);
      }

      setState((prev) => {
        const exists = prev.handouts.some((h) => h.id === keptHandout.id);
        const nextHandouts = exists
          ? prev.handouts.map((h) => (h.id === keptHandout.id ? keptHandout : h))
          : [keptHandout, ...prev.handouts];
        return {
          ...prev,
          handouts: nextHandouts,
          activePresentation: { ...presentation, handout: keptHandout }
        };
      });

      setInspectedHandout(keptHandout);
      setHasUnreadUpdate(true);
      playHandoutSound('reveal');
      if (role === 'player' && charName && socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_VIEWED', {
          handoutId: keptHandout.id,
          characterName: charName
        });
      }
      const isPrivate = targets.length > 0;
      toast.info(
        isPrivate
          ? `🔒 Private Handout Saved to Journal: "${keptHandout.title}"`
          : `📜 Handout Saved to Journal: "${keptHandout.title}"`
      );
    },
    [role, socketRef]
  );

  const handleRemoteHandoutViewed = useCallback(
    (data: { handoutId: string; characterName: string }) => {
      const handoutId = data?.handoutId;
      const charName = (data?.characterName || '').trim();
      if (!handoutId || !charName) return;
      const normChar = normalizeRecipientName(charName);
      setState((prev) => {
        let changed = false;
        const nextHandouts = prev.handouts.map((h) => {
          if (h.id !== handoutId) return h;
          const existing = h.viewedByCharacterNames || [];
          if (existing.some((n) => normalizeRecipientName(n) === normChar)) return h;
          changed = true;
          return {
            ...h,
            viewedByCharacterNames: [...existing, charName]
          };
        });
        if (!changed) return prev;
        if (role === 'dm') {
          onPersistHandouts?.(nextHandouts);
        }
        return { ...prev, handouts: nextHandouts };
      });
      setInspectedHandout((prev) => {
        if (!prev || prev.id !== handoutId) return prev;
        const existing = prev.viewedByCharacterNames || [];
        if (existing.some((n) => normalizeRecipientName(n) === normChar)) return prev;
        return { ...prev, viewedByCharacterNames: [...existing, charName] };
      });
    },
    [role, onPersistHandouts]
  );

  const markHandoutViewed = useCallback(
    (handoutId: string) => {
      if (role !== 'player') return;
      const charName = (latestCharNameRef.current || '').trim();
      if (!handoutId || !charName) return;
      const normChar = normalizeRecipientName(charName);
      const current = stateRef.current.handouts.find((h) => h.id === handoutId);
      if (current?.viewedByCharacterNames?.some((n) => normalizeRecipientName(n) === normChar)) {
        return;
      }
      if (socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_VIEWED', { handoutId, characterName: charName });
      }
      handleRemoteHandoutViewed({ handoutId, characterName: charName });
    },
    [role, socketRef, handleRemoteHandoutViewed]
  );

  const handleRemoteRiddleGuess = useCallback(
    (data: { handoutId: string; playerName: string; guess: string; solved: boolean }) => {
      if (!data?.handoutId) return;
      if (data.solved) {
        playHandoutSound('solve');
        toast.success(`✨ ${data.playerName} solved the riddle with "${data.guess}"!`);
        setState((prev) => {
          const nextHandouts = prev.handouts.map((h) =>
            h.id === data.handoutId ? { ...h, isAnswerRevealed: true, updatedAt: Date.now() } : h
          );
          return { ...prev, handouts: nextHandouts };
        });
        setInspectedHandout((prev) =>
          prev && prev.id === data.handoutId ? { ...prev, isAnswerRevealed: true } : prev
        );
      } else if (role === 'dm') {
        toast.info(`🧩 ${data.playerName} guessed "${data.guess}" on the riddle.`);
      }
    },
    [role]
  );

  // Actions
  const saveHandout = useCallback(
    (item: HandoutItem) => {
      const itemWithChapter: HandoutItem = {
        ...item,
        chapterId: item.chapterId || activeChapterId
      };
      setState((prev) => {
        const exists = prev.handouts.some((h) => h.id === itemWithChapter.id);
        const nextHandouts = exists
          ? prev.handouts.map((h) => (h.id === itemWithChapter.id ? itemWithChapter : h))
          : [itemWithChapter, ...prev.handouts];
        const next = { ...prev, handouts: nextHandouts };
        emitSync({ handouts: nextHandouts });
        onPersistHandouts?.(nextHandouts);
        return next;
      });
      setInspectedHandout((prev) => (prev && prev.id === itemWithChapter.id ? itemWithChapter : prev));
    },
    [emitSync, activeChapterId, onPersistHandouts]
  );

  const deleteHandout = useCallback(
    (id: string) => {
      deletedHandoutIdsRef.current.add(id);
      const removed = stateRef.current.handouts.find((h) => h.id === id);
      const nextHandouts = stateRef.current.handouts.filter((h) => h.id !== id);
      const isCurrentlyPresented =
        stateRef.current.activePresentation?.handout?.id === id ||
        stateRef.current.activePresentation?.handoutId === id;

      setState((prev) => ({
        ...prev,
        handouts: prev.handouts.filter((h) => h.id !== id),
        activePresentation: isCurrentlyPresented ? null : prev.activePresentation
      }));
      emitSync({
        handouts: nextHandouts,
        ...(isCurrentlyPresented ? { activePresentation: null } : {})
      });
      if (isCurrentlyPresented && socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_PRESENT', null);
      }
      onPersistHandouts?.(nextHandouts);
      setInspectedHandout((prev) => (prev && prev.id === id ? null : prev));
      if (removed) {
        toast.success(`Deleted "${removed.title}"`);
      }
    },
    [emitSync, onPersistHandouts, socketRef]
  );

  const revokeHandoutAccess = useCallback(
    (handoutOrId: HandoutItem | string) => {
      const handout =
        typeof handoutOrId === 'string'
          ? stateRef.current.handouts.find((h) => h.id === handoutOrId) || null
          : handoutOrId;
      if (!handout) return;

      const updatedHandout: HandoutItem = {
        ...handout,
        isSharedWithParty: false,
        visibleToCharacterNames: undefined,
        updatedAt: Date.now()
      };
      const isCurrentlyPresented =
        stateRef.current.activePresentation?.handout?.id === updatedHandout.id ||
        stateRef.current.activePresentation?.handoutId === updatedHandout.id;

      setState((prev) => {
        const nextHandouts = prev.handouts.map((h) =>
          h.id === updatedHandout.id ? updatedHandout : h
        );
        emitSync({
          handouts: nextHandouts,
          ...(isCurrentlyPresented ? { activePresentation: null } : {})
        });
        onPersistHandouts?.(nextHandouts);
        return {
          ...prev,
          handouts: nextHandouts,
          activePresentation: isCurrentlyPresented ? null : prev.activePresentation
        };
      });

      if (isCurrentlyPresented && socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_PRESENT', null);
      }
      setInspectedHandout((prev) => (prev && prev.id === updatedHandout.id ? updatedHandout : prev));
      toast.info(`Revoked access to "${handout.title}"`, {
        description: 'Returned to DM Private and hidden from players'
      });
    },
    [emitSync, onPersistHandouts, socketRef]
  );

  const dismissActivePresentation = useCallback(() => {
    setState((prev) => ({ ...prev, activePresentation: null }));
    setInspectedHandout(null);
    if (role === 'dm' && socketRef.current?.connected) {
      socketRef.current.emit('HANDOUT_PRESENT', null);
    }
  }, [role, socketRef]);

  const presentHandoutToPlayers = useCallback(
    (
      handoutOrId: HandoutItem | string | null | undefined,
      targetCharacterNames?: string[] | any,
      options?: { silent?: boolean }
    ) => {
      if (!handoutOrId) {
        dismissActivePresentation();
        return;
      }
      const handout =
        typeof handoutOrId === 'string'
          ? stateRef.current.handouts.find((h) => h.id === handoutOrId) || null
          : handoutOrId;
      if (!handout) return;

      const normalizedTargets: string[] | undefined = Array.isArray(targetCharacterNames)
        ? Array.from(
            new Set(
              targetCharacterNames
                .map((n: any) => (typeof n === 'string' ? n.trim() : ''))
                .filter(Boolean)
            )
          )
        : undefined;
      const finalTargets =
        normalizedTargets && normalizedTargets.length > 0 ? normalizedTargets : undefined;

      const updatedHandout: HandoutItem = {
        ...handout,
        isSharedWithParty: true,
        visibleToCharacterNames: finalTargets,
        updatedAt: Date.now()
      };

      if (options?.silent) {
        setState((prev) => {
          const exists = prev.handouts.some((h) => h.id === updatedHandout.id);
          const nextHandouts = exists
            ? prev.handouts.map((h) => (h.id === updatedHandout.id ? updatedHandout : h))
            : [updatedHandout, ...prev.handouts];
          emitSync({ handouts: nextHandouts });
          onPersistHandouts?.(nextHandouts);
          return {
            ...prev,
            handouts: nextHandouts
          };
        });
        setInspectedHandout((prev) => (prev && prev.id === updatedHandout.id ? updatedHandout : prev));
        const targetDesc = finalTargets
          ? `Unlocked in journal for: ${finalTargets.join(', ')}`
          : 'Unlocked in Party Journal for all players';
        toast.success(`Shared "${handout.title}"!`, { description: targetDesc });
        return;
      }

      const presentation: ActiveHandoutPresentation = {
        handout: updatedHandout,
        handoutId: updatedHandout.id,
        targetCharacterNames: finalTargets,
        presentedAt: Date.now()
      };
      setState((prev) => {
        const exists = prev.handouts.some((h) => h.id === updatedHandout.id);
        const nextHandouts = exists
          ? prev.handouts.map((h) => (h.id === updatedHandout.id ? updatedHandout : h))
          : [updatedHandout, ...prev.handouts];
        emitSync({ handouts: nextHandouts, activePresentation: presentation });
        onPersistHandouts?.(nextHandouts);
        return {
          ...prev,
          handouts: nextHandouts,
          activePresentation: presentation
        };
      });
      if (socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_PRESENT', presentation);
      }
      playHandoutSound('reveal');
      const targetDesc = finalTargets
        ? `Delivered privately to: ${finalTargets.join(', ')}`
        : 'Popped up on all Player Views & unlocked in Party Journal';
      toast.success(`Delivered "${handout.title}"!`, { description: targetDesc });
    },
    [dismissActivePresentation, emitSync, onPersistHandouts, socketRef]
  );

  const submitRiddleGuess = useCallback(
    (handout: HandoutItem, guess: string) => {
      const cleanGuess = guess.trim().toLowerCase();
      const cleanAnswer = (handout.riddleAnswer || '').trim().toLowerCase();
      // Match if exact or if answer words are contained in guess
      const coreAnswer = cleanAnswer.replace(/^(an?|the)\s+/i, '').trim();
      const solved =
        Boolean(coreAnswer) &&
        (cleanGuess === cleanAnswer ||
          cleanGuess === coreAnswer ||
          (coreAnswer.length >= 3 && cleanGuess.includes(coreAnswer)));

      const payload = {
        handoutId: handout.id,
        playerName: currentCharacterName || (role === 'dm' ? 'Dungeon Master' : 'Player'),
        guess: guess.trim(),
        solved
      };

      if (socketRef.current?.connected) {
        socketRef.current.emit('HANDOUT_RIDDLE_GUESS', payload);
      }
      handleRemoteRiddleGuess(payload);
      if (!solved) {
        toast.error(`"${guess.trim()}" — The runes do not react...`);
      }
      return solved;
    },
    [currentCharacterName, role, socketRef, handleRemoteRiddleGuess]
  );

  const saveQuest = useCallback(
    (quest: SharedQuestItem) => {
      setState((prev) => {
        const exists = prev.quests.some((q) => q.id === quest.id);
        const nextQuests = exists
          ? prev.quests.map((q) => (q.id === quest.id ? quest : q))
          : [quest, ...prev.quests];
        emitSync({ quests: nextQuests });
        return { ...prev, quests: nextQuests };
      });
    },
    [emitSync]
  );

  const deleteQuest = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextQuests = prev.quests.filter((q) => q.id !== id);
        emitSync({ quests: nextQuests });
        return { ...prev, quests: nextQuests };
      });
    },
    [emitSync]
  );

  const addOrUpdateJournalEntry = useCallback(
    (entry: SharedJournalEntry) => {
      setState((prev) => {
        const exists = prev.journalEntries.some((j) => j.id === entry.id);
        const nextEntries = exists
          ? prev.journalEntries.map((j) => (j.id === entry.id ? entry : j))
          : [entry, ...prev.journalEntries];
        emitSync({ journalEntries: nextEntries });
        return { ...prev, journalEntries: nextEntries };
      });
      playHandoutSound('note');
    },
    [emitSync]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextEntries = prev.journalEntries.filter((j) => j.id !== id);
        emitSync({ journalEntries: nextEntries });
        return { ...prev, journalEntries: nextEntries };
      });
    },
    [emitSync]
  );

  // Filter handouts visible to current user
  const visibleHandouts = useMemo(() => {
    return state.handouts.filter((h) => isHandoutVisibleToPlayer(h, role, currentCharacterName));
  }, [role, state.handouts, currentCharacterName]);

  return {
    handouts: visibleHandouts,
    allHandouts: state.handouts,
    quests: state.quests,
    journalEntries: state.journalEntries,
    activePresentation: state.activePresentation,
    inspectedHandout,
    setInspectedHandout,
    hasUnreadUpdate,
    clearUnreadUpdate: useCallback(() => setHasUnreadUpdate(false), []),
    saveHandout,
    addOrUpdateHandout: saveHandout,
    deleteHandout,
    presentHandoutToPlayers,
    presentHandoutToTable: presentHandoutToPlayers,
    revokeHandoutAccess,
    markHandoutViewed,
    dismissActivePresentation,
    dismissPresentation: dismissActivePresentation,
    submitRiddleGuess,
    saveQuest,
    addOrUpdateQuest: saveQuest,
    deleteQuest,
    addOrUpdateJournalEntry,
    deleteJournalEntry,
    emitFullSync,
    handleRemoteSync,
    handleRemotePresent,
    handleRemoteRiddleGuess,
    handleRemoteHandoutViewed
  };
}

const CATEGORY_META: Record<
  HandoutCategory,
  { label: string; icon: React.FC<{ className?: string }>; badgeClass: string }
> = {
  letter: {
    label: 'Letter / Scroll',
    icon: Scroll,
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
  },
  riddle: {
    label: 'Riddle',
    icon: KeyRound,
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  },
  puzzle: {
    label: 'Puzzle / Enigma',
    icon: Sparkles,
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
  },
  secret: {
    label: 'Secret / Clue',
    icon: Lock,
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  },
  prop: {
    label: 'Visual Prop / Art',
    icon: ImageIcon,
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40'
  },
  tome: {
    label: 'Ancient Tome',
    icon: Feather,
    badgeClass: 'bg-amber-600/20 text-amber-200 border-amber-600/40'
  },
  map: {
    label: 'Regional / Lore Map',
    icon: MapIcon,
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
  },
  lore: {
    label: 'Tome / Codex',
    icon: BookOpen,
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  }
};

/**
 * Reusable DM Delivery Dialog: Choose All Players or Specific Individual Players
 * Supports both live spotlight popup delivery and quiet journal-only sharing.
 */
export const HandoutDeliveryDialog: React.FC<{
  handout: HandoutItem | null;
  recipientOptions: HandoutRecipientOption[];
  onClose: () => void;
  onDeliver: (
    handout: HandoutItem,
    targetCharacterNames?: string[],
    options?: { silent?: boolean }
  ) => void;
  onRevoke?: (handout: HandoutItem) => void;
}> = ({ handout, recipientOptions, onClose, onDeliver, onRevoke }) => {
  const [audienceMode, setAudienceMode] = useState<'all' | 'selected'>('all');
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [customNameInput, setCustomNameInput] = useState('');

  useEffect(() => {
    if (!handout) return;
    const existing = handout.visibleToCharacterNames || [];
    if (existing.length > 0) {
      setAudienceMode('selected');
      setSelectedNames(existing);
    } else {
      setAudienceMode('all');
      setSelectedNames([]);
    }
    setCustomNameInput('');
  }, [handout?.id, handout?.updatedAt]);

  useEffect(() => {
    if (!handout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handout, onClose]);

  const mergedRecipients = useMemo(() => {
    const map = new Map<string, HandoutRecipientOption>();
    recipientOptions.forEach((opt) => {
      const key = normalizeRecipientName(opt.name);
      if (key && !map.has(key)) map.set(key, opt);
    });
    selectedNames.forEach((name) => {
      const key = normalizeRecipientName(name);
      if (key && !map.has(key)) {
        map.set(key, { name });
      }
    });
    return Array.from(map.values());
  }, [recipientOptions, selectedNames]);

  if (!handout) return null;

  const toggleRecipient = (name: string) => {
    const norm = normalizeRecipientName(name);
    setSelectedNames((prev) => {
      const exists = prev.some((n) => normalizeRecipientName(n) === norm);
      return exists ? prev.filter((n) => normalizeRecipientName(n) !== norm) : [...prev, name];
    });
  };

  const handleAddCustomName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customNameInput.trim();
    if (!cleaned) return;
    const norm = normalizeRecipientName(cleaned);
    setSelectedNames((prev) =>
      prev.some((n) => normalizeRecipientName(n) === norm) ? prev : [...prev, cleaned]
    );
    setCustomNameInput('');
  };

  const canDeliver = audienceMode === 'all' || selectedNames.length > 0;
  const effectiveTargets = audienceMode === 'selected' ? selectedNames : undefined;

  return (
    <div
      id="handout-delivery-dialog"
      className="fixed inset-0 z-[520] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-zinc-950 border border-amber-500/40 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
              <Send className="w-3 h-3" />
              <span>Deliver Handout</span>
            </div>
            <h3 className="text-sm font-bold text-white truncate mt-0.5">{handout.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Audience Mode Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAudienceMode('all')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                audienceMode === 'all'
                  ? 'bg-amber-500/15 border-amber-400/70 text-amber-100 shadow-inner'
                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                <span>All Players</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 leading-snug">
                Show to the whole party &amp; TV table
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAudienceMode('selected')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                audienceMode === 'selected'
                  ? 'bg-indigo-500/20 border-indigo-400/70 text-indigo-100 shadow-inner'
                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Select Players</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 leading-snug">
                Private whisper to chosen characters
              </p>
            </button>
          </div>

          {/* Read Receipts Summary (if players have viewed this handout) */}
          {handout.viewedByCharacterNames && handout.viewedByCharacterNames.length > 0 && (
            <div className="px-3 py-2 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2 text-[11px] font-mono text-emerald-300">
              <Eye className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">
                <strong>Seen by:</strong> {handout.viewedByCharacterNames.join(', ')}
              </span>
            </div>
          )}

          {/* Individual Player Checklist */}
          {audienceMode === 'selected' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
                  Recipients ({selectedNames.length} selected)
                </span>
                {mergedRecipients.length > 0 && (
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setSelectedNames(mergedRecipients.map((r) => r.name))}
                      className="text-indigo-300 hover:text-indigo-200 cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-zinc-700">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedNames([])}
                      className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {mergedRecipients.length > 0 ? (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {mergedRecipients.map((recipient) => {
                    const isChecked = selectedNames.some(
                      (n) => normalizeRecipientName(n) === normalizeRecipientName(recipient.name)
                    );
                    const hasViewed = (handout.viewedByCharacterNames || []).some(
                      (n) => normalizeRecipientName(n) === normalizeRecipientName(recipient.name)
                    );
                    return (
                      <button
                        key={recipient.name}
                        type="button"
                        onClick={() => toggleRecipient(recipient.name)}
                        className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-indigo-500/20 border-indigo-400/60 text-white'
                            : 'bg-zinc-900/70 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {recipient.avatarUrl ? (
                            <img
                              src={recipient.avatarUrl}
                              alt={recipient.name}
                              className="w-7 h-7 rounded-full object-cover border border-zinc-700 shrink-0"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[11px] font-mono font-bold text-indigo-300 shrink-0">
                              {recipient.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate flex items-center gap-1.5">
                              <span>{recipient.name}</span>
                              {recipient.isOnMap && (
                                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  On Map
                                </span>
                              )}
                              {hasViewed && (
                                <span
                                  className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-sky-500/20 text-sky-300 border border-sky-500/40"
                                  title={`${recipient.name} has opened this handout`}
                                >
                                  ✓ Seen
                                </span>
                              )}
                            </div>
                            {(recipient.playerName || recipient.classLevel) && (
                              <div className="text-[10px] text-zinc-400 truncate">
                                {[recipient.playerName, recipient.classLevel].filter(Boolean).join(' • ')}
                              </div>
                            )}
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            isChecked
                              ? 'bg-indigo-500 border-indigo-400 text-white'
                              : 'bg-zinc-950 border-zinc-700 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400 font-mono text-center">
                  No party characters found yet. Add a character name below:
                </div>
              )}

              {/* Quick manual character name entry fallback */}
              <form onSubmit={handleAddCustomName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customNameInput}
                  onChange={(e) => setCustomNameInput(e.target.value)}
                  placeholder="Add character name..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-400 font-mono"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono font-bold cursor-pointer"
                >
                  + Add
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-zinc-900/80 border-t border-zinc-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!canDeliver}
              onClick={() => {
                onDeliver(handout, effectiveTargets, { silent: true });
                onClose();
              }}
              className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-200 text-xs font-mono font-bold border border-zinc-700 cursor-pointer flex items-center gap-1.5"
              title="Unlock in recipients' Handouts Journal without popping up a fullscreen modal"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Journal Only</span>
            </button>

            <button
              type="button"
              disabled={!canDeliver}
              onClick={() => {
                onDeliver(handout, effectiveTargets, { silent: false });
                onClose();
              }}
              className={`px-4 py-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed font-mono font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                audienceMode === 'selected'
                  ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {audienceMode === 'all'
                  ? 'Deliver to All Players'
                  : `Deliver to ${selectedNames.length} Player${selectedNames.length === 1 ? '' : 's'}`}
              </span>
            </button>
          </div>

          {handout.isSharedWithParty && onRevoke && (
            <button
              type="button"
              onClick={() => {
                onRevoke(handout);
                onClose();
              }}
              className="w-full py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              title="Pull this handout back to DM Private and hide it from all players"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Revoke Access (Return to DM Private)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Fullscreen Interactive Spotlight Viewer for Letters, Riddles, Props & Maps
 */
export const HandoutSpotlightModal: React.FC<{
  handout?: HandoutItem | null;
  presentation?: ActiveHandoutPresentation | null;
  handouts?: HandoutItem[];
  role: 'dm' | 'player';
  currentCharacterName?: string;
  recipientOptions?: HandoutRecipientOption[];
  onClose?: () => void;
  onDismiss?: () => void;
  onUpdatePresentation?: (patch: any) => void;
  onPresentToPlayers?: (
    handout: HandoutItem,
    targetCharacterNames?: string[],
    options?: { silent?: boolean }
  ) => void;
  onRevokeHandout?: (handout: HandoutItem) => void;
  onUpdateHandout?: (updated: HandoutItem) => void;
  onSubmitRiddleGuess?: (handout: HandoutItem, guess: string) => boolean;
  onNarrateText?: (text: string) => void;
}> = ({
  handout: directHandout,
  presentation,
  handouts = [],
  role,
  recipientOptions = [],
  onClose: directOnClose,
  onDismiss,
  onPresentToPlayers,
  onRevokeHandout,
  onUpdateHandout,
  onSubmitRiddleGuess,
  onNarrateText
}) => {
  const handout = directHandout || (presentation ? (presentation.handout || handouts.find(h => h.id === presentation.handoutId || h.id === (presentation as any).handout?.id)) : null) || null;
  const onClose = directOnClose || onDismiss || (() => {});
  const [imageZoom, setImageZoom] = useState(1);
  const [guessInput, setGuessInput] = useState('');
  const [showDeliveryDialog, setShowDeliveryDialog] = useState(false);

  useEffect(() => {
    setImageZoom(1);
    setGuessInput('');
    setShowDeliveryDialog(false);
  }, [handout?.id]);

  if (!handout) return null;

  const isParchment = handout.themeStyle === 'parchment' || handout.themeStyle === 'royal_decree';
  const isStone = handout.themeStyle === 'stone_tablet';
  const isArcane = handout.themeStyle === 'arcane_tome';
  const hints = handout.riddleHints || [];
  const revealedHints = handout.revealedHintCount || 0;

  return (
    <div
      id="handout-spotlight-modal"
      className="fixed inset-0 z-[450] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-3xl overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.95)] border-2 transition-all ${
          isParchment
            ? 'bg-gradient-to-b from-[#f6ead4] via-[#eddab8] to-[#dec396] text-stone-900 border-amber-700/80'
            : isStone
            ? 'bg-gradient-to-b from-zinc-800 via-stone-900 to-zinc-950 text-stone-100 border-purple-500/50 shadow-[0_0_50px_rgba(168,85,247,0.25)]'
            : isArcane
            ? 'bg-gradient-to-b from-indigo-950 via-slate-950 to-zinc-950 text-indigo-100 border-indigo-400/50 shadow-[0_0_50px_rgba(99,102,241,0.3)]'
            : 'bg-zinc-950/95 text-zinc-100 border-amber-500/40'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div
          className={`px-5 py-3 flex items-center justify-between border-b shrink-0 ${
            isParchment
              ? 'bg-amber-950/10 border-amber-900/20 text-stone-800'
              : 'bg-zinc-900/80 border-zinc-800 text-zinc-300'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                isParchment
                  ? 'bg-amber-900/15 text-amber-950 border-amber-800/40'
                  : CATEGORY_META[handout.category].badgeClass
              }`}
            >
              {CATEGORY_META[handout.category].label}
            </span>
            {handout.visibleToCharacterNames && handout.visibleToCharacterNames.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                Whisper: {handout.visibleToCharacterNames.join(', ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onNarrateText && handout.content && (
              <button
                type="button"
                onClick={() => onNarrateText(`${handout.title}. ${handout.content}`)}
                className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  isParchment
                    ? 'bg-amber-900/20 hover:bg-amber-900/30 text-amber-950 border-amber-800/40'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-amber-300 border-zinc-700'
                }`}
                title="Read Aloud with AI Narration"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Read Aloud</span>
              </button>
            )}

            {role === 'dm' && onPresentToPlayers && (
              <button
                type="button"
                onClick={() => setShowDeliveryDialog(true)}
                className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                title="Deliver to all players or select specific players"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Deliver</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                isParchment ? 'hover:bg-amber-900/20 text-stone-700' : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'
              }`}
              title="Close (Escape)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Handout Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 select-text">
          {/* Title & Subtitle Header */}
          <div className="text-center space-y-1.5 border-b pb-4 border-current/15">
            <h2
              className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                isParchment ? 'font-serif text-stone-900' : isStone ? 'font-mono uppercase tracking-widest text-purple-200' : 'font-serif text-amber-200'
              }`}
            >
              {handout.title}
            </h2>
            {handout.subtitle && (
              <p
                className={`text-xs sm:text-sm italic ${
                  isParchment ? 'text-stone-700' : 'text-zinc-400'
                }`}
              >
                {handout.subtitle}
              </p>
            )}
          </div>

          {/* Interactive Zoomable Visual Prop / Map Image */}
          {handout.imageUrl && (
            <div className="space-y-2">
              <div className="relative rounded-2xl overflow-hidden border border-black/30 bg-black/40 max-h-[52vh] overflow-auto flex items-center justify-center p-2">
                <img
                  src={handout.imageUrl}
                  alt={handout.title}
                  style={{
                    transform: `scale(${imageZoom})`,
                    transformOrigin: 'center center',
                    transition: 'transform 0.2s ease'
                  }}
                  className="max-w-full max-h-[48vh] object-contain rounded-lg shadow-xl"
                />
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                  className="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-xs font-mono flex items-center gap-1 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" /> Zoom Out
                </button>
                <span className="text-xs font-mono opacity-75">{Math.round(imageZoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)))}
                  className="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-xs font-mono flex items-center gap-1 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" /> Zoom In
                </button>
                {imageZoom !== 1 && (
                  <button
                    type="button"
                    onClick={() => setImageZoom(1)}
                    className="px-2 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-xs font-mono flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Main Calligraphic / Runic Text Content */}
          {handout.content && (
            <div
              className={`whitespace-pre-wrap leading-relaxed ${
                isParchment
                  ? 'font-serif text-base sm:text-lg text-stone-900 px-2 sm:px-6'
                  : isStone
                  ? 'font-serif text-lg sm:text-xl text-center italic text-purple-100 bg-zinc-950/70 border border-purple-500/30 rounded-2xl p-6 shadow-inner'
                  : 'font-sans text-sm sm:text-base text-zinc-200 px-2'
              }`}
            >
              {handout.content}
            </div>
          )}

          {/* Signature & Wax Seal for Letters / Decrees */}
          {(handout.signature || handout.sealText) && (
            <div className="flex items-center justify-between pt-4 px-4">
              {handout.sealText ? (
                <div className="flex items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-700 via-red-800 to-rose-950 border-2 border-red-400/50 shadow-[0_4px_15px_rgba(185,28,28,0.6)] flex items-center justify-center text-amber-200 font-serif font-bold text-sm tracking-widest select-none">
                    {handout.sealText.slice(0, 3).toUpperCase()}
                  </div>
                  <span className="text-[11px] uppercase tracking-widest opacity-70 font-mono">
                     Official Wax Seal
                  </span>
                </div>
              ) : (
                <div />
              )}
              {handout.signature && (
                <div
                  className={`text-lg sm:text-xl italic font-serif font-bold ${
                    isParchment ? 'text-stone-800' : 'text-amber-300'
                  }`}
                >
                  {handout.signature}
                </div>
              )}
            </div>
          )}

          {/* Riddle Interactive Module (Hints, Player Guess Box, & Answer Unlock) */}
          {handout.category === 'riddle' && (
            <div className="space-y-4 pt-2 border-t border-purple-500/30">
              {/* Hints Section */}
              {hints.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      Clues & Hints ({Math.min(revealedHints, hints.length)} / {hints.length} Revealed)
                    </span>
                    {role === 'dm' && onUpdateHandout && revealedHints < hints.length && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = {
                            ...handout,
                            revealedHintCount: revealedHints + 1,
                            updatedAt: Date.now()
                          };
                          onUpdateHandout(updated);
                          toast.info(`Revealed Hint #${revealedHints + 1} to players`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/50 text-xs font-mono font-bold cursor-pointer"
                      >
                        + Reveal Next Hint to Party
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {hints.map((hint, idx) => {
                      const isUnlocked = idx < revealedHints || role === 'dm';
                      if (!isUnlocked) {
                        return (
                          <div
                            key={idx}
                            className="px-3.5 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs font-mono text-zinc-500 flex items-center gap-2"
                          >
                            <Lock className="w-3.5 h-3.5 text-zinc-600" />
                            <span>Hint #{idx + 1} (Locked by Dungeon Master)</span>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={idx}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-mono flex items-center justify-between ${
                            idx < revealedHints
                              ? 'bg-purple-950/40 border-purple-500/40 text-purple-200'
                              : 'bg-zinc-900/80 border-zinc-700 text-zinc-400'
                          }`}
                        >
                          <span>
                            <strong>Hint #{idx + 1}:</strong> {hint}
                          </span>
                          {role === 'dm' && idx >= revealedHints && (
                            <span className="text-[10px] text-zinc-500 uppercase ml-2">(DM Preview)</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Riddle Solution / Guess Box */}
              {handout.isAnswerRevealed ? (
                <div className="p-4 rounded-2xl bg-emerald-950/60 border-2 border-emerald-400/70 text-center space-y-1 shadow-[0_0_25px_rgba(16,185,129,0.25)]">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                    ✨ Ancient Mechanism Unlocked — Riddle Solved
                  </div>
                  <div className="text-xl font-bold font-serif text-emerald-200">
                    Answer: {handout.riddleAnswer || 'Solved'}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {onSubmitRiddleGuess && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!guessInput.trim()) return;
                        const ok = onSubmitRiddleGuess(handout, guessInput);
                        if (ok) setGuessInput('');
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={guessInput}
                        onChange={(e) => setGuessInput(e.target.value)}
                        placeholder="Speak your answer to the inscription..."
                        className="flex-1 bg-zinc-950/90 border border-purple-500/40 rounded-xl px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-400 font-mono"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono font-bold text-xs cursor-pointer shadow-lg shadow-purple-950/50"
                      >
                        Speak Answer
                      </button>
                    </form>
                  )}

                  {role === 'dm' && (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-950/80 border border-amber-500/30 text-xs font-mono">
                      <span className="text-amber-300">
                        <strong>DM Solution:</strong> {handout.riddleAnswer || 'None set'}
                      </span>
                      {onUpdateHandout && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...handout, isAnswerRevealed: true, updatedAt: Date.now() };
                            onUpdateHandout(updated);
                            playHandoutSound('solve');
                            toast.success('Riddle solution revealed to party!');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 font-bold cursor-pointer"
                        >
                          Unlock / Reveal Solution
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* DM-Only Secret Notes Box */}
          {role === 'dm' && handout.dmSecretNotes && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-mono space-y-1 ${
                isParchment
                  ? 'bg-amber-950/90 text-amber-100 border-amber-700'
                  : 'bg-zinc-900/95 text-amber-200 border-amber-500/40'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                <Lock className="w-3 h-3" />
                <span>DM Secret Notes (Hidden from Players)</span>
              </div>
              <p className="leading-relaxed whitespace-pre-wrap">{handout.dmSecretNotes}</p>
            </div>
          )}
        </div>
      </div>

      {role === 'dm' && showDeliveryDialog && onPresentToPlayers && (
        <HandoutDeliveryDialog
          handout={handout}
          recipientOptions={recipientOptions}
          onClose={() => setShowDeliveryDialog(false)}
          onDeliver={(h, targets, opts) => onPresentToPlayers(h, targets, opts)}
          onRevoke={onRevokeHandout}
        />
      )}
    </div>
  );
};

/**
 * Main Stand-Alone Handouts, Visual Props & Shared Party Journal Modal
 */
export const HandoutsJournalModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  role: 'dm' | 'player';
  currentAuthorName?: string;
  currentCharacterName?: string;
  availableCharacterNames?: string[];
  partyCharacters?: any[];
  recipientOptions?: HandoutRecipientOption[];
  handouts: HandoutItem[];
  quests: SharedQuestItem[];
  journalEntries: SharedJournalEntry[];
  activePresentation?: any;
  activeChapterId?: string;
  activeSceneId?: string;
  activeChapterTitle?: string;
  activeSceneTitle?: string;
  onSaveHandout: (item: HandoutItem) => void;
  onDeleteHandout: (id: string) => void;
  onPresentHandout?: (
    item: HandoutItem,
    targetCharacterNames?: string[],
    options?: { silent?: boolean }
  ) => void;
  onRevokeHandout?: (item: HandoutItem) => void;
  onMarkHandoutViewed?: (handoutId: string) => void;
  onInspectHandout?: (item: HandoutItem) => void;
  onSaveQuest: (quest: SharedQuestItem) => void;
  onDeleteQuest: (id: string) => void;
  onSaveJournalEntry: (entry: SharedJournalEntry) => void;
  onDeleteJournalEntry: (id: string) => void;
  onSubmitRiddleGuess?: (handout: HandoutItem, guess: string) => boolean;
}> = ({
  isOpen,
  onClose,
  role,
  currentAuthorName: explicitAuthorName,
  currentCharacterName,
  availableCharacterNames: explicitCharNames,
  partyCharacters = [],
  recipientOptions: explicitRecipientOptions,
  handouts,
  quests,
  journalEntries,
  activeChapterId,
  activeSceneId,
  activeChapterTitle,
  activeSceneTitle,
  onSaveHandout,
  onDeleteHandout,
  onPresentHandout,
  onRevokeHandout,
  onMarkHandoutViewed,
  onInspectHandout: externalInspectHandout,
  onSaveQuest,
  onDeleteQuest,
  onSaveJournalEntry,
  onDeleteJournalEntry,
  onSubmitRiddleGuess
}) => {
  // Built-in inspect viewer so clicking a handout always opens it (for players and DM)
  const [inspectedHandoutId, setInspectedHandoutId] = useState<string | null>(null);
  const [deliveringHandout, setDeliveringHandout] = useState<HandoutItem | null>(null);
  const onInspectHandout = (item: HandoutItem) => {
    if (role === 'player') {
      onMarkHandoutViewed?.(item.id);
    }
    if (externalInspectHandout) externalInspectHandout(item);
    else setInspectedHandoutId(item.id);
  };
  const inspectedHandout = inspectedHandoutId ? handouts.find((h) => h.id === inspectedHandoutId) || null : null;
  const currentAuthorName = explicitAuthorName || currentCharacterName || (role === 'dm' ? 'Dungeon Master' : 'Player');
  const resolvedRecipientOptions = useMemo<HandoutRecipientOption[]>(() => {
    const map = new Map<string, HandoutRecipientOption>();
    const addOption = (opt: HandoutRecipientOption) => {
      const key = normalizeRecipientName(opt.name);
      if (!key) return;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, opt);
      } else {
        map.set(key, {
          ...existing,
          ...opt,
          avatarUrl: existing.avatarUrl || opt.avatarUrl,
          playerName: existing.playerName || opt.playerName,
          classLevel: existing.classLevel || opt.classLevel,
          isOnMap: Boolean(existing.isOnMap || opt.isOnMap)
        });
      }
    };
    (explicitRecipientOptions || []).forEach(addOption);
    (partyCharacters || []).forEach((c: any) => {
      if (c?.name) {
        addOption({
          name: c.name,
          playerName: c.playerName,
          avatarUrl: c.avatarUrl || c.url || c.imageUrl,
          classLevel: c.classLevel
        });
      }
    });
    (explicitCharNames || []).forEach((name) => {
      if (name) addOption({ name });
    });
    return Array.from(map.values());
  }, [explicitRecipientOptions, partyCharacters, explicitCharNames]);
  const [activeTab, setActiveTab] = useState<'handouts' | 'quests' | 'journal'>('handouts');
  const [categoryFilter, setCategoryFilter] = useState<HandoutCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Handout Editor State (DM)
  const [editingHandout, setEditingHandout] = useState<HandoutItem | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [whisperTargets, setWhisperTargets] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quest Editor State
  const [newQuestTitle, setNewQuestTitle] = useState('');
  const [newQuestGiver, setNewQuestGiver] = useState('');
  const [newQuestDesc, setNewQuestDesc] = useState('');
  const [newQuestMain, setNewQuestMain] = useState(true);

  // Journal Entry Editor State
  const [newJournalTitle, setNewJournalTitle] = useState('');
  const [newJournalCategory, setNewJournalCategory] = useState<'clue' | 'npc' | 'location' | 'session_log'>('clue');
  const [newJournalContent, setNewJournalContent] = useState('');

  const [filterActiveChapterOnly, setFilterActiveChapterOnly] = useState<boolean>(true);

  if (!isOpen) return null;

  const filteredHandouts = handouts.filter((h) => {
    // If filtering to active chapter and activeChapterId is present:
    if (filterActiveChapterOnly && activeChapterId) {
      // Show if tied to this chapter, or legacy unassigned handout without chapterId
      if (h.chapterId && h.chapterId !== activeChapterId) return false;
    }
    if (categoryFilter !== 'all' && h.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        h.title.toLowerCase().includes(q) ||
        (h.subtitle || '').toLowerCase().includes(q) ||
        h.content.toLowerCase().includes(q) ||
        (h.roomNumbers || []).some((r) => r.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleStartNewHandout = (presetCategory: HandoutCategory = 'letter') => {
    const defaultTheme: Record<HandoutCategory, HandoutThemeStyle> = {
      letter: 'parchment',
      riddle: 'stone_tablet',
      puzzle: 'stone_tablet',
      secret: 'dark_obsidian',
      prop: 'dark_obsidian',
      tome: 'arcane_tome',
      map: 'parchment',
      lore: 'arcane_tome'
    };
    setWhisperTargets([]);
    setEditingHandout({
      id: `handout_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title:
        presetCategory === 'letter'
          ? 'Sealed Parchment Missive'
          : presetCategory === 'riddle'
          ? 'Ancient Stone Inscription'
          : presetCategory === 'puzzle'
          ? 'Cryptic Vault Mechanism'
          : presetCategory === 'secret'
          ? 'Concealed Note / Diary Excerpt'
          : presetCategory === 'prop'
          ? 'Mysterious Artifact'
          : presetCategory === 'tome'
          ? 'Decipherable Ancient Grimoire'
          : presetCategory === 'map'
          ? 'Recovered Regional Map'
          : 'Tome of Forgotten Lore',
      subtitle: '',
      category: presetCategory,
      themeStyle: defaultTheme[presetCategory],
      content: '',
      imageUrl: '',
      chapterId: activeChapterId,
      sceneId: activeSceneId,
      sceneTitle: activeSceneTitle,
      roomNumbers: [],
      signature: presetCategory === 'letter' ? '— Unknown Benefactor' : '',
      sealText: presetCategory === 'letter' ? '👑' : '',
      riddleHints: (presetCategory === 'riddle' || presetCategory === 'puzzle') ? ['First clue...'] : [],
      revealedHintCount: 0,
      riddleAnswer: '',
      isAnswerRevealed: false,
      isSharedWithParty: false,
      dmSecretNotes: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  };

  const handleUploadPropImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingHandout) return;
    setIsUploadingImage(true);
    try {
      const asset = await uploadAndRegisterAsset(file, 'map');
      setEditingHandout((prev) => (prev ? { ...prev, imageUrl: asset.url } : null));
      toast.success(`Uploaded image for "${editingHandout.title}"`);
    } catch (err) {
      console.error('Failed to upload handout image:', err);
      toast.error('Failed to upload handout image');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      id="handouts-journal-modal"
      className="fixed inset-0 z-[400] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[88dvh] bg-zinc-950/95 border border-amber-500/40 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <Scroll className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white font-mono tracking-tight flex items-center gap-2">
                <span>Handouts, Visual Props & Party Journal</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {role === 'dm' ? 'DM Control Studio' : 'Player Codex'}
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Share parchment letters, stone riddles, portraits, regional maps, and collaborative party notes
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-2xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab('handouts')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'handouts'
                  ? 'bg-amber-500 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Scroll className="w-3.5 h-3.5" />
              <span>Handouts & Props ({handouts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quests')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'quests'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Quests ({quests.filter((q) => q.status === 'active').length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('journal')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'journal'
                  ? 'bg-sky-500 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Feather className="w-3.5 h-3.5" />
              <span>Shared Notes ({journalEntries.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close Window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB 1: HANDOUTS, LETTERS, RIDDLES & VISUAL PROPS          */}
        {/* ========================================================= */}
        {activeTab === 'handouts' && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* Left Column: Filter Bar & Handout Cards Grid */}
            <div className="flex-1 flex flex-col overflow-hidden border-r border-zinc-800/80">
              {/* Toolbar: Category Filter + Quick Create Buttons for DM */}
              <div className="p-3.5 bg-zinc-900/50 border-b border-zinc-800/80 space-y-2.5 shrink-0">
                {activeChapterTitle && (
                  <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-indigo-500/20 text-indigo-300">
                        <MapIcon className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <div className="font-bold text-zinc-100 flex items-center gap-1.5">
                          <span>Chapter:</span>
                          <span className="text-indigo-300">{activeChapterTitle}</span>
                          {activeSceneTitle && (
                            <span className="text-zinc-400 font-normal">({activeSceneTitle})</span>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {filteredHandouts.length} item(s) tied to current chapter.
                        </div>
                      </div>
                    </div>
                    {role === 'dm' && activeChapterId && (
                      <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={filterActiveChapterOnly}
                          onChange={(e) => setFilterActiveChapterOnly(e.target.checked)}
                          className="rounded border-zinc-700 bg-zinc-900 text-indigo-500 focus:ring-0"
                        />
                        <span>Active Chapter Only</span>
                      </label>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    {(['all', 'letter', 'riddle', 'puzzle', 'secret', 'prop', 'tome', 'map', 'lore'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer border ${
                          categoryFilter === cat
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                            : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                        }`}
                      >
                        {cat === 'all' ? 'All Items' : CATEGORY_META[cat].label.split('/')[0].trim()}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-48">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter handouts..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/50 font-mono"
                    />
                  </div>
                </div>

                {/* DM Quick-Create Preset Bar */}
                {role === 'dm' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-800/70">
                    <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold mr-1">
                      + New Prop:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('letter')}
                      className="px-2 py-0.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Scroll className="w-3 h-3" /> Letter
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('riddle')}
                      className="px-2 py-0.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" /> Riddle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('puzzle')}
                      className="px-2 py-0.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Puzzle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('secret')}
                      className="px-2 py-0.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Lock className="w-3 h-3" /> Secret
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('prop')}
                      className="px-2 py-0.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ImageIcon className="w-3 h-3" /> Prop
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('tome')}
                      className="px-2 py-0.5 rounded-xl bg-amber-600/15 hover:bg-amber-600/25 text-amber-200 border border-amber-600/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Feather className="w-3 h-3" /> Tome
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('map')}
                      className="px-2 py-0.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <MapIcon className="w-3 h-3" /> Map
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartNewHandout('lore')}
                      className="px-2 py-0.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" /> Lore
                    </button>
                  </div>
                )}
              </div>

              {/* Handouts List */}
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start">
                {filteredHandouts.length === 0 ? (
                  <div className="col-span-full py-16 text-center space-y-2 text-zinc-500 font-mono">
                    <Scroll className="w-8 h-8 mx-auto text-zinc-600" />
                    <div className="text-sm font-bold text-zinc-400">
                      {role === 'dm'
                        ? 'No handouts match this filter yet.'
                        : 'The Dungeon Master has not shared any handouts yet.'}
                    </div>
                  </div>
                ) : (
                  filteredHandouts.map((item) => {
                    const meta = CATEGORY_META[item.category];
                    const Icon = meta.icon;
                    return (
                      <div
                        key={item.id}
                        className="group bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-all shadow-md"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 ${meta.badgeClass}`}
                              >
                                <Icon className="w-3 h-3" />
                                {meta.label}
                              </span>
                              {item.roomNumbers && item.roomNumbers.length > 0 && (
                                <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                                  Room {item.roomNumbers.join(', ')}
                                </span>
                              )}
                              {role === 'dm' &&
                                item.isSharedWithParty &&
                                item.viewedByCharacterNames &&
                                item.viewedByCharacterNames.length > 0 && (
                                  <span
                                    className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-sky-500/15 text-sky-300 border border-sky-500/35 flex items-center gap-1"
                                    title={`Seen by: ${item.viewedByCharacterNames.join(', ')}`}
                                  >
                                    <Eye className="w-3 h-3" />
                                    Seen ({item.viewedByCharacterNames.length})
                                  </span>
                                )}
                            </div>

                            {role === 'dm' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSaveHandout({
                                    ...item,
                                    isSharedWithParty: !item.isSharedWithParty,
                                    updatedAt: Date.now()
                                  })
                                }
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 cursor-pointer ${
                                  !item.isSharedWithParty
                                    ? 'bg-zinc-800 text-zinc-400 border-zinc-700'
                                    : item.visibleToCharacterNames && item.visibleToCharacterNames.length > 0
                                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                }`}
                                title={
                                  !item.isSharedWithParty
                                    ? 'DM Private — click to share with players'
                                    : item.visibleToCharacterNames && item.visibleToCharacterNames.length > 0
                                    ? `Private to: ${item.visibleToCharacterNames.join(', ')} — click to hide`
                                    : 'Shared with All Players — click to hide'
                                }
                              >
                                {!item.isSharedWithParty ? (
                                  <>
                                    <EyeOff className="w-3 h-3" /> DM Private
                                  </>
                                ) : item.visibleToCharacterNames && item.visibleToCharacterNames.length > 0 ? (
                                  <>
                                    <UserCheck className="w-3 h-3" />
                                    {item.visibleToCharacterNames.length === 1
                                      ? item.visibleToCharacterNames[0]
                                      : `${item.visibleToCharacterNames.length} Players`}
                                  </>
                                ) : (
                                  <>
                                    <Globe className="w-3 h-3" /> All Players
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {item.imageUrl && (
                            <div
                              onClick={() => onInspectHandout(item)}
                              className="w-full h-32 rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 cursor-pointer"
                            >
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          )}

                          <div>
                            <h3
                              onClick={() => onInspectHandout(item)}
                              className="text-sm font-bold text-zinc-100 group-hover:text-amber-300 transition-colors cursor-pointer line-clamp-1"
                            >
                              {item.title}
                            </h3>
                            {item.subtitle && (
                              <div className="text-[11px] text-zinc-400 italic line-clamp-1">{item.subtitle}</div>
                            )}
                            {item.content && (
                              <p className="text-xs text-zinc-400 line-clamp-3 mt-1 font-serif leading-relaxed">
                                {item.content}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectHandout(item)}
                            className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3 text-amber-400" />
                            <span>Inspect</span>
                          </button>

                          {role === 'dm' && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDeliveringHandout(item)}
                                className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/40 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                                title="Deliver to all players or select specific players"
                              >
                                <Send className="w-3 h-3" />
                                <span>Deliver</span>
                                <ChevronDown className="w-3 h-3 opacity-80" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHandout(item);
                                  setWhisperTargets(item.visibleToCharacterNames || []);
                                }}
                                className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
                                title="Edit Handout"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteHandout(item.id)}
                                className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/25 text-red-400 cursor-pointer"
                                title="Delete Handout"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column (DM Only): Live Handout & Prop Creator / Editor */}
            {role === 'dm' && editingHandout && (
              <div className="w-full md:w-[410px] bg-zinc-900/90 p-4 overflow-y-auto space-y-3.5 shrink-0">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <span className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
                    Configure Handout / Prop
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingHandout(null)}
                    className="text-zinc-400 hover:text-white text-xs font-mono cursor-pointer"
                  >
                    Close Editor ×
                  </button>
                </div>

                {/* Category & Visual Theme */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                      Prop Type
                    </label>
                    <select
                      value={editingHandout.category}
                      onChange={(e) =>
                        setEditingHandout({
                          ...editingHandout,
                          category: e.target.value as HandoutCategory
                        })
                      }
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-mono"
                    >
                      <option value="letter">📜 Letter / Missive</option>
                      <option value="riddle">🧩 Riddle</option>
                      <option value="puzzle">✨ Puzzle / Enigma</option>
                      <option value="secret">🔒 Secret / Concealed Clue</option>
                      <option value="prop">🖼️ Visual Prop / Relic</option>
                      <option value="tome">🪶 Ancient Tome / Grimoire</option>
                      <option value="map">🗺️ Regional / Overland Map</option>
                      <option value="lore">📖 Lore / Codex</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                      Visual Frame Style
                    </label>
                    <select
                      value={editingHandout.themeStyle}
                      onChange={(e) =>
                        setEditingHandout({
                          ...editingHandout,
                          themeStyle: e.target.value as HandoutThemeStyle
                        })
                      }
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-mono"
                    >
                      <option value="parchment">Aged Parchment</option>
                      <option value="stone_tablet">Carved Stone Tablet</option>
                      <option value="arcane_tome">Arcane Grimoire</option>
                      <option value="royal_decree">Royal Decree</option>
                      <option value="dark_obsidian">Obsidian Frame</option>
                    </select>
                  </div>
                </div>

                {/* Title & Subtitle */}
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={editingHandout.title}
                      onChange={(e) => setEditingHandout({ ...editingHandout, title: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                      placeholder="e.g., Letter from Lord Neverember"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                      Subtitle / Provenance (Optional)
                    </label>
                    <input
                      type="text"
                      value={editingHandout.subtitle || ''}
                      onChange={(e) => setEditingHandout({ ...editingHandout, subtitle: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-300 font-mono"
                      placeholder="e.g., Found in the Desk of the Cult Leader"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                      Associated Room Numbers (Optional, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={(editingHandout.roomNumbers || []).join(', ')}
                      onChange={(e) =>
                        setEditingHandout({
                          ...editingHandout,
                          roomNumbers: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                        })
                      }
                      placeholder="e.g., G1, G4, Area 3"
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                </div>

                {/* Image Upload / URL */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                    Prop Image / Map / Illustration
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editingHandout.imageUrl || ''}
                      onChange={(e) => setEditingHandout({ ...editingHandout, imageUrl: e.target.value })}
                      placeholder="Paste image URL or upload file..."
                      className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-mono"
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPropImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingImage}
                      className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? '...' : 'Upload'}</span>
                    </button>
                  </div>
                </div>

                {/* Body Content */}
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                    {editingHandout.category === 'riddle' ? 'Riddle Verse / Inscription' : 'Letter / Lore Text'}
                  </label>
                  <textarea
                    rows={5}
                    value={editingHandout.content}
                    onChange={(e) => setEditingHandout({ ...editingHandout, content: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-100 font-serif leading-relaxed"
                    placeholder="Write the contents of the letter, riddle, or lore entry..."
                  />
                </div>

                {/* Letter-specific: Signature & Wax Seal */}
                {(editingHandout.category === 'letter' || editingHandout.themeStyle === 'parchment') && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                        Signature
                      </label>
                      <input
                        type="text"
                        value={editingHandout.signature || ''}
                        onChange={(e) => setEditingHandout({ ...editingHandout, signature: e.target.value })}
                        placeholder="— Strahd von Zarovich"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-serif italic"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block mb-1">
                        Wax Seal Initials
                      </label>
                      <input
                        type="text"
                        maxLength={3}
                        value={editingHandout.sealText || ''}
                        onChange={(e) => setEditingHandout({ ...editingHandout, sealText: e.target.value })}
                        placeholder="SVZ"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-amber-300 font-mono uppercase"
                      />
                    </div>
                  </div>
                )}

                {/* Riddle & Puzzle specific: Answer & Progressive Hints */}
                {(editingHandout.category === 'riddle' || editingHandout.category === 'puzzle') && (
                  <div className="p-3 rounded-2xl bg-purple-950/25 border border-purple-500/30 space-y-2.5">
                    <div>
                      <label className="text-[10px] font-mono uppercase text-purple-300 font-bold block mb-1">
                        Secret Riddle Answer (Auto-unlocks if player types this)
                      </label>
                      <input
                        type="text"
                        value={editingHandout.riddleAnswer || ''}
                        onChange={(e) => setEditingHandout({ ...editingHandout, riddleAnswer: e.target.value })}
                        placeholder="e.g., Echo, Shadow, Time, Silence"
                        className="w-full bg-zinc-950 border border-purple-500/40 rounded-xl px-2.5 py-1.5 text-xs text-purple-200 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-purple-300 font-bold block mb-1">
                        Hints (One per line — Revealable 1 by 1)
                      </label>
                      <textarea
                        rows={3}
                        value={(editingHandout.riddleHints || []).join('\n')}
                        onChange={(e) =>
                          setEditingHandout({
                            ...editingHandout,
                            riddleHints: e.target.value.split('\n').filter((line) => line.trim() !== '')
                          })
                        }
                        placeholder="First clue...\nSecond clue..."
                        className="w-full bg-zinc-950 border border-purple-500/40 rounded-xl p-2 text-xs text-zinc-200 font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* Target Recipients: All Players vs Specific Players */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                    Delivery Audience
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWhisperTargets([])}
                      className={`py-1.5 rounded-xl text-[11px] font-mono font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        whisperTargets.length === 0
                          ? 'bg-amber-500/20 text-amber-200 border-amber-500/60'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" /> All Players
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (whisperTargets.length === 0 && resolvedRecipientOptions.length > 0) {
                          setWhisperTargets([resolvedRecipientOptions[0].name]);
                        }
                      }}
                      className={`py-1.5 rounded-xl text-[11px] font-mono font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        whisperTargets.length > 0
                          ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/70'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Specific ({whisperTargets.length})
                    </button>
                  </div>

                  {resolvedRecipientOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {resolvedRecipientOptions.map((recipient) => {
                        const isSelected = whisperTargets.some(
                          (n) => normalizeRecipientName(n) === normalizeRecipientName(recipient.name)
                        );
                        return (
                          <button
                            key={recipient.name}
                            type="button"
                            onClick={() =>
                              setWhisperTargets((prev) =>
                                isSelected
                                  ? prev.filter(
                                      (n) =>
                                        normalizeRecipientName(n) !==
                                        normalizeRecipientName(recipient.name)
                                    )
                                  : [...prev, recipient.name]
                              )
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border cursor-pointer flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-indigo-500/30 text-indigo-100 border-indigo-400'
                                : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                            }`}
                          >
                            {recipient.isOnMap && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            )}
                            <span>{recipient.name}</span>
                            {isSelected && <Check className="w-3 h-3 text-indigo-300" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Visibility: Secret (DM only) vs Player View */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                    Visibility
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      id="handout-visibility-secret"
                      onClick={() => setEditingHandout({ ...editingHandout, isSharedWithParty: false })}
                      className={`py-1.5 rounded-xl text-[11px] font-mono font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        !editingHandout.isSharedWithParty
                          ? 'bg-rose-500/20 text-rose-200 border-rose-500/60'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                      title="Secret: only the DM can see this handout"
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Secret (DM Only)
                    </button>
                    <button
                      type="button"
                      id="handout-visibility-player"
                      onClick={() => setEditingHandout({ ...editingHandout, isSharedWithParty: true })}
                      className={`py-1.5 rounded-xl text-[11px] font-mono font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        editingHandout.isSharedWithParty
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/60'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                      title="Player View: players can see this handout in their journal"
                    >
                      <Eye className="w-3.5 h-3.5" /> Player View
                    </button>
                  </div>
                </div>

                {/* DM Secret Notes */}
                <div>
                  <label className="text-[10px] font-mono uppercase text-amber-400 font-bold block mb-1">
                    🔒 DM Secret Notes (Never shown to players)
                  </label>
                  <textarea
                    rows={2}
                    value={editingHandout.dmSecretNotes || ''}
                    onChange={(e) => setEditingHandout({ ...editingHandout, dmSecretNotes: e.target.value })}
                    className="w-full bg-zinc-950 border border-amber-500/30 rounded-xl p-2 text-xs text-amber-200/90 font-mono"
                    placeholder="DC 15 Investigation notes, hidden cipher key, trap triggers..."
                  />
                </div>

                {/* Save & Broadcast Buttons */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const updated: HandoutItem = {
                        ...editingHandout,
                        visibleToCharacterNames: whisperTargets.length > 0 ? whisperTargets : undefined,
                        updatedAt: Date.now()
                      };
                      onSaveHandout(updated);
                      setEditingHandout(null);
                      toast.success(`Saved "${updated.title}"`);
                    }}
                    className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-mono font-bold text-xs border border-zinc-700 cursor-pointer"
                  >
                    Save Only
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated: HandoutItem = {
                        ...editingHandout,
                        isSharedWithParty: true,
                        visibleToCharacterNames: whisperTargets.length > 0 ? whisperTargets : undefined,
                        updatedAt: Date.now()
                      };
                      onSaveHandout(updated);
                      onPresentHandout?.(updated, whisperTargets.length > 0 ? whisperTargets : undefined);
                      setEditingHandout(null);
                    }}
                    className={`flex-1 py-2 rounded-xl font-mono font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer ${
                      whisperTargets.length > 0
                        ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {whisperTargets.length > 0
                        ? `Save & Deliver (${whisperTargets.length})`
                        : 'Save & Deliver to All'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: SHARED QUEST LOG & PARTY OBJECTIVES                */}
        {/* ========================================================= */}
        {activeTab === 'quests' && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {quests.length === 0 ? (
                <div className="text-center py-16 text-zinc-500 font-mono text-sm">
                  No active quests recorded yet.
                </div>
              ) : (
                quests.map((q) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                      q.status === 'completed'
                        ? 'bg-emerald-950/20 border-emerald-500/30 opacity-80'
                        : 'bg-zinc-900/80 border-zinc-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            q.isMainQuest
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {q.isMainQuest ? 'Main Quest' : 'Side Quest'}
                        </span>
                        {q.giverOrLocation && (
                          <span className="text-xs font-mono text-zinc-400">• {q.giverOrLocation}</span>
                        )}
                      </div>
                      <h3
                        className={`text-base font-bold ${
                          q.status === 'completed' ? 'line-through text-emerald-300' : 'text-white'
                        }`}
                      >
                        {q.title}
                      </h3>
                      <p className="text-xs text-zinc-300 leading-relaxed">{q.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveQuest({
                            ...q,
                            status: q.status === 'completed' ? 'active' : 'completed',
                            updatedAt: Date.now()
                          })
                        }
                        className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold border cursor-pointer flex items-center gap-1 ${
                          q.status === 'completed'
                            ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{q.status === 'completed' ? 'Completed' : 'Mark Done'}</span>
                      </button>
                      {role === 'dm' && (
                        <button
                          type="button"
                          onClick={() => onDeleteQuest(q.id)}
                          className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/25 text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add Quest Form */}
            <div className="w-full md:w-80 bg-zinc-900/90 border-l border-zinc-800 p-4 space-y-3 shrink-0">
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                + Add Quest / Objective
              </div>
              <input
                type="text"
                value={newQuestTitle}
                onChange={(e) => setNewQuestTitle(e.target.value)}
                placeholder="Quest Title..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
              />
              <input
                type="text"
                value={newQuestGiver}
                onChange={(e) => setNewQuestGiver(e.target.value)}
                placeholder="Patron / Location (Optional)"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-300 font-mono"
              />
              <textarea
                rows={4}
                value={newQuestDesc}
                onChange={(e) => setNewQuestDesc(e.target.value)}
                placeholder="Objective details, reward, or clues..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-200"
              />
              <label className="flex items-center gap-2 text-xs font-mono text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newQuestMain}
                  onChange={(e) => setNewQuestMain(e.target.checked)}
                />
                <span>Main Story Quest</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!newQuestTitle.trim()) return;
                  onSaveQuest({
                    id: `quest_${Date.now()}`,
                    title: newQuestTitle.trim(),
                    giverOrLocation: newQuestGiver.trim() || undefined,
                    description: newQuestDesc.trim(),
                    status: 'active',
                    isMainQuest: newQuestMain,
                    updatedAt: Date.now()
                  });
                  setNewQuestTitle('');
                  setNewQuestGiver('');
                  setNewQuestDesc('');
                  toast.success('Added quest to Party Journal!');
                }}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono font-bold text-xs cursor-pointer"
              >
                Add Quest to Log
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: COLLABORATIVE SHARED PARTY JOURNAL & CLUES         */}
        {/* ========================================================= */}
        {activeTab === 'journal' && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Collected Handouts Kept in This Player's Customized Journal */}
              {handouts.length > 0 && (
                <div className="space-y-2.5 pb-4 border-b border-zinc-800/80">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
                      <Scroll className="w-3.5 h-3.5" />
                      {role === 'player' && currentCharacterName
                        ? `${currentCharacterName}'s Saved Handouts (${handouts.length})`
                        : `Collected Handouts (${handouts.length})`}
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Click any handout to open &amp; zoom
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {handouts.map((h) => {
                      const isPrivate = Boolean(h.visibleToCharacterNames && h.visibleToCharacterNames.length > 0);
                      return (
                        <button
                          key={`journal-handout-${h.id}`}
                          type="button"
                          onClick={() => {
                            onSelectHandout(h);
                            setActiveTab('handouts');
                          }}
                          className="group text-left p-2.5 rounded-2xl bg-zinc-900/90 hover:bg-amber-950/30 border border-zinc-800 hover:border-amber-500/50 transition flex items-center gap-3 cursor-pointer"
                        >
                          {h.imageUrl ? (
                            <img
                              src={h.imageUrl}
                              alt={h.title}
                              className="w-12 h-12 rounded-xl object-cover border border-zinc-700 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                              <Scroll className="w-5 h-5 text-amber-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white group-hover:text-amber-200 truncate">
                                {h.title}
                              </span>
                              {isPrivate && (
                                <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 text-[9px] font-mono font-bold shrink-0">
                                  🔒 PRIVATE
                                </span>
                              )}
                            </div>
                            {h.content && (
                              <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                                {h.content}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {journalEntries.length === 0 ? (
                <div className="text-center py-16 text-zinc-500 font-mono text-sm">
                  No shared party notes yet. Players and the DM can record clues, NPCs, and locations here.
                </div>
              ) : (
                journalEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-mono font-bold uppercase">
                          {entry.category.replace('_', ' ')}
                        </span>
                        <span className="text-sm font-bold text-white">{entry.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-zinc-400">
                          by {entry.authorName}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteJournalEntry(entry.id)}
                          className="p-1 rounded-lg hover:bg-red-500/20 text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Delete Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed">
                      {entry.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Add Shared Note Form */}
            <div className="w-full md:w-80 bg-zinc-900/90 border-l border-zinc-800 p-4 space-y-3 shrink-0">
              <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                + Record Party Clue / Note
              </div>
              <select
                value={newJournalCategory}
                onChange={(e) => setNewJournalCategory(e.target.value as any)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-mono"
              >
                <option value="clue">🔍 Discovered Clue / Riddle</option>
                <option value="npc">🧑 Notable NPC</option>
                <option value="location">🏰 Discovered Location</option>
                <option value="session_log">📖 Session Chronicle</option>
              </select>
              <input
                type="text"
                value={newJournalTitle}
                onChange={(e) => setNewJournalTitle(e.target.value)}
                placeholder="Note Title (e.g., Suspicious Apothecary)"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
              />
              <textarea
                rows={5}
                value={newJournalContent}
                onChange={(e) => setNewJournalContent(e.target.value)}
                placeholder="Write clue details, NPC motives, or passwords..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-200"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newJournalTitle.trim() || !newJournalContent.trim()) return;
                  onSaveJournalEntry({
                    id: `journal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                    title: newJournalTitle.trim(),
                    category: newJournalCategory,
                    authorName: currentAuthorName,
                    content: newJournalContent.trim(),
                    updatedAt: Date.now()
                  });
                  setNewJournalTitle('');
                  setNewJournalContent('');
                  toast.success('Shared note with the party!');
                }}
                className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-mono font-bold text-xs cursor-pointer"
              >
                Post to Shared Journal
              </button>
            </div>
          </div>
        )}
      </div>

      {inspectedHandout && (
        <HandoutSpotlightModal
          handout={inspectedHandout}
          role={role}
          currentCharacterName={currentCharacterName}
          recipientOptions={resolvedRecipientOptions}
          onClose={() => setInspectedHandoutId(null)}
          onUpdateHandout={role === 'dm' ? onSaveHandout : undefined}
          onPresentToPlayers={
            role === 'dm'
              ? (h, targets, opts) => onPresentHandout?.(h, targets, opts)
              : undefined
          }
          onRevokeHandout={role === 'dm' ? onRevokeHandout : undefined}
          onSubmitRiddleGuess={onSubmitRiddleGuess}
        />
      )}

      {role === 'dm' && deliveringHandout && onPresentHandout && (
        <HandoutDeliveryDialog
          handout={deliveringHandout}
          recipientOptions={resolvedRecipientOptions}
          onClose={() => setDeliveringHandout(null)}
          onDeliver={(h, targets, opts) => onPresentHandout(h, targets, opts)}
          onRevoke={onRevokeHandout}
        />
      )}
    </div>
  );
};
