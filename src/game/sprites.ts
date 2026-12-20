import { CROPS, ITEMS } from './constants';
import { createRng } from './noise';
import {
  TileType,
  type AnimalKind,
  type ChildState,
  type CropId,
  type Direction,
  type ItemId,
  type MonsterKind,
  type PlayerAppearance,
  type StalkerBehavior,
  type VillageBuildingType,
  type VillageGuardian,
} from './types';

export interface SpriteAtlas {
  tiles: Record<number, HTMLCanvasElement[]>;
  waterFrames: HTMLCanvasElement[];
  deepWaterFrames: HTMLCanvasElement[];
  oakTree: HTMLCanvasElement[];
  pineTree: HTMLCanvasElement[];
  rock: HTMLCanvasElement[];
  oreRock: HTMLCanvasElement[];
  ironRock: HTMLCanvasElement[];
  coalRock: HTMLCanvasElement[];
  berryBushFull: HTMLCanvasElement;
  berryBushEmpty: HTMLCanvasElement;
  fiberTuft: HTMLCanvasElement[];
  wildflower: HTMLCanvasElement[];
  mushroom: HTMLCanvasElement[];
  log: HTMLCanvasElement;
  campfireFrames: HTMLCanvasElement[];
  campfireOut: HTMLCanvasElement;
  bonfireFrames: HTMLCanvasElement[];
  bonfireOut: HTMLCanvasElement;
  torchFrames: HTMLCanvasElement[];
  furnaceFrames: HTMLCanvasElement[];
  shrine: HTMLCanvasElement;
  signpost: HTMLCanvasElement;
  lilypad: HTMLCanvasElement[];
  reed: HTMLCanvasElement;
  treasureClosed: HTMLCanvasElement;
  treasureOpen: HTMLCanvasElement;
  chest: HTMLCanvasElement;
  workbench: HTMLCanvasElement;
  cookingStation: HTMLCanvasElement;
  woodenHouse: HTMLCanvasElement;
  stoneHouse: HTMLCanvasElement;
  woodenFence: HTMLCanvasElement;
  woodenWall: HTMLCanvasElement;
  stoneWall: HTMLCanvasElement;
  woodenGateClosed: HTMLCanvasElement;
  woodenGateOpen: HTMLCanvasElement;
  stoneGateClosed: HTMLCanvasElement;
  stoneGateOpen: HTMLCanvasElement;
  watchtower: HTMLCanvasElement;
  defensiveSpikes: HTMLCanvasElement;
  bench: HTMLCanvasElement;
  lamp: HTMLCanvasElement;
  ruinPillar: HTMLCanvasElement;
  crops: Record<CropId, HTMLCanvasElement[]>;
  items: Record<ItemId, HTMLCanvasElement>;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function adjustHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function drawOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string
) {
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.0) px(ctx, cx + x, cy + y, 1, 1, col);
    }
  }
}

function drawGrassTile(variant: number, palette: string[], seedOffset: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(1000 + variant * 73 + seedOffset);
  px(ctx, 0, 0, 32, 32, palette[0]);

  for (let i = 0; i < 42; i++) {
    const x = Math.floor(rng() * 30);
    const y = Math.floor(rng() * 30);
    px(ctx, x, y, rng() > 0.6 ? 2 : 1, rng() > 0.7 ? 2 : 1, rng() > 0.45 ? palette[1] : palette[2]);
  }
  const tuftCount = 3 + (variant % 3);
  for (let i = 0; i < tuftCount; i++) {
    const tx = 3 + Math.floor(rng() * 24);
    const ty = 4 + Math.floor(rng() * 23);
    px(ctx, tx, ty + 2, 3, 1, palette[2]);
    px(ctx, tx, ty, 1, 2, palette[3]);
    px(ctx, tx + 2, ty + 1, 1, 1, palette[3]);
  }
  if (variant >= 2 && seedOffset === 200) {
    const fx = 6 + Math.floor(rng() * 20);
    const fy = 6 + Math.floor(rng() * 20);
    px(ctx, fx, fy, 2, 2, variant === 2 ? '#fff4b8' : '#f7b2c4');
    px(ctx, fx + 1, fy + 1, 1, 1, '#e89d2c');
  }
  return c;
}

function drawTexturedTile(base: string, hi: string, lo: string, seed: number, speck = 42): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(seed);
  px(ctx, 0, 0, 32, 32, base);
  for (let i = 0; i < speck; i++) {
    const x = Math.floor(rng() * 30);
    const y = Math.floor(rng() * 30);
    px(ctx, x, y, rng() > 0.6 ? 2 : 1, rng() > 0.7 ? 2 : 1, rng() > 0.45 ? hi : lo);
  }
  return c;
}

function drawTilledTile(watered: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bg = watered ? '#593b24' : '#8d633d';
  const ridge = watered ? '#6e4a2d' : '#a87a4e';
  const furrow = watered ? '#3d2616' : '#694629';
  px(ctx, 0, 0, 32, 32, bg);
  px(ctx, 1, 1, 30, 30, furrow);
  for (let r = 0; r < 4; r++) {
    const y = 3 + r * 7;
    px(ctx, 2, y, 28, 4, ridge);
    px(ctx, 2, y + 4, 28, 1, bg);
    px(ctx, 4, y + 1, 5, 1, watered ? '#7d5636' : '#bd8f60');
    px(ctx, 18, y + 2, 6, 1, watered ? '#7d5636' : '#bd8f60');
  }
  return c;
}

function drawRuinsTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#4c5956');
  px(ctx, 1, 1, 14, 14, '#73827d');
  px(ctx, 17, 1, 14, 14, '#6b7a75');
  px(ctx, 1, 17, 14, 14, '#667570');
  px(ctx, 17, 17, 14, 14, '#788782');
  px(ctx, 1, 1, 14, 2, '#91a19b');
  px(ctx, 17, 17, 14, 2, '#91a19b');
  if (variant % 2 === 0) {
    // Moss creeping in cracks
    px(ctx, 14, 4, 4, 5, '#477840');
    px(ctx, 15, 5, 2, 3, '#6da859');
  } else {
    // Subtle carved rune line
    px(ctx, 6, 7, 4, 1, '#58c9cf');
    px(ctx, 21, 22, 4, 1, '#58c9cf');
  }
  return c;
}

function drawBridgeTile(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#5a3a22');
  for (let y = 0; y < 32; y += 8) {
    px(ctx, 0, y + 1, 32, 6, y % 16 === 0 ? '#a87444' : '#9c6a3e');
    px(ctx, 0, y + 1, 32, 1, '#c48f58');
    px(ctx, 0, y + 6, 32, 1, '#7a4f2c');
    px(ctx, 2, y + 3, 1, 1, '#3b2618');
    px(ctx, 29, y + 3, 1, 1, '#3b2618');
  }
  px(ctx, 0, 0, 2, 32, '#694426');
  px(ctx, 30, 0, 2, 32, '#694426');
  return c;
}

function drawStoneFloorTile(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#6d7570');
  const stones = [
    [1, 1, 14, 13],
    [17, 1, 14, 9],
    [17, 12, 14, 18],
    [1, 16, 14, 14],
  ];
  stones.forEach(([x, y, w, h], idx) => {
    px(ctx, x, y, w, h, idx % 2 === 0 ? '#9da6a1' : '#8f9994');
    px(ctx, x, y, w, 2, '#b9c2bd');
    px(ctx, x, y + h - 2, w, 2, '#737c77');
  });
  return c;
}

function drawWaterFrame(frame: number, deep: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, deep ? '#276496' : '#3d8bc2');
  const baseMid = deep ? '#2f72a8' : '#4b9bd1';
  const shimmer = deep ? '#61a5d4' : '#9ad6f5';
  const shift = frame * 8;
  for (let row = 0; row < 4; row++) {
    const y = row * 8 + (row % 2) * 2;
    const x = (shift + row * 11) % 32;
    px(ctx, x, y + 2, 10, 2, baseMid);
    if (x + 10 > 32) px(ctx, 0, y + 2, x + 10 - 32, 2, baseMid);
  }
  const r1x = (frame * 7 + 4) % 24;
  px(ctx, r1x, 7, 5, 1, shimmer);
  px(ctx, r1x + 1, 6, 3, 1, '#d3f0ff');
  px(ctx, (frame * 5 + 16) % 24, 21, 6, 1, shimmer);
  return c;
}

function drawOakTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 72);
  const rng = createRng(5000 + variant * 131);
  px(ctx, 16, 56, 32, 12, 'rgba(20, 38, 22, 0.34)');
  px(ctx, 25, 40, 14, 22, '#694429');
  px(ctx, 26, 40, 5, 22, '#875a38');
  px(ctx, 35, 40, 4, 22, '#4d311c');
  const pal =
    variant === 1
      ? ['#22522d', '#31733b', '#4d9c4b', '#79c25b', '#a8de72']
      : ['#1f4d2e', '#2c6b3d', '#45944d', '#6fb858', '#98d66b'];
  drawOval(ctx, 32, 32, 24, 19, pal[0]);
  drawOval(ctx, 20, 34, 15, 13, pal[0]);
  drawOval(ctx, 44, 34, 15, 13, pal[0]);
  drawOval(ctx, 32, 20, 17, 14, pal[0]);
  drawOval(ctx, 32, 30, 22, 16, pal[1]);
  drawOval(ctx, 20, 32, 13, 11, pal[1]);
  drawOval(ctx, 44, 32, 13, 11, pal[1]);
  drawOval(ctx, 32, 19, 15, 12, pal[1]);
  drawOval(ctx, 24, 27, 13, 10, pal[2]);
  drawOval(ctx, 40, 28, 12, 10, pal[2]);
  drawOval(ctx, 32, 17, 14, 11, pal[2]);
  drawOval(ctx, 25, 22, 9, 6, pal[3]);
  drawOval(ctx, 33, 13, 10, 6, pal[3]);
  for (let i = 0; i < 36; i++) {
    const x = 14 + Math.floor(rng() * 36);
    const y = 8 + Math.floor(rng() * 28);
    if (y < 24 && rng() > 0.35) px(ctx, x, y, 2, 1, pal[4]);
  }
  if (variant === 2) {
    px(ctx, 21, 31, 4, 4, '#b82e2e');
    px(ctx, 22, 31, 2, 2, '#ef5350');
    px(ctx, 38, 25, 4, 4, '#b82e2e');
    px(ctx, 39, 25, 2, 2, '#ef5350');
  }
  return c;
}

function drawPineTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 76);
  const dark = variant === 1 ? '#183a30' : '#163628';
  const mid = variant === 1 ? '#255847' : '#21543d';
  const light = variant === 1 ? '#387d63' : '#357853';
  const bright = variant === 1 ? '#5aa37e' : '#56a16d';
  px(ctx, 14, 62, 28, 10, 'rgba(14, 30, 20, 0.35)');
  px(ctx, 23, 52, 10, 16, '#5c3c24');
  px(ctx, 24, 52, 4, 16, '#7a5233');
  const tiers = [
    { topY: 34, botY: 58, halfW: 23 },
    { topY: 20, botY: 44, halfW: 19 },
    { topY: 6, botY: 30, halfW: 14 },
  ];
  for (const tier of tiers) {
    const h = tier.botY - tier.topY;
    for (let y = 0; y <= h; y++) {
      const t = y / h;
      const curW = Math.max(2, Math.round(tier.halfW * t)) + (y > h - 4 ? (y % 2 === 0 ? 2 : -1) : 0);
      px(ctx, 28 - curW, tier.topY + y, curW * 2, 1, dark);
      if (curW > 2) {
        px(ctx, 28 - curW + 2, tier.topY + y, curW * 2 - 4, 1, mid);
        px(ctx, 28 - curW + 3, tier.topY + y, Math.max(1, curW - 2), 1, light);
      }
      if (t < 0.55 && curW > 3) {
        px(ctx, 27 - Math.floor(curW * 0.55), tier.topY + y, Math.max(2, Math.floor(curW * 0.65)), 1, bright);
      }
    }
  }
  return c;
}

