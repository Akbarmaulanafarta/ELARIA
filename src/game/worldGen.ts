import {
  BIOME_LIST,
  BONFIRE_MAX_FUEL,
  CAMPFIRE_MAX_FUEL,
  MONSTER_DEFS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { createRng, fbm2D } from './noise';
import {
  TileType,
  type Animal,
  type AnimalKind,
  type BiomeType,
  type Critter,
  type Monster,
  type MonsterKind,
  type NpcState,
  type ObjectType,
  type WorldData,
  type WorldObject,
} from './types';

function makeObject(
  id: number,
  type: ObjectType,
  tx: number,
  ty: number,
  variant: number,
  regrowDay?: number,
  chestId?: string
): WorldObject {
  const isTree = type === 'oak_tree' || type === 'pine_tree';
  const isRock = type === 'rock' || type === 'ore_rock' || type === 'iron_rock' || type === 'coal_rock';
  const isGate = type === 'wooden_gate' || type === 'stone_gate';
  const solid =
    isTree ||
    isRock ||
    isGate ||
    type === 'berry_bush' ||
    type === 'log' ||
    type === 'campfire' ||
    type === 'large_bonfire' ||
    type === 'shrine' ||
    type === 'signpost' ||
    type === 'treasure_chest' ||
    type === 'chest' ||
    type === 'workbench' ||
    type === 'furnace' ||
    type === 'cooking_station' ||
    type === 'wooden_house' ||
    type === 'stone_house' ||
    type === 'wooden_fence' ||
    type === 'wooden_wall' ||
    type === 'stone_wall' ||
    type === 'watchtower' ||
    type === 'bench' ||
    type === 'lamp' ||
    type === 'ruin_pillar';

  const maxHp =
    type === 'oak_tree' || type === 'pine_tree'
      ? 6
      : type === 'ore_rock'
        ? 8
        : type === 'iron_rock' || type === 'coal_rock'
          ? 7
          : type === 'rock' || type === 'log'
            ? 5
            : type === 'stone_wall'
              ? 160
              : type === 'stone_gate'
                ? 140
                : type === 'watchtower'
                  ? 120
                  : type === 'wooden_wall'
                    ? 80
                    : type === 'wooden_gate'
                      ? 70
                      : type === 'wooden_fence'
                        ? 50
                        : type === 'defensive_spikes' || type === 'bench'
                          ? 40
                          : 2;

  return {
    id,
    type,
    tx,
    ty,
    variant,
    hp: maxHp,
    maxHp,
    solid,
    hasFruit:
      type === 'berry_bush'
        ? regrowDay === undefined
        : type === 'oak_tree' && variant === 2
          ? regrowDay === undefined
          : undefined,
    opened: type === 'treasure_chest' ? false : undefined,
    isOpen: isGate ? false : undefined,
    fuel:
      type === 'campfire'
        ? CAMPFIRE_MAX_FUEL
        : type === 'large_bonfire'
          ? BONFIRE_MAX_FUEL
          : undefined,
    maxFuel:
      type === 'campfire'
        ? CAMPFIRE_MAX_FUEL
        : type === 'large_bonfire'
          ? BONFIRE_MAX_FUEL
          : undefined,
    shakeTimer: 0,
    flashTimer: 0,
    regrowDay,
    chestId,
  };
}

export function placeWorldObject(
  world: WorldData,
  type: ObjectType,
  tx: number,
  ty: number,
  variant = 0,
  regrowDay?: number,
  chestId?: string
): WorldObject | null {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return null;
  const idx = ty * world.width + tx;
  if (world.objectGrid[idx] !== -1) return null;
  const obj = makeObject(world.nextObjectId++, type, tx, ty, variant, regrowDay, chestId);
  world.objects.push(obj);
  world.objectGrid[idx] = obj.id;
  return obj;
}

export function removeWorldObject(world: WorldData, id: number): WorldObject | null {
  const i = world.objects.findIndex((o) => o.id === id);
  if (i === -1) return null;
  const [removed] = world.objects.splice(i, 1);
  world.objectGrid[removed.ty * world.width + removed.tx] = -1;
  return removed;
}

export function isWaterTile(tile: number): boolean {
  return tile === TileType.WATER || tile === TileType.DEEP_WATER;
}

export function biomeAt(world: WorldData, tx: number, ty: number): BiomeType {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return 'meadow';
  return BIOME_LIST[world.biomes[ty * world.width + tx]] ?? 'meadow';
}

export function generateWorld(seed: number): WorldData {
  const rng = createRng(seed);
  const w = WORLD_WIDTH;
  const h = WORLD_HEIGHT;
  const tiles = new Uint8Array(w * h);
  const tileVariants = new Uint8Array(w * h);
  const biomes = new Uint8Array(w * h);
  const objectGrid = new Int32Array(w * h).fill(-1);

  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);

  const riverFreq = 0.062;
  const riverPhase = rng() * Math.PI * 2;
  const riverBaseX = cx + 15;

  // Four broad serene lakes across the expanded valley
  const lakes = [
    { x: cx - 34, y: cy + 28, rx: 12, ry: 8.5 },
    { x: cx + 40, y: cy + 28, rx: 10.5, ry: 8 },
    { x: cx - 42, y: cy - 8, rx: 8.5, ry: 6.5 },
    { x: cx + 10, y: cy + 44, rx: 10, ry: 6 },
  ];

  // Major landmarks far apart for true open-world exploration
  const ruinsX = cx - 36;
  const ruinsY = cy - 34;
  const mtnX = cx + 38;
  const mtnY = cy - 34;
  const caveX = mtnX + 6;
  const caveY = mtnY - 4;
  const secret1X = cx - 48;
  const secret1Y = cy + 42; // Hidden Sanctuary Grove
  const secret2X = cx + 48;
  const secret2Y = cy + 4; // Sunken Crystal Hollow

  const bIdx = (b: BiomeType) => BIOME_LIST.indexOf(b);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const elev = fbm2D(x * 0.042, y * 0.042, seed + 17, 4);
      const moist = fbm2D(x * 0.052, y * 0.052, seed + 881, 3);
      const blend = fbm2D(x * 0.14, y * 0.14, seed + 313, 2);
      const detail = rng();
      const edgeDist = Math.min(x, y, w - 1 - x, h - 1 - y);

      let tile = TileType.GRASS;
      let biome: BiomeType = 'meadow';

      const dSecret1 = Math.hypot(x - secret1X, y - secret1Y) + (blend - 0.5) * 4;
      const dSecret2 = Math.hypot(x - secret2X, y - secret2Y) + (blend - 0.5) * 4;
      const dCave = Math.hypot(x - caveX, y - caveY) + (elev - 0.5) * 5;
      const dMtn = Math.hypot(x - mtnX, y - mtnY) + (elev - 0.5) * 7;
      const dRuins = Math.hypot(x - ruinsX, y - ruinsY) + (moist - 0.5) * 5;

      if (edgeDist < 3) {
        tile = TileType.DEEP_WATER;
        biome = 'lake';
      } else if (edgeDist < 6) {
        tile = TileType.WATER;
        biome = 'lake';
      } else if (edgeDist < 8 + elev * 2.2) {
        tile = TileType.SAND;
        biome = 'lake';
      } else if (dSecret1 < 8.5 || dSecret2 < 8) {
        tile = blend > 0.58 ? TileType.RUINS_FLOOR : TileType.MEADOW_GRASS;
        biome = 'secret';
      } else if (dCave < 11) {
        tile = TileType.CAVE_FLOOR;
        biome = 'cave';
      } else if (dMtn < 24) {
        // Natural transition ring between meadow/forest and mountain stone
        tile = dMtn < 19 ? TileType.MOUNTAIN : blend > 0.5 ? TileType.MOUNTAIN : TileType.FOREST_FLOOR;
        biome = 'mountain';
      } else if (dRuins < 16) {
        tile = dRuins < 10.5 ? TileType.RUINS_FLOOR : blend > 0.45 ? TileType.FOREST_FLOOR : TileType.GRASS;
        biome = 'ruins';
      } else if (moist > 0.55 + (blend - 0.5) * 0.08) {
        tile = TileType.FOREST_FLOOR;
        biome = 'forest';
      } else if (moist < 0.44 + (blend - 0.5) * 0.08) {
        tile = TileType.MEADOW_GRASS;
        biome = 'meadow';
      } else {
        tile = TileType.GRASS;
        biome = 'meadow';
      }

      // Winding wide river running north-south
      const riverCenter =
        riverBaseX + Math.sin(y * riverFreq + riverPhase) * 10 + Math.cos(y * 0.025) * 4.5;
      const rDist = Math.abs(x - riverCenter);
      if (rDist < 3.1) {
        tile = rDist < 1.3 ? TileType.DEEP_WATER : TileType.WATER;
        biome = 'river';
      } else if (rDist < 4.7 && !isWaterTile(tile) && biome !== 'mountain' && biome !== 'cave') {
        tile = rDist < 4.0 || blend > 0.5 ? TileType.SAND : tile;
        biome = 'river';
      }

      // Broad organic lakes
      for (const lake of lakes) {
        const d =
          Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry) + (elev - 0.5) * 0.36;
        if (d < 0.86) {
          tile = d < 0.52 ? TileType.DEEP_WATER : TileType.WATER;
          biome = 'lake';
        } else if (d < 1.07 && !isWaterTile(tile)) {
          tile = TileType.SAND;
          biome = 'lake';
        }
      }

      tiles[idx] = tile;
      tileVariants[idx] = Math.floor(detail * 4);
      biomes[idx] = bIdx(biome);
    }
  }

  // Starter plaza clearing
  for (let y = cy - 8; y <= cy + 8; y++) {
    for (let x = cx - 8; x <= cx + 8; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= 7.2) {
        const idx = y * w + x;
        tiles[idx] = dist < 3.0 ? TileType.DIRT : TileType.MEADOW_GRASS;
        biomes[idx] = bIdx('meadow');
      }
    }
  }

  // North & south dirt roads + two wooden river bridges
  for (const bridgeY of [cy, cy - 22]) {
    const startX = cx + 2;
    const endX = cx + 34;
    for (let x = startX; x <= endX; x++) {
      for (let dy = -1; dy <= 0; dy++) {
        const ty = bridgeY + dy;
        if (ty < 4 || ty >= h - 4) continue;
        const idx = ty * w + x;
        if (isWaterTile(tiles[idx])) tiles[idx] = TileType.BRIDGE;
        else if (bridgeY === cy && x < cx + 28) tiles[idx] = TileType.DIRT;
      }
    }
  }

  // Trail heading NW toward Ancient Ruins
  for (let i = 0; i < 32; i++) {
    const tx = cx - i;
    const ty = cy - Math.floor(i * 0.8);
    const idx = ty * w + tx;
    if (!isWaterTile(tiles[idx])) tiles[idx] = TileType.DIRT;
  }

  // Trail heading SW partway toward Hidden Sanctuary
  for (let i = 0; i < 24; i++) {
    const tx = cx - Math.floor(i * 0.9);
    const ty = cy + Math.floor(i * 0.8);
    const idx = ty * w + tx;
    if (!isWaterTile(tiles[idx])) tiles[idx] = TileType.DIRT;
  }

  const world: WorldData = {
    seed,
    width: w,
    height: h,
    tiles,
    tileVariants,
    biomes,
    objects: [],
    objectGrid,
    spawnX: (cx + 0.5) * TILE_SIZE,
    spawnY: (cy + 0.8) * TILE_SIZE,
    nextObjectId: 1,
    landmarks: [
      { tx: cx, ty: cy, label: 'Camp', color: '#ffae2b' },
      { tx: ruinsX, ty: ruinsY, label: 'Ancient Ruins', color: '#5ef0ed' },
      { tx: caveX, ty: caveY, label: 'Mountain Cave', color: '#9ea8b0' },
      { tx: secret1X, ty: secret1Y, label: 'Sanctuary', color: '#a8e667' },
      { tx: secret2X, ty: secret2Y, label: 'Crystal Hollow', color: '#6ec6ff' },
      { tx: cx + 15, ty: cy, label: 'Bridge', color: '#c48f58' },
    ],
  };

  // Starter camp landmarks
  placeWorldObject(world, 'campfire', cx + 1, cy - 1, 0);
  placeWorldObject(world, 'torch', cx - 3, cy - 1, 0);
  placeWorldObject(world, 'bench', cx + 2, cy + 1, 0);
  placeWorldObject(world, 'signpost', cx + 4, cy - 2, 0);
  placeWorldObject(world, 'workbench', cx - 2, cy - 2, 0);
  placeWorldObject(world, 'shrine', cx - 10, cy - 7, 0);

  // Friendly starter resources near camp (including apple tree!)
  placeWorldObject(world, 'berry_bush', cx - 5, cy + 2, 0);
  placeWorldObject(world, 'berry_bush', cx + 5, cy + 3, 0);
  placeWorldObject(world, 'oak_tree', cx - 6, cy - 3, 2); // hasFruit: true!
  placeWorldObject(world, 'rock', cx + 6, cy - 4, 1);
  placeWorldObject(world, 'iron_rock', cx + 8, cy - 4, 0);
  placeWorldObject(world, 'ore_rock', cx - 7, cy + 5, 0);
  placeWorldObject(world, 'log', cx - 4, cy + 5, 0);
  placeWorldObject(world, 'wildflower', cx + 3, cy + 3, 0);
  placeWorldObject(world, 'wildflower', cx - 2, cy + 4, 1);

  // Ancient Ruins pillars & Treasure Chests across biomes + secret areas
  for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
    placeWorldObject(world, 'ruin_pillar', ruinsX + dx, ruinsY + dy, 0);
  }
  placeWorldObject(world, 'treasure_chest', ruinsX, ruinsY, 0);
  placeWorldObject(world, 'treasure_chest', caveX, caveY, 0);
  placeWorldObject(world, 'treasure_chest', secret1X, secret1Y, 0);
  placeWorldObject(world, 'treasure_chest', secret2X, secret2Y, 0);
  placeWorldObject(world, 'shrine', secret1X - 2, secret1Y - 1, 0);
  placeWorldObject(world, 'treasure_chest', cx - 22, cy + 16, 0);
  placeWorldObject(world, 'treasure_chest', cx + 28, cy + 18, 0);

  // Populate procedural biome resources
  for (let y = 7; y < h - 7; y++) {
    for (let x = 7; x < w - 7; x++) {
      const idx = y * w + x;
      if (objectGrid[idx] !== -1) continue;
      if (Math.hypot(x - cx, y - cy) < 8.5) continue;
      if (tiles[idx] === TileType.DIRT || tiles[idx] === TileType.BRIDGE) continue;
      if (Math.hypot(x - ruinsX, y - ruinsY) < 2.6) continue;
      if (Math.hypot(x - caveX, y - caveY) < 2.6) continue;
      if (Math.hypot(x - secret1X, y - secret1Y) < 3.0) continue;
      if (Math.hypot(x - secret2X, y - secret2Y) < 2.6) continue;
      if (Math.hypot(x - (cx - 10), y - (cy - 7)) < 2.5) continue;

      const tile = tiles[idx];
      const biome = BIOME_LIST[biomes[idx]];
      const r = rng();

      if (tile === TileType.WATER) {
        if (r < 0.04) placeWorldObject(world, 'lilypad', x, y, r < 0.015 ? 1 : 0);
        else if (r < 0.072) placeWorldObject(world, 'reed', x, y, 0);
        continue;
      }
      if (tile === TileType.DEEP_WATER) continue;

      if (biome === 'secret') {
        if (r < 0.09) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.17) placeWorldObject(world, 'wildflower', x, y, Math.floor(rng() * 4));
        else if (r < 0.22) placeWorldObject(world, 'oak_tree', x, y, 2);
      } else if (tile === TileType.CAVE_FLOOR) {
        if (r < 0.085) placeWorldObject(world, 'ore_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.165) placeWorldObject(world, 'iron_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.225) placeWorldObject(world, 'coal_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.265) placeWorldObject(world, 'mushroom', x, y, 0);
      } else if (tile === TileType.MOUNTAIN) {
        if (r < 0.1) placeWorldObject(world, 'rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.165) placeWorldObject(world, 'iron_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.215) placeWorldObject(world, 'coal_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.24) placeWorldObject(world, 'ore_rock', x, y, 0);
        else if (r < 0.275) placeWorldObject(world, 'pine_tree', x, y, 1);
      } else if (tile === TileType.RUINS_FLOOR) {
        if (r < 0.045) placeWorldObject(world, 'ruin_pillar', x, y, 0);
        else if (r < 0.095) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.14) placeWorldObject(world, 'wildflower', x, y, 2);
      } else if (tile === TileType.FOREST_FLOOR) {
        if (r < 0.21) placeWorldObject(world, rng() > 0.42 ? 'pine_tree' : 'oak_tree', x, y, rng() > 0.8 ? 2 : Math.floor(rng() * 2));
        else if (r < 0.255) placeWorldObject(world, 'mushroom', x, y, rng() > 0.5 ? 0 : 1);
        else if (r < 0.285) placeWorldObject(world, 'log', x, y, 0);
        else if (r < 0.315) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.365) placeWorldObject(world, 'fiber_tuft', x, y, Math.floor(rng() * 2));
      } else if (tile === TileType.MEADOW_GRASS) {
        if (r < 0.045) placeWorldObject(world, 'oak_tree', x, y, rng() > 0.55 ? 2 : 0);
        else if (r < 0.085) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.16) placeWorldObject(world, 'wildflower', x, y, Math.floor(rng() * 4));
        else if (r < 0.22) placeWorldObject(world, 'fiber_tuft', x, y, Math.floor(rng() * 2));
        else if (r < 0.245) placeWorldObject(world, 'rock', x, y, 0);
      } else if (tile === TileType.GRASS) {
        if (r < 0.075) placeWorldObject(world, rng() > 0.65 ? 'pine_tree' : 'oak_tree', x, y, Math.floor(rng() * 2));
        else if (r < 0.11) placeWorldObject(world, 'rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.135) placeWorldObject(world, 'iron_rock', x, y, 0);
        else if (r < 0.16) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.21) placeWorldObject(world, 'fiber_tuft', x, y, 0);
      } else if (tile === TileType.SAND) {
        if (r < 0.025) placeWorldObject(world, 'rock', x, y, 0);
      }
    }
  }

  return world;
}

