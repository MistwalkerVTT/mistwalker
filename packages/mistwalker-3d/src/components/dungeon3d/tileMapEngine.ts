import { Map as RotMap } from 'rot-js';
import type { WallSegment } from '../../contract';

export type TileMaterialId = 'stone' | 'crypt' | 'wood' | 'lava' | 'water';

export interface TileMaterialConfig {
  id: TileMaterialId;
  label: string;
  textureUrl?: string;
  fallbackColor: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  roughness: number;
}

export const TILE_MATERIALS: Record<TileMaterialId, TileMaterialConfig> = {
  stone: {
    id: 'stone',
    label: 'Stone Flagstone',
    textureUrl: '/assets/dungeon3d/floor_stone.jpg',
    fallbackColor: 0x475569,
    roughness: 0.88,
  },
  crypt: {
    id: 'crypt',
    label: 'Crypt Slate',
    textureUrl: '/assets/dungeon3d/floor_crypt.jpg',
    fallbackColor: 0x334155,
    roughness: 0.82,
  },
  wood: {
    id: 'wood',
    label: 'Oak Planks',
    textureUrl: '/assets/dungeon3d/floor_wood.jpg',
    fallbackColor: 0x78350f,
    roughness: 0.78,
  },
  water: {
    id: 'water',
    label: 'Deep Water',
    fallbackColor: 0x0e7490,
    emissiveColor: 0x083344,
    emissiveIntensity: 0.35,
    roughness: 0.18,
  },
  lava: {
    id: 'lava',
    label: 'Molten Lava',
    fallbackColor: 0xea580c,
    emissiveColor: 0xdc2626,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  },
};

export function tileKey(gx: number, gz: number): string {
  return `${gx},${gz}`;
}

export function parseTileKey(key: string): { gx: number; gz: number } {
  const [x, z] = key.split(',').map(Number);
  return { gx: x, gz: z };
}

/**
 * Generates merged perimeter WallSegment[] around all painted floor tiles.
 * Any tile edge bordering empty void becomes a 3D wall; shared edges between
 * two painted tiles remain open interior space.
 */
export function generateAutoWalls(
  tiles: Map<string, TileMaterialId>,
  cellPx: number
): WallSegment[] {
  const walls: WallSegment[] = [];
  if (tiles.size === 0) return walls;

  // Collect horizontal edges (keyed by z-row) and vertical edges (keyed by x-col)
  const hEdges = new Map<number, number[]>(); // z -> list of gx
  const vEdges = new Map<number, number[]>(); // x -> list of gz

  const addH = (z: number, gx: number) => {
    const arr = hEdges.get(z) || [];
    arr.push(gx);
    hEdges.set(z, arr);
  };
  const addV = (x: number, gz: number) => {
    const arr = vEdges.get(x) || [];
    arr.push(gz);
    vEdges.set(x, arr);
  };

  for (const key of tiles.keys()) {
    const { gx, gz } = parseTileKey(key);
    if (!tiles.has(tileKey(gx, gz - 1))) addH(gz, gx);     // North edge
    if (!tiles.has(tileKey(gx, gz + 1))) addH(gz + 1, gx); // South edge
    if (!tiles.has(tileKey(gx - 1, gz))) addV(gx, gz);     // West edge
    if (!tiles.has(tileKey(gx + 1, gz))) addV(gx + 1, gz); // East edge
  }

  let idCounter = 0;

  // Merge contiguous horizontal runs
  for (const [z, xs] of hEdges.entries()) {
    xs.sort((a, b) => a - b);
    let start = xs[0];
    let prev = xs[0];
    for (let i = 1; i <= xs.length; i++) {
      if (i < xs.length && xs[i] === prev + 1) {
        prev = xs[i];
      } else {
        walls.push({
          id: `auto_h_${idCounter++}`,
          p1: { x: start * cellPx, y: z * cellPx },
          p2: { x: (prev + 1) * cellPx, y: z * cellPx },
          wallType: 'normal',
        });
        if (i < xs.length) {
          start = xs[i];
          prev = xs[i];
        }
      }
    }
  }

  // Merge contiguous vertical runs
  for (const [x, zs] of vEdges.entries()) {
    zs.sort((a, b) => a - b);
    let start = zs[0];
    let prev = zs[0];
    for (let i = 1; i <= zs.length; i++) {
      if (i < zs.length && zs[i] === prev + 1) {
        prev = zs[i];
      } else {
        walls.push({
          id: `auto_v_${idCounter++}`,
          p1: { x: x * cellPx, y: start * cellPx },
          p2: { x: x * cellPx, y: (prev + 1) * cellPx },
          wallType: 'normal',
        });
        if (i < zs.length) {
          start = zs[i];
          prev = zs[i];
        }
      }
    }
  }

  return walls;
}

