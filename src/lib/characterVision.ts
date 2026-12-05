import type { Character } from '../types/character';
import type { SceneLightLevel, VisionConfig } from '../types';
import { DEFAULT_CHARACTERS, isDdbMatch } from '../data/defaultCharacters';

export const NORMAL_VISION_FT = 15;
export const DIM_LIGHT_VISION_FT = 45;
export const BRIGHT_LIGHT_VISION_FT = 150;
export const STANDARD_DARKVISION_FT = 60;
export const SUPERIOR_DARKVISION_FT = 120;
export const TORCH_LIGHT_RADIUS_FT = 40; // 20 ft bright + 20 ft dim

/**
 * Resolves the active scene light level from VisionConfig (backward-compatible with legacy ambientLight boolean).
 */
export function resolveSceneLightLevel(visionConfig?: Partial<VisionConfig> | null): SceneLightLevel {
  if (visionConfig?.lightLevel === 'bright' || visionConfig?.lightLevel === 'dim' || visionConfig?.lightLevel === 'darkness') {
    return visionConfig.lightLevel;
  }
  return visionConfig?.ambientLight ? 'bright' : 'darkness';
}

/**
 * Computes effective sight distance (in feet) after applying the DM's active scene light setting.
 * - Bright Light: everyone sees clearly up to at least 150 ft (walls/doors still block LOS).
 * - Dim Light: everyone sees at least 45 ft (Darkvision characters still see to their full 60/120 ft range).
 * - Darkness: strictly uses the base character/token sight distance (15 ft normal, 60/120 ft Darkvision).
 */
export function applyLightLevelToVisionFt(baseVisionFt: number, lightLevel: SceneLightLevel): number {
  if (baseVisionFt <= 0) return 0;
  if (lightLevel === 'bright') {
    return Math.max(baseVisionFt, BRIGHT_LIGHT_VISION_FT);
  }
  if (lightLevel === 'dim') {
    return Math.max(baseVisionFt, DIM_LIGHT_VISION_FT);
  }
  return baseVisionFt;
}

/**
 * Parses the highest vision/sense distance (in feet) from a senses or trait text string.
 * Supports Darkvision, Superior Darkvision, Blindsight, Truesight, Tremorsense, and Devil's Sight.
 */
