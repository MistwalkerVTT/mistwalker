const fs = require('fs');
const path = require('path');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc } = require('firebase/firestore');
const { getAuth, signInAnonymously } = require('firebase/auth');

const NOW = Date.now();
const CAMPAIGN_ID = 'aboard-the-osmorton';
const CHAPTER_ID = 'chap-osmorton-main';
const MAP_URL = '/assets/maps/osmorton/osmorton_four_decks.jpg';
const OPENER_MAP_URL = '/assets/maps/osmorton/osmorton_opener.jpg';
const ISLAND_HANDOUT_URL = '/assets/maps/osmorton/lonely_island_handout.jpg';
const MAP_W = 4096;
const MAP_H = 2731;
const GRID_SIZE = 80; // ~110 ft length (~1760 px) / 5 ft = 22 sq => 80 px/sq (4x upscaled from Upscayl master)

const TOK = {
  kalinas: '/assets/tokens/osmorton/kalinas_drustran.jpg',
  daniella: '/assets/tokens/osmorton/daniella_drustran.jpg',
  alana: '/assets/tokens/osmorton/alana_mithraisel.jpg',
  farsi: '/assets/tokens/osmorton/farsi_stonecutter.jpg',
  thomas: '/assets/tokens/osmorton/thomas_regania.jpg',
  william: '/assets/tokens/osmorton/william_torrund.jpg',
  gunnar: '/assets/tokens/osmorton/gunnar_torrund.jpg',
  infectedSailor: '/assets/tokens/osmorton/infected_sailor.jpg',
  thomasMutated: '/assets/tokens/osmorton/thomas_mutated.jpg',
  daniellaMutated: '/assets/tokens/osmorton/daniella_mutated.jpg',
  gunnarMutated: '/assets/tokens/osmorton/gunnar_mutated.jpg',
  oilSurvivor: '/assets/tokens/osmorton/oil_survivor.jpg',
  rum: '/assets/tokens/osmorton/rum_polar_bear.jpg',
  persephone: '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  gadgmoid: '/assets/tokens/osmorton/detective_gadgmoid.jpg',
  ipax: '/assets/tokens/osmorton/ipax.jpg',
  wulken: '/assets/tokens/osmorton/wulken_haverstaad.jpg',
  infectedOoze: '/assets/tokens/osmorton/infected_blood_ooze.jpg',
  lesserOoze: '/assets/tokens/osmorton/lesser_infected_blood_ooze.jpg',
  sahuagin: '/assets/tokens/osmorton/sahuagin.jpg',
  sahuaginPriestess: '/assets/tokens/osmorton/sahuagin_priestess.jpg',
  spinedDevil: '/assets/tokens/osmorton/spined_devil.jpg',
};

// Helper: % to px
const pxX = (pct) => Math.round((pct / 100) * MAP_W);
const pxY = (pct) => Math.round((pct / 100) * MAP_H);

function makeWall(id, x1Pct, y1Pct, x2Pct, y2Pct, wallType = 'normal', doorState = undefined) {
  const x1 = pxX(x1Pct);
  const y1 = pxY(y1Pct);
  const x2 = pxX(x2Pct);
  const y2 = pxY(y2Pct);
  const wall = {
    id,
    p1: { x: x1, y: y1 },
    p2: { x: x2, y: y2 },
    points: [x1, y1, x2, y2],
    wallType,
    type: wallType,
    blocksLight: wallType !== 'window',
    blocksSight: wallType !== 'window',
    blocksMovement: true,
  };
  if (doorState) {
    wall.doorState = doorState;
    wall.isOpen = doorState === 'open';
  }
  return wall;
}

