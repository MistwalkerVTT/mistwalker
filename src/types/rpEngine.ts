// src/types/rpEngine.ts
// Zero-token, local-first Role-Playing, Trap, and Door Adjudication Engine types

export type RpBrainMode = 'ai_dm' | 'dm_copilot';
export type SessionDiceMode = 'auto' | 'manual';
export type RpAdvantageState = 'advantage' | 'normal' | 'disadvantage';
export type RpAbility = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export type RpSkill =
  | 'Acrobatics'
  | 'Athletics'
  | 'Arcana'
  | 'Investigation'
  | 'Perception'
  | 'Sleight of Hand'
  | 'Stealth'
  | "Thieves' Tools"
  | 'Raw Ability';

export interface DoorRpMeta {
  lockDc?: number;          // Default 15
  breakDc?: number;         // Default 18
  detectDc?: number;        // For secret doors, default 15
  keyItemName?: string;     // Matching inventory item auto-unlocks
  material?: string;        // e.g. "heavy oak", "iron grate", "stone slab"
  notes?: string;           // Hidden DM notes
  isTrapped?: boolean;
  trapHazardId?: string;
}

export interface TrapRpMeta {
  isTrap?: boolean;
  armed?: boolean;          // Default true for traps
  detected?: boolean;       // Whether players have spotted it
  detectDc?: number;        // Default 14
  disarmDc?: number;        // Default 15
  triggerDescription?: string;
  disarmNotes?: string;
  resettable?: boolean;
}

export type RpTargetKind = 'door' | 'trap' | 'room';

export interface RpDoorTarget {
  kind: 'door';
  id: string;
  label: string;
  doorState: 'closed' | 'open' | 'locked';
  isSecret?: boolean;
  rpMeta?: DoorRpMeta;
}

export interface RpTrapTarget {
  kind: 'trap';
  id: string;
  label: string;
  hazardType?: string;
  damageFormula?: string;
  saveDc?: number;
  saveAbility?: 'dex' | 'con' | 'str';
  conditionInflicted?: string;
  rpMeta?: TrapRpMeta;
}

export interface RpRoomTarget {
  kind: 'room';
  id: string;
  label: string;
  description?: string;
}

export type RpTarget = RpDoorTarget | RpTrapTarget | RpRoomTarget;

export type RpQuickAction =
  | 'pick_lock'
  | 'force_open'
  | 'unlock_with_key'
  | 'inspect'
  | 'search_traps'
  | 'disarm_trap'
  | 'trigger_safely'
  | 'bypass_trap'
  | 'custom';

export interface RpCharacterSnapshot {
  id: string;
  name: string;
  abilityModifiers?: Partial<Record<RpAbility, number>>;
  skillModifiers?: Partial<Record<RpSkill, number>>;
  proficiencies?: string[];
  inventory?: string[];
  spells?: string[];
  isFlying?: boolean;
  hasSpiderClimb?: boolean;
}

export interface RpCheckSpec {
  ability: RpAbility;
  skill: RpSkill;
  dc: number;
  baseDc: number;
  advantage: RpAdvantageState;
  modifierBonus?: number;
  reason: string;
}

export type RpMutationType =
  | 'unlock_door'
  | 'open_door'
  | 'break_door'
  | 'reveal_secret_door'
  | 'disarm_trap'
  | 'reveal_trap'
  | 'trigger_trap'
  | 'alert_room'
  | 'consume_resource'
  | 'none';

export interface RpMutation {
  type: RpMutationType;
  targetId?: string;
  label: string;
  damageFormula?: string;
  saveDc?: number;
  saveAbility?: 'dex' | 'con' | 'str';
  resourceName?: string;
}

export interface RpRuling {
  id: string;
  target: RpTarget;
  characterName: string;
  actionLabel: string;
  intent: string;
  resolution: 'require_roll' | 'auto_success' | 'auto_fail';
  check?: RpCheckSpec;
  resourceCost?: {
    type: 'spell_slot' | 'item' | 'noise' | 'time';
    label: string;
  };
  onSuccess: RpMutation[];
  onPartialSuccess?: RpMutation[];
  onFailure: RpMutation[];
  narration: {
    prompt: string;
    success: string;
    partial?: string;
    failure: string;
  };
  creativeTag?: string;
  usedTokens: false;
}

export type RpOutcomeType = 'success' | 'partial' | 'failure' | 'auto_success' | 'auto_fail';

export interface RpResolutionResult {
  ruling: RpRuling;
  outcome: RpOutcomeType;
  rollTotal?: number;
  naturalRoll?: number;
  modifier?: number;
  allRolls?: number[];
  criticalFailure?: boolean;
  appliedMutations: RpMutation[];
  narration: string;
  rolledVia: 'auto' | 'manual' | 'in_game_override' | 'none';
  timestamp: number;
}

export interface RpTrapSaveResult {
  trapLabel: string;
  saveAbility: 'dex' | 'con' | 'str';
  saveDc: number;
  naturalRoll: number;
  modifier: number;
  saveTotal: number;
  saved: boolean;
  damageFormula: string;
  rawDamage: number;
  finalDamage: number;
  narration: string;
}