export function parseSensesVisionRadiusFt(text?: string | null): number | null {
  if (!text || typeof text !== 'string') return null;
  let maxFt = 0;

  // Explicit distance patterns: "Darkvision 60 ft.", "Blindsight 30 ft", "Truesight 120ft", etc.
  const regex = /(?:superior\s+darkvision|darkvision|blindsight|truesight|tremorsense|devil['’]?s\s+sight)\s*(?:out\s+to\s+(?:a\s+range\s+of\s+)?)?(\d+)\s*(?:ft|feet)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const val = parseInt(match[1], 10);
    if (!Number.isNaN(val) && val > maxFt) {
      maxFt = val;
    }
  }

  // Named grants without explicit numbers
  const lower = text.toLowerCase();
  if (maxFt < 120 && (lower.includes('superior darkvision') || lower.includes("devil's sight") || lower.includes('devil’s sight'))) {
    maxFt = 120;
  } else if (maxFt === 0 && /\bdarkvision\b/i.test(lower)) {
    maxFt = 60;
  }

  return maxFt > 0 ? maxFt : null;
}

/**
 * Fallback D&D 5e species/race vision distance when a sheet does not explicitly list senses.
 * Returns 120 for Superior Darkvision species, 60 for Darkvision species, and 15 for normal vision.
 */
export function getRaceDefaultVisionFt(race?: string | null): number {
  if (!race || typeof race !== 'string') return NORMAL_VISION_FT;
  const r = race.toLowerCase().trim();

  // 120 ft Superior Darkvision species
  if (
    /\b(drow|dark\s+elf|deep\s+gnome|svirfneblin|duergar|owlin|shadar[\s-]?kai)\b/i.test(r)
  ) {
    return SUPERIOR_DARKVISION_FT;
  }

  // 60 ft Standard Darkvision species
  if (
    /\b(elf|eladrin|half[\s-]?elf|dwarf|gnome|tiefling|half[\s-]?orc|orc|tabaxi|goblin|hobgoblin|bugbear|kobold|aasimar|genasi|shifter|leonin|satyr|firbolg|yuan[\s-]?ti|dhampir|hexblood|reborn|autognome|githyanki|githzerai|harengon|verdan|vedalken|simic|kalashtar)\b/i.test(r)
  ) {
    return STANDARD_DARKVISION_FT;
  }

  // Normal vision (Human, Goliath, Halfling, Dragonborn, Fairy, Aarakocra, Kenku, Lizardfolk, Tortle, Warforged, Changeling, etc.)
  return NORMAL_VISION_FT;
}

/**
 * Matches a board token to its Character sheet from customCharacters or DEFAULT_CHARACTERS.
 */
export function findCharacterForToken(
  token: {
    id?: string;
    name?: string;
    characterId?: string;
    ddbCharacterId?: string | number;
  } | null | undefined,
  customCharacters?: Character[]
): Character | undefined {
  if (!token) return undefined;
  const pools: Character[][] =
    customCharacters && customCharacters.length > 0
      ? [customCharacters, DEFAULT_CHARACTERS]
      : [DEFAULT_CHARACTERS];

  const rawName = (token.name || '').trim();
  const tokenName = rawName.toLowerCase();
  const cleanTokenName = tokenName.replace(/['’"`&#x27;]/g, '');

  for (const list of pools) {
    // 1. Direct characterId or ddbCharacterId match
    if (token.characterId || token.ddbCharacterId) {
      const byId = list.find((c) =>
        isDdbMatch(
          token.name,
          token.characterId || token.id,
          token.ddbCharacterId,
          (c as any).ddbCharacterId || c.id,
          c.name
        ) ||
        (token.characterId && c.id === token.characterId)
      );
      if (byId) return byId;
    }

    // 2. Exact name match
    if (tokenName) {
      const exact = list.find((c) => {
        const cn = c.name.toLowerCase().trim();
        return cn === tokenName || cn.replace(/['’"`&#x27;]/g, '') === cleanTokenName;
      });
      if (exact) return exact;

      // 3. Partial / substring match
      const partial = list.find((c) => {
        const cn = c.name.toLowerCase().trim();
        const cc = cn.replace(/['’"`&#x27;]/g, '');
        return cn.includes(tokenName) || tokenName.includes(cn) || cc.includes(cleanTokenName) || cleanTokenName.includes(cc);
      });
      if (partial) return partial;

      // 4. First-word match (e.g. "Varrak" -> "Varrak \"Onikuma\" of Sky Veil Clan")
      const firstWord = tokenName.split(/[\s"'(]+/)[0];
      if (firstWord && firstWord.length >= 3) {
        const byFirst = list.find((c) => {
          const cf = c.name.toLowerCase().split(/[\s"'(]+/)[0];
          return cf === firstWord;
        });
        if (byFirst) return byFirst;
      }
    }
  }

  return undefined;
}

export interface ResolvedCharacterVision {
  radiusFt: number;
  label: string;
  source: 'wild_shape' | 'sheet_radius' | 'sheet_senses' | 'sheet_features' | 'race_default' | 'token_fallback';
}

/**
 * Resolves a player token's sight distance (in feet) from their character sheet (and optional live DDB HUD sheet).
 * Used when Individual Player Vision mode is active so each PC sees only as far as their character sheet allows.
 */
export function resolveCharacterVision(
  token: any,
  customCharacters?: Character[],
  hudCharacter?: { senses?: string; visionRadius?: number; race?: string; traits?: Array<{ name?: string; description?: string }> } | null
): ResolvedCharacterVision {
  // 1. Active Wild Shape overrides normal character senses with beast form senses
  if (token?.wildShapeActive && typeof token.visionRadius === 'number' && token.visionRadius > 0) {
    return {
      radiusFt: token.visionRadius,
      label: `Wild Shape ${token.visionRadius} ft`,
      source: 'wild_shape'
    };
  }

  // 2. Live DDB HUD sheet explicit visionRadius / senses (most up-to-date)
  if (hudCharacter) {
    if (typeof hudCharacter.visionRadius === 'number' && hudCharacter.visionRadius > 0) {
      const label = hudCharacter.senses
        ? hudCharacter.senses.split(',')[0].trim()
        : (hudCharacter.visionRadius >= 60 ? `Darkvision ${hudCharacter.visionRadius} ft` : `Normal Vision ${hudCharacter.visionRadius} ft`);
      return { radiusFt: hudCharacter.visionRadius, label, source: 'sheet_radius' };
    }
    const hudSensesFt = parseSensesVisionRadiusFt(hudCharacter.senses);
    if (hudSensesFt) {
      return {
        radiusFt: hudSensesFt,
        label: hudCharacter.senses?.split(',')[0].trim() || `Darkvision ${hudSensesFt} ft`,
        source: 'sheet_senses'
      };
    }
  }

  // 3. Linked Character Sheet from Compendium / DEFAULT_CHARACTERS
  const char = findCharacterForToken(token, customCharacters);
  if (char) {
    if (typeof char.visionRadius === 'number' && char.visionRadius > 0) {
      const label = char.senses
        ? char.senses.split(',')[0].trim()
        : (char.visionRadius >= 60 ? `Darkvision ${char.visionRadius} ft` : `Normal Vision ${char.visionRadius} ft`);
      return { radiusFt: char.visionRadius, label, source: 'sheet_radius' };
    }

    const sensesFt = parseSensesVisionRadiusFt(char.senses);
    if (sensesFt) {
      return {
        radiusFt: sensesFt,
        label: char.senses?.split(',')[0].trim() || `Darkvision ${sensesFt} ft`,
        source: 'sheet_senses'
      };
    }

    // Scan features, specialFeatures, and notes for granted darkvision/blindsight/truesight
    const featureBlob = [
      ...(char.features || []),
      ...(char.specialFeatures || []).map((f) => `${f.name} ${f.description}`),
      char.notes || ''
    ].join(' | ');
    const featFt = parseSensesVisionRadiusFt(featureBlob);
    if (featFt) {
      return {
        radiusFt: featFt,
        label: featFt >= 120 ? `Superior Darkvision ${featFt} ft` : `Darkvision ${featFt} ft`,
        source: 'sheet_features'
      };
    }

    // Fallback to D&D 5e species/race default
    const raceFt = getRaceDefaultVisionFt(char.race);
    return {
      radiusFt: raceFt,
      label:
        raceFt >= 120
          ? `Superior Darkvision ${raceFt} ft`
          : raceFt >= 60
            ? `Darkvision ${raceFt} ft`
            : `Normal Vision ${raceFt} ft`,
      source: 'race_default'
    };
  }

  // 4. Fallback if token has no character sheet (e.g. custom ally / summon)
  if (hudCharacter?.race) {
    const raceFt = getRaceDefaultVisionFt(hudCharacter.race);
    return {
      radiusFt: raceFt,
      label: raceFt >= 60 ? `Darkvision ${raceFt} ft` : `Normal Vision ${raceFt} ft`,
      source: 'race_default'
    };
  }

  const fallbackFt = typeof token?.visionRadius === 'number' && token.visionRadius > 0 ? token.visionRadius : NORMAL_VISION_FT;
  return {
    radiusFt: fallbackFt,
    label: `Vision ${fallbackFt} ft`,
    source: 'token_fallback'
  };
}

export function resolveCharacterVisionRadiusFt(
  token: any,
  customCharacters?: Character[],
  hudCharacter?: { senses?: string; visionRadius?: number; race?: string; traits?: Array<{ name?: string; description?: string }> } | null
): number {
  return resolveCharacterVision(token, customCharacters, hudCharacter).radiusFt;
}
