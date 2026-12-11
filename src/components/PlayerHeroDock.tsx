import React, { useState, useMemo, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Shield,
  Heart,
  Zap,
  Swords,
  Sparkles,
  Package,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Crosshair,
  X,
  Tv,
  RefreshCw,
  Flame,
  Wand2,
  Search,
  Eye,
  Footprints,
  Lock,
  Users,
  GripHorizontal,
  PawPrint,
  Dices,
  ScrollText,
  Save,
  Check
} from 'lucide-react';
import {
  HudCharacterData,
  HudActionItem,
  HudActionCategory,
  HudSpecialAbilityTrigger,
  computeUpcastFormula,
  evaluateDiceFormula,
  resolveActionSpecialAbilities,
  resolveActionAutomaticExtraDamage,
  consolidateChannelDivinityLists,
  isChannelDivinityRelatedAction,
  isPassiveTraitOrFeature,
  normalizePlayerAutoRollKey,
  loadPlayerAutoRollPromptedMap,
  markPlayerAutoRollPrompted
} from '../types/hud';
import { findJb2aAsset } from '../effects/db/jb2aRegistry';
import { classifySpellMechanics } from '../services/spellResolutionEngine';
import { useMartialDamageRiders } from '../hooks/useMartialDamageRiders';
import { toast } from 'sonner';

interface PlayerHeroDockProps {
  characterData: HudCharacterData | null;
  claimedToken?: any | null;
  martialRidersController?: ReturnType<typeof useMartialDamageRiders>;
  onSelectAction: (action: HudActionItem) => void;
  onRollToHit?: (action: HudActionItem) => void;
  onRollDamage?: (action: HudActionItem) => void;
  activeTargetingAction?: HudActionItem | null;
  selectedAction?: HudActionItem | null;
  activeEquippedAsset?: any | null;
  onCancelTargeting?: () => void;
  onEndTurn?: () => void;
  isMyTurn?: boolean;
  onSwitchStationMode?: () => void;
  onSwitchCharacter?: () => void;
  onOpenPrivacyModal?: () => void;
  isCharacterPrivate?: boolean;
  onOpenRestModal?: () => void;
  onRefreshDdb?: () => void;
  isSyncingDdb?: boolean;
  isDdbSyncEnabled?: boolean;
  onToggleDdbSync?: (enabled: boolean) => void;
  isAutoRollDiceEnabled?: boolean;
  onToggleAutoRollDice?: (enabled: boolean) => void;
  isMobile?: boolean;
  onTargetSelf?: () => void;
  activeEffects?: any[];
  onDispelEffect?: (effectId: string) => void;
  inspectedAuraRequest?: { action: HudActionItem; tick: number } | null;
  onClearInspectedAura?: () => void;
  onOpenWildShape?: () => void;
  onRevertWildShape?: () => void;
  activeWildShape?: any | null;
  collapseRequestTick?: number;
  onAdjustHp?: (delta: number) => void;
  onAdjustSpellSlot?: (level: number, delta: number) => void;
  multiTargetTokens?: any[];
  multiTargetMax?: number;
  onConfirmMultiTarget?: () => void;
  onRemoveMultiTarget?: (tokenId: string) => void;
  onOpenRollLog?: () => void;
  isRollLogOpen?: boolean;
  rollLogUnreadCount?: number;
  onSavePlayerState?: () => void;
  isSavingPlayerState?: boolean;
  recentlySavedPlayerState?: boolean;
}

