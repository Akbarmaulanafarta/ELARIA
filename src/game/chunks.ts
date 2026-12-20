import { TILE_SIZE } from './constants';
import type { SpriteAtlas } from './sprites';
import { TileType, type WorldData, type WorldObject } from './types';

export const CHUNK_TILES = 16;
const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
const MAX_CACHED_CANVASES = 64; // Strict VRAM cap for huge 384x384+ worlds on Android

interface TerrainChunk {
  cx: number;
  cy: number;
  key: number;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  dirty: boolean;
  hasWater: boolean;
  lastUsed: number;
  objects: WorldObject[];
  lights: WorldObject[];
}

const LIGHT_TYPES = new Set<WorldObject['type']>([
  'campfire',
  'large_bonfire',
  'torch',
  'furnace',
  'lamp',
  'wooden_house',
  'stone_house',
  'shrine',
]);

/**
 * Spatial chunk manager with LRU-evicted offscreen terrain canvases.
 * Supports massive worlds (384x384+, 576+ chunks) while keeping at most
 * MAX_CACHED_CANVASES allocated in RAM/VRAM for smooth low-spec Android FPS.
 */
export class ChunkManager {
  private chunksX: number;
  private chunksY: number;
  private chunks: TerrainChunk[];
  private cachedKeys: number[] = [];
  private useTick = 0;
  public lightMask: HTMLCanvasElement;
  private world: WorldData;
  private atlas: SpriteAtlas;

  constructor(world: WorldData, atlas: SpriteAtlas) {
    this.world = world;
    this.atlas = atlas;
    this.chunksX = Math.ceil(world.width / CHUNK_TILES);
    this.chunksY = Math.ceil(world.height / CHUNK_TILES);
    this.chunks = [];
    this.initChunks();

    this.lightMask = document.createElement('canvas');
    this.lightMask.width = 128;
    this.lightMask.height = 128;
    const lctx = this.lightMask.getContext('2d')!;
    const grad = lctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.56)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.fillRect(0, 0, 128, 128);

