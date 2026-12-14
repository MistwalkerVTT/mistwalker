import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { resolve3DAssetUrl } from './assetUrl3D';
import { getMaterialDef, getMaterialPbrBundle } from './materialCatalog';
import { applyGrimdarkSurfaceShader } from './grimdarkShaders';
import { fetchModelBufferWithCache } from './mini3dLoader';
import { createContactShadowDecal, getTorchHaloTexture } from './atmosphere3D';

export type DungeonPackPropType =
  | 'altar'
  | 'bone_pile'
  | 'loot_pile'
  | 'mimic_chest'
  | 'treasure_chest'
  | 'canaith_mandolin'
  | 'flute'
  | 'horn'
  | 'bagpipes'
  | 'open_grave'
  | 'summoning_circle'
  | 'sphere_annihilation'
  | 'lute'
  | 'pan_flute'
  | 'pirate_ship'
  | 'great_blue_devil'
  | 'emerald_wave_statue'
  | 'triangular_altar'
  | 'control_obelisk'
  | 'simulacrum_cylinder'
  // Free CC0 Reusable Dungeon, Tomb, Tavern & Casino Props (Poly Haven + KayKit)
  | 'barrel_cluster'
  | 'wine_barrel'
  | 'worn_bookshelf'
  | 'tome_stack'
  | 'alchemy_glassware'
  | 'stone_fire_pit'
  | 'castle_door'
  | 'iron_gate'
  | 'gothic_statue'
  | 'dungeon_boulder'
  | 'mossy_rocks'
  | 'wooden_crate'
  | 'wooden_ladder'
  | 'tomb_urn'
  | 'ornate_chandelier'
  | 'gothic_cabinet'
  | 'gothic_bed'
  | 'gothic_lounge_table'
  | 'ornate_mirror'
  | 'brass_candelabra'
  | 'brass_goblets'
  | 'tavern_table'
  | 'tavern_chair'
  | 'velvet_armchair'
  | 'iron_lantern'
  | 'marble_bust'
  | 'chess_set'
  | 'bronze_lion_relief'
  | 'crimson_banner'
  | 'coin_stack'
  | 'dungeon_rubble'
  | 'tavern_keg'
  | 'floor_grate'
  | 'spike_trap'
  | 'banquet_table'
  | 'weapon_trophy'
  // Free CC0 Sculpted Cliff Walls, Cave Faces, Jungle Trees, Roots & Bushes (Poly Haven)
  | 'cave_rock_wall_a'
  | 'cave_rock_wall_b'
  | 'cliff_face_coastal'
  | 'cliff_face_crag'
  | 'avernus_crag_rock'
  | 'cavern_boulder_cluster'
  | 'jungle_tree_a'
  | 'jungle_tree_b'
  | 'dead_tree_trunk'
  | 'gnarled_roots'
  | 'jungle_fern'
  | 'wild_bush_a'
  | 'wild_bush_b'
  | 'moss_patch'
  | 'tree_stump'
  | 'dry_branches';

export type PropType =
  | 'torch'
  | 'green_brazier'
  | 'pillar'
  | 'beveled_pillar'
  | 'prism_altar'
  | 'red_crystal_pedestal'
  | 'chest'
  | DungeonPackPropType;

export const DUNGEON_PACK_PROPS: Record<
  DungeonPackPropType,
  { label: string; url: string; footprintSquares: number }