export function spawnCritters(world: WorldData): Critter[] {
  const rng = createRng(world.seed + 999);
  const critters: Critter[] = [];
  const bfColors = ['#ffe97d', '#ffb3cf', '#8ad9ff', '#ffffff'];
  const leafColors = ['#7ac756', '#d6a442', '#d9763c', '#5ca34b'];

  // Daytime butterflies (meadows & grasslands)
  for (let i = 0; i < 28; i++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    if (isWaterTile(world.tiles[ty * world.width + tx])) continue;
    critters.push({
      kind: 'butterfly',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() - 0.5) * 18,
      vy: (rng() - 0.5) * 18,
      timer: 1 + rng() * 3,
      phase: rng() * Math.PI * 2,
      perchTimer: 0,
      color: bfColors[i % bfColors.length],
    });
  }

  // Dragonflies near river/lake shores
  let dragonflies = 0;
  for (let attempt = 0; attempt < 90 && dragonflies < 14; attempt++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    if (!isWaterTile(world.tiles[ty * world.width + tx])) continue;
    critters.push({
      kind: 'dragonfly',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() - 0.5) * 28,
      vy: (rng() - 0.5) * 28,
      timer: 0.8 + rng() * 1.8,
      phase: rng() * Math.PI * 2,
      perchTimer: 0,
      color: dragonflies % 2 === 0 ? '#5ce1e6' : '#8affc1',
    });
    dragonflies++;
  }

  // Clustered night fireflies (Green, Golden, Blue, and rare Magical!)
  const ffMeta: { variant: 'green' | 'golden' | 'blue' | 'magical'; color: string }[] = [
    { variant: 'green', color: '#b4ff6e' },
    { variant: 'golden', color: '#ffe66d' },
    { variant: 'blue', color: '#7ee0ff' },
    { variant: 'magical', color: '#e69cff' },
  ];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const cx = 10 + Math.floor(rng() * (world.width - 20));
    const cy = 10 + Math.floor(rng() * (world.height - 20));
    if (isWaterTile(world.tiles[cy * world.width + cx])) continue;
    const isMagical = cl === clusters - 1;
    const pick = isMagical ? ffMeta[3] : ffMeta[cl % 3];
    const count = isMagical ? 3 : 4;
    for (let j = 0; j < count; j++) {
      const ox = (rng() - 0.5) * 3.5;
      const oy = (rng() - 0.5) * 3.5;
      critters.push({
        kind: 'firefly',
        variant: pick.variant,
        x: (cx + ox) * TILE_SIZE,
        y: (cy + oy) * TILE_SIZE,
        vx: (rng() - 0.5) * 10,
        vy: (rng() - 0.5) * 10,
        timer: 1.2 + rng() * 3.2,
        phase: rng() * Math.PI * 2,
        perchTimer: 0,
        color: pick.color,
      });
    }
  }

  for (let i = 0; i < 18; i++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    critters.push({
      kind: 'leaf',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: 10 + rng() * 14,
      vy: 8 + rng() * 10,
      timer: 2 + rng() * 5,
      phase: rng() * Math.PI * 2,
      color: leafColors[i % leafColors.length],
    });
  }
  for (let i = 0; i < 10; i++) {
    const tx = 10 + Math.floor(rng() * (world.width - 20));
    const ty = 10 + Math.floor(rng() * (world.height - 20));
    critters.push({
      kind: 'bird',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() > 0.5 ? 1 : -1) * (24 + rng() * 18),
      vy: (rng() - 0.5) * 10,
      timer: 2 + rng() * 4,
      phase: rng() * Math.PI * 2,
      color: '#4a6070',
    });
  }
  return critters;
}