function drawRock(variant: number, kind: 'stone' | 'crystal' | 'iron' | 'coal'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 22, 24, 7, 'rgba(18, 28, 20, 0.35)');
  drawOval(ctx, 16, 19, 12, 9, '#3a4045');
  drawOval(ctx, 15, 18, 11, 8, '#6d777d');
  drawOval(ctx, 14, 15, 9, 6, '#909aa1');
  drawOval(ctx, 12, 13, 6, 3, '#b8c2c9');
  if (kind === 'stone' && variant === 1) {
    px(ctx, 8, 19, 5, 3, '#447a3f');
    px(ctx, 9, 18, 3, 2, '#6ca356');
  } else if (kind === 'crystal') {
    px(ctx, 11, 9, 4, 7, '#1d7591');
    px(ctx, 12, 8, 3, 7, '#4fd1f5');
    px(ctx, 12, 9, 1, 4, '#d6faff');
    px(ctx, 19, 12, 4, 5, '#1d7591');
    px(ctx, 20, 11, 3, 5, '#65e3d8');
  } else if (kind === 'iron') {
    px(ctx, 10, 13, 5, 4, '#8f5f3c');
    px(ctx, 11, 13, 3, 2, '#d19b6b');
    px(ctx, 18, 16, 5, 4, '#8f5f3c');
    px(ctx, 19, 16, 3, 2, '#d19b6b');
  } else if (kind === 'coal') {
    px(ctx, 10, 13, 5, 4, '#1b1d24');
    px(ctx, 11, 13, 2, 2, '#3d4252');
    px(ctx, 17, 16, 5, 4, '#1b1d24');
    px(ctx, 18, 16, 2, 2, '#3d4252');
  }
  return c;
}

function drawBerryBush(full: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 23, 24, 6, 'rgba(18, 35, 20, 0.34)');
  drawOval(ctx, 16, 19, 12, 9, '#1f4929');
  drawOval(ctx, 11, 20, 7, 6, '#1f4929');
  drawOval(ctx, 21, 20, 7, 6, '#1f4929');
  drawOval(ctx, 16, 17, 10, 7, '#2f6e39');
  drawOval(ctx, 12, 16, 6, 5, '#468f44');
  drawOval(ctx, 15, 13, 6, 3, '#72b557');
  if (full) {
    for (const [bx, by] of [
      [10, 16],
      [15, 20],
      [21, 16],
      [17, 12],
      [12, 22],
      [22, 21],
    ]) {
      px(ctx, bx, by, 3, 3, '#961e34');
      px(ctx, bx, by, 2, 2, '#e33b54');
      px(ctx, bx, by, 1, 1, '#ff9aa8');
    }
  }
  return c;
}

function drawChest(gold: boolean, opened: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 5, 24, 22, 5, 'rgba(20, 28, 18, 0.36)');
  const trim = gold ? '#f2c14e' : '#694429';
  const body = gold ? '#8c4b23' : '#9c6a3e';
  const hi = gold ? '#bd713a' : '#ba8550';
  px(ctx, 5, 12, 22, 14, '#2e1a0e');
  px(ctx, 6, 13, 20, 12, body);
  if (opened) {
    px(ctx, 6, 8, 20, 5, '#2e1a0e');
    px(ctx, 7, 9, 18, 3, body);
    px(ctx, 7, 14, 18, 4, '#24150c');
  } else {
    px(ctx, 6, 12, 20, 5, hi);
    px(ctx, 5, 16, 22, 2, '#2e1a0e');
  }
  px(ctx, 5, 12, 2, 14, trim);
  px(ctx, 25, 12, 2, 14, trim);
  px(ctx, 14, 15, 4, 5, trim);
  px(ctx, 15, 16, 2, 2, '#3b2414');
  return c;
}

function drawWorkbench(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 3, 24, 26, 5, 'rgba(20, 28, 18, 0.35)');
  px(ctx, 5, 16, 4, 11, '#52341d');
  px(ctx, 23, 16, 4, 11, '#52341d');
  px(ctx, 3, 9, 26, 9, '#3d2412');
  px(ctx, 4, 10, 24, 7, '#a87444');
  px(ctx, 4, 10, 24, 2, '#c9935f');
  // Small hammer & saw on bench
  px(ctx, 7, 12, 6, 2, '#694429');
  px(ctx, 12, 10, 3, 4, '#a2aeb5');
  px(ctx, 19, 12, 7, 2, '#dce6eb');
  return c;
}

function drawFurnaceFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 24, 24, 6, 'rgba(18, 22, 22, 0.38)');
  px(ctx, 5, 7, 22, 20, '#3e444a');
  px(ctx, 6, 8, 20, 18, '#69727a');
  px(ctx, 8, 4, 16, 5, '#4b5259');
  px(ctx, 10, 2, 12, 4, '#2f3438');
  // Glowing furnace mouth
  px(ctx, 10, 16, 12, 9, '#241812');
  px(ctx, 11, 18, 10, 6, frame % 2 === 0 ? '#e35c22' : '#f27824');
  px(ctx, 13, 19, 6, 4, '#ffd452');
  return c;
}

function drawCookingStation(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 24, 24, 5, 'rgba(18, 22, 22, 0.34)');
  px(ctx, 5, 11, 22, 16, '#42474a');
  px(ctx, 6, 12, 20, 14, '#7d5333');
  px(ctx, 5, 10, 22, 4, '#a8b2b8');
  // Simmering pot
  px(ctx, 9, 5, 14, 7, '#2d3338');
  px(ctx, 10, 6, 12, 5, '#4f585e');
  px(ctx, 11, 7, 10, 2, '#f0a646');
  return c;
}

function drawHouse(stone: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 68);
  const wall = stone ? '#8f999e' : '#b8834d';
  const wallShade = stone ? '#6e787d' : '#946537';
  const roof = stone ? '#3d5870' : '#9e3e34';
  const roofHi = stone ? '#537696' : '#c7584a';
  const roofDk = stone ? '#2b3e50' : '#6e2821';
  // Shadow
  px(ctx, 6, 56, 52, 10, 'rgba(14, 26, 18, 0.38)');
  // Walls
  px(ctx, 8, 28, 48, 32, '#2e1d12');
  px(ctx, 10, 30, 44, 28, wall);
  px(ctx, 10, 50, 44, 8, wallShade);
  // Door
  px(ctx, 26, 40, 12, 18, '#3b2414');
  px(ctx, 27, 41, 10, 17, '#694022');
  px(ctx, 34, 49, 2, 2, '#f0c55b');
  // Warm glowing windows
  px(ctx, 14, 38, 9, 9, '#3b2414');
  px(ctx, 15, 39, 7, 7, '#ffe082');
  px(ctx, 18, 39, 1, 7, '#59361e');
  px(ctx, 41, 38, 9, 9, '#3b2414');
  px(ctx, 42, 39, 7, 7, '#ffe082');
  px(ctx, 45, 39, 1, 7, '#59361e');
  // Pitched roof
  for (let i = 0; i < 24; i++) {
    const y = 6 + i;
    const x = 32 - 8 - i;
    const w = 16 + i * 2;
    px(ctx, Math.max(2, x), y, Math.min(60, w), 1, i % 4 === 0 ? roofDk : i < 8 ? roofHi : roof);
  }
  // Chimney
  px(ctx, 44, 6, 8, 12, '#596166');
  px(ctx, 43, 4, 10, 3, '#7b858c');
  return c;
}

function drawFence(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 2, 12, 28, 4, '#8c5d36');
  px(ctx, 2, 12, 28, 1, '#b88250');
  px(ctx, 2, 20, 28, 4, '#7d522e');
  px(ctx, 5, 7, 5, 22, '#5e3c20');
  px(ctx, 6, 7, 3, 21, '#9c6a3e');
  px(ctx, 22, 7, 5, 22, '#5e3c20');
  px(ctx, 23, 7, 3, 21, '#9c6a3e');
  return c;
}

function drawStoneWall(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 1, 5, 30, 24, '#3d454a');
  px(ctx, 2, 6, 28, 22, '#7c878d');
  px(ctx, 2, 6, 28, 4, '#b5bfc4');
  // Battlement notches
  px(ctx, 2, 2, 8, 5, '#7c878d');
  px(ctx, 2, 2, 8, 2, '#c5cfd4');
  px(ctx, 22, 2, 8, 5, '#7c878d');
  px(ctx, 22, 2, 8, 2, '#c5cfd4');
  px(ctx, 2, 16, 28, 2, '#4d575c');
  px(ctx, 14, 7, 2, 9, '#4d575c');
  px(ctx, 21, 18, 2, 9, '#4d575c');
  return c;
}

function drawWoodenWall(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 34);
  px(ctx, 2, 27, 28, 5, 'rgba(18, 26, 18, 0.34)');
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    px(ctx, x, 5 + (i % 2), 6, 25, '#4f321c');
    px(ctx, x + 1, 6 + (i % 2), 4, 23, i % 2 === 0 ? '#8c5d36' : '#9c6a3e');
    px(ctx, x + 1, 6 + (i % 2), 2, 4, '#bd8955');
  }
  px(ctx, 2, 13, 28, 3, '#5c3a20');
  px(ctx, 2, 22, 28, 3, '#5c3a20');
  return c;
}

function drawGate(stone: boolean, open: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const post = stone ? '#5c666b' : '#5e3c20';
  const postHi = stone ? '#9aa5ab' : '#9c6a3e';
  const bar = stone ? '#7c878d' : '#a87444';
  // Left & right gateposts always visible
  px(ctx, 1, 6, 6, 24, post);
  px(ctx, 2, 7, 4, 22, postHi);
  px(ctx, 25, 6, 6, 24, post);
  px(ctx, 26, 7, 4, 22, postHi);
  if (open) {
    // Doors swung open along sides
    px(ctx, 5, 10, 4, 18, bar);
    px(ctx, 23, 10, 4, 18, bar);
  } else {
    // Closed double gate panels
    px(ctx, 6, 10, 20, 17, post);
    px(ctx, 7, 11, 8, 15, bar);
    px(ctx, 17, 11, 8, 15, bar);
    px(ctx, 7, 11, 18, 2, stone ? '#bcc7cc' : '#cf9a61');
    px(ctx, 14, 17, 4, 3, '#e3be5d');
  }
  return c;
}

function drawWatchtower(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 76);
  px(ctx, 8, 62, 40, 10, 'rgba(18, 26, 18, 0.38)');
  // Support legs
  px(ctx, 12, 34, 6, 36, '#4f311b');
  px(ctx, 13, 34, 3, 35, '#8c5d36');
  px(ctx, 38, 34, 6, 36, '#4f311b');
  px(ctx, 39, 34, 3, 35, '#8c5d36');
  // Cross braces
  px(ctx, 14, 48, 28, 3, '#6e4526');
  px(ctx, 14, 58, 28, 3, '#5e3a1f');
  // Lookout platform
  px(ctx, 6, 26, 44, 10, '#4f311b');
  px(ctx, 8, 27, 40, 8, '#a87444');
  px(ctx, 8, 24, 40, 4, '#c48f58');
  // Roof posts & canopy
  px(ctx, 10, 10, 3, 18, '#5e3c20');
  px(ctx, 43, 10, 3, 18, '#5e3c20');
  for (let i = 0; i < 10; i++) {
    px(ctx, 18 - i * 1.4, 2 + i, 20 + i * 2.8, 1, i % 3 === 0 ? '#6e2821' : '#9e3e34');
  }
  return c;
}

