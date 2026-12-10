// src/data/polymorphForms.ts
// Curated 5e Polymorph Beast Forms (Harmless Enemy Shutdowns + Combat Powerhouses)
// Includes full structured beast attacks, traits, and HUD/Monster overlay builders
// for both DM View and Player View.

export interface PolymorphBeastAction {
  id: string;
  name: string;
  hitBonus?: string;
  damageFormula?: string;
  damageType?: string;
  range?: string;
  description: string;
  isAttack?: boolean;
  jb2aAssetId?: string;
}

export interface PolymorphForm {
  id: string;
  name: string;
  cr: string;
  crNum: number;
  category: 'harmless' | 'combat' | 'utility';
  sizeLabel: 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge';
  tokenSize: number; // Grid squares (1 = Tiny/Small/Med, 2 = Large, 3 = Huge)
  ac: number;
  hp: number;
  speed: number;
  speedLabel: string;
  isFlying?: boolean;
  avatarUrl: string;
  tagline: string;
  attacksSummary: string;
  stats: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  actions: PolymorphBeastAction[];
  traits?: Array<{ name: string; description: string }>;
}

export interface PolymorphOriginalSnapshot {
  name: string;
  url: string;
  avatarUrl: string;
  size: number;
  hp: number;
  maxHp: number;
  currentHp: number;
  ac: number;
  speed: number;
  isFlying?: boolean;
  customMonsterData?: any;
  polymorphFormId: string;
  polymorphFormName: string;
  casterName?: string;
}

