import { Character } from '../types/character';

export const CHARACTER_TOKEN_IMAGES: Record<string, string> = {
  'varrak': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Varrak.png/:/rs=w:1440,h:1440',
  'brannoc': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Brannoc.png/:/rs=w:1440,h:1440',
  'aziza': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Aziza.png/:/rs=w:1440,h:1440',
  'noctua': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Noctua.png/:/rs=w:1440,h:1440',
  'noctua shadowclaw': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Noctua.png/:/rs=w:1440,h:1440',
  'aggie': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Aggie.png/:/rs=w:1440,h:1440',
  'aggapanthus': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Aggie.png/:/rs=w:1440,h:1440',
  'burmi': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Burmi.png/:/rs=w:1440,h:1440',
  'rowan': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Rowan.png/:/rs=w:1440,h:1440',
  'rowan zett': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Rowan.png/:/rs=w:1440,h:1440',
  'stavros': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/DwarfStavros.jpg/:/rs=w:1440,h:1440',
  'stavros thurston': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/DwarfStavros.jpg/:/rs=w:1440,h:1440',
  'sylas': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Brannoc.png/:/rs=w:1440,h:1440',
  'sylas gleeblood': 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Brannoc.png/:/rs=w:1440,h:1440',
  'arameng': 'https://www.dndbeyond.com/avatars/17/368/636377878055945748.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'arameng of rosslandia': 'https://www.dndbeyond.com/avatars/17/368/636377878055945748.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'etho': 'https://www.dndbeyond.com/avatars/43901/181/1581111423-80588084.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'etho corvellion': 'https://www.dndbeyond.com/avatars/43901/181/1581111423-80588084.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'zal-tan': 'https://www.dndbeyond.com/avatars/10080/68/637233785467106744.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'zaltan': 'https://www.dndbeyond.com/avatars/10080/68/637233785467106744.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  "g'aiah": 'https://www.dndbeyond.com/avatars/51499/925/1581111423-152250633.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'gaiah': 'https://www.dndbeyond.com/avatars/51499/925/1581111423-152250633.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
  'mayo': 'https://i.ibb.co/nNm5TBg2/Mayo.gif',
  'rum': '/assets/tokens/osmorton/rum_polar_bear.jpg',
  'rum ("rumble")': '/assets/tokens/osmorton/rum_polar_bear.jpg',
  'rumble': '/assets/tokens/osmorton/rum_polar_bear.jpg',
  'percy': '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  'persephone': '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  'persephone marigold dawnblossom': '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  'dawnblossom': '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
  'gadgmoid': '/assets/tokens/osmorton/detective_gadgmoid.jpg',
  'detective gadgmoid': '/assets/tokens/osmorton/detective_gadgmoid.jpg',
  'ipax': '/assets/tokens/osmorton/ipax.jpg',
  'wulken': '/assets/tokens/osmorton/wulken_haverstaad.jpg',
  'wulken haverstaad': '/assets/tokens/osmorton/wulken_haverstaad.jpg',
  'haverstaad': '/assets/tokens/osmorton/wulken_haverstaad.jpg',
  'bracken': '/assets/tokens/osmorton/bracken_merryweather.jpg',
  'bracken merryweather': '/assets/tokens/osmorton/bracken_merryweather.jpg',
  'merryweather': '/assets/tokens/osmorton/bracken_merryweather.jpg'
};

export function getCharacterTokenUrl(name: string, customAvatarUrl?: string): string {
  // If the character has a custom avatar URL (uploaded image, data URI, or server URL), PREFER IT!
  if (customAvatarUrl && typeof customAvatarUrl === 'string' && customAvatarUrl.trim() !== '') {
    // Ignore only old legacy placeholder URLs from previous dummy data
    const isLegacyPlaceholder = customAvatarUrl.includes('i.ibb.co/6R3k0jQ') ||
      customAvatarUrl.includes('i.ibb.co/3s87h0k') ||
      customAvatarUrl.includes('i.ibb.co/1n5b6k2') ||
      customAvatarUrl.includes('i.ibb.co/7v9k2m1') ||
      customAvatarUrl.includes('i.ibb.co/4p6v8h7');
    if (!isLegacyPlaceholder) {
      return customAvatarUrl;
    }
  }

  if (!name) return customAvatarUrl || CHARACTER_TOKEN_IMAGES['varrak'];
  const key = name.toLowerCase().trim();
  if (CHARACTER_TOKEN_IMAGES[key]) {
    return CHARACTER_TOKEN_IMAGES[key];
  }
  for (const [k, url] of Object.entries(CHARACTER_TOKEN_IMAGES)) {
    if (key.includes(k) || k.includes(key)) {
      return url;
    }
  }
  return customAvatarUrl || CHARACTER_TOKEN_IMAGES['varrak'];
}

/**
 * Formats a character token's display name so only the character's first name
 * is shown beneath their token (and always displays "Aggie" for Aggapanthus/Aggie).
 * Non-character tokens (monsters, allies, conditions) keep their full name.
 */
