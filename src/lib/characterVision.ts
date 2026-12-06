import type { Character } from '../types/character';
import type { SceneLightLevel, VisionConfig, CarriedLightType, TokenVisionCondition, RoomAnnotation } from '../types';
import { isRoomZone } from '../types';
import { isPointInPolygon } from './visionEngine';
import { DEFAULT_CHARACTERS, isDdbMatch } from '../data/defaultCharacters';

export const NORMAL_VISION_FT = 15;
export const BLINDED_VISION_FT = 5;
export const DIM_LIGHT_VISION_FT = 45;
export const BRIGHT_LIGHT_VISION_FT = 150;
export const STANDARD_DARKVISION_FT = 60;
export const SUPERIOR_DARKVISION_FT = 120;
export const TORCH_LIGHT_RADIUS_FT = 40; // 20 ft bright + 20 ft dim

export interface CarriedLightPreset {
  id: CarriedLightType;
  label: string;
  shortLabel: string;
  emoji: string;
  radiusFt: number;
  brightFt: number;
  dimFt: number;
  color: string;
  badgeFill: string;
  badgeStroke: string;
  isMagical?: boolean;
}

export const CARRIED_LIGHT_PRESETS: Record<CarriedLightType, CarriedLightPreset> = {
  none: {
    id: 'none',
    label: 'No Light',
    shortLabel: 'Off',
    emoji: '',
    radiusFt: 0,
    brightFt: 0,
    dimFt: 0,
    color: '#ffd166',
    badgeFill: '#18181b',
    badgeStroke: '#52525b'
  },
  candle: {
    id: 'candle',
    label: 'Candle (10 ft)',
    shortLabel: 'Candle',
    emoji: '🕯️',
    radiusFt: 10,
    brightFt: 5,
    dimFt: 5,
    color: '#fcd34d',
    badgeFill: '#451a03',
    badgeStroke: '#fbbf24'
  },
  torch: {
    id: 'torch',
    label: 'Torch (40 ft)',
    shortLabel: 'Torch',
    emoji: '🔥',
    radiusFt: 40,
    brightFt: 20,
    dimFt: 20,
    color: '#f59e0b',
    badgeFill: '#431407',
    badgeStroke: '#fb923c'
  },
  light_spell: {
    id: 'light_spell',
    label: 'Light Spell (40 ft)',
    shortLabel: 'Light',
    emoji: '✨',
    radiusFt: 40,
    brightFt: 20,
    dimFt: 20,
    color: '#93c5fd',
    badgeFill: '#172554',
    badgeStroke: '#60a5fa',
    isMagical: true
  },
  lantern: {
    id: 'lantern',
    label: 'Lantern (60 ft)',
    shortLabel: 'Lantern',
    emoji: '🏮',
    radiusFt: 60,
    brightFt: 30,
    dimFt: 30,
    color: '#fbbf24',
    badgeFill: '#422006',
    badgeStroke: '#f59e0b'
  },
  daylight_spell: {
    id: 'daylight_spell',
    label: 'Daylight (120 ft)',
    shortLabel: 'Daylight',
    emoji: '☀️',
    radiusFt: 120,
    brightFt: 60,
    dimFt: 60,
    color: '#fef08a',
    badgeFill: '#422006',
    badgeStroke: '#fde047',
    isMagical: true
  }
};

/**
 * Resolves a token's carried light type (backward-compatible with legacy torchLit boolean).
 */
export function resolveCarriedLight(token: any): CarriedLightPreset {
  const raw = token?.carriedLight as CarriedLightType | undefined;
  if (raw && CARRIED_LIGHT_PRESETS[raw]) {
    return CARRIED_LIGHT_PRESETS[raw];
  }
  if (token?.torchLit) {
    return CARRIED_LIGHT_PRESETS.torch;
  }
  return CARRIED_LIGHT_PRESETS.none;
}

/**
 * Checks if a character has magical-darkness-piercing senses (Truesight, Blindsight, or Devil's Sight).
 */