function drawDefensiveSpikes(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 3, 21, 26, 6, '#52341c');
  for (const sx of [5, 11, 17, 23]) {
    px(ctx, sx, 14, 4, 10, '#6e4526');
    px(ctx, sx + 1, 9, 2, 10, '#a87444');
    px(ctx, sx + 1, 7, 2, 3, '#cfd8dc');
  }
  return c;
}

function drawBench(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 3, 22, 26, 5, 'rgba(18, 26, 18, 0.28)');
  px(ctx, 6, 18, 3, 8, '#4f311b');
  px(ctx, 23, 18, 3, 8, '#4f311b');
  px(ctx, 3, 11, 26, 5, '#6e4526');
  px(ctx, 4, 12, 24, 3, '#a87444');
  px(ctx, 2, 16, 28, 5, '#5e3a1f');
  px(ctx, 3, 17, 26, 3, '#c48f58');
  return c;
}

function drawBonfireFrame(frame: number, lit: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 44);
  px(ctx, 6, 22, 32, 16, '#362a22');
  for (const [sx, sy] of [
    [6, 24],
    [12, 32],
    [22, 33],
    [30, 30],
    [33, 22],
    [26, 16],
    [14, 16],
  ]) {
    px(ctx, sx, sy, 6, 5, '#596166');
    px(ctx, sx, sy, 4, 3, '#9aa5ab');
  }
  px(ctx, 11, 24, 22, 5, lit ? '#694123' : '#4a4542');
  px(ctx, 14, 20, 16, 4, lit ? '#804f2a' : '#3d3936');
  if (lit) {
    const sway = frame % 2 === 0 ? -1 : 1;
    px(ctx, 12, 12, 20, 14, '#d9481a');
    px(ctx, 14 + sway, 6, 16, 18, '#f58220');
    px(ctx, 16, 10, 12, 12, '#ffd24c');
    px(ctx, 18 + sway, 6, 7, 8, '#fff7b8');
  } else {
    px(ctx, 16, 22, 12, 4, '#6d6b68');
  }
  return c;
}

function drawTorchFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 36);
  px(ctx, 12, 28, 8, 4, 'rgba(18, 22, 22, 0.3)');
  px(ctx, 14, 14, 4, 16, '#5c3a20');
  px(ctx, 15, 15, 2, 14, '#8a5b32');
  const s = frame % 2;
  px(ctx, 12, 8, 8, 7, '#e65a1e');
  px(ctx, 13 + s, 5, 6, 8, '#ffb62b');
  px(ctx, 14, 8, 4, 4, '#fff7b8');
  return c;
}

function drawLamp(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 44);
  px(ctx, 11, 37, 10, 5, 'rgba(18, 22, 24, 0.34)');
  px(ctx, 14, 14, 4, 25, '#3b3d42');
  px(ctx, 11, 35, 10, 4, '#50555c');
  // Lantern glass glowing warm gold
  px(ctx, 11, 5, 10, 10, '#2e3136');
  px(ctx, 12, 6, 8, 8, '#ffda66');
  px(ctx, 14, 8, 4, 4, '#fff8cf');
  px(ctx, 10, 4, 12, 2, '#3b3d42');
  return c;
}

function drawRuinPillar(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(36, 48);
  px(ctx, 6, 38, 24, 8, 'rgba(18, 28, 24, 0.36)');
  px(ctx, 9, 10, 18, 32, '#4a5754');
  px(ctx, 10, 11, 16, 30, '#81918c');
  px(ctx, 11, 11, 5, 30, '#9fb0aa');
  px(ctx, 7, 36, 22, 6, '#697873');
  px(ctx, 7, 8, 22, 5, '#697873');
  px(ctx, 15, 18, 6, 8, '#38c7cf');
  px(ctx, 17, 19, 2, 6, '#c7feff');
  px(ctx, 9, 28, 7, 4, '#447a40');
  return c;
}

function drawCropStage(cropId: CropId, stage: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const def = CROPS[cropId];
  if (stage === 0) {
    // Seeds
    for (const [x, y] of [
      [9, 14],
      [15, 18],
      [21, 13],
      [12, 22],
      [19, 21],
    ]) {
      px(ctx, x, y, 2, 2, '#e3cfa0');
    }
  } else if (stage === 1) {
    // Tiny sprout
    px(ctx, 15, 18, 2, 8, '#3a7d39');
    px(ctx, 12, 16, 4, 3, '#69bd53');
    px(ctx, 17, 17, 4, 3, '#69bd53');
  } else if (stage === 2) {
    // Leafy growing bush
    px(ctx, 10, 14, 12, 12, '#2d6b34');
    px(ctx, 11, 11, 10, 11, '#4ca346');
    px(ctx, 12, 12, 5, 4, '#83d160');
  } else {
    // Ripe harvestable!
    px(ctx, 8, 14, 16, 12, '#2c6932');
    px(ctx, 9, 11, 14, 12, '#4ea345');
    if (cropId === 'wheat') {
      for (let x = 9; x <= 21; x += 4) {
        px(ctx, x, 6, 3, 19, def.color);
        px(ctx, x + 1, 6, 1, 9, def.accentColor);
      }
    } else if (cropId === 'pumpkin') {
      drawOval(ctx, 16, 20, 9, 7, def.color);
      px(ctx, 15, 11, 2, 4, '#4e7d34');
      px(ctx, 11, 17, 3, 5, def.accentColor);
    } else if (cropId === 'sunflower') {
      px(ctx, 15, 14, 2, 14, '#3d7d34');
      drawOval(ctx, 16, 11, 7, 7, def.color);
      drawOval(ctx, 16, 11, 4, 4, def.accentColor);
    } else if (cropId === 'corn') {
      px(ctx, 10, 8, 4, 18, '#4e913d');
      px(ctx, 18, 9, 4, 17, '#4e913d');
      px(ctx, 13, 10, 5, 10, def.color);
      px(ctx, 14, 11, 2, 6, '#fff09e');
    } else {
      for (const [bx, by] of [
        [10, 14],
        [17, 13],
        [13, 20],
        [20, 19],
      ]) {
        px(ctx, bx, by, 4, 4, def.color);
        px(ctx, bx, by, 2, 2, def.accentColor);
      }
    }
  }
  return c;
}