export function getCharacterTokenDisplayName(rawName?: string, isCharacter: boolean = true): string {
  if (!rawName || typeof rawName !== 'string') return 'Token';
  const trimmed = rawName.trim();
  if (!trimmed) return 'Token';

  const lower = trimmed.toLowerCase();
  if (lower.includes('aggie') || lower.includes('aggapanthus')) {
    return 'Aggie';
  }

  if (!isCharacter) {
    return trimmed;
  }

  const first = trimmed.split(/[\s"(]+/)[0];
  return first || trimmed;
}

export const DEFAULT_CHARACTERS: Character[] = [
  {
    id: 'char_varrak',
    ddbCharacterId: 146614740,
    name: 'Varrak "Onikuma" of Sky Veil Clan',
    race: 'Goliath',
    classLevel: 'Barbarian 6',
    background: 'Soldier',
    alignment: 'Neutral',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Varrak.png/:/rs=w:1440,h:1440',
    ac: 17,
    hp: 65,
    maxHp: 65,
    tempHp: 0,
    hitDice: '6d12',
    speed: '45 ft. (Walking)',
    initiativeBonus: 2,
    proficiencyBonus: 3,
    passivePerception: 12,
    passiveInsight: 9,
    passiveInvestigation: 9,
    stats: { str: 20, dex: 14, con: 15, int: 8, wis: 8, cha: 10 },
    savingThrows: { str: '+8', dex: '+2', con: '+5', int: '-1', wis: '-1', cha: '+0' },
    savingThrowModifiers: 'Advantage on STR while Rage is active. Advantage on DEX unless you are Incapacitated.',
    skillsList: [
      { name: 'Acrobatics', bonus: '+2', proficient: false },
      { name: 'Animal Handling', bonus: '-1', proficient: false },
      { name: 'Arcana', bonus: '-1', proficient: false },
      { name: 'Athletics', bonus: '+8', proficient: true },
      { name: 'Deception', bonus: '+0', proficient: false },
      { name: 'History', bonus: '-1', proficient: false },
      { name: 'Insight', bonus: '-1', proficient: false },
      { name: 'Intimidation', bonus: '+3', proficient: true },
      { name: 'Investigation', bonus: '-1', proficient: false },
      { name: 'Medicine', bonus: '-1', proficient: false },
      { name: 'Nature', bonus: '-1', proficient: false },
      { name: 'Perception', bonus: '+2', proficient: true },
      { name: 'Performance', bonus: '+0', proficient: false },
      { name: 'Persuasion', bonus: '+0', proficient: false },
      { name: 'Religion', bonus: '-1', proficient: false },
      { name: 'Sleight of Hand', bonus: '+2', proficient: false },
      { name: 'Stealth', bonus: '+2', proficient: false },
      { name: 'Survival', bonus: '+2', proficient: true }
    ],
    defenses: {
      resistances: ['Bludgeoning (while raging)', 'Piercing (while raging)', 'Slashing (while raging)'],
      immunities: ['Charmed (Mindless Rage)', 'Frightened (Mindless Rage)', 'Critical Hits (Adamantine Armor)'],
      vulnerabilities: [],
      conditionImmunities: ['Charmed', 'Frightened']
    },
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Shields'],
      weapons: ['Martial Weapons', 'Simple Weapons'],
      tools: ['Dice Set', "Smith's Tools"],
      languages: ['Common', 'Giant', 'Gnomish']
    },
    actions: [
      {
        name: 'Greataxe, +1',
        type: 'melee',
        hitBonus: '+9',
        damage: '1d12+8 Slashing',
        notes: 'Martial, Heavy, Two-Handed, Cleave',
        description: 'Melee weapon attack. Cleave: Once per turn if you hit, make another melee attack against second creature within 5 ft.'
      },
      {
        name: 'Handaxe',
        type: 'melee/thrown',
        hitBonus: '+8',
        damage: '1d6+7 Slashing',
        notes: 'Simple, Light, Thrown, Vex, Range 20/60',
        description: 'Can be thrown up to 20/60 ft.'
      },
      {
        name: 'Unarmed Strike',
        type: 'melee',
        hitBonus: '+8',
        damage: '8 Bludgeoning',
        notes: '',
        description: 'Standard unarmed combat attack.'
      }
    ],
    bonusActions: [
      {
        name: 'Activate Large Form',
        source: 'Goliath Species (1/Long Rest)',
        description: 'Change size to Large for 10 minutes. Advantage on Strength checks, Speed increases by 10 ft.'
      },
      {
        name: 'Cloud’s Jaunt',
        source: 'Cloud Giant Ancestry (3/Long Rest)',
        description: 'Magically teleport up to 30 ft. to an unoccupied space you can see.'
      },
      {
        name: 'Rage (Enter)',
        source: 'Barbarian (4/Long Rest)',
        description: 'Enter rage as a bonus action. Gain +2 damage, advantage on STR checks/saves, and resistance to bludgeoning, piercing, and slashing damage.'
      },
      {
        name: 'Extend Rage',
        source: 'Barbarian',
        description: 'Extend your rage until the end of your next turn.'
      }
    ],
    reactions: [
      {
        name: 'Opportunity Attack',
        description: 'Make 1 melee weapon attack when a hostile creature leaves your reach.'
      }
    ],
    specialFeatures: [
      {
        category: 'Barbarian Features',
        name: 'Reckless Attack',
        description: 'Advantage on melee weapon attack rolls using Strength during this turn; attacks against you have advantage until next turn.'
      },
      {
        category: 'Barbarian Features',
        name: 'Frenzy (Path of the Berserker)',
        description: 'If Reckless Attack while Rage is active, deal extra 2d6 damage to the first target hit.'
      },
      {
        category: 'Barbarian Features',
        name: 'Mindless Rage',
        description: 'Immunity to Charmed and Frightened conditions while Rage is active.'
      },
      {
        category: 'Species Traits',
        name: 'Powerful Build',
        description: 'Advantage on checks to end Grappled condition. Count as one size larger for carrying capacity.'
      },
      {
        category: 'Feats',
        name: 'Savage Attacker',
        description: 'Once per turn when hitting with a weapon, roll damage dice twice and use higher result.'
      }
    ],
    equipment: [
      { name: 'Stone of Good Luck (Luckstone)', quantity: 1, weight: '--', isAttuned: true },
      { name: 'Adamantine Half Plate', quantity: 1, weight: '40 lb.', isAttuned: false },
      { name: 'Greataxe, +1', quantity: 1, weight: '7 lb.', isAttuned: false },
      { name: 'Potion of Healing', quantity: 2, weight: '1 lb.', isAttuned: false },
      { name: 'Gem of Brightness', quantity: 1, weight: '--', isAttuned: true },
      { name: 'Periapt of Wound Closure', quantity: 1, weight: '--', isAttuned: true },
      { name: 'Handaxe', quantity: 3, weight: '6 lb.', isAttuned: false },
      { name: 'Trident', quantity: 1, weight: '4 lb.', isAttuned: false }
    ],
    currency: {
      cp: 0,
      sp: 0,
      ep: 0,
      gp: 4335,
      pp: 0
    },
    roleplay: {
      gender: 'Male',
      age: '27',
      size: 'Medium',
      height: "8'0\"",
      weight: '340 lb',
      faith: 'Tempus',
      skin: 'Grey skin with tribal tattoos',
      eyes: 'Bright Blue',
      hair: 'None',
      personalityTraits: 'Thinking is for other people. I prefer action. I can stare down a hell hound without flinching. I enjoy being strong and like breaking things.',
      ideals: "Sincerity. There's no good in pretending to be something I'm not. (Neutral)",
      bonds: "I'll never forget the crushing defeat my company suffered or the enemies who dealt it.",
      flaws: 'My hatred of my enemies is blind and unreasoning.',
      backstory: 'Veteran Goliath soldier of the Sky Veil Clan. Reared in the unforgiving peaks and hardened on the frontlines.'
    },
    features: [
      'Rage (4/Long Rest, +2 Dmg)',
      'Reckless Attack',
      'Path of the Berserker (Frenzy +2d6)',
      'Mindless Rage (Charmed/Frightened Immunity)',
      'Extra Attack',
      'Fast Movement (+10 ft)',
      'Danger Sense (Adv on DEX saves)',
      'Cloud’s Jaunt (30ft Teleport 3/LR)',
      'Large Form (1/LR)',
      'Powerful Build',
      'Savage Attacker',
      'Weapon Mastery (Greataxe Cleave, Trident Topple)'
    ],
    spells: [],
    notes: 'Stalwart frontline Goliath Barbarian. Deals massive Greataxe damage with Cleave and Frenzy, teleports with Cloud’s Jaunt, and resists physical damage while raging with Adamantine critical hit immunity.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_brannoc',
    name: 'Brannoc',
    race: 'Dwarf',
    classLevel: 'Paladin 5',
    background: 'Noble',
    alignment: 'Lawful Good',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Brannoc.png/:/rs=w:1440,h:1440',
    ac: 18,
    hp: 44,
    maxHp: 44,
    speed: '25 ft.',
    initiativeBonus: 0,
    proficiencyBonus: 3,
    passivePerception: 11,
    stats: { str: 16, dex: 10, con: 14, int: 10, wis: 12, cha: 16 },
    savingThrows: { str: '+3', dex: '+0', con: '+2', int: '+0', wis: '+4', cha: '+6' },
    defenses: {
      resistances: ['Poison (Dwarven Resilience)'],
      immunities: ['Disease (Divine Health)']
    },
    actions: [
      {
        name: 'Warhammer, +1',
        type: 'melee',
        hitBonus: '+7',
        damage: '1d8+4 Bludgeoning',
        notes: 'Versatile (1d10+4), Push',
        description: 'Holy warhammer imbued with radiant authority.'
      },
      {
        name: 'Javelin',
        type: 'melee/thrown',
        hitBonus: '+6',
        damage: '1d6+3 Piercing',
        notes: 'Thrown (30/120)',
        description: 'Standard thrown javelin.'
      }
    ],
    bonusActions: [
      {
        name: 'Divine Smite',
        source: 'Paladin',
        description: 'Expend a spell slot when hitting with a melee weapon attack to deal 2d8 radiant damage (+1d8 per slot level above 1st).'
      },
      {
        name: 'Lay on Hands (25 pts)',
        source: 'Paladin',
        description: 'Touch a creature to restore hit points from your pool of 25 HP, or expend 5 HP to cure a disease or neutralize a poison.'
      }
    ],
    features: ['Divine Smite', 'Lay on Hands (25 pts)', 'Divine Health', 'Channel Divinity', 'Aura of Protection', 'Extra Attack'],
    spells: ['Bless', 'Cure Wounds', 'Shield of Faith', 'Command', 'Divine Smite', 'Wrathful Smite', 'Thunderous Smite', 'Branding Smite', 'Aid', 'Lesser Restoration'],
    notes: 'Devoted holy knight wielding Warhammer and Shield, protecting allies with divine aura.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_aziza',
    ddbCharacterId: 27571081,
    name: 'Aziza',
    race: 'Human',
    classLevel: 'Fighter 15',
    background: 'Soldier',
    alignment: 'Neutral Good',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Aziza.png/:/rs=w:1440,h:1440',
    ac: 21,
    hp: 95,
    maxHp: 109,
    speed: '30 ft.',
    initiativeBonus: 4,
    proficiencyBonus: 5,
    passivePerception: 10,
    stats: { str: 20, dex: 19, con: 12, int: 12, wis: 11, cha: 11 },
    actions: [
      {
        name: 'Longsword, +2',
        type: 'melee',
        hitBonus: '+12',
        damage: '1d8+7 Slashing',
        notes: 'Versatile (1d10+7), Weapon Bond',
        description: 'Bonded Eldritch Knight longsword.'
      },
      {
        name: 'Longbow, +1',
        type: 'ranged',
        hitBonus: '+10',
        damage: '1d8+5 Piercing',
        notes: 'Range 150/600',
        description: 'Martial ranged weapon.'
      }
    ],
    bonusActions: [
      {
        name: 'Second Wind',
        source: 'Fighter (1/Short Rest)',
        description: 'Regain 1d10 + 15 hit points as a bonus action.'
      },
      {
        name: 'War Magic Attack',
        source: 'Eldritch Knight',
        description: 'When you use your action to cast a cantrip, you can make one weapon attack as a bonus action.'
      }
    ],
    features: [
      'Second Wind',
      'Action Surge',
      'Extra Attack (x3)',
      'Indomitable',
      'War Magic',
      'Eldritch Strike',
      'Arcane Charge',
      'Weapon Bond',
      'Martial Adept (Precision Attack, Disarming Attack)',
      'Sentinel',
      'War Caster',
      'Dual Wielder'
    ],
    spells: [
      'Blade Ward',
      'Booming Blade',
      'Fire Bolt',
      'Light',
      'Absorb Elements',
      'Chromatic Orb',
      'Magic Missile',
      'Shield',
      'Thunderwave',
      'Mirror Image',
      'Scorching Ray',
      'Misty Step',
      'Shatter',
      'Daylight',
      'Fireball',
      'Haste',
      'Lightning Bolt',
      'Counterspell',
      'Sending'
    ],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: NorahTheExplorah. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_noctua',
    ddbCharacterId: 147334187,
    name: 'Noctua Shadowclaw',
    ddbCampaignId: '6738033',
    ddbCampaignTitle: 'Keys from the Golden Vault',
    playerName: 'Player',
    race: 'Owlin',
    classLevel: 'Ranger 5 / Rogue 2',
    background: 'Sage',
    alignment: 'Neutral',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Noctua.png/:/rs=w:1440,h:1440',
    ac: 17,
    hp: 58,
    maxHp: 58,
    speed: '30 ft.',
    initiativeBonus: 5,
    proficiencyBonus: 3,
    passivePerception: 13,
    stats: { str: 8, dex: 20, con: 14, int: 10, wis: 16, cha: 8 },
    savingThrows: { str: '+2', dex: '+6', con: '+2', int: '+1', wis: '+2', cha: '+0' },
    actions: [
      {
        name: 'Longbow, +1',
        type: 'ranged',
        hitBonus: '+11',
        damage: '1d8+6 Piercing',
        notes: 'Range 150/600, Archery (+2)',
        description: 'Precision longbow strike from the shadows.'
      },
      {
        name: 'Shortsword, +1',
        type: 'melee',
        hitBonus: '+9',
        damage: '1d6+6 Piercing',
        notes: 'Finesse, Light, Vex',
        description: 'Quick finesse blade.'
      }
    ],
    bonusActions: [
      {
        name: 'Cunning Action (Dash / Disengage / Hide)',
        source: 'Rogue',
        description: 'Take the Dash, Disengage, or Hide action as a bonus action.'
      }
    ],
    features: ['Sneak Attack', 'Expertise', 'Archery Style', 'Cunning Action', 'Favored Foe'],
    spells: ["Hunter's Mark", 'Pass without Trace', 'Cure Wounds', 'Ensnaring Strike', 'Zephyr Strike', 'Goodberry', 'Fog Cloud', 'Silence'],
    notes: 'Stealthy rogue-ranger and agile scout of the Golden Vault.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_burmi',
    ddbCharacterId: 57022089,
    name: 'Burmi',
    race: 'Half-Orc',
    classLevel: 'Monk 15',
    background: 'Hermit',
    alignment: 'Lawful Good',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Burmi.png/:/rs=w:1440,h:1440',
    ac: 19,
    hp: 109,
    maxHp: 123,
    speed: '30 ft.',
    initiativeBonus: 4,
    proficiencyBonus: 5,
    passivePerception: 11,
    stats: { str: 14, dex: 18, con: 16, int: 10, wis: 13, cha: 8 },
    actions: [
      {
        name: 'Martial Arts Unarmed Strike',
        type: 'melee',
        hitBonus: '+10',
        damage: '1d10+5 Bludgeoning',
        notes: 'Ki-Empowered Strikes (Magical)',
        description: 'Master-level unarmed strike.'
      },
      {
        name: 'Quarterstaff, +1',
        type: 'melee',
        hitBonus: '+10',
        damage: '1d10+5 Bludgeoning',
        notes: 'Monk Weapon, Versatile',
        description: 'Reinforced monk staff.'
      }
    ],
    bonusActions: [
      {
        name: 'Flurry of Blows',
        source: 'Monk (1 Ki)',
        description: 'Immediately after you take the Attack action on your turn, spend 1 ki point to make two unarmed strikes as a bonus action.'
      },
      {
        name: 'Patient Defense',
        source: 'Monk (1 Ki)',
        description: 'Spend 1 ki point to take the Dodge action as a bonus action on your turn.'
      },
      {
        name: 'Step of the Wind',
        source: 'Monk (1 Ki)',
        description: 'Spend 1 ki point to take the Disengage or Dash action as a bonus action on your turn, and your jump distance is doubled for the turn.'
      }
    ],
    features: ['Flurry of Blows', 'Patient Defense', 'Step of the Wind', 'Stunning Strike', 'Evasion', 'Diamond Soul', 'Relentless Endurance'],
    spells: [],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: Perethorn. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_aggie',
    ddbCharacterId: 158502126,
    name: 'Aggapanthus (Aggie)',
    race: 'Rock Gnome',
    classLevel: 'Artificer 7',
    background: 'Guild Artisan',
    alignment: 'Neutral Good',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Aggie.png/:/rs=w:1440,h:1440',
    ac: 22,
    hp: 52,
    maxHp: 52,
    speed: '25 ft.',
    initiativeBonus: 2,
    proficiencyBonus: 3,
    passivePerception: 14,
    stats: { str: 10, dex: 14, con: 16, int: 18, wis: 12, cha: 10 },
    savingThrows: { str: '+0', dex: '+2', con: '+6', int: '+7', wis: '+1', cha: '+0' },
    actions: [
      {
        name: 'Thunder Gauntlets',
        type: 'melee',
        hitBonus: '+7',
        damage: '1d8+4 Thunder',
        notes: 'Armorer Weapon (INT), Taunt',
        description: 'Each of the armor\'s gauntlets counts as a simple melee weapon. A creature hit by the gauntlet has disadvantage on attack rolls against targets other than you.'
      },
      {
        name: 'Lightning Launcher',
        type: 'ranged',
        hitBonus: '+7',
        damage: '2d6+4 Lightning',
        notes: 'Range 90/300 (INT)',
        description: 'A gemlike node on your chest or fist launches bolts of lightning.'
      }
    ],
    reactions: [
      {
        name: 'Flash of Genius',
        description: 'When you or another creature you can see within 30 feet of you makes an ability check or a saving throw, use your reaction to add your Intelligence modifier (+4) to the roll.'
      }
    ],
    features: ['Infuse Item', 'The Right Tool for the Job', 'Flash of Genius', 'Tool Expertise', 'Gnome Cunning'],
    spells: ['Guidance', 'Fire Bolt', 'Mage Hand', 'Cure Wounds', 'Faerie Fire', 'Shield', 'Absorb Elements', 'Sanctuary', 'Thunderwave', 'Magic Missile', 'Heat Metal', 'Shatter', 'Web', 'Invisibility', 'Lesser Restoration', 'Vortex Warp', 'Mirror Image'],
    notes: 'Campaign: Keys from the Golden Vault. Player: TotoMojo. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_rowan',
    ddbCharacterId: 146533824,
    name: 'Rowan Zett',
    race: 'Human',
    classLevel: 'Bard 7',
    background: 'Entertainer',
    alignment: 'Neutral Good',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Rowan.png/:/rs=w:1440,h:1440',
    ac: 14,
    hp: 45,
    maxHp: 45,
    speed: '30 ft.',
    initiativeBonus: 3,
    proficiencyBonus: 3,
    passivePerception: 15,
    stats: { str: 10, dex: 16, con: 14, int: 12, wis: 14, cha: 18 },
    savingThrows: { str: '+0', dex: '+6', con: '+2', int: '+1', wis: '+2', cha: '+7' },
    actions: [
      {
        name: 'Rapier, +1',
        type: 'melee',
        hitBonus: '+7',
        damage: '1d8+4 Piercing',
        notes: 'Finesse',
        description: 'Elegant dueling rapier.'
      },
      {
        name: 'Shortbow',
        type: 'ranged',
        hitBonus: '+6',
        damage: '1d6+3 Piercing',
        notes: 'Range 80/320',
        description: 'Light ranged bow.'
      }
    ],
    bonusActions: [
      {
        name: 'Bardic Inspiration (d8)',
        source: 'Bard (4/Short Rest)',
        description: 'Inspire a creature within 60 ft with a d8 Bardic Inspiration die.'
      }
    ],
    features: ['Bardic Inspiration (d8)', 'Jack of All Trades', 'Song of Rest (d6)', 'Font of Inspiration', 'Countercharm'],
    spells: ['Vicious Mockery', 'Minor Illusion', 'Message', 'Prestidigitation', 'Dissonant Whispers', 'Healing Word', 'Cure Wounds', 'Faerie Fire', 'Silvery Barbs', 'Thunderwave', 'Shatter', 'Hold Person', 'Invisibility', 'Hypnotic Pattern', 'Dispel Magic', 'Polymorph', 'Dimension Door', 'Greater Invisibility'],
    notes: 'Campaign: Keys from the Golden Vault. Player: Perethorn. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_stavros',
    ddbCharacterId: 27463658,
    name: 'Stavros Thurston',
    race: 'Hill Dwarf',
    classLevel: 'Cleric 15',
    background: 'Acolyte',
    alignment: 'Lawful Neutral',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/DwarfStavros.jpg/:/rs=w:1440,h:1440',
    ac: 26,
    hp: 110,
    maxHp: 138,
    speed: '25 ft.',
    initiativeBonus: -1,
    proficiencyBonus: 5,
    passivePerception: 17,
    stats: { str: 16, dex: 8, con: 16, int: 8, wis: 25, cha: 10 },
    defenses: {
      resistances: ['Poison (Dwarven Resilience)']
    },
    actions: [
      {
        name: 'Mace of Disruption',
        type: 'melee',
        hitBonus: '+8',
        damage: '1d6+3 Bludgeoning',
        notes: 'Equipped Weapon • +2d6 Radiant vs Fiends/Undead, 20ft Bright Light',
        description: 'Rare Mace. Sheds bright light in a 20-foot radius. Deals an extra 2d6 radiant damage to Fiends and Undead (DC 15 WIS save if reduced to 25 HP or fewer or destroyed/frightened).'
      },
      {
        name: 'Warhammer, +1',
        type: 'melee',
        hitBonus: '+9',
        damage: '1d8+4 Bludgeoning',
        notes: 'Equipped Weapon • Versatile (1d10+4)',
        description: 'Dwarven warhammer blessed with divine radiance.'
      },
      {
        name: "Devotee's Censer",
        type: 'melee',
        hitBonus: '+8',
        damage: '1d8+3 Bludgeoning',
        notes: 'Equipped Weapon • Rare Flail (+1d8 Radiant, 10ft Healing Incense)',
        description: "Rare Flail. Deals an extra 1d8 radiant damage on hit. Speak the command word as a bonus action (1/Dawn) to emanate a 10-ft cloud of Healing Incense for 1 minute (1d4 healing at the start of each turn)."
      }
    ],
    features: [
      'Channel Divinity',
      'Destroy Undead (CR 3)',
      'Divine Intervention',
      'Dwarven Toughness',
      'Book of Exalted Deeds (Enlightened Magic: Any spell slot expended counts as 1 level higher; Halo of Protection, +1 AC, Advantage on Good Persuasion)'
    ],
    spells: [
      'Sacred Flame',
      'Toll the Dead',
      'Guidance',
      'Light',
      'Thaumaturgy',
      'Cure Wounds',
      'Bless',
      'Healing Word',
      'Sanctuary',
      'Shield of Faith',
      'Command',
      'Spiritual Weapon',
      'Hold Person',
      'Warding Bond',
      'Silence',
      'Lesser Restoration',
      'Aid',
      'Spirit Guardians',
      'Revivify',
      'Mass Healing Word',
      'Beacon of Hope',
      'Dispel Magic',
      'Stone Shape',
      'Banishment',
      'Death Ward',
      'Guardian of Faith',
      'Mass Cure Wounds',
      'Holy Weapon',
      'Flame Strike',
      'Greater Restoration',
      'Heal',
      'Blade Barrier',
      'Sunbeam',
      "Heroes' Feast",
      'Fire Storm',
      'Divine Word',
      'Holy Aura',
      'Sunburst'
    ],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: SWITCH540. Attuned Artifact: Book of Exalted Deeds (Enlightened Magic grants +1 effective slot level to all cast spells). Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_mayo',
    name: 'Mayo',
    race: 'Tabaxi',
    classLevel: 'Bard 5',
    background: 'Entertainer',
    alignment: 'Chaotic Good',
    avatarUrl: 'https://i.ibb.co/nNm5TBg2/Mayo.gif',
    ac: 14,
    hp: 34,
    maxHp: 34,
    speed: '30 ft.',
    initiativeBonus: 3,
    proficiencyBonus: 3,
    passivePerception: 13,
    stats: { str: 8, dex: 16, con: 12, int: 12, wis: 10, cha: 18 },
    savingThrows: { str: '-1', dex: '+6', con: '+1', int: '+1', wis: '+0', cha: '+7' },
    actions: [
      {
        name: 'Rapier',
        type: 'melee',
        hitBonus: '+6',
        damage: '1d8+3 Piercing',
        notes: 'Finesse',
        description: 'Quick feline rapier lunge.'
      },
      {
        name: 'Cat’s Claws',
        type: 'melee',
        hitBonus: '+6',
        damage: '1d4+3 Slashing',
        notes: 'Tabaxi Natural Weapon',
        description: 'Sharp retractable claws.'
      }
    ],
    bonusActions: [
      {
        name: 'Bardic Inspiration (d8)',
        source: 'Bard (4/Short Rest)',
        description: 'Inspire an ally within 60 ft with a d8 Bardic Inspiration die.'
      }
    ],
    reactions: [
      {
        name: 'Cutting Words',
        description: 'Expend one use of Bardic Inspiration (d8) to subtract the roll from an enemy\'s attack roll, ability check, or damage roll within 60 ft.'
      }
    ],
    features: ['Bardic Inspiration (d8)', 'Jack of All Trades', 'Song of Rest (d6)', 'College of Lore Cutting Words'],
    spells: ['Vicious Mockery', 'Minor Illusion', 'Prestidigitation', 'Dissonant Whispers', 'Healing Word', 'Cure Wounds', 'Faerie Fire', 'Thunderwave', 'Shatter', 'Invisibility', 'Hold Person', 'Hypnotic Pattern', 'Dispel Magic'],
    notes: 'Agile feline minstrel who inspires party members with witty ballads and disorients foes with mockery.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_sylas',
    ddbCharacterId: 158983142,
    name: 'Sylas Gleeblood',
    race: 'Fairy',
    classLevel: 'Blood Hunter 4 / Warlock 2',
    background: 'Charlatan',
    alignment: 'Chaotic Neutral',
    avatarUrl: 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Brannoc.png/:/rs=w:1440,h:1440',
    ac: 14,
    hp: 65,
    maxHp: 65,
    speed: '30 ft.',
    initiativeBonus: 3,
    proficiencyBonus: 3,
    passivePerception: 14,
    stats: { str: 8, dex: 16, con: 14, int: 14, wis: 12, cha: 16 },
    savingThrows: { str: '-1', dex: '+6', con: '+2', int: '+5', wis: '+4', cha: '+6' },
    actions: [
      {
        name: 'Crimson Rite Rapier',
        type: 'melee',
        hitBonus: '+6',
        damage: '1d8+3 Piercing + 1d4 Lightning',
        notes: 'Finesse, Crimson Rite of the Storm',
        description: 'Rapier imbued with hemocraft lightning energy.'
      },
      {
        name: 'Hand Crossbow',
        type: 'ranged',
        hitBonus: '+6',
        damage: '1d6+3 Piercing + 1d4 Lightning',
        notes: 'Range 30/120, Light',
        description: 'Ranged bolt infused with Crimson Rite.'
      }
    ],
    bonusActions: [
      {
        name: 'Crimson Rite',
        source: 'Blood Hunter',
        description: 'Imbue a weapon with elemental hemocraft energy (+1d4 damage).'
      },
      {
        name: 'Blood Curse of Binding',
        source: 'Blood Hunter (Blood Maledict)',
        description: 'Bind a Large or smaller creature within 30 ft (STR save DC 13 or speed reduced to 0).'
      }
    ],
    features: ['Crimson Rite', 'Blood Maledict', 'Hunter’s Bane', 'Eldritch Invocations', 'Flight'],
    spells: ['Eldritch Blast', 'Druidcraft', 'Minor Illusion', 'Hex', 'Hellish Rebuke', 'Armor of Agathys', 'Arms of Hadar', 'Faerie Fire', 'Enlarge/Reduce'],
    notes: 'Campaign: Keys from the Golden Vault. Player: Arameng. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_gaiah',
    ddbCharacterId: 152250633,
    name: "G'aiah",
    race: 'Wood Elf',
    classLevel: 'Druid 6 (Circle of the Moon)',
    background: 'Sage',
    alignment: 'Chaotic Neutral',
    avatarUrl: 'https://www.dndbeyond.com/avatars/51499/925/1581111423-152250633.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    ac: 12,
    hp: 45,
    maxHp: 45,
    speed: '35 ft.',
    initiativeBonus: 1,
    proficiencyBonus: 3,
    passivePerception: 17,
    stats: { str: 10, dex: 12, con: 14, int: 13, wis: 18, cha: 10 },
    savingThrows: { str: '+0', dex: '+1', con: '+2', int: '+4', wis: '+7', cha: '+0' },
    actions: [
      {
        name: 'Quarterstaff (Shillelagh)',
        type: 'melee',
        hitBonus: '+7',
        damage: '1d8+4 Bludgeoning',
        notes: 'Druidic Focus',
        description: 'Druidic staff strike.'
      },
      {
        name: 'Moon Bear Multiattack (Wild Shape)',
        type: 'melee',
        hitBonus: '+7',
        damage: '2d6+5 Slashing + 1d8 Radiant',
        notes: 'Circle of the Moon CR 2 Form, Radiant Strikes',
        description: 'Ferocious lunar beast claw and bite attack.'
      }
    ],
    bonusActions: [
      {
        name: 'Wild Shape (Circle of the Moon)',
        source: 'Druid (3/Long Rest)',
        description: 'Shape-shift into a Beast up to CR 2 as a Bonus Action, gaining 18 Temporary Hit Points and AC 17.'
      }
    ],
    features: [
      'Wild Shape (3/Long Rest, Bonus Action, CR 2 max, 18 Temp HP, AC 17 in beast form)',
      'Circle of the Moon (Circle Forms, Radiant Strikes, +4 WIS to CON saves)',
      'Wild Companion (Find Familiar via Wild Shape)',
      'Wild Resurgence (Regain Wild Shape via Spell Slot)',
      'Magician (+4 Arcana/Nature checks, extra cantrip)',
      'Fleet of Foot (35 ft. speed)',
      'Mask of the Wild',
      'Fey Ancestry (Advantage vs Charm, Immune to Magic Sleep)',
      'Trance (4 hr rest)'
    ],
    spells: [
      'Druidcraft',
      'Frostbite',
      'Starry Wisp',
      'Elementalism',
      'Message',
      'Spare the Dying',
      'Healing Word',
      'Cure Wounds',
      'Faerie Fire',
      'Thunderwave',
      'Entangle',
      'Shield',
      'Moonbeam',
      'Pass without Trace',
      'Summon Beast',
      'Healing Spirit',
      'Conjure Animals',
      'Call Lightning',
      'Dispel Magic'
    ],
    notes: 'Campaign: Keys from the Golden Vault. Player: NorahTheExplorah. Circle of the Moon Druid (2024 PHB).',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_etho',
    ddbCharacterId: 80588084,
    name: 'Etho Corvellion',
    race: 'High Elf',
    classLevel: 'Wizard 15',
    background: 'Sage',
    alignment: 'Neutral Good',
    avatarUrl: 'https://www.dndbeyond.com/avatars/43901/181/1581111423-80588084.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    ac: 12,
    hp: 92,
    maxHp: 92,
    speed: '30 ft.',
    initiativeBonus: 2,
    proficiencyBonus: 5,
    passivePerception: 11,
    stats: { str: 8, dex: 15, con: 14, int: 20, wis: 12, cha: 10 },
    savingThrows: { str: '-1', dex: '+2', con: '+2', int: '+10', wis: '+6', cha: '+0' },
    actions: [
      {
        name: 'Staff of Power',
        type: 'melee',
        hitBonus: '+6',
        damage: '1d6+1 Bludgeoning',
        notes: 'Arcane Focus, +2 AC & Saves',
        description: 'Archmage staff.'
      }
    ],
    features: ['Arcane Recovery', 'Spellcasting', 'Fey Ancestry', 'Arcane Tradition'],
    spells: [
      'Fire Bolt',
      'Ray of Frost',
      'Mage Hand',
      'Prestidigitation',
      'Light',
      'Mage Armor',
      'Shield',
      'Magic Missile',
      'Absorb Elements',
      'Chromatic Orb',
      'Thunderwave',
      'Misty Step',
      'Mirror Image',
      'Scorching Ray',
      'Shatter',
      'Web',
      'Invisibility',
      'Counterspell',
      'Dispel Magic',
      'Fireball',
      'Lightning Bolt',
      'Haste',
      'Fly',
      'Dimension Door',
      'Greater Invisibility',
      'Polymorph',
      'Ice Storm',
      'Wall of Fire',
      'Banishment',
      'Cone of Cold',
      'Wall of Force',
      'Hold Monster',
      'Chain Lightning',
      'Disintegrate',
      'Teleport',
      'Crown of Stars',
      'Sunburst'
    ],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: Cudder1. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_arameng',
    ddbCharacterId: 27456605,
    name: 'Arameng of Rosslandia',
    race: 'Drow',
    classLevel: 'Rogue 15',
    background: 'Noble',
    alignment: 'Chaotic Good',
    avatarUrl: 'https://www.dndbeyond.com/avatars/17/368/636377878055945748.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    ac: 19,
    hp: 115,
    maxHp: 115,
    speed: '30 ft.',
    initiativeBonus: 4,
    proficiencyBonus: 5,
    passivePerception: 10,
    stats: { str: 13, dex: 19, con: 12, int: 11, wis: 11, cha: 13 },
    savingThrows: { str: '+1', dex: '+9', con: '+1', int: '+5', wis: '+5', cha: '+1' },
    actions: [
      {
        name: 'Rapier, +2 (Sneak Attack)',
        type: 'melee',
        hitBonus: '+11',
        damage: '1d8+6 Piercing + 8d6 Sneak Attack',
        notes: 'Finesse, Sneak Attack (8d6)',
        description: 'Master assassin strike dealing +8d6 Sneak Attack damage.'
      },
      {
        name: 'Shortbow, +1 (Sneak Attack)',
        type: 'ranged',
        hitBonus: '+10',
        damage: '1d6+5 Piercing + 8d6 Sneak Attack',
        notes: 'Range 80/320, Sneak Attack (8d6)',
        description: 'Deadly ranged ambush shot.'
      }
    ],
    bonusActions: [
      {
        name: 'Cunning Action (Dash / Disengage / Hide)',
        source: 'Rogue',
        description: 'Take the Dash, Disengage, or Hide action as a bonus action.'
      }
    ],
    reactions: [
      {
        name: 'Uncanny Dodge',
        description: 'When an attacker that you can see hits you with an attack, you can use your reaction to halve the attack\'s damage against you.'
      }
    ],
    features: ['Sneak Attack (8d6)', 'Cunning Action', 'Uncanny Dodge', 'Evasion', 'Reliable Talent', 'Blindsense'],
    spells: ['Dancing Lights', 'Faerie Fire', 'Darkness'],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: Arameng. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_zaltan',
    ddbCharacterId: 27455124,
    name: 'Zal-tan',
    race: 'Tiefling',
    classLevel: 'Warlock 15',
    background: 'Charlatan',
    alignment: 'Chaotic Neutral',
    avatarUrl: 'https://www.dndbeyond.com/avatars/10080/68/637233785467106744.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    ac: 16,
    hp: 78,
    maxHp: 78,
    speed: '30 ft.',
    initiativeBonus: 0,
    proficiencyBonus: 5,
    passivePerception: 12,
    stats: { str: 8, dex: 10, con: 11, int: 15, wis: 15, cha: 18 },
    savingThrows: { str: '-1', dex: '+0', con: '+0', int: '+2', wis: '+7', cha: '+9' },
    actions: [
      {
        name: 'Rod of the Pact Keeper, +2',
        type: 'melee',
        hitBonus: '+6',
        damage: '1d6+1 Bludgeoning',
        notes: '+2 Spell Attack & Save DC',
        description: 'Warlock pact rod.'
      }
    ],
    features: ['Pact Magic', 'Eldritch Invocations', 'Mystic Arcanum', 'Hellish Resistance'],
    spells: [
      'Eldritch Blast',
      'Toll the Dead',
      'Minor Illusion',
      'Prestidigitation',
      'Mage Hand',
      'Thaumaturgy',
      'Hex',
      'Hellish Rebuke',
      'Armor of Agathys',
      'Arms of Hadar',
      'Darkness',
      'Misty Step',
      'Mirror Image',
      'Shatter',
      'Hold Person',
      'Invisibility',
      'Counterspell',
      'Dispel Magic',
      'Hunger of Hadar',
      'Thunder Step',
      'Fly',
      'Hypnotic Pattern',
      'Dimension Door',
      'Banishment',
      'Blight',
      'Wall of Fire',
      'Hold Monster',
      'Circle of Death',
      'Finger of Death',
      'Crown of Stars'
    ],
    notes: 'Campaign: An Unspeakable Power (but this time with a vengeance). Player: TotoMojo. Synced from D&D Beyond.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_rum_coastal_crusher',
    forgeBeyondId: 'rum-coastal-crusher',
    forgeBeyondUrl: '/forgebeyond/sheet/rum-coastal-crusher',
    isForgeBeyondSynced: true,
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Scott',
    name: 'Rum ("Rumble")',
    race: 'Awakened Polar Bear (Cursed Wild Shape)',
    classLevel: 'Druid 8 (Circle of the Sea)',
    background: 'Entertainer (Gladiator)',
    alignment: 'Neutral Good',
    avatarUrl: '/assets/tokens/osmorton/rum_polar_bear.jpg',
    tokenSize: 2,
    ac: 16,
    hp: 100,
    maxHp: 100,
    tempHp: 0,
    hitDice: '8d10',
    speed: '40 ft., swim 30 ft.',
    senses: 'Keen Smell (Passive Perception 16)',
    visionRadius: 60,
    initiativeBonus: 3,
    proficiencyBonus: 3,
    passivePerception: 16,
    passiveInsight: 13,
    passiveInvestigation: 9,
    stats: { str: 8, dex: 16, con: 18, int: 8, wis: 16, cha: 8 },
    savingThrows: { str: '-1', dex: '+3', con: '+7', int: '+2', wis: '+6', cha: '-1' },
    savingThrowModifiers: 'Resilient (CON +7). Advantage on saves vs extreme cold & cold-weather hazards.',
    skillsList: [
      { name: 'Acrobatics', bonus: '+1', proficient: false },
      { name: 'Animal Handling', bonus: '+5', proficient: false },
      { name: 'Arcana', bonus: '+0', proficient: false },
      { name: 'Athletics', bonus: '+5', proficient: true },
      { name: 'Deception', bonus: '-1', proficient: false },
      { name: 'History', bonus: '+0', proficient: false },
      { name: 'Insight', bonus: '+5', proficient: false },
      { name: 'Intimidation', bonus: '-1', proficient: false },
      { name: 'Investigation', bonus: '+0', proficient: false },
      { name: 'Medicine', bonus: '+5', proficient: false },
      { name: 'Nature', bonus: '+3', proficient: true },
      { name: 'Perception', bonus: '+8', proficient: true },
      { name: 'Performance', bonus: '+2', proficient: true },
      { name: 'Persuasion', bonus: '-1', proficient: false },
      { name: 'Religion', bonus: '+0', proficient: false },
      { name: 'Sleight of Hand', bonus: '+1', proficient: false },
      { name: 'Stealth', bonus: '+1', proficient: false },
      { name: 'Survival', bonus: '+8', proficient: true }
    ],
    proficiencies: {
      armor: ['Natural Thick Hide (Custom Arctic Vest)'],
      weapons: ['Natural Weapons (Bite, Claws)'],
      tools: ['Herbalism Kit', 'Disguise Kit (or Vehicles: Water)'],
      languages: ['Common (understands, cannot speak)', 'Druidic (understands, cannot speak — Wulken Haverstaad understands him)']
    },
    actions: [
      { name: 'Claws (Filed Blunt)', type: 'Melee Weapon', hitBonus: '+5', damage: '2d6 + 2 bludgeoning/slashing (non-lethal)', notes: '5 ft. reach. Filed blunt daily with a whetstone.' },
      { name: 'Bite (Natural Weapon)', type: 'Melee Weapon', hitBonus: '+5', damage: '1d8 + 2 piercing', notes: '5 ft. reach. Emergency only.' },
      { name: 'Thorn Whip (Spectral Kelp Lash)', type: 'Melee Spell Attack', hitBonus: '+8', damage: '2d6 piercing', notes: '30 ft. range; pulls Large or smaller target up to 10 ft. closer.' },
      { name: 'Wild Shape (2/Short Rest)', type: 'Class Feature', notes: 'Transform into beasts up to CR 1 (4 hrs, Swim/Fly allowed): Giant Eagle (CR 1, 26 HP, fly 80 ft.), Reef Shark (CR 1/2, 22 HP, swim 40 ft.), Octopus (CR 0, 3 HP).' }
    ],
    bonusActions: [
      { name: 'Wrath of the Sea', source: 'Circle of the Sea (2024)', description: 'Expend a use of Wild Shape to manifest a 10-foot Ocean Spray Emanation for 10 minutes. Creatures of your choice within the emanation make a CON save (DC 14) or take 3d6 cold damage and are pushed 15 ft. away.' },
      { name: 'Healing Word', source: 'Druid Spell (2024)', description: 'Restore 2d4 + 3 HP to a creature within 60 ft. (1st-level slot).' },
      { name: 'Lesser Restoration', source: 'Druid Spell (2024)', description: 'Touch a creature to end one condition: Blinded, Deafened, Paralyzed, or Poisoned (2nd-level slot).' },
      { name: 'Produce Flame', source: 'Druid Cantrip (2024)', description: 'Conjure a flickering flame in your hand; take a Magic action to hurl it 60 ft. (+6 to hit, 2d8 fire damage).' }
    ],
    reactions: [
      { name: 'Absorb Elements', description: 'Gain resistance to triggering acid, cold, fire, lightning, or thunder damage until next turn and add +1d6 of that type to your next melee hit.' }
    ],
    specialFeatures: [
      { category: 'Species', name: 'Large Awakened Polar Bear (10×10 ft.)', description: 'Large token (2×2 squares). 40 ft. walking speed, 30 ft. swim speed. Polar bear body is your permanent HP pool; Wild Shape reverts back to polar bear form.' },
      { category: 'Species', name: 'Keen Smell', description: 'Advantage on Wisdom (Perception) checks that rely on smell (Passive Perception 23).' },
      { category: 'Species', name: 'Arctic Resilience', description: 'Advantage on saving throws against extreme cold and cold-weather hazards.' },
      { category: 'Species', name: 'Bear Casting & Limitations', description: 'Cast Druid spells via glowing blue fur runes & driftwood/bone talismans in your arctic vest. Cannot wear standard humanoid armor or wield humanoid weapons/shields.' },
      { category: 'Feat', name: 'Resilient (Constitution)', description: '+1 CON (18) and proficiency in Constitution saving throws (+7 total).' },
      { category: 'Subclass', name: 'Wrath of the Sea (Circle of the Sea)', description: 'As a Bonus Action, expend a use of Wild Shape to surround yourself with a 10-foot Emanation of ocean spray (DC 14 CON save, 3d6 cold damage + 15 ft. push).' },
      { category: 'Subclass', name: 'Aquatic Affinity (Level 6)', description: 'Wrath of the Sea Emanation increases to 10 feet, and you gain a Swim Speed equal to your Speed.' }
    ],
    equipment: [
      { name: "Arctic Traveler's Harness & Vest (Natural Thick Hide)", quantity: 1, notes: 'AC 14 (13 + DEX); quilted blue wool & leather lined with white fur' },
      { name: 'Druidic Focus (Driftwood & Bone Talismans)', quantity: 1, notes: 'Woven into vest and braided fur; glows coastal blue when casting' },
      { name: 'Heavy Whetstone', quantity: 1, notes: 'Used daily to file claws blunt' },
      { name: 'Waterproof Satchel (Watercolor Paints, Thick Brush & Seascapes)', quantity: 1 },
      { name: 'Tin of Salted Mackerel & Chamomile Tea Leaves', quantity: 1 },
      { name: 'Bent Tin Championship Souvenir Medal', quantity: 1, notes: '"Rumble, the Coastal Crusher" hidden inside vest lining' },
      { name: 'Herbalism Kit', quantity: 1 }
    ],
    currency: { gp: 50 },
    roleplay: {
      gender: 'Male',
      age: 'Adult',
      height: '8 ft. (standing)',
      weight: '900 lb.',
      size: 'Large',
      eyes: 'Deep coastal blue (glowing when casting)',
      hair: 'Thick white fur with braided coastal runes',
      skin: 'Arctic hide',
      faith: 'The Coastal Tides',
      personalityTraits: 'Polite, gentle, guilt-ridden over his arena past, and fiercely protective of his friends.',
      ideals: 'Use strength to shield and calm the waters, never to bully or spill blood.',
      bonds: 'Wulken Haverstaad — the only one who fully understands my bear grunts, coastal runes, and quiet heart.',
      flaws: 'Anxious in crowds and deeply ashamed of his old arena fame as "Rumble, the Coastal Crusher".',
      appearance: 'Massive white polar bear in a quilted blue-wool and leather Arctic Traveler\'s Harness & Vest with driftwood talismans and filed-blunt claws.',
      backstory: 'Once forced to fight in exhibition arenas as "Rumble, the Coastal Crusher", Rum swore off violence after escaping into the sea. Now he sails with Wulken Haverstaad, painting watercolors with a brush held in his teeth and protecting his friends with coastal druidic magic.'
    },
    spellcastingAbility: 'WIS',
    spellSaveDC: 14,
    spellAttackBonus: '+6',
    spells: [
      'Guidance', 'Ray of Frost', 'Shape Water', 'Produce Flame',
      'Speak with Animals', 'Fog Cloud', 'Thunderwave', 'Absorb Elements', 'Healing Word', 'Detect Poison and Disease', 'Goodberry',
      'Gust of Wind', 'Shatter', 'Lesser Restoration', 'Flaming Sphere',
      'Lightning Bolt', 'Water Breathing', 'Revivify', 'Water Walk', 'Tidal Wave',
      'Control Water', 'Ice Storm', 'Fire Shield', 'Polymorph', 'Conjure Minor Elementals'
    ],
    notes: 'Campaign: Osmorton (8290280). Player: Scott. Imported from ForgeBeyond (rum-coastal-crusher). Large token (2×2).',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_ddb_174297171',
    ddbCharacterId: 174297171,
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Cudder1',
    name: 'Bracken Merryweather',
    race: 'Firbolg',
    classLevel: 'Cleric 8',
    alignment: 'Neutral Good',
    avatarUrl: '/assets/tokens/osmorton/bracken_merryweather.jpg',
    ac: 17,
    hp: 51,
    maxHp: 51,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 15,
    stats: { str: 8, dex: 14, con: 13, int: 12, wis: 18, cha: 10 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Player: Cudder1. Direct URL: https://www.dndbeyond.com/characters/174297171',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_ddb_174275318',
    ddbCharacterId: 174275318,
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'NorahTheExplorah',
    name: 'Percy',
    race: 'Halfling',
    classLevel: 'Paladin 8',
    alignment: 'Neutral Good',
    avatarUrl: '/assets/tokens/osmorton/persephone_marigold_dawnblossom.jpg',
    ac: 18,
    hp: 60,
    maxHp: 60,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 60,
    stats: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 18 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Player: NorahTheExplorah. Direct URL: https://www.dndbeyond.com/characters/174275318',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_ddb_174541301',
    ddbCharacterId: 174541301,
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Dr_Goofith',
    name: 'Flick',
    race: 'Human',
    classLevel: 'Wizard 8',
    alignment: 'Neutral Good',
    avatarUrl: 'https://www.dndbeyond.com/avatars/60412/552/1581111423-174541301.jpeg?width=150&height=150&fit=crop&quality=95&auto=webp',
    ac: 11,
    hp: 34,
    maxHp: 34,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 60,
    stats: { str: 8, dex: 12, con: 12, int: 18, wis: 12, cha: 10 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Player: Dr_Goofith. Direct URL: https://www.dndbeyond.com/characters/174541301',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_osmorton_gadgmoid',
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Player',
    name: 'Detective Gadgmoid',
    race: 'Plasmoid',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    alignment: 'Neutral Good',
    avatarUrl: '/assets/tokens/osmorton/detective_gadgmoid.jpg',
    ac: 15,
    hp: 55,
    maxHp: 55,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 60,
    stats: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 10 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Pre-loaded with custom portrait; auto-syncs to D&D Beyond once linked.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_osmorton_ipax',
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Player',
    name: 'IPax',
    race: 'Thri-kreen',
    classLevel: 'Level 8 (Pending D&D Beyond Sync)',
    alignment: 'Neutral',
    avatarUrl: '/assets/tokens/osmorton/ipax.jpg',
    ac: 15,
    hp: 55,
    maxHp: 55,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 60,
    stats: { str: 12, dex: 16, con: 14, int: 12, wis: 14, cha: 10 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Pre-loaded with custom portrait; auto-syncs to D&D Beyond once linked.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'char_ddb_174199501',
    ddbCharacterId: 174199501,
    ddbCampaignId: '8290280',
    ddbCampaignTitle: 'Osmorton',
    playerName: 'Perethorn',
    name: 'Wulken Haverstaad',
    race: 'Goliath',
    classLevel: 'Fighter 8',
    alignment: 'Neutral Good',
    avatarUrl: '/assets/tokens/osmorton/wulken_haverstaad.jpg',
    ac: 10,
    hp: 76,
    maxHp: 76,
    tempHp: 0,
    speed: '30 ft.',
    visionRadius: 60,
    stats: { str: 18, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
    features: [],
    spells: [],
    notes: 'Campaign: Osmorton (8290280). Player: Perethorn. Direct URL: https://www.dndbeyond.com/characters/174199501',
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

export interface ResolvedTokenStats {
  ac: number;
  hp: number;
  maxHp: number;
  currentHp: number;
  tempHp?: number;
  characterName: string;
  characterId?: string;
  ddbCharacterId?: string;
  isFromCharacterSheet: boolean;
  race?: string;
  classLevel?: string;
  speed?: string | number;
  senses?: string;
  visionRadius?: number;
  initiativeBonus?: number;
}

export function isDdbMatch(
  targetName?: string,
  targetId?: string | number,
  targetDdbId?: string | number,
  ddbId?: string | number,
  ddbName?: string
): boolean {
  const dId = ddbId ? String(ddbId).replace(/^char_ddb_/, '').trim() : '';
  const tDdbId = targetDdbId ? String(targetDdbId).replace(/^char_ddb_/, '').trim() : '';
  const tId = targetId ? String(targetId).trim() : '';

  const nA = (targetName || '').toLowerCase().trim();
  const nB = (ddbName || '').toLowerCase().trim();

  // If both names are provided and clearly conflict (e.g. "Brannoc" vs "Noctua Shadowclaw"),
  // they MUST NOT match even if there is an ID collision.
  const firstA = nA ? nA.split(/[\s"'(]/)[0].replace(/['’]/g, '') : '';
  const firstB = nB ? nB.split(/[\s"'(]/)[0].replace(/['’]/g, '') : '';
  const isAggiePair = (nA.includes('aggie') || nA.includes('aggapanthus')) && (nB.includes('aggie') || nB.includes('aggapanthus'));
  const isNameConflict = Boolean(
    nA && nB &&
    nA !== nB &&
    !nA.includes(nB) && !nB.includes(nA) &&
    (!firstA || !firstB || firstA !== firstB) &&
    !isAggiePair
  );

  if (!isNameConflict) {
    if (dId && tDdbId && dId === tDdbId) return true;
    if (dId && tId && (tId === dId || tId === `char_ddb_${dId}` || `char_ddb_${tId}` === dId)) return true;
  }

  if (nA && nB) {
    if (nA === nB) return true;
    if (nA.includes(nB) || nB.includes(nA)) return true;

    if (isAggiePair) return true;

    // Normalize apostrophes, quotes, and punctuation (e.g. "G'aiah" vs "Gaiah" vs "G’aiah")
    const cleanA = nA.replace(/['’"`&#x27;]/g, '');
    const cleanB = nB.replace(/['’"`&#x27;]/g, '');
    if (cleanA && cleanB && (cleanA === cleanB || cleanA.includes(cleanB) || cleanB.includes(cleanA))) return true;

    if (firstA && firstB && firstA.length >= 3 && firstA === firstB) return true;
  }
  return false;
}

export function resolveTokenDdbCharacterId(
  tokenOrChar?: { id?: string | number; name?: string; characterId?: string | number; ddbCharacterId?: string | number } | null,
  customCharacters?: Character[]
): string | undefined {
  if (!tokenOrChar) return undefined;
  const direct = tokenOrChar.ddbCharacterId
    ? String(tokenOrChar.ddbCharacterId).replace(/^char_ddb_/, '').trim()
    : (String(tokenOrChar.id || '').startsWith('char_ddb_')
        ? String(tokenOrChar.id).replace(/^char_ddb_/, '').trim()
        : '');
  if (direct && !isNaN(Number(direct))) return direct;

  const allPools = [
    ...(customCharacters && customCharacters.length > 0 ? customCharacters : []),
    ...DEFAULT_CHARACTERS
  ];
  for (const c of allPools) {
    const candidateId = (c as any).ddbCharacterId
      ? String((c as any).ddbCharacterId).replace(/^char_ddb_/, '').trim()
      : (String(c.id).startsWith('char_ddb_') ? String(c.id).replace(/^char_ddb_/, '').trim() : '');
    if (!candidateId || isNaN(Number(candidateId))) continue;
    if (isDdbMatch(tokenOrChar.name, tokenOrChar.characterId || tokenOrChar.id, tokenOrChar.ddbCharacterId, candidateId, c.name)) {
      return candidateId;
    }
  }
  return undefined;
}

export function resolveTokenCharacterStats(
  token: { name?: string; ac?: number; hp?: number; maxHp?: number; currentHp?: number; tempHp?: number; characterId?: string; ddbCharacterId?: number | string },
  customCharacters?: Character[]
): ResolvedTokenStats {
  // While polymorphed, always use the beast form's live HP, AC, and speed on the token
  const polyOrig = (token as any)?.polymorphOriginal;
  if (polyOrig) {
    const polyMax = token.maxHp ?? token.hp ?? 1;
    const polyCur = token.currentHp ?? token.hp ?? polyMax;
    return {
      ac: token.ac ?? 10,
      hp: polyCur,
      maxHp: polyMax,
      currentHp: polyCur,
      tempHp: token.tempHp ?? 0,
      characterName: token.name || polyOrig.polymorphFormName || 'Polymorphed',
      characterId: token.characterId,
      ddbCharacterId: token.ddbCharacterId ? String(token.ddbCharacterId) : undefined,
      isFromCharacterSheet: false,
      speed: (token as any).speed ?? 30
    };
  }

  const characters = customCharacters && customCharacters.length > 0 ? customCharacters : DEFAULT_CHARACTERS;
  const rawName = (token.name || '').trim();
  const tokenName = rawName.toLowerCase();
  const cleanTokenName = tokenName.replace(/['’"`&#x27;]/g, '');

  // 0. Match by character ID or ddbCharacterId if present
  let char = token.characterId
    ? characters.find(c =>
        c.id === token.characterId ||
        String((c as any).ddbCharacterId) === String(token.characterId) ||
        c.id === `char_ddb_${token.characterId}` ||
        `char_ddb_${c.id}` === token.characterId
      )
    : undefined;

  if (!char && token.ddbCharacterId) {
    const ddbId = String(token.ddbCharacterId);
    char = characters.find(c =>
      String((c as any).ddbCharacterId) === ddbId ||
      c.id === `char_ddb_${ddbId}` ||
      c.id === ddbId
    );
  }

  // 1. Exact match on character name
  if (!char && tokenName) {
    char = characters.find(c => {
      const cName = c.name.toLowerCase().trim();
      return cName === tokenName || cName.replace(/['’"`&#x27;]/g, '') === cleanTokenName;
    });
  }
  
  // 2. Partial match (e.g. token "Varrak" matches "Varrak \"Onikuma\" of Sky Veil Clan" or "Stavros" matches "Stavros Thurston")
  if (!char && tokenName) {
    char = characters.find(c => {
      const cName = c.name.toLowerCase().trim();
      const cClean = cName.replace(/['’"`&#x27;]/g, '');
      return cName.includes(tokenName) || tokenName.includes(cName) || cClean.includes(cleanTokenName) || cleanTokenName.includes(cClean);
    });
  }

  // 3. First-name token match (e.g. "Varrak 1" or "Varrak (Hero)")
  if (!char && tokenName) {
    const firstWord = tokenName.split(/[\s"'(]/)[0];
    if (firstWord && firstWord.length >= 3) {
      char = characters.find(c => {
        const cFirst = c.name.toLowerCase().split(/[\s"'(]/)[0];
        return cFirst === firstWord;
      });
    }
  }

  // 4. Fallback search in DEFAULT_CHARACTERS if custom list did not have it
  if (!char && characters !== DEFAULT_CHARACTERS) {
    char = DEFAULT_CHARACTERS.find(c => {
      const cName = c.name.toLowerCase().trim();
      return cName === tokenName || cName.includes(tokenName) || tokenName.includes(cName);
    });
  }

  if (char) {
    const resolvedDdbId = resolveTokenDdbCharacterId(token, customCharacters) ||
      ((char as any).ddbCharacterId ? String((char as any).ddbCharacterId).replace(/^char_ddb_/, '').trim() : undefined);
    const isDdbLinked = Boolean(resolvedDdbId || (char as any).ddbCharacterId || char.id.startsWith('char_ddb_') || token.ddbCharacterId);
    const maxHp = char.maxHp || char.hp || 25;
    const currentHp = isDdbLinked && char.hp !== undefined
      ? char.hp
      : (token.currentHp !== undefined ? token.currentHp : (token.hp !== undefined ? token.hp : (char.hp || maxHp)));
    const ac = char.ac !== undefined ? char.ac : (token.ac !== undefined ? token.ac : 10);
    const tempHp = char.tempHp !== undefined ? char.tempHp : (token.tempHp !== undefined ? token.tempHp : 0);
    return {
      ac,
      hp: currentHp,
      maxHp,
      currentHp,
      tempHp,
      characterName: char.name,
      characterId: char.id,
      ddbCharacterId: resolvedDdbId,
      isFromCharacterSheet: true,
      race: char.race,
      classLevel: char.classLevel,
      speed: char.speed,
      senses: char.senses,
      visionRadius: char.visionRadius,
      initiativeBonus: char.initiativeBonus !== undefined ? char.initiativeBonus : (char.stats?.dex ? Math.floor((char.stats.dex - 10) / 2) : 0)
    };
  }

  // Fallback for monsters or tokens without a character sheet
  const maxHp = token.maxHp || token.hp || 20;
  const currentHp = token.currentHp !== undefined
    ? token.currentHp
    : (token.hp !== undefined ? token.hp : maxHp);
  const ac = token.ac !== undefined ? token.ac : 12;
  const tempHp = token.tempHp || 0;

  return {
    ac,
    hp: currentHp,
    maxHp,
    currentHp,
    tempHp,
    characterName: rawName || 'Token',
    isFromCharacterSheet: false,
    speed: (token as any).speed,
    initiativeBonus: (token as any).initiativeBonus !== undefined ? Number((token as any).initiativeBonus) : 0
  };
}