export const POLYMORPH_FORMS: PolymorphForm[] = [
  // =========================================================================
  // HARMLESS / ENEMY SHUTDOWN FORMS (CR 0)
  // =========================================================================
  {
    id: 'poly_sheep',
    name: 'Sheep',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Small',
    tokenSize: 1,
    ac: 10,
    hp: 1,
    speed: 30,
    speedLabel: '30 ft.',
    avatarUrl: '/assets/tokens/polymorph/sheep.jpg',
    tagline: 'Classic wooly enemy shutdown — zero attacks, harmless & bewildered.',
    attacksSummary: 'No effective attacks (Baa!)',
    stats: { str: 3, dex: 10, con: 10, int: 2, wis: 10, cha: 5 },
    actions: [
      {
        id: 'poly_sheep_baa',
        name: 'Bewildered Bleat (Baa!)',
        range: 'Self',
        description: 'You let out a helpless, fluffy bleat. You have no effective attacks in sheep form.',
        isAttack: false
      }
    ],
    traits: [{ name: 'Sure-Footed', description: 'Advantage on STR and DEX saving throws against effects that would knock you prone.' }]
  },
  {
    id: 'poly_frog',
    name: 'Frog',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Tiny',
    tokenSize: 1,
    ac: 11,
    hp: 1,
    speed: 20,
    speedLabel: '20 ft., swim 20 ft.',
    avatarUrl: '/assets/tokens/polymorph/frog.jpg',
    tagline: 'Tiny amphibious critter with 1 HP and zero offensive capability.',
    attacksSummary: 'No attacks (Amphibious, Standing Leap)',
    stats: { str: 1, dex: 13, con: 8, int: 1, wis: 8, cha: 3 },
    actions: [
      {
        id: 'poly_frog_croak',
        name: 'Ribbit (No Attack)',
        range: 'Self',
        description: 'You croak loudly on your lily pad. Frogs have no attacks.',
        isAttack: false
      }
    ],
    traits: [
      { name: 'Amphibious', description: 'Can breathe air and water.' },
      { name: 'Standing Leap', description: 'Long jump up to 10 ft. and high jump up to 5 ft., with or without a running start.' }
    ]
  },
  {
    id: 'poly_turtle',
    name: 'Tortoise',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Tiny',
    tokenSize: 1,
    ac: 12,
    hp: 1,
    speed: 10,
    speedLabel: '10 ft.',
    avatarUrl: '/assets/tokens/polymorph/turtle.jpg',
    tagline: 'Painfully slow 10-ft speed — boss cannot even escape the room.',
    attacksSummary: 'No effective attacks (Shell Defense)',
    stats: { str: 2, dex: 4, con: 12, int: 2, wis: 10, cha: 3 },
    actions: [
      {
        id: 'poly_turtle_shell',
        name: 'Retreat Into Shell',
        range: 'Self',
        description: 'Pulls head and limbs into its shell until the start of its next turn.',
        isAttack: false
      }
    ]
  },
  {
    id: 'poly_chicken',
    name: 'Chicken',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Tiny',
    tokenSize: 1,
    ac: 11,
    hp: 1,
    speed: 20,
    speedLabel: '20 ft.',
    avatarUrl: '/assets/tokens/polymorph/chicken.jpg',
    tagline: 'Indignant feathered clucking — pure comedic humiliation.',
    attacksSummary: 'Peck (+0, 1 piercing)',
    stats: { str: 2, dex: 12, con: 8, int: 2, wis: 10, cha: 4 },
    actions: [
      {
        id: 'poly_chicken_peck',
        name: 'Peck',
        hitBonus: '+0',
        damageFormula: '1',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 piercing damage.',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      }
    ]
  },
  {
    id: 'poly_goldfish',
    name: 'Goldfish',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Tiny',
    tokenSize: 1,
    ac: 11,
    hp: 1,
    speed: 0,
    speedLabel: '0 ft., swim 20 ft.',
    avatarUrl: '/assets/tokens/polymorph/goldfish.jpg',
    tagline: '0 ft land speed — completely immobilized out of water!',
    attacksSummary: 'No attacks (Flop helplessly)',
    stats: { str: 1, dex: 12, con: 8, int: 1, wis: 7, cha: 2 },
    actions: [
      {
        id: 'poly_goldfish_flop',
        name: 'Helpless Flop',
        range: 'Self',
        description: 'Flops dramatically in place. 0 ft. walking speed on land.',
        isAttack: false
      }
    ],
    traits: [{ name: 'Water Breathing', description: 'Can breathe only underwater.' }]
  },
  {
    id: 'poly_rat',
    name: 'Rat',
    cr: '0',
    crNum: 0,
    category: 'harmless',
    sizeLabel: 'Tiny',
    tokenSize: 1,
    ac: 10,
    hp: 1,
    speed: 20,
    speedLabel: '20 ft.',
    avatarUrl: '/assets/tokens/polymorph/rat.jpg',
    tagline: 'Tiny scruffy dungeon rodent — 1 HP, Darkvision 30 ft.',
    attacksSummary: 'Bite (+0, 1 piercing)',
    stats: { str: 2, dex: 11, con: 9, int: 2, wis: 10, cha: 4 },
    actions: [
      {
        id: 'poly_rat_bite',
        name: 'Bite',
        hitBonus: '+0',
        damageFormula: '1',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 piercing damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      }
    ],
    traits: [{ name: 'Keen Smell', description: 'Advantage on Wisdom (Perception) checks that rely on smell.' }]
  },

  // =========================================================================
  // COMBAT POWERHOUSES (CR 1 – CR 8 — BEST FOR ALLIES / SELF)
  // =========================================================================
  {
    id: 'poly_trex',
    name: 'Tyrannosaurus Rex',
    cr: '8',
    crNum: 8,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 13,
    hp: 136,
    speed: 50,
    speedLabel: '50 ft.',
    avatarUrl: '/assets/tokens/polymorph/trex.jpg',
    tagline: 'Apex Level-8 Polymorph juggernaut — massive Bite + Restrain!',
    attacksSummary: 'Multiattack: Bite (+10, 4d12+7 & Grapple) + Tail (+10, 3d8+7)',
    stats: { str: 25, dex: 10, con: 19, int: 2, wis: 12, cha: 9 },
    actions: [
      {
        id: 'poly_trex_bite',
        name: 'Bite (Grapple & Restrain)',
        hitBonus: '+10',
        damageFormula: '4d12 + 7',
        damageType: 'Piercing',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +10 to hit, reach 10 ft., one target. Hit: 33 (4d12 + 7) piercing damage. Medium or smaller target is grappled (escape DC 17) and restrained.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_trex_tail',
        name: 'Tail Slam',
        hitBonus: '+10',
        damageFormula: '3d8 + 7',
        damageType: 'Bludgeoning',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +10 to hit, reach 10 ft., one target (must be different from Bite target on Multiattack). Hit: 20 (3d8 + 7) bludgeoning damage.',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      }
    ],
    traits: [{ name: 'Multiattack', description: 'Makes two attacks: one with its Bite and one with its Tail (against different targets).' }]
  },
  {
    id: 'poly_giant_ape',
    name: 'Giant Ape',
    cr: '7',
    crNum: 7,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 12,
    hp: 157,
    speed: 40,
    speedLabel: '40 ft., climb 40 ft.',
    avatarUrl: '/assets/tokens/polymorph/giant_ape.jpg',
    tagline: 'Highest HP sponge (157 HP) + ranged Rock toss + smart (INT 7)!',
    attacksSummary: 'Multiattack: 2× Fist (+9, 3d10+6) or Rock (+9, 7d6+6, 50/100 ft)',
    stats: { str: 23, dex: 14, con: 18, int: 7, wis: 12, cha: 7 },
    actions: [
      {
        id: 'poly_ape_fist',
        name: 'Fist (Multiattack ×2)',
        hitBonus: '+9',
        damageFormula: '3d10 + 6',
        damageType: 'Bludgeoning',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +9 to hit, reach 10 ft., one target. Hit: 22 (3d10 + 6) bludgeoning damage. Can make two Fist attacks per action.',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      },
      {
        id: 'poly_ape_rock',
        name: 'Hurl Boulder',
        hitBonus: '+9',
        damageFormula: '7d6 + 6',
        damageType: 'Bludgeoning',
        range: '50/100 ft.',
        description: 'Ranged Weapon Attack: +9 to hit, range 50/100 ft., one target. Hit: 30 (7d6 + 6) bludgeoning damage.',
        isAttack: true,
        jb2aAssetId: 'boulder_toss'
      }
    ],
    traits: [{ name: 'Multiattack', description: 'The Giant Ape makes two Fist attacks.' }]
  },
  {
    id: 'poly_mammoth',
    name: 'Mammoth',
    cr: '6',
    crNum: 6,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 13,
    hp: 126,
    speed: 40,
    speedLabel: '40 ft.',
    avatarUrl: '/assets/tokens/polymorph/mammoth.jpg',
    tagline: 'Trampling Charge knocks foes prone into a devastating Stomp!',
    attacksSummary: 'Gore (+10, 4d8+7) • Stomp (+10, 4d10+7 vs prone)',
    stats: { str: 24, dex: 9, con: 21, int: 3, wis: 11, cha: 6 },
    actions: [
      {
        id: 'poly_mammoth_gore',
        name: 'Gore (Trampling Charge)',
        hitBonus: '+10',
        damageFormula: '4d8 + 7',
        damageType: 'Piercing',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +10 to hit, reach 10 ft. Hit: 25 (4d8 + 7) piercing damage. After moving 20 ft. straight, target must make a DC 18 STR save or be knocked prone (allowing a bonus-action Stomp).',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      },
      {
        id: 'poly_mammoth_stomp',
        name: 'Stomp (vs Prone)',
        hitBonus: '+10',
        damageFormula: '4d10 + 7',
        damageType: 'Bludgeoning',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +10 to hit, reach 5 ft., one prone creature. Hit: 29 (4d10 + 7) bludgeoning damage.',
        isAttack: true,
        jb2aAssetId: 'thunderwave'
      }
    ],
    traits: [{ name: 'Trampling Charge', description: 'Move 20 ft. straight into a Gore hit: DC 18 STR save or prone, triggering a Bonus Action Stomp.' }]
  },
  {
    id: 'poly_giant_shark',
    name: 'Giant Shark',
    cr: '5',
    crNum: 5,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 13,
    hp: 126,
    speed: 50,
    speedLabel: 'swim 50 ft.',
    avatarUrl: '/assets/tokens/polymorph/giant_shark.jpg',
    tagline: 'Ocean terror (Blood Frenzy = Advantage vs wounded foes)!',
    attacksSummary: 'Bite (+9, 3d10+6) • Blindsight 60 ft.',
    stats: { str: 23, dex: 11, con: 21, int: 1, wis: 10, cha: 5 },
    actions: [
      {
        id: 'poly_shark_bite',
        name: 'Jaws Bite (Blood Frenzy)',
        hitBonus: '+9',
        damageFormula: '3d10 + 6',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +9 to hit, reach 5 ft., one target. Hit: 22 (3d10 + 6) piercing damage. Advantage against any creature below max HP.',
        isAttack: true,
        jb2aAssetId: 'bite'
      }
    ],
    traits: [
      { name: 'Blood Frenzy', description: 'Advantage on melee attack rolls against any creature that doesn\'t have all its hit points.' },
      { name: 'Water Breathing', description: 'Can breathe only underwater. Blindsight 60 ft.' }
    ]
  },
  {
    id: 'poly_giant_crocodile',
    name: 'Giant Crocodile',
    cr: '5',
    crNum: 5,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 14,
    hp: 85,
    speed: 30,
    speedLabel: '30 ft., swim 50 ft.',
    avatarUrl: '/assets/tokens/polymorph/giant_crocodile.jpg',
    tagline: 'Amphibious ambusher — Bite restrains & Tail knocks prone.',
    attacksSummary: 'Multiattack: Bite (+8, 3d10+5 & Grapple) + Tail (+8, 2d8+5)',
    stats: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 },
    actions: [
      {
        id: 'poly_croc_bite',
        name: 'Bite (Grapple & Restrain)',
        hitBonus: '+8',
        damageFormula: '3d10 + 5',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +8 to hit, reach 5 ft. Hit: 21 (3d10 + 5) piercing damage, and the target is grappled (escape DC 16) and restrained.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_croc_tail',
        name: 'Tail Sweep',
        hitBonus: '+8',
        damageFormula: '2d8 + 5',
        damageType: 'Bludgeoning',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +8 to hit, reach 10 ft. Hit: 14 (2d8 + 5) bludgeoning damage; DC 16 STR save or knocked prone.',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      }
    ],
    traits: [{ name: 'Hold Breath', description: 'Can hold its breath for 30 minutes.' }]
  },
  {
    id: 'poly_saber_toothed_tiger',
    name: 'Saber-Toothed Tiger',
    cr: '2',
    crNum: 2,
    category: 'combat',
    sizeLabel: 'Large',
    tokenSize: 2,
    ac: 12,
    hp: 52,
    speed: 40,
    speedLabel: '40 ft.',
    avatarUrl: '/tokens/wildshape/saber_toothed_tiger.jpg',
    tagline: 'Pounce predator that fits through tight hallways (Large).',
    attacksSummary: 'Bite (+6, 1d10+5) • Claw (+6, 2d6+5) • Pounce',
    stats: { str: 18, dex: 14, con: 15, int: 3, wis: 12, cha: 8 },
    actions: [
      {
        id: 'poly_tiger_bite',
        name: 'Bite',
        hitBonus: '+6',
        damageFormula: '1d10 + 5',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 5 ft. Hit: 10 (1d10 + 5) piercing damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_tiger_claw',
        name: 'Claw (Pounce)',
        hitBonus: '+6',
        damageFormula: '2d6 + 5',
        damageType: 'Slashing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 5 ft. Hit: 12 (2d6 + 5) slashing damage. After moving 20 ft., DC 14 STR save or prone + bonus Bite.',
        isAttack: true,
        jb2aAssetId: 'claw'
      }
    ],
    traits: [{ name: 'Pounce', description: 'Move 20 ft. straight and hit with Claw: DC 14 STR save or knocked prone, enabling a Bonus Action Bite.' }]
  },
  {
    id: 'poly_giant_constrictor_snake',
    name: 'Giant Constrictor Snake',
    cr: '2',
    crNum: 2,
    category: 'combat',
    sizeLabel: 'Huge',
    tokenSize: 3,
    ac: 12,
    hp: 60,
    speed: 30,
    speedLabel: '30 ft., swim 30 ft.',
    avatarUrl: '/tokens/wildshape/giant_constrictor_snake.jpg',
    tagline: 'Massive battlefield grappler — automatic Restrain on Constrict!',
    attacksSummary: 'Constrict (+6, 2d8+4 & Restrained DC 16) • Bite (+6, 2d6+4)',
    stats: { str: 19, dex: 14, con: 12, int: 1, wis: 10, cha: 3 },
    actions: [
      {
        id: 'poly_snake_constrict',
        name: 'Constrict (Grapple & Restrain)',
        hitBonus: '+6',
        damageFormula: '2d8 + 4',
        damageType: 'Bludgeoning',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 5 ft. Hit: 13 (2d8 + 4) bludgeoning damage, and target is grappled (escape DC 16) and restrained.',
        isAttack: true,
        jb2aAssetId: 'unarmed_strike'
      },
      {
        id: 'poly_snake_bite',
        name: 'Bite',
        hitBonus: '+6',
        damageFormula: '2d6 + 4',
        damageType: 'Piercing',
        range: '10 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 10 ft. Hit: 11 (2d6 + 4) piercing damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      }
    ]
  },
  {
    id: 'poly_brown_bear',
    name: 'Brown Bear',
    cr: '1',
    crNum: 1,
    category: 'combat',
    sizeLabel: 'Large',
    tokenSize: 2,
    ac: 11,
    hp: 34,
    speed: 40,
    speedLabel: '40 ft., climb 30 ft.',
    avatarUrl: '/tokens/wildshape/brown_bear.jpg',
    tagline: 'Reliable classic bruiser with Multiattack (Bite + Claws).',
    attacksSummary: 'Multiattack: Bite (+6, 1d8+4) + Claws (+6, 2d6+4)',
    stats: { str: 19, dex: 10, con: 16, int: 2, wis: 13, cha: 7 },
    actions: [
      {
        id: 'poly_bear_bite',
        name: 'Bite',
        hitBonus: '+6',
        damageFormula: '1d8 + 4',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 5 ft. Hit: 8 (1d8 + 4) piercing damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_bear_claws',
        name: 'Claws',
        hitBonus: '+6',
        damageFormula: '2d6 + 4',
        damageType: 'Slashing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +6 to hit, reach 5 ft. Hit: 11 (2d6 + 4) slashing damage.',
        isAttack: true,
        jb2aAssetId: 'claw'
      }
    ],
    traits: [{ name: 'Multiattack', description: 'Makes two attacks: one with its Bite and one with its Claws.' }]
  },

  // =========================================================================
  // UTILITY / MOBILITY FORMS
  // =========================================================================
  {
    id: 'poly_giant_eagle',
    name: 'Giant Eagle',
    cr: '1',
    crNum: 1,
    category: 'utility',
    sizeLabel: 'Large',
    tokenSize: 2,
    ac: 13,
    hp: 26,
    speed: 80,
    speedLabel: '10 ft., fly 80 ft.',
    isFlying: true,
    avatarUrl: '/assets/tokens/polymorph/giant_eagle.jpg',
    tagline: 'Instant 80-ft flight — carry party members across chasms or decks!',
    attacksSummary: 'Multiattack: Beak (+5, 1d6+3) + Talons (+5, 2d6+3)',
    stats: { str: 16, dex: 17, con: 13, int: 8, wis: 14, cha: 10 },
    actions: [
      {
        id: 'poly_eagle_beak',
        name: 'Beak',
        hitBonus: '+5',
        damageFormula: '1d6 + 3',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +5 to hit, reach 5 ft. Hit: 6 (1d6 + 3) piercing damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_eagle_talons',
        name: 'Talons',
        hitBonus: '+5',
        damageFormula: '2d6 + 3',
        damageType: 'Slashing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +5 to hit, reach 5 ft. Hit: 10 (2d6 + 3) slashing damage.',
        isAttack: true,
        jb2aAssetId: 'claw'
      }
    ],
    traits: [{ name: 'Keen Sight', description: 'Advantage on Wisdom (Perception) checks that rely on sight.' }]
  },
  {
    id: 'poly_giant_spider',
    name: 'Giant Spider',
    cr: '1',
    crNum: 1,
    category: 'utility',
    sizeLabel: 'Large',
    tokenSize: 2,
    ac: 14,
    hp: 26,
    speed: 30,
    speedLabel: '30 ft., climb 30 ft.',
    avatarUrl: '/tokens/wildshape/giant_spider.jpg',
    tagline: 'Spider Climb walls & ceilings + ranged Web restraint.',
    attacksSummary: 'Bite (+5, 1d8+3 + 2d8 poison) • Web (Recharge 5–6)',
    stats: { str: 14, dex: 16, con: 12, int: 2, wis: 11, cha: 4 },
    actions: [
      {
        id: 'poly_spider_bite',
        name: 'Venomous Bite',
        hitBonus: '+5',
        damageFormula: '1d8 + 3',
        damageType: 'Piercing',
        range: '5 ft.',
        description: 'Melee Weapon Attack: +5 to hit, reach 5 ft. Hit: 7 (1d8 + 3) piercing + DC 11 CON save or 2d8 poison damage.',
        isAttack: true,
        jb2aAssetId: 'bite'
      },
      {
        id: 'poly_spider_web',
        name: 'Web (Recharge 5–6)',
        hitBonus: '+5',
        range: '30/60 ft.',
        description: 'Ranged Weapon Attack: +5 to hit, range 30/60 ft. Hit: Target is Restrained by webbing (DC 12 STR action to escape).',
        isAttack: true,
        jb2aAssetId: 'web'
      }
    ],
    traits: [{ name: 'Spider Climb', description: 'Can climb difficult surfaces, including upside down on ceilings, without an ability check.' }]
  }
];

export function getPolymorphFormById(id?: string | null): PolymorphForm | undefined {
  if (!id) return undefined;
  return POLYMORPH_FORMS.find((f) => f.id === id);
}

/**
 * Builds a complete Monster statblock object for `token.customMonsterData`
 * so the DM Token HUD & Action Bar immediately display the Polymorph beast's
 * exact HP, AC, stats, traits, and clickable attacks.
 */
export function buildPolymorphMonsterData(form: PolymorphForm) {
  return {
    monsterId: `polymorph_${form.id}`,
    name: form.name,
    size: form.sizeLabel,
    type: 'Beast (Polymorphed)',
    alignment: 'Unaligned',
    ac: form.ac,
    hp: form.hp,
    speed: form.speedLabel,
    str: form.stats.str,
    dex: form.stats.dex,
    con: form.stats.con,
    int: form.stats.int,
    wis: form.stats.wis,
    cha: form.stats.cha,
    challenge: `${form.cr}`,
    avatarUrl: form.avatarUrl,
    traits: form.traits || [],
    actions: form.actions.map((a) => ({
      name: a.name,
      description: a.description,
      hitBonus: a.hitBonus,
      damageFormula: a.damageFormula,
      damageType: a.damageType,
      range: a.range
    }))
  };
}

/**
 * Overlays a Polymorph beast form onto a player's `HudCharacterData` so their
 * PlayerHeroDock displays the beast's exact HP, AC, speed, attacks, and traits
 * (while hiding humanoid spells per 5e Polymorph rules).
 */
export function buildPolymorphHudOverlay(form: PolymorphForm, baseHud: any, token: any) {
  const curHp = token?.currentHp ?? token?.hp ?? form.hp;
  const maxHp = token?.maxHp ?? form.hp;
  const mappedAttacks = form.actions.map((a) => ({
    id: a.id,
    name: a.name,
    category: 'action' as const,
    hitBonus: a.hitBonus,
    damageFormula: a.damageFormula,
    damageType: a.damageType,
    range: a.range || '5 ft.',
    description: a.description,
    isAttack: a.isAttack !== false,
    jb2aAssetId: a.jb2aAssetId,
    source: `Polymorph (${form.name})`
  }));

  return {
    ...(baseHud || {}),
    id: baseHud?.id || token?.id || form.id,
    name: `${(token as any)?.polymorphOriginal?.name || baseHud?.name || 'Hero'} (${form.name})`,
    avatarUrl: form.avatarUrl,
    race: `${form.sizeLabel} Beast (Polymorphed)`,
    classLevel: `Polymorph • CR ${form.cr}`,
    ac: form.ac,
    currentHp: curHp,
    maxHp,
    tempHp: 0,
    speed: form.speedLabel,
    walkSpeedFt: form.speed,
    stats: form.stats,
    attacks: mappedAttacks.filter((a) => a.isAttack),
    actions: mappedAttacks,
    bonusActions: [],
    spells: [], // Per 5e Polymorph: cannot cast spells while polymorphed
    reactions: [],
    items: [],
    special: (form.traits || []).map((t, idx) => ({
      id: `poly_trait_${idx}`,
      name: t.name,
      category: 'special' as const,
      description: t.description,
      source: `Polymorph (${form.name})`
    })),
    traits: (form.traits || []).map((t) => ({ name: t.name, description: t.description })),
    spellSlots: {},
    resources: []
  };
}