function drawItemIcon(item: ItemId): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 24);
  const def = ITEMS[item];
  switch (item) {
    case 'wood':
      px(ctx, 4, 10, 15, 7, '#5c3a1f');
      px(ctx, 5, 11, 13, 5, '#8a5b32');
      px(ctx, 5, 11, 13, 2, '#ad7847');
      px(ctx, 16, 10, 4, 7, '#d9b17b');
      break;
    case 'wood_plank':
      px(ctx, 3, 7, 18, 5, '#8a5b32');
      px(ctx, 4, 8, 16, 2, '#bf8952');
      px(ctx, 3, 13, 18, 5, '#7a4f2c');
      px(ctx, 4, 14, 16, 2, '#b07b48');
      break;
    case 'wood_stick':
      px(ctx, 5, 16, 4, 3, '#7a4f2c');
      px(ctx, 8, 13, 4, 4, '#99653a');
      px(ctx, 11, 10, 4, 4, '#ad7847');
      px(ctx, 14, 6, 4, 5, '#8a5b32');
      break;
    case 'stone':
      px(ctx, 5, 10, 14, 9, '#454e54');
      px(ctx, 6, 8, 12, 10, '#78828a');
      px(ctx, 7, 8, 8, 5, '#a8b2ba');
      break;
    case 'fiber':
      px(ctx, 7, 9, 3, 10, '#367534');
      px(ctx, 11, 6, 3, 13, '#4da143');
      px(ctx, 15, 8, 3, 11, '#367534');
      px(ctx, 10, 13, 5, 2, '#9ed16b');
      break;
    case 'rope':
      drawOval(ctx, 12, 12, 7, 6, '#9c7844');
      drawOval(ctx, 12, 12, 4, 3, 'rgba(0,0,0,0)');
      px(ctx, 9, 10, 6, 4, '#d1ab6f');
      px(ctx, 10, 11, 4, 2, '#7d5c30');
      break;
    case 'iron_ore':
      drawOval(ctx, 12, 13, 7, 6, '#5c666e');
      px(ctx, 8, 10, 4, 4, '#b87e4d');
      px(ctx, 13, 13, 4, 4, '#d99e6b');
      break;
    case 'iron_ingot':
      px(ctx, 4, 10, 16, 8, '#5a6875');
      px(ctx, 6, 8, 12, 7, '#a7b6c4');
      px(ctx, 7, 9, 10, 2, '#e1ebf5');
      break;
    case 'coal':
      drawOval(ctx, 12, 13, 7, 6, '#1e2029');
      px(ctx, 9, 10, 4, 3, '#424759');
      break;
    case 'crystal':
      px(ctx, 8, 7, 8, 12, '#1d6f87');
      px(ctx, 10, 4, 4, 15, '#42d1eb');
      px(ctx, 10, 6, 2, 7, '#e0fdff');
      break;
    case 'slime_gel':
      drawOval(ctx, 12, 13, 7, 6, '#2da852');
      px(ctx, 9, 10, 4, 3, '#a6ffd0');
      break;
    case 'bone':
      px(ctx, 6, 10, 12, 4, '#ded7c5');
      px(ctx, 4, 8, 4, 4, '#f2ede1');
      px(ctx, 4, 12, 4, 4, '#ded7c5');
      px(ctx, 16, 8, 4, 4, '#f2ede1');
      px(ctx, 16, 12, 4, 4, '#ded7c5');
      break;
    case 'spirit_essence':
      drawOval(ctx, 12, 12, 7, 7, '#2da8b3');
      drawOval(ctx, 12, 11, 5, 5, '#72f7fa');
      px(ctx, 11, 9, 2, 3, '#ffffff');
      break;
    case 'leather':
      px(ctx, 5, 6, 14, 12, '#694026');
      px(ctx, 6, 7, 12, 10, '#9e663d');
      px(ctx, 8, 9, 8, 6, '#b57b4e');
      break;
    case 'fertilizer':
      px(ctx, 5, 7, 14, 13, '#5c3c22');
      px(ctx, 6, 8, 12, 11, '#8c613b');
      px(ctx, 9, 11, 6, 4, '#6eb854');
      break;
    case 'berry':
      px(ctx, 7, 9, 6, 6, '#9e1c34');
      px(ctx, 8, 9, 4, 4, '#e63c5a');
      px(ctx, 12, 11, 6, 6, '#e63c5a');
      px(ctx, 10, 6, 4, 3, '#488f41');
      break;
    case 'apple':
      px(ctx, 6, 8, 12, 11, '#9e2626');
      px(ctx, 7, 7, 10, 10, '#e3423d');
      px(ctx, 8, 8, 3, 4, '#ff9c8c');
      px(ctx, 11, 4, 2, 4, '#5e3c22');
      break;
    case 'wildflower':
      px(ctx, 11, 13, 2, 7, '#3c7a38');
      px(ctx, 7, 7, 10, 6, '#ffd954');
      px(ctx, 9, 5, 6, 10, '#ffd954');
      px(ctx, 10, 8, 4, 4, '#e68c1e');
      break;
    case 'mushroom':
      px(ctx, 9, 13, 6, 7, '#e8d9be');
      px(ctx, 5, 7, 14, 7, '#d9483b');
      px(ctx, 8, 8, 2, 2, '#fff7e6');
      px(ctx, 14, 9, 2, 2, '#fff7e6');
      break;
    case 'raw_fish':
    case 'rare_fish': {
      const col = item === 'rare_fish' ? '#f5b82e' : '#5ca8d6';
      const hi = item === 'rare_fish' ? '#fff0a1' : '#b8e4ff';
      drawOval(ctx, 13, 12, 7, 5, col);
      px(ctx, 4, 8, 4, 8, col);
      px(ctx, 15, 10, 2, 2, '#1f2933');
      px(ctx, 10, 9, 5, 2, hi);
      break;
    }
    case 'cooked_fish':
      drawOval(ctx, 12, 12, 8, 5, '#b86c32');
      px(ctx, 4, 9, 4, 6, '#965122');
      px(ctx, 9, 10, 8, 2, '#e39a56');
      px(ctx, 11, 12, 6, 1, '#5e3416');
      break;
    case 'berry_juice':
    case 'tonic':
    case 'healing_potion': {
      const liq = item === 'berry_juice' ? '#e33b66' : item === 'tonic' ? '#4ed68e' : '#e64242';
      const hi = item === 'berry_juice' ? '#ffa6bd' : item === 'tonic' ? '#b8ffda' : '#ffb0b0';
      px(ctx, 9, 4, 6, 3, '#a67b4b');
      px(ctx, 10, 7, 4, 3, '#d6f0f2');
      px(ctx, 6, 10, 12, 10, liq);
      px(ctx, 8, 12, 3, 4, hi);
      break;
    }
    case 'vegetable_soup':
      px(ctx, 4, 12, 16, 7, '#694024');
      px(ctx, 5, 10, 14, 5, '#e89638');
      px(ctx, 8, 11, 3, 2, '#5aa346');
      px(ctx, 13, 12, 3, 2, '#e3423d');
      break;
    case 'corn_bread':
      px(ctx, 4, 10, 16, 9, '#a66d24');
      px(ctx, 5, 8, 14, 8, '#f0bf4d');
      px(ctx, 7, 9, 10, 2, '#ffe899');
      break;
    case 'wooden_axe':
    case 'stone_axe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 10, 5, 9, 6, item === 'stone_axe' ? '#9ba7b0' : '#b8824d');
      px(ctx, 16, 6, 3, 5, item === 'stone_axe' ? '#e3ebf0' : '#d6a36b');
      break;
    case 'wooden_pickaxe':
    case 'stone_pickaxe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 4, 6, 16, 3, item === 'stone_pickaxe' ? '#9ba7b0' : '#b8824d');
      px(ctx, 4, 7, 3, 4, item === 'stone_pickaxe' ? '#dce6eb' : '#9c6a3e');
      px(ctx, 17, 7, 3, 4, item === 'stone_pickaxe' ? '#dce6eb' : '#9c6a3e');
      break;
    case 'wooden_hoe':
      px(ctx, 10, 7, 3, 14, '#7d5230');
      px(ctx, 5, 6, 9, 3, '#b8824d');
      px(ctx, 5, 8, 3, 4, '#9c6a3e');
      break;
    case 'watering_can':
      px(ctx, 7, 10, 10, 9, '#5e88b0');
      px(ctx, 8, 11, 8, 3, '#8fb8de');
      px(ctx, 16, 12, 4, 2, '#4c7194');
      px(ctx, 5, 7, 9, 3, '#4c7194');
      break;
    case 'fishing_rod':
      px(ctx, 5, 17, 4, 4, '#7d5230');
      px(ctx, 8, 13, 3, 5, '#9c6a3e');
      px(ctx, 11, 9, 3, 5, '#ad7847');
      px(ctx, 14, 5, 3, 5, '#8a5b32');
      px(ctx, 17, 6, 1, 13, '#e8f5ff');
      break;
    case 'wooden_sword':
    case 'stone_sword':
    case 'crystal_blade': {
      const blade =
        item === 'crystal_blade' ? '#5ef2f5' : item === 'stone_sword' ? '#aebbc4' : '#bd8a52';
      const hi = item === 'crystal_blade' ? '#e3ffff' : '#edf4f7';
      px(ctx, 6, 15, 3, 4, '#5e3c20');
      px(ctx, 8, 13, 6, 2, '#e3be5d');
      px(ctx, 11, 8, 5, 6, blade);
      px(ctx, 15, 4, 4, 5, blade);
      px(ctx, 15, 5, 2, 4, hi);
      break;
    }
    case 'raw_meat':
      drawOval(ctx, 12, 12, 7, 5, '#b83232');
      drawOval(ctx, 11, 11, 5, 3, '#e35b5b');
      px(ctx, 12, 11, 4, 3, '#f5e8d8');
      break;
    case 'cooked_meat':
      drawOval(ctx, 12, 12, 7, 5, '#6e371b');
      drawOval(ctx, 11, 11, 5, 3, '#a85a2c');
      px(ctx, 9, 10, 4, 2, '#d98a4a');
      break;
    case 'campfire_kit':
      px(ctx, 5, 16, 14, 4, '#6e4526');
      px(ctx, 7, 10, 10, 8, '#eb6a1e');
      px(ctx, 9, 6, 6, 10, '#ffae2b');
      px(ctx, 10, 10, 4, 6, '#fff3a1');
      break;
    case 'large_bonfire_kit':
      px(ctx, 3, 16, 18, 5, '#5e3a1f');
      px(ctx, 5, 8, 14, 10, '#e34c19');
      px(ctx, 7, 4, 10, 12, '#ffae2b');
      px(ctx, 9, 8, 6, 7, '#fff7b8');
      break;
    case 'torch_kit':
      px(ctx, 10, 10, 4, 11, '#7a4e2a');
      px(ctx, 8, 4, 8, 7, '#ff8d24');
      px(ctx, 10, 5, 4, 4, '#fff7b8');
      break;
    case 'chest_kit':
      px(ctx, 4, 7, 16, 12, '#8c5b32');
      px(ctx, 4, 7, 16, 3, '#b88250');
      px(ctx, 10, 11, 4, 4, '#f0c55b');
      break;
    case 'workbench_kit':
      px(ctx, 3, 9, 18, 5, '#a87444');
      px(ctx, 5, 14, 3, 6, '#694429');
      px(ctx, 16, 14, 3, 6, '#694429');
      break;
    case 'furnace_kit':
      px(ctx, 5, 6, 14, 14, '#6b757d');
      px(ctx, 8, 13, 8, 5, '#eb6a1e');
      px(ctx, 10, 14, 4, 3, '#ffd954');
      break;
    case 'cooking_kit':
      px(ctx, 5, 11, 14, 9, '#7d5333');
      px(ctx, 7, 6, 10, 6, '#3d454a');
      px(ctx, 9, 7, 6, 2, '#f0a646');
      break;
    case 'wooden_house_kit':
    case 'stone_house_kit':
      px(ctx, 4, 11, 16, 10, item === 'stone_house_kit' ? '#8f999e' : '#b8834d');
      px(ctx, 2, 7, 20, 5, item === 'stone_house_kit' ? '#3d5870' : '#a83c32');
      px(ctx, 10, 15, 4, 6, '#5c3c22');
      px(ctx, 6, 13, 3, 3, '#ffe082');
      break;
    case 'wooden_fence_kit':
      px(ctx, 4, 9, 16, 3, '#9c6a3e');
      px(ctx, 4, 14, 16, 3, '#8a5b32');
      px(ctx, 5, 6, 4, 14, '#694429');
      px(ctx, 15, 6, 4, 14, '#694429');
      break;
    case 'wooden_wall_kit':
      px(ctx, 3, 6, 18, 14, '#5e3a1f');
      px(ctx, 4, 7, 4, 12, '#9c6a3e');
      px(ctx, 10, 7, 4, 12, '#8c5d36');
      px(ctx, 16, 7, 4, 12, '#9c6a3e');
      break;
    case 'stone_wall_kit':
      px(ctx, 3, 7, 18, 12, '#7c878d');
      px(ctx, 3, 7, 18, 3, '#b5bfc4');
      px(ctx, 3, 13, 18, 2, '#4d575c');
      break;
    case 'wooden_gate_kit':
    case 'stone_gate_kit': {
      const p = item === 'stone_gate_kit' ? '#5c666b' : '#5e3c20';
      const b = item === 'stone_gate_kit' ? '#8c979e' : '#b07b48';
      px(ctx, 3, 6, 4, 14, p);
      px(ctx, 17, 6, 4, 14, p);
      px(ctx, 7, 9, 10, 9, b);
      px(ctx, 11, 12, 2, 3, '#e3be5d');
      break;
    }
    case 'watchtower_kit':
      px(ctx, 7, 11, 3, 10, '#6e4526');
      px(ctx, 14, 11, 3, 10, '#6e4526');
      px(ctx, 4, 8, 16, 4, '#a87444');
      px(ctx, 6, 3, 12, 4, '#a83c32');
      break;
    case 'defensive_spikes_kit':
      px(ctx, 3, 15, 18, 4, '#5e3a1f');
      for (const x of [5, 10, 15]) {
        px(ctx, x, 7, 3, 9, '#8c5d36');
        px(ctx, x, 5, 3, 3, '#dce6eb');
      }
      break;
    case 'bench_kit':
      px(ctx, 5, 14, 3, 6, '#5e3a1f');
      px(ctx, 16, 14, 3, 6, '#5e3a1f');
      px(ctx, 3, 10, 18, 4, '#b88250');
      px(ctx, 4, 6, 16, 3, '#8c5d36');
      break;
    case 'stone_path':
      px(ctx, 4, 6, 7, 6, '#8f9994');
      px(ctx, 13, 6, 7, 5, '#a2ada7');
      px(ctx, 4, 13, 6, 6, '#9ca6a1');
      px(ctx, 12, 13, 8, 6, '#858f8a');
      break;
    case 'lamp_kit':
      px(ctx, 11, 11, 2, 10, '#3b3d42');
      px(ctx, 8, 4, 8, 8, '#ffda66');
      px(ctx, 10, 6, 4, 4, '#fff9d6');
      break;
    case 'farm_plot_kit':
      px(ctx, 4, 6, 16, 12, '#8a603b');
      px(ctx, 5, 8, 14, 2, '#593b24');
      px(ctx, 5, 13, 14, 2, '#593b24');
      break;
    case 'kelp':
      px(ctx, 8, 6, 3, 14, '#2f7a4b');
      px(ctx, 12, 4, 3, 16, '#40a864');
      px(ctx, 6, 10, 3, 4, '#5bc980');
      px(ctx, 14, 8, 3, 4, '#5bc980');
      break;
    case 'coral':
      px(ctx, 10, 14, 4, 7, '#29729e');
      px(ctx, 6, 8, 4, 8, '#3ea8e0');
      px(ctx, 14, 7, 4, 9, '#4ac4ff');
      px(ctx, 9, 5, 6, 5, '#7de0ff');
      break;
    case 'pearl':
      drawOval(ctx, 12, 12, 6, 6, '#b8d8e8');
      drawOval(ctx, 12, 12, 5, 5, '#f2faff');
      px(ctx, 9, 9, 3, 3, '#ffffff');
      break;
    case 'shell':
      drawOval(ctx, 12, 13, 7, 6, '#e0c0b8');
      px(ctx, 8, 11, 8, 2, '#f7e6e1');
      px(ctx, 9, 15, 6, 2, '#c2988d');
      break;
    case 'sunken_wood':
      px(ctx, 4, 11, 16, 6, '#364d4a');
      px(ctx, 5, 9, 14, 4, '#4e6e69');
      px(ctx, 7, 13, 4, 2, '#69a38c');
      break;
    case 'sea_soup':
      px(ctx, 5, 11, 14, 7, '#5c3c24');
      px(ctx, 6, 9, 12, 4, '#409e75');
      px(ctx, 8, 10, 3, 2, '#79e3a8');
      px(ctx, 13, 10, 3, 2, '#ffd98a');
      break;
    case 'rowboat_kit':
      px(ctx, 3, 12, 18, 5, '#5e391f');
      px(ctx, 5, 9, 14, 4, '#a67142');
      px(ctx, 8, 10, 8, 2, '#d49d6a');
      px(ctx, 11, 5, 2, 11, '#754e2e');
      break;
    case 'leather_armor':
      px(ctx, 6, 5, 12, 14, '#3d2415');
      px(ctx, 7, 6, 10, 12, '#8c5634');
      px(ctx, 9, 6, 6, 3, '#b57b52');
      px(ctx, 7, 13, 10, 2, '#4f311e');
      break;
    case 'iron_armor':
      px(ctx, 6, 5, 12, 14, '#2f353b');
      px(ctx, 7, 6, 10, 12, '#8f9ea8');
      px(ctx, 9, 6, 6, 5, '#c7d6e0');
      px(ctx, 7, 13, 10, 2, '#5c6973');
      break;
    case 'crystal_armor':
      px(ctx, 6, 5, 12, 14, '#1b3545');
      px(ctx, 7, 6, 10, 12, '#3ebce3');
      px(ctx, 9, 6, 6, 5, '#b8f7ff');
      px(ctx, 10, 12, 4, 4, '#ffd966');
      break;
    case 'shadow_charm':
      drawOval(ctx, 12, 12, 6, 7, '#2a1d3d');
      drawOval(ctx, 12, 12, 4, 5, '#8d5ef2');
      px(ctx, 11, 9, 2, 3, '#e8d6ff');
      px(ctx, 11, 4, 2, 3, '#d9b55f');
      break;
    case 'shadow_relic':
      px(ctx, 8, 5, 8, 14, '#15101f');
      px(ctx, 9, 7, 6, 10, '#3a2459');
      px(ctx, 11, 9, 2, 6, '#b88cff');
      break;
    case 'guardian_core':
      drawOval(ctx, 12, 12, 7, 7, '#344744');
      drawOval(ctx, 12, 12, 5, 5, '#3fe8c6');
      px(ctx, 10, 9, 4, 4, '#d9fff7');
      break;
    case 'bed_simple_kit':
      px(ctx, 3, 6, 18, 12, '#4f321e');
      px(ctx, 4, 7, 16, 4, '#f5eee0');
      px(ctx, 4, 11, 16, 6, '#8a5d42');
      px(ctx, 4, 11, 16, 2, '#c99b6a');
      break;
    case 'bed_comfortable_kit':
      px(ctx, 3, 5, 18, 13, '#4f321e');
      px(ctx, 4, 6, 16, 4, '#f5eee0');
      px(ctx, 4, 10, 16, 7, '#3d6fa8');
      px(ctx, 4, 10, 16, 2, '#9fd0ff');
      break;
    case 'bed_luxury_kit':
      px(ctx, 3, 5, 18, 14, '#e0b34c');
      px(ctx, 4, 6, 16, 4, '#f5eee0');
      px(ctx, 4, 10, 16, 8, '#8c2d5e');
      px(ctx, 4, 10, 16, 2, '#ffe58a');
      px(ctx, 10, 13, 4, 3, '#ffe58a');
      break;
    case 'table_kit':
      px(ctx, 3, 8, 18, 6, '#9c6b42');
      px(ctx, 4, 9, 16, 4, '#b88354');
      px(ctx, 5, 14, 3, 6, '#5c3b24');
      px(ctx, 16, 14, 3, 6, '#5c3b24');
      break;
    case 'chair_kit':
      px(ctx, 7, 5, 10, 6, '#8f5e39');
      px(ctx, 6, 11, 12, 5, '#734828');
      px(ctx, 7, 16, 2, 4, '#4f321e');
      px(ctx, 15, 16, 2, 4, '#4f321e');
      break;
    case 'bookshelf_kit':
      px(ctx, 5, 3, 14, 18, '#5c3b24');
      px(ctx, 6, 5, 12, 4, '#b8423c');
      px(ctx, 6, 10, 12, 4, '#3f7ea6');
      px(ctx, 6, 15, 12, 4, '#d9a441');
      break;
    case 'rug_kit':
      px(ctx, 3, 6, 18, 12, '#3d6f8a');
      px(ctx, 5, 8, 14, 8, '#e6c57a');
      px(ctx, 7, 10, 10, 4, '#5390ad');
      break;
    case 'decoration_kit':
      px(ctx, 8, 12, 8, 8, '#9c6844');
      px(ctx, 10, 7, 4, 5, '#4f9c4e');
      px(ctx, 8, 5, 4, 4, '#f26a7f');
      px(ctx, 12, 4, 4, 4, '#ffd859');
      break;
    case 'wedding_ring':
      drawOval(ctx, 12, 13, 6, 6, '#e0b34c');
      drawOval(ctx, 12, 13, 3.5, 3.5, '#3b2416');
      px(ctx, 10, 5, 4, 4, '#7bf0f2');
      px(ctx, 11, 6, 2, 2, '#ffffff');
      break;
    case 'dragon_scale':
      drawOval(ctx, 12, 13, 7, 7, '#a82a2a');
      drawOval(ctx, 12, 12, 5, 5, '#dc4838');
      px(ctx, 9, 8, 5, 2, '#ffae63');
      px(ctx, 10, 14, 4, 2, '#691818');
      break;
    case 'dragon_bone':
      px(ctx, 6, 10, 12, 4, '#e8e0cf');
      px(ctx, 7, 10, 10, 1, '#fff9eb');
      drawOval(ctx, 6, 9, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 6, 14, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 18, 9, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 18, 14, 2.5, 2.5, '#d6ccb8');
      break;
    case 'dragon_claw':
      px(ctx, 6, 16, 4, 4, '#5e4b40');
      px(ctx, 9, 12, 5, 5, '#f0e2c9');
      px(ctx, 13, 8, 4, 5, '#e8d0ab');
      px(ctx, 16, 5, 3, 4, '#fff6e3');
      break;
    case 'dragon_heart':
      drawOval(ctx, 12, 13, 7, 7, '#75101b');
      drawOval(ctx, 12, 12, 5, 5, '#d92938');
      drawOval(ctx, 11, 10, 2.5, 2.5, '#ff8e59');
      px(ctx, 10, 9, 2, 2, '#ffe89c');
      break;
    case 'dragon_blade':
      px(ctx, 16, 4, 3, 3, '#fff0c2');
      px(ctx, 13, 7, 4, 4, '#ff7733');
      px(ctx, 10, 10, 4, 4, '#d92e2e');
      px(ctx, 7, 13, 4, 4, '#8c1919');
      px(ctx, 6, 11, 8, 2, '#e0b34c');
      px(ctx, 5, 16, 3, 4, '#472816');
      break;
    case 'dragon_armor':
      px(ctx, 6, 6, 12, 13, '#8c1e22');
      px(ctx, 7, 7, 10, 11, '#c9382c');
      px(ctx, 5, 6, 3, 5, '#ff9d42');
      px(ctx, 16, 6, 3, 5, '#ff9d42');
      px(ctx, 9, 9, 6, 2, '#ffd066');
      px(ctx, 9, 13, 6, 2, '#5c1114');
      break;
    default:
      if (def.category === 'seeds' && def.cropId) {
        const crop = CROPS[def.cropId];
        px(ctx, 6, 5, 12, 14, '#e3cfa0');
        px(ctx, 7, 6, 10, 12, '#f5e6c4');
        drawOval(ctx, 12, 12, 4, 4, crop.color);
      } else if (def.cropId) {
        const crop = CROPS[def.cropId];
        drawOval(ctx, 12, 13, 6, 6, crop.color);
        px(ctx, 10, 10, 3, 3, crop.accentColor);
      }
      break;
  }
  return c;
}