function makeZone(id, sceneId, roomNumber, roomName, xPct, yPct, wPct, hPct, color, boxedText, dmNotes, monsters = [], treasure = [], lightLevel = 'inherit', stagedTokens = [], stagedEffects = []) {
  return {
    id,
    type: 'room',
    campaignId: CAMPAIGN_ID,
    sceneId,
    roomNumber,
    roomName,
    label: `${roomNumber} - ${roomName}`,
    pdfSection: 'Aboard the Osmorton',
    color,
    lightLevel,
    boxedText,
    dmNotes,
    monsters,
    treasure,
    ...(stagedTokens.length > 0 ? { stagedTokens } : {}),
    ...(stagedEffects.length > 0 ? { stagedEffects } : {}),
    bounds: { x: xPct, y: yPct, width: wPct, height: hPct },
    polygonPoints: [
      xPct, yPct,
      xPct + wPct, yPct,
      xPct + wPct, yPct + hPct,
      xPct, yPct + hPct,
    ],
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeBadge(id, sceneId, label, xPct, yPct, icon, dmNotes, visibleToPlayers = true) {
  return {
    id,
    type: 'badge',
    campaignId: CAMPAIGN_ID,
    sceneId,
    label,
    roomName: label,
    icon,
    visibleToPlayers,
    bounds: { x: xPct, y: yPct, width: 4, height: 3 },
    boxedText: '',
    dmNotes,
    color: '#f59e0b',
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeHazard(id, sceneId, label, xPct, yPct, wPct, hPct, dmNotes) {
  return {
    id,
    type: 'hazard',
    isHazard: true,
    hazardType: 'deep_water',
    hazardSeverity: 'dangerous',
    damageFormula: '2d6 piercing',
    saveDc: 12,
    saveAbility: 'str',
    hazardCondition: 'restrained',
    bypassRules: { requiresFlight: true },
    campaignId: CAMPAIGN_ID,
    sceneId,
    label,
    roomName: label,
    visibleToPlayers: true,
    color: '#0284c7',
    bounds: { x: xPct, y: yPct, width: wPct, height: hPct },
    polygonPoints: [
      xPct, yPct,
      xPct + wPct, yPct,
      xPct + wPct, yPct + hPct,
      xPct, yPct + hPct,
    ],
    boxedText: 'Dark, churning ocean swells boil with thrashing dorsal fins and slicks of black oil right below the rails!',
    dmNotes,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeToken({ id, name, xPct, yPct, size = 1, category = 'ally', isPlayer = false, isMonster = false, hp = 20, maxHp = 20, ac = 12, avatarUrl = '', monsterId = undefined, characterId = undefined, ddbCharacterId = undefined, visionRadius = 60, hidden = false, speed = 30 }) {
  const tok = {
    id,
    name,
    category,
    isPlayer,
    isMonster,
    avatarUrl,
    url: avatarUrl,
    x: pxX(xPct),
    y: pxY(yPct),
    size,
    hp,
    maxHp,
    currentHp: hp,
    ac,
    speed,
    hidden,
    visionEnabled: !isMonster,
    visionRadius,
  };
  if (monsterId) tok.monsterId = monsterId;
  if (characterId) tok.characterId = characterId;
  if (ddbCharacterId) tok.ddbCharacterId = ddbCharacterId;
  return tok;
}

const makeRumToken = (actPrefix, xPct = 7.5, yPct = 68.5) =>
  makeToken({
    id: `tok_${actPrefix}_rum`,
    name: 'Rum ("Rumble")',
    xPct,
    yPct,
    size: 2,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 100,
    maxHp: 100,
    ac: 16,
    speed: 40,
    visionRadius: 60,
    avatarUrl: TOK.rum,
    characterId: 'fb_rum-coastal-crusher',
  });

const makeOsmortonPartyTokens = (actPrefix) => [
  makeRumToken(actPrefix, 7.5, 68.5),
  makeToken({
    id: `tok_${actPrefix}_bracken`,
    name: 'Bracken Merryweather',
    xPct: 12.5,
    yPct: 68.5,
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 51,
    maxHp: 51,
    ac: 17,
    speed: 30,
    visionRadius: 15,
    avatarUrl: 'https://www.dndbeyond.com/avatars/60403/1/1581111423-174297171.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    characterId: 'char_ddb_174297171',
    ddbCharacterId: '174297171',
  }),
  makeToken({
    id: `tok_${actPrefix}_persephone`,
    name: 'Persephone Marigold Dawnblossom',
    xPct: 12.5,
    yPct: 64.5,
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: 30,
    visionRadius: 60,
    avatarUrl: TOK.persephone,
    characterId: 'char_osmorton_persephone',
  }),
  makeToken({
    id: `tok_${actPrefix}_gadgmoid`,
    name: 'Detective Gadgmoid',
    xPct: 12.5,
    yPct: 72.5,
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: 30,
    visionRadius: 60,
    avatarUrl: TOK.gadgmoid,
    characterId: 'char_osmorton_gadgmoid',
  }),
  makeToken({
    id: `tok_${actPrefix}_ipax`,
    name: 'IPax',
    xPct: 15.5,
    yPct: 66.5,
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 55,
    maxHp: 55,
    ac: 15,
    speed: 30,
    visionRadius: 60,
    avatarUrl: TOK.ipax,
    characterId: 'char_osmorton_ipax',
  }),
  makeToken({
    id: `tok_${actPrefix}_wulken`,
    name: 'Wulken Haverstaad',
    xPct: 15.5,
    yPct: 70.5,
    size: 1,
    category: 'character',
    isPlayer: true,
    isMonster: false,
    hp: 75,
    maxHp: 75,
    ac: 18,
    speed: 30,
    visionRadius: 60,
    avatarUrl: TOK.wulken,
    characterId: 'char_osmorton_wulken',
  }),
];

// ---------------------------------------------------------------------------
// 1. CUSTOM MONSTERS (PDF pp. 14-15)
// ---------------------------------------------------------------------------
const CUSTOM_MONSTERS = [
  {
    monsterId: 'osmorton-lesser-infected-blood-ooze',
    name: 'Lesser Infected Blood Ooze',
    size: 'Small',
    type: 'Ooze',
    alignment: 'Unaligned',
    ac: 11,
    hp: 22,
    hpFormula: '(5d6 + 5)',
    speed: '20 ft., climb 20 ft.',
    str: 8,
    dex: 12,
    con: 13,
    int: 1,
    wis: 6,
    cha: 1,
    damageResistances: 'acid, cold, lightning, slashing',
    conditionImmunities: 'blinded, charmed, deafened, exhaustion, frightened, prone',
    senses: 'passive Perception 8',
    languages: '—',
    challenge: '1 (200 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.lesserOoze,
    traits: [
      {
        name: 'Amorphous',
        description: 'The pudding can move through a space as narrow as 1 inch wide without squeezing.',
      },
      {
        name: 'Infectious Form',
        description: 'The ooze is composed of a disgusting mass of infected blood. A creature that touches the ooze or hits it with a melee attack while within 5 feet of it must succeed on a DC 10 Constitution saving throw or become afflicted by vile blood for 1 minute. An afflicted creature takes additional damage from the ooze\'s pseudopod attack (included in the attack).',
      },
      {
        name: 'Spider Climb',
        description: 'The pudding can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.',
      },
    ],
    actions: [
      {
        name: 'Pseudopod',
        type: 'attack',
        attackBonus: 3,
        reachRange: 'reach 5 ft., one target',
        damage: '4 (1d6 + 1) bludgeoning + 3 (1d6) necrotic (or 10 [3d6] necrotic if afflicted by vile blood)',
        description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) bludgeoning damage plus 3 (1d6) necrotic damage, or 10 (3d6) necrotic damage if the target is afflicted by vile blood.',
      },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    monsterId: 'osmorton-infected-blood-ooze',
    name: 'Infected Blood Ooze',
    size: 'Small',
    type: 'Ooze',
    alignment: 'Unaligned',
    ac: 12,
    hp: 45,
    hpFormula: '(10d6 + 10)',
    speed: '20 ft., climb 20 ft.',
    str: 12,
    dex: 15,
    con: 13,
    int: 1,
    wis: 6,
    cha: 1,
    damageResistances: 'acid, cold, lightning, slashing',
    conditionImmunities: 'blinded, charmed, deafened, exhaustion, frightened, prone',
    senses: 'passive Perception 8',
    languages: '—',
    challenge: '2 (450 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.infectedOoze,
    traits: [
      {
        name: 'Amorphous',
        description: 'The pudding can move through a space as narrow as 1 inch wide without squeezing.',
      },
      {
        name: 'Infectious Form',
        description: 'The ooze is composed of a disgusting mass of infected blood. A creature that touches the ooze or hits it with a melee attack while within 5 feet of it must succeed on a DC 12 Constitution saving throw or become afflicted by vile blood for 1 minute. An afflicted creature takes additional damage from the ooze\'s pseudopod attack (included in the attack).',
      },
      {
        name: 'Spider Climb',
        description: 'The pudding can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.',
      },
    ],
    actions: [
      {
        name: 'Pseudopod',
        type: 'attack',
        attackBonus: 4,
        reachRange: 'reach 5 ft., one target',
        damage: '9 (2d6 + 2) bludgeoning + 3 (1d6) necrotic (or 10 [3d6] necrotic if afflicted by vile blood)',
        description: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 9 (2d6 + 2) bludgeoning damage plus 3 (1d6) necrotic damage, or 10 (3d6) necrotic damage if the target is afflicted by vile blood.',
      },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    monsterId: 'osmorton-infected-sailor',
    name: 'Infected Sailor',
    size: 'Medium',
    type: 'Humanoid',
    alignment: 'Chaotic Evil',
    ac: 14,
    acNotes: '(studded leather)',
    hp: 44,
    hpFormula: '(8d8 + 8)',
    speed: '30 ft.',
    str: 12,
    dex: 14,
    con: 13,
    int: 12,
    wis: 14,
    cha: 6,
    conditionImmunities: 'charmed, frightened, poisoned',
    senses: 'passive Perception 12',
    languages: 'any two languages',
    challenge: '2 (450 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.infectedSailor,
    traits: [
      {
        name: 'Volatile Death',
        description: 'When the sailor dies, it explodes in a wave of blood. Each creature within 5 feet of the sailor must succeed on a DC 12 Dexterity saving throw or take 5 (1d10) necrotic damage.',
      },
    ],
    actions: [
      {
        name: 'Multiattack',
        type: 'multiattack',
        description: 'The sailor makes two attacks with its infected blade.',
      },
      {
        name: 'Infected Blade',
        type: 'attack',
        attackBonus: 4,
        reachRange: 'reach 5 ft., one target',
        damage: '5 (1d6 + 2) slashing + 7 (2d6) necrotic',
        description: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) slashing damage plus 7 (2d6) necrotic damage.',
      },
      {
        name: 'Infectious Vomit',
        type: 'special',
        reachRange: '5-ft wide, 20-ft long line',
        damage: '14 (4d6) necrotic (DC 12 Dex save)',
        description: 'The sailor vomits a spray of blackened blood in a 5-foot wide, 20-foot long line. Each creature in the area must succeed on a DC 12 Dexterity saving throw or take 14 (4d6) necrotic damage.',
      },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    monsterId: 'osmorton-sahuagin',
    name: 'Sahuagin (Oil-Splashed)',
    size: 'Medium',
    type: 'Humanoid (sahuagin)',
    alignment: 'Lawful Evil',
    ac: 12,
    acNotes: '(natural armor)',
    hp: 22,
    hpFormula: '(4d8 + 4)',
    speed: '30 ft., swim 40 ft.',
    str: 13,
    dex: 11,
    con: 12,
    int: 12,
    wis: 13,
    cha: 9,
    skills: 'Perception +5',
    senses: 'darkvision 120 ft., passive Perception 15',
    languages: 'Sahuagin',
    challenge: '1/2 (100 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.sahuagin,
    traits: [
      { name: 'Blood Frenzy', description: 'The sahuagin has advantage on melee attack rolls against any creature that doesn\'t have all its hit points.' },
      { name: 'Limited Amphibiousness', description: 'The sahuagin can breathe air and water, but it needs to be submerged at least once every 4 hours to avoid suffocating.' },
      { name: 'Shark Telepathy', description: 'The sahuagin can magically command any shark within 120 feet of it, using a limited telepathy.' },
    ],
    actions: [
      { name: 'Multiattack', type: 'multiattack', description: 'The sahuagin makes two melee attacks: one with its bite and one with its claws or spear.' },
      { name: 'Bite', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) piercing', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) piercing damage.' },
      { name: 'Spear', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft. or range 20/60 ft.', damage: '4 (1d6 + 1) piercing (5 [1d8 + 1] two-handed)', description: 'Melee or Ranged Weapon Attack: +3 to hit, reach 5 ft. or range 20/60 ft., one target. Hit: 4 (1d6 + 1) piercing damage, or 5 (1d8 + 1) piercing damage if used with two hands.' },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    monsterId: 'osmorton-sahuagin-priestess',
    name: 'Sahuagin Priestess (Osmorton)',
    size: 'Medium',
    type: 'Humanoid (sahuagin)',
    alignment: 'Lawful Evil',
    ac: 12,
    acNotes: '(natural armor)',
    hp: 33,
    hpFormula: '(6d8 + 6)',
    speed: '30 ft., swim 40 ft.',
    str: 13,
    dex: 11,
    con: 12,
    int: 12,
    wis: 14,
    cha: 13,
    skills: 'Perception +6, Religion +3',
    senses: 'darkvision 120 ft., passive Perception 16',
    languages: 'Sahuagin',
    challenge: '2 (450 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.sahuaginPriestess,
    traits: [
      { name: 'Blood Frenzy', description: 'The sahuagin has advantage on melee attack rolls against any creature that doesn\'t have all its hit points.' },
      { name: 'Spellcasting (6th-level Cleric, DC 12, +4)', description: 'Cantrips: guidance, thaumaturgy. 1st (4 slots): bless, detect magic, guiding bolt. 2nd (3 slots): hold person, spiritual weapon. 3rd (3 slots): mass healing word, tongues.' },
    ],
    actions: [
      { name: 'Multiattack', type: 'multiattack', description: 'The sahuagin makes two melee attacks: one with its bite and one with its claws.' },
      { name: 'Bite', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) piercing', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) piercing damage.' },
      { name: 'Claws', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) slashing', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) slashing damage.' },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    monsterId: 'osmorton-spined-devil',
    name: 'Spined Devil (Parasite Fiend)',
    size: 'Small',
    type: 'Fiend (devil)',
    alignment: 'Lawful Evil',
    ac: 13,
    acNotes: '(natural armor)',
    hp: 22,
    hpFormula: '(5d6 + 5)',
    speed: '20 ft., fly 40 ft.',
    str: 10,
    dex: 15,
    con: 12,
    int: 11,
    wis: 14,
    cha: 8,
    damageResistances: 'cold; bludgeoning, piercing, and slashing from nonmagical attacks that aren\'t silvered',
    damageImmunities: 'fire, poison',
    conditionImmunities: 'poisoned',
    senses: 'darkvision 120 ft., passive Perception 12',
    languages: 'Infernal, telepathy 120 ft.',
    challenge: '2 (450 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.spinedDevil,
    traits: [
      { name: 'Devil\'s Sight', description: 'Magical darkness doesn\'t impede the devil\'s darkvision.' },
      { name: 'Flyby', description: 'The devil doesn\'t provoke an opportunity attack when it flies out of an enemy\'s reach.' },
      { name: 'Limited Spines', description: 'The devil has twelve tail spines. Used spines regrow by the time the devil finishes a long rest.' },
    ],
    actions: [
      { name: 'Multiattack', type: 'multiattack', description: 'The devil makes two attacks: one with its bite and one with its fork, or it makes two attacks with its tail spines.' },
      { name: 'Bite', type: 'attack', attackBonus: 2, reachRange: 'reach 5 ft.', damage: '5 (2d4) slashing', description: 'Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 5 (2d4) slashing damage.' },
      { name: 'Fork', type: 'attack', attackBonus: 2, reachRange: 'reach 5 ft.', damage: '3 (1d6) piercing', description: 'Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 3 (1d6) piercing damage.' },
      { name: 'Tail Spine', type: 'attack', attackBonus: 4, reachRange: 'range 20/80 ft.', damage: '4 (1d4 + 2) piercing + 3 (1d6) fire', description: 'Ranged Weapon Attack: +4 to hit, range 20/80 ft., one target. Hit: 4 (1d4 + 2) piercing damage plus 3 (1d6) fire damage.' },
    ],
    source: 'Aboard the Osmorton',
    isCustom: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// ---------------------------------------------------------------------------
// 1B. CREW ALLIES COMPENDIUM (7 Crew NPCs in Firestore `allies` collection)
// ---------------------------------------------------------------------------
const CREW_ALLIES = [
  {
    allyId: 'osmorton-ally-kalinas',
    name: 'Capt. Kalinas Drustran',
    size: 'Medium',
    type: 'Humanoid (aasimar)',
    summonSource: 'Aboard the Osmorton — Captain',
    alignment: 'Lawful Good',
    ac: 15,
    acNotes: '(studded leather)',
    hp: 58,
    hpFormula: '(9d8 + 18)',
    speed: '30 ft.',
    initiativeBonus: 3,
    str: 14, dex: 16, con: 14, int: 12, wis: 13, cha: 16,
    skills: 'Athletics +4, Perception +3, Persuasion +5',
    damageResistances: 'necrotic, radiant',
    senses: 'darkvision 60 ft., passive Perception 13',
    languages: 'Common, Celestial',
    challenge: '3 (700 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.kalinas,
    category: 'ally',
    traits: [
      { name: 'Steady Leader', description: 'Captain of The Osmorton. Innocent—stayed at the helm avoiding shallow reefs. Runs bluffs in Acts IV–V to expose the infected.' },
    ],
    actions: [
      { name: 'Multiattack', type: 'multiattack', description: 'Kalinas makes two rapier attacks.' },
      { name: 'Rapier', type: 'attack', attackBonus: 5, reachRange: 'reach 5 ft.', damage: '7 (1d8 + 3) piercing', description: 'Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) piercing damage.' },
      { name: 'Light Crossbow', type: 'attack', attackBonus: 5, reachRange: 'range 80/320 ft.', damage: '7 (1d8 + 3) piercing', description: 'Ranged Weapon Attack: +5 to hit, range 80/320 ft., one target. Hit: 7 (1d8 + 3) piercing damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-daniella',
    name: 'Daniella Drustran',
    size: 'Medium',
    type: 'Humanoid (human)',
    summonSource: 'Aboard the Osmorton — Quartermaster',
    alignment: 'Neutral Good (Infected: Chaotic Evil)',
    ac: 14,
    acNotes: '(studded leather)',
    hp: 44,
    hpFormula: '(8d8 + 8)',
    speed: '30 ft.',
    initiativeBonus: 2,
    str: 12, dex: 14, con: 13, int: 16, wis: 14, cha: 14,
    skills: 'Deception +4, Insight +4, Investigation +5',
    senses: 'passive Perception 12',
    languages: 'Common',
    challenge: '2 (450 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.daniella,
    category: 'ally',
    traits: [
      { name: 'DM Secret — Infected', description: 'Infected after diving into black oil on Day 2 morning. Uses Infected Sailor statblock once exposed (DC 16 Insight catches her liquor-cabinet lie).' },
    ],
    actions: [
      { name: 'Light Crossbow', type: 'attack', attackBonus: 4, reachRange: 'range 80/320 ft.', damage: '6 (1d8 + 2) piercing', description: 'Ranged Weapon Attack: +4 to hit, range 80/320 ft., one target. Hit: 6 (1d8 + 2) piercing damage.' },
      { name: 'Dagger', type: 'attack', attackBonus: 4, reachRange: 'reach 5 ft.', damage: '4 (1d4 + 2) piercing', description: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) piercing damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-alana',
    name: 'Alana Mithraisel',
    size: 'Medium',
    type: 'Humanoid (elf)',
    summonSource: 'Aboard the Osmorton — Navigator',
    alignment: 'Chaotic Good',
    ac: 13,
    acNotes: '(leather armor)',
    hp: 22,
    hpFormula: '(4d8 + 4)',
    speed: '30 ft.',
    initiativeBonus: 2,
    str: 10, dex: 14, con: 12, int: 13, wis: 14, cha: 11,
    skills: 'Nature +3, Perception +6, Survival +4',
    senses: 'darkvision 60 ft., passive Perception 16',
    languages: 'Common, Elvish',
    challenge: '1/2 (100 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.alana,
    category: 'ally',
    traits: [
      { name: 'Keen Lookout', description: 'Innocent. Rehearsing a nervous speech to tell Kalinas she wants a job closer to home (Secret Note #6 red herring).' },
    ],
    actions: [
      { name: 'Shortsword', type: 'attack', attackBonus: 4, reachRange: 'reach 5 ft.', damage: '5 (1d6 + 2) piercing', description: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage.' },
      { name: 'Shortbow', type: 'attack', attackBonus: 4, reachRange: 'range 80/320 ft.', damage: '5 (1d6 + 2) piercing', description: 'Ranged Weapon Attack: +4 to hit, range 80/320 ft., one target. Hit: 5 (1d6 + 2) piercing damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-farsi',
    name: 'Farsi Stonecutter',
    size: 'Medium',
    type: 'Humanoid (dwarf)',
    summonSource: 'Aboard the Osmorton — Ship\'s Chef',
    alignment: 'True Neutral',
    ac: 12,
    hp: 24,
    hpFormula: '(3d8 + 9)',
    speed: '25 ft.',
    initiativeBonus: 0,
    str: 14, dex: 10, con: 16, int: 10, wis: 12, cha: 8,
    damageResistances: 'poison',
    senses: 'darkvision 60 ft., passive Perception 11',
    languages: 'Common, Dwarvish',
    challenge: '1/2 (100 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.farsi,
    category: 'ally',
    traits: [
      { name: 'Stout Cook', description: 'Innocent. Ancient, gruff dwarf who speaks in grunts; actively cooking in the galley for hours (Secret Note #3 alibi).' },
    ],
    actions: [
      { name: 'Cleaver (Handaxe)', type: 'attack', attackBonus: 4, reachRange: 'reach 5 ft.', damage: '5 (1d6 + 2) slashing', description: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) slashing damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-thomas',
    name: 'Thomas Regania',
    size: 'Medium',
    type: 'Humanoid (human)',
    summonSource: 'Aboard the Osmorton — Ship\'s Surgeon',
    alignment: 'Neutral Good (Infected: Chaotic Evil)',
    ac: 11,
    hp: 22,
    hpFormula: '(4d8 + 4)',
    speed: '30 ft.',
    initiativeBonus: 1,
    str: 10, dex: 12, con: 12, int: 14, wis: 15, cha: 12,
    skills: 'Medicine +6, Insight +4',
    senses: 'passive Perception 12',
    languages: 'Common',
    challenge: '1/2 (100 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.thomas,
    category: 'ally',
    traits: [
      { name: 'DM Secret — Infected', description: 'Bitten on Day 2 morning. Fears fire (DC 14 Insight catches his headache lie). Transforms into Infected Sailor (44 HP) in Act III.' },
    ],
    actions: [
      { name: 'Surgical Knife', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) piercing', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) piercing damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-william',
    name: 'William Torrund',
    size: 'Medium',
    type: 'Humanoid (human)',
    summonSource: 'Aboard the Osmorton — Deckhand (Twin)',
    alignment: 'Chaotic Good',
    ac: 12,
    hp: 16,
    hpFormula: '(3d8 + 3)',
    speed: '30 ft.',
    initiativeBonus: 2,
    str: 12, dex: 14, con: 12, int: 10, wis: 10, cha: 11,
    skills: 'Acrobatics +4, Athletics +3',
    senses: 'passive Perception 10',
    languages: 'Common',
    challenge: '1/4 (50 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.william,
    category: 'ally',
    traits: [
      { name: 'Loyal Twin', description: 'Innocent. 16-year-old crass deckhand; kicks Gunnar out of their cabin a few days a week to write privately in his journal (Secret Note #6 red herring).' },
    ],
    actions: [
      { name: 'Belaying Pin (Club)', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) bludgeoning', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) bludgeoning damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    allyId: 'osmorton-ally-gunnar',
    name: 'Gunnar Torrund',
    size: 'Medium',
    type: 'Humanoid (human)',
    summonSource: 'Aboard the Osmorton — Deckhand (Twin)',
    alignment: 'Chaotic Good (Infected: Chaotic Evil)',
    ac: 12,
    hp: 16,
    hpFormula: '(3d8 + 3)',
    speed: '30 ft.',
    initiativeBonus: 2,
    str: 12, dex: 14, con: 12, int: 10, wis: 10, cha: 11,
    skills: 'Acrobatics +4, Athletics +3',
    senses: 'passive Perception 10',
    languages: 'Common',
    challenge: '1/4 (50 XP)',
    proficiencyBonus: 2,
    avatarUrl: TOK.gunnar,
    category: 'ally',
    traits: [
      { name: 'DM Secret — Infected', description: 'Ambushed and bitten by Thomas in Fore Hold (H3). Detained in Holding Cell (L4) after Act III; uses Infected Sailor statblock in Act V.' },
    ],
    actions: [
      { name: 'Belaying Pin (Club)', type: 'attack', attackBonus: 3, reachRange: 'reach 5 ft.', damage: '3 (1d4 + 1) bludgeoning', description: 'Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) bludgeoning damage.' },
    ],
    source: 'Aboard the Osmorton',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// ---------------------------------------------------------------------------
// 2. HANDOUTS (Crew Roster + Secret Notes #1-#6 from PDF pp. 12-13)
// ---------------------------------------------------------------------------
const HANDOUTS = [
  {
    id: 'osmorton_handout_crew_roster',
    title: 'Crew of The Osmorton',
    subtitle: 'Passenger Reference Roster',
    category: 'lore',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_crew_roster.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'Aboard the trade vessel The Osmorton — 5-day voyage to the city of Tergaron.',
      '',
      '• Kalinas Drustran — Captain (Aasimar)',
      '• Daniella Drustran — Quartermaster (Human)',
      '• Alana Mithraisel — Navigator (Elf)',
      '• Farsi Stonecutter — Chef (Dwarf)',
      '• Thomas Regania — Surgeon (Human)',
      '• William Torrund — Deckhand (Human, twin brother)',
      '• Gunnar Torrund — Deckhand (Human, twin brother)',
    ].join('\n'),
    signature: '— Manifest of The Osmorton',
    sealText: 'OSM',
    isSharedWithParty: true,
    dmSecretNotes: 'Give this to players after Crew Introductions so they don\'t have to scramble for NPC names.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_1',
    title: 'Secret Note #1 — Confidential',
    subtitle: 'Private Observation (Do Not Show Other Players)',
    category: 'secret',
    themeStyle: 'dark_obsidian',
    imageUrl: '/assets/handouts/osmorton/handout_secret_1_infected.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'You are INFECTED by a neural parasite. It has corrupted your thoughts and now you wish to spread the infection and avoid detection at all costs.',
      '',
      'You can spread this parasite via a bite or blood-on-blood contact, but it takes about a minute for infection to set in. Your mind will be sacrificed should you become discovered as survival instincts take over, but until then you act completely normal except for these items:',
      '• You are afraid of fire',
      '• You have blackened blood',
      '• You only eat meat',
      '',
      'If you "share your secret with a player", you infect them. You may ONLY do this if you are alone with them; otherwise the parasite will prevent this dangerous action as it could lead to detection, which is to be avoided above all else.',
      '',
      'The other infected members of the crew are Thomas, Daniella, and Gunnar. Message your DM if you have additional questions!',
    ].join('\n'),
    sealText: 'INF',
    isSharedWithParty: false,
    dmSecretNotes: 'INFECTED PLAYER CARD! Always include this note. Assign either to the player closest to the exploding head / strongest roleplayer, or deal face-down randomly.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_2',
    title: 'Secret Note #2 — Confidential',
    subtitle: 'Private Observation (Do Not Share Out of Character)',
    category: 'secret',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_secret_2_meal.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'You noticed Thomas looking down at the potatoes on his tray with an offended, disgusted look when he turned around earlier. This is strange given he shoveled down an extra helping of them last night! Maybe that incident has him more disturbed than he is letting on!',
      '',
      'And now that you think about it… you lost track of most members of the crew after the incident on deck. The only person you know couldn\'t have been involved is Captain Drustran, who you know was on the main deck the entire time!',
    ].join('\n'),
    sealText: '#2',
    isSharedWithParty: false,
    dmSecretNotes: 'TRUE CLUE: Thomas is infected (eats only meat now). Captain Kalinas Drustran is genuinely innocent and stayed on deck the whole time.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_3',
    title: 'Secret Note #3 — Confidential',
    subtitle: 'Private Observation (Do Not Share Out of Character)',
    category: 'secret',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_secret_3_bandage.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'You noticed that the blood around Thomas\'s cheek was discolored. It reminds you of that strange oil that was covering the survivor and Daniella. He cleaned it up pretty quickly and you are quite sure no one else saw it. Maybe that wound is worse than he is letting on!',
      '',
      'You also don\'t recall seeing Gunnar for a long time. You know that with the meal Farsi has prepared, the dwarven cook would have had to have been actively cooking and readying ingredients for hours, so it seems unlikely he would have had time to slip away.',
    ].join('\n'),
    sealText: '#3',
    isSharedWithParty: false,
    dmSecretNotes: 'TRUE CLUE: Thomas has blackened blood (infected). Farsi Stonecutter is innocent and was busy in the galley.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_4',
    title: 'Secret Note #4 — Confidential',
    subtitle: 'Private Observation (Do Not Share Out of Character)',
    category: 'secret',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_secret_4_locked_door.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'Thinking back on the incident on the deck, you are pretty sure everyone disappeared for some period of time except Captain Drustran. He was on the deck the entire time for sure. He has been vigilant about manning the wheel of the ship. You remember hearing him talk about some shallow patches and reefs that he makes sure to avoid!',
      '',
      'You do also note that when you tried to get down to the kitchen in the middle of the night for a drink, the door to the lower deck was locked. Seems strange to keep guests locked up on the top deck and unable to access food and drink. Also, none of you were up on deck when the man was spotted in the water… are they in on something together, or is that just paranoia?',
    ].join('\n'),
    sealText: '#4',
    isSharedWithParty: false,
    dmSecretNotes: 'RED HERRING TRUTH: Captain Drustran is genuinely concerned about shallow reefs. The crew locks the Lower Deck door at night to prevent cargo theft after losing a high-value asset a few years ago.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_5',
    title: 'Secret Note #5 — Confidential',
    subtitle: 'Private Observation (Do Not Share Out of Character)',
    category: 'secret',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_secret_5_cabinet.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'While walking through the ship not long after the incident, you saw Thomas swaying back and forth down one of the hallways. It almost looked as if he was going to pass out, but he also gave a very strange glare at one of the lanterns used to light the hall as if he were angry at it. Perhaps he has a headache and is sensitive to the bright lights?',
      '',
      'You also noticed Daniella shifting around in the alcohol cabinet. She gave you a suspicious look when she spotted you, closed the cabinet, and walked away. She didn\'t have anything to drink last night… perhaps she has a drinking problem?',
    ].join('\n'),
    sealText: '#5',
    isSharedWithParty: false,
    dcCheck: {
      skill: 'Wisdom (Insight)',
      dc: 16,
      onSuccess: 'DC 16 Insight reveals Daniella is lying about the alcohol cabinet (she was poisoning bottles). DC 14 Insight reveals Thomas is lying about light sensitivity (he fears fire).',
    },
    dmSecretNotes: 'DOUBLE TRUE CLUE! Thomas fears fire (lantern) — if asked, lies about headache/herbs (DC 14 Insight spots lie). Daniella was poisoning the alcohol cabinet — if asked, claims she needed a drink to calm her nerves (DC 16 Insight spots lie).',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_secret_6',
    title: 'Secret Note #6 — Confidential',
    subtitle: 'Private Observation (Do Not Share Out of Character)',
    category: 'secret',
    themeStyle: 'parchment',
    imageUrl: '/assets/handouts/osmorton/handout_secret_6_journal.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    content: [
      'Gunnar and William have been almost attached at the hip since you got aboard the ship, so how is it that so much time passed before William noticed his twin was missing? Could William be the reason his brother is missing and that\'s why no one else noticed for so long?',
      '',
      'You also overheard Alana speaking to herself earlier. It sounded as if she was repeating something over and over again, but you couldn\'t tell exactly what she was saying. You certainly overheard the captain\'s name during the spiel. She also seemed to be quite nervous when she was doing this, fidgeting her fingers and breathing heavily.',
    ].join('\n'),
    sealText: '#6',
    isSharedWithParty: false,
    dmSecretNotes: 'RED HERRING TRUTH: William kicks Gunnar out of their cabin a few days a week so he can write privately in his journal (he was writing about the morning\'s horror). Alana was rehearsing how to tell Captain Drustran she received a job offer on another ship closer to home (she will tell the party in private if asked).',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_ship_rules',
    title: 'Captain Drustan\'s Emergency Ship Rules',
    subtitle: 'Posted by Order of Captain Kalinas Drustran — Effective Immediately',
    category: 'lore',
    themeStyle: 'royal_decree',
    imageUrl: '/assets/handouts/osmorton/handout_ship_rules.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act III — Thomas Exposed: Parasitic Combat (Day 2 Afternoon)',
    content: [
      'BY ORDER OF CAPTAIN KALINAS DRUSTRAN:',
      'Until we make port in Tergaron, every soul aboard The Osmorton shall obey these four rules without exception:',
      '',
      '1. NEVER travel in a group smaller than FOUR.',
      '2. REPORT any suspicious behavior you notice to everyone at dinner.',
      '3. STAY ARMED at all times.',
      '4. The entire crew and passengers will BUNK TOGETHER and sleep in TWO SHIFTS.',
    ].join('\n'),
    signature: '— Capt. Kalinas Drustran',
    sealText: 'LAW',
    isSharedWithParty: false,
    dmSecretNotes: '[VTT WOW CUE] Click "Present to Party" right after Thomas dies and Gunnar is locked in L4! Watching players obey—or suspiciously break—these 4 rules cranks up the paranoia.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_lonely_island',
    title: 'The Uncharted Lonely Island',
    subtitle: 'Spotted Off the Bow — Day 3 Afternoon',
    category: 'map',
    themeStyle: 'parchment',
    imageUrl: ISLAND_HANDOUT_URL,
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act V — Poison Reveal & Drustan\'s Last Stand (Days 3–4 Climax)',
    content: 'A bleak, jagged spire of rock rising out of the cold ocean mist—so small and barren it does not appear on Alana\'s sea charts. Captain Drustran proposes giving the infected a rowboat and supplies to wait here until healers can return from Tergaron.',
    signature: '— Lookout Sighting, Day 3',
    sealText: 'ISL',
    isSharedWithParty: false,
    dmSecretNotes: '[VTT WOW CUE] Click "Present to Party" on Day 3 afternoon when Kalinas pitches his marooning plan. Remember: this is Kalinas\'s secret test! Watch Daniella aggressively pile blame on others.',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'osmorton_handout_dm_cheat_card',
    title: 'DM Cheat Card — Paranoia, DCs & VTT Tool Cues',
    subtitle: 'DM ONLY (DO NOT SHARE WITH PLAYERS)',
    category: 'secret',
    themeStyle: 'dark_obsidian',
    imageUrl: '/assets/handouts/osmorton/handout_dm_cheat_card.jpg',
    campaignId: CAMPAIGN_ID,
    chapterId: CHAPTER_ID,
    sceneTitle: 'Act 0 — Cinematic Opener: The Osmorton at Sea',
    content: [
      '=== INFECTED ROSTER (DEFAULT) ===',
      '• INFECTED: Daniella (swam in oil), Thomas (bitten), Gunnar (bitten by Thomas in H3), + 1 SECRET PC (Secret Note #1).',
      '• INNOCENT: Kalinas (at helm), Alana (rehearsing resignation), Farsi (cooking in galley), William (writing in journal).',
      '',
      '=== 4 NEURAL PARASITE TRAITS ===',
      '1. Blackened blood | 2. Eats ONLY meat | 3. Deep fear of fire | 4. Spreads via bite or blood-on-blood (~1 min).',
      '',
      '=== KEY DCs & STATS ===',
      '• AC 17: One-shot attack on fleeing 3-inch neural parasite (Act I).',
      '• DC 13 Int: Recall seeing Gunnar on deck 1 hour ago (Act II).',
      '• DC 14 Wisdom (Insight): Catch Thomas lying about lantern glare (he fears fire).',
      '• DC 16 Wisdom (Insight): Catch Daniella lying about liquor cabinet (she poisoned bottles).',
      '• DC 12 Dex: Infected Sailor Volatile Death (1d10 necrotic, 5 ft) & Infectious Vomit (4d6 necrotic, 20-ft line).',
      '• DC 10 Con: Lesser Blood Ooze Infectious Form (vile blood 1 min -> 3d6 necrotic).',
      '',
      '=== MISTWALKER VTT WOW CUES ===',
      '• Audio Jukebox: Calm Sea (Act 0–I) -> Eerie Drone (Act II–III) -> Rainstorm Combat (Act IV) -> Fog Tension (Act V).',
      '• TTS Voices: Male NPC (Kalinas) | Female NPC (Daniella) | Wizard (Thomas) | Fiend/Dark Entity (horror reveals).',
      '• Act I: Unhide "Survivor" (Eye icon) when hoisted onto M2.',
      '• Act II: Individual Vision is ON (players only see their own deck!). Privately target Secret Notes #1–#6. Unlock Hold Door (L) when crew opens it, then unhide "Gunnar" in H3.',
      '• Act III: Roll Initiative in Combat Tracker -> Present "Ship Rules" handout after combat -> lock L4 Holding Cell.',
      '• Act IV: Rain + Dim Lighting + Port/Starboard Shark Hazard Zones are live on M2!',
      '• Act V: Present "Lonely Island" handout -> trigger Final Battle -> unhide Ooze 1–2 if fight is too easy.',
    ].join('\n'),
    sealText: 'DM',
    isSharedWithParty: false,
    dmSecretNotes: 'Keep this card open for yourself—NEVER click Share/Present to Party!',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// ---------------------------------------------------------------------------
// 3. WALLS & DOORS (Shared across all 3 scenes on the 4-deck map)
// ---------------------------------------------------------------------------
const SHIP_WALLS = [
  // --- HOLD (Top-Left: x 2..47%, y 19.5..43.5%) ---
  // Outer hull polygon hugging stern taper & bow curve
  makeWall('w_hold_stern_top', 2.4, 22.5, 4.2, 20.5),
  makeWall('w_hold_top', 4.2, 20.5, 34.5, 20.2),
  makeWall('w_hold_bow_top', 34.5, 20.2, 46.8, 31.5),
  makeWall('w_hold_bow_bot', 46.8, 31.5, 34.5, 42.8),
  makeWall('w_hold_bot', 34.5, 42.8, 4.2, 42.2),
  makeWall('w_hold_stern_bot', 4.2, 42.2, 2.4, 40.2),
  makeWall('w_hold_stern', 2.4, 40.2, 2.4, 22.5),
  // Aft Hold Bulkhead + Locked Door
  makeWall('w_hold_bh1_top', 14.1, 20.4, 14.1, 29.0),
  makeWall('w_hold_bh1_door', 14.1, 29.0, 14.1, 33.8, 'door', 'locked'),
  makeWall('w_hold_bh1_bot', 14.1, 33.8, 14.1, 42.5),
  // Fore Hold Bulkhead + Closed Door
  makeWall('w_hold_bh2_top', 33.8, 20.3, 33.8, 29.0),
  makeWall('w_hold_bh2_door', 33.8, 29.0, 33.8, 33.8, 'door', 'closed'),
  makeWall('w_hold_bh2_bot', 33.8, 33.8, 33.8, 42.7),

  // --- LOWER DECK (Top-Right: x 52..96%, y 18.5..47%) ---
  makeWall('w_low_top', 58.0, 18.8, 84.5, 19.5),
  makeWall('w_low_stern_top', 52.3, 24.0, 58.0, 18.8),
  makeWall('w_low_stern', 52.3, 24.0, 52.3, 41.5),
  makeWall('w_low_stern_bot', 52.3, 41.5, 58.0, 46.5),
  makeWall('w_low_bot', 58.0, 46.5, 84.5, 46.0),
  makeWall('w_low_bow_top', 84.5, 19.5, 95.8, 32.8),
  makeWall('w_low_bow_bot', 95.8, 32.8, 84.5, 46.0),
  // Aft Crew Quarters bulkhead + doors
  makeWall('w_low_aft_bh_top', 63.1, 19.2, 63.1, 28.5),
  makeWall('w_low_aft_bh_door', 63.1, 28.5, 63.1, 32.8, 'door', 'closed'),
  makeWall('w_low_aft_bh_bot', 63.1, 32.8, 63.1, 46.2),
  // Crew bunks divider
  makeWall('w_low_bunk_div', 52.5, 32.6, 59.5, 32.6),
  // Holding Cell / Medical Bay (bottom-mid cabin)
  makeWall('w_low_cell_top', 63.1, 35.2, 67.0, 35.2),
  makeWall('w_low_cell_door', 67.0, 35.2, 70.3, 35.2, 'door', 'locked'),
  makeWall('w_low_cell_right', 70.3, 35.2, 70.3, 46.2),
  // Fore Cabins bulkhead + doors
  makeWall('w_low_fore_bh_top', 84.0, 19.8, 84.0, 26.8),
  makeWall('w_low_fore_door_n', 84.0, 26.8, 84.0, 30.8, 'door', 'closed'),
  makeWall('w_low_fore_mid', 84.0, 30.8, 84.0, 34.8),
  makeWall('w_low_fore_door_s', 84.0, 34.8, 84.0, 38.8, 'door', 'closed'),
  makeWall('w_low_fore_bh_bot', 84.0, 38.8, 84.0, 45.8),
  makeWall('w_low_fore_div', 84.0, 32.8, 95.5, 32.8),

  // --- MAIN DECK (Bottom-Left: x 2..44%, y 54..83%) ---
  // Aft Passenger Cabin bulkhead + door (locks Lower Deck access at night)
  makeWall('w_main_aft_top', 12.2, 54.8, 12.2, 66.2),
  makeWall('w_main_aft_door', 12.2, 66.2, 12.2, 70.8, 'door', 'closed'),
  makeWall('w_main_aft_bot', 12.2, 70.8, 12.2, 82.0),
  // Fore Passenger Cabin bulkhead + door
  makeWall('w_main_fore_top', 33.6, 55.2, 33.6, 66.2),
  makeWall('w_main_fore_door', 33.6, 66.2, 33.6, 70.8, 'door', 'closed'),
  makeWall('w_main_fore_bot', 33.6, 70.8, 33.6, 81.8),

  // --- 4-DECK VISION PAGE-BREAK '+' CROSS (Isolates each deck quadrant while preserving open-ocean sightlines) ---
  // Shared vertex at (x=51.3%, y=47.8%) clears Main Deck bowsprit (50.2%) & sits above Act IV Port Shark Hazard (48.0%)
  makeWall('w_pagebreak_n', 51.3, 0.0, 51.3, 47.8),
  makeWall('w_pagebreak_s', 51.3, 47.8, 51.3, 100.0),
  makeWall('w_pagebreak_w', 0.0, 47.8, 51.3, 47.8),
  makeWall('w_pagebreak_e', 51.3, 47.8, 100.0, 47.8),
];

// ---------------------------------------------------------------------------
// 4. PER-ACT AMBIENT FX (Lanterns & sea fog; ocean swells handled cleanly by WebGL2 globalWater!)
// ---------------------------------------------------------------------------
const ACT0_ANIMATED_FEATURES = [
  { id: 'a0_fx_oil', type: 'toxic', x: 72, y: 76, radius: 14, intensity: 0.75, speed: 0.55, opacity: 0.32, color: '#0f766e', label: 'Black Oil Slick Ahead' },
  { id: 'a0_fx_lantern', type: 'torch', x: 48, y: 54, radius: 8, intensity: 0.95, speed: 0.85, opacity: 0.65, color: '#fbbf24', label: 'Osmorton Cabin Glow' },
];

const ACT1_ANIMATED_FEATURES = [
  { id: 'a1_fx_lantern_hold', type: 'torch', x: 25.5, y: 22.0, radius: 3.5, intensity: 0.75, speed: 0.75, opacity: 0.65, color: '#f59e0b', label: 'Hold Oil Lantern' },
  { id: 'a1_fx_lantern_mess', type: 'torch', x: 72.5, y: 20.5, radius: 4.0, intensity: 0.8, speed: 0.75, opacity: 0.68, color: '#fbbf24', label: 'Mess Hall Lantern' },
];

const ACT2_ANIMATED_FEATURES = [
  { id: 'a2_fx_hold_lantern', type: 'torch', x: 25.5, y: 22.0, radius: 4.0, intensity: 1.0, speed: 1.15, opacity: 0.78, color: '#f59e0b', label: 'Flickering Hold Lantern' },
  { id: 'a2_fx_mess_lantern', type: 'torch', x: 72.5, y: 20.5, radius: 4.2, intensity: 0.95, speed: 1.05, opacity: 0.75, color: '#fbbf24', label: 'Mess Hall Lantern' },
];

const ACT3_ANIMATED_FEATURES = [
  { id: 'a3_fx_mess_lantern', type: 'torch', x: 72.5, y: 20.5, radius: 4.2, intensity: 1.1, speed: 1.25, opacity: 0.82, color: '#f97316', label: 'Agitated Mess Hall Lantern' },
  { id: 'a3_fx_lower_lantern', type: 'torch', x: 58.8, y: 40.5, radius: 4.0, intensity: 1.0, speed: 1.15, opacity: 0.76, color: '#f59e0b', label: 'Lower Hall Lantern' },
  { id: 'a3_fx_helm_lantern', type: 'torch', x: 54.5, y: 76.5, radius: 4.0, intensity: 0.95, speed: 1.0, opacity: 0.75, color: '#fbbf24', label: 'Quarterdeck Lantern' },
];

const ACT4_ANIMATED_FEATURES = [
  { id: 'a4_fx_storm_port', type: 'torch', x: 24.5, y: 55.5, radius: 5.0, intensity: 1.3, speed: 1.35, opacity: 0.88, color: '#fbbf24', label: 'Storm Lantern (Port)' },
  { id: 'a4_fx_storm_stbd', type: 'torch', x: 24.5, y: 81.2, radius: 5.0, intensity: 1.3, speed: 1.35, opacity: 0.88, color: '#fbbf24', label: 'Storm Lantern (Starboard)' },
  { id: 'a4_fx_storm_helm', type: 'torch', x: 54.5, y: 76.5, radius: 5.0, intensity: 1.25, speed: 1.25, opacity: 0.88, color: '#fbbf24', label: 'Quarterdeck Storm Lantern' },
];

const ACT5_ANIMATED_FEATURES = [
  { id: 'a5_fx_deck_fog', type: 'fog', x: 23.0, y: 68.5, radius: 14.0, intensity: 0.75, speed: 0.45, opacity: 0.3, color: '#94a3b8', label: 'Creeping Sea Fog (Main Deck)' },
  { id: 'a5_fx_quarter_fog', type: 'fog', x: 72.0, y: 68.5, radius: 12.0, intensity: 0.7, speed: 0.4, opacity: 0.28, color: '#94a3b8', label: 'Creeping Sea Fog (Quarterdeck)' },
];

// ---------------------------------------------------------------------------
// 5. ROOM ZONES FACTORY (13 Rooms across all 4 decks + Staged Tray attachment)
// ---------------------------------------------------------------------------
function buildZonesForScene(sceneId, stagedTokensByRoom = {}, stagedEffectsByRoom = {}) {
  const attach = (zone) => {
    const toks = stagedTokensByRoom[zone.roomNumber] || [];
    const fxs = stagedEffectsByRoom[zone.roomNumber] || [];
    return {
      ...zone,
      ...(toks.length > 0 ? { stagedTokens: toks } : {}),
      ...(fxs.length > 0 ? { stagedEffects: fxs } : {}),
    };
  };
  return [
    // THE HOLD (Top-Left)
    makeZone(
      `z_${sceneId}_h1`, sceneId, 'H1', 'Hold — Aft Cargo Bay',
      2.5, 20.5, 11.5, 21.8, '#92400e',
      'Rows of heavy oak ale casks and lashed crates crowd this dimly lit timber hold. The scent of damp wood, pitch, and malt hangs thick in the air.',
      'Filled almost entirely with barrels of ale bound for Tergaron. The door into the Hold is kept LOCKED—only crew members carry keys. Tight maneuvering room between crates.',
      [], [], 'dim'
    ),
    makeZone(
      `z_${sceneId}_h2`, sceneId, 'H2', 'Hold — Midship Cargo & Stairs',
      14.2, 20.3, 19.5, 22.3, '#b45309',
      'A central mast pillar and heavy cargo grates break up stacks of ale barrels. A wooden stair rises toward the Lower Deck above.',
      'Locked access from the Lower Deck stairs. Only crew members hold keys. During the Day 2 search, play out searches from Main Deck -> Lower Deck -> Hold so players have time to discuss secrets before finding Gunnar.',
      [], [], 'dim'
    ),
    makeZone(
      `z_${sceneId}_h3`, sceneId, 'H3', 'Hold — Fore Cargo Bay (Gunnar Found)',
      33.9, 22.0, 12.6, 19.2, '#d97706',
      'The hull narrows toward the bow, packed tightly with barrels and supply crates. Behind a stack of casks lies a motionless figure.',
      'DAY 2 SEARCH CLIMAX: Gunnar Torrund is passed out here behind a stack of barrels, bruised and battered with a clearly humanoid bite mark on his arm. Thomas lured Gunnar down here, knocked him out when he struggled, and infected him. Gunnar wakes up remembering nothing. The NPC with the search group shouts for an immediate Lower Deck crew meeting.',
      ['Gunnar Torrund (Infected — Unconscious)'], [], 'dim'
    ),

    // LOWER DECK (Top-Right)
    makeZone(
      `z_${sceneId}_l1`, sceneId, 'L1', 'Lower Deck — Crew Quarters',
      52.5, 21.0, 10.5, 23.0, '#0284c7',
      'Compact timber berths line the aft hull, holding narrow crew bunks, sea chests, and personal belongings.',
      'Lodgings for William & Gunnar Torrund (and Farsi/Alana). RED HERRING (Secret Note #6): William kicks Gunnar out a few days a week to write privately in his journal—explaining why they were separated after the deck incident.',
      [], [], 'dim'
    ),
    makeZone(
      `z_${sceneId}_l2`, sceneId, 'L2', 'Lower Deck — Mess Hall & Galley',
      63.2, 19.2, 20.6, 16.0, '#ea580c',
      'A long wooden dining table comfortably seats both crew and passengers, flanked by Farsi\'s galley stove, a well-stocked alcohol cabinet, and stacks of well-worn playing cards.',
      'HUB OF SOCIAL DEDUCTION & COMBAT:\n• Night 1: Cards, rum, and Farsi\'s meal.\n• Day 2 Lunch: Thomas asks for extra fish (eats only meat!), bandage soaked with blood & yellow pus; Gunnar noticed missing (DC 13 Int check recalls seeing him on deck 1 hr ago).\n• Secret Note #5: Daniella caught poisoning bottles in the alcohol cabinet (DC 16 Insight spots her lie).\n• Crew Meeting / Parasitic Combat: Thomas\'s jaw splits open -> 4x Lesser Infected Blood Oozes (APL 5-6) or 4x Infected Blood Oozes (APL 7-8) + 1x Infected Sailor + 1x Spined Devil.\n• Day 3 Dinner: Kalinas accuses Daniella; she reveals she poisoned the last meal (dead in 1 week without Vileblood Antidote / cleansing).\n• Day 4 Breakfast: Kalinas knocks out Daniella and declares he will scuttle the ship.',
      ['Infected Sailor (Thomas)', '4x Lesser Infected Blood Ooze', '1x Spined Devil'], ['Well-stocked alcohol cabinet (some bottles poisoned by Daniella!)'], 'bright'
    ),
    makeZone(
      `z_${sceneId}_l3`, sceneId, 'L3', 'Lower Deck — Medical Bay / Infirmary',
      70.5, 35.3, 13.3, 10.7, '#10b981',
      'Shelves of dried herbs, bandages, surgical knives, and tinctures line this cramped shipboard infirmary.',
      'Surgeon Thomas Regania\'s workspace. Day 1: Thomas treats Farsi\'s stove burn here. Day 2 Lunch: Thomas flees here after his numb, pus-leaking cheek wound is noticed. Secret Note #5: Thomas glared angrily at a hall lantern nearby (deep fear of fire; DC 14 Insight catches his light-sensitivity lie).',
      [], ['Healer\'s kits, bandages, herbal tinctures'], 'dim'
    ),
    makeZone(
      `z_${sceneId}_l4`, sceneId, 'L4', 'Lower Deck — Reinforced Holding Cell',
      63.2, 35.3, 7.1, 10.7, '#dc2626',
      'A single small cabin reinforced with heavy iron-banded oak timbers and a stout exterior lock, built to detain unruly passengers.',
      'After Parasitic Combat, Daniella holds a knife to Gunnar\'s throat while Farsi restrains William; Captain Drustran asks the party to help escort Gunnar into this holding cell.',
      [], [], 'dim'
    ),
    makeZone(
      `z_${sceneId}_l5`, sceneId, 'L5', 'Lower Deck — Captain & Quartermaster Cabins',
      84.1, 21.5, 11.4, 22.8, '#7c3aed',
      'Two tidy forward cabins with sturdy timber bunks, brass lanterns, and navigation chests reserved for the ship\'s officers.',
      'Private quarters for Captain Kalinas & Quartermaster Daniella Drustran (and Navigator Alana Mithraisel). Note: The door from the Main Deck to the Lower Deck is locked at night to prevent cargo theft (Secret Note #4 red herring).',
      [], ['Ship\'s log, navigation charts, Hold keys'], 'dim'
    ),

    // MAIN DECK (Bottom-Left)
    makeZone(
      `z_${sceneId}_m1`, sceneId, 'M1', 'Main Deck — Aft Passenger Cabin',
      2.2, 56.0, 9.9, 25.0, '#2563eb',
      'A modest stern cabin offering one sturdy timber bed with ample floor space for additional sleeping bags.',
      'Passenger lodgings provided by Captain Drustran. Guests are kept on the Main Deck overnight while the crew locks the Lower Deck.',
      [], [], 'bright'
    ),
    makeZone(
      `z_${sceneId}_m2`, sceneId, 'M2', 'Main Deck — Open Deck & Rowboats',
      12.3, 54.2, 21.2, 28.6, '#0ea5e9',
      'Salt spray drifts across sun-bleached planks. Rowboats hang lashed along both gunwales, with central cargo grates and stairs rising fore and aft to the Quarterdeck.',
      'KEY EVENTS:\n• Day 2 Morning: Daniella dives into black oil to haul aboard the nameless survivor. He bites a chunk out of Thomas\'s cheek; Kalinas impales him; his skull erupts in black blood & a 3-inch neural parasite (AC 17) dashes overboard.\n• Day 2 Night: Sahuagin Assault! Frightened sahuagin climb aboard fleeing infected waters; Daniella shoots one with a crossbow to force combat. Sahuagin try to throw crew overboard to sharks below.\n  - APL 5: 6x Sahuagin, 2x Sahuagin Priestess\n  - APL 6: + 1x Water Weird\n  - APL 7: 4x Sahuagin, 1x Priestess, 1x Sahuagin Baron\n  - APL 8: 4x Sahuagin, 2x Priestess, 1x Sahuagin Baron',
      ['6x Sahuagin', '2x Sahuagin Priestess'], ['Rowboats on port and starboard rails'], 'bright'
    ),
    makeZone(
      `z_${sceneId}_m3`, sceneId, 'M3', 'Main Deck — Fore Passenger Cabin',
      33.8, 56.5, 9.8, 24.0, '#3b82f6',
      'Two angled bunks tuck neatly into the narrowing bow, lit by a swaying brass lantern.',
      'Passenger lodgings for the party. After Parasitic Combat, Captain Drustran orders everyone to bunk together and sleep in two armed shifts.',
      [], [], 'bright'
    ),

    // QUARTERDECK (Bottom-Right)
    makeZone(
      `z_${sceneId}_q1`, sceneId, 'Q1', 'Quarterdeck — Aft Helm',
      52.8, 56.5, 11.0, 24.5, '#f59e0b',
      'The elevated stern deck houses the ship\'s great wooden steering wheel, offering a commanding view of the entire Main Deck and the surrounding sea.',
      'Captain Kalinas Drustran stays vigilantly at the helm (Secret Notes #2 & #4 confirm his alibi; he is avoiding shallow reefs).\n• Day 4 (Drustan\'s Last Stand): Kalinas retreats up here alone and threatens to shoot anyone who climbs the stairs while threatening to scuttle the ship—a bluff to flush out the remaining infected!',
      ['Captain Kalinas Drustran'], [], 'bright'
    ),
    makeZone(
      `z_${sceneId}_q2`, sceneId, 'Q2', 'Quarterdeck — Fore Observation Deck',
      83.5, 57.5, 9.0, 22.5, '#14b8a6',
      'An elevated bow platform surrounding the foremast, ideal for spotting hazards, whales, or distant islands.',
      'Navigator Alana Mithraisel\'s lookout post. Day 1: Spotting breaching whales. Day 2: Debris field of the burnt ship spotted ahead. Day 3: Uncharted Lonely Island spotted in the distance.',
      [], [], 'bright'
    ),
  ].map(attach);
}

// ---------------------------------------------------------------------------
// 6. STORY BEATS, GENERAL FEATURES, NPCS & ENCOUNTERS (PDF Digest)
// ---------------------------------------------------------------------------
const STORY_BEATS = [
  {
    id: 'beat_1_intro',
    phase: 'hook',
    title: 'Adventure Introduction — All Aboard',
    trigger: 'Start of the one-shot as the party boards The Osmorton',
    boxedText: 'You find yourselves stepping aboard a trade ship called The Osmorton. Your party needs to travel to the city of Tergaron several hundred miles away and aboard a ship is the fastest method by far. You spoke with the captain, a handsome aasimar man by the name of Kalinas Drustran, and he offered you lodgings on the main deck for a reasonable price. The trip is expected to take five days and during that time you will be provided food, water, and all of your other basic needs.\n\nThe crew is rather small, consisting of seven individuals in total. There is Captain Drustran, whom you\'ve already met, and his wife Daniella, a human woman that serves as the Quartermaster for the ship. The navigator is an elvish woman named Alana Mithraisel and the chef is a stout dwarf named Farsi Stonecutter. There is a human surgeon, Thomas Regania, who makes sure everyone stays healthy during the crew\'s many voyages, and the final two members of the crew are two human brothers — William and Gunnar Torrund — who serve as deckhands.',
    dmNotes: 'Introduce the crew in stages (Kalinas & Daniella -> sweaty twins William & Gunnar -> Alana with her rerouting map -> Thomas treating Farsi\'s burn below deck -> passenger cabins on Main Deck). Give players the Crew Roster handout. Enjoy a pleasant Day 1: fair skies, breaching whales, card games, rum, and Farsi\'s delicious dinner.',
    relatedRooms: ['M1', 'M2', 'M3', 'L2'],
  },
  {
    id: 'beat_2_debris',
    phase: 'arrival',
    title: 'Day 2 Morning — The Man Amongst the Debris',
    trigger: 'During breakfast on Day 2',
    boxedText: 'Looking over the edge of the ship, you see a ragged man sprawled out on top of a scorched piece of wood. He is covered in a strange black oil and the water around him is also dyed with this strange, thick liquid. Daniella does not hesitate, however, and dives into the water to retrieve the man. Further in the distance are the remnants of a ship floating in the ocean — the bits that haven\'t sunk to the bottom of the ocean at least. Splintered and scorched boards are spread all throughout the area, but from this distance you can\'t see any other survivors.\n\nDaniella reaches the board and climbs on top of it next to the man. She leans her face next to his before turning back to the ship — "He\'s breathing!" She tries to shake him awake, but it doesn\'t seem to work. She is covered in that strange oil as well, but seems to pay no mind as she drags the man off of the board and starts swimming him back towards the ship in a wondrous display of strength and grace.',
    dmNotes: 'Daniella becomes INFECTED from swimming in the black oily sludge. Once hoisted onto Main Deck, Thomas waves smelling herbs under his nose. The man snaps awake and bites a chunk out of Thomas\'s cheek (infecting Thomas!). Kalinas impales him with his rapier; the body rises again—let a PC finish it with one attack (no full combat).',
    relatedRooms: ['M2'],
  },
  {
    id: 'beat_3_parasite_burst',
    phase: 'event',
    title: 'Day 2 — Skull Eruption & Neural Parasite',
    trigger: 'About 1 minute after the nameless survivor is killed on deck',
    boxedText: 'About a minute after the incident, the back of the nameless man\'s head erupts in a spray of bone, brain, and black blood that coats the crew in viscera. A strange snake-like creature no more than three inches in length dashes from the back of his head and over the side of the ship with incredible speed!',
    dmNotes: 'A PC with a weapon ready gets ONE attack vs AC 17 (on a hit, it dies and curls up bleeding; no one knows what it is). ONE PC IS INFECTED from the blood spray! Captain Drustran tosses the body overboard, steers clear of wreckage, and arms the crew. Thomas bandages his face and calms down eerily quickly.',
    relatedRooms: ['M2'],
  },
  {
    id: 'beat_4_missing_gunnar',
    phase: 'event',
    title: 'Day 2 Lunch — The Missing Crew Member & Secret Notes',
    trigger: 'Lunchtime in the Mess Hall (L2)',
    boxedText: 'A few hours go by and life on the ship returns to normal. Tensions remain high for a while, but after a scan it was determined that none of those creatures could make it onto the ship except on the deck and the crew has eyes up there constantly. Everything seems fine until it is time for lunch. The crew gathers and Farsi begins to hand out plates to everyone as they pass by. The captain opens a bottle of rum and offers everyone a cup to "calm the nerves" after the events of this morning.',
    dmNotes: 'Thomas asks Farsi for extra fish (only eats meat!) and his cheek bandage leaks blood and yellow pus ("Goodness, it is completely numb...") before he flees to the Medical Bay. William asks "Hey, where\'s Gunnar at?" (DC 13 Int check: last seen on deck 1 hour ago). Captain Drustran asks everyone to split up and search.\n\nNOW DEAL SECRET NOTES #1–#6 PRIVATELY TO PLAYERS! Read the Secrets Instructions aloud. Play out searches top-to-bottom (Main Deck -> Lower Deck -> Hold) so players can whisper and potentially spread infection. Gunnar is found beaten and bitten in the Hold (H3).',
    relatedRooms: ['L2', 'L3', 'H3'],
  },
  {
    id: 'beat_5_thomas_exposed',
    phase: 'event',
    title: 'Day 2 Afternoon — Infection Detection & Parasitic Combat',
    trigger: 'Crew meeting in the Mess Hall (L2) after Gunnar is found',
    boxedText: 'Thomas backs away from the table, falls to his knees, and starts screaming as he holds the wounded side of his face. The flesh begins to bulge and ripple beneath the bandages, then erupts in a spray of black blood and pus. He screams in agony and looks to the crew, desperate for help. His mouth starts to open, growing wider and wider as a small, bloody hand reaches out. His jaw snaps and tears open with a sickening crack and a strange, fiendish creature writhes out and leaps onto the ship. Thomas\'s body twitches a few times before grabbing the knife on his belt and rising back to his feet, his face nothing but a broken, bloodied mess of flesh and teeth.\n\nRoll for initiative.',
    dmNotes: 'APL 5–6: 4x Lesser Infected Blood Ooze + 1x Infected Sailor (Thomas) + 1x Spined Devil.\nAPL 7–8: 4x Infected Blood Ooze + 1x Infected Sailor + 1x Spined Devil.\nWhen Thomas dies, his head explodes and another parasite tries to escape. Afterward, Daniella holds a knife to Gunnar\'s throat while Farsi holds William back; Gunnar is locked in the Holding Cell (L4). Captain sets new Ship Rules (groups of 4+, report at dinner, stay armed, bunk together in 2 shifts).',
    monsters: ['1x Infected Sailor', '4x Lesser Infected Blood Ooze', '1x Spined Devil'],
    relatedRooms: ['L2', 'L4'],
  },
  {
    id: 'beat_6_sahuagin',
    phase: 'event',
    title: 'Day 2 Night — Sahuagin Assault',
    trigger: 'Middle of the night on Day 2 (use Scene 2: Sahuagin Assault)',
    boxedText: 'Out on the deck are a group of sahuagin that seem desperate to get out of the water. Some of them appear to have wounds from battle and two of them are covered in a black oil identical to that they found on the wounded survivor at the original shipwreck. They cry out in their strange language, trying to clean themselves of the oil, but keep weapons at the ready.',
    dmNotes: 'The sahuagin are terrified and fleeing infected waters below—NO PEACEFUL OPTION: infected Daniella immediately shoots one with a crossbow to start the fight! Sahuagin try to throw crew overboard to sharks. Crew fights their own subset narratively while the party handles:\n• APL 5: 6x Sahuagin, 2x Sahuagin Priestess\n• APL 6: 6x Sahuagin, 2x Sahuagin Priestess, 1x Water Weird\n• APL 7: 4x Sahuagin, 1x Sahuagin Priestess, 1x Sahuagin Baron\n• APL 8: 4x Sahuagin, 2x Sahuagin Priestess, 1x Sahuagin Baron\nChaos gives infected PCs/NPCs a chance to subtly spread infection (give victim a chance to notice/warn). After battle, feral infected sahuagin tear each other and sharks apart in the sea below.',
    monsters: ['6x Sahuagin', '2x Sahuagin Priestess'],
    relatedRooms: ['M2'],
  },
  {
    id: 'beat_7_lonely_island',
    phase: 'event',
    title: 'Day 3 — Lonely Island & Daniella\'s Interference',
    trigger: 'Day 3 afternoon (island spotted) -> Day 3 Dinner (Daniella exposed)',
    boxedText: 'Daniella seems to remain relatively calm as her husband makes the accusation. She nods and even gives a smile. "Is that what you think, Kalinas?" She looks at her husband with intense eyes and the captain takes a defensive posture. "How unfortunate; and what\'s more unfortunate is that there is nothing you can do about it anyway — at least if you want to live. I slid a potent, but slow-acting poison into the last meal. You will all be dead within a week if I am not delivered safely to shore and allowed to go free. Only then will I tell you the cure for this poison."',
    dmNotes: 'Earlier on Day 3, Kalinas proposed marooning the infected on an uncharted island—solely to see who acted strangely. Daniella eagerly piled blame on others. At dinner, Kalinas exposes her. Her skin splits with black blood and writhing tentacles ("We keep the ship on course, my dear" as she tears into raw meat). She has the Infected Sailor statblock if attacked. If the party has a Paladin/Cleric to cleanse poison, they can kill her immediately; otherwise they must plan carefully or risk dying within a week.',
    monsters: ['1x Infected Sailor (Daniella)'],
    relatedRooms: ['Q2', 'L2'],
  },
  {
    id: 'beat_8_last_stand',
    phase: 'climax',
    title: 'Day 4 Morning — Drustan\'s Last Stand',
    trigger: 'Breakfast on Day 4 (use Scene 3: Drustan\'s Last Stand)',
    boxedText: 'As Captain Drustran walks past the breakfast table, he cracks his wife hard across the back of the head and begins tying her up. "I am going to scuttle this ship," he declares, eyes wild with grief and resolve. "I won\'t let whatever demon is inside my crew reach Tergaron. Stay below deck—if anyone climbs to the helm, I\'ll shoot without hesitation."',
    dmNotes: 'ULTERIOR MOTIVE: Kalinas is bluffing to force the remaining infected to reveal themselves—though he WILL sink the ship if needed to protect the mainland. Once it seems he will follow through, tell all infected PCs their minds are lost to survival instincts and ROLL FOR INITIATIVE! Party faces all remaining infected (by default Daniella, Gunnar, any infected PCs/NPCs; add Infected Blood Oozes if too easy).',
    monsters: ['1x Infected Sailor (Daniella)', '1x Infected Sailor (Gunnar)', '4x Lesser Infected Blood Ooze'],
    relatedRooms: ['L2', 'Q1', 'M2'],
  },
  {
    id: 'beat_9_conclusion',
    phase: 'conclusion',
    title: 'Arrival at Tergaron — The Cure, Rewards & Epilogue',
    trigger: 'Ship reaches Tergaron after the final battle',
    boxedText: 'When you make it back to shore, there is talk of a commotion in town the previous day. A man washed ashore on the beach covered in black oil; he is at the local church and the clerics are sure he is going to make a full recovery. The townsfolk telling you this rumor has a large bandage on his arm—and as he finishes the story, he pulls out a massive piece of jerky and takes a bite, salivating heavily as he does so.',
    dmNotes: 'THE CURE: Daniella wasn\'t bluffing. Without clerical poison cleansing, the party arrives dehydrated and barely able to walk; requires a priest (for a fee) or a Vileblood Antidote from any alchemy shop. If they caved to Daniella, she dives overboard before docking and ravages coastal towns.\n\nREWARDS & XP:\n• APL 5: 1,000 gp | 4,000 XP/player\n• APL 6: 1,200 gp + +1 weapon | 5,000 XP/player\n• APL 7: 2,000 gp + +1 weapon | 6,000 XP/player\n• APL 8: 2,500 gp + +1 armor | 7,500 XP/player',
    relatedRooms: [],
  },
];

const GENERAL_FEATURES = [
  {
    category: 'other',
    title: 'Neural Parasite Infection Mechanics',
    details: 'An infected creature maintains all of its host\'s memories and behaviors to avoid discovery, shifting its core motivation to survival and spreading the parasite. If discovered or cornered, survival instincts take over completely.',
    mechanics: 'Traits: (1) Blackened blood, (2) Eats ONLY meat, (3) Deep fear of fire, (4) Spreads via bite or blood-on-blood contact (~1 minute to set in). "Sharing your secret" alone with a player infects them. No cure short of Wish (or a campaign-arc suppressant elixir).',
  },
  {
    category: 'doors',
    title: 'Locked Hold & Lower Deck Security',
    details: 'The door to The Hold is always locked and only crew members carry keys. The crew also locks the door between the Main Deck and Lower Deck at night after a cargo theft years ago.',
    mechanics: 'Explains Secret Note #4 red herring. Holding Cell (L4) is reinforced oak with an exterior lock.',
  },
  {
    category: 'alarm',
    title: 'Captain Drustan\'s Emergency Ship Guidelines',
    details: 'Enacted after Thomas\'s transformation on Day 2 to prevent anyone from being singled out.',
    mechanics: '1. Never travel in a group smaller than 4. 2. Report all suspicious behavior at dinner. 3. Stay armed at all times. 4. Entire crew bunks together; sleep in two shifts.',
  },
  {
    category: 'environment',
    title: 'Daniella\'s Slow-Acting Poison',
    details: 'Slipped into the Day 3 dinner (and alcohol cabinet bottles). Victims suffer severe vomiting, diarrhea, and dehydration, dying within 1 week if untreated.',
    mechanics: 'Cured by Lesser Restoration / Lay on Hands / Protection from Poison, a temple priest in Tergaron, or a Vileblood Antidote from an alchemy shop.',
  },
];

const NPCS = [
  {
    id: 'npc_kalinas',
    name: 'Kalinas Drustran',
    role: 'Captain (Aasimar)',
    statblock: 'Noble / Veteran',
    personality: 'Handsome, charming, confident, and a capable leader who frequently consults his wife Daniella. Grows increasingly desperate and unhinged as the ship falls to paranoia.',
    secretOrMotivation: 'INNOCENT. Remained at the helm on deck the entire time (avoiding shallow reefs—Secret Notes #2 & #4). Stages the Day 3 marooning test and Day 4 scuttle bluff to expose the infected.',
    locationOrSchedule: 'Quarterdeck Aft Helm (Q1) during sailing; Mess Hall (L2) for meals.',
    voicePreset: 'male_npc',
  },
  {
    id: 'npc_daniella',
    name: 'Daniella Drustran',
    role: 'Quartermaster & Co-Captain (Human)',
    statblock: 'Infected Sailor',
    personality: 'Incredibly intelligent, well-spoken, meticulously detail-oriented. Effectively co-captain.',
    secretOrMotivation: 'INFECTED (from diving into the black oil on Day 2 morning). Poisons the alcohol cabinet (Secret Note #5; DC 16 Insight catches her lie) and Day 3 dinner. Shoots a sahuagin to prevent peace on Night 2. Piles blame on suspects on Day 3.',
    locationOrSchedule: 'Main Deck (M2) & Mess Hall (L2); Captain\'s Quarters (L5) at night.',
    voicePreset: 'female_npc',
  },
  {
    id: 'npc_alana',
    name: 'Alana Mithraisel',
    role: 'Navigator (Elf)',
    statblock: 'Scout',
    personality: 'Young, a bit naive, easily excitable, and quick to jump to assumptions.',
    secretOrMotivation: 'INNOCENT. Red herring in Secret Note #6: she was nervously rehearsing a speech to tell Kalinas she wants to accept a job offer on another ship closer to home. Will confess in private if asked.',
    locationOrSchedule: 'Quarterdeck Fore Observation Deck (Q2) with sea charts.',
    voicePreset: 'female_elf',
  },
  {
    id: 'npc_farsi',
    name: 'Farsi Stonecutter',
    role: 'Chef (Dwarf)',
    statblock: 'Commoner / Guard',
    personality: 'Ancient even by dwarven standards, speaks mostly in gruff grunts, apathetic—yet cooks delicious meals.',
    secretOrMotivation: 'INNOCENT. Alibi confirmed by Secret Note #3: actively cooking in the galley for hours. Restrains William when Gunnar is taken to the Holding Cell.',
    locationOrSchedule: 'Lower Deck Mess Hall & Galley (L2).',
    voicePreset: 'ogre',
  },
  {
    id: 'npc_thomas',
    name: 'Thomas Regania',
    role: 'Surgeon (Human)',
    statblock: 'Infected Sailor',
    personality: 'Kind, empathetic, curious healer with wonderful bedside manner—until bitten on Day 2.',
    secretOrMotivation: 'INFECTED (bitten on the cheek by the survivor). Lures Gunnar into the Hold and infects him. Disgusted by potatoes (#2), blackened blood (#3), glares at lantern in fear of fire (#5; DC 14 Insight catches headache lie). Transforms and fights to the death in Mess Hall.',
    locationOrSchedule: 'Medical Bay (L3) & Mess Hall (L2).',
    voicePreset: 'wizard',
  },
  {
    id: 'npc_william',
    name: 'William Torrund',
    role: 'Deckhand (Human, 16-yr-old Twin)',
    statblock: 'Commoner',
    personality: 'Immature, energetic, foul-mouthed, crass, fiercely loyal to his twin brother Gunnar.',
    secretOrMotivation: 'INNOCENT. Red herring in Secret Note #6: kicks Gunnar out of their cabin a few times a week to write privately in his journal (was writing about the deck horror). Furious when Gunnar is locked up.',
    locationOrSchedule: 'Main Deck (M2) & Crew Quarters (L1).',
    voicePreset: 'villains_henchman',
  },
  {
    id: 'npc_gunnar',
    name: 'Gunnar Torrund',
    role: 'Deckhand (Human, 16-yr-old Twin)',
    statblock: 'Infected Sailor',
    personality: 'Identical twin to William—loud, energetic, crass—until ambushed by Thomas.',
    secretOrMotivation: 'INFECTED (ambushed and bitten by Thomas in the Hold on Day 2). Found unconscious behind barrels in H3 with a humanoid bite mark and no memory. Locked in Holding Cell (L4) after Thomas transforms.',
    locationOrSchedule: 'Main Deck (M2) Day 1 -> Hold (H3) Day 2 -> Holding Cell (L4).',
    voicePreset: 'villains_henchman',
  },
];

const ROAMING_ENCOUNTERS = [
  {
    id: 'enc_parasitic_combat',
    name: 'Day 2: Parasitic Combat (Mess Hall)',
    routeOrTrigger: 'Triggered when Thomas\'s cover crumbles during the Lower Deck crew meeting',
    description: 'Thomas\'s jaw splits open as a Spined Devil crawls out and his blackened blood pools into oozes. Thomas fights to the death; upon death his head explodes and another parasite dashes for the sea.',
    monsters: ['1x Infected Sailor', '4x Lesser Infected Blood Ooze (APL 5-6) / 4x Infected Blood Ooze (APL 7-8)', '1x Spined Devil'],
    relatedRooms: ['L2'],
  },
  {
    id: 'enc_sahuagin_assault',
    name: 'Day 2 Night: Sahuagin Assault (Main Deck)',
    routeOrTrigger: 'Middle of Night 2 — loud smashing against the hull awakens everyone',
    description: 'Desperate, oil-splashed sahuagin climb onto the Main Deck fleeing infected waters. Daniella shoots one to prevent parley. Sahuagin attempt to throw crew overboard to sharks. Crew handles a separate group narratively.',
    monsters: ['APL 5: 6x Sahuagin, 2x Sahuagin Priestess', 'APL 6: +1x Water Weird', 'APL 7: 4x Sahuagin, 1x Priestess, 1x Baron', 'APL 8: 4x Sahuagin, 2x Priestess, 1x Baron'],
    relatedRooms: ['M2'],
  },
  {
    id: 'enc_last_stand',
    name: 'Day 4: Drustan\'s Last Stand (Final Battle)',
    routeOrTrigger: 'When Kalinas threatens to scuttle the ship and infected minds snap into survival mode',
    description: 'Remaining infected crew (Daniella, Gunnar, plus any converted NPCs/PCs) attack to stop the ship from sinking. Add Infected Blood Oozes if the fight is too easy.',
    monsters: ['1x Infected Sailor (Daniella)', '1x Infected Sailor (Gunnar)', 'Converted PCs/NPCs', 'Optional: 2-4x Lesser Infected Blood Ooze'],
    relatedRooms: ['L2', 'M2', 'Q1'],
  },
];

// ---------------------------------------------------------------------------
// 7. SIX STORY-ALIGNED TACTICAL SCENES (Act 0 Opener + Act I -> Act V)
// ---------------------------------------------------------------------------
const SCENE_0_ID = 'scene-osmorton-act0-opener';
const SCENE_1_ID = 'scene-osmorton-act1-voyage';
const SCENE_2_ID = 'scene-osmorton-act2-search';
const SCENE_3_ID = 'scene-osmorton-act3-thomas';
const SCENE_4_ID = 'scene-osmorton-act4-sahuagin';
const SCENE_5_ID = 'scene-osmorton-act5-climax';

const SCENES = [
  {
    sceneId: SCENE_0_ID,
    sceneTitle: 'Act 0 — Cinematic Opener: The Osmorton at Sea',
    mapUrl: OPENER_MAP_URL,
    mapThumbnailUrl: OPENER_MAP_URL,
    mapWidth: 1408,
    mapHeight: 768,
    gridSize: 64,
    gridOpacity: 0.0,
    gridVisible: false,
    isFogVisible: false,
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT0_ANIMATED_FEATURES,
    boardWeatherEffect: 'fog',
    dmNotes: [
      'ACT 0 — CINEMATIC OPENER (Display this splash screen while introducing the adventure!)',
      '',
      '[VTT WOW CUES]:',
      '• AUDIO JUKEBOX: Start calm ocean / nautical ambience.',
      '• TTS NARRATION (Male NPC / Narrator): Read the Adventure Introduction boxed text from the Campaign Story Beats panel.',
      '• HANDOUTS PANEL: Present "Crew of The Osmorton" to the party so they have all 7 crew names without scrambling for notes.',
      '• DM CHEAT CARD: Keep "DM Cheat Card — Paranoia, DCs & VTT Tool Cues" open privately for yourself (do NOT share!).',
      '• When the party steps aboard, switch to Act I to reveal the 4-deck ship map!',
    ].join('\n'),
    walls: [],
    roomAnnotations: [],
    tokens: [],
    updatedAt: NOW,
  },
  {
    sceneId: SCENE_1_ID,
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
    mapUrl: MAP_URL,
    mapThumbnailUrl: MAP_URL,
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    gridSize: GRID_SIZE,
    gridOpacity: 0.12,
    gridVisible: true,
    isFogVisible: false,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 0.85,
      dimVisionOpacity: 0.45,
      ambientLight: true,
      dmPreviewMode: false,
      showDoorBadges: true,
      visionMode: 'shared',
      lightLevel: 'bright',
    },
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT1_ANIMATED_FEATURES,
    boardWeatherEffect: 'none',
    dmNotes: [
      'ACT I — ALL ABOARD & THE DEBRIS RESCUE (Days 1–2 Morning)',
      '',
      '[VTT WOW CUES]:',
      '• BOARD SETUP: Drop your players\' PC tokens into their Main Deck passenger cabins (M1 Aft or M3 Fore).',
      '• AUDIO JUKEBOX: Keep calm ocean/tavern ambience for Day 1 (whales, card games, Farsi\'s dinner) -> cut to sudden tension when Daniella screams "Man overboard!" on Day 2 morning.',
      '• HIDDEN TOKEN REVEAL: Click the Eye icon on the hidden "Survivor" token (M2 Main Deck) the instant the crew hauls the oil-drenched man aboard!',
      '• TTS NARRATION (Fiend / Dark Entity): Use a chilling voice when the survivor bites Thomas\'s cheek and when his skull erupts 1 minute later (AC 17 one-shot attack on the 3-inch parasite!).',
      '',
      'SECRET TRACKER: Daniella (swam in oil), Thomas (bitten), and 1 PC (blood spray) are now INFECTED. Advance to Act II for Day 2 Lunch!',
    ].join('\n'),
    walls: SHIP_WALLS,
    roomAnnotations: buildZonesForScene(
      SCENE_1_ID,
      {
        M1: makeOsmortonPartyTokens('a1'),
        Q1: [makeToken({ id: 'tok_a1_kalinas', name: 'Kalinas', xPct: 59.5, yPct: 68.5, hp: 58, maxHp: 58, ac: 15, avatarUrl: TOK.kalinas })],
        Q2: [makeToken({ id: 'tok_a1_alana', name: 'Alana', xPct: 89.0, yPct: 68.5, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.alana })],
        L2: [makeToken({ id: 'tok_a1_farsi', name: 'Farsi', xPct: 69.5, yPct: 24.5, hp: 24, maxHp: 24, ac: 12, avatarUrl: TOK.farsi })],
        L3: [makeToken({ id: 'tok_a1_thomas', name: 'Thomas', xPct: 75.5, yPct: 40.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.thomas })],
        M2: [
          makeToken({ id: 'tok_a1_daniella', name: 'Daniella', xPct: 21.0, yPct: 62.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.daniella }),
          makeToken({ id: 'tok_a1_william', name: 'William', xPct: 24.5, yPct: 74.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.william }),
          makeToken({ id: 'tok_a1_gunnar', name: 'Gunnar', xPct: 27.5, yPct: 74.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.gunnar }),
          makeToken({ id: 'tok_a1_survivor', name: 'Survivor', xPct: 22.5, yPct: 68.5, category: 'monster', isMonster: true, hp: 12, maxHp: 12, ac: 10, avatarUrl: TOK.oilSurvivor, hidden: true }),
        ],
      },
      {
        M2: [
          { id: 'a1_fx_whale_spray', type: 'fog', x: 23, y: 49, radius: 9, intensity: 0.85, speed: 0.7, opacity: 0.38, color: '#bae6fd', label: 'Breaching Whale Mist' },
          { id: 'a1_fx_oil_debris', type: 'toxic', x: 18, y: 85, radius: 7, intensity: 0.65, speed: 0.45, opacity: 0.3, color: '#1e293b', label: 'Drifting Black Oil Slick' },
        ],
      }
    ),
    tokens: [],
    updatedAt: NOW,
  },
  {
    sceneId: SCENE_2_ID,
    sceneTitle: 'Act II — Missing Gunnar & Secret Search (Day 2 Lunch)',
    mapUrl: MAP_URL,
    mapThumbnailUrl: MAP_URL,
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    gridSize: GRID_SIZE,
    gridOpacity: 0.12,
    gridVisible: true,
    isFogVisible: true,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 0.85,
      dimVisionOpacity: 0.45,
      ambientLight: true,
      dmPreviewMode: false,
      showDoorBadges: true,
      visionMode: 'individual',
      lightLevel: 'bright',
    },
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT2_ANIMATED_FEATURES,
    boardWeatherEffect: 'none',
    dmNotes: [
      'ACT II — MISSING GUNNAR & SECRET SEARCH (Day 2 Lunch)',
      '',
      '[VTT WOW CUES]:',
      '• ROOM ZONE TRAYS: All crew NPCs & horror FX start tucked in their Room Zone Trays (`L2` crew + liquor cabinet FX, `L3` Thomas + fire-fear lantern FX, `H3` hidden Gunnar + Hold shadows). Click any room zone to Deploy at exact saved coordinates!',
      '• INDIVIDUAL VISION IS ACTIVE: Each player ONLY sees their own token\'s line of sight—when they split up across decks, they are truly isolated!',
      '• PRIVATE HANDOUTS (CRITICAL): Open Handouts -> privately target "Secret Note #1 — Confidential" (INFECTED) to ONE player, and target Notes #2–#6 to the remaining players. Remind them: NO sharing out of character!',
      '• LOCKED DOORS: Click the red Locked Door icon ("L") on the Hold bulkhead when a crew member unlocks it with their key.',
      '',
      'STORY CHECKS: Thomas asks for extra fish & leaks pus -> flees to L3. DC 13 Int recalls seeing Gunnar on deck 1 hr ago. Once Gunnar is found in H3, NPC calls everyone to L2 -> Advance to Act III!',
    ].join('\n'),
    walls: SHIP_WALLS,
    roomAnnotations: buildZonesForScene(
      SCENE_2_ID,
      {
        M1: makeOsmortonPartyTokens('a2'),
        L2: [
          makeToken({ id: 'tok_a2_kalinas', name: 'Kalinas', xPct: 71.0, yPct: 24.5, hp: 58, maxHp: 58, ac: 15, avatarUrl: TOK.kalinas }),
          makeToken({ id: 'tok_a2_daniella', name: 'Daniella', xPct: 68.0, yPct: 24.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.daniella }),
          makeToken({ id: 'tok_a2_alana', name: 'Alana', xPct: 74.0, yPct: 25.0, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.alana }),
          makeToken({ id: 'tok_a2_farsi', name: 'Farsi', xPct: 66.0, yPct: 27.5, hp: 24, maxHp: 24, ac: 12, avatarUrl: TOK.farsi }),
          makeToken({ id: 'tok_a2_william', name: 'William', xPct: 71.0, yPct: 28.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.william }),
        ],
        L3: [makeToken({ id: 'tok_a2_thomas', name: 'Thomas', xPct: 75.5, yPct: 40.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.thomas })],
        H3: [makeToken({ id: 'tok_a2_gunnar', name: 'Gunnar', xPct: 40.5, yPct: 31.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.gunnar, hidden: true })],
      },
      {
        H3: [{ id: 'a2_fx_hold_fog', type: 'fog', x: 40.0, y: 31.5, radius: 8.5, intensity: 0.85, speed: 0.45, opacity: 0.35, color: '#64748b', label: 'Fore Hold Shadows (Gunnar)' }],
        L2: [{ id: 'a2_fx_cabinet_poison', type: 'toxic', x: 69.5, y: 21.0, radius: 3.2, intensity: 0.7, speed: 0.65, opacity: 0.28, color: '#84cc16', label: 'Tampered Liquor Cabinet' }],
        L3: [{ id: 'a2_fx_hall_lantern', type: 'torch', x: 58.8, y: 40.5, radius: 4.8, intensity: 1.25, speed: 1.35, opacity: 0.85, color: '#f97316', label: 'Hall Lantern (Thomas Fears Fire)' }],
      }
    ),
    tokens: [],
    updatedAt: NOW,
  },
  {
    sceneId: SCENE_3_ID,
    sceneTitle: 'Act III — Thomas Exposed: Parasitic Combat (Day 2 Afternoon)',
    mapUrl: MAP_URL,
    mapThumbnailUrl: MAP_URL,
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    gridSize: GRID_SIZE,
    gridOpacity: 0.12,
    gridVisible: true,
    isFogVisible: false,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 0.85,
      dimVisionOpacity: 0.45,
      ambientLight: true,
      dmPreviewMode: false,
      showDoorBadges: true,
      visionMode: 'shared',
      lightLevel: 'dim',
    },
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT3_ANIMATED_FEATURES,
    boardWeatherEffect: 'none',
    dmNotes: [
      'ACT III — THOMAS EXPOSED: PARASITIC COMBAT (Day 2 Afternoon, APL 5)',
      '',
      '[VTT WOW CUES]:',
      '• ROOM ZONE TRAY (L2): Click L2 (Mess Hall) to deploy the crew first, then hit Deploy on "Thomas (Inf)", "Spined Devil", "Ooze 1–4", and the 2 L2 Blood Ooze / Split-Jaw FX the moment Thomas snaps!',
      '• AUDIO JUKEBOX: Switch to Horror / Boss Combat track the moment Thomas\'s jaw splits!',
      '• TTS NARRATION (Fiend / Dark Entity): Read the jaw-splitting boxed text from Story Beats -> click "Thomas (Inf)" to open his Infected Sailor Monster HUD (Volatile Death DC 12 Dex, Infectious Vomit 20-ft line!).',
      '• PRESENT HANDOUT AFTER COMBAT: Move Gunnar into L4 Holding Cell, click the L4 door icon to LOCK it, then open Handouts and click "Present to Party" on "Captain Drustan\'s Emergency Ship Rules"!',
      '',
      'INSIGHT DCs: DC 14 catches Thomas\'s lantern-glare lie; DC 16 catches Daniella\'s liquor-cabinet lie. Advance to Act IV for Night 2!',
    ].join('\n'),
    walls: SHIP_WALLS,
    roomAnnotations: buildZonesForScene(
      SCENE_3_ID,
      {
        M1: makeOsmortonPartyTokens('a3'),
        L2: [
          makeToken({ id: 'tok_a3_kalinas', name: 'Kalinas', xPct: 65.5, yPct: 22.5, hp: 58, maxHp: 58, ac: 15, avatarUrl: TOK.kalinas }),
          makeToken({ id: 'tok_a3_daniella', name: 'Daniella', xPct: 65.5, yPct: 28.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.daniella }),
          makeToken({ id: 'tok_a3_alana', name: 'Alana', xPct: 81.0, yPct: 23.0, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.alana }),
          makeToken({ id: 'tok_a3_farsi', name: 'Farsi', xPct: 81.0, yPct: 28.5, hp: 24, maxHp: 24, ac: 12, avatarUrl: TOK.farsi }),
          makeToken({ id: 'tok_a3_william', name: 'William', xPct: 79.5, yPct: 33.0, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.william }),
          makeToken({ id: 'tok_a3_gunnar', name: 'Gunnar', xPct: 68.0, yPct: 32.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.gunnar }),
          makeToken({ id: 'tok_a3_thomas_inf', name: 'Thomas (Inf)', xPct: 72.5, yPct: 25.0, category: 'monster', isMonster: true, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.thomasMutated, monsterId: 'osmorton-infected-sailor' }),
          makeToken({ id: 'tok_a3_spined', name: 'Spined Devil', xPct: 75.5, yPct: 24.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.spinedDevil }),
          makeToken({ id: 'tok_a3_ooze1', name: 'Ooze 1', xPct: 70.0, yPct: 23.0, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze' }),
          makeToken({ id: 'tok_a3_ooze2', name: 'Ooze 2', xPct: 75.5, yPct: 28.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze' }),
          makeToken({ id: 'tok_a3_ooze3', name: 'Ooze 3', xPct: 71.5, yPct: 29.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze' }),
          makeToken({ id: 'tok_a3_ooze4', name: 'Ooze 4', xPct: 74.5, yPct: 32.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze' }),
        ],
      },
      {
        L2: [
          { id: 'a3_fx_blood_pool', type: 'toxic', x: 72.5, y: 27.5, radius: 8.0, intensity: 1.3, speed: 1.15, opacity: 0.42, color: '#991b1b', label: 'Infected Blood Ooze Pool (L2)' },
          { id: 'a3_fx_thomas_burst', type: 'arcane', x: 72.5, y: 25.0, radius: 4.2, intensity: 1.2, speed: 1.35, opacity: 0.45, color: '#dc2626', label: 'Thomas Split-Jaw Eruption' },
        ],
      }
    ),
    tokens: [],
    updatedAt: NOW,
  },
  {
    sceneId: SCENE_4_ID,
    sceneTitle: 'Act IV — Nighttime Sahuagin Assault (Day 2 Night, APL 5)',
    mapUrl: MAP_URL,
    mapThumbnailUrl: MAP_URL,
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    gridSize: GRID_SIZE,
    gridOpacity: 0.12,
    gridVisible: true,
    isFogVisible: true,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 0.85,
      dimVisionOpacity: 0.45,
      ambientLight: false,
      dmPreviewMode: false,
      showDoorBadges: true,
      visionMode: 'shared',
      lightLevel: 'dim',
    },
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT4_ANIMATED_FEATURES,
    boardWeatherEffect: 'rain',
    dmNotes: [
      'ACT IV — NIGHTTIME SAHUAGIN ASSAULT (Day 2 Night, APL 5)',
      '',
      '[VTT WOW CUES]:',
      '• ROOM ZONE TRAYS: Open M2 (Main Deck) to 1-click "Deploy All" when the Sahuagin climb over the rails (with their oil slick FX!), Q1 for Kalinas, Q2 for Alana, and L4 for detained Gunnar.',
      '• WEATHER & LIGHTING ALREADY LIVE: Rain FX + Dim Night Lighting + Glowing Deck Lanterns are active! Pair with Storm / Naval Combat music in Audio Jukebox.',
      '• INTERACTIVE HAZARD ZONES: Port & Starboard "Shark-Infested Black Waters" Hazard Zones flank the Main Deck rails—use them when Sahuagin grapple & throw crew overboard (DC 12 Str save or 2d6 piercing shark bite + black oil!).',
      '• NO PEACEFUL OPTION: Before players can negotiate with the oil-covered sahuagin, Daniella fires her crossbow to force combat!',
      '',
      'SCALING: APL 5 (staged): 6x Sahuagin, 2x Priestess | APL 6: +1 Water Weird | APL 7: 4x Sahuagin, 1x Priestess, 1x Baron | APL 8: 4x Sahuagin, 2x Priestesses, 1x Baron. Advance to Act V!',
    ].join('\n'),
    walls: SHIP_WALLS,
    roomAnnotations: [
      ...buildZonesForScene(
        SCENE_4_ID,
        {
          M1: makeOsmortonPartyTokens('a4'),
          Q1: [makeToken({ id: 'tok_a4_kalinas', name: 'Kalinas', xPct: 59.5, yPct: 68.5, hp: 58, maxHp: 58, ac: 15, avatarUrl: TOK.kalinas })],
          Q2: [makeToken({ id: 'tok_a4_alana', name: 'Alana', xPct: 87.5, yPct: 68.5, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.alana })],
          L4: [makeToken({ id: 'tok_a4_gunnar', name: 'Gunnar', xPct: 66.5, yPct: 40.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.gunnar })],
          M2: [
            makeToken({ id: 'tok_a4_daniella', name: 'Daniella', xPct: 14.5, yPct: 68.5, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.daniella }),
            makeToken({ id: 'tok_a4_farsi', name: 'Farsi', xPct: 17.5, yPct: 73.5, hp: 24, maxHp: 24, ac: 12, avatarUrl: TOK.farsi }),
            makeToken({ id: 'tok_a4_william', name: 'William', xPct: 17.5, yPct: 63.5, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.william }),
            makeToken({ id: 'tok_a4_sah1', name: 'Sahuagin 1', xPct: 16.0, yPct: 56.0, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_sah2', name: 'Sahuagin 2', xPct: 22.5, yPct: 55.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_sah3', name: 'Sahuagin 3', xPct: 29.5, yPct: 57.0, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_sah4', name: 'Sahuagin 4', xPct: 16.0, yPct: 81.0, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_sah5', name: 'Sahuagin 5', xPct: 22.5, yPct: 81.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_sah6', name: 'Sahuagin 6', xPct: 29.5, yPct: 80.0, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 12, avatarUrl: TOK.sahuagin }),
            makeToken({ id: 'tok_a4_priest1', name: 'Priestess 1', xPct: 26.0, yPct: 60.5, category: 'monster', isMonster: true, hp: 33, maxHp: 33, ac: 12, avatarUrl: TOK.sahuaginPriestess }),
            makeToken({ id: 'tok_a4_priest2', name: 'Priestess 2', xPct: 26.0, yPct: 76.5, category: 'monster', isMonster: true, hp: 33, maxHp: 33, ac: 12, avatarUrl: TOK.sahuaginPriestess }),
          ],
        },
        {
          M2: [
            { id: 'a4_fx_oil_port', type: 'toxic', x: 22, y: 55.5, radius: 6.0, intensity: 0.95, speed: 1.1, opacity: 0.35, color: '#0f766e', label: 'Sahuagin Black Oil Slick (Port)' },
            { id: 'a4_fx_oil_stbd', type: 'toxic', x: 22, y: 80.5, radius: 6.0, intensity: 0.95, speed: 1.1, opacity: 0.35, color: '#0f766e', label: 'Sahuagin Black Oil Slick (Stbd)' },
          ],
        }
      ),
      makeHazard(
        `hz_${SCENE_4_ID}_port_sharks`,
        SCENE_4_ID,
        'Shark-Infested Black Waters (Port)',
        12.0, 48.0, 22.0, 5.0,
        'Sahuagin attempt to grapple and toss crew over the port rail into waiting sharks and infected black oil. Entering requires DC 12 Strength (Athletics) to climb back up, or take 2d6 piercing shark damage and risk black-oil exposure.'
      ),
      makeHazard(
        `hz_${SCENE_4_ID}_stbd_sharks`,
        SCENE_4_ID,
        'Shark-Infested Black Waters (Starboard)',
        12.0, 91.0, 22.0, 5.5,
        'Sahuagin attempt to grapple and toss crew over the starboard rail into waiting sharks and infected black oil. Entering requires DC 12 Strength (Athletics) to climb back up, or take 2d6 piercing shark damage and risk black-oil exposure.'
      ),
    ],
    tokens: [],
    updatedAt: NOW,
  },
  {
    sceneId: SCENE_5_ID,
    sceneTitle: 'Act V — Poison Reveal & Drustan\'s Last Stand (Days 3–4 Climax)',
    mapUrl: MAP_URL,
    mapThumbnailUrl: MAP_URL,
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    gridSize: GRID_SIZE,
    gridOpacity: 0.12,
    gridVisible: true,
    isFogVisible: false,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 0.85,
      dimVisionOpacity: 0.45,
      ambientLight: true,
      dmPreviewMode: false,
      showDoorBadges: true,
      visionMode: 'shared',
      lightLevel: 'dim',
    },
    boardAnimatedEnabled: true,
    boardAnimatedFeatures: ACT5_ANIMATED_FEATURES,
    boardWeatherEffect: 'fog',
    dmNotes: [
      'ACT V — POISON REVEAL & DRUSTAN\'S LAST STAND (Days 3–4 Climax)',
      '',
      '[VTT WOW CUES]:',
      '• ROOM ZONE TRAYS: L2 holds surviving crew, Daniella (Inf), optional Ooze 1–2, and her green Poison Haze FX; L4 holds Gunnar (Inf) & Breakout FX; Q1 holds Kalinas & his Helm Beacon FX. Deploy each room right on cue!',
      '• DAY 3 HANDOUT: Open Handouts and click "Present to Party" on "The Uncharted Lonely Island" when Kalinas proposes marooning the infected (his secret test—watch Daniella pile blame!).',
      '• DAY 3 DINNER REVEAL (TTS Female NPC): Kalinas tearfully accuses Daniella -> deploy her mutated portrait & Poison Haze FX in L2 as she smiles and reveals the slow-acting poison!',
      '• DAY 4 CLIMAX (Audio Jukebox -> Final Boss): Deploy Kalinas & Helm Beacon in Q1 when he threatens to scuttle the ship. Tell all infected PCs their minds snap to survival instincts -> Roll Initiative!',
      '',
      'EPILOGUE IN TERGARON: Cure poison via Paladin/Cleric, priest, or Vileblood Antidote. APL 5 Reward: 1,000 gp & 4,000 XP/player (APL 6: 1,200 gp + +1 weapon; APL 7: 2,000 gp + +1 weapon; APL 8: 2,500 gp + +1 armor). Finish with the "To Be Continued?" jerky-eating townsfolk hook!',
    ].join('\n'),
    walls: SHIP_WALLS,
    roomAnnotations: buildZonesForScene(
      SCENE_5_ID,
      {
        M1: makeOsmortonPartyTokens('a5'),
        Q1: [makeToken({ id: 'tok_a5_kalinas', name: 'Kalinas', xPct: 59.5, yPct: 68.5, hp: 58, maxHp: 58, ac: 15, avatarUrl: TOK.kalinas })],
        L4: [makeToken({ id: 'tok_a5_gunnar_inf', name: 'Gunnar (Inf)', xPct: 66.5, yPct: 40.5, category: 'monster', isMonster: true, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.gunnarMutated, monsterId: 'osmorton-infected-sailor' })],
        L2: [
          makeToken({ id: 'tok_a5_alana', name: 'Alana', xPct: 79.0, yPct: 24.5, hp: 22, maxHp: 22, ac: 13, avatarUrl: TOK.alana }),
          makeToken({ id: 'tok_a5_farsi', name: 'Farsi', xPct: 66.0, yPct: 24.0, hp: 24, maxHp: 24, ac: 12, avatarUrl: TOK.farsi }),
          makeToken({ id: 'tok_a5_william', name: 'William', xPct: 66.0, yPct: 30.0, hp: 16, maxHp: 16, ac: 12, avatarUrl: TOK.william }),
          makeToken({ id: 'tok_a5_daniella_inf', name: 'Daniella (Inf)', xPct: 71.5, yPct: 26.5, category: 'monster', isMonster: true, hp: 44, maxHp: 44, ac: 14, avatarUrl: TOK.daniellaMutated, monsterId: 'osmorton-infected-sailor' }),
          makeToken({ id: 'tok_a5_ooze1', name: 'Ooze 1', xPct: 74.5, yPct: 24.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze', hidden: true }),
          makeToken({ id: 'tok_a5_ooze2', name: 'Ooze 2', xPct: 74.5, yPct: 29.5, category: 'monster', isMonster: true, hp: 22, maxHp: 22, ac: 11, avatarUrl: TOK.lesserOoze, monsterId: 'osmorton-lesser-infected-blood-ooze', hidden: true }),
        ],
      },
      {
        L2: [{ id: 'a5_fx_poison_mess', type: 'toxic', x: 71.5, y: 26.5, radius: 7.5, intensity: 1.1, speed: 0.85, opacity: 0.36, color: '#15803d', label: 'Daniella\'s Poison Haze (L2)' }],
        L4: [{ id: 'a5_fx_brig_breakout', type: 'arcane', x: 66.5, y: 40.5, radius: 4.2, intensity: 1.1, speed: 1.2, opacity: 0.38, color: '#b91c1c', label: 'Infected Gunnar Breakout (L4)' }],
        Q1: [{ id: 'a5_fx_helm_beacon', type: 'torch', x: 59.5, y: 68.5, radius: 6.2, intensity: 1.25, speed: 1.0, opacity: 0.85, color: '#fbbf24', label: 'Drustan\'s Last Stand Helm Beacon' }],
      }
    ),
    tokens: [],
    updatedAt: NOW,
  },
];

const ROOM_DETAILS = buildZonesForScene(SCENE_1_ID)
  .filter((z) => z.type === 'room')
  .map((z) => ({
    roomNumber: z.roomNumber,
    roomName: z.roomName,
    boxedText: z.boxedText,
    dmNotes: z.dmNotes,
    monsters: z.monsters || [],
    treasure: z.treasure || [],
    sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
  }));

const CAMPAIGN_DOC = {
  id: CAMPAIGN_ID,
  campaignId: CAMPAIGN_ID,
  campaignTitle: 'Aboard the Osmorton',
  description: 'A Thing-inspired D&D 5e horror one-shot for Levels 5–8 (Nerzugal Role-Playing), organized into 5 linear story acts (Act I -> Act V) for zero-prep DMing. Play straight through Scenes 1 to 5 as a rescued shipwreck survivor unleashes a shapeshifting neural parasite aboard The Osmorton. Trust no one.',
  createdAt: NOW,
  updatedAt: NOW,
  chapters: [
    {
      chapterId: CHAPTER_ID,
      chapterTitle: 'Chapter 1: Aboard the Osmorton (Acts I–V, Levels 5–8)',
      orderIndex: 0,
      pdfFilename: 'Aboard the Osmorton.pdf',
      handouts: HANDOUTS,
      pdfDigest: {
        adventureTitle: 'Aboard the Osmorton',
        chapterTitle: 'A Horror One-Shot for Levels 5–8',
        pdfFilename: 'Aboard the Osmorton.pdf',
        digestSummary: 'Inspired by The Thing. Play linearly from Act I through Act V: (I) Boarding, Crew Intros & Debris Rescue; (II) Missing Gunnar, Secret Notes #1–#6 & Ship Search; (III) Thomas Exposed & Parasitic Combat; (IV) Nighttime Sahuagin Assault; (V) Lonely Island, Daniella\'s Poison Reveal & Drustan\'s Last Stand.',
        digestedAt: NOW,
        scenes: [
          {
            sceneId: SCENE_0_ID,
            sceneTitle: 'Act 0 — Cinematic Opener: The Osmorton at Sea',
            summary: 'Atmospheric splash screen for the Adventure Introduction, Crew Roster handout, and Audio Jukebox setup before revealing the 4-deck ship map.',
            keyNpcs: ['Kalinas Drustran', 'Daniella Drustran'],
            roomNumbers: [],
          },
          {
            sceneId: SCENE_1_ID,
            sceneTitle: 'Act I — All Aboard & The Debris Rescue (Days 1–2 Morning)',
            summary: 'Boarding, crew introductions, pleasant Day 1, Day 2 debris rescue (Daniella & Thomas infected), and skull eruption.',
            keyNpcs: ['Kalinas Drustran', 'Daniella Drustran', 'Alana Mithraisel', 'Farsi Stonecutter', 'Thomas Regania', 'William Torrund', 'Gunnar Torrund'],
            roomNumbers: ['M1', 'M2', 'M3', 'L2', 'Q1', 'Q2'],
          },
          {
            sceneId: SCENE_2_ID,
            sceneTitle: 'Act II — Missing Gunnar & Secret Search (Day 2 Lunch)',
            summary: 'Lunchtime red flags, deal Secret Notes #1–#6 privately, FoW exploration search top-to-bottom to find hidden Gunnar in Hold H3.',
            keyNpcs: ['Thomas Regania', 'William Torrund', 'Gunnar Torrund'],
            roomNumbers: ['L2', 'L3', 'H1', 'H2', 'H3'],
          },
          {
            sceneId: SCENE_3_ID,
            sceneTitle: 'Act III — Thomas Exposed: Parasitic Combat (Day 2 Afternoon)',
            summary: 'Mess Hall crew meeting exposes Thomas -> jaw splits -> 1x Infected Sailor, 4x Lesser Infected Blood Oozes, 1x Spined Devil -> Gunnar locked in L4.',
            keyNpcs: ['Thomas Regania', 'Kalinas Drustran', 'Daniella Drustran', 'Gunnar Torrund'],
            roomNumbers: ['L2', 'L4'],
          },
          {
            sceneId: SCENE_4_ID,
            sceneTitle: 'Act IV — Nighttime Sahuagin Assault (Day 2 Night, APL 5)',
            summary: 'Rain-swept nighttime ambush on Main Deck; Daniella shoots to prevent parley; 6x Sahuagin + 2x Priestesses board rails while Gunnar sits in L4.',
            keyNpcs: ['Daniella Drustran', 'Kalinas Drustran'],
            roomNumbers: ['M2', 'Q1', 'L4'],
          },
          {
            sceneId: SCENE_5_ID,
            sceneTitle: 'Act V — Poison Reveal & Drustan\'s Last Stand (Days 3–4 Climax)',
            summary: 'Lonely Island bluff, Daniella\'s slow-acting poison reveal, Kalinas threatens to scuttle the ship from Helm Q1 -> Final Battle against all infected.',
            keyNpcs: ['Kalinas Drustran', 'Daniella Drustran', 'Gunnar Torrund'],
            roomNumbers: ['L2', 'Q1', 'L4', 'M2'],
          },
        ],
        rooms: ROOM_DETAILS,
        storyBeats: STORY_BEATS,
        generalFeatures: GENERAL_FEATURES,
        roamingEncounters: ROAMING_ENCOUNTERS,
        npcs: NPCS,
        handouts: HANDOUTS,
      },
      scenes: SCENES,
    },
  ],
};

async function run() {
  const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
  const firebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  const auth = getAuth(app);
  try {
    await signInAnonymously(auth);
  } catch (e) {
    console.warn('Anon auth warning (continuing):', e?.message || e);
  }

  // 1. Upsert Custom & Encounter Monsters into Firestore `monsters` collection
  for (const monster of CUSTOM_MONSTERS) {
    await setDoc(doc(db, 'monsters', monster.monsterId), monster, { merge: true });
    console.log(`✅ Monster saved: ${monster.name} (${monster.monsterId})`);
  }

  // 2. Crew Allies are bundled permanently in src/data/defaultAllies.ts
  console.log(`ℹ️ 7 Osmorton Crew Allies bundled in src/data/defaultAllies.ts (${CREW_ALLIES.length} entries)`);

  // 3. Upsert Campaign document into Firestore `campaigns` collection
  await setDoc(doc(db, 'campaigns', CAMPAIGN_ID), CAMPAIGN_DOC);
  console.log(`✅ Campaign saved: ${CAMPAIGN_DOC.campaignTitle} (${CAMPAIGN_ID})`);
  console.log(`   Scenes (${SCENES.length}):`, SCENES.map((s) => `${s.sceneTitle} [${s.roomAnnotations.length} zones/badges, ${s.walls.length} walls/doors, ${s.tokens.length} tokens]`));
  console.log(`   Handouts (${HANDOUTS.length}):`, HANDOUTS.map((h) => h.title));
  console.log(`   Story Beats (${STORY_BEATS.length}) | NPCs (${NPCS.length}) | General Features (${GENERAL_FEATURES.length})`);
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Osmorton ingestion failed:', err);
  process.exit(1);
});