export function getMagicalDarknessSightFt(
  char?: Character | null,
  hudCharacter?: { senses?: string; traits?: Array<{ name?: string; description?: string }> } | null
): number {
  const blob = [
    hudCharacter?.senses || '',
    char?.senses || '',
    ...(char?.features || []),
    ...(char?.specialFeatures || []).map((f) => `${f.name} ${f.description}`),
    char?.notes || ''
  ].join(' | ');

  let maxFt = 0;
  const regex = /(?:blindsight|truesight|devil['’]?s\s+sight)\s*(?:out\s+to\s+(?:a\s+range\s+of\s+)?)?(\d+)\s*(?:ft|feet)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(blob)) !== null) {
    const val = parseInt(match[1], 10);
    if (!Number.isNaN(val) && val > maxFt) maxFt = val;
  }
  const lower = blob.toLowerCase();
  if (maxFt < 120 && (lower.includes("devil's sight") || lower.includes('devil’s sight'))) {
    maxFt = 120;
  }
  return maxFt;
}

/**
 * Detects if a token center point (px, py) lies inside a RoomAnnotation zone that specifies a local lightLevel.
 */
export function resolveRoomLightForPoint(
  px: number,
  py: number,
  roomAnnotations?: RoomAnnotation[],
  mapDimensions?: { width: number; height: number }
): { lightLevel: SceneLightLevel; roomLabel: string } | null {
  if (!roomAnnotations || roomAnnotations.length === 0 || !mapDimensions || mapDimensions.width <= 0 || mapDimensions.height <= 0) {
    return null;
  }
  const pctX = (px / mapDimensions.width) * 100;
  const pctY = (py / mapDimensions.height) * 100;

  for (const anno of roomAnnotations) {
    if (!isRoomZone(anno)) continue;
    if (!anno.lightLevel || anno.lightLevel === 'inherit') continue;

    if (Array.isArray(anno.polygonPoints) && anno.polygonPoints.length >= 6) {
      if (isPointInPolygon(pctX, pctY, anno.polygonPoints)) {
        return { lightLevel: anno.lightLevel, roomLabel: anno.roomName || anno.label || 'Room' };
      }
    } else if (anno.bounds && anno.bounds.width > 0 && anno.bounds.height > 0) {
      if (
        pctX >= anno.bounds.x &&
        pctX <= anno.bounds.x + anno.bounds.width &&
        pctY >= anno.bounds.y &&
        pctY <= anno.bounds.y + anno.bounds.height
      ) {
        return { lightLevel: anno.lightLevel, roomLabel: anno.roomName || anno.label || 'Room' };
      }
    }
  }
  return null;
}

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

export interface EffectiveTokenVision {
  /** Base sight radius (in feet) before carried light emitters */
  sightRadiusFt: number;
  /** Effective max illuminated radius including carried light / glow light */
  displayRadiusFt: number;
  /** Resolved ambient light level for this specific token */
  lightLevel: SceneLightLevel;
  /** Where the light level came from */
  lightSource: 'token_override' | 'room_zone' | 'map_global';
  /** Room zone name if light came from a room zone */
  roomLabel?: string;
  /** Active vision condition (normal, blinded, magical_darkness) */
  visionCondition: TokenVisionCondition;
  /** Active carried light preset */
  carriedLight: CarriedLightPreset;
  /** Whether carried light should actually emit vision for this token */
  carriedLightActive: boolean;
  /** Human-readable base vision label (e.g. "Normal Vision 15 ft", "Darkvision 60 ft", "Blinded") */
  baseLabel: string;
}

/**
 * Unified 3-layer vision & local lighting resolver for any player/ally token:
 *   1. Token overrides (Blinded / Magical Darkness, explicit visionRadiusOverride, lightLevelOverride)
 *   2. Room Zone local lighting (automatic point-in-polygon / bounds detection)
 *   3. Global Map Scene Light Setting (Bright / Dim / Darkness)
 *   + Carried Light source (Candle 10ft / Torch 40ft / Light 40ft / Lantern 60ft / Daylight 120ft)
 */
export function resolveEffectiveTokenVision(params: {
  token: any;
  characters?: Character[];
  visionConfig?: Partial<VisionConfig> | null;
  roomAnnotations?: RoomAnnotation[];
  mapDimensions?: { width: number; height: number };
  gridSize: number;
  useCharacterSheet: boolean;
  hudCharacter?: { senses?: string; visionRadius?: number; race?: string; traits?: Array<{ name?: string; description?: string }> } | null;
}): EffectiveTokenVision {
  const { token, characters, visionConfig, roomAnnotations, mapDimensions, gridSize, useCharacterSheet, hudCharacter } = params;

  const hasBlindedCondition =
    Array.isArray(token?.conditions) &&
    token.conditions.some((c: any) => typeof c === 'string' && c.toLowerCase() === 'blinded');
  const rawCond = (token?.visionCondition as TokenVisionCondition | undefined) || 'normal';
  const visionCondition: TokenVisionCondition =
    rawCond === 'blinded' || hasBlindedCondition
      ? 'blinded'
      : rawCond === 'magical_darkness'
        ? 'magical_darkness'
        : 'normal';

  const carriedLight = resolveCarriedLight(token);
  const hasGlowLight = Boolean(token?.glowLight);

  // Resolve 3-tier local light level: Token Override > Room Zone > Global Map
  const tokenCenterOffset = ((token?.size || 1) * gridSize) / 2;
  const cx = (token?.x || 0) + tokenCenterOffset;
  const cy = (token?.y || 0) + tokenCenterOffset;

  let lightLevel: SceneLightLevel;
  let lightSource: 'token_override' | 'room_zone' | 'map_global';
  let roomLabel: string | undefined;

  const tokenLightOverride = token?.lightLevelOverride as ('inherit' | SceneLightLevel | undefined);
  if (tokenLightOverride === 'bright' || tokenLightOverride === 'dim' || tokenLightOverride === 'darkness') {
    lightLevel = tokenLightOverride;
    lightSource = 'token_override';
  } else {
    const roomMatch = resolveRoomLightForPoint(cx, cy, roomAnnotations, mapDimensions);
    if (roomMatch) {
      lightLevel = roomMatch.lightLevel;
      lightSource = 'room_zone';
      roomLabel = roomMatch.roomLabel;
    } else {
      lightLevel = resolveSceneLightLevel(visionConfig);
      lightSource = 'map_global';
    }
  }

  // Case 1: Blinded — strictly 5 ft (own square) regardless of light or darkvision
  if (visionCondition === 'blinded') {
    return {
      sightRadiusFt: BLINDED_VISION_FT,
      displayRadiusFt: BLINDED_VISION_FT,
      lightLevel: 'darkness',
      lightSource,
      roomLabel,
      visionCondition,
      carriedLight,
      carriedLightActive: false,
      baseLabel: 'Blinded (5 ft)'
    };
  }

  // Case 2: Magical Darkness — suppresses normal Darkvision & non-magical light; Daylight spell or Truesight/Blindsight/Devil's Sight pierces
  if (visionCondition === 'magical_darkness') {
    const char = findCharacterForToken(token, characters);
    const specialFt = getMagicalDarknessSightFt(char, hudCharacter);
    const sightRadiusFt = Math.max(BLINDED_VISION_FT, specialFt);
    const daylightPierces = carriedLight.id === 'daylight_spell';
    const carriedLightActive = daylightPierces;
    const displayRadiusFt = daylightPierces ? Math.max(sightRadiusFt, carriedLight.radiusFt) : sightRadiusFt;
    return {
      sightRadiusFt,
      displayRadiusFt,
      lightLevel: daylightPierces ? 'bright' : 'darkness',
      lightSource,
      roomLabel,
      visionCondition,
      carriedLight,
      carriedLightActive,
      baseLabel: specialFt > 0 ? `Pierces Magical Darkness (${specialFt} ft)` : 'Magical Darkness (5 ft)'
    };
  }

  // Case 3: Normal vision resolution
  let baseFt: number;
  let baseLabel: string;

  if (typeof token?.visionRadiusOverride === 'number' && token.visionRadiusOverride > 0) {
    baseFt = token.visionRadiusOverride;
    baseLabel = `Override ${baseFt} ft`;
  } else if (useCharacterSheet) {
    const resolved = resolveCharacterVision(token, characters, hudCharacter);
    baseFt = resolved.radiusFt;
    baseLabel = resolved.label;
  } else {
    baseFt = typeof token?.visionRadius === 'number' ? token.visionRadius : STANDARD_DARKVISION_FT;
    baseLabel = `Vision ${baseFt} ft`;
  }

  const sightRadiusFt = applyLightLevelToVisionFt(baseFt, lightLevel);
  const carriedLightActive = carriedLight.radiusFt > 0;
  const maxLightFt = Math.max(
    carriedLightActive ? carriedLight.radiusFt : 0,
    hasGlowLight ? TORCH_LIGHT_RADIUS_FT : 0
  );
  const displayRadiusFt = Math.max(sightRadiusFt, maxLightFt);

  return {
    sightRadiusFt,
    displayRadiusFt,
    lightLevel,
    lightSource,
    roomLabel,
    visionCondition,
    carriedLight,
    carriedLightActive,
    baseLabel
  };
}
