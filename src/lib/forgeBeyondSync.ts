// src/lib/forgeBeyondSync.ts
// Real-time ForgeBeyond <-> MistWalker character mirror.
// ForgeBeyond persists full live character sheets into the shared Firestore
// `characters` collection under `fb_<characterId>` with `_app: 'forgebeyond'`
// and `payloadJson`. This module computes the exact same derived 5e/2024 stats
// as ForgeBeyond's characterCalculator so Rum (and any other ForgeBeyond hero)
// stays 100% mirrored in real time across DM View, Player View, and Arena Mode.

import { doc, getDoc, setDoc } from 'firebase/firestore';
import type {
  Character,
  CharacterAction,
  CharacterBonusAction,
  CharacterEquipmentItem,
  CharacterReaction,
  CharacterSkill,
  CharacterSpecialFeature,
  CharacterSpellItem
} from '../types/character';
import { getCharacterTokenUrl } from '../data/defaultCharacters';

export const FORGEBEYOND_BASE_URL =
  typeof window !== 'undefined' && window.location?.origin
    ? `${window.location.origin}/forgebeyond`
    : '/forgebeyond';

type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
const ABILITY_KEYS: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const CLASS_SAVES: Record<string, AbilityKey[]> = {
  barbarian: ['str', 'con'],
  bard: ['dex', 'cha'],
  cleric: ['wis', 'cha'],
  druid: ['int', 'wis'],
  fighter: ['str', 'con'],
  monk: ['str', 'dex'],
  paladin: ['wis', 'cha'],
  ranger: ['str', 'dex'],
  rogue: ['dex', 'int'],
  sorcerer: ['con', 'cha'],
  warlock: ['wis', 'cha'],
  wizard: ['int', 'wis'],
  artificer: ['con', 'int']
};

const SKILL_DEFINITIONS: Array<{ key: string; label: string; ability: AbilityKey }> = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dex' },
  { key: 'animal_handling', label: 'Animal Handling', ability: 'wis' },
  { key: 'arcana', label: 'Arcana', ability: 'int' },
  { key: 'athletics', label: 'Athletics', ability: 'str' },
  { key: 'deception', label: 'Deception', ability: 'cha' },
  { key: 'history', label: 'History', ability: 'int' },
  { key: 'insight', label: 'Insight', ability: 'wis' },
  { key: 'intimidation', label: 'Intimidation', ability: 'cha' },
  { key: 'investigation', label: 'Investigation', ability: 'int' },
  { key: 'medicine', label: 'Medicine', ability: 'wis' },
  { key: 'nature', label: 'Nature', ability: 'int' },
  { key: 'perception', label: 'Perception', ability: 'wis' },
  { key: 'performance', label: 'Performance', ability: 'cha' },
  { key: 'persuasion', label: 'Persuasion', ability: 'cha' },
  { key: 'religion', label: 'Religion', ability: 'int' },
  { key: 'sleight_of_hand', label: 'Sleight of Hand', ability: 'dex' },
  { key: 'stealth', label: 'Stealth', ability: 'dex' },
  { key: 'survival', label: 'Survival', ability: 'wis' }
];

const FULL_CASTER_SLOTS: Record<number, Record<number, number>> = {
  1: { 1: 2 },
  2: { 1: 3 },
  3: { 1: 4, 2: 2 },
  4: { 1: 4, 2: 3 },
  5: { 1: 4, 2: 3, 3: 2 },
  6: { 1: 4, 2: 3, 3: 3 },
  7: { 1: 4, 2: 3, 3: 3, 4: 1 },
  8: { 1: 4, 2: 3, 3: 3, 4: 2 },
  9: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
  10: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
  11: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
  12: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
  13: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
  14: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
  15: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
  16: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
  17: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1, 9: 1 },
  18: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1, 7: 1, 8: 1, 9: 1 },
  19: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 1, 8: 1, 9: 1 },
  20: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 }
};