    this.rebuildObjectBuckets();
  }

  private initChunks(): void {
    this.chunksX = Math.ceil(this.world.width / CHUNK_TILES);
    this.chunksY = Math.ceil(this.world.height / CHUNK_TILES);
    this.cachedKeys = [];
    this.chunks = new Array(this.chunksX * this.chunksY);
    for (let cy = 0; cy < this.chunksY; cy++) {
      for (let cx = 0; cx < this.chunksX; cx++) {
        const key = cy * this.chunksX + cx;
        this.chunks[key] = {
          cx,
          cy,
          key,
          canvas: null,
          ctx: null,
          dirty: true,
          hasWater: false,
          lastUsed: 0,
          objects: [],
          lights: [],
        };
      }
    }
  }

  public resetWorld(world: WorldData): void {
    const newCx = Math.ceil(world.width / CHUNK_TILES);
    const newCy = Math.ceil(world.height / CHUNK_TILES);
    this.world = world;
    if (newCx !== this.chunksX || newCy !== this.chunksY) {
      this.initChunks();
    } else {
      for (const c of this.chunks) {
        c.dirty = true;
        c.hasWater = false;
        c.objects.length = 0;
        c.lights.length = 0;
      }
    }
    this.rebuildObjectBuckets();
  }

  private chunkIndexForTile(tx: number, ty: number): number {
    const cx = Math.max(0, Math.min(this.chunksX - 1, Math.floor(tx / CHUNK_TILES)));
    const cy = Math.max(0, Math.min(this.chunksY - 1, Math.floor(ty / CHUNK_TILES)));
    return cy * this.chunksX + cx;
  }

  public markTileDirty(tx: number, ty: number): void {
    const c = this.chunks[this.chunkIndexForTile(tx, ty)];
    if (c) c.dirty = true;
  }

  public markChunkDirty(cx: number, cy: number): void {
    if (cx < 0 || cy < 0 || cx >= this.chunksX || cy >= this.chunksY) return;
    const c = this.chunks[cy * this.chunksX + cx];
    if (c) c.dirty = true;
  }

  public rebuildObjectBuckets(): void {
    for (const c of this.chunks) {
      c.objects.length = 0;
      c.lights.length = 0;
    }
    for (const obj of this.world.objects) {
      this.addObject(obj);
    }
  }

  public addObject(obj: WorldObject): void {
    const c = this.chunks[this.chunkIndexForTile(obj.tx, obj.ty)];
    if (!c) return;
    c.objects.push(obj);
    if (LIGHT_TYPES.has(obj.type)) c.lights.push(obj);
  }

  public removeObject(obj: WorldObject): void {
    const c = this.chunks[this.chunkIndexForTile(obj.tx, obj.ty)];
    if (!c) return;
    const idx = c.objects.indexOf(obj);
    if (idx !== -1) c.objects.splice(idx, 1);
    const lidx = c.lights.indexOf(obj);
    if (lidx !== -1) c.lights.splice(lidx, 1);
  }

  private ensureChunkCanvas(c: TerrainChunk): CanvasRenderingContext2D {
    if (c.canvas && c.ctx) return c.ctx;
    if (this.cachedKeys.length >= MAX_CACHED_CANVASES) {
      // Reuse oldest canvas buffer (zero GC pressure!)
      let oldestIdx = 0;
      let oldestTick = Infinity;
      for (let i = 0; i < this.cachedKeys.length; i++) {
        const cand = this.chunks[this.cachedKeys[i]];
        if (cand && cand.lastUsed < oldestTick) {
          oldestTick = cand.lastUsed;
          oldestIdx = i;
        }
      }
      const victim = this.chunks[this.cachedKeys[oldestIdx]];
      if (victim && victim.canvas && victim.ctx) {
        c.canvas = victim.canvas;
        c.ctx = victim.ctx;
        victim.canvas = null;
        victim.ctx = null;
        victim.dirty = true;
        this.cachedKeys[oldestIdx] = c.key;
        return c.ctx;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = CHUNK_PX;
    canvas.height = CHUNK_PX;
    const ctx = canvas.getContext('2d')!;
    c.canvas = canvas;
    c.ctx = ctx;
    this.cachedKeys.push(c.key);
    return ctx;
  }

  private bakeChunk(c: TerrainChunk): void {
    const ctx = this.ensureChunkCanvas(c);
    ctx.imageSmoothingEnabled = false;
    const startTx = c.cx * CHUNK_TILES;
    const startTy = c.cy * CHUNK_TILES;
    let hasWater = false;

    for (let ly = 0; ly < CHUNK_TILES; ly++) {
      const ty = startTy + ly;
      if (ty >= this.world.height) break;
      const row = ty * this.world.width;
      for (let lx = 0; lx < CHUNK_TILES; lx++) {
        const tx = startTx + lx;
        if (tx >= this.world.width) break;
        const idx = row + tx;
        const tile = this.world.tiles[idx];
        const variant = Math.abs(Math.floor(this.world.tileVariants[idx] || 0));
        const pxX = lx * TILE_SIZE;
        const pxY = ly * TILE_SIZE;
        if (tile === TileType.WATER) {
          hasWater = true;
          ctx.drawImage(this.atlas.waterFrames[0], pxX, pxY);
        } else if (tile === TileType.DEEP_WATER) {
          hasWater = true;
          ctx.drawImage(this.atlas.deepWaterFrames[0], pxX, pxY);
        } else {
          const variants = this.atlas.tiles[tile] ?? this.atlas.tiles[TileType.GRASS];
          ctx.drawImage(variants[variant % variants.length], pxX, pxY);
        }
      }
    }

    c.hasWater = hasWater;
    c.dirty = false;
  }

  public drawVisibleTerrain(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    viewWWorld: number,
    viewHWorld: number,
    waterFrame: number,
    lowFx: boolean
  ): void {
    const minCx = Math.max(0, Math.floor(camX / CHUNK_PX));
    const maxCx = Math.min(this.chunksX - 1, Math.floor((camX + viewWWorld) / CHUNK_PX));
    const minCy = Math.max(0, Math.floor(camY / CHUNK_PX));
    const maxCy = Math.min(this.chunksY - 1, Math.floor((camY + viewHWorld) / CHUNK_PX));
    this.useTick++;

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const c = this.chunks[cy * this.chunksX + cx];
        c.lastUsed = this.useTick;
        if (c.dirty || !c.canvas) this.bakeChunk(c);
        if (c.canvas) {
          ctx.drawImage(c.canvas, cx * CHUNK_PX, cy * CHUNK_PX);
        }

        // Animate visible water tiles only when frame != 0 (and skip shimmer overhead if lowFx is enabled)
        if (c.hasWater && waterFrame !== 0 && !lowFx) {
          const startTx = Math.max(cx * CHUNK_TILES, Math.floor(camX / TILE_SIZE));
          const endTx = Math.min((cx + 1) * CHUNK_TILES - 1, Math.ceil((camX + viewWWorld) / TILE_SIZE));
          const startTy = Math.max(cy * CHUNK_TILES, Math.floor(camY / TILE_SIZE));
          const endTy = Math.min((cy + 1) * CHUNK_TILES - 1, Math.ceil((camY + viewHWorld) / TILE_SIZE));
          const wf = this.atlas.waterFrames[waterFrame];
          const dwf = this.atlas.deepWaterFrames[waterFrame];
          for (let ty = startTy; ty <= endTy; ty++) {
            const row = ty * this.world.width;
            const py = ty * TILE_SIZE;
            for (let tx = startTx; tx <= endTx; tx++) {
              const t = this.world.tiles[row + tx];
              if (t === TileType.WATER) ctx.drawImage(wf, tx * TILE_SIZE, py);
              else if (t === TileType.DEEP_WATER) ctx.drawImage(dwf, tx * TILE_SIZE, py);
            }
          }
        }
      }
    }
  }

  public forEachVisibleObject(
    startTx: number,
    endTx: number,
    startTy: number,
    endTy: number,
    cb: (obj: WorldObject) => void
  ): void {
    const minCx = Math.max(0, Math.floor(startTx / CHUNK_TILES));
    const maxCx = Math.min(this.chunksX - 1, Math.floor(endTx / CHUNK_TILES));
    const minCy = Math.max(0, Math.floor(startTy / CHUNK_TILES));
    const maxCy = Math.min(this.chunksY - 1, Math.floor(endTy / CHUNK_TILES));

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = this.chunks[cy * this.chunksX + cx].objects;
        for (let i = 0; i < list.length; i++) {
          const obj = list[i];
          if (obj.tx >= startTx && obj.tx <= endTx && obj.ty >= startTy && obj.ty <= endTy) {
            cb(obj);
          }
        }
      }
    }
  }

  public forEachNearbyLight(wx: number, wy: number, radiusPx: number, cb: (obj: WorldObject) => void): void {
    const minCx = Math.max(0, Math.floor((wx - radiusPx) / CHUNK_PX));
    const maxCx = Math.min(this.chunksX - 1, Math.floor((wx + radiusPx) / CHUNK_PX));
    const minCy = Math.max(0, Math.floor((wy - radiusPx) / CHUNK_PX));
    const maxCy = Math.min(this.chunksY - 1, Math.floor((wy + radiusPx) / CHUNK_PX));

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = this.chunks[cy * this.chunksX + cx].lights;
        for (let i = 0; i < list.length; i++) {
          cb(list[i]);
        }
      }
    }
  }
}