export function createSpriteAtlas(): SpriteAtlas {
  const grassPal = ['#5c9c46', '#6eb04d', '#498238', '#83c456'];
  const meadowPal = ['#6ca848', '#80bd54', '#558c3c', '#98d462'];
  const forestPal = ['#3d733e', '#4d8746', '#2e5932', '#629c52'];

  const tiles: Record<number, HTMLCanvasElement[]> = {
    [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, grassPal, 100)),
    [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, meadowPal, 200)),
    [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, forestPal, 300)),
    [TileType.SAND]: [0, 1, 2].map((v) => drawTexturedTile('#e6cc93', '#eed8a8', '#d2b274', 3000 + v * 59)),
    [TileType.DIRT]: [0, 1, 2].map((v) => drawTexturedTile('#c79b65', '#d4ab77', '#ab7e4e', 4000 + v * 41)),
    [TileType.BRIDGE]: [drawBridgeTile()],
    [TileType.STONE_FLOOR]: [drawStoneFloorTile()],
    [TileType.MOUNTAIN]: [0, 1].map((v) => drawTexturedTile('#7a8082', '#959c9e', '#5d6366', 6000 + v * 37, 55)),
    [TileType.CAVE_FLOOR]: [0, 1].map((v) => drawTexturedTile('#3b3c45', '#4c4e59', '#2b2c33', 7000 + v * 29, 45)),
    [TileType.RUINS_FLOOR]: [0, 1].map((v) => drawRuinsTile(v)),
    [TileType.TILLED_SOIL]: [drawTilledTile(false)],
    [TileType.WATERED_SOIL]: [drawTilledTile(true)],
    [TileType.SNOW]: [0, 1, 2].map((v) => drawTexturedTile('#e4edf2', '#f7fbff', '#c2d3de', 8100 + v * 31, 38)),
    [TileType.DESERT_SAND]: [0, 1, 2].map((v) => drawTexturedTile('#dfb872', '#ebd091', '#c79b54', 8200 + v * 37, 46)),
    [TileType.SWAMP_MUD]: [0, 1, 2].map((v) => drawTexturedTile('#414f38', '#526342', '#2f3b28', 8300 + v * 41, 48)),
    [TileType.VOLCANIC_ROCK]: [0, 1].map((v) => drawTexturedTile('#3b3033', '#524044', '#261e20', 8400 + v * 43, 52)),
    [TileType.CRYSTAL_FLOOR]: [0, 1, 2].map((v) => drawTexturedTile('#3f546b', '#69b8d4', '#2a384a', 8500 + v * 47, 44)),
    [TileType.DARK_FLOOR]: [0, 1, 2].map((v) => drawTexturedTile('#2a2b38', '#3e3d54', '#1d1d26', 8600 + v * 53, 46)),
    [TileType.DRAGON_GROUND]: [0, 1].map((v) => drawTexturedTile('#4d2e29', '#733f32', '#331d19', 8700 + v * 59, 54)),
    [TileType.LAVA]: [0, 1].map((v) => drawTexturedTile('#e8561c', '#ffc936', '#a8220d', 8800 + v * 61, 56)),
  };

  const cropIds = Object.keys(CROPS) as CropId[];
  const crops = {} as Record<CropId, HTMLCanvasElement[]>;
  for (const cid of cropIds) {
    crops[cid] = [0, 1, 2, 3].map((s) => drawCropStage(cid, s));
  }

  const itemIds = Object.keys(ITEMS) as ItemId[];
  const items = {} as Record<ItemId, HTMLCanvasElement>;
  for (const id of itemIds) items[id] = drawItemIcon(id);

  return {
    tiles,
    waterFrames: [0, 1, 2, 3].map((f) => drawWaterFrame(f, false)),
    deepWaterFrames: [0, 1, 2, 3].map((f) => drawWaterFrame(f, true)),
    oakTree: [0, 1, 2].map((v) => drawOakTree(v)),
    pineTree: [0, 1].map((v) => drawPineTree(v)),
    rock: [0, 1].map((v) => drawRock(v, 'stone')),
    oreRock: [0, 1].map((v) => drawRock(v, 'crystal')),
    ironRock: [0, 1].map((v) => drawRock(v, 'iron')),
    coalRock: [0, 1].map((v) => drawRock(v, 'coal')),
    berryBushFull: drawBerryBush(true),
    berryBushEmpty: drawBerryBush(false),
    fiberTuft: [0, 1].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 8, 25, 16, 3, 'rgba(20, 38, 22, 0.25)');
      const mid = v === 0 ? '#4c9440' : '#58a346';
      for (const [bx, by, w, h] of [
        [9, 14, 3, 12],
        [13, 11, 3, 15],
        [18, 12, 3, 14],
        [22, 16, 2, 10],
      ]) {
        px(ctx, bx, by, w, h, '#2f6930');
        px(ctx, bx, by, w - 1, h - 2, mid);
        px(ctx, bx, by, 1, 3, '#87c959');
      }
      return c;
    }),
    wildflower: [0, 1, 2, 3].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      const col = ['#ffdf5c', '#f57ba2', '#82d1ff', '#ffffff'][v];
      px(ctx, 12, 16, 2, 9, '#397336');
      px(ctx, 18, 14, 2, 11, '#397336');
      px(ctx, 11, 14, 5, 3, col);
      px(ctx, 12, 13, 3, 5, col);
      px(ctx, 17, 12, 5, 3, col);
      px(ctx, 18, 11, 3, 5, col);
      px(ctx, 13, 15, 1, 1, '#e8951e');
      px(ctx, 19, 13, 1, 1, '#e8951e');
      return c;
    }),
    mushroom: [0, 1].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 14, 19, 4, 7, '#e8d9be');
      px(ctx, 10, 13, 12, 7, v === 0 ? '#d9483b' : '#b07b4d');
      if (v === 0) {
        px(ctx, 13, 15, 2, 2, '#fff5e0');
        px(ctx, 18, 16, 2, 2, '#fff5e0');
      }
      return c;
    }),
    log: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 3, 21, 26, 6, 'rgba(20, 34, 20, 0.34)');
      px(ctx, 3, 14, 26, 10, '#593920');
      px(ctx, 4, 15, 24, 7, '#7a502f');
      px(ctx, 24, 14, 5, 10, '#d9b17b');
      px(ctx, 9, 12, 6, 3, '#4e8a43');
      return c;
    })(),
    campfireFrames: [0, 1, 2].map((frame) => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 5, 14, 22, 14, '#3d3028');
      for (const [sx, sy] of [
        [6, 17],
        [10, 23],
        [18, 23],
        [22, 18],
        [19, 13],
        [9, 13],
      ]) {
        px(ctx, sx, sy, 5, 4, '#596166');
        px(ctx, sx, sy, 4, 2, '#909aa1');
      }
      px(ctx, 9, 18, 14, 3, '#694123');
      const sway = frame % 2 === 0 ? 0 : 1;
      px(ctx, 11, 12, 10, 9, '#d9531e');
      px(ctx, 12 + sway, 9, 8, 9, '#f58220');
      px(ctx, 13, 12, 6, 7, '#ffd24c');
      px(ctx, 14 + sway, 10, 3, 4, '#fff4b0');
      return c;
    }),
    campfireOut: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 5, 14, 22, 14, '#3d3028');
      for (const [sx, sy] of [[6, 17], [10, 23], [18, 23], [22, 18], [19, 13], [9, 13]]) {
        px(ctx, sx, sy, 5, 4, '#596166');
        px(ctx, sx, sy, 4, 2, '#808a91');
      }
      px(ctx, 9, 18, 14, 3, '#4d4845');
      px(ctx, 12, 17, 8, 3, '#6e6a67');
      return c;
    })(),
    bonfireFrames: [0, 1, 2].map((f) => drawBonfireFrame(f, true)),
    bonfireOut: drawBonfireFrame(0, false),
    torchFrames: [0, 1].map((f) => drawTorchFrame(f)),
    furnaceFrames: [0, 1].map((f) => drawFurnaceFrame(f)),
    shrine: (() => {
      const [c, ctx] = makeCanvas(44, 52);
      px(ctx, 6, 39, 32, 10, 'rgba(18, 32, 24, 0.36)');
      px(ctx, 8, 33, 28, 7, '#7e8c8f');
      px(ctx, 12, 10, 20, 25, '#465254');
      px(ctx, 13, 10, 18, 24, '#778587');
      px(ctx, 20, 14, 4, 12, '#4ee2e8');
      px(ctx, 21, 16, 2, 7, '#dbffff');
      return c;
    })(),
    signpost: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 14, 13, 4, 14, '#694022');
      px(ctx, 5, 7, 22, 11, '#52341c');
      px(ctx, 6, 8, 20, 9, '#9e6d3e');
      px(ctx, 8, 11, 12, 1, '#52341c');
      px(ctx, 8, 14, 16, 1, '#52341c');
      return c;
    })(),
    lilypad: [0, 1].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      drawOval(ctx, 16, 16, 7, 6, '#3e8c44');
      if (v === 1) px(ctx, 13, 12, 4, 4, '#f598b5');
      return c;
    }),
    reed: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 10, 10, 2, 18, '#387039');
      px(ctx, 16, 8, 2, 20, '#498c44');
      px(ctx, 10, 7, 2, 5, '#6b4528');
      return c;
    })(),
    treasureClosed: drawChest(true, false),
    treasureOpen: drawChest(true, true),
    chest: drawChest(false, false),
    workbench: drawWorkbench(),
    cookingStation: drawCookingStation(),
    woodenHouse: drawHouse(false),
    stoneHouse: drawHouse(true),
    woodenFence: drawFence(),
    woodenWall: drawWoodenWall(),
    stoneWall: drawStoneWall(),
    woodenGateClosed: drawGate(false, false),
    woodenGateOpen: drawGate(false, true),
    stoneGateClosed: drawGate(true, false),
    stoneGateOpen: drawGate(true, true),
    watchtower: drawWatchtower(),
    defensiveSpikes: drawDefensiveSpikes(),
    bench: drawBench(),
    lamp: drawLamp(),
    ruinPillar: drawRuinPillar(),
    crops,
    items,
  };
}

