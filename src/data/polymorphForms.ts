// src/data/polymorphForms.ts
// Curated 5e Polymorph Beast Forms (Harmless Enemy Shutdowns + Combat Powerhouses)
// Used by PolymorphPickerModal in both DM View and Player View.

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
    stats: { str: 3, dex: 10, con: 10, int: 2, wis: 10, cha: 5 }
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
    stats: { str: 1, dex: 13, con: 8, int: 1, wis: 8, cha: 3 }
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
    stats: { str: 2, dex: 4, con: 12, int: 2, wis: 10, cha: 3 }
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
    stats: { str: 2, dex: 12, con: 8, int: 2, wis: 10, cha: 4 }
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
    stats: { str: 1, dex: 12, con: 8, int: 1, wis: 7, cha: 2 }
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
    stats: { str: 2, dex: 11, con: 9, int: 2, wis: 10, cha: 4 }
  },

  // =========================================================================
  // COMBAT POWERHOUSES (CR 4 – CR 8 — BEST FOR ALLIES / SELF)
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
    stats: { str: 25, dex: 10, con: 19, int: 2, wis: 12, cha: 9 }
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
    stats: { str: 23, dex: 14, con: 18, int: 7, wis: 12, cha: 7 }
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
    stats: { str: 24, dex: 9, con: 21, int: 3, wis: 11, cha: 6 }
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
    stats: { str: 23, dex: 11, con: 21, int: 1, wis: 10, cha: 5 }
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
    stats: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 }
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
    stats: { str: 18, dex: 14, con: 15, int: 3, wis: 12, cha: 8 }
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
    stats: { str: 19, dex: 14, con: 12, int: 1, wis: 10, cha: 3 }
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
    stats: { str: 19, dex: 10, con: 16, int: 2, wis: 13, cha: 7 }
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
    stats: { str: 16, dex: 17, con: 13, int: 8, wis: 14, cha: 10 }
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
    stats: { str: 14, dex: 16, con: 12, int: 2, wis: 11, cha: 4 }
  }
];
