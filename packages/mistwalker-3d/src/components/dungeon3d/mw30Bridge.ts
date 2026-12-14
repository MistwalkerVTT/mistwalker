import {
  isMonsterToken,
  parseSpeedFt,
  type RoomAnnotation,
  type SceneLike,
  type SceneToken,
} from '../../contract';
import { convertMistWalkerSceneTo3D } from './sceneTo3D';
import type {
  BlueprintAbility,
  BlueprintCombatant,
  BlueprintZone,
  Dungeon3DBlueprint,
} from './dungeonBlueprint';

function buildDefaultAbilitiesForToken(token: SceneToken, isEnemy: boolean): BlueprintAbility[] {
  const lower = (token.name || '').toLowerCase();
  if (!isEnemy) {
    if (lower.includes('stavros') || lower.includes('paladin') || lower.includes('fighter')) {
      return [
        {
          id: 'smite_blade',
          name: 'Radiant Cleave',
          rangeFt: 5,
          damageDice: '1d10+4',
          attackBonus: 6,
          damageType: 'radiant',
          vfxRecipeId: 'stavros_radiant_cleave',
        },
        {
          id: 'sacred_lance',
          name: 'Radiant Bolt',
          rangeFt: 45,
          damageDice: '1d8+3',
          attackBonus: 5,
          damageType: 'radiant',
          vfxRecipeId: 'stavros_sacred_bolt',
        },
      ];
    }
    return [
      {
        id: 'hero_strike',
        name: 'Steel Strike',
        rangeFt: 5,
        damageDice: '1d8+3',
        attackBonus: 5,
        damageType: 'slashing',
      },
      {
        id: 'hero_arc_bolt',
        name: 'Arcane Shot',
        rangeFt: 50,
        damageDice: '1d8+3',
        attackBonus: 5,
        damageType: 'lightning',
      },
    ];
  }

  if (lower.includes('crossbow') || lower.includes('archer') || lower.includes('ranger')) {
    return [
      {
        id: 'heavy_bolt',
        name: 'Heavy Crossbow',
        rangeFt: 60,
        damageDice: '1d10+2',
        attackBonus: 4,
        damageType: 'piercing',
      },
    ];
  }
  if (lower.includes('pit fiend') || lower.includes('manticore') || lower.includes('boss')) {
    return [
      {
        id: 'boss_claw',
        name: 'Infernal Rend',
        rangeFt: 10,
        damageDice: '2d8+5',
        attackBonus: 7,
        damageType: 'slashing',
      },
      {
        id: 'boss_hellfire',
        name: 'Hellfire Nova',
        rangeFt: 40,
        damageDice: '2d6+4',
        attackBonus: 6,
        aoeRadiusFt: 10,
        damageType: 'fire',
        cooldownTurns: 2,
      },
    ];
  }
  return [
    {
      id: 'enemy_strike',
      name: 'Wicked Strike',
      rangeFt: 5,
      damageDice: '1d8+2',
      attackBonus: 4,
      damageType: 'slashing',
    },
  ];
}

/**
 * Pure Read-Only Bridge: converts any MistWalker 3.0 SceneLike into a playable
 * Dungeon3DBlueprint without modifying MistWalker 3.0's state, files, or database.
 */
export function convertMistWalker30SceneToBlueprint(scene: SceneLike): Dungeon3DBlueprint {
  const converted = convertMistWalkerSceneTo3D(scene);
  const cellPx = converted.cellPx;

  const zones: BlueprintZone[] = (scene.roomAnnotations || []).map((z: RoomAnnotation, idx) => {
    const b = z.bounds || { x: 0, y: 0, width: 20, height: 20 };
    return {
      id: z.id || `mw30_zone_${idx}`,
      name: z.roomName || z.label || `Chamber ${idx + 1}`,
      gx: (b.x / 100) * converted.gridW,
      gz: (b.y / 100) * converted.gridH,
      widthSquares: Math.max(2, (b.width / 100) * converted.gridW),
      depthSquares: Math.max(2, (b.height / 100) * converted.gridH),
      narration: z.boxedText || `You step into ${z.roomName || z.label || 'an uncharted chamber'}.`,
      ambientMood: z.isHazard ? 'boss' : 'normal',
      discovered: idx === 0,
    };
  });

  const combatants: BlueprintCombatant[] = (scene.tokens || []).map((t: SceneToken) => {
    const isEnemy = isMonsterToken(t);
    const gx = Math.max(0.5, Math.min(converted.gridW - 0.5, (t.x || 0) / cellPx));
    const gz = Math.max(0.5, Math.min(converted.gridH - 0.5, (t.y || 0) / cellPx));
    const maxHp = Number(t.maxHp || t.hp || (isEnemy ? 24 : 38));
    const ac = Number(t.ac || (isEnemy ? 13 : 16));
    const lower = (t.name || '').toLowerCase();
    const role = !isEnemy
      ? 'hero'
      : lower.includes('boss') || lower.includes('fiend') || lower.includes('dragon')
        ? 'boss'
        : lower.includes('crossbow') || lower.includes('archer')
          ? 'ranged'
          : 'melee';

    return {
      id: t.id,
      name: t.name || (isEnemy ? 'Dungeon Foe' : 'Adventurer'),
      team: isEnemy ? 'enemy' : 'hero',
      role,
      gx,
      gz,
      elevationFt: Number(t.elevation || 0),
      sizeSquares: Math.max(1, Math.round(t.size || 1)),
      maxHp,
      ac,
      speedFt: parseSpeedFt(t.speed, 30),
      visionRangeFt: Number(t.visionRangeFt || t.darkvisionFt || 60),
      color: isEnemy ? '#ef4444' : '#38bdf8',
      modelUrl: t.model3d?.url,
      abilities: buildDefaultAbilitiesForToken(t, isEnemy),
    };
  });

  return {
    id: scene.sceneId || `mw30_${Date.now()}`,
    title: converted.title,
    subtitle: 'Imported Read-Only from MistWalker 3.0',
    gridW: converted.gridW,
    gridH: converted.gridH,
    cellPx,
    mapUrl: converted.mapUrl || '/assets/dungeon3d/base_map_sunken_citadel_48x32.png',
    reliefScale: scene.scene3d?.reliefStrength ?? 0.75,
    waterMode: 'off',
    waterLevel: 0.2,
    moodLighting: Boolean(scene.scene3d?.moodLight),
    walls: converted.walls,
    platforms: [],
    props: converted.props,
    zones,
    interactables: [],
    combatants,
    sourceSceneId: scene.sceneId,
    rawRoomAnnotations: scene.roomAnnotations,
    rawTokens: scene.tokens,
  };
}
