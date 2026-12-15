// src/services/rpTrapEngine.ts
// Zero-token, zero-API deterministic + creative pattern-matching RP Engine for Traps & Doors

import { rollAdvancedDice } from './diceRollerService';
import type {
  RpAbility,
  RpAdvantageState,
  RpCharacterSnapshot,
  RpCheckSpec,
  RpDoorTarget,
  RpMutation,
  RpOutcomeType,
  RpQuickAction,
  RpResolutionResult,
  RpRoomTarget,
  RpRuling,
  RpSkill,
  RpTarget,
  RpTrapSaveResult,
  RpTrapTarget,
} from '../types/rpEngine';

const DEFAULT_LOCK_DC = 15;
const DEFAULT_BREAK_DC = 18;
const DEFAULT_SECRET_DOOR_DC = 15;
const DEFAULT_TRAP_DETECT_DC = 14;
const DEFAULT_TRAP_DISARM_DC = 15;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function hasText(haystack: string[], needle: RegExp): boolean {
  return haystack.some((item) => needle.test(item));
}

export function getCharacterModifier(
  character: RpCharacterSnapshot,
  ability: RpAbility,
  skill: RpSkill
): number {
  if (character.skillModifiers && typeof character.skillModifiers[skill] === 'number') {
    return character.skillModifiers[skill]!;
  }
  const baseAbility = character.abilityModifiers?.[ability] ?? 0;
  const profs = character.proficiencies || [];
  const isProficient = profs.some(
    (p) => p.toLowerCase().includes(skill.toLowerCase()) || (skill === "Thieves' Tools" && /thieves/i.test(p))
  );
  return baseAbility + (isProficient ? 2 : 0);
}

function hasThievesTools(character: RpCharacterSnapshot): boolean {
  const inv = character.inventory || [];
  const profs = character.proficiencies || [];
  return hasText(inv, /thieves['’]?\s*tools|lockpick/i) || hasText(profs, /thieves['’]?\s*tools/i);
}

function hasMatchingKey(character: RpCharacterSnapshot, keyName?: string): boolean {
  if (!keyName) return false;
  const inv = character.inventory || [];
  const escaped = keyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return hasText(inv, new RegExp(escaped, 'i'));
}

function hasSpell(character: RpCharacterSnapshot, spellPattern: RegExp): boolean {
  return hasText(character.spells || [], spellPattern);
}

function clampDc(dc: number): number {
  return Math.max(5, Math.min(30, Math.round(dc)));
}

/**
 * Checks whether the player's intent affirmatively uses a physical item
 * (guarding against negation like "I don't have a crowbar") and verifies
 * the item exists in the character's inventory when inventory is provided.
 */
