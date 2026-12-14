export type MapMakerLayerId =
  | 'walls'
  | 'objects'
  | 'effects'
  | 'tokens'
  | 'scenery'
  | 'particles'
  | 'fog';

export interface MapMakerLayerConfig {
  id: MapMakerLayerId;
  label: string;
  shortLabel: string;
  description: string;
  visible: boolean;
  selectable: boolean;
}

export type MapMakerLayersState = Record<MapMakerLayerId, MapMakerLayerConfig>;

export type MapMakerWorkflowStage = 'walls_only' | 'objects' | 'effects' | 'full_scene';

export interface SceneEffectsConfig {
  showOuterScenery: boolean;
  showDustParticles: boolean;
  showGroundMist: boolean;
  groundMistOpacity: number;
  showTorchFlames: boolean;
  torchIntensity: number;
  showAutoDressing: boolean;
  fogDensity: number;
}

export function createDefaultSceneEffectsConfig(): SceneEffectsConfig {
  return {
    showOuterScenery: true,
    showDustParticles: true,
    showGroundMist: true,
    groundMistOpacity: 0.22,
    showTorchFlames: true,
    torchIntensity: 1.0,
    showAutoDressing: true,
    fogDensity: 0.015,
  };
}

export function createDefaultMapMakerLayers(): MapMakerLayersState {
  return {
    walls: {
      id: 'walls',
      label: 'Walls & Doors',
      shortLabel: 'Walls',
      description: 'Extruded, architectural, rocky crag, and forged 3D walls & doors',
      visible: true,
      selectable: true,
    },
    objects: {
      id: 'objects',
      label: 'Objects & Props',
      shortLabel: 'Objects',
      description: '3D furniture, statues, chests, rocks, trees, and room dressing',
      visible: true,
      selectable: true,
    },
    effects: {
      id: 'effects',
      label: 'Effects & Atmosphere',
      shortLabel: 'Effects',
      description: 'Spell VFX, torch flames, water/lava surfaces, and ground mist',
      visible: true,
      selectable: true,
    },
    tokens: {
      id: 'tokens',
      label: 'Tokens & Minis',
      shortLabel: 'Tokens',
      description: '3D player heroes, monsters, and boss miniatures',
      visible: true,
      selectable: true,
    },
    scenery: {
      id: 'scenery',
      label: 'Outer Scenery',
      shortLabel: 'Scenery',
      description: 'Surrounding biome mountains, sky dome, cliffs, and diorama plinth',
      visible: true,
      selectable: false,
    },
    particles: {
      id: 'particles',
      label: 'Dust & Embers',
      shortLabel: 'Particles',
      description: 'Floating atmospheric dust motes and rising embers',
      visible: true,
      selectable: false,
    },
    fog: {
      id: 'fog',
      label: 'Fog & Mist',
      shortLabel: 'Fog',
      description: 'Distance atmospheric fog, rolling ground mist, and fog of war',
      visible: true,
      selectable: false,
    },
  };
}

export const MAP_MAKER_LAYER_ORDER: MapMakerLayerId[] = [
  'walls',
  'objects',
  'effects',
  'tokens',
  'scenery',
  'particles',
  'fog',
];

export function toggleLayerVisible(
  state: MapMakerLayersState,
  id: MapMakerLayerId
): MapMakerLayersState {
  const nextVisible = !state[id].visible;
  return {
    ...state,
    [id]: {
      ...state[id],
      visible: nextVisible,
      selectable: nextVisible ? state[id].selectable : false,
    },
  };
}

export function toggleLayerSelectable(
  state: MapMakerLayersState,
  id: MapMakerLayerId
): MapMakerLayersState {
  const nextSelectable = !state[id].selectable;
  return {
    ...state,
    [id]: {
      ...state[id],
      visible: nextSelectable ? true : state[id].visible,
      selectable: nextSelectable,
    },
  };
}

/**
 * Solo a single layer: hides and locks all other layers.
 * Clicking Solo a second time on an already-soloed layer restores all 6 layers.
 */
export function soloMapMakerLayer(
  state: MapMakerLayersState,
  targetId: MapMakerLayerId
): MapMakerLayersState {
  const alreadySoloed = MAP_MAKER_LAYER_ORDER.every((id) =>
    id === targetId ? state[id].visible : !state[id].visible
  );

  const next = { ...state };
  for (const id of MAP_MAKER_LAYER_ORDER) {
    const enabled = alreadySoloed ? true : id === targetId;
    const canSelect = id !== 'scenery' && id !== 'particles' && id !== 'fog';
    next[id] = {
      ...state[id],
      visible: enabled,
      selectable: enabled && canSelect,
    };
  }
  return next;
}

/**
 * Progressive Map Maker workflow stages:
 * 1. walls_only  -> Clean workspace: only Walls visible (Objects, Effects, Tokens, Scenery, Particles hidden)
 * 2. objects     -> Walls visible (locked), Objects visible & selectable
 * 3. effects     -> Walls + Objects visible (locked), Effects + Particles visible
 * 4. full_scene  -> All 6 layers visible & interactive
 */
export function applyWorkflowStage(
  state: MapMakerLayersState,
  stage: MapMakerWorkflowStage
): MapMakerLayersState {
  const next = { ...state };
  const set = (id: MapMakerLayerId, visible: boolean, selectable: boolean) => {
    next[id] = { ...state[id], visible, selectable };
  };

  if (stage === 'walls_only') {
    set('walls', true, true);
    set('objects', false, false);
    set('effects', false, false);
    set('tokens', false, false);
    set('scenery', false, false);
    set('particles', false, false);
    set('fog', false, false);
  } else if (stage === 'objects') {
    set('walls', true, false);
    set('objects', true, true);
    set('effects', false, false);
    set('tokens', false, false);
    set('scenery', false, false);
    set('particles', false, false);
    set('fog', false, false);
  } else if (stage === 'effects') {
    set('walls', true, false);
    set('objects', true, false);
    set('effects', true, true);
    set('tokens', false, false);
    set('scenery', true, false);
    set('particles', true, false);
    set('fog', true, false);
  } else {
    set('walls', true, true);
    set('objects', true, true);
    set('effects', true, true);
    set('tokens', true, true);
    set('scenery', true, false);
    set('particles', true, false);
    set('fog', true, false);
  }
  return next;
}

export function isLayerInteractive(
  state: MapMakerLayersState,
  id: MapMakerLayerId
): boolean {
  return Boolean(state[id]?.visible && state[id]?.selectable);
}