const abilityMod = (score: number): number => Math.floor((score - 10) / 2);
const fmtSigned = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);

export function isForgeBeyondFirestoreDoc(raw: any): boolean {
  if (!raw || typeof raw !== 'object') return false;
  return raw._app === 'forgebeyond' || typeof raw.payloadJson === 'string';
}

function sizeLabelToTokenSize(sizeLabel?: string): number {
  const s = (sizeLabel || '').toLowerCase().trim();
  if (s === 'gargantuan') return 4;
  if (s === 'huge') return 3;
  if (s === 'large') return 2;
  return 1;
}

function collectActiveModifiers(payload: any): any[] {
  const mods: any[] = [];
  if (Array.isArray(payload.customModifiers)) {
    for (const m of payload.customModifiers) {
      if (m && m.active !== false) mods.push(m);
    }
  }
  if (Array.isArray(payload.inventory)) {
    for (const item of payload.inventory) {
      if (!item || !item.equipped) continue;
      if (item.requiresAttunement && !item.attuned) continue;
      if (Array.isArray(item.modifiers)) {
        for (const m of item.modifiers) {
          if (m && m.active !== false) mods.push({ ...m, _itemName: item.name });
        }
      }
    }
  }
  return mods;
}

export function parseForgeBeyondDocToCharacter(rawDoc: any, firestoreDocId?: string): Character | null {
  if (!isForgeBeyondFirestoreDoc(rawDoc)) return null;
  let payload: any;
  try {
    payload = typeof rawDoc.payloadJson === 'string' ? JSON.parse(rawDoc.payloadJson) : rawDoc;
  } catch (err) {
    console.warn('[ForgeBeyondSync] Failed to parse payloadJson:', err);
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;

  const fbId = String(payload.id || rawDoc.id || (firestoreDocId || '').replace(/^fb_/, '')).trim();
  const docId = firestoreDocId || `fb_${fbId}`;
  const name = String(payload.name || rawDoc.name || 'Unnamed Hero').trim();

  // Skip completely blank default ForgeBeyond drafts
  const classes: any[] = Array.isArray(payload.classes) ? payload.classes : [];
  const totalLevel = classes.reduce((sum, cl) => sum + (Number(cl?.level) || 0), 0);
  if (name.toLowerCase() === 'unnamed hero' && totalLevel === 0) {
    return null;
  }

  const effectiveLevel = Math.max(1, totalLevel || 1);
  const profBonus = Math.ceil(effectiveLevel / 4) + 1;
  const activeModifiers = collectActiveModifiers(payload);

  // 1. Abilities (exact mirror of ForgeBeyond computeCharacter)
  const baseAbilities: Record<AbilityKey, number> = {
    str: Number(payload.baseAbilities?.str ?? 10),
    dex: Number(payload.baseAbilities?.dex ?? 10),
    con: Number(payload.baseAbilities?.con ?? 10),
    int: Number(payload.baseAbilities?.int ?? 10),
    wis: Number(payload.baseAbilities?.wis ?? 10),
    cha: Number(payload.baseAbilities?.cha ?? 10)
  };

  const stats: Record<AbilityKey, number> = { ...baseAbilities };
  const addBonusMap = (map: any) => {
    if (!map || typeof map !== 'object') return;
    for (const k of ABILITY_KEYS) {
      if (typeof map[k] === 'number' && map[k] !== 0) {
        stats[k] += map[k];
      }
    }
  };

  addBonusMap(payload.speciesAbilityBonuses);
  addBonusMap(payload.backgroundAbilityBonuses);
  addBonusMap(payload.abilityBonusesManual);

  const chosenFeats: string[] = [];
  if (payload.backgroundOriginFeatName) {
    chosenFeats.push(String(payload.backgroundOriginFeatName));
  }
  for (const cl of classes) {
    if (cl?.asiChoices && typeof cl.asiChoices === 'object') {
      for (const asi of Object.values(cl.asiChoices) as any[]) {
        if (!asi) continue;
        addBonusMap(asi.abilityBonuses);
        if (asi.featName) chosenFeats.push(String(asi.featName));
      }
    }
  }
  if (Array.isArray(payload.feats)) {
    for (const f of payload.feats) {
      const fName = typeof f === 'string' ? f : f?.name;
      if (fName) chosenFeats.push(String(fName));
    }
  }

  for (const m of activeModifiers) {
    const tgt = String(m.target || '').toLowerCase();
    for (const k of ABILITY_KEYS) {
      if (tgt === `ability:${k}` || tgt === k) {
        stats[k] += Number(m.value) || 0;
      }
    }
  }
  for (const m of activeModifiers) {
    const tgt = String(m.target || '').toLowerCase();
    for (const k of ABILITY_KEYS) {
      if (m.kind === 'set' && (tgt === `abilityset:${k}` || tgt === `set:${k}`)) {
        stats[k] = Math.max(stats[k], Number(m.value) || 0);
      }
    }
  }
  if (payload.abilityOverrides && typeof payload.abilityOverrides === 'object') {
    for (const k of ABILITY_KEYS) {
      const ov = payload.abilityOverrides[k];
      if (typeof ov === 'number' && ov > 0) {
        stats[k] = ov;
      }
    }
  }

  const mods: Record<AbilityKey, number> = {
    str: abilityMod(stats.str),
    dex: abilityMod(stats.dex),
    con: abilityMod(stats.con),
    int: abilityMod(stats.int),
    wis: abilityMod(stats.wis),
    cha: abilityMod(stats.cha)
  };

  // 2. Max HP, Current HP, Temp HP
  const hasTough = chosenFeats.some(f => f.toLowerCase().includes('tough'));
  let computedMaxHp = 0;
  if (typeof payload.hpMaxOverride === 'number' && payload.hpMaxOverride > 0) {
    computedMaxHp = payload.hpMaxOverride;
  } else if (classes.length > 0) {
    classes.forEach((cl, idx) => {
      const lvl = Math.max(1, Number(cl.level) || 1);
      const die = Math.max(6, Number(cl.hitDie) || 8);
      const avg = Math.floor(die / 2) + 1;
      const isStart = cl.isStartingClass ?? idx === 0;
      for (let l = 1; l <= lvl; l++) {
        const rolled = cl.hpPerLevel && typeof cl.hpPerLevel[l] === 'number' ? cl.hpPerLevel[l] : null;
        if (rolled !== null) {
          computedMaxHp += rolled;
        } else if (isStart && l === 1) {
          computedMaxHp += die;
        } else {
          computedMaxHp += avg;
        }
      }
    });
    computedMaxHp += effectiveLevel * mods.con;
    if (hasTough) computedMaxHp += effectiveLevel * 2;
    for (const m of activeModifiers) {
      if (String(m.target || '').toLowerCase() === 'hp' || String(m.target || '').toLowerCase() === 'maxhp') {
        computedMaxHp += Number(m.value) || 0;
      }
    }
  } else {
    computedMaxHp = Math.max(1, 10 + mods.con);
  }
  computedMaxHp = Math.max(1, computedMaxHp);
  const currentHp =
    typeof payload.hpCurrent === 'number'
      ? Math.max(0, Math.min(computedMaxHp, payload.hpCurrent))
      : computedMaxHp;
  const tempHp = Math.max(0, Number(payload.hpTemp) || 0);

  // 3. Armor Class
  let computedAc = 10 + mods.dex;
  if (typeof payload.acOverride === 'number' && payload.acOverride > 0) {
    computedAc = payload.acOverride;
  } else {
    const equippedArmor = (payload.inventory || []).find(
      (i: any) => i && i.equipped && i.category === 'armor' && i.armorType !== 'shield' && typeof i.baseAc === 'number'
    );
    if (equippedArmor) {
      const dexCap =
        equippedArmor.armorType === 'heavy'
          ? 0
          : typeof equippedArmor.maxDexBonus === 'number'
            ? equippedArmor.maxDexBonus
            : 99;
      computedAc = Number(equippedArmor.baseAc) + Math.min(mods.dex, dexCap);
    }
    const equippedShield = (payload.inventory || []).find(
      (i: any) => i && i.equipped && (i.armorType === 'shield' || (i.category === 'armor' && String(i.name || '').toLowerCase().includes('shield')))
    );
    if (equippedShield) {
      computedAc += Number(equippedShield.acBonus || equippedShield.baseAc || 2);
    }
    for (const m of activeModifiers) {
      if (String(m.target || '').toLowerCase() === 'ac') {
        computedAc += Number(m.value) || 0;
      }
    }
  }

  // 4. Class Summary & Speed
  const classSummary =
    classes.length > 0
      ? classes
          .map(cl => {
            const sub = cl.subclassName ? ` (${cl.subclassName})` : '';
            return `${cl.className} ${cl.level}${sub}`;
          })
          .join(' / ')
      : 'Adventurer';

  const baseWalkSpeed = Number(payload.speedOverride || payload.speciesSpeed || 30);
  const hasAquaticAffinity =
    (payload.customFeatures || []).some((f: any) => String(f?.name || '').toLowerCase().includes('aquatic affinity')) ||
    classes.some(cl => String(cl?.subclassName || '').toLowerCase().includes('sea') && Number(cl?.level) >= 6);
  const hasSwimMention = JSON.stringify(payload.speciesTraits || []).toLowerCase().includes('swim');
  const speedText = hasAquaticAffinity
    ? `${baseWalkSpeed} ft., swim ${baseWalkSpeed} ft.`
    : hasSwimMention
      ? `${baseWalkSpeed} ft., swim 30 ft.`
      : `${baseWalkSpeed} ft.`;

  // 5. Saving Throws
  const proficientSaves = new Set<AbilityKey>();
  const startingClass = classes.find(cl => cl.isStartingClass) || classes[0];
  if (startingClass) {
    const classKey = String(startingClass.className || '').toLowerCase().trim();
    (CLASS_SAVES[classKey] || []).forEach(s => proficientSaves.add(s));
  }
  for (const featName of chosenFeats) {
    const fl = featName.toLowerCase();
    if (fl.includes('resilient')) {
      if (fl.includes('constitution') || fl.includes('(con)')) proficientSaves.add('con');
      if (fl.includes('dexterity') || fl.includes('(dex)')) proficientSaves.add('dex');
      if (fl.includes('wisdom') || fl.includes('(wis)')) proficientSaves.add('wis');
      if (fl.includes('strength') || fl.includes('(str)')) proficientSaves.add('str');
      if (fl.includes('intelligence') || fl.includes('(int)')) proficientSaves.add('int');
      if (fl.includes('charisma') || fl.includes('(cha)')) proficientSaves.add('cha');
    }
  }
  const savingThrows: Record<string, string> = {};
  for (const k of ABILITY_KEYS) {
    const ov = payload.saveOverrides?.[k];
    const isProf = ov === 'proficient' || ov === 'expertise' || proficientSaves.has(k);
    savingThrows[k] = fmtSigned(mods[k] + (isProf ? profBonus : 0));
  }

  // 6. Skills & Passives
  const profSkills = new Set<string>();
  const expertSkills = new Set<string>();
  (payload.backgroundSkills || []).forEach((s: string) => profSkills.add(String(s).toLowerCase().replace(/\s+/g, '_')));
  for (const cl of classes) {
    (cl.chosenSkills || []).forEach((s: string) => profSkills.add(String(s).toLowerCase().replace(/\s+/g, '_')));
    (cl.chosenExpertise || []).forEach((s: string) => expertSkills.add(String(s).toLowerCase().replace(/\s+/g, '_')));
  }
  const hasMagicianOrder = classes.some(cl =>
    String(cl?.featureChoices?.['primal-order'] || '').toLowerCase().includes('magician')
  );

  const skillsList: CharacterSkill[] = SKILL_DEFINITIONS.map(sk => {
    const ov = payload.skillOverrides?.[sk.key];
    const isExp = ov === 'expertise' || expertSkills.has(sk.key);
    const isProf = isExp || ov === 'proficient' || profSkills.has(sk.key);
    let bonus = mods[sk.ability] + (isExp ? profBonus * 2 : isProf ? profBonus : 0);
    if (hasMagicianOrder && (sk.key === 'arcana' || sk.key === 'nature')) {
      bonus += Math.max(1, mods.wis);
    }
    return {
      name: sk.label,
      bonus: fmtSigned(bonus),
      proficient: isProf
    };
  });

  const getSkillBonusNum = (label: string): number => {
    const found = skillsList.find(s => s.name === label);
    return found ? parseInt(String(found.bonus), 10) || 0 : 0;
  };
  const passivePerception = 10 + getSkillBonusNum('Perception');
  const passiveInsight = 10 + getSkillBonusNum('Insight');
  const passiveInvestigation = 10 + getSkillBonusNum('Investigation');

  // 7. Spellcasting & Live Spell Slots
  const primaryCaster = classes.find(cl => cl.spellcastingAbility) || null;
  const spellAbility: AbilityKey = (primaryCaster?.spellcastingAbility || 'wis') as AbilityKey;
  const spellSaveDc = primaryCaster ? 8 + profBonus + mods[spellAbility] : undefined;
  const spellAttackBonus = primaryCaster ? profBonus + mods[spellAbility] : undefined;

  let effectiveCasterLevel = 0;
  for (const cl of classes) {
    const lvl = Number(cl.level) || 0;
    if (cl.casterProgression === 'full') effectiveCasterLevel += lvl;
    else if (cl.casterProgression === 'half') effectiveCasterLevel += Math.floor(lvl / 2);
    else if (cl.casterProgression === 'third') effectiveCasterLevel += Math.floor(lvl / 3);
  }
  const slotTable = FULL_CASTER_SLOTS[Math.min(20, Math.max(0, effectiveCasterLevel))] || {};
  const spellSlotsUsedMap = payload.spellSlotsUsed && typeof payload.spellSlotsUsed === 'object' ? payload.spellSlotsUsed : {};
  const liveSpellSlots: Record<number, { level: number; total: number; used: number; available: number }> = {};
  for (const [lvlStr, totalCount] of Object.entries(slotTable)) {
    const lvl = Number(lvlStr);
    const total = Number(totalCount) || 0;
    const used = Math.min(total, Math.max(0, Number(spellSlotsUsedMap[lvlStr] ?? spellSlotsUsedMap[lvl] ?? 0)));
    liveSpellSlots[lvl] = {
      level: lvl,
      total,
      used,
      available: Math.max(0, total - used)
    };
  }

  // 8. Attacks, Actions, Bonus Actions, Reactions
  const actions: CharacterAction[] = [];
  const bonusActions: CharacterBonusAction[] = [];
  const reactions: CharacterReaction[] = [];

  for (const item of payload.inventory || []) {
    if (!item || !item.equipped || item.category !== 'weapon') continue;
    const abil = (item.abilityOverride || 'str') as AbilityKey;
    const hitNum = mods[abil] + (item.proficient !== false ? profBonus : 0) + (Number(item.attackBonus) || 0);
    const dmgBonus = mods[abil] + (Number(item.damageBonus) || 0);
    const extraDmgMods = (item.modifiers || [])
      .filter((m: any) => m && m.active !== false && m.kind === 'extraDamage' && m.dice)
      .map((m: any) => `+ ${m.dice} ${m.damageType || ''}`.trim());
    const dmgStr = `${item.damageDice || '1d8'}${dmgBonus >= 0 ? `+${dmgBonus}` : dmgBonus} ${(item.damageType || 'slashing').toLowerCase()}${
      extraDmgMods.length > 0 ? ` (${extraDmgMods.join(', ')} 1/turn)` : ''
    }`;
    actions.push({
      name: item.name,
      type: 'Melee Weapon Attack',
      hitBonus: fmtSigned(hitNum),
      damage: dmgStr,
      notes: item.weaponRange ? `Reach ${item.weaponRange}` : undefined,
      description: item.description
    });
  }

  for (const ca of payload.customActions || []) {
    if (!ca || !ca.name) continue;
    const actType = String(ca.activation || 'action').toLowerCase();
    const desc = [
      ca.saveAbility ? `DC ${ca.saveDc || spellSaveDc || 14} ${String(ca.saveAbility).toUpperCase()} save` : '',
      ca.damageDice ? `${ca.damageDice} ${ca.damageType || ''}`.trim() : '',
      ca.range || '',
      ca.description || ''
    ]
      .filter(Boolean)
      .join(' • ');

    if (actType.includes('bonus')) {
      bonusActions.push({
        name: ca.name,
        source: classSummary,
        description: desc
      });
    } else if (actType.includes('reaction')) {
      reactions.push({
        name: ca.name,
        description: desc
      });
    } else {
      actions.push({
        name: ca.name,
        type: ca.attackType || 'Action',
        damage: ca.damageDice ? `${ca.damageDice} ${(ca.damageType || '').toLowerCase()}`.trim() : undefined,
        notes: ca.range,
        description: desc
      });
    }
  }

  // Sentinel reaction if character has Sentinel feat
  if (chosenFeats.some(f => f.toLowerCase().includes('sentinel'))) {
    reactions.push({
      name: 'Sentinel — Guardian Opportunity Attack',
      description: 'When you hit a creature with an Opportunity Attack, its Speed drops to 0 for the rest of the turn. Also trigger an Opportunity Attack when a creature within 5 ft. takes Disengage or attacks an ally.'
    });
  }

  // 9. Spells (only include cantrips, always-prepared, or prepared spells in active `spells[]`)
  const rawSpells: any[] = Array.isArray(payload.spells) ? payload.spells : [];
  const spells: string[] = [];
  const spellList: CharacterSpellItem[] = [];
  for (const sp of rawSpells) {
    const spName = typeof sp === 'string' ? sp : sp?.name;
    if (!spName) continue;
    const spLevel = typeof sp === 'object' ? Number(sp.level ?? 0) : 0;
    const isPrepared =
      typeof sp === 'string'
        ? true
        : spLevel === 0 || sp.alwaysPrepared === true || sp.prepared !== false;

    if (isPrepared && !spells.includes(spName)) {
      spells.push(spName);
    }
    if (typeof sp === 'object') {
      const dmgDice = sp.damageDice || sp.damage || undefined;
      const dmgType = sp.damageType ? String(sp.damageType).toLowerCase() : undefined;
      spellList.push({
        level: spLevel,
        name: spName,
        school: sp.school,
        castingTime: sp.castingTime,
        range: sp.range,
        components: sp.components,
        duration: sp.duration,
        damage: dmgDice ? `${dmgDice}${dmgType ? ` ${dmgType}` : ''}` : undefined,
        damageDice: dmgDice,
        damageType: dmgType,
        isAttack: typeof sp.isAttack === 'boolean' ? sp.isAttack : undefined,
        saveAbility: sp.saveAbility ? String(sp.saveAbility).toUpperCase() : undefined,
        alwaysPrepared: sp.alwaysPrepared === true,
        notes: sp.notes || sp.description,
        prepared: isPrepared
      });
    }
  }

  // 10. Features & Traits
  const specialFeatures: CharacterSpecialFeature[] = [];
  for (const t of payload.speciesTraits || []) {
    if (t?.name) {
      specialFeatures.push({
        category: 'Species Trait',
        name: t.name,
        source: t.sourceName || payload.speciesName,
        description: t.description || t.snippet || t.name
      });
    }
  }
  for (const f of payload.customFeatures || []) {
    if (f?.name) {
      specialFeatures.push({
        category: 'Class Feature',
        name: f.name,
        source: f.sourceName || classSummary,
        description: f.description || f.snippet || f.name
      });
    }
  }
  if (payload.backgroundFeature?.name) {
    specialFeatures.push({
      category: 'Background',
      name: payload.backgroundFeature.name,
      source: payload.backgroundName,
      description: payload.backgroundFeature.description || payload.backgroundFeature.name
    });
  }

  // 11. Equipment
  const equipment: CharacterEquipmentItem[] = (payload.inventory || []).map((i: any) => ({
    name: i.name,
    quantity: Number(i.quantity) || 1,
    weight: i.weight ? `${i.weight} lb.` : undefined,
    isAttuned: Boolean(i.attuned),
    notes: i.description
  }));

  // 12. Avatar — prefer fast local Rum portrait if Rum, else ForgeBeyond avatarUrl
  const isRum = fbId === 'rum-coastal-crusher' || name.toLowerCase().includes('rumble') || name.toLowerCase().startsWith('rum ');
  const resolvedAvatar = isRum
    ? '/assets/tokens/osmorton/rum_polar_bear.jpg'
    : getCharacterTokenUrl(name, payload.avatarUrl);

  const hitDiceStr = classes.map(cl => `${cl.level}d${cl.hitDie || 8}`).join(' + ') || `${effectiveLevel}d8`;
  const darkvision = Number(payload.speciesDarkvision || 0);
  const sensesText =
    darkvision > 0
      ? `Darkvision ${darkvision} ft. (Passive Perception ${passivePerception})`
      : isRum
        ? `Keen Smell (Passive Perception ${passivePerception}; ${passivePerception + 5} relying on smell)`
        : `Passive Perception ${passivePerception}`;

  const character: Character & {
    forgeBeyondId?: string;
    forgeBeyondUrl?: string;
    isForgeBeyondSynced?: boolean;
    liveSpellSlots?: Record<number, { level: number; total: number; used: number; available: number }>;
    liveResources?: any[];
    liveExtras?: any[];
    spellSaveDc?: number;
    spellAttackBonus?: number;
    updatedAt?: string;
  } = {
    id: docId,
    forgeBeyondId: fbId,
    forgeBeyondUrl: `${FORGEBEYOND_BASE_URL}/sheet/${fbId}`,
    isForgeBeyondSynced: true,
    ddbCampaignId: isRum ? '8290280' : undefined,
    ddbCampaignTitle: isRum ? 'Osmorton' : undefined,
    playerName: payload.ownerName || rawDoc.ownerName || 'Scott',
    name,
    race: payload.speciesName || 'Hero',
    classLevel: classSummary,
    background: payload.backgroundName,
    alignment: payload.description?.alignment || 'Neutral Good',
    avatarUrl: resolvedAvatar,
    tokenSize: sizeLabelToTokenSize(payload.speciesSize),
    ac: computedAc,
    hp: currentHp,
    maxHp: computedMaxHp,
    tempHp,
    hitDice: hitDiceStr,
    speed: speedText,
    senses: sensesText,
    visionRadius: darkvision > 0 ? darkvision : 60,
    initiativeBonus: typeof payload.initiativeOverride === 'number' ? payload.initiativeOverride : mods.dex,
    proficiencyBonus: profBonus,
    passivePerception,
    passiveInsight,
    passiveInvestigation,
    stats,
    savingThrows,
    skillsList,
    defenses: {
      resistances: Array.isArray(payload.resistances) ? payload.resistances : [],
      immunities: Array.isArray(payload.immunities) ? payload.immunities : [],
      vulnerabilities: Array.isArray(payload.vulnerabilities) ? payload.vulnerabilities : [],
      conditionImmunities: Array.isArray(payload.conditionImmunities) ? payload.conditionImmunities : []
    },
    proficiencies: {
      armor: Array.isArray(payload.armorProficiencies) ? payload.armorProficiencies : [],
      weapons: Array.isArray(payload.weaponProficiencies) ? payload.weaponProficiencies : [],
      tools: Array.isArray(payload.toolProficiencies) ? payload.toolProficiencies : [],
      languages: Array.isArray(payload.speciesLanguages) ? payload.speciesLanguages : Array.isArray(payload.languages) ? payload.languages : []
    },
    actions,
    bonusActions,
    reactions,
    specialFeatures,
    feats: chosenFeats,
    features: specialFeatures.map(sf => `${sf.name}: ${sf.description}`),
    spells,
    spellList,
    equipment,
    notes: payload.notes?.other || payload.description?.backstory || '',
    liveSpellSlots,
    liveResources: Array.isArray(payload.resources) ? payload.resources : [],
    liveExtras: Array.isArray(payload.extras) ? payload.extras : [],
    spellSaveDc,
    spellAttackBonus,
    updatedAt: payload.updatedAt || rawDoc.updatedAt
  };

  return character;
}

/**
 * Bidirectional write-back from MistWalker Player View -> ForgeBeyond Firestore sheet (`characters/fb_<id>`).
 * Updates hpCurrent, hpTemp, or spellSlotsUsed inside payloadJson so ForgeBeyond stays mirrored in real time.
 */
export async function patchForgeBeyondSheetInFirestore(
  db: any,
  forgeBeyondId: string,
  updates: {
    hpCurrent?: number;
    hpTemp?: number;
    spellSlotsUsed?: Record<string, number>;
  }
): Promise<boolean> {
  if (!db || !forgeBeyondId) return false;
  try {
    const cleanId = forgeBeyondId.replace(/^fb_/, '').trim();
    const docRef = doc(db, 'characters', `fb_${cleanId}`);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return false;
    const raw = snap.data();
    if (!raw || typeof raw.payloadJson !== 'string') return false;
    const payload = JSON.parse(raw.payloadJson);
    if (typeof updates.hpCurrent === 'number') {
      payload.hpCurrent = Math.max(0, Math.round(updates.hpCurrent));
    }
    if (typeof updates.hpTemp === 'number') {
      payload.hpTemp = Math.max(0, Math.round(updates.hpTemp));
    }
    if (updates.spellSlotsUsed) {
      payload.spellSlotsUsed = {
        ...(payload.spellSlotsUsed || {}),
        ...updates.spellSlotsUsed
      };
    }
    const nowIso = new Date().toISOString();
    payload.updatedAt = nowIso;
    await setDoc(
      docRef,
      {
        ...raw,
        updatedAt: nowIso,
        payloadJson: JSON.stringify(payload)
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('[ForgeBeyondSync] Write-back to ForgeBeyond sheet failed:', err);
    return false;
  }
}

/**
 * Fetches a single live ForgeBeyond character sheet directly from Firestore (`characters/fb_<id>`)
 * and converts it into a MistWalker Character for on-demand in-game Player Sync.
 */
export async function fetchForgeBeyondCharacterById(
  db: any,
  forgeBeyondId: string
): Promise<Character | null> {
  if (!db || !forgeBeyondId) return null;
  try {
    const cleanId = forgeBeyondId.replace(/^fb_/, '').trim();
    const docRef = doc(db, 'characters', `fb_${cleanId}`);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const raw = snap.data();
    return convertForgeBeyondDocToCharacter(snap.id, raw);
  } catch (err) {
    console.warn('[ForgeBeyondSync] Failed to fetch ForgeBeyond character:', err);
    return null;
  }
}