export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  kind: MonsterKind,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));
  const hop = Math.abs(Math.sin(phase)) * (kind === 'slime' ? 5 : 2.5);
  px(ctx, -9, -3, 18, 5, 'rgba(15, 22, 18, 0.35)');

  if (kind === 'slime') {
    const col = hurt ? '#ffffff' : '#3eb862';
    const hi = hurt ? '#ffffff' : '#9effbc';
    drawOval(ctx, 0, -9 - hop, 10, 8, '#1e5c31');
    drawOval(ctx, 0, -9 - hop, 9, 7, col);
    px(ctx, -5, -13 - hop, 4, 3, hi);
    px(ctx, -4, -9 - hop, 2, 2, '#1c2b20');
    px(ctx, 2, -9 - hop, 2, 2, '#1c2b20');
  } else if (kind === 'wild_boar') {
    const col = hurt ? '#ffffff' : '#784e38';
    px(ctx, -11, -13 - hop, 22, 10, '#301d14');
    px(ctx, -10, -12 - hop, 20, 8, col);
    px(ctx, -8, -4, 3, 4, '#42281c');
    px(ctx, 5, -4, 3, 4, '#42281c');
    px(ctx, 9, -9 - hop, 3, 2, '#f2ead3');
    px(ctx, 6, -11 - hop, 2, 2, '#1f120b');
  } else if (kind === 'forest_wolf') {
    const col = hurt ? '#ffffff' : '#57626e';
    px(ctx, -11, -14 - hop, 22, 10, '#272e36');
    px(ctx, -10, -13 - hop, 20, 8, col);
    px(ctx, -9, -18 - hop, 3, 5, col);
    px(ctx, -3, -18 - hop, 3, 5, col);
    px(ctx, -8, -5, 3, 5, '#3b434d');
    px(ctx, 5, -5, 3, 5, '#3b434d');
    px(ctx, -7, -11 - hop, 2, 2, '#ffe066');
    px(ctx, -1, -11 - hop, 2, 2, '#ffe066');
  } else if (kind === 'bear') {
    const col = hurt ? '#ffffff' : '#5e3c28';
    const hi = hurt ? '#ffffff' : '#8a5c40';
    px(ctx, -14, -20 - hop, 28, 15, '#2b180e');
    px(ctx, -13, -19 - hop, 26, 13, col);
    px(ctx, -11, -18 - hop, 10, 5, hi);
    px(ctx, -11, -24 - hop, 4, 5, col);
    px(ctx, 7, -24 - hop, 4, 5, col);
    px(ctx, -11, -6, 5, 6, '#382216');
    px(ctx, 6, -6, 5, 6, '#382216');
    px(ctx, -4, -14 - hop, 8, 5, '#b88e6e');
    px(ctx, -2, -13 - hop, 4, 2, '#24140c');
    px(ctx, -6, -17 - hop, 2, 2, '#1a0e08');
    px(ctx, 4, -17 - hop, 2, 2, '#1a0e08');
  } else if (kind === 'skeleton') {
    const col = hurt ? '#ffffff' : '#e6dfd0';
    px(ctx, -4, -10 - hop, 3, 8, col);
    px(ctx, 1, -10 - hop, 3, 8, col);
    px(ctx, -5, -20 - hop, 10, 10, '#36322b');
    px(ctx, -4, -19 - hop, 8, 8, col);
    px(ctx, -6, -30 - hop, 12, 11, col);
    px(ctx, -4, -26 - hop, 3, 3, '#1f1c18');
    px(ctx, 1, -26 - hop, 3, 3, '#1f1c18');
    px(ctx, 6, -24 - hop, 2, 16, '#8f9ba3'); // blade
  } else if (kind === 'ruin_guardian') {
    const col = hurt ? '#ffffff' : '#586e68';
    const hi = hurt ? '#ffffff' : '#7b9991';
    px(ctx, -18, -34 - hop, 36, 28, '#263330');
    px(ctx, -16, -32 - hop, 32, 24, col);
    px(ctx, -14, -30 - hop, 14, 10, hi);
    px(ctx, -12, -8, 8, 8, '#384743');
    px(ctx, 4, -8, 8, 8, '#384743');
    px(ctx, -22, -26 - hop, 6, 18, '#465954');
    px(ctx, 16, -26 - hop, 6, 18, '#465954');
    // Glowing core & ancient eyes
    drawOval(ctx, 0, -18 - hop, 5, 5, '#4ef5d4');
    px(ctx, -2, -20 - hop, 4, 4, '#e0fff9');
    px(ctx, -8, -28 - hop, 4, 3, '#4ef5d4');
    px(ctx, 4, -28 - hop, 4, 3, '#4ef5d4');
  } else {
    // forest_spirit
    const floatY = Math.sin(phase) * 4;
    const col = hurt ? '#ffffff' : '#53e6e8';
    drawOval(ctx, 0, -18 + floatY, 10, 12, 'rgba(60, 230, 235, 0.35)');
    drawOval(ctx, 0, -18 + floatY, 7, 9, col);
    px(ctx, -3, -21 + floatY, 2, 3, '#1b4752');
    px(ctx, 1, -21 + floatY, 2, 3, '#1b4752');
    px(ctx, -3, -24 + floatY, 6, 2, '#e3ffff');
  }
  ctx.restore();
}

