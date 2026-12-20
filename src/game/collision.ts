import { TILE_SIZE } from './constants';
import type { ObjectType, TargetInfo, WorldObject } from './types';

export interface AABB {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ColliderOffset {
  ox: number;
  oy: number;
  w: number;
  h: number;
}

/**
 * Per-object physical collision boxes in pixels relative to the object's tile top-left (tx*32, ty*32).
 * `null` means completely non-solid (player walks smoothly through it).
 * Tree colliders only cover the trunk/base — canopies and fruit are never solid.
 */
export const OBJECT_COLLIDERS: Record<ObjectType, ColliderOffset | null> = {
  // Trees: trunk base ONLY (canopy overhang is completely walkable)
  oak_tree: { ox: 10, oy: 12, w: 12, h: 10 },
  pine_tree: { ox: 10, oy: 13, w: 12, h: 10 },

  // Non-solid plants, bushes & decorations
  berry_bush: null,
  fiber_tuft: null,
  wildflower: null,
  mushroom: null,
  lilypad: null,
  reed: null,
  defensive_spikes: null,
  underwater_kelp: null,
  underwater_coral: null,
  underwater_pearl: null,

  // Rocks & logs (tight lower footprint)
  rock: { ox: 6, oy: 12, w: 20, h: 14 },
  ore_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  iron_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  coal_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  log: { ox: 4, oy: 15, w: 24, h: 10 },

  // Interactive props & furniture
  bench: { ox: 4, oy: 13, w: 24, h: 10 },
  chest: { ox: 5, oy: 13, w: 22, h: 12 },
  treasure_chest: { ox: 5, oy: 13, w: 22, h: 12 },
  sunken_chest: { ox: 5, oy: 13, w: 22, h: 12 },
  campfire: { ox: 7, oy: 13, w: 18, h: 11 },
  large_bonfire: { ox: 3, oy: 11, w: 26, h: 15 },
  workbench: { ox: 3, oy: 12, w: 26, h: 15 },
  furnace: { ox: 4, oy: 12, w: 24, h: 15 },
  cooking_station: { ox: 4, oy: 12, w: 24, h: 15 },
  lamp: { ox: 12, oy: 20, w: 8, h: 7 },
  torch: { ox: 12, oy: 20, w: 8, h: 7 },
  signpost: { ox: 12, oy: 19, w: 8, h: 8 },
  shrine: { ox: 5, oy: 10, w: 22, h: 16 },
  ruin_pillar: { ox: 8, oy: 13, w: 16, h: 14 },

  // Buildings, walls, fences & gates
  wooden_house: { ox: -8, oy: -4, w: 48, h: 28 },
  stone_house: { ox: -8, oy: -4, w: 48, h: 28 },
  watchtower: { ox: 5, oy: 10, w: 22, h: 18 },
  wooden_fence: { ox: 2, oy: 15, w: 28, h: 8 },
  wooden_wall: { ox: 0, oy: 10, w: 32, h: 16 },
  stone_wall: { ox: 0, oy: 10, w: 32, h: 16 },
  wooden_gate: { ox: 0, oy: 10, w: 32, h: 16 },
  stone_gate: { ox: 0, oy: 10, w: 32, h: 16 },
};

/** Player foot collider half-extents (13×8 px centered at player.x, player.y). */
export const PLAYER_COLLIDER_HALF_W = 6.5;
export const PLAYER_COLLIDER_HALF_H = 4;

export function getPlayerCollider(x: number, y: number): AABB {
  return {
    left: x - PLAYER_COLLIDER_HALF_W,
    top: y - PLAYER_COLLIDER_HALF_H,
    right: x + PLAYER_COLLIDER_HALF_W,
    bottom: y + PLAYER_COLLIDER_HALF_H,
  };
}

export function getObjectCollider(obj: WorldObject): AABB | null {
  if ((obj.type === 'wooden_gate' || obj.type === 'stone_gate') && obj.isOpen) {
    return null;
  }
  const offset = OBJECT_COLLIDERS[obj.type];
  if (!offset) return null;
  const baseX = obj.tx * TILE_SIZE;
  const baseY = obj.ty * TILE_SIZE;
  return {
    left: baseX + offset.ox,
    top: baseY + offset.oy,
    right: baseX + offset.ox + offset.w,
    bottom: baseY + offset.oy + offset.h,
  };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Generous, natural world-pixel interaction radii per object type (separate from collision). */
export function getObjectInteractRadius(type: ObjectType): number {
  switch (type) {
    case 'wooden_house':
    case 'stone_house':
    case 'watchtower':
      return 62;
    case 'oak_tree':
    case 'pine_tree':
    case 'large_bonfire':
      return 50;
    case 'workbench':
    case 'furnace':
    case 'cooking_station':
    case 'campfire':
    case 'shrine':
    case 'chest':
    case 'treasure_chest':
    case 'wooden_gate':
    case 'stone_gate':
    case 'bench':
      return 48;
    case 'rock':
    case 'ore_rock':
    case 'iron_rock':
    case 'coal_rock':
    case 'log':
    case 'berry_bush':
    case 'signpost':
      return 44;
    case 'wildflower':
    case 'mushroom':
    case 'fiber_tuft':
      return 40;
    default:
      return 42;
  }
}

/**
 * Concise contextual label shown right above the USE button.
 */
export function getShortActionLabel(action: TargetInfo['actionType'], fullLabel?: string | null): string {
  switch (action) {
    case 'npc':
      return 'Talk';
    case 'villager':
      return 'Trade';
    case 'chest':
    case 'treasure':
    case 'gate':
      return fullLabel?.startsWith('Close') ? 'Close' : 'Open';
    case 'bench_stand':
      return 'Stand Up';
    case 'sit':
      return fullLabel === 'Stand Up' ? 'Stand Up' : 'Sit';
    case 'pick_fruit':
    case 'harvest':
      return 'Harvest';
    case 'forage':
    case 'collect_drop':
      return 'Collect';
    case 'mine':
      return 'Mine';
    case 'chop':
      return 'Chop';
    case 'plant':
      return 'Plant';
    case 'water':
      return 'Water';
    case 'fertilize':
      return 'Fertilize';
    case 'till':
      return 'Till Soil';
    case 'place':
      return 'Build';
    case 'station':
      return fullLabel?.includes('Cook') ? 'Cook' : fullLabel?.includes('Furnace') ? 'Smelt' : 'Craft';
    case 'fuel':
      return 'Add Fuel';
    case 'rest':
      return 'Rest';
    case 'sleep':
      return 'Sleep';
    case 'read':
      return 'Read';
    case 'repair':
      return 'Repair';
    case 'watchtower':
      return fullLabel?.includes('Exit') ? 'Exit View' : 'Lookout';
    case 'dive':
      return 'Dive';
    case 'fish':
      return 'Fish';
    case 'drink':
      return 'Drink';
    case 'attack':
      return 'Attack';
    case 'eat':
      return 'Eat';
    case 'enter_door':
      return 'Enter';
    case 'exit_door':
      return 'Exit';
    case 'sleep_bed':
      return 'Sleep';
    case 'interior_chest':
      return 'Open';
    case 'repair_building':
      return 'Repair';
  }
}

/**
 * Lower number = higher contextual priority when multiple objects are within range.
 */
export function getTargetPriorityTier(action: TargetInfo['actionType']): number {
  switch (action) {
    case 'bench_stand':
      return 0;
    case 'npc':
    case 'villager':
      return 1;
    case 'chest':
    case 'treasure':
    case 'gate':
    case 'sit':
    case 'station':
    case 'fuel':
    case 'rest':
    case 'sleep':
    case 'watchtower':
    case 'read':
    case 'repair':
      return 2;
    case 'pick_fruit':
      return 3;
    case 'collect_drop':
      return 4;
    case 'harvest':
      return 4;
    case 'forage':
    case 'mine':
    case 'chop':
      return 5;
    case 'water':
    case 'plant':
    case 'fertilize':
      return 6;
    case 'dive':
    case 'drink':
    case 'fish':
      return 7;
    case 'till':
      return 8;
    case 'attack':
      return 9;
    case 'place':
      return 2;
    case 'eat':
      return 10;
    case 'enter_door':
    case 'exit_door':
    case 'sleep_bed':
    case 'interior_chest':
    case 'repair_building':
      return 2;
  }
}