/**
 * Builds a starter multi-room 3D dungeon so the sandbox opens with
 * textured stone, crypt, wood bridge, and lava/water rooms ready to edit.
 */
export function createStarterDungeonTiles(): Map<string, TileMaterialId> {
  const tiles = new Map<string, TileMaterialId>();

  const fillRect = (x0: number, z0: number, w: number, h: number, mat: TileMaterialId) => {
    for (let x = x0; x < x0 + w; x++) {
      for (let z = z0; z < z0 + h; z++) {
        tiles.set(tileKey(x, z), mat);
      }
    }
  };

  // West Entrance Hall (Stone)
  fillRect(3, 5, 5, 6, 'stone');
  // Central Corridor (Wood bridge over water/lava)
  fillRect(8, 7, 3, 2, 'wood');
  // Main Central Crypt Chamber
  fillRect(11, 4, 6, 8, 'crypt');
  // East Sanctum (Stone)
  fillRect(17, 6, 4, 4, 'stone');
  // Small Lava Pit accent inside crypt
  fillRect(13, 7, 2, 2, 'lava');

  return tiles;
}

/**
 * Generates a procedural 3D dungeon (rooms, corridors, and hinged doors) using rot-js Digger.
 */
export function generateRotDungeon(
  gridW: number,
  gridH: number,
  cellPx: number
): { tiles: Map<string, TileMaterialId>; doors: WallSegment[] } {
  const tiles = new Map<string, TileMaterialId>();
  const doors: WallSegment[] = [];
  const digger = new RotMap.Digger(gridW, gridH, {
    roomWidth: [3, 7],
    roomHeight: [3, 6],
    corridorLength: [2, 6],
    dugPercentage: 0.42,
  });

  digger.create((x, y, value) => {
    if (value === 0) {
      tiles.set(tileKey(x, y), 'stone');
    }
  });

  // Paint room interiors with Crypt Slate and place hinged 3D doors at room entrances
  const seenDoors = new Set<string>();
  const rooms = digger.getRooms();
  rooms.forEach((room, idx) => {
    const mat: TileMaterialId = idx % 2 === 0 ? 'crypt' : 'stone';
    for (let x = room.getLeft(); x <= room.getRight(); x++) {
      for (let y = room.getTop(); y <= room.getBottom(); y++) {
        tiles.set(tileKey(x, y), mat);
      }
    }
    room.getDoors((dx, dy) => {
      const k = tileKey(dx, dy);
      if (seenDoors.has(k)) return;
      seenDoors.add(k);

      // Determine door orientation by checking whether North/South or East/West are open
      const northOpen = tiles.has(tileKey(dx, dy - 1));
      const southOpen = tiles.has(tileKey(dx, dy + 1));
      const isVerticalPassage = northOpen && southOpen;

      doors.push({
        id: `rot_door_${dx}_${dy}`,
        p1: isVerticalPassage
          ? { x: dx * cellPx, y: (dy + 0.5) * cellPx }
          : { x: (dx + 0.5) * cellPx, y: dy * cellPx },
        p2: isVerticalPassage
          ? { x: (dx + 1) * cellPx, y: (dy + 0.5) * cellPx }
          : { x: (dx + 0.5) * cellPx, y: (dy + 1) * cellPx },
        wallType: 'door',
        doorState: 'closed',
      });
    });
  });

  return { tiles, doors };
}

/**
 * Generates an organic, connected 3D cavern using rot-js Cellular automata.
 */
export function generateRotCavern(
  gridW: number,
  gridH: number
): Map<string, TileMaterialId> {
  const tiles = new Map<string, TileMaterialId>();
  const cellular = new RotMap.Cellular(gridW, gridH);
  cellular.randomize(0.48);

  for (let i = 0; i < 4; i++) {
    cellular.create();
  }

  cellular.connect((x, y, value) => {
    // Keep a 1-tile border around the map so Auto-Wall closes the cavern cleanly
    if (x <= 0 || x >= gridW - 1 || y <= 0 || y >= gridH - 1) return;
    if (value === 1) {
      tiles.set(tileKey(x, y), (x + y) % 5 === 0 ? 'crypt' : 'stone');
    }
  }, 1);

  return tiles;
}