function usesPhysicalItem(
  lowerIntent: string,
  itemPattern: RegExp,
  character: RpCharacterSnapshot
): { mentioned: boolean; valid: boolean; missingFromInventory: boolean } {
  const match = lowerIntent.match(itemPattern);
  if (!match || match.index === undefined) {
    return { mentioned: false, valid: false, missingFromInventory: false };
  }
  // Negation guard: check up to 24 chars before the matched word
  const prefix = lowerIntent.slice(Math.max(0, match.index - 24), match.index);
  if (/\b(no|not|without|don['’]?t\s+have|lack|missing)\s+(?:a\s+|any\s+|my\s+)?$/i.test(prefix)) {
    return { mentioned: false, valid: false, missingFromInventory: false };
  }
  if (Array.isArray(character.inventory) && character.inventory.length > 0) {
    const owned = hasText(character.inventory, itemPattern);
    return { mentioned: true, valid: owned, missingFromInventory: !owned };
  }
  return { mentioned: true, valid: true, missingFromInventory: false };
}

/**
 * Evaluates a player's action (either a Quick Action or freeform creative text)
 * against a Door, Trap, or Room — 100% locally with ZERO API calls and ZERO tokens.
 */
export function adjudicateRpAction(params: {
  target: RpTarget;
  character: RpCharacterSnapshot;
  quickAction?: RpQuickAction;
  intentText?: string;
  priorAttempts?: number;
}): RpRuling {
  const { target, character, quickAction = 'custom', intentText = '', priorAttempts = 0 } = params;
  const cleanIntent = intentText.trim();

  let ruling: RpRuling;
  if (target.kind === 'door') {
    ruling = adjudicateDoorAction(target, character, quickAction, cleanIntent);
  } else if (target.kind === 'trap') {
    ruling = adjudicateTrapAction(target, character, quickAction, cleanIntent);
  } else {
    ruling = adjudicateRoomAction(target, character, quickAction, cleanIntent);
  }

  // Retry escalation guard: +2 DC per prior failed attempt on the same target
  if (priorAttempts > 0 && ruling.check) {
    const penalty = priorAttempts * 2;
    ruling.check = {
      ...ruling.check,
      dc: clampDc(ruling.check.dc + penalty),
      reason: `${ruling.check.reason} (+${penalty} DC for ${priorAttempts} prior failed attempt${priorAttempts > 1 ? 's' : ''})`,
    };
  }

  return ruling;
}

function adjudicateDoorAction(
  door: RpDoorTarget,
  character: RpCharacterSnapshot,
  quickAction: RpQuickAction,
  intent: string
): RpRuling {
  const meta = door.rpMeta || {};
  const lockDc = meta.lockDc ?? DEFAULT_LOCK_DC;
  const breakDc = meta.breakDc ?? DEFAULT_BREAK_DC;
  const detectDc = meta.detectDc ?? DEFAULT_SECRET_DOOR_DC;
  const lower = intent.toLowerCase();

  // 1. Key auto-unlock (quick action or mentioned key)
  if (
    quickAction === 'unlock_with_key' ||
    (/\bkey\b/i.test(lower) && hasMatchingKey(character, meta.keyItemName))
  ) {
    const hasKey = hasMatchingKey(character, meta.keyItemName);
    if (hasKey || quickAction === 'unlock_with_key') {
      return {
        id: makeId('ruling'),
        target: door,
        characterName: character.name,
        actionLabel: 'Unlock with Key',
        intent: intent || `Use ${meta.keyItemName || 'key'} on ${door.label}`,
        resolution: 'auto_success',
        onSuccess: [
          { type: 'unlock_door', targetId: door.id, label: `Unlock ${door.label}` },
          { type: 'open_door', targetId: door.id, label: `Open ${door.label}` },
        ],
        onFailure: [],
        narration: {
          prompt: `${character.name} slides the key into ${door.label}.`,
          success: `The tumbler clicks smoothly. ${door.label} unlocks and swings open.`,
          failure: `The key does not fit ${door.label}.`,
        },
        creativeTag: 'Key Bypass',
        usedTokens: false,
      };
    }
  }

  // 2. Creative Spell Bypass: Knock
  if (/\bknock\b/i.test(lower)) {
    const knowsKnock = hasSpell(character, /\bknock\b/i);
    return {
      id: makeId('ruling'),
      target: door,
      characterName: character.name,
      actionLabel: 'Cast Knock',
      intent,
      resolution: 'auto_success',
      resourceCost: {
        type: 'spell_slot',
        label: knowsKnock ? '2nd-level spell slot + Loud Knock (300 ft)' : 'Scroll/Spell Slot + Loud Knock (300 ft)',
      },
      onSuccess: [
        { type: 'unlock_door', targetId: door.id, label: `Unlock ${door.label}` },
        { type: 'open_door', targetId: door.id, label: `Open ${door.label}` },
        { type: 'alert_room', label: 'Loud resonant knock audible up to 300 ft' },
      ],
      onFailure: [],
      narration: {
        prompt: `${character.name} casts Knock on ${door.label}.`,
        success: `A thunderous metallic knock echoes down the corridor—${door.label} flies unlocked, though anything nearby surely heard it.`,
        failure: `The spell fizzles.`,
      },
      creativeTag: 'Resource Bypass (Loud)',
      usedTokens: false,
    };
  }

  // 3. Creative Leverage: Crowbar / Pry / Wedge / Ram
  if (quickAction === 'force_open' || /\b(crowbar|pry|wedge|ram|kick|bash|shoulder|smash|break|force)\b/i.test(lower)) {
    const crowbarCheck = usesPhysicalItem(lower, /\b(crowbar|pry\s*bar|lever|wedge|portable\s*ram)\b/i, character);
    const oilCheck = usesPhysicalItem(lower, /\b(oil|grease|lubricate)\b/i, character);
    const usesCrowbar = crowbarCheck.valid;
    const usesOil = oilCheck.valid;
    const dc = clampDc(breakDc - (usesOil ? 2 : 0));
    const advantage: RpAdvantageState = usesCrowbar ? 'advantage' : 'normal';
    const reason = usesCrowbar
      ? 'Leverage with a crowbar/wedge grants Advantage on Athletics.'
      : crowbarCheck.missingFromInventory
      ? 'No crowbar/wedge found in inventory — rolling standard Athletics without Advantage.'
      : usesOil
      ? 'Oiling the hinges reduces the Break DC by 2.'
      : `Standard Strength (Athletics) check to force ${door.label}.`;

    return {
      id: makeId('ruling'),
      target: door,
      characterName: character.name,
      actionLabel: usesCrowbar ? 'Pry Open (Leverage)' : 'Force Open',
      intent: intent || `Force open ${door.label}`,
      resolution: 'require_roll',
      check: {
        ability: 'STR',
        skill: 'Athletics',
        dc,
        baseDc: breakDc,
        advantage,
        reason,
      },
      onSuccess: [
        { type: 'break_door', targetId: door.id, label: `Force open ${door.label}` },
        { type: 'open_door', targetId: door.id, label: `Open ${door.label}` },
      ],
      onPartialSuccess: [
        { type: 'open_door', targetId: door.id, label: `Force open ${door.label} (loudly)` },
        { type: 'alert_room', label: 'Loud splintering noise alerts nearby creatures' },
      ],
      onFailure: [
        { type: 'alert_room', label: 'Heavy impact echoes through the room' },
      ],
      narration: {
        prompt: `${character.name} braces against ${door.label} to force it open.`,
        success: `With a sharp crack, the latch gives way and ${door.label} bursts open!`,
        partial: `${door.label} groans and pops open—but the loud splintering echoes into the next chamber.`,
        failure: `${door.label} holds firm, reverberating with a loud thud.`,
      },
      creativeTag: usesCrowbar ? 'Clever Leverage (Advantage)' : usesOil ? 'Clever Prep (-2 DC)' : undefined,
      usedTokens: false,
    };
  }

  // 4. Pick Lock / Mage Hand / Oil on Lock / Pin Manipulation
  if (
    quickAction === 'pick_lock' ||
    /\b(pick|lockpick|thieves|latch|hinge|pin|mage\s*hand|shim|wire)\b/i.test(lower)
  ) {
    const usesMageHand = /\bmage\s*hand\b/i.test(lower);
    const usesOil = /\b(oil|grease|graphite)\b/i.test(lower);
    const hasTools = hasThievesTools(character);
    const dc = clampDc(lockDc - (usesOil ? 2 : 0));
    const advantage: RpAdvantageState =
      usesOil && hasTools ? 'advantage' : !hasTools && !usesMageHand ? 'disadvantage' : 'normal';
    const reason = usesMageHand
      ? 'Using Mage Hand keeps you safely at range while manipulating the mechanism.'
      : usesOil
      ? 'Oiling the rusty lock lowers the DC by 2.'
      : hasTools
      ? "Standard Thieves' Tools check to pick the lock."
      : "No Thieves' Tools detected — improvised pick imposes Disadvantage.";

    return {
      id: makeId('ruling'),
      target: door,
      characterName: character.name,
      actionLabel: usesMageHand ? 'Mage Hand Lockpick' : 'Pick Lock',
      intent: intent || `Pick the lock on ${door.label}`,
      resolution: 'require_roll',
      check: {
        ability: 'DEX',
        skill: hasTools ? "Thieves' Tools" : 'Sleight of Hand',
        dc,
        baseDc: lockDc,
        advantage,
        reason,
      },
      onSuccess: [
        { type: 'unlock_door', targetId: door.id, label: `Unlock ${door.label}` },
        { type: 'open_door', targetId: door.id, label: `Open ${door.label}` },
      ],
      onPartialSuccess: [
        { type: 'unlock_door', targetId: door.id, label: `Unlock ${door.label} (noisy click)` },
        { type: 'alert_room', label: 'A sharp metallic snap draws attention' },
      ],
      onFailure: meta.isTrapped
        ? [{ type: 'trigger_trap', targetId: meta.trapHazardId || door.id, label: 'Door trap triggered!' }]
        : [{ type: 'none', label: 'Lock remains secure' }],
      narration: {
        prompt: `${character.name} carefully works the lock on ${door.label}.`,
        success: `Click. The tumblers align and ${door.label} unlocks silently.`,
        partial: `The lock pops open with an unexpectedly loud snap—effective, if not subtle.`,
        failure: meta.isTrapped
          ? `A pick slips and trips a hidden needle/mechanism in ${door.label}!`
          : `The tension wrench slips; the lock on ${door.label} refuses to yield.`,
      },
      creativeTag: usesMageHand ? 'Safe Distance (Mage Hand)' : usesOil ? 'Clever Prep (-2 DC)' : undefined,
      usedTokens: false,
    };
  }

  // 5. Inspect / Listen / Search Door
  const checkDc = door.isSecret ? detectDc : 12;
  return {
    id: makeId('ruling'),
    target: door,
    characterName: character.name,
    actionLabel: door.isSecret ? 'Search for Secret Door' : 'Inspect Door',
    intent: intent || `Inspect ${door.label}`,
    resolution: 'require_roll',
    check: {
      ability: 'INT',
      skill: 'Investigation',
      dc: checkDc,
      baseDc: checkDc,
      advantage: /\b(flour|chalk|mirror|candle|smoke|listen|careful)\b/i.test(lower) ? 'advantage' : 'normal',
      reason: door.isSecret
        ? 'Investigation check to spot hidden seams or release mechanisms.'
        : 'Investigation check to inspect locks, hinges, and potential traps.',
    },
    onSuccess: door.isSecret
      ? [{ type: 'reveal_secret_door', targetId: door.id, label: `Reveal ${door.label}` }]
      : [{ type: 'none', label: 'Reveals door details & trap status' }],
    onFailure: [{ type: 'none', label: 'Nothing unusual spotted' }],
    narration: {
      prompt: `${character.name} examines ${door.label} closely.`,
      success: meta.notes
        ? `Closer inspection reveals: ${meta.notes}`
        : door.isSecret
        ? `You spot a hairline seam and a recessed pressure stone—${door.label} is a secret passage!`
        : `You gauge the ${meta.material || 'sturdy'} construction (Lock DC ${lockDc}, Break DC ${breakDc}).${
            meta.isTrapped ? ' Warning: faint wirework suggests the lock is trapped!' : ''
          }`,
      failure: `${door.label} looks solid and unremarkable at a glance.`,
    },
    usedTokens: false,
  };
}

function adjudicateTrapAction(
  trap: RpTrapTarget,
  character: RpCharacterSnapshot,
  quickAction: RpQuickAction,
  intent: string
): RpRuling {
  const meta = trap.rpMeta || {};
  const detectDc = meta.detectDc ?? DEFAULT_TRAP_DETECT_DC;
  const disarmDc = meta.disarmDc ?? DEFAULT_TRAP_DISARM_DC;
  const lower = intent.toLowerCase();

  // Already disarmed?
  if (meta.armed === false) {
    return {
      id: makeId('ruling'),
      target: trap,
      characterName: character.name,
      actionLabel: 'Inspect Disarmed Trap',
      intent: intent || `Check ${trap.label}`,
      resolution: 'auto_success',
      onSuccess: [{ type: 'none', label: 'Trap is already disarmed' }],
      onFailure: [],
      narration: {
        prompt: `${character.name} checks ${trap.label}.`,
        success: `${trap.label} is already safely disarmed and poses no threat.`,
        failure: '',
      },
      usedTokens: false,
    };
  }

  // 1. Detect / Inspect Trap (Flour, Chalk, Water, Mirror, Investigation)
  if (
    quickAction === 'inspect' ||
    quickAction === 'search_traps' ||
    /\b(inspect|search|look|spot|detect|check|flour|chalk|dust|mirror|smoke|candle)\b/i.test(lower)
  ) {
    const usesCreativeDetect = /\b(flour|chalk|dust|mirror|water|smoke|candle)\b/i.test(lower);
    const dc = clampDc(detectDc - (usesCreativeDetect ? 3 : 0));
    return {
      id: makeId('ruling'),
      target: trap,
      characterName: character.name,
      actionLabel: usesCreativeDetect ? 'Creative Trap Detection' : 'Inspect Trap',
      intent: intent || `Inspect ${trap.label}`,
      resolution: 'require_roll',
      check: {
        ability: 'INT',
        skill: 'Investigation',
        dc,
        baseDc: detectDc,
        advantage: usesCreativeDetect ? 'advantage' : 'normal',
        reason: usesCreativeDetect
          ? 'Using flour/chalk/mirror/smoke exposes hidden wires or seams (Advantage, -3 DC).'
          : 'Investigation check to locate the trigger and disarming mechanism.',
      },
      onSuccess: [{ type: 'reveal_trap', targetId: trap.id, label: `Reveal ${trap.label}` }],
      onFailure: [{ type: 'none', label: 'Trigger mechanism remains unclear' }],
      narration: {
        prompt: `${character.name} scans the area around ${trap.label}.`,
        success: meta.triggerDescription
          ? `You pinpoint the trap: ${meta.triggerDescription} (Disarm DC ${disarmDc}).`
          : `You trace the hidden trigger mechanism of ${trap.label} (Disarm DC ${disarmDc}).`,
        failure: `You cannot make out how ${trap.label} is wired.`,
      },
      creativeTag: usesCreativeDetect ? 'Clever Detection (Advantage, -3 DC)' : undefined,
      usedTokens: false,
    };
  }

  // 2. Trigger Safely from Range (10-foot pole, rock, arrow, Mage Hand)
  if (
    quickAction === 'trigger_safely' ||
    /\b(pole|rock|stone|arrow|throw|toss|mage\s*hand|from\s+afar|safe\s+distance|trigger\s+it)\b/i.test(lower)
  ) {
    const isResettable = meta.resettable === true;
    return {
      id: makeId('ruling'),
      target: trap,
      characterName: character.name,
      actionLabel: 'Trigger Safely from Range',
      intent: intent || `Trigger ${trap.label} from a safe distance`,
      resolution: 'auto_success',
      onSuccess: isResettable
        ? [{ type: 'alert_room', label: `${trap.label} fires and resets loudly` }]
        : [
            { type: 'disarm_trap', targetId: trap.id, label: `Exhaust & disarm ${trap.label}` },
            { type: 'alert_room', label: 'Trap discharge echoes through the chamber' },
          ],
      onFailure: [],
      narration: {
        prompt: `${character.name} deliberately sets off ${trap.label} from a safe distance.`,
        success: isResettable
          ? `${trap.label} snaps shut harmlessly from afar—then clicks as its mechanism resets!`
          : `${trap.label} discharges harmlessly while you stand clear. Its mechanism is now spent and safe to cross.`,
        failure: '',
      },
      creativeTag: 'Safe Distance Bypass',
      usedTokens: false,
    };
  }

  // 2. Bypass Trap (Flight, Spider Climb, Misty Step, Leap/Acrobatics)
  if (
    quickAction === 'bypass_trap' ||
    /\b(jump|leap|vault|climb|fly|misty\s*step|dimension\s*door|plank|board|bridge|skirt|edge|balance)\b/i.test(lower)
  ) {
    const usesTeleport = /\b(misty\s*step|dimension\s*door|teleport)\b/i.test(lower);
    const usesPlank = /\b(plank|board|bridge|ladder)\b/i.test(lower);
    if (usesTeleport || character.isFlying || character.hasSpiderClimb) {
      return {
        id: makeId('ruling'),
        target: trap,
        characterName: character.name,
        actionLabel: usesTeleport ? 'Teleport Past Trap' : 'Bypass Trap (Movement)',
        intent: intent || `Bypass ${trap.label}`,
        resolution: 'auto_success',
        resourceCost: usesTeleport ? { type: 'spell_slot', label: 'Spell slot (Teleport)' } : undefined,
        onSuccess: [{ type: 'none', label: `Safely bypasses ${trap.label}` }],
        onFailure: [],
        narration: {
          prompt: `${character.name} bypasses ${trap.label}.`,
          success: `${character.name} clears ${trap.label} cleanly without disturbing the trigger.`,
          failure: '',
        },
        creativeTag: usesTeleport ? 'Spell Bypass' : 'Movement Bypass',
        usedTokens: false,
      };
    }

    const dc = clampDc((trap.saveDc ?? disarmDc) - (usesPlank ? 4 : 1));
    return {
      id: makeId('ruling'),
      target: trap,
      characterName: character.name,
      actionLabel: usesPlank ? 'Bridge Over Trap' : 'Bypass Trap',
      intent: intent || `Carefully bypass ${trap.label}`,
      resolution: 'require_roll',
      check: {
        ability: 'DEX',
        skill: 'Acrobatics',
        dc,
        baseDc: trap.saveDc ?? disarmDc,
        advantage: usesPlank ? 'advantage' : 'normal',
        reason: usesPlank
          ? 'Laying a plank/bridge over the hazard grants Advantage and lowers DC by 4.'
          : 'Acrobatics check to skirt or leap past the trap trigger.',
      },
      onSuccess: [{ type: 'none', label: `Safely clears ${trap.label}` }],
      onPartialSuccess: [{ type: 'none', label: `Clears ${trap.label}, but slips slightly` }],
      onFailure: [
        {
          type: 'trigger_trap',
          targetId: trap.id,
          label: `Triggers ${trap.label}!`,
          damageFormula: trap.damageFormula,
          saveDc: trap.saveDc,
          saveAbility: trap.saveAbility,
        },
      ],
      narration: {
        prompt: `${character.name} attempts to maneuver past ${trap.label}.`,
        success: `${character.name} glides past ${trap.label} without tripping a single mechanism.`,
        partial: `${character.name} barely catches the far edge—the trap clicks ominously, but holds.`,
        failure: `A misplaced step triggers ${trap.label}!`,
      },
      creativeTag: usesPlank ? 'Clever Bridge (Advantage)' : undefined,
      usedTokens: false,
    };
  }

  // 3. Detect / Inspect Trap (Flour, Chalk, Water, Mirror, Investigation)
  if (
    quickAction === 'inspect' ||
    quickAction === 'search_traps' ||
    !meta.detected ||
    /\b(inspect|search|look|spot|check|flour|chalk|dust|mirror|water|smoke)\b/i.test(lower)
  ) {
    const usesCreativeDetect = /\b(flour|chalk|dust|mirror|water|smoke|candle)\b/i.test(lower);
    const dc = clampDc(detectDc - (usesCreativeDetect ? 3 : 0));
    return {
      id: makeId('ruling'),
      target: trap,
      characterName: character.name,
      actionLabel: usesCreativeDetect ? 'Creative Trap Detection' : 'Inspect Trap',
      intent: intent || `Inspect ${trap.label}`,
      resolution: 'require_roll',
      check: {
        ability: 'INT',
        skill: 'Investigation',
        dc,
        baseDc: detectDc,
        advantage: usesCreativeDetect ? 'advantage' : 'normal',
        reason: usesCreativeDetect
          ? 'Using flour/chalk/mirror/smoke exposes hidden wires or seams (Advantage, -3 DC).'
          : 'Investigation check to locate the trigger and disarming mechanism.',
      },
      onSuccess: [{ type: 'reveal_trap', targetId: trap.id, label: `Reveal ${trap.label}` }],
      onFailure: [{ type: 'none', label: 'Trigger mechanism remains unclear' }],
      narration: {
        prompt: `${character.name} scans the area around ${trap.label}.`,
        success: meta.triggerDescription
          ? `You pinpoint the trap: ${meta.triggerDescription} (Disarm DC ${disarmDc}).`
          : `You trace the hidden trigger mechanism of ${trap.label} (Disarm DC ${disarmDc}).`,
        failure: `You cannot make out how ${trap.label} is wired.`,
      },
      creativeTag: usesCreativeDetect ? 'Clever Detection (Advantage, -3 DC)' : undefined,
      usedTokens: false,
    };
  }

  // 4. Disarm Trap (Thieves' Tools, Jam/Wedge, Cut Wire, Pour Wax/Oil)
  const usesJamOrWedge = /\b(jam|wedge|spike|piton|wax|oil|cut|snip|tie|counterweight)\b/i.test(lower);
  const hasTools = hasThievesTools(character);
  const dc = clampDc(disarmDc - (usesJamOrWedge ? 2 : 0));
  const advantage: RpAdvantageState = usesJamOrWedge ? 'advantage' : !hasTools ? 'disadvantage' : 'normal';

  return {
    id: makeId('ruling'),
    target: trap,
    characterName: character.name,
    actionLabel: usesJamOrWedge ? 'Jam / Disarm Trap' : 'Disarm Trap',
    intent: intent || `Disarm ${trap.label}`,
    resolution: 'require_roll',
    check: {
      ability: 'DEX',
      skill: hasTools ? "Thieves' Tools" : 'Sleight of Hand',
      dc,
      baseDc: disarmDc,
      advantage,
      reason: usesJamOrWedge
        ? 'Wedging/jamming the mechanism grants Advantage and lowers Disarm DC by 2.'
        : hasTools
        ? "Standard Thieves' Tools check to disarm the trap."
        : "No Thieves' Tools detected — disarming bare-handed imposes Disadvantage.",
    },
    onSuccess: [{ type: 'disarm_trap', targetId: trap.id, label: `Disarm ${trap.label}` }],
    onPartialSuccess: [
      { type: 'disarm_trap', targetId: trap.id, label: `Temporarily jam ${trap.label}` },
      { type: 'alert_room', label: 'A sharp metallic twang echoes nearby' },
    ],
    onFailure: [
      {
        type: 'trigger_trap',
        targetId: trap.id,
        label: `Triggers ${trap.label}!`,
        damageFormula: trap.damageFormula,
        saveDc: trap.saveDc,
        saveAbility: trap.saveAbility,
      },
    ],
    narration: {
      prompt: `${character.name} reaches into ${trap.label} to neutralize it.`,
      success: meta.disarmNotes
        ? `${meta.disarmNotes} ${trap.label} is safely disarmed!`
        : `With steady hands, ${character.name} disengages the tension spring. ${trap.label} is disarmed!`,
      partial: `The mechanism jams safely—it won't fire, though the loud metallic snap echoes through the room.`,
      failure: `Snap! The tension wire slips and ${trap.label} springs to life!`,
    },
    creativeTag: usesJamOrWedge ? 'Clever Sabotage (Advantage, -2 DC)' : undefined,
    usedTokens: false,
  };
}

function adjudicateRoomAction(
  room: RpRoomTarget,
  character: RpCharacterSnapshot,
  quickAction: RpQuickAction,
  intent: string
): RpRuling {
  const lower = intent.toLowerCase();
  const isSearchTraps = quickAction === 'search_traps' || /\b(trap|wire|pressure\s*plate|secret|hidden|search)\b/i.test(lower);
  const usesCreativeDetect = /\b(flour|chalk|dust|mirror|water|smoke|10-?foot\s*pole|pole)\b/i.test(lower);

  const baseDc = 14;
  const dc = clampDc(baseDc - (usesCreativeDetect ? 3 : 0));

  return {
    id: makeId('ruling'),
    target: room,
    characterName: character.name,
    actionLabel: isSearchTraps ? 'Search Room for Traps & Secrets' : 'Investigate Room',
    intent: intent || `Search ${room.label}`,
    resolution: 'require_roll',
    check: {
      ability: isSearchTraps ? 'WIS' : 'INT',
      skill: isSearchTraps ? 'Perception' : 'Investigation',
      dc,
      baseDc,
      advantage: usesCreativeDetect ? 'advantage' : 'normal',
      reason: usesCreativeDetect
        ? 'Creative searching method grants Advantage and reduces DC by 3.'
        : 'Standard room sweep for hidden traps, doors, or clues.',
    },
    onSuccess: [{ type: 'reveal_trap', label: `Reveal hidden traps or secrets in ${room.label}` }],
    onFailure: [{ type: 'none', label: 'Nothing hidden discovered' }],
    narration: {
      prompt: `${character.name} sweeps ${room.label} carefully.`,
      success: `Your keen eye catches subtle anomalies in ${room.label}—any hidden traps or secret doors in range are exposed!`,
      failure: `${room.label} reveals nothing out of the ordinary.`,
    },
    creativeTag: usesCreativeDetect ? 'Clever Search (Advantage, -3 DC)' : undefined,
    usedTokens: false,
  };
}

/**
 * Resolves an RpRuling either automatically (in-game dice roller) or from a manual d20 roll.
 * Supports Partial Success when missing a creative DC by 1-2.
 */
export function resolveRpRuling(params: {
  ruling: RpRuling;
  character: RpCharacterSnapshot;
  manualD20?: number;
  rolledVia: 'auto' | 'manual' | 'in_game_override';
}): RpResolutionResult {
  const { ruling, character, manualD20, rolledVia } = params;

  if (ruling.resolution === 'auto_success') {
    return {
      ruling,
      outcome: 'auto_success',
      appliedMutations: ruling.onSuccess,
      narration: ruling.narration.success,
      rolledVia: 'none',
      timestamp: Date.now(),
    };
  }

  if (ruling.resolution === 'auto_fail' || !ruling.check) {
    return {
      ruling,
      outcome: 'auto_fail',
      appliedMutations: ruling.onFailure,
      narration: ruling.narration.failure,
      rolledVia: 'none',
      timestamp: Date.now(),
    };
  }

  const check: RpCheckSpec = ruling.check;
  const modifier =
    getCharacterModifier(character, check.ability, check.skill) + (check.modifierBonus ?? 0);

  let naturalRoll: number;
  let allRolls: number[] = [];

  if (typeof manualD20 === 'number' && !Number.isNaN(manualD20)) {
    naturalRoll = Math.max(1, Math.min(20, Math.round(manualD20)));
    allRolls = [naturalRoll];
  } else {
    const notation =
      check.advantage === 'advantage'
        ? '2d20kh1'
        : check.advantage === 'disadvantage'
        ? '2d20kl1'
        : '1d20';
    const rollResult = rollAdvancedDice(notation);
    naturalRoll = rollResult.total;
    allRolls = rollResult.rolls.length > 0 ? rollResult.rolls : [naturalRoll];
  }

  const rollTotal = naturalRoll + modifier;
  let outcome: RpOutcomeType;
  let appliedMutations: RpMutation[];
  let narration: string;
  let criticalFailure = false;

  if (rollTotal >= check.dc || naturalRoll === 20) {
    outcome = 'success';
    appliedMutations = ruling.onSuccess;
    narration = ruling.narration.success;
  } else if (
    ruling.onPartialSuccess &&
    ruling.onPartialSuccess.length > 0 &&
    rollTotal >= check.dc - 2 &&
    naturalRoll !== 1
  ) {
    outcome = 'partial';
    appliedMutations = ruling.onPartialSuccess;
    narration = ruling.narration.partial || ruling.narration.success;
  } else {
    outcome = 'failure';
    criticalFailure = naturalRoll === 1 || rollTotal <= check.dc - 5;
    appliedMutations = ruling.onFailure;
    narration = criticalFailure
      ? `${ruling.narration.failure} (Critical failure — mechanism jams or escalates!)`
      : ruling.narration.failure;
  }

  return {
    ruling,
    outcome,
    rollTotal,
    naturalRoll,
    modifier,
    allRolls,
    criticalFailure,
    appliedMutations,
    narration,
    rolledVia,
    timestamp: Date.now(),
  };
}

/**
 * Resolves a triggered trap's saving throw and damage (full on fail, half on save)
 * 100% locally with zero API/token usage.
 */
export function resolveTrapSave(params: {
  trapLabel: string;
  character: RpCharacterSnapshot;
  damageFormula?: string;
  saveDc?: number;
  saveAbility?: 'dex' | 'con' | 'str';
  manualD20?: number;
}): RpTrapSaveResult {
  const {
    trapLabel,
    character,
    damageFormula = '2d6',
    saveDc = 14,
    saveAbility = 'dex',
    manualD20,
  } = params;

  const abilityKey = saveAbility.toUpperCase() as RpAbility;
  const modifier = character.abilityModifiers?.[abilityKey] ?? 0;

  const naturalRoll =
    typeof manualD20 === 'number' && !Number.isNaN(manualD20)
      ? Math.max(1, Math.min(20, Math.round(manualD20)))
      : rollAdvancedDice('1d20').total;

  const saveTotal = naturalRoll + modifier;
  const saved = saveTotal >= saveDc || naturalRoll === 20;

  const rawDamage = Math.max(1, rollAdvancedDice(damageFormula).total);
  const finalDamage = saved ? Math.floor(rawDamage / 2) : rawDamage;

  return {
    trapLabel,
    saveAbility,
    saveDc,
    naturalRoll,
    modifier,
    saveTotal,
    saved,
    damageFormula,
    rawDamage,
    finalDamage,
    narration: saved
      ? `${character.name} dives partially clear of ${trapLabel} (Save ${saveTotal} vs DC ${saveDc}) and takes ${finalDamage} damage (halved from ${rawDamage}).`
      : `${character.name} is caught squarely by ${trapLabel} (Save ${saveTotal} vs DC ${saveDc}) and takes ${finalDamage} damage!`,
  };
}