> = {
  altar: {
    label: 'Altar',
    url: '/assets/models3d/dungeonset_altar_no_base.glb',
    footprintSquares: 1.35,
  },
  bone_pile: {
    label: 'Bone Pile',
    url: '/assets/models3d/dungeonset_bone_pile_no_base.glb',
    footprintSquares: 0.95,
  },
  loot_pile: {
    label: 'Loot Pile',
    url: '/assets/models3d/dungeonset_loot_pile_no_base.glb',
    footprintSquares: 0.95,
  },
  mimic_chest: {
    label: 'Mimic',
    url: '/assets/models3d/dungeonset_mimic_chest_no_base.glb',
    footprintSquares: 0.88,
  },
  treasure_chest: {
    label: 'Gold Chest',
    url: '/assets/models3d/dungeonset_treasure_chest_no_base.glb',
    footprintSquares: 0.88,
  },
  canaith_mandolin: {
    label: 'Canaith Mandolin',
    url: '/assets/models3d/campaigns/prop_canaith_mandolin.glb',
    footprintSquares: 0.72,
  },
  flute: {
    label: 'Enchanted Flute',
    url: '/assets/models3d/campaigns/prop_flute.glb',
    footprintSquares: 0.62,
  },
  horn: {
    label: 'War Horn',
    url: '/assets/models3d/campaigns/prop_horn.glb',
    footprintSquares: 0.68,
  },
  bagpipes: {
    label: 'Conservatory Bagpipes',
    url: '/assets/models3d/campaigns/prop_bagpipes.glb',
    footprintSquares: 0.75,
  },
  open_grave: {
    label: 'Open Grave',
    url: '/assets/models3d/campaigns/prop_open_grave.glb',
    footprintSquares: 1.55,
  },
  summoning_circle: {
    label: 'Summoning Circle',
    url: '/assets/models3d/campaigns/prop_summoning_circle.glb',
    footprintSquares: 2.4,
  },
  sphere_annihilation: {
    label: 'Sphere of Annihilation',
    url: '/assets/models3d/campaigns/prop_sphere_annihilation.glb',
    footprintSquares: 0.9,
  },
  lute: {
    label: 'Discordance Lute',
    url: '/assets/models3d/campaigns/prop_lute.glb',
    footprintSquares: 0.65,
  },
  pan_flute: {
    label: 'Discordance Pan Flute',
    url: '/assets/models3d/campaigns/prop_pan_flute.glb',
    footprintSquares: 0.58,
  },
  pirate_ship: {
    label: 'Lagoon Hunting Ship',
    url: '/assets/models3d/campaigns/prop_pirate_ship.glb',
    footprintSquares: 3.5,
  },
  great_blue_devil: {
    label: 'T4: Face of the Great Blue Devil',
    url: '/assets/models3d/campaigns/prop_t4_great_blue_devil.glb',
    footprintSquares: 2.0,
  },
  emerald_wave_statue: {
    label: 'T6: Emerald Crashing-Wave Statue',
    url: '/assets/models3d/campaigns/prop_t6_emerald_wave_statue.glb',
    footprintSquares: 1.25,
  },
  triangular_altar: {
    label: 'T11: Triangular Altar of Three Chests',
    url: '/assets/models3d/campaigns/prop_t11_triangular_altar.glb',
    footprintSquares: 1.85,
  },
  control_obelisk: {
    label: 'T15: Juggernaut Control Obelisk',
    url: '/assets/models3d/campaigns/prop_t15_control_obelisk.glb',
    footprintSquares: 1.2,
  },
  simulacrum_cylinder: {
    label: 'T23: Simulacrum Glass Cylinder',
    url: '/assets/models3d/campaigns/prop_t23_simulacrum_cylinder.glb',
    footprintSquares: 1.0,
  },
  // Free CC0 Reusable Dungeon, Tomb, Tavern & Casino Props (Poly Haven + KayKit)
  barrel_cluster: {
    label: 'Wooden Barrel Cluster',
    url: '/assets/models3d/props/prop_barrel_cluster.glb',
    footprintSquares: 1.15,
  },
  wine_barrel: {
    label: 'Wine Cask Barrel',
    url: '/assets/models3d/props/prop_wine_barrel.glb',
    footprintSquares: 0.75,
  },
  worn_bookshelf: {
    label: 'Worn Bookshelf',
    url: '/assets/models3d/props/prop_worn_bookshelf.glb',
    footprintSquares: 1.2,
  },
  tome_stack: {
    label: 'Tome Stack',
    url: '/assets/models3d/props/prop_tome_stack.glb',
    footprintSquares: 0.55,
  },
  alchemy_glassware: {
    label: 'Alchemist Glassware',
    url: '/assets/models3d/props/prop_alchemy_glassware.glb',
    footprintSquares: 0.8,
  },
  stone_fire_pit: {
    label: 'Stone Fire Pit',
    url: '/assets/models3d/props/prop_stone_fire_pit.glb',
    footprintSquares: 1.25,
  },
  castle_door: {
    label: 'Heavy Castle Door',
    url: '/assets/models3d/props/prop_castle_door.glb',
    footprintSquares: 1.4,
  },
  iron_gate: {
    label: 'Iron Portcullis Gate',
    url: '/assets/models3d/props/prop_iron_gate.glb',
    footprintSquares: 1.5,
  },
  gothic_statue: {
    label: 'Gothic Stone Statue',
    url: '/assets/models3d/props/prop_gothic_statue.glb',
    footprintSquares: 1.1,
  },
  dungeon_boulder: {
    label: 'Dungeon Boulder',
    url: '/assets/models3d/props/prop_dungeon_boulder.glb',
    footprintSquares: 1.4,
  },
  mossy_rocks: {
    label: 'Mossy Rock Cluster',
    url: '/assets/models3d/props/prop_mossy_rocks.glb',
    footprintSquares: 1.35,
  },
  wooden_crate: {
    label: 'Wooden Supply Crate',
    url: '/assets/models3d/props/prop_wooden_crate.glb',
    footprintSquares: 0.85,
  },
  wooden_ladder: {
    label: 'Wooden Ladder',
    url: '/assets/models3d/props/prop_wooden_ladder.glb',
    footprintSquares: 0.65,
  },
  tomb_urn: {
    label: 'Ancient Tomb Urn',
    url: '/assets/models3d/props/prop_tomb_urn.glb',
    footprintSquares: 0.6,
  },
  ornate_chandelier: {
    label: 'Ornate Chandelier',
    url: '/assets/models3d/props/prop_ornate_chandelier.glb',
    footprintSquares: 1.4,
  },
  gothic_cabinet: {
    label: 'Gothic Cabinet',
    url: '/assets/models3d/props/prop_gothic_cabinet.glb',
    footprintSquares: 1.1,
  },
  gothic_bed: {
    label: 'Gothic Canopy Bed',
    url: '/assets/models3d/props/prop_gothic_bed.glb',
    footprintSquares: 1.85,
  },
  gothic_lounge_table: {
    label: 'Gothic Lounge Table',
    url: '/assets/models3d/props/prop_gothic_lounge_table.glb',
    footprintSquares: 1.2,
  },
  ornate_mirror: {
    label: 'Ornate Gilded Mirror',
    url: '/assets/models3d/props/prop_ornate_mirror.glb',
    footprintSquares: 0.9,
  },
  brass_candelabra: {
    label: 'Brass Candelabra',
    url: '/assets/models3d/props/prop_brass_candelabra.glb',
    footprintSquares: 0.6,
  },
  brass_goblets: {
    label: 'Brass Goblets',
    url: '/assets/models3d/props/prop_brass_goblets.glb',
    footprintSquares: 0.45,
  },
  tavern_table: {
    label: 'Heavy Wooden Table',
    url: '/assets/models3d/props/prop_tavern_table.glb',
    footprintSquares: 1.5,
  },
  tavern_chair: {
    label: 'Wooden Tavern Chair',
    url: '/assets/models3d/props/prop_tavern_chair.glb',
    footprintSquares: 0.65,
  },
  velvet_armchair: {
    label: 'Plush Lounge Armchair',
    url: '/assets/models3d/props/prop_velvet_armchair.glb',
    footprintSquares: 0.95,
  },
  iron_lantern: {
    label: 'Iron Lantern',
    url: '/assets/models3d/props/prop_iron_lantern.glb',
    footprintSquares: 0.45,
  },
  marble_bust: {
    label: 'Marble Bust',
    url: '/assets/models3d/props/prop_marble_bust.glb',
    footprintSquares: 0.7,
  },
  chess_set: {
    label: 'Ornate Chess Set',
    url: '/assets/models3d/props/prop_chess_set.glb',
    footprintSquares: 0.65,
  },
  bronze_lion_relief: {
    label: 'Bronze Lion Relief',
    url: '/assets/models3d/props/prop_bronze_lion_relief.glb',
    footprintSquares: 0.85,
  },
  crimson_banner: {
    label: 'Crimson Dungeon Banner',
    url: '/assets/models3d/props/prop_crimson_banner.glb',
    footprintSquares: 0.8,
  },
  coin_stack: {
    label: 'Gold / Soul Coin Stack',
    url: '/assets/models3d/props/prop_coin_stack.glb',
    footprintSquares: 0.65,
  },
  dungeon_rubble: {
    label: 'Dungeon Rubble Pile',
    url: '/assets/models3d/props/prop_dungeon_rubble.glb',
    footprintSquares: 1.35,
  },
  tavern_keg: {
    label: 'Decorated Tavern Keg',
    url: '/assets/models3d/props/prop_tavern_keg.glb',
    footprintSquares: 0.75,
  },
  floor_grate: {
    label: 'Iron Floor Grate',
    url: '/assets/models3d/props/prop_floor_grate.glb',
    footprintSquares: 1.5,
  },
  spike_trap: {
    label: 'Spike Pit Trap',
    url: '/assets/models3d/props/prop_spike_trap.glb',
    footprintSquares: 1.5,
  },
  banquet_table: {
    label: 'Banquet Feast Table',
    url: '/assets/models3d/props/prop_banquet_table.glb',
    footprintSquares: 2.1,
  },
  weapon_trophy: {
    label: 'Gilded Weapon Trophy',
    url: '/assets/models3d/props/prop_weapon_trophy.glb',
    footprintSquares: 0.85,
  },
  // Free CC0 Sculpted Cliff Walls, Cave Faces, Jungle Trees, Roots & Bushes (Poly Haven)
  cave_rock_wall_a: {
    label: 'Sculpted Cave Rock Wall A',
    url: '/assets/models3d/props/prop_cave_rock_wall_a.glb',
    footprintSquares: 2.6,
  },
  cave_rock_wall_b: {
    label: 'Sculpted Cave Rock Wall B',
    url: '/assets/models3d/props/prop_cave_rock_wall_b.glb',
    footprintSquares: 2.6,
  },
  cliff_face_coastal: {
    label: 'Jagged Cliff Face A',
    url: '/assets/models3d/props/prop_cliff_face_coastal.glb',
    footprintSquares: 3.2,
  },
  cliff_face_crag: {
    label: 'Craggy Basalt Cliff Face',
    url: '/assets/models3d/props/prop_cliff_face_crag.glb',
    footprintSquares: 3.0,
  },
  avernus_crag_rock: {
    label: 'Scorched Volcanic Crag',
    url: '/assets/models3d/props/prop_avernus_crag_rock.glb',
    footprintSquares: 1.6,
  },
  cavern_boulder_cluster: {
    label: 'Cavern Boulder Cluster',
    url: '/assets/models3d/props/prop_cavern_boulder_cluster.glb',
    footprintSquares: 1.9,
  },
  jungle_tree_a: {
    label: 'Jungle Canopy Tree',
    url: '/assets/models3d/props/prop_jungle_tree_a.glb',
    footprintSquares: 2.8,
  },
  jungle_tree_b: {
    label: 'Twisted Jungle Tree',
    url: '/assets/models3d/props/prop_jungle_tree_b.glb',
    footprintSquares: 2.6,
  },
  dead_tree_trunk: {
    label: 'Dead Gnarled Tree Trunk',
    url: '/assets/models3d/props/prop_dead_tree_trunk.glb',
    footprintSquares: 1.8,
  },
  gnarled_roots: {
    label: 'Gnarled Tree Roots',
    url: '/assets/models3d/props/prop_gnarled_roots.glb',
    footprintSquares: 1.7,
  },
  jungle_fern: {
    label: 'Jungle Fern Cluster',
    url: '/assets/models3d/props/prop_jungle_fern.glb',
    footprintSquares: 0.9,
  },
  wild_bush_a: {
    label: 'Wild Overgrown Bush A',
    url: '/assets/models3d/props/prop_wild_bush_a.glb',
    footprintSquares: 1.2,
  },
  wild_bush_b: {
    label: 'Wild Overgrown Bush B',
    url: '/assets/models3d/props/prop_wild_bush_b.glb',
    footprintSquares: 1.1,
  },
  moss_patch: {
    label: 'Overgrown Moss Mound',
    url: '/assets/models3d/props/prop_moss_patch.glb',
    footprintSquares: 1.0,
  },
  tree_stump: {
    label: 'Ancient Tree Stump',
    url: '/assets/models3d/props/prop_tree_stump.glb',
    footprintSquares: 1.1,
  },
  dry_branches: {
    label: 'Twisted Dead Branches',
    url: '/assets/models3d/props/prop_dry_branches.glb',
    footprintSquares: 1.2,
  },
};