export function drawStalkerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  phase: number,
  behavior: StalkerBehavior,
  hurt: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));
  const sway = Math.sin(phase * 2.2) * (behavior === 'telegraph' ? 4 : 2.5);
  const floatY = Math.sin(phase * 3.1) * 3;
  const col = hurt ? '#6b4d99' : '#08060d';
  const aura = behavior === 'telegraph' ? 'rgba(180, 45, 75, 0.42)' : 'rgba(20, 12, 35, 0.48)';

  // Eerie shadow puddle
  drawOval(ctx, 0, -2, 13, 5, aura);

  // Tall thin silhouette
  px(ctx, -4 + sway * 0.3, -22, 3, 20, col);
  px(ctx, 1 - sway * 0.3, -22, 3, 20, col);
  px(ctx, -5 + sway * 0.5, -52 + floatY, 10, 32, col);
  // Elongated arms
  const armDrop = behavior === 'telegraph' ? -10 : 6;
  px(ctx, -10 + sway * 0.7, -48 + floatY, 4, 28 + armDrop, col);
  px(ctx, 6 + sway * 0.7, -48 + floatY, 4, 28 + armDrop, col);
  // Narrow hunched head
  drawOval(ctx, sway * 0.8, -58 + floatY, 6, 8, col);

  // Faint glowing eyes (flare crimson/white on telegraph!)
  const eyeCol = behavior === 'telegraph' ? '#ff4a6b' : behavior === 'distracted' ? '#b88cff' : '#e0f0ff';
  px(ctx, -3 + sway * 0.8, -60 + floatY, 2, 2, eyeCol);
  px(ctx, 2 + sway * 0.8, -60 + floatY, 2, 2, eyeCol);

  if (behavior === 'telegraph') {
    ctx.strokeStyle = 'rgba(255, 74, 107, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -34, 20 + Math.sin(phase * 14) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBoatSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  dir: Direction,
  phase: number
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY + Math.sin(phase * 3) * 1.2));
  const ripple = Math.sin(phase * 5) * 2;
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18 + ripple, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (dir === 'left' || dir === 'right') {
    px(ctx, -18, -6, 36, 9, '#4a2b16');
    px(ctx, -16, -5, 32, 6, '#966136');
    px(ctx, -12, -4, 24, 3, '#c78f5c');
  } else {
    px(ctx, -12, -14, 24, 19, '#4a2b16');
    px(ctx, -10, -12, 20, 15, '#966136');
    px(ctx, -8, -8, 16, 4, '#c78f5c');
  }
  ctx.restore();
}

export function drawVillageBuilding(
  ctx: CanvasRenderingContext2D,
  type: VillageBuildingType,
  stage: number,
  cx: number,
  footY: number,
  isNight: boolean,
  hpRatio = 1
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));

  if (type === 'well') {
    px(ctx, -14, -10, 28, 12, '#6d7573');
    px(ctx, -11, -12, 22, 6, '#8f9996');
    px(ctx, -8, -10, 16, 4, '#2f7db3');
    px(ctx, -12, -26, 3, 16, '#5c3c20');
    px(ctx, 9, -26, 3, 16, '#5c3c20');
    px(ctx, -15, -30, 30, 6, '#8f4c34');
    ctx.restore();
    return;
  }

  // Stage 0: Foundation & stakes
  if (stage <= 0) {
    px(ctx, -20, -12, 40, 14, '#7d7569');
    px(ctx, -18, -10, 36, 10, '#9e927f');
    px(ctx, -20, -16, 3, 16, '#6e4522');
    px(ctx, 17, -16, 3, 16, '#6e4522');
    ctx.restore();
    return;
  }

  const roofCol =
    type === 'blacksmith_workshop' || type === 'blacksmith_house'
      ? '#4d5259'
      : type === 'guard_tower' || type === 'guard_house'
        ? '#5e6b73'
        : type === 'market'
          ? '#b8423c'
          : type === 'merchant_house'
            ? '#7a4b75'
            : type === 'community_hall'
              ? '#3d5c8c'
              : type === 'farmer_house'
                ? '#5c8c42'
                : type === 'stone_house'
                  ? '#68737d'
                  : '#9e4733';

  const wallCol =
    type === 'blacksmith_workshop' ||
    type === 'blacksmith_house' ||
    type === 'guard_tower' ||
    type === 'guard_house' ||
    type === 'stone_house'
      ? '#8c9491'
      : '#d9ba8f';
  const h = type === 'guard_tower' ? 46 : type === 'community_hall' ? 36 : 28;

  // Stage 1: Timber frame
  if (stage === 1) {
    px(ctx, -20, -10, 40, 12, '#7d7569');
    px(ctx, -19, -h, 3, h, '#6e4522');
    px(ctx, 16, -h, 3, h, '#6e4522');
    px(ctx, -19, -h, 38, 3, '#8c5a32');
    px(ctx, -19, -Math.round(h / 2), 38, 2, '#8c5a32');
    ctx.restore();
    return;
  }

  // Stage 2+: Walls + Door
  px(ctx, -20, -h, 40, h, '#2b1b12');
  px(ctx, -18, -h + 2, 36, h - 2, wallCol);
  px(ctx, -5, -14, 10, 14, '#59361d');
  px(ctx, 2, -8, 2, 2, '#e8c45f');

  // Windows (glowing warm yellow at night!)
  const winCol = isNight && stage >= 4 ? '#ffda66' : '#5e88a6';
  px(ctx, -14, -h + 10, 7, 7, '#382416');
  px(ctx, -13, -h + 11, 5, 5, winCol);
  px(ctx, 7, -h + 10, 7, 7, '#382416');
  px(ctx, 8, -h + 11, 5, 5, winCol);

  // Stage 3+: Roof
  if (stage === 3) {
    px(ctx, -22, -h - 8, 44, 9, '#7a5230');
    px(ctx, -16, -h - 14, 32, 7, adjustHex(roofCol, 0.9));
  } else {
    px(ctx, -24, -h - 7, 48, 9, adjustHex(roofCol, 0.78));
    px(ctx, -20, -h - 13, 40, 8, roofCol);
    px(ctx, -14, -h - 18, 28, 6, adjustHex(roofCol, 1.18));
    if (type === 'blacksmith_workshop' || type === 'blacksmith_house' || type === 'community_hall') {
      px(ctx, 10, -h - 24, 6, 12, '#4d5259');
    }
    if (type === 'guard_tower' || type === 'guard_house') {
      px(ctx, -2, -h - 26, 2, 10, '#5e3c20');
      px(ctx, 0, -h - 26, 10, 6, '#e04f48');
    }
    if (type === 'market') {
      px(ctx, -22, -h - 5, 11, 5, '#f2ead3');
      px(ctx, 0, -h - 5, 11, 5, '#f2ead3');
    }
  }

  // Damage cracks & dark scorch overlay when damaged during raids
  if (stage >= 4 && hpRatio < 0.85) {
    px(ctx, -12, -h + 18, 2, 6, '#2b1b12');
    px(ctx, -10, -h + 22, 3, 2, '#2b1b12');
    px(ctx, 9, -h + 16, 2, 7, '#2b1b12');
    if (hpRatio < 0.5) {
      px(ctx, -16, -h + 4, 5, 4, 'rgba(30,24,22,0.55)');
      px(ctx, 4, -h - 8, 6, 4, 'rgba(30,24,22,0.55)');
    }
    // Small HP bar above damaged building
    px(ctx, -16, -h - 25, 32, 4, '#241a14');
    px(ctx, -15, -h - 24, Math.max(1, Math.round(30 * Math.max(0, hpRatio))), 2, hpRatio < 0.4 ? '#e04f48' : '#f2c14e');
  }

  ctx.restore();
}