export function spawnAnimals(world: WorldData): Animal[] {
  const rng = createRng(world.seed + 7777);
  const animals: Animal[] = [];
  let nextId = 1;

  const trySpawn = (kind: AnimalKind, count: number, hp: number, colors: string[], biomes: BiomeType[]) => {
    let spawned = 0;
    for (let attempt = 0; attempt < 300 && spawned < count; attempt++) {
      const tx = 10 + Math.floor(rng() * (world.width - 20));
      const ty = 10 + Math.floor(rng() * (world.height - 20));
      const idx = ty * world.width + tx;
      if (isWaterTile(world.tiles[idx]) || world.objectGrid[idx] !== -1) continue;
      if (!biomes.includes(biomeAt(world, tx, ty))) continue;
      animals.push({
        id: nextId++,
        kind,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp,
        maxHp: hp,
        hurtTimer: 0,
        fleeTimer: 0,
        aiTimer: 1 + rng() * 3,
        phase: rng() * Math.PI * 2,
        color: colors[spawned % colors.length],
      });
      spawned++;
    }
  };

  trySpawn('rabbit', 16, 18, ['#e8dfd1', '#b89f82'], ['meadow', 'secret']);
  trySpawn('chicken', 14, 18, ['#f5f0e6', '#d9a466'], ['meadow']);
  trySpawn('deer', 10, 38, ['#9e6e43', '#b88352'], ['meadow', 'forest', 'secret']);
  return animals;
}