export function isDungeonPackProp(type: PropType): type is DungeonPackPropType {
  return type in DUNGEON_PACK_PROPS;
}

const propDracoLoader = new DRACOLoader();
propDracoLoader.setDecoderPath(resolve3DAssetUrl('/assets/draco/'));
const propGltfLoader = new GLTFLoader();
propGltfLoader.setDRACOLoader(propDracoLoader);

export interface DungeonProp {
  id: string;
  type: PropType;
  gx: number;
  gz: number;
  yOffset?: number;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  mirrorX?: boolean;
  mirrorZ?: boolean;
  materialId?: string;
}

export interface BuiltPropsResult {
  group: THREE.Group;
  torchLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>;
  dispose: () => void;
}

/**
 * Builds 3D dungeon props (flickering torch braziers, stone pillars, treasure chests)
 * positioned on 5ft grid tiles.
 */
export function buildDungeonProps(
  props: DungeonProp[],
  gridW: number,
  gridH: number,
  wallTexture: THREE.Texture | null,
  defaultPillarMaterial = 'pillar_stone'
): BuiltPropsResult {
  const group = new THREE.Group();
  group.name = 'dungeon-props';

  const MAX_PROP_POINT_LIGHTS = 6; // Cap real-time PointLights so large 27-room dungeons stay silky smooth
  const torchLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }> = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const glbRoots: THREE.Object3D[] = [];
  let isDisposed = false;

  const pillarMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getPillarMat = (matId?: string) => {
    const key = matId || defaultPillarMaterial;
    let m = pillarMatCache.get(key);
    if (!m) {
      const def = getMaterialDef(key);
      const bundle = getMaterialPbrBundle(def, 1, 2);
      const tex = bundle.map || wallTexture;
      const hasPbr = Boolean(bundle.normalMap);
      m = new THREE.MeshStandardMaterial({
        color: tex ? def.baseColor : 0x52525b,
        map: tex,
        normalMap: bundle.normalMap,
        normalScale: bundle.normalMap
          ? new THREE.Vector2(bundle.normalScale, bundle.normalScale)
          : undefined,
        bumpMap: !hasPbr ? tex : null,
        bumpScale: !hasPbr ? def.bumpScale : 0,
        roughnessMap: bundle.armMap,
        aoMap: bundle.armMap,
        aoMapIntensity: bundle.aoMapIntensity,
        metalnessMap: def.metalness >= 0.5 ? bundle.armMap : null,
        roughness: hasPbr ? Math.min(1, Math.max(0.75, def.roughness)) : def.roughness,
        metalness: def.metalness,
      });
      if (tex) {
        applyGrimdarkSurfaceShader(m, {
          mode: 'wall',
          heightMap: bundle.dispMap,
          pomScale: bundle.pomScale * 0.75,
        });
      }
      pillarMatCache.set(key, m);
      materials.push(m);
    }
    return m;
  };
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.5,
    metalness: 0.75,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xff6b00,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.75,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.8,
  });
  const greenFlameMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 2.3,
    roughness: 0.25,
  });
  const prismCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const redCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 2.0,
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });

  materials.push(ironMat, flameMat, woodMat, goldMat, greenFlameMat, prismCrystalMat, redCrystalMat);

  // Shared geometries (ensure uv1 for aoMap)
  const plinthGeo = new THREE.BoxGeometry(0.56, 0.18, 0.56);
  const shaftGeo = new THREE.CylinderGeometry(0.2, 0.23, 1.55, 12);
  const capGeo = new THREE.BoxGeometry(0.54, 0.16, 0.54);

  // Beveled square tomb pillar geometries (stepped plinth + square shaft + chamfered pyramidal capstone)
  const bevPlinthLowerGeo = new THREE.BoxGeometry(0.76, 0.16, 0.76);
  const bevPlinthUpperGeo = new THREE.BoxGeometry(0.64, 0.12, 0.64);
  const bevShaftGeo = new THREE.BoxGeometry(0.52, 1.42, 0.52);
  const bevCollarGeo = new THREE.BoxGeometry(0.62, 0.1, 0.62);
  const bevCapGeo = new THREE.CylinderGeometry(0.24, 0.48, 0.28, 4, 1);
  bevCapGeo.rotateY(Math.PI / 4);

  for (const g of [
    plinthGeo,
    shaftGeo,
    capGeo,
    bevPlinthLowerGeo,
    bevPlinthUpperGeo,
    bevShaftGeo,
    bevCollarGeo,
    bevCapGeo,
  ]) {
    if (g.attributes.uv) g.setAttribute('uv1', g.attributes.uv);
  }

  const brazierBaseGeo = new THREE.CylinderGeometry(0.14, 0.2, 0.45, 8);
  const brazierBowlGeo = new THREE.CylinderGeometry(0.22, 0.12, 0.16, 8);
  const flameGeo = new THREE.ConeGeometry(0.12, 0.28, 7);

  const chestBodyGeo = new THREE.BoxGeometry(0.56, 0.32, 0.38);
  const chestLidGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.56, 10, 1, false, 0, Math.PI);
  chestLidGeo.rotateZ(Math.PI / 2);
  const chestLockGeo = new THREE.BoxGeometry(0.08, 0.1, 0.04);

  const prismDaisGeo = new THREE.CylinderGeometry(0.75, 0.86, 0.18, 12);
  const prismCrystalGeo = new THREE.ConeGeometry(0.46, 1.05, 3);
  const redPedestalGeo = new THREE.BoxGeometry(0.62, 0.68, 0.62);
  const redCrystalGeo = new THREE.OctahedronGeometry(0.28, 0);
  redCrystalGeo.scale(0.8, 1.6, 0.8);
  for (const g of [prismDaisGeo, redPedestalGeo]) {
    if (g.attributes.uv) g.setAttribute('uv1', g.attributes.uv);
  }

  geometries.push(
    plinthGeo,
    shaftGeo,
    capGeo,
    bevPlinthLowerGeo,
    bevPlinthUpperGeo,
    bevShaftGeo,
    bevCollarGeo,
    bevCapGeo,
    brazierBaseGeo,
    brazierBowlGeo,
    flameGeo,
    chestBodyGeo,
    chestLidGeo,
    chestLockGeo,
    prismDaisGeo,
    prismCrystalGeo,
    redPedestalGeo,
    redCrystalGeo
  );

  props.forEach((prop, idx) => {
    const wx = prop.gx - gridW / 2 + 0.5;
    const wz = prop.gz - gridH / 2 + 0.5;

    const itemGroup = new THREE.Group();
    itemGroup.position.set(wx, 0, wz);
    itemGroup.userData = { propId: prop.id, propType: prop.type };

    // Grounded contact shadow decal beneath every prop
    const shadowRadius =
      prop.type === 'altar'
        ? 0.78
        : prop.type === 'beveled_pillar'
          ? 0.62
          : prop.type === 'pillar'
            ? 0.48
            : prop.type === 'torch'
              ? 0.34
              : 0.52;
    const contactShadow = createContactShadowDecal(shadowRadius);
    geometries.push(contactShadow.geometry);
    materials.push(contactShadow.material as THREE.Material);
    itemGroup.add(contactShadow);

    if (prop.type === 'pillar') {
      const pMat = getPillarMat(prop.materialId);
      const plinth = new THREE.Mesh(plinthGeo, pMat);
      plinth.position.y = 0.09;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      plinth.userData = { propId: prop.id, propType: 'pillar' };

      const shaft = new THREE.Mesh(shaftGeo, pMat);
      shaft.position.y = 0.18 + 1.55 / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      shaft.userData = { propId: prop.id, propType: 'pillar' };

      const cap = new THREE.Mesh(capGeo, pMat);
      cap.position.y = 1.81;
      cap.castShadow = true;
      cap.receiveShadow = true;
      cap.userData = { propId: prop.id, propType: 'pillar' };

      itemGroup.add(plinth, shaft, cap);
    } else if (prop.type === 'beveled_pillar') {
      const pMat = getPillarMat(prop.materialId || 'pillar_tomb_beveled');

      const plinthLower = new THREE.Mesh(bevPlinthLowerGeo, pMat);
      plinthLower.position.y = 0.08;
      plinthLower.castShadow = true;
      plinthLower.receiveShadow = true;
      plinthLower.userData = { propId: prop.id, propType: 'beveled_pillar' };

      const plinthUpper = new THREE.Mesh(bevPlinthUpperGeo, pMat);
      plinthUpper.position.y = 0.22;
      plinthUpper.castShadow = true;
      plinthUpper.receiveShadow = true;
      plinthUpper.userData = { propId: prop.id, propType: 'beveled_pillar' };

      const shaft = new THREE.Mesh(bevShaftGeo, pMat);
      shaft.position.y = 0.28 + 1.42 / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      shaft.userData = { propId: prop.id, propType: 'beveled_pillar' };

      const collar = new THREE.Mesh(bevCollarGeo, pMat);
      collar.position.y = 1.75;
      collar.castShadow = true;
      collar.receiveShadow = true;
      collar.userData = { propId: prop.id, propType: 'beveled_pillar' };

      const cap = new THREE.Mesh(bevCapGeo, pMat);
      cap.position.y = 1.94;
      cap.castShadow = true;
      cap.receiveShadow = true;
      cap.userData = { propId: prop.id, propType: 'beveled_pillar' };

      itemGroup.add(plinthLower, plinthUpper, shaft, collar, cap);
    } else if (prop.type === 'torch') {
      const stand = new THREE.Mesh(brazierBaseGeo, ironMat);
      stand.position.y = 0.225;
      stand.castShadow = true;

      const bowl = new THREE.Mesh(brazierBowlGeo, ironMat);
      bowl.position.y = 0.5;
      bowl.castShadow = true;

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = 0.68;

      const haloMat = new THREE.SpriteMaterial({
        map: getTorchHaloTexture(),
        color: 0xffa63b,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      });
      materials.push(haloMat);
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, 0.78, 0);
      halo.scale.set(1.35, 1.35, 1);

      if (torchLights.length < MAX_PROP_POINT_LIGHTS) {
        const light = new THREE.PointLight(0xff7d1a, 3.6, 12, 1.4);
        light.position.set(0, 0.92, 0);
        light.castShadow = false;
        torchLights.push({
          light,
          baseIntensity: 3.6,
          phase: idx * 1.7,
        });
        itemGroup.add(stand, bowl, flame, halo, light);
      } else {
        itemGroup.add(stand, bowl, flame, halo);
      }
    } else if (prop.type === 'green_brazier') {
      const stand = new THREE.Mesh(brazierBaseGeo, ironMat);
      stand.position.y = 0.225;
      stand.castShadow = true;

      const bowl = new THREE.Mesh(brazierBowlGeo, ironMat);
      bowl.position.y = 0.5;
      bowl.castShadow = true;

      const flame = new THREE.Mesh(flameGeo, greenFlameMat);
      flame.position.y = 0.68;

      const haloMat = new THREE.SpriteMaterial({
        map: getTorchHaloTexture(),
        color: 0x4ade80,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      });
      materials.push(haloMat);
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, 0.78, 0);
      halo.scale.set(1.35, 1.35, 1);

      if (torchLights.length < MAX_PROP_POINT_LIGHTS) {
        const light = new THREE.PointLight(0x22c55e, 3.4, 12, 1.4);
        light.position.set(0, 0.92, 0);
        torchLights.push({ light, baseIntensity: 3.4, phase: idx * 1.9 });
        itemGroup.add(stand, bowl, flame, halo, light);
      } else {
        itemGroup.add(stand, bowl, flame, halo);
      }
    } else if (prop.type === 'prism_altar') {
      const pMat = getPillarMat(prop.materialId || 'pillar_tomb_beveled');
      const dais = new THREE.Mesh(prismDaisGeo, pMat);
      dais.position.y = 0.09;
      dais.castShadow = true;
      dais.receiveShadow = true;

      const prism = new THREE.Mesh(prismCrystalGeo, prismCrystalMat);
      prism.position.y = 0.18 + 0.525;
      prism.castShadow = true;

      if (torchLights.length < MAX_PROP_POINT_LIGHTS) {
        const light = new THREE.PointLight(0xf59e0b, 4.0, 11, 1.4);
        light.position.set(0, 1.25, 0);
        torchLights.push({ light, baseIntensity: 4.0, phase: idx * 1.3 });
        itemGroup.add(dais, prism, light);
      } else {
        itemGroup.add(dais, prism);
      }
    } else if (prop.type === 'red_crystal_pedestal') {
      const pMat = getPillarMat(prop.materialId || 'pillar_tomb_beveled');
      const ped = new THREE.Mesh(redPedestalGeo, pMat);
      ped.position.y = 0.34;
      ped.castShadow = true;
      ped.receiveShadow = true;

      const crystal = new THREE.Mesh(redCrystalGeo, redCrystalMat);
      crystal.position.y = 1.05;
      crystal.castShadow = true;

      if (torchLights.length < MAX_PROP_POINT_LIGHTS) {
        const light = new THREE.PointLight(0xef4444, 3.8, 10, 1.4);
        light.position.set(0, 1.25, 0);
        torchLights.push({ light, baseIntensity: 3.8, phase: idx * 1.5 });
        itemGroup.add(ped, crystal, light);
      } else {
        itemGroup.add(ped, crystal);
      }
    } else if (prop.type === 'chest') {
      const body = new THREE.Mesh(chestBodyGeo, woodMat);
      body.position.y = 0.16;
      body.castShadow = true;
      body.receiveShadow = true;

      const lid = new THREE.Mesh(chestLidGeo, woodMat);
      lid.position.y = 0.32;
      lid.castShadow = true;

      const clasp = new THREE.Mesh(chestLockGeo, goldMat);
      clasp.position.set(0, 0.28, 0.2);

      itemGroup.add(body, lid, clasp);
    } else if (isDungeonPackProp(prop.type)) {
      const def = DUNGEON_PACK_PROPS[prop.type];
      void (async () => {
        try {
          const buf = await fetchModelBufferWithCache(def.url);
          if (isDisposed) return;
          const gltf = await propGltfLoader.parseAsync(buf, '');
          if (isDisposed) {
            gltf.scene.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const m = obj as THREE.Mesh;
                m.geometry?.dispose();
                if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
                else m.material?.dispose();
              }
            });
            return;
          }

          const modelRoot = gltf.scene;
          const box = new THREE.Box3().setFromObject(modelRoot);
          const size = new THREE.Vector3();
          box.getSize(size);
          const footprint = Math.max(size.x, size.z, 0.001);
          const baseScale = def.footprintSquares / footprint;
          modelRoot.scale.multiplyScalar(baseScale);
          modelRoot.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(modelRoot);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          modelRoot.position.x -= scaledCenter.x;
          modelRoot.position.z -= scaledCenter.z;
          modelRoot.position.y -= scaledBox.min.y;

          modelRoot.traverse((obj) => {
            obj.userData = { ...obj.userData, propId: prop.id, propType: prop.type };
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });

          glbRoots.push(modelRoot);
          itemGroup.add(modelRoot);
        } catch (err) {
          console.warn(`[props3d] Failed to load Dungeon Pack prop ${prop.type}:`, err);
        }
      })();
    }

    const sx = Math.max(0.1, prop.scaleX ?? prop.scale ?? 1) * (prop.mirrorX ? -1 : 1);
    const sy = Math.max(0.1, prop.scaleY ?? prop.scale ?? 1);
    const sz = Math.max(0.1, prop.scaleZ ?? prop.scale ?? 1) * (prop.mirrorZ ? -1 : 1);
    itemGroup.scale.set(sx, sy, sz);
    itemGroup.rotation.set(prop.rotationX ?? 0, prop.rotationY ?? 0, prop.rotationZ ?? 0);
    itemGroup.userData.yOffset = prop.yOffset ?? 0;

    group.add(itemGroup);
  });

  return {
    group,
    torchLights,
    dispose: () => {
      isDisposed = true;
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      glbRoots.forEach((root) => {
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material?.dispose();
          }
        });
      });
    },
  };
}