export function drawGuardianSprite(
  ctx: CanvasRenderingContext2D,
  g: VillageGuardian,
  animTime: number
): void {
  const x = Math.round(g.x);
  const y = Math.round(g.y);

  // Expanding AoE shockwave ring on slam!
  if (g.slamTimer > 0) {
    const pct = 1 - g.slamTimer / 0.55;
    ctx.save();
    ctx.strokeStyle = `rgba(94, 240, 224, ${0.85 * (1 - pct)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.slamX, g.slamY, 16 + pct * 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  const bob = Math.abs(Math.sin(animTime * 2.2)) * 2;
  const flash = g.hurtTimer > 0;

  // Shadow
  px(ctx, -15, -4, 30, 8, 'rgba(10,16,18,0.38)');
  // Heavy stone legs
  px(ctx, -10, -14, 8, 13, flash ? '#fff' : '#5e6664');
  px(ctx, 2, -14, 8, 13, flash ? '#fff' : '#525957');
  // Massive mossy stone torso
  px(ctx, -15, -36 - bob, 30, 24, flash ? '#fff' : '#6c7572');
  px(ctx, -13, -34 - bob, 26, 20, flash ? '#fff' : '#808a86');
  // Moss patches & glowing Dew Crystal chest core
  px(ctx, -13, -35 - bob, 8, 5, '#59945a');
  px(ctx, 6, -34 - bob, 7, 4, '#4c804e');
  px(ctx, -4, -27 - bob, 8, 8, '#1e4242');
  px(ctx, -3, -26 - bob, 6, 6, '#59f5d8');
  // Huge stone arms
  px(ctx, -21, -32 - bob, 7, 19, flash ? '#fff' : '#66706d');
  px(ctx, 14, -32 - bob, 7, 19, flash ? '#fff' : '#66706d');
  // Head & rune eyes
  px(ctx, -9, -46 - bob, 18, 12, flash ? '#fff' : '#7a8580');
  px(ctx, -5, -41 - bob, 3, 2, '#59f5d8');
  px(ctx, 2, -41 - bob, 3, 2, '#59f5d8');
  // HP bar if injured
  if (g.hp < g.maxHp) {
    px(ctx, -16, -54, 32, 4, '#1b1d20');
    px(ctx, -15, -53, Math.round(30 * (g.hp / g.maxHp)), 2, '#59f5d8');
  }
  ctx.restore();
}

export function drawChildSprite(
  ctx: CanvasRenderingContext2D,
  child: ChildState,
  animTime: number
): void {
  const x = Math.round(child.x);
  const y = Math.round(child.y);
  ctx.save();
  ctx.translate(x, y);

  if (child.stage === 'baby') {
    // Cozy wooden crib + swaddled baby
    px(ctx, -10, -10, 20, 14, '#5c3b24');
    px(ctx, -8, -8, 16, 10, '#f5eee0');
    px(ctx, -6, -6, 12, 6, child.appearance.shirtColor);
    drawOval(ctx, 0, -9, 3.5, 3, child.appearance.skin);
  } else {
    const scale = child.stage === 'toddler' ? 0.68 : 0.84;
    const hop = Math.abs(Math.sin(animTime * 4)) * 1.5;
    ctx.scale(scale, scale);
    px(ctx, -5, -2, 10, 3, 'rgba(0,0,0,0.22)');
    px(ctx, -4, -12 - hop, 8, 9, child.appearance.shirtColor);
    px(ctx, -3, -3 - hop, 2, 3, child.appearance.pantsColor);
    px(ctx, 1, -3 - hop, 2, 3, child.appearance.pantsColor);
    drawOval(ctx, 0, -17 - hop, 5, 5, child.appearance.skin);
    px(ctx, -5, -22 - hop, 10, 4, child.appearance.hairColor);
  }
  ctx.restore();

  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe999';
  ctx.fillText(child.name, x, y - (child.stage === 'baby' ? 16 : 22));
}

export function drawAnimalSprite(
  ctx: CanvasRenderingContext2D,
  kind: AnimalKind,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean,
  color: string
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));
  const hop = Math.abs(Math.sin(phase)) * (kind === 'rabbit' ? 4 : kind === 'bird' ? 2 : 1.5);
  const col = hurt ? '#ffffff' : color;
  if (kind === 'rabbit') {
    px(ctx, -5, -2, 10, 3, 'rgba(15, 22, 18, 0.25)');
    drawOval(ctx, 0, -5 - hop, 5, 4, col);
    px(ctx, -3, -11 - hop, 2, 4, col);
    px(ctx, 1, -11 - hop, 2, 4, col);
    px(ctx, 2, -6 - hop, 1, 1, '#261b16');
  } else if (kind === 'chicken') {
    px(ctx, -4, -2, 8, 3, 'rgba(15, 22, 18, 0.25)');
    drawOval(ctx, 0, -6 - hop, 5, 4, col);
    px(ctx, 3, -9 - hop, 2, 2, '#e63946');
    px(ctx, 5, -7 - hop, 2, 2, '#f4a261');
    px(ctx, -2, -3, 1, 3, '#d98a36');
    px(ctx, 1, -3, 1, 3, '#d98a36');
  } else if (kind === 'deer') {
    px(ctx, -9, -3, 18, 4, 'rgba(15, 22, 18, 0.28)');
    px(ctx, -8, -14 - hop, 16, 8, col);
    px(ctx, -7, -6, 2, 6, '#5c3c22');
    px(ctx, 5, -6, 2, 6, '#5c3c22');
    px(ctx, 5, -22 - hop, 5, 9, col);
    px(ctx, 7, -26 - hop, 4, 4, '#47301e');
    px(ctx, 10, -21 - hop, 1, 1, '#1c120b');
  } else {
    // bird
    const wing = Math.sin(phase * 3) * 3;
    px(ctx, -4, -14 - hop, 8, 3, col);
    px(ctx, -2, -16 - hop - wing, 4, 3, col);
  }
  ctx.restore();
}

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  appearance: PlayerAppearance,
  swingProgress: number,
  swingKind: 'axe' | 'pick' | 'hand' | 'sword' | 'hoe' | 'water' | 'fish',
  scale = 1,
  sitting = false,
  swimming = false,
  diving = false
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY) + (sitting ? 4 : swimming ? 7 : 0));
  ctx.scale(scale, scale);

  if (diving) {
    // Subtle underwater submerged ring & bubble puff
    ctx.strokeStyle = 'rgba(180, 235, 255, 0.72)';
    ctx.lineWidth = 1.5;
    const r = 10 + Math.sin(walkPhase * 12) * 3;
    ctx.beginPath();
    ctx.ellipse(0, -4, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.52;
  } else if (swimming) {
    ctx.strokeStyle = 'rgba(210, 244, 255, 0.62)';
    ctx.lineWidth = 1.3;
    const r = 11 + Math.sin(walkPhase * 10) * 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -6, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const skin = appearance.skin;
  const skinShade = adjustHex(skin, 0.85);
  const hair = appearance.hairColor;
  const hairHi = adjustHex(hair, 1.24);
  const hairDk = adjustHex(hair, 0.72);
  const shirt = appearance.shirtColor;
  const shirtShade = adjustHex(shirt, 0.78);
  const shirtHi = adjustHex(shirt, 1.18);
  const pants = appearance.pantsColor;
  const pantsShade = adjustHex(pants, 0.74);

  const step = moving ? Math.sin(walkPhase * 10) : 0;
  const bob = moving ? Math.round(Math.abs(Math.cos(walkPhase * 10)) * -1.8) : 0;
  const leftLegY = Math.round(step * 2.5);
  const rightLegY = Math.round(-step * 2.5);
  const leftArmY = Math.round(-step * 2);
  const rightArmY = Math.round(step * 2);

  if (!swimming && !diving) {
    ctx.fillStyle = 'rgba(18, 32, 18, 0.34)';
    ctx.fillRect(-9, -3, 18, 6);
  }

  const yOff = bob;
  const isSide = dir === 'left' || dir === 'right';
  if (dir === 'left') ctx.scale(-1, 1);

  if (!swimming && !diving) {
    if (!isSide) {
      px(ctx, -5, -10 + leftLegY, 4, 7, pants);
      px(ctx, -5, -4 + leftLegY, 4, 3, '#4a311f');
      px(ctx, 1, -10 + rightLegY, 4, 7, pantsShade);
      px(ctx, 1, -4 + rightLegY, 4, 3, '#382416');
    } else {
      px(ctx, -3, -10 + rightLegY, 5, 7, pantsShade);
      px(ctx, -3, -4 + rightLegY, 6, 3, '#382416');
      px(ctx, -2, -10 + leftLegY, 5, 7, pants);
      px(ctx, -2, -4 + leftLegY, 6, 3, '#4a311f');
    }
  }

  if (!isSide) {
    px(ctx, -6, -20 + yOff, 12, 11, '#261a14');
    px(ctx, -5, -19 + yOff, 10, 9, shirt);
    px(ctx, -5, -19 + yOff, 3, 8, shirtHi);
    px(ctx, 2, -19 + yOff, 3, 8, shirtShade);
    px(ctx, -5, -11 + yOff, 10, 2, '#5c3c24');
    px(ctx, -1, -11 + yOff, 2, 2, '#e3be5d');
    px(ctx, -8, -19 + yOff + leftArmY, 3, 7, shirtShade);
    px(ctx, -8, -13 + yOff + leftArmY, 3, 3, skin);
    px(ctx, 5, -19 + yOff + rightArmY, 3, 7, shirt);
    px(ctx, 5, -13 + yOff + rightArmY, 3, 3, skin);
  } else {
    px(ctx, -5, -20 + yOff, 10, 11, '#261a14');
    px(ctx, -4, -19 + yOff, 8, 9, shirt);
    px(ctx, -4, -19 + yOff, 3, 8, shirtHi);
    px(ctx, -4, -11 + yOff, 8, 2, '#5c3c24');
    px(ctx, -1, -19 + yOff + leftArmY, 4, 7, shirtShade);
    px(ctx, 0, -13 + yOff + leftArmY, 3, 3, skin);
  }

  px(ctx, -7, -34 + yOff, 14, 15, '#2b1b12');
  px(ctx, -6, -33 + yOff, 12, 13, skin);
  px(ctx, -6, -22 + yOff, 12, 2, skinShade);

  if (dir === 'down') {
    px(ctx, -4, -27 + yOff, 2, 3, '#2b1e16');
    px(ctx, 2, -27 + yOff, 2, 3, '#2b1e16');
    px(ctx, -4, -27 + yOff, 1, 1, '#ffffff');
    px(ctx, 2, -27 + yOff, 1, 1, '#ffffff');
    px(ctx, -5, -24 + yOff, 2, 1, 'rgba(220, 105, 105, 0.45)');
    px(ctx, 3, -24 + yOff, 2, 1, 'rgba(220, 105, 105, 0.45)');
  } else if (isSide) {
    px(ctx, 2, -27 + yOff, 2, 3, '#2b1e16');
    px(ctx, 3, -27 + yOff, 1, 1, '#ffffff');
  }

  px(ctx, -7, -35 + yOff, 14, 6, hair);
  px(ctx, -6, -36 + yOff, 12, 2, hairHi);
  if (dir === 'up') {
    px(ctx, -7, -33 + yOff, 14, 11, hair);
    px(ctx, -6, -24 + yOff, 12, 3, hairDk);
    if (appearance.hairStyle === 'long') px(ctx, -7, -23 + yOff, 14, 7, hair);
  } else if (dir === 'down') {
    px(ctx, -7, -31 + yOff, 2, 6, hair);
    px(ctx, 5, -31 + yOff, 2, 6, hair);
    if (appearance.hairStyle === 'bob') {
      px(ctx, -8, -28 + yOff, 3, 7, hair);
      px(ctx, 5, -28 + yOff, 3, 7, hair);
    } else if (appearance.hairStyle === 'long') {
      px(ctx, -8, -29 + yOff, 3, 14, hair);
      px(ctx, 5, -29 + yOff, 3, 14, hair);
    } else if (appearance.hairStyle === 'spiky') {
      px(ctx, -6, -38 + yOff, 3, 3, hairHi);
      px(ctx, -1, -39 + yOff, 3, 4, hair);
      px(ctx, 4, -37 + yOff, 3, 2, hairHi);
    }
  } else {
    px(ctx, -7, -33 + yOff, 7, 10, hair);
    if (appearance.hairStyle === 'long') px(ctx, -8, -25 + yOff, 6, 10, hair);
    else if (appearance.hairStyle === 'spiky') px(ctx, -5, -38 + yOff, 4, 3, hairHi);
  }

  if (swingProgress > 0 && swingKind !== 'hand') {
    const t = 1 - swingProgress;
    const angle = -1.25 + t * 2.4;
    ctx.save();
    ctx.translate(isSide ? 4 : dir === 'down' ? 4 : -2, -16 + yOff);
    ctx.rotate(angle);
    if (swingKind === 'sword') {
      px(ctx, 0, -2, 6, 3, '#5e3c20');
      px(ctx, 5, -5, 2, 9, '#e3be5d');
      px(ctx, 7, -2, 16, 4, '#d9eef2');
      px(ctx, 19, -1, 4, 2, '#ffffff');
    } else if (swingKind === 'water') {
      px(ctx, 2, -4, 9, 8, '#5e88b0');
      px(ctx, 11, -1, 4, 2, '#9ed9ff');
    } else if (swingKind === 'fish') {
      px(ctx, 0, -1, 20, 2, '#7d5230');
    } else {
      px(ctx, 0, -2, 13, 3, '#7d5230');
      if (swingKind === 'axe') {
        px(ctx, 10, -6, 6, 8, '#c2ccd1');
        px(ctx, 13, -7, 3, 10, '#eef5f7');
      } else if (swingKind === 'hoe') {
        px(ctx, 11, -5, 3, 9, '#b8c4c9');
      } else {
        px(ctx, 11, -7, 3, 13, '#b8c4c9');
        px(ctx, 13, -5, 2, 9, '#eef5f7');
      }
    }
    ctx.restore();
  }

  ctx.restore();
}