export function spawnInitialMonsters(world: WorldData): Monster[] {
  const rng = createRng(world.seed + 4444);
  const monsters: Monster[] = [];
  let nextId = 1;

  const trySpawn = (kind: MonsterKind, count: number) => {
    const def = MONSTER_DEFS[kind];
    let spawned = 0;
    for (let attempt = 0; attempt < 350 && spawned < count; attempt++) {
      const tx = 10 + Math.floor(rng() * (world.width - 20));
      const ty = 10 + Math.floor(rng() * (world.height - 20));
      const idx = ty * world.width + tx;
      if (isWaterTile(world.tiles[idx]) || world.objectGrid[idx] !== -1) continue;
      if (
        Math.hypot((tx + 0.5) * TILE_SIZE - world.spawnX, (ty + 0.5) * TILE_SIZE - world.spawnY) <
        13 * TILE_SIZE
      ) {
        continue;
      }
      const b = biomeAt(world, tx, ty);
      if (!def.biomes.includes(b)) continue;
      monsters.push({
        id: nextId++,
        kind,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        homeX: (tx + 0.5) * TILE_SIZE,
        homeY: (ty + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp: def.maxHp,
        maxHp: def.maxHp,
        dir: 'down',
        attackCooldown: 0,
        hurtTimer: 0,
        aiTimer: 1 + rng() * 2,
        phase: rng() * Math.PI * 2,
        aggro: false,
      });
      spawned++;
    }
  };

  trySpawn('slime', 12);
  trySpawn('wild_boar', 9);
  trySpawn('forest_wolf', 8);
  trySpawn('bear', 5);
  trySpawn('skeleton', 8);
  trySpawn('forest_spirit', 5);
  trySpawn('ruin_guardian', 1);
  return monsters;
}

export function createStarterNpc(world: WorldData): NpcState {
  const x = world.spawnX - TILE_SIZE * 2.2;
  const y = world.spawnY + TILE_SIZE * 0.4;
  return {
    id: 'elder_rowan',
    name: 'Elder Rowan',
    x,
    y,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    dir: 'right',
    waitTimer: 2,
    animTime: 0,
    dialogue:
      'Welcome to Elaria! Visit the village east of camp to trade and build homes, swim or dive in deep lakes for pearls, and keep fires lit at night—The Stalker fears strong light!',
  };
}