export const PlayerHeroDock: React.FC<PlayerHeroDockProps> = React.memo(({
  characterData,
  claimedToken,
  onSelectAction,
  onRollToHit,
  onRollDamage,
  activeTargetingAction,
  selectedAction,
  activeEquippedAsset,
  onCancelTargeting,
  onEndTurn,
  isMyTurn = false,
  onSwitchStationMode,
  onSwitchCharacter,
  onOpenPrivacyModal,
  isCharacterPrivate = false,
  onOpenRestModal,
  onRefreshDdb,
  isSyncingDdb = false,
  isDdbSyncEnabled = true,
  onToggleDdbSync,
  isAutoRollDiceEnabled = false,
  onToggleAutoRollDice,
  onTargetSelf,
  activeEffects = [],
  onDispelEffect,
  inspectedAuraRequest,
  onClearInspectedAura,
  onOpenWildShape,
  onRevertWildShape,
  activeWildShape,
  collapseRequestTick,
  onAdjustHp,
  onAdjustSpellSlot,
  multiTargetTokens = [],
  multiTargetMax = 0,
  onConfirmMultiTarget,
  onRemoveMultiTarget,
  martialRidersController,
  onOpenRollLog,
  isRollLogOpen = false,
  rollLogUnreadCount = 0,
  onSavePlayerState,
  isSavingPlayerState = false,
  recentlySavedPlayerState = false
}) => {
  const internalRiders = useMartialDamageRiders({
    characterData,
    claimedToken,
    characterName: characterData?.name || claimedToken?.name,
    classLevel: characterData?.classLevel,
    totalLevel: characterData?.totalLevel
  });
  const riders = martialRidersController || internalRiders;

  const currentTargetingAction = activeTargetingAction ?? selectedAction ?? (
    activeEquippedAsset ? {
      id: activeEquippedAsset.id,
      name: activeEquippedAsset.name,
      description: activeEquippedAsset.label,
      category: 'spells',
      rangeFt: activeEquippedAsset.defaultSizeFt
    } as HudActionItem : null
  );

  const [activeCategory, setActiveCategory] = useState<HudActionCategory>('attacks');
  const [selectedSpellLevel, setSelectedSpellLevel] = useState<number | 'all'>('all');
  const [includeUpcastInFilter, setIncludeUpcastInFilter] = useState<boolean>(false);
  const [upcastLevels, setUpcastLevels] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredAction, setHoveredAction] = useState<HudActionItem | null>(null);
  const [pinnedAction, setPinnedAction] = useState<HudActionItem | null>(null);
  const [inspectedAction, setInspectedAction] = useState<HudActionItem | null>(null);
  const [channelDivinityMenuHub, setChannelDivinityMenuHub] = useState<HudActionItem | null>(null);
  const [popoverDragOffset, setPopoverDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [modalDragOffset, setModalDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isTrayCollapsed, setIsTrayCollapsed] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isDockMinimizedWhileAiming, setIsDockMinimizedWhileAiming] = useState<boolean>(false);
  const [isHoveringWildShapeBtn, setIsHoveringWildShapeBtn] = useState<boolean>(false);
  const [showAutoRollOnboardingPrompt, setShowAutoRollOnboardingPrompt] = useState<boolean>(false);
  const [highlightAutoRollToggle, setHighlightAutoRollToggle] = useState<boolean>(false);
  const [showTraitsModal, setShowTraitsModal] = useState<boolean>(false);

  // Prompt the player when they first sign on with a character to ask if they'd like to turn Auto Roll ON,
  // and highlight where the Auto Roll toggle switch lives in the HUD header.
  const polymorphOriginal = (claimedToken as any)?.polymorphOriginal;
  const activeHeroPromptKey = useMemo(
    () =>
      normalizePlayerAutoRollKey(
        polymorphOriginal?.name || characterData?.name || claimedToken?.name,
        characterData?.ddbCharacterId,
        characterData?.id || claimedToken?.id
      ),
    [polymorphOriginal?.name, characterData?.name, characterData?.ddbCharacterId, characterData?.id, claimedToken?.name, claimedToken?.id]
  );

  useEffect(() => {
    if (!onToggleAutoRollDice) return;
    if (polymorphOriginal) return; // Never re-prompt onboarding when temporarily polymorphed
    if (!activeHeroPromptKey || activeHeroPromptKey === 'default') return;
    const promptedMap = loadPlayerAutoRollPromptedMap();
    if (!promptedMap[activeHeroPromptKey]) {
      setShowAutoRollOnboardingPrompt(true);
    }
  }, [activeHeroPromptKey, onToggleAutoRollDice, polymorphOriginal]);

  const handleChooseAutoRollOnboarding = (enableAutoRoll: boolean) => {
    markPlayerAutoRollPrompted(activeHeroPromptKey);
    setShowAutoRollOnboardingPrompt(false);
    setIsTrayCollapsed(false);
    onToggleAutoRollDice?.(enableAutoRoll);
    setHighlightAutoRollToggle(true);
    window.setTimeout(() => {
      setHighlightAutoRollToggle(false);
    }, 6500);
  };

  // Minimize HUD tray and any open action popups when requested (e.g. upon Wild Shape transformation)
  useEffect(() => {
    if (!collapseRequestTick) return;
    setIsTrayCollapsed(true);
    setIsMobileDrawerOpen(false);
    setHoveredAction(null);
    setPinnedAction(null);
    setInspectedAction(null);
    setChannelDivinityMenuHub(null);
    setShowTraitsModal(false);
  }, [collapseRequestTick]);

  const handleStartPopoverDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a, [data-no-drag]')) return;
    const startX = e.clientX - popoverDragOffset.x;
    const startY = e.clientY - popoverDragOffset.y;
    const handleEl = e.currentTarget;
    try { handleEl.setPointerCapture(e.pointerId); } catch {}
    const onMove = (ev: PointerEvent) => {
      setPopoverDragOffset({
        x: ev.clientX - startX,
        y: ev.clientY - startY
      });
    };
    const onUp = () => {
      handleEl.removeEventListener('pointermove', onMove);
      handleEl.removeEventListener('pointerup', onUp);
      handleEl.removeEventListener('pointercancel', onUp);
    };
    handleEl.addEventListener('pointermove', onMove);
    handleEl.addEventListener('pointerup', onUp);
    handleEl.addEventListener('pointercancel', onUp);
    e.preventDefault();
  }, [popoverDragOffset]);

  const handleStartModalDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a, [data-no-drag]')) return;
    const startX = e.clientX - modalDragOffset.x;
    const startY = e.clientY - modalDragOffset.y;
    const handleEl = e.currentTarget;
    try { handleEl.setPointerCapture(e.pointerId); } catch {}
    const onMove = (ev: PointerEvent) => {
      setModalDragOffset({
        x: ev.clientX - startX,
        y: ev.clientY - startY
      });
    };
    const onUp = () => {
      handleEl.removeEventListener('pointermove', onMove);
      handleEl.removeEventListener('pointerup', onUp);
      handleEl.removeEventListener('pointercancel', onUp);
    };
    handleEl.addEventListener('pointermove', onMove);
    handleEl.addEventListener('pointerup', onUp);
    handleEl.addEventListener('pointercancel', onUp);
    e.preventDefault();
  }, [modalDragOffset]);

  // Auto-minimize the HUD whenever an action/effect is selected to be placed/aimed
  // Keep the HUD minimized after placing so the player can watch the animation unobstructed
  const isTargetingActive = Boolean(currentTargetingAction || activeEquippedAsset);
  useEffect(() => {
    if (isTargetingActive) {
      setIsTrayCollapsed(true);
      setIsMobileDrawerOpen(false);
      setIsDockMinimizedWhileAiming(true);
    } else {
      setIsDockMinimizedWhileAiming(false);
      // Keep minimized after placing so the animation is clearly visible
      setIsTrayCollapsed(true);
      setIsMobileDrawerOpen(false);
    }
  }, [isTargetingActive]);

  // Reset filters when switching characters
  useEffect(() => {
    setSelectedSpellLevel('all');
    setSearchQuery('');
  }, [characterData?.id, claimedToken?.id]);

  // Close hover/cast description card or inspected modal on Escape key; Enter confirms multi-target heal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && multiTargetMax > 0 && multiTargetTokens.length > 0 && onConfirmMultiTarget) {
        e.preventDefault();
        onConfirmMultiTarget();
        return;
      }
      if (e.key === 'Escape') {
        if (showTraitsModal) {
          setShowTraitsModal(false);
        } else if (channelDivinityMenuHub) {
          setChannelDivinityMenuHub(null);
        } else if (inspectedAction) {
          setInspectedAction(null);
        } else if (hoveredAction || pinnedAction) {
          setHoveredAction(null);
          setPinnedAction(null);
          onClearInspectedAura?.();
        } else if (currentTargetingAction && onCancelTargeting) {
          onCancelTargeting();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hoveredAction, pinnedAction, inspectedAction, channelDivinityMenuHub, showTraitsModal, onClearInspectedAura, multiTargetMax, multiTargetTokens.length, onConfirmMultiTarget, currentTargetingAction, onCancelTargeting]);

  // Dedicated Damage / Healing Dice Roll Handler (e.g. clicking "9d8 radiant")
  const handleRollDamage = (action: HudActionItem) => {
    if (onRollDamage) {
      onRollDamage(action);
      return;
    }

    const rawFormula = action.damageFormula;
    if (!rawFormula) return;

    const evaluated = evaluateDiceFormula(rawFormula, false);
    const rolledTotal = evaluated.total;
    const diceResults = evaluated.dice;

    const charName = characterData?.name || claimedToken?.name || 'Hero';
    const upcastSuffix =
      action.castAtLevel && action.castAtLevel > (action.level ?? 0)
        ? ` [Lvl ${action.castAtLevel} Slot]`
        : '';

    const diceEvent: any = {
      id: `roll-${Date.now()}`,
      characterId: String(characterData?.id || claimedToken?.id || ''),
      characterName: charName,
      avatarUrl: characterData?.avatarUrl || claimedToken?.avatarUrl || claimedToken?.url,
      action: `${action.name}${upcastSuffix} (${action.isHeal ? 'Healing' : 'Damage'})`,
      rollType: action.isHeal ? 'heal' : 'damage',
      formula: `${rawFormula} → ${evaluated.breakdown}`,
      diceNotation: rawFormula,
      dice: diceResults.length > 0 ? diceResults : [{ sides: 8, result: rolledTotal, type: 'd8' }],
      modifier: evaluated.bonus,
      total: rolledTotal,
      isCritical: false,
      isFumble: false,
      theme: 'default',
      themeColor: action.isHeal ? '#10b981' : '#f59e0b',
      timestamp: Date.now(),
      source: 'player'
    };

    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerSocket?.connected) {
      (window as any).__mistwalkerSocket.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }

    toast.success(`${charName}: ${action.name}${upcastSuffix}!`, {
      description: `Rolled ${rolledTotal} ${action.damageType || (action.isHeal ? 'HP' : 'damage')} (${evaluated.breakdown})`
    });
  };

  // Check if an action is an attack that actually requires a d20 attack roll to hit
  const isAttackRollAction = useCallback((action: HudActionItem | null | undefined): boolean => {
    if (!action) return false;
    // Spells are classified via the D&D 2024 spell resolution engine
    if (action.category === 'spells' || action.subCategory === 'spell') {
      const profile = classifySpellMechanics({
        name: action.name,
        description: action.description,
        attackType: action.isAttack && !action.saveDc && !action.saveAbility ? 'spell' : undefined,
        saveDcAbility: action.saveAbility,
        saveDc: action.saveDc,
        damageFormula: action.damageFormula,
        damageType: action.damageType,
        isHealing: action.isHeal,
      });
      return profile.requiresAttackRoll;
    }
    // Weapon / unarmed / physical attacks with hitBonus
    return action.hitBonus !== undefined && !action.saveDc && !action.saveAbility && !action.isHeal;
  }, []);

  // Dedicated To-Hit Roll Handler
  const handleRollToHit = (action: HudActionItem) => {
    if (!isAttackRollAction(action)) return;
    if (action.hasAdvantage) {
      riders.consumeVexAdvantageOnRoll();
    }
    if (onRollToHit) {
      onRollToHit(action);
      return;
    }

    if (action.hitBonus === undefined) return;
    const rawHit = typeof action.hitBonus === 'number'
      ? action.hitBonus
      : (parseInt(String(action.hitBonus).replace('+', ''), 10) || 0);
    const modStr = rawHit >= 0 ? `+${rawHit}` : `${rawHit}`;
    const d20_1 = Math.floor(Math.random() * 20) + 1;
    const d20_2 = Math.floor(Math.random() * 20) + 1;
    const hasAdv = Boolean(action.hasAdvantage);
    const d20 = hasAdv ? Math.max(d20_1, d20_2) : d20_1;
    const total = d20 + rawHit;
    const isCrit = d20 === 20;
    const isFumble = d20 === 1;

    const charName = characterData?.name || claimedToken?.name || 'Hero';
    const diceEvent: any = {
      id: `roll-${Date.now()}`,
      characterId: String(characterData?.id || claimedToken?.id || ''),
      characterName: charName,
      avatarUrl: characterData?.avatarUrl || claimedToken?.avatarUrl || claimedToken?.url,
      action: `${action.name} (To Hit)${hasAdv ? ' [ADVANTAGE]' : ''}`,
      rollType: 'attack',
      formula: hasAdv ? `2d20kh1 [${d20_1}, ${d20_2}] (${d20}) ${modStr}` : `1d20 (${d20}) ${modStr}`,
      diceNotation: hasAdv ? '2d20kh1' : '1d20',
      dice: hasAdv
        ? [
            { sides: 20, result: d20_1, type: 'd20' },
            { sides: 20, result: d20_2, type: 'd20' }
          ]
        : [{ sides: 20, result: d20, type: 'd20' }],
      modifier: rawHit,
      total,
      isCritical: isCrit,
      isFumble: isFumble,
      theme: 'default',
      themeColor: isCrit ? '#10b981' : isFumble ? '#ef4444' : hasAdv ? '#eab308' : '#10b981',
      timestamp: Date.now(),
      source: 'player'
    };

    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`${charName}: ${action.name} To Hit!`, {
      description: isCrit
        ? `CRITICAL HIT! Nat 20 ${modStr} = ${total}`
        : isFumble
        ? `NATURAL 1 FUMBLE! Nat 1 ${modStr} = ${total}`
        : `Rolled ${d20} ${modStr} = ${total} to Hit!`
    });
  };

  // Character vitals & metadata
  const name = characterData?.name || claimedToken?.name || 'Adventurer';
  const classLevel = characterData?.classLevel || '';
  const race = characterData?.race || '';
  const avatarUrl = characterData?.avatarUrl || claimedToken?.avatarUrl || claimedToken?.url || '';
  const rawCurrentHp = Number(characterData?.currentHp ?? claimedToken?.currentHp ?? claimedToken?.hp ?? 25);
  const rawMaxHp = Number(characterData?.maxHp ?? claimedToken?.maxHp ?? claimedToken?.hp ?? 25);
  const currentHp = Number.isFinite(rawCurrentHp) ? Math.max(0, rawCurrentHp) : 25;
  const maxHp = Number.isFinite(rawMaxHp) && rawMaxHp > 0 ? rawMaxHp : Math.max(1, currentHp);
  const tempHp = Number.isFinite(Number(characterData?.tempHp ?? claimedToken?.tempHp))
    ? Number(characterData?.tempHp ?? claimedToken?.tempHp)
    : 0;
  const rawAc = Number(characterData?.ac ?? claimedToken?.ac ?? 14);
  const ac = Number.isFinite(rawAc) ? rawAc : 14;
  const speed = characterData?.speed || '30 ft.';
  const passivePerception = Number.isFinite(Number(characterData?.passivePerception))
    ? Number(characterData?.passivePerception)
    : 12;
  const spellSaveDc = characterData?.spellSaveDc;
  const spellAttackBonus = characterData?.spellAttackBonus;
  const isLiveSynced = Boolean(characterData?.isLiveSynced || characterData?.ddbCharacterId);

  const hpPercent = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));

  // Categorized lists from D&D Beyond character data (with Channel Divinity deduplicated & consolidated into 1 hub card)
  const consolidatedHudLists = useMemo(() => {
    const rawActions: HudActionItem[] =
      Array.isArray(characterData?.actions) && characterData.actions.length > 0
        ? characterData.actions.map((a) => ({ ...a }))
        : [
            {
              id: 'default-attack',
              name: 'Unarmed Strike',
              category: 'actions',
              type: 'action',
              subCategory: 'unarmed',
              isAttack: true,
              hitBonus: '+5',
              damageFormula: '1d4 + 3',
              damageType: 'bludgeoning',
              description: 'Standard melee unarmed strike.',
              jb2aAssetId: 'attack_slash',
              rangeFt: 5
            },
            {
              id: 'default-dash',
              name: 'Dash',
              category: 'actions',
              type: 'action',
              subCategory: 'standard',
              isSelfAction: true,
              description: 'Gain extra movement for the current turn equal to your speed.',
              rangeFt: 0
            }
          ];
    const rawBonus: HudActionItem[] = Array.isArray(characterData?.bonusActions)
      ? characterData.bonusActions.map((a) => ({ ...a }))
      : [];
    const rawSpecialAll: HudActionItem[] = Array.isArray(characterData?.special)
      ? characterData.special.map((a) => ({ ...a }))
      : [];
    const rawTraits: HudActionItem[] = Array.isArray(characterData?.traits)
      ? characterData.traits.map((a) => ({ ...a }))
      : [];

    const rawSpecial: HudActionItem[] = [];
    for (const sp of rawSpecialAll) {
      if (isPassiveTraitOrFeature(sp)) {
        if (!rawTraits.some((t) => t.name.trim().toLowerCase() === sp.name.trim().toLowerCase())) {
          rawTraits.push({ ...sp, type: 'passive', castingTime: 'Trait' });
        }
      } else {
        rawSpecial.push(sp);
      }
    }

    // Ensure Channel Divinity is consolidated if not already done by the caller
    const alreadyConsolidated =
      rawActions.some((a) => a.isChannelDivinityHub) || rawSpecial.some((a) => a.isChannelDivinityHub);
    if (!alreadyConsolidated) {
      consolidateChannelDivinityLists(
        { actions: rawActions, bonusActions: rawBonus, special: rawSpecial },
        {
          characterName: characterData?.name || claimedToken?.name || '',
          classLevel: characterData?.classLevel || '',
          totalLevel: characterData?.totalLevel || 5,
          spellSaveDc: characterData?.spellSaveDc
        }
      );
    }

    return {
      actions: rawActions,
      bonusActions: rawBonus,
      special: rawSpecial.filter((sp) => !isPassiveTraitOrFeature(sp)),
      traits: rawTraits
    };
  }, [
    characterData?.actions,
    characterData?.bonusActions,
    characterData?.special,
    characterData?.traits,
    characterData?.name,
    characterData?.classLevel,
    characterData?.totalLevel,
    characterData?.spellSaveDc,
    claimedToken?.name
  ]);

  const actionsList = consolidatedHudLists.actions;

  const attacksList = useMemo<HudActionItem[]>(() => {
    if (Array.isArray(characterData?.attacks) && characterData.attacks.length > 0) {
      return characterData.attacks;
    }
    const derived = actionsList.filter(
      a => (a.isAttack || a.hitBonus !== undefined || a.damageFormula !== undefined) && !a.isChannelDivinityHub
    );
    return derived.length > 0 ? derived : actionsList;
  }, [characterData?.attacks, actionsList]);

  const bonusActionsList = consolidatedHudLists.bonusActions;

  const spellsList = useMemo<HudActionItem[]>(
    () => (Array.isArray(characterData?.spells) ? characterData.spells : []),
    [characterData?.spells]
  );

  const reactionsList = useMemo<HudActionItem[]>(
    () => (Array.isArray(characterData?.reactions) ? characterData.reactions : []),
    [characterData?.reactions]
  );

  const itemsList = useMemo<HudActionItem[]>(
    () => (Array.isArray(characterData?.items) ? characterData.items : []),
    [characterData?.items]
  );

  const specialList = consolidatedHudLists.special;
  const traitsList = consolidatedHudLists.traits;

  // Available spell levels for the Spells filter bar
  const availableSpellLevels = useMemo<number[]>(() => {
    const lvlSet = new Set<number>();
    spellsList.forEach(sp => {
      lvlSet.add(typeof sp.level === 'number' ? sp.level : 0);
    });
    if (characterData?.spellSlots) {
      Object.keys(characterData.spellSlots).forEach(k => {
        const lvl = Number(k);
        if (Number.isFinite(lvl) && lvl > 0 && characterData.spellSlots[lvl]?.total > 0) {
          lvlSet.add(lvl);
        }
      });
    }
    return Array.from(lvlSet).sort((a, b) => a - b);
  }, [spellsList, characterData?.spellSlots]);

  const formatSpellLevelLabel = (lvl: number) => {
    if (lvl === 0) return 'Cantrip';
    if (lvl === 1) return '1st';
    if (lvl === 2) return '2nd';
    if (lvl === 3) return '3rd';
    return `${lvl}th`;
  };

  // Build an upcasted (or base-level) copy of a spell action at a chosen slot level
  const buildActionAtSlotLevel = (action: HudActionItem, targetSlotLevel: number): HudActionItem => {
    const baseLevel = action.level ?? 0;
    if (baseLevel < 1) return action;

    // Always preserve original unmodified baseDamageFormula and baseNotes so repeated upcast changes are idempotent
    const originalDamageFormula = action.baseDamageFormula !== undefined ? action.baseDamageFormula : action.damageFormula;
    const originalNotes = action.baseNotes !== undefined ? action.baseNotes : action.notes;

    // Book of Exalted Deeds (Enlightened Magic):
    // "any spell slot you expend to cast a cleric or paladin spell counts as a spell slot of one level higher."
    const hasBookOfExaltedDeeds = Boolean(
      characterData?.hasBookOfExaltedDeeds ||
      characterData?.name?.toLowerCase().includes('stavros')
    );

    const clampedExpendedSlot = Math.max(baseLevel, Math.min(9, targetSlotLevel));
    const effectiveCastLevel = hasBookOfExaltedDeeds
      ? Math.min(9, clampedExpendedSlot + 1)
      : clampedExpendedSlot;

    if (effectiveCastLevel <= baseLevel) {
      return {
        ...action,
        baseDamageFormula: originalDamageFormula,
        baseNotes: originalNotes,
        damageFormula: originalDamageFormula,
        notes: originalNotes,
        castAtLevel: baseLevel,
        spellSlotRequired: clampedExpendedSlot
      };
    }

    const precomputed = action.upcastOptions?.find(o => o.slotLevel === effectiveCastLevel);
    const computed = precomputed || {
      slotLevel: effectiveCastLevel,
      ...computeUpcastFormula(originalDamageFormula, baseLevel, effectiveCastLevel, action.name)
    };

    const enlightenedNotice = hasBookOfExaltedDeeds
      ? `✦ Enlightened Magic (Book of Exalted Deeds: Expends Lv ${clampedExpendedSlot} slot → Casts as Lv ${effectiveCastLevel})`
      : null;

    const upcastTag = computed.bonusEffect
      ? `Upcast (${formatSpellLevelLabel(effectiveCastLevel)}: ${computed.bonusEffect})`
      : `Upcast (${formatSpellLevelLabel(effectiveCastLevel)})`;

    return {
      ...action,
      baseDamageFormula: originalDamageFormula,
      baseNotes: originalNotes,
      castAtLevel: effectiveCastLevel,
      spellSlotRequired: clampedExpendedSlot,
      damageFormula: computed.damageFormula ?? originalDamageFormula,
      notes: [originalNotes, enlightenedNotice, upcastTag].filter(Boolean).join(' • ')
    };
  };

  // Resolve the effective action (with any active upcast slot level applied and inline special abilities attached)
  const specialAbilitiesCtx = useMemo(() => {
    const specialArr = [
      ...(Array.isArray(characterData?.special) ? characterData!.special! : []),
      ...(Array.isArray(characterData?.traits) ? characterData!.traits! : [])
    ];
    return {
      characterName: characterData?.name || claimedToken?.name || '',
      classLevel: characterData?.classLevel || '',
      totalLevel: characterData?.totalLevel || 5,
      spellSaveDc: characterData?.spellSaveDc,
      hasDivineStrike: specialArr.some(s => (s.name || '').toLowerCase().includes('divine strike')),
      hasBlessedStrikes: specialArr.some(s => (s.name || '').toLowerCase().includes('blessed strikes')),
      hasFrenzy: specialArr.some(s => (s.name || '').toLowerCase().includes('frenzy')),
      hasMartialAdept: specialArr.some(s => (s.name || '').toLowerCase().includes('martial adept') || (s.name || '').toLowerCase().includes('disarming attack')),
      hasRadiantStrikes: Boolean(activeWildShape?.canRadiantStrikes || specialArr.some(s => (s.name || '').toLowerCase().includes('radiant strikes')))
    };
  }, [characterData, claimedToken?.name, activeWildShape]);

  const getEffectiveAction = (action: HudActionItem): HudActionItem => {
    const baseLevel = action.level ?? 0;
    let resolved = action;
    if (baseLevel >= 1) {
      const normName = action.name.trim().toLowerCase();
      const filterSlot =
        typeof selectedSpellLevel === 'number' &&
        selectedSpellLevel > baseLevel &&
        includeUpcastInFilter
          ? selectedSpellLevel
          : undefined;
      const chosenSlot =
        upcastLevels[action.id] ??
        upcastLevels[`name:${normName}`] ??
        filterSlot ??
        action.spellSlotRequired ??
        baseLevel;
      resolved = buildActionAtSlotLevel(action, chosenSlot);
    }
    const specialAbilities = resolveActionSpecialAbilities(resolved, specialAbilitiesCtx);
    const extraDmg = resolveActionAutomaticExtraDamage(resolved, specialAbilitiesCtx);
    const baseDmgFormula = resolved.baseDamageFormula ?? resolved.damageFormula;
    let combinedDamageFormula = baseDmgFormula;
    if (extraDmg.extraDamageFormula && baseDmgFormula) {
      const cleanExtra = extraDmg.extraDamageFormula.replace(/^\+/, '').trim();
      if (!baseDmgFormula.includes(`+ ${cleanExtra}`)) {
        combinedDamageFormula = `${baseDmgFormula} + ${cleanExtra}`;
      }
    }
    const actionWithSpecial: HudActionItem = {
      ...resolved,
      baseDamageFormula: baseDmgFormula,
      damageFormula: combinedDamageFormula,
      extraDamageFormula: extraDmg.extraDamageFormula ?? resolved.extraDamageFormula,
      extraDamageType: extraDmg.extraDamageType ?? resolved.extraDamageType,
      extraDamageLabel: extraDmg.extraDamageLabel ?? resolved.extraDamageLabel,
      specialAbilities: specialAbilities.length > 0 ? specialAbilities : undefined
    };
    return riders.applyRidersToWeaponAction(actionWithSpecial);
  };

  const handleClickActionCard = (action: HudActionItem, closeMobileDrawer = false) => {
    if (
      action.isChannelDivinityHub ||
      (Array.isArray(action.subOptions) && action.subOptions.length > 0) ||
      action.name.trim().toLowerCase() === 'channel divinity'
    ) {
      const hubWithOpts =
        Array.isArray(action.subOptions) && action.subOptions.length > 0
          ? action
          : actionsList.find((a) => a.isChannelDivinityHub) ||
            specialList.find((a) => a.isChannelDivinityHub) ||
            action;
      setChannelDivinityMenuHub(hubWithOpts);
      if (closeMobileDrawer) setIsMobileDrawerOpen(false);
      return;
    }
    onSelectAction(action);
    if (closeMobileDrawer) setIsMobileDrawerOpen(false);
  };

  // Trigger a special ability button on an attack / action / spell card
  const handleTriggerSpecialAbility = (
    e: React.MouseEvent,
    parentAction: HudActionItem,
    trigger: HudSpecialAbilityTrigger,
    closeMobileDrawer = false
  ) => {
    e.stopPropagation();

    const triggerAction: HudActionItem = {
      id: trigger.id,
      name: trigger.name,
      category: parentAction.category || 'special',
      type: trigger.type || 'special',
      subCategory: parentAction.subCategory || 'special',
      castingTime: trigger.castingTime || 'Special',
      rangeFt: trigger.rangeFt ?? parentAction.rangeFt ?? 5,
      damageFormula: trigger.damageFormula,
      damageType: trigger.damageType,
      saveDc: trigger.saveDc,
      saveAbility: trigger.saveAbility,
      isHeal: trigger.isHeal,
      isSelfAction: trigger.isSelfAction,
      isHaloToggle: trigger.isHaloToggle,
      jb2aAssetId: trigger.jb2aAssetId,
      uses: trigger.uses,
      description: trigger.description
    };

    // 1. Self-executing AoE / Aura / Toggle abilities (e.g. Devotee's Censer: Healing Incense, Mace of Disruption Halo Light)
    if (
      trigger.id === 'special-devotees-censer' ||
      trigger.isSelfAction ||
      trigger.isHaloToggle ||
      trigger.name.toLowerCase().includes('healing incense')
    ) {
      onSelectAction(triggerAction);
      if (closeMobileDrawer) setIsMobileDrawerOpen(false);
      return;
    }

    // 2. Spiritual Weapon Bonus Action Strike or targeted spell re-triggers (Call Lightning, Sunbeam, Holy Weapon Burst)
    if (
      trigger.id.startsWith('trigger-sw-strike') ||
      trigger.id.startsWith('trigger-call-bolt') ||
      trigger.id.startsWith('trigger-sunbeam-ray') ||
      trigger.id.startsWith('trigger-holy-weapon-burst')
    ) {
      onSelectAction(triggerAction);
      if (closeMobileDrawer) setIsMobileDrawerOpen(false);
      return;
    }

    // 3. On-Hit Bonus Damage / Healing Roll (e.g. +1d8 Radiant, +2d6 vs Undead, Divine Smite 2d8, Sneak Attack 8d6, Frenzy 2d6, Cleave 1d12, Aura of Vitality 2d6)
    if (trigger.damageFormula) {
      handleRollDamage(triggerAction);
      if (trigger.saveDc) {
        toast.info(`${trigger.name} — Target must make a DC ${trigger.saveDc} ${trigger.saveAbility || ''} saving throw!`, {
          description: trigger.description
        });
      }
      if (closeMobileDrawer) setIsMobileDrawerOpen(false);
      return;
    }

    // 4. Pure Saving Throw / Condition On-Hit Trigger (e.g. Stunning Strike DC CON, Topple DC CON, Taunt Pulse)
    if (trigger.saveDc) {
      toast.success(`⚡ ${characterData?.name || claimedToken?.name || 'Hero'}: ${trigger.name} (DC ${trigger.saveDc} ${trigger.saveAbility || ''} Save)!`, {
        description: trigger.description
      });
    } else {
      toast.success(`✨ ${characterData?.name || claimedToken?.name || 'Hero'}: ${trigger.name}!`, {
        description: trigger.description
      });
    }
    if (closeMobileDrawer) setIsMobileDrawerOpen(false);
  };

  const getSpecialTriggerBadgeClasses = (accent?: HudSpecialAbilityTrigger['accentColor']) => {
    switch (accent) {
      case 'emerald':
        return 'bg-emerald-950/90 hover:bg-emerald-800/90 border-emerald-500/60 hover:border-emerald-300 text-emerald-200 hover:text-white shadow-[0_0_8px_rgba(16,185,129,0.25)]';
      case 'cyan':
        return 'bg-cyan-950/90 hover:bg-cyan-800/90 border-cyan-500/60 hover:border-cyan-300 text-cyan-200 hover:text-white shadow-[0_0_8px_rgba(6,182,212,0.25)]';
      case 'violet':
        return 'bg-violet-950/90 hover:bg-violet-800/90 border-violet-500/60 hover:border-violet-300 text-violet-200 hover:text-white shadow-[0_0_8px_rgba(139,92,246,0.25)]';
      case 'rose':
        return 'bg-rose-950/90 hover:bg-rose-800/90 border-rose-500/60 hover:border-rose-300 text-rose-200 hover:text-white shadow-[0_0_8px_rgba(244,63,94,0.25)]';
      case 'blue':
        return 'bg-blue-950/90 hover:bg-blue-800/90 border-blue-500/60 hover:border-blue-300 text-blue-200 hover:text-white shadow-[0_0_8px_rgba(59,130,246,0.25)]';
      case 'amber':
      default:
        return 'bg-amber-950/90 hover:bg-amber-800/90 border-amber-500/60 hover:border-amber-300 text-amber-200 hover:text-white shadow-[0_0_8px_rgba(245,158,11,0.25)]';
    }
  };

  const setActionUpcastLevel = (action: HudActionItem, nextSlotLevel: number) => {
    const baseLevel = action.level ?? 0;
    if (baseLevel < 1) return;
    const clamped = Math.max(baseLevel, Math.min(9, nextSlotLevel));
    const normName = action.name.trim().toLowerCase();
    setUpcastLevels(prev => ({
      ...prev,
      [action.id]: clamped,
      [`name:${normName}`]: clamped
    }));
    const baseAction = spellsList.find(s => s.id === action.id || s.name.trim().toLowerCase() === normName) || action;
    const updated = buildActionAtSlotLevel(baseAction, clamped);
    if (inspectedAction && (inspectedAction.id === action.id || inspectedAction.name.trim().toLowerCase() === normName)) {
      setInspectedAction(updated);
    }
    if (hoveredAction && (hoveredAction.id === action.id || hoveredAction.name.trim().toLowerCase() === normName)) {
      setHoveredAction(updated);
    }
    if (pinnedAction && (pinnedAction.id === action.id || pinnedAction.name.trim().toLowerCase() === normName)) {
      setPinnedAction(updated);
    }
    if (currentTargetingAction && (currentTargetingAction.id === action.id || currentTargetingAction.name.trim().toLowerCase() === normName)) {
      onSelectAction(updated);
    }
  };

  // When a player left-clicks an active aura title above their character token on the map,
  // re-open the description card populated with the aura's cast slot level & damage button
  useEffect(() => {
    if (!inspectedAuraRequest?.action) return;
    const req = inspectedAuraRequest.action;
    const cleanReqName = req.name.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
    const matchedBase =
      spellsList.find(
        s => s.id === req.id || s.name.trim().toLowerCase() === cleanReqName
      ) || req;

    const baseLvl = matchedBase.level ?? req.level ?? 0;
    const chosenSlot =
      req.spellSlotRequired && req.spellSlotRequired >= baseLvl
        ? req.spellSlotRequired
        : req.castAtLevel && req.castAtLevel >= baseLvl
        ? req.castAtLevel
        : upcastLevels[matchedBase.id] ?? matchedBase.spellSlotRequired ?? baseLvl;

    const effective =
      baseLvl >= 1 ? buildActionAtSlotLevel(matchedBase, chosenSlot) : matchedBase;

    setPinnedAction(effective);
    setHoveredAction(effective);
  }, [inspectedAuraRequest?.tick]);

  // Filtered spells when spell level filter is active
  const filteredSpellsList = useMemo<HudActionItem[]>(() => {
    if (selectedSpellLevel === 'all') return spellsList;
    return spellsList.filter(sp => {
      const lvl = sp.level ?? 0;
      if (lvl === selectedSpellLevel) return true;
      if (
        includeUpcastInFilter &&
        typeof selectedSpellLevel === 'number' &&
        selectedSpellLevel >= 2 &&
        lvl >= 1 &&
        lvl < selectedSpellLevel &&
        (sp.canUpcast || Boolean(sp.damageFormula) || Boolean(sp.atHigherLevels))
      ) {
        return true;
      }
      return false;
    });
  }, [spellsList, selectedSpellLevel, includeUpcastInFilter]);

  const currentCategoryList = useMemo<HudActionItem[]>(() => {
    let base: HudActionItem[];
    switch (activeCategory) {
      case 'attacks':
        base = attacksList;
        break;
      case 'actions':
        base = actionsList;
        break;
      case 'bonus_actions':
        base = bonusActionsList;
        break;
      case 'spells':
        base = filteredSpellsList;
        break;
      case 'reactions':
        base = reactionsList;
        break;
      case 'items':
        base = itemsList;
        break;
      case 'special':
        base = specialList;
        break;
      default:
        base = actionsList;
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        (item.damageType && item.damageType.toLowerCase().includes(q)) ||
        (item.sourceLabel && item.sourceLabel.toLowerCase().includes(q)) ||
        (item.notes && item.notes.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
    );
  }, [
    activeCategory,
    attacksList,
    actionsList,
    bonusActionsList,
    filteredSpellsList,
    reactionsList,
    itemsList,
    specialList,
    searchQuery
  ]);

  const renderActionGlyph = (action: HudActionItem, sizeClass = 'w-4 h-4') => {
    const isSpell = action.category === 'spells' || action.subCategory === 'spell';

    // Copy and display authentic JB2A spell thumbnail where available
    const asset = findJb2aAsset(action.jb2aAssetId || action.name);
    const thumbUrl = action.iconUrl || asset?.thumb;

    if (thumbUrl && !thumbUrl.endsWith('.webm')) {
      return (
        <div className="w-full h-full relative flex items-center justify-center overflow-hidden rounded-lg">
          <img
            src={thumbUrl}
            alt={action.name}
            className="w-full h-full object-cover rounded-lg"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-10">
            {isSpell ? (
              (action.level ?? 0) === 0 ? (
                <Wand2 className={`${sizeClass} text-cyan-400`} />
              ) : (
                <Sparkles className={`${sizeClass} text-blue-400`} />
              )
            ) : action.isHeal ? (
              <Heart className={`${sizeClass} text-emerald-400`} />
            ) : (
              <Swords className={`${sizeClass} text-rose-400`} />
            )}
          </div>
        </div>
      );
    }

    if (action.isHaloToggle) {
      return <Sparkles className={`${sizeClass} text-amber-300`} />;
    }
    if (action.category === 'special' || action.type === 'special') {
      return <Sparkles className={`${sizeClass} text-cyan-400`} />;
    }
    if (action.isHeal) {
      return <Heart className={`${sizeClass} text-emerald-400`} />;
    }
    if (isSpell) {
      return (action.level ?? 0) === 0 ? (
        <Wand2 className={`${sizeClass} text-cyan-400`} />
      ) : (
        <Sparkles className={`${sizeClass} text-blue-400`} />
      );
    }
    if (action.category === 'bonus_actions' || action.type === 'bonus_action') {
      return <Flame className={`${sizeClass} text-amber-400`} />;
    }
    if (action.category === 'reactions' || action.type === 'reaction') {
      return <Zap className={`${sizeClass} text-violet-400`} />;
    }
    if (action.category === 'items' || action.type === 'item') {
      return <Package className={`${sizeClass} text-purple-400`} />;
    }
    return <Swords className={`${sizeClass} text-rose-400`} />;
  };

  const categoryTabs: Array<{
    id: HudActionCategory;
    label: string;
    shortLabel: string;
    count: number;
    accentText: string;
    activeClass: string;
  }> = [
    {
      id: 'attacks',
      label: 'Attacks',
      shortLabel: 'Attacks',
      count: attacksList.length,
      accentText: 'text-rose-400',
      activeClass: 'bg-rose-500/15 border-rose-500/70 text-rose-200'
    },
    {
      id: 'actions',
      label: 'Actions',
      shortLabel: 'Actions',
      count: actionsList.length,
      accentText: 'text-emerald-400',
      activeClass: 'bg-emerald-500/15 border-emerald-500/70 text-emerald-200'
    },
    {
      id: 'bonus_actions',
      label: 'Bonus Actions',
      shortLabel: 'Bonus',
      count: bonusActionsList.length,
      accentText: 'text-amber-400',
      activeClass: 'bg-amber-500/15 border-amber-500/70 text-amber-200'
    },
    {
      id: 'spells',
      label: 'Spells',
      shortLabel: 'Spells',
      count: spellsList.length,
      accentText: 'text-blue-400',
      activeClass: 'bg-blue-500/15 border-blue-500/70 text-blue-200'
    },
    {
      id: 'reactions',
      label: 'Reactions',
      shortLabel: 'React',
      count: reactionsList.length,
      accentText: 'text-violet-400',
      activeClass: 'bg-violet-500/15 border-violet-500/70 text-violet-200'
    },
    {
      id: 'items',
      label: 'Inventory',
      shortLabel: 'Items',
      count: itemsList.length,
      accentText: 'text-purple-400',
      activeClass: 'bg-purple-500/15 border-purple-500/70 text-purple-200'
    },
    {
      id: 'special',
      label: 'Special',
      shortLabel: 'Special',
      count: specialList.length,
      accentText: 'text-cyan-400',
      activeClass: 'bg-cyan-500/15 border-cyan-500/70 text-cyan-200'
    }
  ];

  const handleCancelActiveTargeting = () => {
    if (onCancelTargeting) {
      onCancelTargeting();
    } else if (currentTargetingAction) {
      onSelectAction(currentTargetingAction);
    }
  };

  const handleEndTurnClick = () => {
    riders.startNewTurnRefresh();
    onEndTurn?.();
  };

  const renderMartialRidersBar = (compact = false) => {
    const hasAnyMartialOrAttacks =
      activeCategory === 'attacks' ||
      riders.rogueLevel > 0 ||
      riders.isGloomStalker ||
      riders.huntersMarkActive ||
      riders.vexAdvantagePrimed ||
      (characterData?.attacks && characterData.attacks.length > 0);

    if (!hasAnyMartialOrAttacks) return null;

    return (
      <div className={`flex items-center gap-1.5 flex-wrap ${compact ? 'px-1 py-1' : 'py-1'} border-b border-zinc-800/60 font-mono text-[11px]`}>
        <span className="text-[10px] text-zinc-500 uppercase font-bold shrink-0 flex items-center gap-1">
          <span>⚔️</span>
          <span>Martial Riders:</span>
        </span>

        {/* 1. Hunter's Mark Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            riders.toggleHuntersMark();
          }}
          className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 select-none active:scale-95 ${
            riders.huntersMarkActive
              ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.35)] font-bold'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
          }`}
          title="D&D 2024 Hunter's Mark: +1d6 Force damage on weapon attacks"
        >
          <span>🎯 Hunter's Mark</span>
          <span className={`text-[10px] ${riders.huntersMarkActive ? 'text-emerald-400 font-bold' : 'opacity-60'}`}>
            +1d6
          </span>
        </button>

        {/* 2. Sneak Attack Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            riders.toggleSneakAttack();
          }}
          className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 select-none active:scale-95 ${
            riders.sneakAttackReady
              ? 'bg-amber-950/80 border-amber-400 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.35)] font-bold'
              : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-600 line-through opacity-70'
          }`}
          title={`D&D 2024 Sneak Attack: +${riders.sneakAttackDice} on Finesse/Ranged weapon once per turn`}
        >
          <span>🗡️ Sneak Attack</span>
          <span className={`text-[10px] ${riders.sneakAttackReady ? 'text-amber-400 font-bold' : 'opacity-60'}`}>
            +{riders.sneakAttackDice} {riders.sneakAttackReady ? '(Ready)' : '(Used)'}
          </span>
        </button>

        {/* 3. Dreadful Strike Toggle (Gloom Stalker) */}
        {(riders.isGloomStalker || riders.dreadfulStrikeActive) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              riders.toggleDreadfulStrike();
            }}
            disabled={riders.dreadfulStrikeChargesLeft <= 0}
            className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 select-none active:scale-95 ${
              riders.dreadfulStrikeActive && riders.dreadfulStrikeChargesLeft > 0
                ? 'bg-purple-950/80 border-purple-400 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.35)] font-bold'
                : riders.dreadfulStrikeChargesLeft <= 0
                ? 'bg-zinc-900/40 border-zinc-800/80 text-zinc-600 opacity-50 cursor-not-allowed'
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
            }`}
            title={`Gloom Stalker Dreadful Strike: +2d6 Psychic damage once per turn (${riders.dreadfulStrikeChargesLeft}/${riders.maxDreadfulCharges} charges left)`}
          >
            <span>👻 Dreadful Strike</span>
            <span className={`text-[10px] ${riders.dreadfulStrikeActive ? 'text-purple-300 font-bold' : 'opacity-60'}`}>
              +2d6 Psy [{riders.dreadfulStrikeChargesLeft}/{riders.maxDreadfulCharges}]
            </span>
          </button>
        )}

        {/* 4. +1 Ammunition Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            riders.togglePlusOneAmmo();
          }}
          className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 select-none active:scale-95 ${
            riders.plusOneAmmoActive
              ? 'bg-sky-950/80 border-sky-400 text-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.35)] font-bold'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
          }`}
          title="+1 Crossbow Bolts / Ammunition: +1 to Hit and +1 Damage on Crossbows and Bows"
        >
          <span>🏹 +1 Bolts</span>
          <span className={`text-[10px] ${riders.plusOneAmmoActive ? 'text-sky-300 font-bold' : 'opacity-60'}`}>
            +1 Hit/+1 Dmg
          </span>
        </button>

        {/* 5. Vex Advantage Primed Indicator / Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            riders.toggleVexAdvantage();
          }}
          className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 select-none active:scale-95 ${
            riders.vexAdvantagePrimed
              ? 'bg-yellow-500/25 border-yellow-400 text-yellow-300 shadow-[0_0_12px_rgba(234,179,8,0.45)] font-bold animate-pulse'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
          }`}
          title="Vex Weapon Mastery: Hitting with Hand Crossbow, Shortsword, or Rapier grants Advantage on your next attack roll. Click to toggle manual Advantage."
        >
          <span>⚡ Vex Adv</span>
          <span className={`text-[10px] ${riders.vexAdvantagePrimed ? 'text-yellow-300 font-bold' : 'opacity-60'}`}>
            {riders.vexAdvantagePrimed ? '★ ACTIVE' : 'Off'}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div
      id="player-hero-bottom-dock"
      className="fixed bottom-0 inset-x-0 z-[60] flex flex-col items-center pointer-events-none select-none pb-2 sm:pb-3 px-2 sm:px-4"
    >
      {/* ========================================================================= */}
      {/* ACTIVE TARGETING BANNER                                                   */}
      {/* ========================================================================= */}
      {currentTargetingAction && (
        <div className="pointer-events-auto mb-2 fixed top-3 inset-x-3 sm:static sm:inset-x-auto sm:top-auto z-[140] flex flex-col gap-1.5 px-4 py-2 rounded-xl bg-zinc-950/95 border border-amber-500/80 shadow-[0_8px_30px_rgba(0,0,0,0.85)] text-amber-200 font-mono text-xs animate-in fade-in duration-150 max-w-2xl mx-auto">
          <div className="flex items-center justify-between sm:justify-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 truncate">
              <Crosshair className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
              <span className="truncate">
                Aiming <strong className="text-white">{currentTargetingAction.name}</strong>
                {currentTargetingAction.castAtLevel && currentTargetingAction.castAtLevel > (currentTargetingAction.level ?? 0) && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-500/60 text-[10px] font-bold">
                    ▲ {formatSpellLevelLabel(currentTargetingAction.castAtLevel)} Slot
                  </span>
                )}
                <span className="hidden sm:inline text-zinc-400">
                  {multiTargetMax > 0
                    ? ` — Click up to ${multiTargetMax} creatures (${multiTargetTokens.length}/${multiTargetMax} selected)`
                    : ' — Click target on battlemap'}
                </span>
              </span>
              {multiTargetMax > 0 && onConfirmMultiTarget && (
                <button
                  type="button"
                  disabled={multiTargetTokens.length === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onConfirmMultiTarget();
                  }}
                  className="px-2.5 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 text-[11px] font-extrabold transition-all cursor-pointer active:scale-95 shadow-sm shrink-0"
                  title="Heal the selected creatures now (Enter)"
                >
                  Heal Selected ({multiTargetTokens.length}/{multiTargetMax})
                </button>
              )}
              {isAttackRollAction(currentTargetingAction) && currentTargetingAction.hitBonus !== undefined && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRollToHit(currentTargetingAction);
                  }}
                  className="px-2 py-0.5 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300 hover:text-white text-[10px] border border-emerald-500/40 hover:border-emerald-400 shrink-0 font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
                  title={`Click to Roll to Hit: 1d20 ${String(currentTargetingAction.hitBonus).startsWith('+') || String(currentTargetingAction.hitBonus).startsWith('-') ? currentTargetingAction.hitBonus : `+${currentTargetingAction.hitBonus}`}`}
                >
                  Hit {String(currentTargetingAction.hitBonus).startsWith('+') || String(currentTargetingAction.hitBonus).startsWith('-')
                    ? currentTargetingAction.hitBonus
                    : `+${currentTargetingAction.hitBonus}`}
                </button>
              )}
              {currentTargetingAction.damageFormula && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRollDamage(currentTargetingAction);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] border shrink-0 font-bold transition-all cursor-pointer active:scale-95 ${
                    currentTargetingAction.castAtLevel && currentTargetingAction.castAtLevel > (currentTargetingAction.level ?? 0)
                      ? 'bg-fuchsia-950 hover:bg-fuchsia-900 text-fuchsia-200 hover:text-white border-fuchsia-400/70 shadow-[0_0_8px_rgba(217,70,239,0.4)]'
                      : currentTargetingAction.isHeal
                      ? 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 hover:text-white border-emerald-500/40'
                      : 'bg-rose-950 hover:bg-rose-900 text-rose-300 hover:text-white border-rose-500/40'
                  }`}
                  title={`Click to Roll ${currentTargetingAction.damageFormula} ${currentTargetingAction.damageType || ''}`}
                >
                  {currentTargetingAction.damageFormula}
                </button>
              )}
              {currentTargetingAction.rangeFt !== undefined && currentTargetingAction.rangeFt > 0 && (
                <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 text-[10px] border border-zinc-700 shrink-0">
                  {currentTargetingAction.rangeFt} ft.
                </span>
              )}
              {claimedToken && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onTargetSelf) onTargetSelf();
                  }}
                  className="px-2 py-0.5 rounded bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 hover:text-white text-[10px] border border-emerald-500/50 hover:border-emerald-400 shrink-0 font-bold transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1"
                  title={`Cast on self (${claimedToken.name || 'Hero'})`}
                >
                  <span>Target Self</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onEndTurn && (
                <button
                  type="button"
                  onClick={handleEndTurnClick}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition-all cursor-pointer active:scale-95 flex items-center gap-1 shrink-0 ${
                    isMyTurn
                      ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/30 animate-pulse'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700'
                  }`}
                  title={isMyTurn ? "Your Turn: Click to Pass Turn" : "Pass Turn"}
                >
                  Pass Turn
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDockMinimizedWhileAiming(prev => !prev)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1 shrink-0"
                title={isDockMinimizedWhileAiming ? "Expand Character Dock" : "Minimize Character Dock"}
              >
                {isDockMinimizedWhileAiming ? <ChevronUp className="w-3.5 h-3.5 text-amber-400" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{isDockMinimizedWhileAiming ? "Show HUD" : "Minimize"}</span>
              </button>
              <button
                type="button"
                onClick={handleCancelActiveTargeting}
                className="px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-500/40 hover:bg-rose-900/80 text-rose-200 hover:text-white transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1 shrink-0"
                title="Cancel Targeting (Esc)"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          </div>

          {multiTargetMax > 0 && multiTargetTokens.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-zinc-800/80 text-[10px]">
              <span className="text-emerald-400 font-bold uppercase tracking-wider">Targets:</span>
              {multiTargetTokens.map((t: any, idx: number) => (
                <button
                  key={t.id || idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveMultiTarget?.(t.id);
                  }}
                  className="px-2 py-0.5 rounded-md bg-emerald-950/80 hover:bg-rose-950/80 border border-emerald-500/50 hover:border-rose-400 text-emerald-200 hover:text-rose-200 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title={`Click to deselect ${t.name}`}
                >
                  <span>#{idx + 1} {t.name}</span>
                  <X className="w-2.5 h-2.5" />
                </button>
              ))}
            </div>
          )}

          {/* Inline Upcast Slot Selector while Aiming Leveled Spells */}
          {(currentTargetingAction.level ?? 0) >= 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-1 border-t border-zinc-800/80 flex-wrap text-[10px]">
              <span className="text-zinc-400 font-bold uppercase tracking-wider mr-1">
                Cast Slot Level:
              </span>
              {Array.from(
                { length: 9 - (currentTargetingAction.level ?? 1) + 1 },
                (_, i) => (currentTargetingAction.level ?? 1) + i
              ).map(slotLvl => {
                const baseSpell =
                  spellsList.find(
                    s => s.id === currentTargetingAction.id || s.name.trim().toLowerCase() === currentTargetingAction.name.trim().toLowerCase()
                  ) || currentTargetingAction;
                const activeSlot = currentTargetingAction.spellSlotRequired ?? currentTargetingAction.castAtLevel ?? currentTargetingAction.level ?? 1;
                const isSelected = activeSlot === slotLvl;
                const slotInfo = characterData?.spellSlots?.[slotLvl];
                const previewAction = buildActionAtSlotLevel(baseSpell, slotLvl);
                const effectiveCastLvl = previewAction.castAtLevel ?? slotLvl;
                const isUpcast = effectiveCastLvl > (baseSpell.level ?? 1);
                return (
                  <button
                    key={slotLvl}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActionUpcastLevel(baseSpell, slotLvl);
                    }}
                    className={`px-2 py-0.5 rounded-md font-mono font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? isUpcast
                          ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_8px_rgba(217,70,239,0.35)]'
                          : 'bg-blue-500/25 border-blue-400 text-blue-200'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
                    }`}
                    title={`Cast ${baseSpell.name} at ${formatSpellLevelLabel(effectiveCastLvl)} Level (Uses ${formatSpellLevelLabel(slotLvl)} Level Slot)${previewAction.damageFormula ? ` (${previewAction.damageFormula})` : ''}${slotInfo ? ` — ${slotInfo.available}/${slotInfo.total} slots` : ''}`}
                  >
                    <span>
                      {effectiveCastLvl > slotLvl
                        ? `Lv ${effectiveCastLvl} (${formatSpellLevelLabel(slotLvl)} Slot)`
                        : formatSpellLevelLabel(slotLvl)}
                    </span>
                    {isSelected && previewAction.damageFormula && (
                      <span className="text-[9px] opacity-90">({previewAction.damageFormula.replace(/\s+/g, '')})</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* DESKTOP HOVER & CLICKED AURA DETAIL POPOVER                               */}
      {/* ========================================================================= */}
      {(() => {
        const detailAction = hoveredAction || pinnedAction;
        if (!detailAction || currentTargetingAction) return null;
        const baseSpell =
          spellsList.find(
            s => s.id === detailAction.id || s.name.trim().toLowerCase() === detailAction.name.trim().toLowerCase()
          ) || detailAction;
        const baseLvl = baseSpell.level ?? detailAction.level ?? 0;
        const expendedSlot = detailAction.spellSlotRequired ?? baseLvl;
        const currentSlot = detailAction.castAtLevel ?? baseLvl;
        const isUpcasted = baseLvl >= 1 && currentSlot > baseLvl;
        const canDecrementSlot = baseLvl >= 1 && expendedSlot > baseLvl;
        const canIncrementSlot = baseLvl >= 1 && expendedSlot < 9 && currentSlot < 9;

        return (
          <div
            onPointerDown={handleStartPopoverDrag}
            style={{ transform: `translate3d(${popoverDragOffset.x}px, ${popoverDragOffset.y}px, 0)` }}
            title="Click and drag to move menu"
            className={`${pinnedAction ? 'block' : 'hidden md:block'} pointer-events-auto relative mb-2 px-4 py-3 rounded-xl bg-zinc-950/98 border border-zinc-700/90 shadow-2xl text-left w-full max-w-2xl animate-in fade-in duration-100 cursor-move touch-none select-none`}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap pr-8">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="w-6 h-6 rounded-md bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
                  {renderActionGlyph(detailAction, 'w-3.5 h-3.5')}
                </div>
                <span className="font-bold text-white font-mono text-xs">{detailAction.name}</span>
                <GripHorizontal className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                {detailAction.sourceLabel && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-zinc-300">
                    {detailAction.sourceLabel}
                  </span>
                )}
                {detailAction.level !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-blue-950 border border-blue-500/40 text-[10px] font-mono text-blue-300 font-bold">
                    {detailAction.level === 0 ? 'Cantrip' : `${formatSpellLevelLabel(detailAction.level)} Level`}
                  </span>
                )}
                {baseLvl >= 1 && (
                  <div className="inline-flex items-center rounded border border-fuchsia-500/50 bg-fuchsia-950 overflow-hidden text-[10px] font-mono font-bold">
                    {canDecrementSlot && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionUpcastLevel(baseSpell, expendedSlot - 1);
                        }}
                        className="px-1.5 py-0.5 bg-zinc-950/70 hover:bg-zinc-800 text-fuchsia-200 hover:text-white cursor-pointer transition-colors"
                        title={`Decrease Slot Level (Currently casts at ${formatSpellLevelLabel(currentSlot)} Level, uses ${formatSpellLevelLabel(expendedSlot)} Slot)`}
                      >
                        −
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionUpcastLevel(baseSpell, !canIncrementSlot ? baseLvl : expendedSlot + 1);
                      }}
                      className="px-1.5 py-0.5 text-fuchsia-300 hover:text-white cursor-pointer transition-colors"
                      title="Click to cycle Spell Slot Level"
                    >
                      {isUpcasted
                        ? currentSlot > expendedSlot
                          ? `▲ Casts ${formatSpellLevelLabel(currentSlot)} (${formatSpellLevelLabel(expendedSlot)} Slot)`
                          : `▲ Upcast: ${formatSpellLevelLabel(currentSlot)} Slot`
                        : `▲ Upcast Slot`}
                    </button>
                    {canIncrementSlot && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionUpcastLevel(baseSpell, expendedSlot + 1);
                        }}
                        className="px-1.5 py-0.5 bg-zinc-950/70 hover:bg-fuchsia-800/80 text-fuchsia-200 hover:text-white border-l border-fuchsia-500/30 cursor-pointer transition-colors"
                        title={`Upcast to ${formatSpellLevelLabel(Math.min(9, currentSlot + 1))} Level (Uses ${formatSpellLevelLabel(expendedSlot + 1)} Level Slot)`}
                      >
                        +
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-300 flex-wrap">
                {detailAction.castingTime && (
                  <span className="text-amber-300 font-semibold">{detailAction.castingTime}</span>
                )}
                {detailAction.rangeFt !== undefined && (
                  <span>• {detailAction.rangeFt > 0 ? `${detailAction.rangeFt} ft.` : 'Self'}</span>
                )}
                {isAttackRollAction(detailAction) && detailAction.hitBonus !== undefined && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRollToHit(detailAction);
                    }}
                    className="px-2 py-0.5 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/50 hover:border-emerald-400 text-emerald-300 hover:text-white font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
                    title={`Click to Roll to Hit: 1d20 ${String(detailAction.hitBonus).startsWith('+') || String(detailAction.hitBonus).startsWith('-') ? detailAction.hitBonus : `+${detailAction.hitBonus}`}`}
                  >
                    To Hit: {String(detailAction.hitBonus).startsWith('+') || String(detailAction.hitBonus).startsWith('-') ? detailAction.hitBonus : `+${detailAction.hitBonus}`}
                  </button>
                )}
                {detailAction.saveDc && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-500/50 text-amber-300 font-bold">
                    Save: DC {detailAction.saveDc} {detailAction.saveAbility || ''}
                  </span>
                )}
                {detailAction.damageFormula && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRollDamage(detailAction);
                    }}
                    className={`px-2 py-0.5 rounded font-bold border transition-all cursor-pointer active:scale-95 shadow-sm ${
                      isUpcasted
                        ? 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-400/70 hover:border-fuchsia-300 text-fuchsia-200 hover:text-white shadow-[0_0_10px_rgba(217,70,239,0.35)]'
                        : detailAction.isHeal
                        ? 'bg-emerald-950 hover:bg-emerald-900 border-emerald-500/50 hover:border-emerald-400 text-emerald-300 hover:text-white'
                        : 'bg-rose-950 hover:bg-rose-900 border-rose-500/50 hover:border-rose-400 text-rose-300 hover:text-white'
                    }`}
                    title={`Click to Roll Dice: ${detailAction.damageFormula} ${detailAction.damageType || ''}`}
                  >
                    {detailAction.damageFormula} {detailAction.damageType || ''}
                  </button>
                )}
                {detailAction.uses && (
                  <span className="px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/50 text-indigo-300 font-bold">
                    Uses: {detailAction.uses.available}/{detailAction.uses.total}{detailAction.uses.resetType ? ` • ${detailAction.uses.resetType}` : ''}
                  </span>
                )}
                {/* Dispel Active Effect Button if this spell or aura is currently active on the battlemap */}
                {(() => {
                  const matchingActiveEffect = activeEffects.find(eff =>
                    eff.id === detailAction.id ||
                    eff.spellId === detailAction.id ||
                    eff.name.trim().toLowerCase() === detailAction.name.trim().toLowerCase() ||
                    eff.label?.trim().toLowerCase() === detailAction.name.trim().toLowerCase()
                  );
                  if (!matchingActiveEffect || !onDispelEffect) return null;
                  return (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDispelEffect(matchingActiveEffect.id);
                        setHoveredAction(null);
                        setPinnedAction(null);
                        onClearInspectedAura?.();
                      }}
                      className="px-2 py-0.5 rounded bg-red-950/90 hover:bg-red-900 border border-red-500/60 hover:border-red-400 text-red-200 hover:text-white font-bold transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1 shrink-0"
                      title={`Dispel / End ${matchingActiveEffect.name} from battlemap`}
                    >
                      <X className="w-3 h-3 text-red-300" />
                      <span>Dispel Active Spell</span>
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* Top-right X Close Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHoveredAction(null);
                setPinnedAction(null);
                onClearInspectedAura?.();
              }}
              className="absolute top-2.5 right-2.5 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Close Description (Escape)"
              aria-label="Close Description"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {detailAction.notes && (
              <div className="text-[10px] font-mono text-amber-400/90 mt-1">
                Properties & Mastery: {detailAction.notes}
              </div>
            )}
            {detailAction.specialAbilities && detailAction.specialAbilities.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mt-2 pt-1.5 border-t border-zinc-800/80">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                  Special Triggers:
                </span>
                {detailAction.specialAbilities.map((trig) => (
                  <button
                    key={trig.id}
                    type="button"
                    onClick={(e) => handleTriggerSpecialAbility(e, detailAction, trig)}
                    className={`px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold transition-all cursor-pointer active:scale-95 ${getSpecialTriggerBadgeClasses(trig.accentColor)}`}
                    title={`${trig.name}${trig.castingTime ? ` (${trig.castingTime})` : ''}: ${trig.description}`}
                  >
                    {trig.label}
                  </button>
                ))}
              </div>
            )}
            <div className={`text-[11px] text-zinc-300 mt-1.5 font-sans leading-relaxed ${pinnedAction ? 'max-h-36 overflow-y-auto pr-1 sidebar-scrollbar' : 'line-clamp-3'}`}>
              {detailAction.description}
            </div>
            {detailAction.atHigherLevels && (
              <div className="text-[10px] font-sans text-fuchsia-300/90 mt-1 line-clamp-2">
                <strong className="font-mono uppercase text-fuchsia-400">At Higher Levels: </strong>
                {detailAction.atHigherLevels}
              </div>
            )}
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MOBILE COMPACT BAR (< 768px)                                              */}
      {/* ========================================================================= */}
      {!isDockMinimizedWhileAiming && (
        <div className="flex md:hidden pointer-events-auto items-center justify-between gap-2.5 w-full max-w-md mx-auto p-2.5 rounded-xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
          {/* Square Character Portrait */}
          <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-zinc-700 bg-zinc-900 shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-zinc-400 font-mono">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="absolute bottom-0 right-0 px-1 bg-zinc-950/90 border-t border-l border-zinc-700 text-amber-300 font-mono font-bold text-[9px] flex items-center">
              <Shield className="w-2.5 h-2.5 text-amber-400 mr-0.5" />
              {ac}
            </div>
          </div>

          {/* Character Summary & Open Sheet Trigger */}
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(prev => !prev)}
            className="flex-1 flex flex-col items-start px-2 py-1 rounded-lg hover:bg-zinc-900/80 transition-colors text-left min-w-0 cursor-pointer"
          >
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-xs font-bold text-white font-mono truncate">{name}</span>
              <span className="text-[10px] font-mono font-bold text-emerald-400 shrink-0">
                HP {currentHp}/{maxHp}
              </span>
              <span
                className={`px-1 py-0.2 rounded text-[8px] font-mono font-bold shrink-0 border ${
                  isDdbSyncEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                }`}
              >
                {isDdbSyncEnabled ? 'DDB ON' : 'DDB OFF'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-300 mt-0.5 min-w-0">
              <Swords className="w-3 h-3 text-rose-400 shrink-0" />
              <span className="font-semibold truncate whitespace-nowrap">
                {attacksList.length} Atk • {spellsList.length} Spells
              </span>
              <ChevronUp className={`w-3.5 h-3.5 text-amber-400 shrink-0 transition-transform ${isMobileDrawerOpen ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {/* Sync & Turn Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {(Boolean(activeWildShape) ||
              characterData?.canWildShape ||
              characterData?.name?.toLowerCase().includes("g'aiah") ||
              characterData?.name?.toLowerCase().includes("gaiah") ||
              characterData?.name?.toLowerCase().includes("g’aiah") ||
              characterData?.name?.toLowerCase().includes("rumble") ||
              characterData?.name?.toLowerCase().startsWith("rum ") ||
              characterData?.name?.toLowerCase() === "rum" ||
              claimedToken?.name?.toLowerCase().includes("g'aiah") ||
              claimedToken?.name?.toLowerCase().includes("gaiah") ||
              claimedToken?.name?.toLowerCase().includes("g’aiah") ||
              claimedToken?.name?.toLowerCase().includes("rumble") ||
              claimedToken?.name?.toLowerCase().startsWith("rum ") ||
              claimedToken?.name?.toLowerCase() === "rum" ||
              characterData?.classLevel?.toLowerCase().includes("druid")) && onOpenWildShape && (
              <button
                type="button"
                onClick={() => {
                  setIsHoveringWildShapeBtn(false);
                  if (activeWildShape && onRevertWildShape) {
                    onRevertWildShape();
                  } else {
                    onOpenWildShape();
                  }
                }}
                onMouseEnter={() => setIsHoveringWildShapeBtn(true)}
                onMouseLeave={() => setIsHoveringWildShapeBtn(false)}
                className={`hidden sm:flex px-2.5 py-2 rounded-lg font-mono text-[10px] font-bold transition-all cursor-pointer items-center gap-1 border ${
                  activeWildShape
                    ? isHoveringWildShapeBtn
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                      : 'bg-amber-500/20 border-amber-400 text-amber-200 animate-pulse'
                    : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                }`}
                title={activeWildShape ? 'Transform back' : 'Wild Shape'}
              >
                <PawPrint className="w-3.5 h-3.5" />
                <span>
                  {activeWildShape
                    ? isHoveringWildShapeBtn
                      ? 'Transform back'
                      : activeWildShape.beastName
                    : 'Wild Shape'}
                </span>
              </button>
            )}

            {onToggleAutoRollDice && (
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    setHighlightAutoRollToggle(false);
                    onToggleAutoRollDice(!isAutoRollDiceEnabled);
                  }}
                  role="switch"
                  aria-checked={isAutoRollDiceEnabled}
                  className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 text-[11px] font-mono font-bold ${
                    highlightAutoRollToggle
                      ? 'ring-2 ring-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.85)] animate-pulse '
                      : ''
                  }${
                    isAutoRollDiceEnabled
                      ? 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border-amber-500/50 shadow-sm'
                      : 'bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                  }`}
                  title={
                    isAutoRollDiceEnabled
                      ? 'Automatic Dice Rolling is ON — casting spells/actions rolls 3D dice automatically (Click to turn OFF for spell animations only)'
                      : 'Automatic Dice Rolling is OFF — casting spells/actions plays spell animations only without rolling dice (Click to turn ON)'
                  }
                >
                  <Dices className={`w-3.5 h-3.5 ${isAutoRollDiceEnabled ? 'text-amber-400' : 'text-zinc-500'}`} />
                  <div
                    className={`w-6 h-3.5 rounded-full p-0.5 transition-colors flex items-center ${
                      isAutoRollDiceEnabled ? 'bg-amber-500 justify-end' : 'bg-zinc-700 justify-start'
                    }`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
                  </div>
                  <span className="hidden lg:inline">
                    Auto Roll: {isAutoRollDiceEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
                {highlightAutoRollToggle && (
                  <div
                    onClick={() => setHighlightAutoRollToggle(false)}
                    className="absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-xl bg-amber-500 text-zinc-950 font-mono text-[10px] font-extrabold shadow-[0_6px_20px_rgba(245,158,11,0.65)] flex items-center gap-1.5 z-50 animate-bounce cursor-pointer"
                  >
                    <span>🎲 Toggle Auto Roll ON/OFF here anytime!</span>
                    <span className="text-xs leading-none">▼</span>
                  </div>
                )}
              </div>
            )}

            {onToggleDdbSync && (
              <button
                type="button"
                onClick={() => onToggleDdbSync(!isDdbSyncEnabled)}
                className={`hidden sm:flex px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold border transition-all cursor-pointer items-center gap-1.5 ${
                  isDdbSyncEnabled
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                }`}
                title={isDdbSyncEnabled ? 'D&D Beyond Sync is ON (Click to turn OFF)' : 'D&D Beyond Sync is OFF (Click to turn ON)'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isDdbSyncEnabled ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-zinc-600'
                  }`}
                />
                <span>DDB</span>
              </button>
            )}

            {onRefreshDdb && (
              <button
                type="button"
                onClick={onRefreshDdb}
                disabled={isSyncingDdb}
                className="min-w-[34px] min-h-[34px] px-2 py-1.5 rounded-lg bg-zinc-900 text-emerald-400 hover:text-emerald-300 border border-emerald-500/40 cursor-pointer flex items-center justify-center gap-1 text-[10px] font-mono font-bold disabled:opacity-60"
                title="Sync Live Sheet Now"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDdb ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
            )}

            {onSavePlayerState && (
              <button
                type="button"
                onClick={onSavePlayerState}
                disabled={isSavingPlayerState}
                className={`min-w-[34px] min-h-[34px] px-2 py-1.5 rounded-lg border cursor-pointer flex items-center justify-center gap-1 text-[10px] font-mono font-bold transition-all ${
                  recentlySavedPlayerState
                    ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                    : 'bg-zinc-900 border-sky-500/40 text-sky-300 hover:text-white'
                }`}
                title="Save your HP, spell slots, and session state"
              >
                {recentlySavedPlayerState ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{recentlySavedPlayerState ? 'Saved' : 'Save'}</span>
              </button>
            )}

            {onOpenRollLog && (
              <button
                type="button"
                onClick={onOpenRollLog}
                className={`relative min-w-[34px] min-h-[34px] p-2 rounded-lg border cursor-pointer flex items-center justify-center transition-all ${
                  isRollLogOpen
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-zinc-900 border-zinc-800 text-amber-300 hover:text-amber-200'
                }`}
                title="Open Roll Log"
              >
                <ScrollText className="w-3.5 h-3.5" />
                {rollLogUnreadCount > 0 && !isRollLogOpen && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-1 rounded-full bg-amber-500 text-zinc-950 text-[8px] font-mono font-extrabold flex items-center justify-center">
                    {rollLogUnreadCount}
                  </span>
                )}
              </button>
            )}

            {onEndTurn && (
              <button
                type="button"
                onClick={handleEndTurnClick}
                className={`px-2 sm:px-3 py-2 rounded-lg font-mono text-[10px] sm:text-[11px] font-bold whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                  isMyTurn
                    ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/20 animate-pulse'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
                }`}
                title={isMyTurn ? "Your Turn: Click to Pass Turn" : "Pass Turn"}
              >
                <span className="sm:hidden">Pass</span>
                <span className="hidden sm:inline">Pass Turn</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MOBILE SLIDE-UP D&D BEYOND ACTION SHEET                                   */}
      {/* ========================================================================= */}
      {isMobileDrawerOpen && !isDockMinimizedWhileAiming && (
        <div className="fixed inset-x-0 bottom-0 z-[120] max-h-[86dvh] flex flex-col bg-zinc-950/98 backdrop-blur-2xl border-t border-zinc-800 rounded-t-2xl shadow-[0_-20px_50px_rgba(0,0,0,0.95)] p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pointer-events-auto animate-in slide-in-from-bottom duration-200 md:hidden">
          <div className="w-12 h-1.5 bg-zinc-700/80 rounded-full mx-auto mb-2 shrink-0" />
          <div className="flex flex-col gap-2.5 pb-3 border-b border-zinc-800 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-zinc-700 bg-zinc-900 shrink-0">
                {avatarUrl ? <img src={avatarUrl} alt={name} className="w-full h-full object-cover" /> : null}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-white font-mono truncate">{name}</span>
                  {isLiveSynced && (
                    <span className="px-1.5 py-0.2 rounded bg-red-500/20 border border-red-500/40 text-red-300 text-[9px] font-mono font-bold shrink-0">
                      D&D BEYOND LIVE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                  {classLevel && <span className="text-amber-300">{classLevel}</span>}
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    {onAdjustHp && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdjustHp(e.shiftKey ? -5 : -1);
                        }}
                        disabled={currentHp <= 0}
                        className="w-4 h-4 rounded bg-zinc-900 hover:bg-rose-500/30 border border-zinc-700 text-zinc-300 disabled:opacity-35 flex items-center justify-center text-[10px] font-bold leading-none"
                        title="Decrease HP (-1, Shift+Click for -5)"
                      >
                        −
                      </button>
                    )}
                    <span>HP {currentHp}/{maxHp}</span>
                    {onAdjustHp && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdjustHp(e.shiftKey ? 5 : 1);
                        }}
                        disabled={currentHp >= maxHp}
                        className="w-4 h-4 rounded bg-zinc-900 hover:bg-emerald-500/30 border border-zinc-700 text-zinc-300 disabled:opacity-35 flex items-center justify-center text-[10px] font-bold leading-none"
                        title="Increase HP (+1, Shift+Click for +5)"
                      >
                        +
                      </button>
                    )}
                  </span>
                  <span>•</span>
                  <span className="text-sky-300">AC {ac}</span>
                  <span>•</span>
                  <span>{speed}</span>
                  {traitsList.length > 0 && (
                    <>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => setShowTraitsModal(true)}
                        className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <ScrollText className="w-2.5 h-2.5" />
                        <span>Traits ({traitsList.length})</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {onToggleAutoRollDice && (
                <button
                  type="button"
                  onClick={() => onToggleAutoRollDice(!isAutoRollDiceEnabled)}
                  className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono font-bold ${
                    isAutoRollDiceEnabled
                      ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                  title={
                    isAutoRollDiceEnabled
                      ? 'Automatic Dice Rolling is ON (Tap to turn OFF and play spell animations only)'
                      : 'Automatic Dice Rolling is OFF — Animations Only (Tap to turn ON)'
                  }
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Auto Roll: {isAutoRollDiceEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}
              {onToggleDdbSync && (
                <button
                  type="button"
                  onClick={() => onToggleDdbSync(!isDdbSyncEnabled)}
                  className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono font-bold ${
                    isDdbSyncEnabled
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                  title={isDdbSyncEnabled ? 'D&D Beyond Sync is ON (Tap to turn OFF)' : 'D&D Beyond Sync is OFF (Tap to turn ON)'}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDdbSyncEnabled ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-zinc-600'
                    }`}
                  />
                  <span>DDB Sync: {isDdbSyncEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}
              {onRefreshDdb && (
                <button
                  type="button"
                  onClick={onRefreshDdb}
                  disabled={isSyncingDdb}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 text-emerald-400 hover:text-white border border-emerald-500/40 transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-mono font-bold disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDdb ? 'animate-spin' : ''}`} />
                  <span>{isSyncingDdb ? 'Syncing...' : 'Sync'}</span>
                </button>
              )}
              {onSavePlayerState && (
                <button
                  type="button"
                  onClick={onSavePlayerState}
                  disabled={isSavingPlayerState}
                  className={`px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-mono font-bold ${
                    recentlySavedPlayerState
                      ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                      : 'bg-zinc-900 border-sky-500/40 text-sky-300 hover:text-white'
                  }`}
                >
                  {recentlySavedPlayerState ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{recentlySavedPlayerState ? 'Saved' : 'Save'}</span>
                </button>
              )}
              {onOpenRollLog && (
                <button
                  type="button"
                  onClick={onOpenRollLog}
                  className={`relative px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-mono font-bold ${
                    isRollLogOpen
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-zinc-900 border-zinc-800 text-amber-300 hover:text-white'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>Rolls</span>
                  {rollLogUnreadCount > 0 && !isRollLogOpen && (
                    <span className="ml-0.5 px-1 rounded-full bg-amber-500 text-zinc-950 text-[9px] font-extrabold">
                      {rollLogUnreadCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="grid grid-cols-7 gap-1 py-2 shrink-0">
            {categoryTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-mono font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer border ${
                  activeCategory === tab.id
                    ? tab.activeClass
                    : 'border-zinc-800 text-zinc-400 bg-zinc-900/60'
                }`}
              >
                <span className="truncate">{tab.shortLabel}</span>
                <span className="text-[9px] opacity-75 font-normal">({tab.count})</span>
              </button>
            ))}
          </div>

          {/* Spell Level Sub-Filter Pills (Mobile Spells Tab) */}
          {activeCategory === 'spells' && availableSpellLevels.length > 0 && (
            <div className="flex items-center gap-1.5 pb-2 overflow-x-auto sidebar-scrollbar shrink-0">
              <button
                type="button"
                onClick={() => setSelectedSpellLevel('all')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer shrink-0 ${
                  selectedSpellLevel === 'all'
                    ? 'bg-blue-500/25 border-blue-400 text-blue-200'
                    : 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                }`}
              >
                All ({spellsList.length})
              </button>
              {availableSpellLevels.map(lvl => {
                const countForLvl = spellsList.filter(s => (s.level ?? 0) === lvl).length;
                const slotInfo = lvl > 0 ? characterData?.spellSlots?.[lvl] : undefined;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedSpellLevel(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                      selectedSpellLevel === lvl
                        ? 'bg-blue-500/25 border-blue-400 text-blue-200'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <span>{formatSpellLevelLabel(lvl)}</span>
                    <span className="opacity-70">({countForLvl})</span>
                    {slotInfo && (
                      <span className="ml-0.5 px-1 rounded bg-blue-950 text-blue-300 border border-blue-500/30 text-[9px] flex items-center gap-1">
                        {onAdjustSpellSlot && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (slotInfo.available > 0) onAdjustSpellSlot(lvl, -1);
                            }}
                            className={`px-0.5 rounded bg-zinc-900/90 hover:bg-rose-500/30 text-zinc-300 font-bold ${slotInfo.available <= 0 ? 'opacity-30 pointer-events-none' : ''}`}
                            title={`Remove 1 Level ${lvl} slot`}
                          >
                            −
                          </span>
                        )}
                        <span>{slotInfo.available}/{slotInfo.total}</span>
                        {onAdjustSpellSlot && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (slotInfo.available < slotInfo.total) onAdjustSpellSlot(lvl, 1);
                            }}
                            className={`px-0.5 rounded bg-zinc-900/90 hover:bg-emerald-500/30 text-zinc-300 font-bold ${slotInfo.available >= slotInfo.total ? 'opacity-30 pointer-events-none' : ''}`}
                            title={`Add 1 Level ${lvl} slot`}
                          >
                            +
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Martial Riders Quick-Toggles (Mobile) */}
          {renderMartialRidersBar(true)}

          {/* Action Rows */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[140px] max-h-[46dvh] sidebar-scrollbar">
            {currentCategoryList.map((rawAction, idx) => {
              const action = getEffectiveAction(rawAction);
              const baseLevel = rawAction.level ?? 0;
              const expendedSlot = action.spellSlotRequired ?? baseLevel;
              const currentSlot = action.castAtLevel ?? baseLevel;
              const isUpcasted = baseLevel >= 1 && currentSlot > baseLevel;
              const canDecrementSlot = baseLevel >= 1 && expendedSlot > baseLevel;
              const canIncrementSlot = baseLevel >= 1 && expendedSlot < 9 && currentSlot < 9;
              const isTargetingThis = currentTargetingAction?.id === action.id;
              return (
                <div
                  key={action.id || idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    handleClickActionCard(action, true);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setInspectedAction(action);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleClickActionCard(action, true);
                    }
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer select-none ${
                    isTargetingThis
                      ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400'
                      : isUpcasted
                      ? 'border-fuchsia-500/50 bg-fuchsia-950/20 hover:bg-zinc-850'
                      : 'border-zinc-800 bg-zinc-900/70 hover:bg-zinc-850'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
                      {renderActionGlyph(action, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white font-mono truncate">{action.name}</span>
                        {rawAction.level !== undefined && (
                          rawAction.level === 0 ? (
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-950 border border-blue-500/40 text-blue-300 font-bold shrink-0">
                              Cantrip
                            </span>
                          ) : (
                            <div
                              className="inline-flex items-center rounded bg-zinc-950 border border-blue-500/40 overflow-hidden shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {canDecrementSlot && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionUpcastLevel(rawAction, expendedSlot - 1);
                                  }}
                                  className="px-1 py-0.2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-[9px] font-mono font-bold cursor-pointer"
                                  title="Decrease Spell Slot Level"
                                >
                                  −
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActionUpcastLevel(rawAction, !canIncrementSlot ? baseLevel : expendedSlot + 1);
                                }}
                                className={`px-1.5 py-0.2 text-[9px] font-mono font-bold cursor-pointer ${
                                  isUpcasted
                                    ? 'bg-fuchsia-950 text-fuchsia-200'
                                    : 'bg-blue-950 text-blue-300 hover:text-white'
                                }`}
                                title="Tap to Upcast at a Higher Spell Slot Level"
                              >
                                {isUpcasted
                                  ? currentSlot > expendedSlot
                                    ? `▲ ${formatSpellLevelLabel(currentSlot)} (${formatSpellLevelLabel(expendedSlot)} Slot)`
                                    : `▲ ${formatSpellLevelLabel(currentSlot)} Slot`
                                  : `${formatSpellLevelLabel(baseLevel)} ▲`}
                              </button>
                            </div>
                          )
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">
                        {action.sourceLabel || action.castingTime || 'Action'}
                        {action.rangeFt !== undefined ? ` • ${action.rangeFt > 0 ? `${action.rangeFt} ft.` : 'Self'}` : ''}
                      </div>
                      {action.specialAbilities && action.specialAbilities.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-1" onClick={(e) => e.stopPropagation()}>
                          {action.specialAbilities.map((trig) => (
                            <button
                              key={trig.id}
                              type="button"
                              onClick={(e) => handleTriggerSpecialAbility(e, action, trig, true)}
                              className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-bold transition-all cursor-pointer active:scale-95 ${getSpecialTriggerBadgeClasses(trig.accentColor)}`}
                              title={`${trig.name}${trig.castingTime ? ` (${trig.castingTime})` : ''}: ${trig.description}`}
                            >
                              {trig.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                    {isAttackRollAction(action) && action.hitBonus !== undefined && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRollToHit(action);
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/50 hover:border-emerald-400 text-emerald-300 hover:text-white font-bold transition-all cursor-pointer active:scale-95 shadow-sm shrink-0"
                        title={`Click to Roll to Hit: 1d20 ${String(action.hitBonus).startsWith('+') || String(action.hitBonus).startsWith('-') ? action.hitBonus : `+${action.hitBonus}`}`}
                      >
                        {String(action.hitBonus).startsWith('+') || String(action.hitBonus).startsWith('-') ? action.hitBonus : `+${action.hitBonus}`}
                      </button>
                    )}
                    {action.saveDc && (
                      <span className="px-2 py-1 rounded-lg bg-amber-950 border border-amber-500/50 text-amber-300 font-bold">
                        DC {action.saveDc}
                      </span>
                    )}
                    {action.damageFormula && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAction(action);
                            setIsMobileDrawerOpen(false);
                          }}
                          className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer active:scale-95 ${
                            isUpcasted
                              ? 'bg-fuchsia-950/90 hover:bg-fuchsia-900 border-fuchsia-400/60 text-fuchsia-200'
                              : action.isHeal
                              ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-500/50 text-emerald-300'
                              : 'bg-rose-950/90 hover:bg-rose-900 border-rose-500/50 text-rose-300'
                          }`}
                          title={`Cast & Fire: ${action.name} (${action.damageFormula})`}
                        >
                          {(action.extraDamageFormula ? (action.baseDamageFormula || action.damageFormula) : action.damageFormula).replace(/\s+/g, '')}
                        </button>
                        {action.extraDamageFormula && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectAction(action);
                              setIsMobileDrawerOpen(false);
                            }}
                            className="px-2 py-1 rounded-lg font-bold border border-amber-500/50 bg-amber-950/90 hover:bg-amber-900 text-amber-300 transition-all cursor-pointer active:scale-95"
                            title={`Automatic ${action.extraDamageLabel || 'Radiant'} Damage (${action.extraDamageFormula} ${action.extraDamageType || 'radiant'}) included in attack roll (${action.damageFormula})`}
                          >
                            {action.extraDamageFormula}
                          </button>
                        )}
                      </>
                    )}
                    {action.uses && (
                      <span className="px-1.5 py-1 rounded-lg bg-indigo-950 border border-indigo-500/40 text-indigo-300 font-bold">
                        {action.uses.available}/{action.uses.total}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isMobileDrawerOpen && !isDockMinimizedWhileAiming && (
        <div
          className="fixed inset-0 z-[115] bg-black/60 backdrop-blur-xs pointer-events-auto md:hidden"
          onClick={() => setIsMobileDrawerOpen(false)}
        />
      )}

      {/* ========================================================================= */}
      {/* DESKTOP D&D BEYOND TACTICAL CHARACTER SHEET HUD (>= 768px)                */}
      {/* ========================================================================= */}
      {!isDockMinimizedWhileAiming && (
        <div className="relative hidden md:flex pointer-events-auto flex-col w-full max-w-5xl rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-[0_12px_40px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Top Crimson/Amber D&D Beyond Accent Trim */}
        <div className="h-0.5 w-full bg-gradient-to-r from-red-600 via-amber-500 to-red-600" />

        {/* Top-Right Corner Minimize / Expand Button */}
        <button
          type="button"
          onClick={() => setIsTrayCollapsed(prev => !prev)}
          className={`absolute top-2.5 right-3 z-20 p-1.5 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
            isTrayCollapsed
              ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/50 px-2.5 shadow-sm shadow-amber-500/10'
              : 'bg-zinc-950/90 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
          }`}
          title={isTrayCollapsed ? 'Expand Character Action Sheet' : 'Minimize Character Action Sheet'}
          aria-label={isTrayCollapsed ? 'Expand Character Action Sheet' : 'Minimize Character Action Sheet'}
        >
          {isTrayCollapsed ? (
            <>
              <ChevronUp className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-xs font-mono font-bold text-amber-300">Actions</span>
            </>
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {/* 1. HEADER BAR: CHARACTER IDENTITY, DDB STAT BLOCKS, SEARCH & CONTROLS */}
        <div className={`flex items-center justify-between gap-3 px-4 py-2.5 ${isTrayCollapsed ? 'pr-28' : 'pr-14'} bg-zinc-900/70 border-b border-zinc-800/90 flex-wrap`}>
          {/* Left: Portrait + Name + Class/Level */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-900 shrink-0 shadow-md">
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-zinc-400 font-mono text-xs">
                  {name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white font-mono truncate" title={name}>
                  {name}
                </h3>
                <button
                  type="button"
                  onClick={() => onToggleDdbSync && onToggleDdbSync(!isDdbSyncEnabled)}
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold tracking-wide shrink-0 flex items-center gap-1 transition-all cursor-pointer ${
                    isDdbSyncEnabled
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-zinc-800/90 border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                  title={
                    isDdbSyncEnabled
                      ? 'D&D Beyond Character Sheet Sync is ON (Click to toggle OFF)'
                      : 'D&D Beyond Character Sheet Sync is OFF — using local VTT sheet (Click to toggle ON)'
                  }
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDdbSyncEnabled ? 'bg-emerald-400 shadow-[0_0_5px_#34d399]' : 'bg-zinc-500'
                    }`}
                  />
                  <span>{isDdbSyncEnabled ? 'DDB SYNC: ON' : 'DDB SYNC: OFF'}</span>
                </button>
                {isDdbSyncEnabled && isCharacterPrivate && (
                  <button
                    type="button"
                    onClick={onOpenPrivacyModal}
                    className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 hover:bg-amber-500/30 text-[9px] font-mono font-bold tracking-wide shrink-0 flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                    title="Character sheet is Private on D&D Beyond. Click to view quicklink to make it Public."
                  >
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                    <span>SHEET PRIVATE</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400 truncate">
                <span className="truncate">{[race, classLevel].filter(Boolean).join(' • ') || 'Player Character'}</span>
                {traitsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowTraitsModal(true)}
                    className="px-1.5 py-0.5 rounded bg-zinc-800/90 hover:bg-zinc-700/90 border border-zinc-700 hover:border-cyan-500/50 text-cyan-300 hover:text-cyan-200 text-[9px] font-mono font-bold shrink-0 flex items-center gap-1 transition-colors cursor-pointer"
                    title="View passive species, class, and feat traits"
                  >
                    <ScrollText className="w-2.5 h-2.5" />
                    <span>Traits ({traitsList.length})</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Center: D&D Beyond Vitals Stat Boxes (HP Bar, AC, Speed, PP, Spell Save DC) */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Hit Points Stat Box */}
            <div className="flex flex-col justify-center px-3 py-1 rounded-xl bg-zinc-950 border border-zinc-800 min-w-[165px]">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-zinc-400 uppercase font-bold flex items-center gap-1">
                  <Heart className="w-3 h-3 text-emerald-400" />
                  HP
                </span>
                <div className="flex items-center gap-1">
                  {onAdjustHp && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdjustHp(e.shiftKey ? -5 : -1);
                      }}
                      disabled={currentHp <= 0}
                      className="w-4 h-4 rounded bg-zinc-900 hover:bg-rose-500/30 border border-zinc-700 hover:border-rose-400 text-zinc-300 hover:text-rose-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-[11px] font-bold leading-none transition-colors cursor-pointer"
                      title="Decrease HP (-1, Shift+Click for -5)"
                    >
                      −
                    </button>
                  )}
                  <div>
                    <span className={`font-bold text-xs ${hpPercent <= 25 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {currentHp}
                    </span>
                    <span className="text-zinc-500"> / </span>
                    <span className="text-zinc-200 font-bold text-xs">{maxHp}</span>
                    {tempHp > 0 && (
                      <span className="ml-1 text-cyan-300 font-bold text-[10px]">(+{tempHp})</span>
                    )}
                  </div>
                  {onAdjustHp && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdjustHp(e.shiftKey ? 5 : 1);
                      }}
                      disabled={currentHp >= maxHp}
                      className="w-4 h-4 rounded bg-zinc-900 hover:bg-emerald-500/30 border border-zinc-700 hover:border-emerald-400 text-zinc-300 hover:text-emerald-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-[11px] font-bold leading-none transition-colors cursor-pointer"
                      title="Increase HP (+1, Shift+Click for +5)"
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
              <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    hpPercent > 50 ? 'bg-emerald-500' : hpPercent > 25 ? 'bg-amber-500' : 'bg-rose-600'
                  }`}
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>

            {/* Armor Class Stat Box */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 font-mono"
              title={`Armor Class: ${ac}`}
            >
              <Shield className="w-4 h-4 text-amber-400" />
              <div className="flex flex-col leading-none">
                <span className="text-[8px] text-zinc-500 uppercase font-bold">AC</span>
                <span className="text-xs font-bold text-white">{ac}</span>
              </div>
            </div>

            {/* Walking Speed Stat Box */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 font-mono"
              title={`Walking Speed: ${speed}`}
            >
              <Footprints className="w-3.5 h-3.5 text-sky-400" />
              <div className="flex flex-col leading-none">
                <span className="text-[8px] text-zinc-500 uppercase font-bold">Speed</span>
                <span className="text-xs font-bold text-zinc-200">{speed}</span>
              </div>
            </div>

            {/* Passive Perception Stat Box */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 font-mono"
              title={`Passive Perception: ${passivePerception}`}
            >
              <Eye className="w-3.5 h-3.5 text-violet-400" />
              <div className="flex flex-col leading-none">
                <span className="text-[8px] text-zinc-500 uppercase font-bold">Passive</span>
                <span className="text-xs font-bold text-zinc-200">{passivePerception}</span>
              </div>
            </div>

            {/* Spell Save DC / Spell Attack Box */}
            {spellSaveDc && spellsList.length > 0 && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-blue-500/30 font-mono"
                title={`Spell Save DC: ${spellSaveDc}${spellAttackBonus ? ` | Spell Attack: +${spellAttackBonus}` : ''}`}
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <div className="flex flex-col leading-none">
                  <span className="text-[8px] text-blue-400 uppercase font-bold">Spell DC</span>
                  <span className="text-xs font-bold text-white">
                    {spellSaveDc}
                    {spellAttackBonus !== undefined ? ` (+${spellAttackBonus})` : ''}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Search Filter + Sync DDB + Sheet Link + Turn & Collapse Controls */}
          <div className="flex items-center gap-1.5">
            {!isTrayCollapsed && (
              <div className="relative w-40 lg:w-48">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter actions/spells..."
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500/60 rounded-xl pl-8 pr-6 py-1.5 text-[11px] font-mono text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {onToggleAutoRollDice && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setHighlightAutoRollToggle(false);
                    onToggleAutoRollDice(!isAutoRollDiceEnabled);
                  }}
                  role="switch"
                  aria-checked={isAutoRollDiceEnabled}
                  className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 text-[11px] font-mono font-bold ${
                    highlightAutoRollToggle
                      ? 'ring-2 ring-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.85)] animate-pulse '
                      : ''
                  }${
                    isAutoRollDiceEnabled
                      ? 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border-amber-500/50 shadow-sm'
                      : 'bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                  }`}
                  title={
                    isAutoRollDiceEnabled
                      ? 'Automatic Dice Rolling is ON — casting spells/actions rolls 3D dice automatically (Click to turn OFF for spell animations only)'
                      : 'Automatic Dice Rolling is OFF — casting spells/actions plays spell animations only without rolling dice (Click to turn ON)'
                  }
                >
                  <Dices className={`w-3.5 h-3.5 ${isAutoRollDiceEnabled ? 'text-amber-400' : 'text-zinc-500'}`} />
                  <div
                    className={`w-6 h-3.5 rounded-full p-0.5 transition-colors flex items-center ${
                      isAutoRollDiceEnabled ? 'bg-amber-500 justify-end' : 'bg-zinc-700 justify-start'
                    }`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
                  </div>
                  <span className="hidden lg:inline">
                    Auto Roll: {isAutoRollDiceEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
                {highlightAutoRollToggle && (
                  <div
                    onClick={() => setHighlightAutoRollToggle(false)}
                    className="absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-xl bg-amber-500 text-zinc-950 font-mono text-[10px] font-extrabold shadow-[0_6px_20px_rgba(245,158,11,0.65)] flex items-center gap-1.5 z-50 animate-bounce cursor-pointer"
                  >
                    <span>🎲 Toggle Auto Roll ON/OFF here anytime!</span>
                    <span className="text-xs leading-none">▼</span>
                  </div>
                )}
              </div>
            )}

            {onToggleDdbSync && (
              <button
                type="button"
                onClick={() => onToggleDdbSync(!isDdbSyncEnabled)}
                role="switch"
                aria-checked={isDdbSyncEnabled}
                className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 text-[11px] font-mono font-bold ${
                  isDdbSyncEnabled
                    ? 'bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border-emerald-500/50 shadow-sm'
                    : 'bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                }`}
                title={
                  isDdbSyncEnabled
                    ? 'D&D Beyond Character Sheet Sync is ON (Click to turn OFF)'
                    : 'D&D Beyond Character Sheet Sync is OFF (Click to turn ON)'
                }
              >
                <div
                  className={`w-6 h-3.5 rounded-full p-0.5 transition-colors flex items-center ${
                    isDdbSyncEnabled ? 'bg-emerald-500 justify-end' : 'bg-zinc-700 justify-start'
                  }`}
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
                </div>
                <span className="hidden lg:inline">
                  DDB Sync: {isDdbSyncEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            {onRefreshDdb && (
              <button
                type="button"
                onClick={onRefreshDdb}
                disabled={isSyncingDdb}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-emerald-400 hover:text-emerald-300 border border-emerald-500/40 transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold disabled:opacity-60"
                title="Pull latest HP, AC, Attacks, Actions & Spells from D&D Beyond or ForgeBeyond now"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDdb ? 'animate-spin' : ''}`} />
                <span className="hidden lg:inline">{isSyncingDdb ? 'Syncing...' : 'Sync'}</span>
              </button>
            )}

            {onSavePlayerState && (
              <button
                type="button"
                onClick={onSavePlayerState}
                disabled={isSavingPlayerState}
                className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold ${
                  recentlySavedPlayerState
                    ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                    : 'bg-zinc-950 hover:bg-zinc-800 text-sky-300 hover:text-sky-200 border-sky-500/40'
                }`}
                title="Save your HP, temp HP, spell slots, and session state"
              >
                {recentlySavedPlayerState ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span className="hidden lg:inline">
                  {isSavingPlayerState ? 'Saving...' : recentlySavedPlayerState ? 'Saved' : 'Save'}
                </span>
              </button>
            )}

            {onOpenRollLog && (
              <button
                type="button"
                onClick={onOpenRollLog}
                className={`relative px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold ${
                  isRollLogOpen
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                    : 'bg-zinc-950 hover:bg-zinc-800 text-amber-300 hover:text-amber-200 border-zinc-800'
                }`}
                title="Toggle Player Roll Log"
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Roll Log</span>
                {rollLogUnreadCount > 0 && !isRollLogOpen && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-zinc-950 text-[9px] font-mono font-extrabold flex items-center justify-center shadow">
                    {rollLogUnreadCount}
                  </span>
                )}
              </button>
            )}

            {characterData?.readonlyUrl && (
              <a
                href={characterData.readonlyUrl}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
                title="Open D&D Beyond Character Sheet"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            {/* Wild Shape Button (Visible for Druids like G'aiah) */}
            {(Boolean(activeWildShape) ||
              characterData?.canWildShape ||
              characterData?.name?.toLowerCase().includes("g'aiah") ||
              characterData?.name?.toLowerCase().includes("gaiah") ||
              characterData?.name?.toLowerCase().includes("g’aiah") ||
              characterData?.name?.toLowerCase().includes("rumble") ||
              characterData?.name?.toLowerCase().startsWith("rum ") ||
              characterData?.name?.toLowerCase() === "rum" ||
              claimedToken?.name?.toLowerCase().includes("g'aiah") ||
              claimedToken?.name?.toLowerCase().includes("gaiah") ||
              claimedToken?.name?.toLowerCase().includes("g’aiah") ||
              claimedToken?.name?.toLowerCase().includes("rumble") ||
              claimedToken?.name?.toLowerCase().startsWith("rum ") ||
              claimedToken?.name?.toLowerCase() === "rum" ||
              characterData?.classLevel?.toLowerCase().includes("druid")) && onOpenWildShape && (
              <button
                type="button"
                onClick={() => {
                  setIsHoveringWildShapeBtn(false);
                  if (activeWildShape && onRevertWildShape) {
                    onRevertWildShape();
                  } else {
                    onOpenWildShape();
                  }
                }}
                onMouseEnter={() => setIsHoveringWildShapeBtn(true)}
                onMouseLeave={() => setIsHoveringWildShapeBtn(false)}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  activeWildShape
                    ? isHoveringWildShapeBtn
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                      : 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)] animate-pulse'
                    : 'bg-emerald-950/80 hover:bg-emerald-900 border-emerald-500/60 text-emerald-300 hover:text-white shadow-sm'
                }`}
                title={
                  activeWildShape
                    ? 'Transform back'
                    : 'Wild Shape (Bonus Action): Transform into a CR <= 2 Beast Form (Circle of the Moon)'
                }
              >
                <PawPrint className="w-3.5 h-3.5" />
                <span>
                  {activeWildShape
                    ? isHoveringWildShapeBtn
                      ? 'Transform back'
                      : activeWildShape.beastName
                    : 'Wild Shape'}
                </span>
              </button>
            )}

            {onSwitchCharacter && (
              <button
                type="button"
                onClick={onSwitchCharacter}
                className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 border border-zinc-800 transition-colors cursor-pointer"
                title="Switch Character / Hero"
              >
                <Users className="w-4 h-4" />
              </button>
            )}

            {onSwitchStationMode && (
              <button
                type="button"
                onClick={onSwitchStationMode}
                className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 border border-zinc-800 transition-colors cursor-pointer"
                title="Switch Station Mode (TV Table / Remote Player)"
              >
                <Tv className="w-4 h-4" />
              </button>
            )}

            {onOpenRestModal && (
              <button
                type="button"
                onClick={onOpenRestModal}
                className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 border border-zinc-800 transition-colors cursor-pointer"
                title="Short / Long Rest"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            {onEndTurn && (
              <button
                type="button"
                onClick={handleEndTurnClick}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  isMyTurn
                    ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/30 animate-pulse'
                    : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
                }`}
                title={isMyTurn ? "Your Turn: Click to Pass Turn" : "Pass Turn"}
              >
                Pass Turn
              </button>
            )}


          </div>
        </div>

        {/* 2. COLLAPSIBLE BODY: CATEGORY TABS, SPELL LEVEL FILTER & D&D BEYOND ACTION CARDS */}
        {!isTrayCollapsed && (
          <div className="p-3 space-y-2.5">
            {/* Category Tabs & Spell Slot Trackers */}
            <div className="flex items-center justify-between gap-2 flex-wrap border-b border-zinc-800/80 pb-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {categoryTabs.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                      activeCategory === tab.id
                        ? tab.activeClass
                        : 'border-zinc-800/80 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                    }`}
                  >
                    <span className={tab.accentText}>●</span>
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-70">({tab.count})</span>
                  </button>
                ))}
              </div>

              {/* D&D Beyond Spell Slot Tracker Boxes */}
              {characterData?.spellSlots && Object.keys(characterData.spellSlots).length > 0 && (
                <div className="flex items-center gap-1.5 text-xs font-mono flex-wrap">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Spell Slots:</span>
                  {Object.values(characterData.spellSlots).map((slot: any) => (
                    <div
                      key={slot.level}
                      onClick={() => {
                        setActiveCategory('spells');
                        setSelectedSpellLevel(prev => (prev === slot.level ? 'all' : slot.level));
                      }}
                      className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all select-none ${
                        activeCategory === 'spells' && selectedSpellLevel === slot.level
                          ? 'bg-blue-500/25 border-blue-400 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-blue-500/50'
                      }`}
                      title={`Level ${slot.level} Spell Slots: ${slot.available}/${slot.total} available (Click to filter Level ${slot.level} spells, use − / + to adjust slots)`}
                    >
                      <span className="text-blue-400 font-bold">{formatSpellLevelLabel(slot.level)}:</span>
                      {onAdjustSpellSlot && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustSpellSlot(slot.level, -1);
                          }}
                          disabled={slot.available <= 0}
                          className="w-3.5 h-3.5 rounded bg-zinc-950/90 hover:bg-rose-500/30 border border-zinc-700/80 hover:border-rose-400 text-zinc-400 hover:text-rose-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-[10px] font-bold leading-none transition-colors cursor-pointer"
                          title={`Spend / remove 1 Level ${slot.level} spell slot`}
                        >
                          −
                        </button>
                      )}
                      <span className={`font-bold min-w-[20px] text-center ${slot.available === 0 ? 'text-rose-400' : ''}`}>
                        {slot.available}/{slot.total}
                      </span>
                      {onAdjustSpellSlot && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustSpellSlot(slot.level, 1);
                          }}
                          disabled={slot.available >= slot.total}
                          className="w-3.5 h-3.5 rounded bg-zinc-950/90 hover:bg-emerald-500/30 border border-zinc-700/80 hover:border-emerald-400 text-zinc-400 hover:text-emerald-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-[10px] font-bold leading-none transition-colors cursor-pointer"
                          title={`Restore / add 1 Level ${slot.level} spell slot`}
                        >
                          +
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Spell Level Filter Bar (Visible when Spells tab is selected) */}
            {activeCategory === 'spells' && availableSpellLevels.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sidebar-scrollbar">
                <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold mr-1 shrink-0">
                  Filter Level:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSpellLevel('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer shrink-0 ${
                    selectedSpellLevel === 'all'
                      ? 'bg-blue-500/25 border-blue-400 text-blue-200'
                      : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                  }`}
                >
                  All Spells ({spellsList.length})
                </button>
                {availableSpellLevels.map(lvl => {
                  const countForLvl = spellsList.filter(s => (s.level ?? 0) === lvl).length;
                  const slotInfo = lvl > 0 ? characterData?.spellSlots?.[lvl] : undefined;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedSpellLevel(lvl)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                        selectedSpellLevel === lvl
                          ? 'bg-blue-500/25 border-blue-400 text-blue-200'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                      }`}
                    >
                      <span>{formatSpellLevelLabel(lvl)}</span>
                      <span className="text-[10px] opacity-70">({countForLvl})</span>
                      {slotInfo && (
                        <span className="ml-0.5 px-1 py-0.2 rounded bg-blue-950 text-blue-300 border border-blue-500/40 text-[9px]">
                          {slotInfo.available}/{slotInfo.total}
                        </span>
                      )}
                    </button>
                  );
                })}
                {/* Book of Exalted Deeds badge if character possesses Enlightened Magic */}
                {(characterData?.hasBookOfExaltedDeeds || characterData?.name?.toLowerCase().includes('stavros')) && (
                  <div
                    className="ml-auto px-2 py-0.5 rounded-md border border-amber-500/50 bg-amber-500/10 text-amber-300 font-mono text-[10px] font-bold flex items-center gap-1 shrink-0"
                    title="Book of Exalted Deeds (Enlightened Magic): Any spell slot expended counts as 1 level higher."
                  >
                    <span>✦ Enlightened Magic (+1 Spell Level)</span>
                  </div>
                )}
                {typeof selectedSpellLevel === 'number' && selectedSpellLevel >= 2 && (
                  <button
                    type="button"
                    onClick={() => setIncludeUpcastInFilter(prev => !prev)}
                    className={`ml-auto px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                      includeUpcastInFilter
                        ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_8px_rgba(217,70,239,0.3)]'
                        : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-fuchsia-300 hover:border-fuchsia-500/50'
                    }`}
                    title={`Include lower-level spells upcasted to ${formatSpellLevelLabel(selectedSpellLevel)} Level Slot`}
                  >
                    <span>▲ Show Upcastable at {formatSpellLevelLabel(selectedSpellLevel)}</span>
                  </button>
                )}
              </div>
            )}

            {/* Martial Damage Riders & Weapon Masteries Quick-Toggles */}
            {renderMartialRidersBar(false)}

            {/* D&D Beyond Tactical Action Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 max-h-[185px] overflow-y-auto pr-1 sidebar-scrollbar">
              {currentCategoryList.map((rawAction, idx) => {
                const action = getEffectiveAction(rawAction);
                const baseLevel = rawAction.level ?? 0;
                const expendedSlot = action.spellSlotRequired ?? baseLevel;
                const currentSlot = action.castAtLevel ?? baseLevel;
                const isUpcasted = baseLevel >= 1 && currentSlot > baseLevel;
                const canDecrementSlot = baseLevel >= 1 && expendedSlot > baseLevel;
                const canIncrementSlot = baseLevel >= 1 && expendedSlot < 9 && currentSlot < 9;
                const isTargetingThis = currentTargetingAction?.id === action.id;
                const formattedHit =
                  action.hitBonus !== undefined
                    ? String(action.hitBonus).startsWith('+') || String(action.hitBonus).startsWith('-')
                      ? String(action.hitBonus)
                      : `+${action.hitBonus}`
                    : null;

                return (
                  <div
                    key={action.id || idx}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleClickActionCard(action)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setInspectedAction(action);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleClickActionCard(action);
                      }
                    }}
                    onMouseEnter={() => setHoveredAction(action)}
                    onMouseLeave={() => setHoveredAction(null)}
                    className={`group p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer select-none ${
                      isTargetingThis
                        ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.35)] ring-1 ring-amber-400'
                        : isUpcasted
                        ? 'border-fuchsia-500/60 bg-fuchsia-950/20 hover:bg-zinc-900 shadow-[0_0_10px_rgba(217,70,239,0.18)]'
                        : 'border-zinc-800/90 hover:border-amber-500/50 bg-zinc-900/75 hover:bg-zinc-900'
                    }`}
                  >
                    {/* Left: Action Icon + Name + Upcast Stepper + Range/Source Subtitle */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-lg bg-zinc-950 border border-zinc-800 group-hover:border-zinc-700 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
                        {renderActionGlyph(action, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-zinc-100 group-hover:text-amber-200 font-mono truncate">
                            {action.name}
                          </span>
                          {rawAction.level !== undefined && (
                            rawAction.level === 0 ? (
                              <span className="px-1.5 py-0.2 rounded bg-blue-950/90 border border-blue-500/40 text-blue-300 font-mono text-[9px] font-bold shrink-0">
                                Cantrip
                              </span>
                            ) : (
                              <div
                                className={`inline-flex items-center rounded border overflow-hidden shrink-0 transition-all ${
                                  isUpcasted
                                    ? 'border-fuchsia-400/70 bg-fuchsia-950/90 shadow-[0_0_8px_rgba(217,70,239,0.35)]'
                                    : 'border-blue-500/40 bg-blue-950/90'
                                }`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {canDecrementSlot && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActionUpcastLevel(rawAction, expendedSlot - 1);
                                    }}
                                    className="px-1 py-0.2 bg-zinc-950/80 hover:bg-zinc-800 text-fuchsia-200 hover:text-white font-mono text-[9px] font-bold cursor-pointer transition-colors"
                                    title={`Decrease Spell Slot Level (Currently casts at ${formatSpellLevelLabel(currentSlot)} Level, uses ${formatSpellLevelLabel(expendedSlot)} Slot)`}
                                  >
                                    −
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionUpcastLevel(rawAction, !canIncrementSlot ? baseLevel : expendedSlot + 1);
                                  }}
                                  className={`px-1.5 py-0.2 font-mono text-[9px] font-bold cursor-pointer transition-colors ${
                                    isUpcasted
                                      ? 'text-fuchsia-200 hover:text-white'
                                      : 'text-blue-300 hover:text-white'
                                  }`}
                                  title={`Click to Upcast ${rawAction.name} at a higher Spell Slot Level (Base: ${formatSpellLevelLabel(baseLevel)} Level, currently casts as ${formatSpellLevelLabel(currentSlot)} using ${formatSpellLevelLabel(expendedSlot)} Slot)`}
                                >
                                  {isUpcasted
                                    ? currentSlot > expendedSlot
                                      ? `▲ ${formatSpellLevelLabel(currentSlot)} (${formatSpellLevelLabel(expendedSlot)} Slot)`
                                      : `▲ ${formatSpellLevelLabel(currentSlot)} Slot`
                                    : `${formatSpellLevelLabel(baseLevel)} ▲`}
                                </button>
                                {canIncrementSlot && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActionUpcastLevel(rawAction, expendedSlot + 1);
                                    }}
                                    className="px-1 py-0.2 bg-zinc-950/60 hover:bg-fuchsia-800/80 text-blue-200 hover:text-white font-mono text-[9px] font-bold cursor-pointer transition-colors border-l border-white/10"
                                    title={`Upcast to ${formatSpellLevelLabel(Math.min(9, currentSlot + 1))} Level (Uses ${formatSpellLevelLabel(expendedSlot + 1)} Level Slot)`}
                                  >
                                    +
                                  </button>
                                )}
                              </div>
                            )
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                          <span>{action.sourceLabel || action.castingTime || '1 Action'}</span>
                          {action.sourceLabel && action.castingTime && action.sourceLabel !== action.castingTime && (
                            <>
                              <span>•</span>
                              <span className="text-amber-300/90">{action.castingTime}</span>
                            </>
                          )}
                          {action.rangeFt !== undefined && (
                            <>
                              <span>•</span>
                              <span>{action.rangeFt > 0 ? `${action.rangeFt} ft.` : 'Self'}</span>
                            </>
                          )}
                          {action.notes && (
                            <>
                              <span>•</span>
                              <span className={`${isUpcasted ? 'text-fuchsia-300 font-semibold' : 'text-amber-400/80'} truncate`}>
                                {action.notes}
                              </span>
                            </>
                          )}
                        </div>
                        {action.isChannelDivinityHub && action.subOptions && action.subOptions.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap mt-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setChannelDivinityMenuHub(action);
                              }}
                              className="px-2 py-0.5 rounded-md border border-amber-400/70 bg-amber-950/90 hover:bg-amber-800 text-amber-200 hover:text-white font-mono text-[9px] font-bold leading-tight transition-all cursor-pointer active:scale-95 shadow-[0_0_8px_rgba(245,158,11,0.3)]"
                              title="Click to open Channel Divinity Selection Menu"
                            >
                              ✨ Choose Channel Divinity ({action.subOptions.length}) ▾
                            </button>
                          </div>
                        )}
                        {action.specialAbilities && action.specialAbilities.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap mt-1" onClick={(e) => e.stopPropagation()}>
                            {action.specialAbilities.map((trig) => (
                              <button
                                key={trig.id}
                                type="button"
                                onClick={(e) => handleTriggerSpecialAbility(e, action, trig)}
                                className={`px-1.5 py-0.5 rounded-md border font-mono text-[9px] font-bold leading-tight transition-all cursor-pointer active:scale-95 ${getSpecialTriggerBadgeClasses(trig.accentColor)}`}
                                title={`${trig.name}${trig.castingTime ? ` (${trig.castingTime})` : ''}: ${trig.description}`}
                              >
                                {trig.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: D&D Beyond Hit / Save / Damage / Uses Badges */}
                    <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                      {isAttackRollAction(action) && formattedHit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRollToHit(action);
                          }}
                          className="flex flex-col items-center px-2 py-1 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-white transition-all cursor-pointer shadow-sm hover:shadow-[0_0_12px_rgba(16,185,129,0.5)] active:scale-95 group/hit shrink-0"
                          title={`Click to Roll to Hit: 1d20 ${formattedHit}`}
                          aria-label={`Roll to Hit: 1d20 ${formattedHit}`}
                        >
                          <span className="text-[8px] uppercase text-emerald-400/80 group-hover/hit:text-emerald-200 leading-none">Hit</span>
                          <span className="font-bold text-xs leading-tight">{formattedHit}</span>
                        </button>
                      )}

                      {action.saveDc && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAction(action);
                          }}
                          className="flex flex-col items-center px-2 py-1 rounded-lg bg-amber-950/90 hover:bg-amber-900 border border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-white transition-all cursor-pointer active:scale-95 shrink-0"
                          title={`Cast ${action.name} (DC ${action.saveDc} ${action.saveAbility || ''})`}
                        >
                          <span className="text-[8px] uppercase text-amber-400/80 leading-none">
                            {action.saveAbility || 'Save'}
                          </span>
                          <span className="font-bold text-xs leading-tight">DC {action.saveDc}</span>
                        </button>
                      )}

                      {action.damageFormula && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectAction(action);
                            }}
                            className={`flex flex-col items-center px-2 py-1 rounded-lg border transition-all cursor-pointer active:scale-95 shrink-0 ${
                              isUpcasted
                                ? 'bg-fuchsia-950/90 hover:bg-fuchsia-900 border-fuchsia-400/70 hover:border-fuchsia-300 text-fuchsia-200 hover:text-white shadow-sm hover:shadow-[0_0_12px_rgba(217,70,239,0.5)]'
                                : action.isHeal
                                ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-white shadow-sm hover:shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                                : 'bg-rose-950/90 hover:bg-rose-900 border-rose-500/40 hover:border-rose-400 text-rose-300 hover:text-white shadow-sm hover:shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                            }`}
                            title={`Cast & Fire: ${action.name}${isUpcasted ? ` at ${formatSpellLevelLabel(currentSlot)} Level` : ''} (${action.damageFormula})`}
                            aria-label={`Fire ${action.name}: ${action.damageFormula}`}
                          >
                            <span className="text-[8px] uppercase opacity-75 leading-none truncate max-w-[56px]">
                              {isUpcasted
                                ? `▲ ${formatSpellLevelLabel(currentSlot)}`
                                : action.damageType || (action.isHeal ? 'Heal' : 'Dmg')}
                            </span>
                            <span className="font-bold text-xs leading-tight">
                              {(action.extraDamageFormula ? (action.baseDamageFormula || action.damageFormula) : action.damageFormula).replace(/\s+/g, '')}
                            </span>
                          </button>

                          {action.extraDamageFormula && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectAction(action);
                              }}
                              className="flex flex-col items-center px-2 py-1 rounded-lg border border-amber-500/40 hover:border-amber-400 bg-amber-950/90 hover:bg-amber-900 text-amber-300 hover:text-white transition-all cursor-pointer active:scale-95 shrink-0 shadow-sm hover:shadow-[0_0_12px_rgba(245,158,11,0.5)]"
                              title={`Automatic ${action.extraDamageLabel || 'Radiant'} Damage (${action.extraDamageFormula} ${action.extraDamageType || 'radiant'}) — rolled automatically with ${action.name} (${action.damageFormula})`}
                              aria-label={`${action.extraDamageLabel || 'Extra'}: ${action.extraDamageFormula}`}
                            >
                              <span className="text-[8px] uppercase opacity-75 leading-none truncate max-w-[56px]">
                                {action.extraDamageType || 'Radiant'}
                              </span>
                              <span className="font-bold text-xs leading-tight">
                                {action.extraDamageFormula}
                              </span>
                            </button>
                          )}
                        </>
                      )}

                      {action.isHaloToggle && (
                        <div
                          className={`flex flex-col items-center px-2 py-1 rounded-lg border font-bold transition-all shrink-0 ${
                            claimedToken?.haloActive
                              ? 'bg-amber-400/25 border-amber-300 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                              : 'bg-zinc-950 border-amber-500/40 text-amber-300 group-hover:border-amber-400'
                          }`}
                        >
                          <span className="text-[8px] uppercase leading-none opacity-80">Glow</span>
                          <span className="text-xs leading-tight">{claimedToken?.haloActive ? '😇 ON' : '✨ OFF'}</span>
                        </div>
                      )}

                      {action.uses && (
                        <div
                          className="flex flex-col items-center px-2 py-1 rounded-lg bg-indigo-950/90 border border-indigo-500/40 text-indigo-300"
                          title={action.uses.resetType ? `Uses: ${action.uses.available}/${action.uses.total} (${action.uses.resetType})` : `Uses: ${action.uses.available}/${action.uses.total}`}
                        >
                          <span className="text-[8px] uppercase text-indigo-400/80 leading-none">
                            {action.uses.resetType ? action.uses.resetType.replace(' Rest', '') : 'Uses'}
                          </span>
                          <span className="font-bold text-xs leading-tight">
                            {action.uses.available}/{action.uses.total}
                          </span>
                        </div>
                      )}

                      {!action.uses && action.quantity !== undefined && (
                        <span className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-amber-300 font-bold">
                          x{action.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {currentCategoryList.length === 0 && (
                <div className="col-span-full py-6 text-center text-xs font-mono text-zinc-500">
                  No {activeCategory.replace('_', ' ')} match the current filter.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* ========================================================================= */}
      {/* FULL D&D BEYOND INSPECTION MODAL (Right-Click Spell / Attack / Action)    */}
      {/* ========================================================================= */}
      {inspectedAction && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150 pointer-events-auto"
          onClick={() => setInspectedAction(null)}
        >
          <div
            style={{ transform: `translate3d(${modalDragOffset.x}px, ${modalDragOffset.y}px, 0)` }}
            className="relative w-full max-w-xl max-h-[85vh] bg-zinc-950/98 border border-zinc-700/80 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-left ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header (Click and drag to move) */}
            <div
              onPointerDown={handleStartModalDrag}
              title="Click and drag to move"
              className="p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/60 flex items-start justify-between gap-3 shrink-0 cursor-move touch-none select-none"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                  {renderActionGlyph(inspectedAction, 'w-6 h-6')}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-bold text-white font-mono truncate">
                      {inspectedAction.name}
                    </h3>
                    <GripHorizontal className="w-4 h-4 text-zinc-500 shrink-0" />
                    {inspectedAction.level !== undefined && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-950 border border-blue-500/50 text-blue-300 font-mono text-[10px] font-bold">
                        {inspectedAction.level === 0 ? 'Cantrip' : `${formatSpellLevelLabel(inspectedAction.level)} Level`}
                      </span>
                    )}
                    {inspectedAction.castAtLevel && inspectedAction.castAtLevel > (inspectedAction.level ?? 0) && (
                      <span className="px-2 py-0.5 rounded-full bg-fuchsia-950 border border-fuchsia-500/60 text-fuchsia-300 font-mono text-[10px] font-bold">
                        ▲ Upcast: {formatSpellLevelLabel(inspectedAction.castAtLevel)} Slot
                      </span>
                    )}
                    {inspectedAction.school && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-950 border border-purple-500/50 text-purple-300 font-mono text-[10px] uppercase font-bold">
                        {inspectedAction.school}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-zinc-400 mt-0.5">
                    {inspectedAction.sourceLabel || (inspectedAction.category === 'spells' ? 'D&D Beyond Spell' : 'Action')}
                  </div>
                </div>
              </div>

              {/* Close Button X */}
              <button
                type="button"
                onClick={() => setInspectedAction(null)}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700/80 transition-colors cursor-pointer shrink-0"
                title="Close (Escape)"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 sm:p-4 bg-zinc-900/30 border-b border-zinc-800/80 text-[11px] font-mono shrink-0">
              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="text-zinc-500 text-[10px] uppercase font-bold">Casting Time</div>
                <div className="text-amber-300 font-bold mt-0.5">{inspectedAction.castingTime || '1 Action'}</div>
              </div>
              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="text-zinc-500 text-[10px] uppercase font-bold">Range / Area</div>
                <div className="text-zinc-200 font-bold mt-0.5">
                  {inspectedAction.rangeFt !== undefined ? (inspectedAction.rangeFt > 0 ? `${inspectedAction.rangeFt} ft.` : 'Self') : 'Self / Touch'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="text-zinc-500 text-[10px] uppercase font-bold">Components</div>
                <div className="text-zinc-200 font-bold mt-0.5 truncate" title={inspectedAction.components || 'V, S'}>
                  {inspectedAction.components || 'V, S'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="text-zinc-500 text-[10px] uppercase font-bold">Duration</div>
                <div className="text-zinc-200 font-bold mt-0.5 truncate" title={inspectedAction.duration || 'Instantaneous'}>
                  {inspectedAction.duration || 'Instantaneous'}
                </div>
              </div>
            </div>

            {/* Attack / Damage / Save Badges Bar */}
            {((isAttackRollAction(inspectedAction) && inspectedAction.hitBonus !== undefined) || inspectedAction.saveDc || inspectedAction.damageFormula || inspectedAction.uses) && (
              <div className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900/20 border-b border-zinc-800/60 flex-wrap text-xs font-mono shrink-0">
                {isAttackRollAction(inspectedAction) && inspectedAction.hitBonus !== undefined && (
                  <button
                    type="button"
                    onClick={() => {
                      handleRollToHit(inspectedAction);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 hover:text-white font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
                    title="Roll To Hit"
                  >
                    Attack: {String(inspectedAction.hitBonus).startsWith('+') || String(inspectedAction.hitBonus).startsWith('-') ? inspectedAction.hitBonus : `+${inspectedAction.hitBonus}`} to Hit
                  </button>
                )}
                {inspectedAction.saveDc && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-950 border border-amber-500/50 text-amber-300 font-bold">
                    Save DC {inspectedAction.saveDc} {inspectedAction.saveAbility || ''}
                  </span>
                )}
                {inspectedAction.damageFormula && (
                  <button
                    type="button"
                    onClick={() => {
                      handleRollDamage(inspectedAction);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer active:scale-95 shadow-sm ${
                      inspectedAction.castAtLevel && inspectedAction.castAtLevel > (inspectedAction.level ?? 0)
                        ? 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-400/60 hover:border-fuchsia-300 text-fuchsia-200 hover:text-white shadow-[0_0_10px_rgba(217,70,239,0.3)]'
                        : inspectedAction.isHeal
                        ? 'bg-emerald-950 hover:bg-emerald-900 border-emerald-500/50 hover:border-emerald-400 text-emerald-300 hover:text-white'
                        : 'bg-rose-950 hover:bg-rose-900 border-rose-500/50 hover:border-rose-400 text-rose-300 hover:text-white'
                    }`}
                    title={`Click to Roll Dice: ${inspectedAction.damageFormula} ${inspectedAction.damageType || ''}`}
                  >
                    {inspectedAction.isHeal ? 'Heal' : 'Damage'}: {inspectedAction.damageFormula} {inspectedAction.damageType || ''}
                  </button>
                )}
                {inspectedAction.uses && (
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-950 border border-indigo-500/50 text-indigo-300 font-bold">
                    Uses: {inspectedAction.uses.available}/{inspectedAction.uses.total} ({inspectedAction.uses.resetType || 'Rest'})
                  </span>
                )}
                {inspectedAction.specialAbilities && inspectedAction.specialAbilities.map((trig) => (
                  <button
                    key={trig.id}
                    type="button"
                    onClick={(e) => handleTriggerSpecialAbility(e, inspectedAction, trig)}
                    className={`px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer active:scale-95 shadow-sm ${getSpecialTriggerBadgeClasses(trig.accentColor)}`}
                    title={`${trig.name}${trig.castingTime ? ` (${trig.castingTime})` : ''}: ${trig.description}`}
                  >
                    {trig.label}
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Upcast Slot Level Selector (for Leveled Spells) */}
            {(inspectedAction.level ?? 0) >= 1 && (
              <div className="px-4 py-3 bg-fuchsia-950/15 border-b border-zinc-800/80 shrink-0">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-fuchsia-300">
                    ▲ Cast at Higher Spell Slot Level (Upcast)
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    Base: {formatSpellLevelLabel(inspectedAction.level!)} Level
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {Array.from({ length: 9 - (inspectedAction.level ?? 1) + 1 }, (_, i) => (inspectedAction.level ?? 1) + i).map(slotLvl => {
                    const baseSpell =
                      spellsList.find(
                        s => s.id === inspectedAction.id || s.name.trim().toLowerCase() === inspectedAction.name.trim().toLowerCase()
                      ) || inspectedAction;
                    const activeSlot = inspectedAction.spellSlotRequired ?? inspectedAction.castAtLevel ?? inspectedAction.level ?? 1;
                    const isSelected = activeSlot === slotLvl;
                    const preview = buildActionAtSlotLevel(baseSpell, slotLvl);
                    const effectiveCastLvl = preview.castAtLevel ?? slotLvl;
                    const isUpcast = effectiveCastLvl > (baseSpell.level ?? 1);
                    const upcastOpt = baseSpell.upcastOptions?.find(o => o.slotLevel === effectiveCastLvl);
                    const slotInfo = characterData?.spellSlots?.[slotLvl];
                    return (
                      <button
                        key={slotLvl}
                        type="button"
                        onClick={() => setActionUpcastLevel(baseSpell, slotLvl)}
                        className={`p-1.5 rounded-lg border text-left font-mono transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? isUpcast
                              ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100 shadow-[0_0_10px_rgba(217,70,239,0.3)]'
                              : 'bg-blue-500/25 border-blue-400 text-blue-100'
                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                          <span>
                            {effectiveCastLvl > slotLvl
                              ? `Lv ${effectiveCastLvl} (${formatSpellLevelLabel(slotLvl)} Slot)`
                              : `${formatSpellLevelLabel(slotLvl)} Slot`}
                          </span>
                          {slotInfo && (
                            <span className="text-[9px] text-blue-300 opacity-80">
                              {slotInfo.available}/{slotInfo.total}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold mt-0.5 truncate text-amber-300">
                          {preview.damageFormula || upcastOpt?.bonusEffect || (isUpcast ? `+${effectiveCastLvl - (baseSpell.level ?? 1)} Level` : 'Base Effect')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scrollable Description Body (Markdown / D&D Beyond formatting) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 sidebar-scrollbar text-sm leading-relaxed text-zinc-300 font-sans">
              {inspectedAction.notes && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs">
                  <span className="font-bold uppercase tracking-wider">Properties & Notes: </span>
                  {inspectedAction.notes}
                </div>
              )}

              <div className="prose prose-invert prose-sm max-w-none prose-p:my-2 prose-p:leading-relaxed prose-strong:text-amber-300 prose-ul:my-2 prose-li:my-0.5">
                <ReactMarkdown>
                  {inspectedAction.description || 'No description available for this spell or attack.'}
                </ReactMarkdown>
              </div>

              {inspectedAction.atHigherLevels && (
                <div className="mt-3 p-3 rounded-xl bg-blue-950/40 border border-blue-500/30 text-xs">
                  <div className="font-bold text-blue-300 font-mono uppercase mb-1">At Higher Levels</div>
                  <p className="text-zinc-300 font-sans leading-relaxed">{inspectedAction.atHigherLevels}</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono text-zinc-500">
                Right-click any HUD action anytime to inspect.
              </span>
              <div className="flex items-center gap-2">
                {(() => {
                  const matchingActiveEffect = activeEffects.find(eff =>
                    eff.id === inspectedAction.id ||
                    eff.spellId === inspectedAction.id ||
                    eff.name.trim().toLowerCase() === inspectedAction.name.trim().toLowerCase() ||
                    eff.label?.trim().toLowerCase() === inspectedAction.name.trim().toLowerCase()
                  );
                  if (!matchingActiveEffect || !onDispelEffect) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        onDispelEffect(matchingActiveEffect.id);
                        setInspectedAction(null);
                        onClearInspectedAura?.();
                      }}
                      className="px-3 py-1.5 rounded-xl font-bold text-xs font-mono bg-red-950/90 hover:bg-red-900 border border-red-500/60 text-red-200 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
                      title={`Dispel / End ${matchingActiveEffect.name} from battlemap`}
                    >
                      <X className="w-3.5 h-3.5 text-red-300" />
                      <span>Dispel Active Spell</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => {
                    const targetAct = inspectedAction;
                    setInspectedAction(null);
                    handleClickActionCard(targetAct);
                  }}
                  className={`px-4 py-1.5 rounded-xl font-bold text-xs font-mono transition-all shadow-md active:scale-95 cursor-pointer ${
                    inspectedAction.castAtLevel && inspectedAction.castAtLevel > (inspectedAction.level ?? 0)
                      ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-zinc-950 shadow-fuchsia-500/30'
                      : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                  }`}
                >
                  {inspectedAction.isChannelDivinityHub
                    ? 'Choose Channel Divinity...'
                    : inspectedAction.castAtLevel && inspectedAction.castAtLevel > (inspectedAction.level ?? 0)
                    ? `Cast at ${formatSpellLevelLabel(inspectedAction.castAtLevel)} Level${inspectedAction.damageFormula ? ` (${inspectedAction.damageFormula})` : ''}`
                    : 'Cast / Target'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CHANNEL DIVINITY MULTI-OPTION SELECTION MODAL                             */}
      {/* ========================================================================= */}
      {channelDivinityMenuHub && (
        <div
          className="fixed inset-0 z-[260] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150 pointer-events-auto"
          onClick={() => setChannelDivinityMenuHub(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[88vh] bg-zinc-950/98 border border-amber-500/60 rounded-2xl shadow-[0_20px_70px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-left ring-1 ring-amber-400/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Golden Divine Trim */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500" />

            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/75 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-amber-950/80 border border-amber-500/60 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.3)]">
                  <Sparkles className="w-6 h-6 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-bold text-white font-mono">
                      Choose Channel Divinity Effect
                    </h3>
                    {channelDivinityMenuHub.uses && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-950 border border-amber-500/60 text-amber-200 font-mono text-[11px] font-bold">
                        Uses: {channelDivinityMenuHub.uses.available}/{channelDivinityMenuHub.uses.total} ({channelDivinityMenuHub.uses.resetType || 'Short Rest'})
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-zinc-400 mt-0.5">
                    Select which divine power {name} channels. The chosen ability and its battlemap animation will trigger immediately.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setChannelDivinityMenuHub(null)}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700/80 transition-colors cursor-pointer shrink-0"
                title="Close (Escape)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Channel Divinity Sub-Options List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 sidebar-scrollbar">
              {(channelDivinityMenuHub.subOptions || []).map((opt) => {
                const lowerOpt = opt.name.toLowerCase();
                const isHarness = lowerOpt.includes('harness divine power');
                const isPreserve = lowerOpt.includes('preserve life') || opt.isHeal;
                const isTurnUndead = lowerOpt.includes('turn undead') || lowerOpt.includes('turn the unholy');

                // For Harness Divine Power, check which expended spell slots (Level 1..3) can be restored
                const maxHarnessLvl = 3;
                const harnessableSlots: Array<{ level: number; available: number; total: number }> = [];
                if (isHarness && characterData?.spellSlots) {
                  for (let l = 1; l <= maxHarnessLvl; l++) {
                    const s = characterData.spellSlots[l];
                    if (s && s.total > 0) {
                      harnessableSlots.push({ level: l, available: s.available, total: s.total });
                    }
                  }
                }

                return (
                  <div
                    key={opt.id}
                    className={`group rounded-xl border p-3.5 sm:p-4 transition-all flex flex-col gap-2.5 ${
                      isPreserve
                        ? 'bg-emerald-950/25 border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/40'
                        : isHarness
                        ? 'bg-blue-950/25 border-blue-500/40 hover:border-blue-400 hover:bg-blue-950/40'
                        : 'bg-amber-950/25 border-amber-500/40 hover:border-amber-400 hover:bg-amber-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                          {renderActionGlyph(opt, 'w-5 h-5')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white font-mono">
                              {opt.name.replace(/^Channel Divinity:\s*/i, '')}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-amber-300 font-mono text-[10px] font-bold">
                              {opt.castingTime || '1 Action'}
                            </span>
                            {opt.rangeFt !== undefined && (
                              <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono text-[10px]">
                                {opt.rangeFt > 0 ? `${opt.rangeFt} ft.${isTurnUndead ? ' AoE' : ''}` : 'Self'}
                              </span>
                            )}
                            {opt.saveDc && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-950 border border-amber-500/50 text-amber-300 font-mono text-[10px] font-bold">
                                DC {opt.saveDc} {opt.saveAbility || 'WIS'} Save
                              </span>
                            )}
                            {opt.damageFormula && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-mono text-[10px] font-bold">
                                {opt.isHeal ? `Heal ${opt.damageFormula} HP` : `${opt.damageFormula} ${opt.damageType || ''}`}
                              </span>
                            )}
                          </div>
                          {opt.notes && (
                            <div className="text-[11px] font-mono text-amber-300/90 mt-0.5">
                              {opt.notes}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Primary Trigger Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setChannelDivinityMenuHub(null);
                          onSelectAction(opt);
                        }}
                        className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer active:scale-95 shrink-0 flex items-center gap-1.5 shadow-md ${
                          isPreserve
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/25'
                            : isHarness
                            ? 'bg-blue-500 hover:bg-blue-400 text-zinc-950 shadow-blue-500/25'
                            : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-500/25'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {isTurnUndead
                            ? 'Invoke Turn Undead (30ft AoE)'
                            : isPreserve
                            ? `Channel Preserve Life (+${opt.damageFormula || 75} HP)`
                            : isHarness
                            ? 'Harness Divine Power'
                            : 'Channel Effect'}
                        </span>
                      </button>
                    </div>

                    <p className="text-xs text-zinc-300 font-sans leading-relaxed">
                      {opt.description}
                    </p>

                    {/* If Harness Divine Power, also offer direct 1-click slot restoration buttons for 1st, 2nd, and 3rd level spell slots */}
                    {isHarness && harnessableSlots.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-zinc-800/80">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-blue-300 font-bold">
                          Choose Spell Slot to Regain:
                        </span>
                        {harnessableSlots.map((s) => {
                          const isFull = s.available >= s.total;
                          return (
                            <button
                              key={s.level}
                              type="button"
                              onClick={() => {
                                setChannelDivinityMenuHub(null);
                                onSelectAction({
                                  ...opt,
                                  castAtLevel: s.level
                                });
                              }}
                              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 ${
                                !isFull
                                  ? 'bg-blue-950 hover:bg-blue-800 border-blue-400 text-blue-200 hover:text-white shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                              }`}
                              title={`Restore 1 ${formatSpellLevelLabel(s.level)} Level Spell Slot (${s.available}/${s.total} currently available)`}
                            >
                              <span>+1 {formatSpellLevelLabel(s.level)} Level Slot</span>
                              <span className="text-[10px] opacity-80">({s.available}/{s.total})</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono text-zinc-400">
                Channel Divinity uses recharge on a Short or Long Rest.
              </span>
              <button
                type="button"
                onClick={() => setChannelDivinityMenuHub(null)}
                className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-xs font-bold cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FIRST SIGN-ON AUTO DICE ROLL ONBOARDING PROMPT MODAL                      */}
      {/* ========================================================================= */}
      {showAutoRollOnboardingPrompt && onToggleAutoRollDice && (
        <div
          className="fixed inset-0 z-[270] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150 pointer-events-auto"
          onClick={() => handleChooseAutoRollOnboarding(false)}
        >
          <div
            className="relative w-full max-w-md bg-zinc-950/98 border border-amber-500/60 rounded-2xl shadow-[0_20px_70px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-left ring-1 ring-amber-400/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Amber Accent Bar */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500" />

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-950/80 border border-amber-500/60 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.3)]">
                  <Dices className="w-6 h-6 text-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                    Dice Rolling Preference • {name}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-white font-mono mt-0.5">
                    Turn On Automatic Dice Rolling?
                  </h3>
                  <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                    By default, <strong className="text-zinc-100">Auto Roll starts OFF</strong> so you can roll physical dice at the table or play spell animations without automatic rolls. Would you like MistWalker to automatically roll 3D dice when you use attacks, spells, and heals?
                  </p>
                </div>
              </div>

              {/* Visual Diagram Showing Where to Toggle It in the HUD */}
              <div className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-3.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center justify-between">
                  <span>Where to change your mind anytime:</span>
                  <span className="text-amber-300">Top Bar of Your HUD</span>
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800/90">
                  <div className="flex items-center gap-2">
                    <div className="px-2.5 py-1.5 rounded-xl border border-amber-500/60 bg-amber-950/70 text-amber-300 flex items-center gap-2 text-[11px] font-mono font-bold shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                      <Dices className="w-3.5 h-3.5 text-amber-400" />
                      <div className="w-6 h-3.5 rounded-full p-0.5 bg-amber-500 flex items-center justify-end">
                        <div className="w-2.5 h-2.5 rounded-full bg-white" />
                      </div>
                      <span>Auto Roll: ON / OFF</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-amber-300 font-bold">
                    ← Click in HUD header
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  Look for the <strong className="text-amber-300">Auto Roll: ON / OFF</strong> switch in the top bar of your character dock (right next to the search box and <strong className="text-emerald-300">DDB Sync</strong>).
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleChooseAutoRollOnboarding(false)}
                  className="py-2.5 px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-zinc-600 text-zinc-200 font-mono text-xs font-bold transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>Keep OFF (Manual / Animations)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChooseAutoRollOnboarding(true)}
                  className="py-2.5 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-extrabold transition-all cursor-pointer active:scale-95 shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2"
                >
                  <Dices className="w-4 h-4" />
                  <span>Turn Auto Roll ON</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CHARACTER TRAITS & PASSIVE FEATURES MODAL                                 */}
      {/* ========================================================================= */}
      {showTraitsModal && (
        <div
          className="fixed inset-0 z-[265] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150 pointer-events-auto"
          onClick={() => setShowTraitsModal(false)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[82vh] bg-zinc-950/98 border border-cyan-500/50 rounded-2xl shadow-[0_20px_70px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-left ring-1 ring-cyan-400/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 w-full bg-gradient-to-r from-cyan-500 via-sky-400 to-cyan-500" />
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900/70 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center shrink-0">
                  <ScrollText className="w-4 h-4 text-cyan-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white font-mono truncate">
                    {name} — Traits &amp; Passive Features
                  </h3>
                  <p className="text-[11px] font-mono text-zinc-400 truncate">
                    {[race, classLevel].filter(Boolean).join(' • ')} ({traitsList.length} traits)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTraitsModal(false)}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Close Traits (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 sidebar-scrollbar">
              {traitsList.map((trait, idx) => (
                <div
                  key={trait.id || idx}
                  className="p-3 rounded-xl bg-zinc-900/75 border border-zinc-800/90 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white font-mono">{trait.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {trait.damageFormula && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold">
                          {trait.damageFormula}{trait.damageType ? ` ${trait.damageType}` : ''}
                        </span>
                      )}
                      {trait.sourceLabel && (
                        <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700/80 text-cyan-300 font-mono text-[10px] font-bold">
                          {trait.sourceLabel}
                        </span>
                      )}
                    </div>
                  </div>
                  {trait.description && trait.description !== trait.name && (
                    <div className="text-xs text-zinc-300 leading-relaxed prose prose-invert prose-xs max-w-none">
                      <ReactMarkdown>{trait.description}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="px-4 py-2.5 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono text-zinc-400">
                Passive racial, class, feat, and artifact traits.
              </span>
              <button
                type="button"
                onClick={() => setShowTraitsModal(false)}
                className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
