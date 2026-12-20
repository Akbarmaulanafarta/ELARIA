import { TILE_SIZE, VILLAGE_BUILDING_DEFS } from './constants';
import {
  type BedQuality,
  type ChildState,
  type FurnitureKind,
  type HouseInterior,
  type InteriorFurniture,
  type ItemId,
  type PlayerAppearance,
  type PlayerHouseType,
  type PlayerState,
  type VillageBuilding,
  type Villager,
} from './types';
import { drawChildSprite, drawPlayerSprite } from './sprites';

export const FURNITURE_ITEM_TO_KIND: Partial<Record<ItemId, FurnitureKind>> = {
  bed_simple_kit: 'bed_simple',
  bed_comfortable_kit: 'bed_comfortable',
  bed_luxury_kit: 'bed_luxury',
  table_kit: 'table',
  chair_kit: 'chair',
  bookshelf_kit: 'bookshelf',
  rug_kit: 'rug',
  decoration_kit: 'decoration',
  chest_kit: 'chest',
  workbench_kit: 'workbench',
  cooking_kit: 'cooking_station',
};

export function isBedKind(kind: FurnitureKind): boolean {
  return kind === 'bed_simple' || kind === 'bed_comfortable' || kind === 'bed_luxury';
}

export function getBedQuality(kind: FurnitureKind): BedQuality {
  if (kind === 'bed_luxury') return 'luxury';
  if (kind === 'bed_comfortable') return 'comfortable';
  return 'simple';
}

export function getBedRecovery(quality: BedQuality): {
  label: string;
  hpPct: number;
  staminaPct: number;
  hungerBonus: number;
} {
  if (quality === 'luxury') {
    return { label: 'Luxury Bed', hpPct: 100, staminaPct: 100, hungerBonus: 18 };
  }
  if (quality === 'comfortable') {
    return { label: 'Comfortable Bed', hpPct: 90, staminaPct: 90, hungerBonus: 8 };
  }
  return { label: 'Simple Bed', hpPct: 75, staminaPct: 75, hungerBonus: 0 };
}

export function isFurnitureSolid(kind: FurnitureKind): boolean {
  return kind !== 'rug';
}

export function getDoorTile(interior: HouseInterior): { tx: number; ty: number } {
  return {
    tx: Math.floor(interior.roomW / 2),
    ty: interior.roomH - 1,
  };
}

export function getFurnitureLabel(kind: FurnitureKind): string {
  switch (kind) {
    case 'bed_simple':
      return 'Simple Bed';
    case 'bed_comfortable':
      return 'Comfortable Bed';
    case 'bed_luxury':
      return 'Luxury Bed';
    case 'table':
      return 'Oak Table';
    case 'chair':
      return 'Wooden Chair';
    case 'chest':
      return 'Storage Chest';
    case 'bookshelf':
      return 'Bookshelf';
    case 'fireplace':
      return 'Fireplace';
    case 'decoration':
      return 'Flower Vase';
    case 'rug':
      return 'Woven Rug';
    case 'workbench':
      return 'Workbench';
    case 'cooking_station':
      return 'Cooking Station';
  }
}

export function isEnterableVillageBuilding(type: VillageBuilding['type']): boolean {
  return type !== 'well' && type !== 'market' && type !== 'storage' && type !== 'guard_tower';
}

export function createVillageInterior(
  building: VillageBuilding,
  owner: Villager | null
): HouseInterior {
  const id = `village_b_${building.id}`;
  const roomW = building.type === 'community_hall' ? 13 : 11;
  const roomH = building.type === 'community_hall' ? 9 : 8;
  const defLabel = VILLAGE_BUILDING_DEFS[building.type].label;
  const name = owner ? `${owner.name}'s ${defLabel}` : defLabel;
  const chestId = `vchest_${building.id}`;

  const isStone =
    building.type === 'stone_house' ||
    building.type === 'blacksmith_house' ||
    building.type === 'blacksmith_workshop' ||
    building.type === 'guard_house';

  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_fp`, kind: 'fireplace', tx: Math.floor(roomW / 2), ty: 1, ownedByVillage: true },
    { id: `${id}_bed`, kind: building.type === 'merchant_house' ? 'bed_comfortable' : 'bed_simple', tx: 2, ty: 2, ownedByVillage: true },
    { id: `${id}_chest`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: true, chestId },
    { id: `${id}_tbl`, kind: 'table', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_ch1`, kind: 'chair', tx: Math.floor(roomW / 2) - 1, ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_ch2`, kind: 'chair', tx: Math.floor(roomW / 2) + 1, ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_bs`, kind: 'bookshelf', tx: 1, ty: 1, ownedByVillage: true },
    { id: `${id}_dec`, kind: 'decoration', tx: roomW - 3, ty: 1, ownedByVillage: true },
  ];

  if (building.type === 'blacksmith_workshop' || building.type === 'blacksmith_house') {
    furniture.push({ id: `${id}_wb`, kind: 'workbench', tx: 2, ty: roomH - 3, ownedByVillage: true });
  } else if (building.type === 'farmer_house' || building.type === 'small_house' || building.type === 'community_hall') {
    furniture.push({ id: `${id}_ck`, kind: 'cooking_station', tx: roomW - 2, ty: roomH - 3, ownedByVillage: true });
  }
  if (building.type === 'merchant_house' || building.type === 'community_hall') {
    furniture.push({ id: `${id}_bs2`, kind: 'bookshelf', tx: roomW - 2, ty: 1, ownedByVillage: true });
  }

  return {
    id,
    name,
    ownerType: 'village',
    ownerId: owner?.id ?? null,
    buildingId: building.id,
    houseType: building.type,
    outdoorTx: building.tx,
    outdoorTy: building.ty,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: isStone ? '#8a857f' : '#a87d52',
    wallTint: isStone ? '#676468' : '#7b5539',
  };
}

export function createPlayerHouseInterior(
  id: string,
  houseType: PlayerHouseType,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const isLarge = houseType === 'stone_house' || houseType === 'large_house' || houseType === 'farmhouse';
  const roomW = isLarge ? 13 : 11;
  const roomH = isLarge ? 9 : 8;
  const isStone = houseType === 'stone_house';
  const chestId = `pchest_${id}`;
  const label =
    houseType === 'stone_house'
      ? 'My Stone House'
      : houseType === 'large_house'
        ? 'My Large House'
        : houseType === 'farmhouse'
          ? 'My Farmhouse'
          : 'My Wooden House';

  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_fp`, kind: 'fireplace', tx: Math.floor(roomW / 2), ty: 1, ownedByVillage: false },
    { id: `${id}_bed`, kind: isLarge ? 'bed_comfortable' : 'bed_simple', tx: 2, ty: 2, ownedByVillage: false },
    { id: `${id}_chest`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: false, chestId },
    { id: `${id}_tbl`, kind: 'table', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_ch1`, kind: 'chair', tx: Math.floor(roomW / 2) - 1, ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_dec`, kind: 'decoration', tx: roomW - 3, ty: 1, ownedByVillage: false },
  ];

  return {
    id,
    name: label,
    ownerType: 'player',
    ownerId: 'player',
    houseType,
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: isLarge ? 2 : 1,
    furniture,
    floorTint: isStone ? '#8c8a86' : '#b28454',
    wallTint: isStone ? '#666770' : '#855c3c',
  };
}

export function expandPlayerInterior(interior: HouseInterior): boolean {
  if (interior.ownerType !== 'player' || interior.level >= 3) return false;
  interior.level += 1;
  interior.roomW = Math.min(15, interior.roomW + 2);
  interior.roomH = Math.min(11, interior.roomH + 1);
  // Shift fireplace to stay centered on north wall
  const fp = interior.furniture.find((f) => f.kind === 'fireplace');
  if (fp) fp.tx = Math.floor(interior.roomW / 2);
  return true;
}

export function findInteriorOrigin(
  canvasW: number,
  canvasH: number,
  interior: HouseInterior
): { ox: number; oy: number; scale: number } {
  const roomPxW = interior.roomW * TILE_SIZE;
  const roomPxH = interior.roomH * TILE_SIZE;
  const scale = Math.max(1.2, Math.min(2.2, Math.min((canvasW * 0.88) / roomPxW, (canvasH * 0.78) / roomPxH)));
  const ox = Math.floor((canvasW - roomPxW * scale) / 2);
  const oy = Math.floor((canvasH - roomPxH * scale) / 2);
  return { ox, oy, scale };
}

function drawFurniturePiece(
  ctx: CanvasRenderingContext2D,
  f: InteriorFurniture,
  animTime: number,
  isNight: boolean,
  alpha = 1
): void {
  const x = f.tx * TILE_SIZE;
  const y = f.ty * TILE_SIZE;
  ctx.save();
  ctx.globalAlpha = alpha;

  switch (f.kind) {
    case 'rug': {
      ctx.fillStyle = f.ownedByVillage ? '#7d4448' : '#3d6f8a';
      ctx.fillRect(x - 16, y - 10, TILE_SIZE * 2, TILE_SIZE * 1.65);
      ctx.strokeStyle = '#e6c57a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 12, y - 6, TILE_SIZE * 2 - 8, TILE_SIZE * 1.65 - 8);
      ctx.fillStyle = f.ownedByVillage ? '#a85a5e' : '#5390ad';
      ctx.fillRect(x - 4, y + 2, TILE_SIZE * 2 - 24, TILE_SIZE * 1.65 - 24);
      break;
    }
    case 'bed_simple':
    case 'bed_comfortable':
    case 'bed_luxury': {
      const quilt =
        f.kind === 'bed_luxury' ? '#8c2d5e' : f.kind === 'bed_comfortable' ? '#3d6fa8' : '#8a5d42';
      const trim =
        f.kind === 'bed_luxury' ? '#f5cf6e' : f.kind === 'bed_comfortable' ? '#9fd0ff' : '#c99b6a';
      // Frame
      ctx.fillStyle = '#4a2f1d';
      ctx.fillRect(x + 2, y + 2, 28, 30);
      ctx.fillStyle = f.kind === 'bed_luxury' ? '#e8bf5a' : '#7a5032';
      ctx.fillRect(x + 3, y + 1, 26, 6);
      // Pillow
      ctx.fillStyle = '#f5eee0';
      ctx.fillRect(x + 5, y + 6, 22, 8);
      ctx.fillStyle = '#ded4be';
      ctx.fillRect(x + 5, y + 12, 22, 2);
      // Blanket
      ctx.fillStyle = quilt;
      ctx.fillRect(x + 4, y + 14, 24, 15);
      ctx.fillStyle = trim;
      ctx.fillRect(x + 4, y + 14, 24, 3);
      if (f.kind === 'bed_luxury') {
        ctx.fillStyle = '#ffe58a';
        ctx.fillRect(x + 14, y + 20, 4, 4);
      }
      break;
    }
    case 'table': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 2, y + 22, 28, 6);
      ctx.fillStyle = '#5c3b24';
      ctx.fillRect(x + 4, y + 16, 4, 12);
      ctx.fillRect(x + 24, y + 16, 4, 12);
      ctx.fillStyle = '#9c6b42';
      ctx.fillRect(x + 1, y + 6, 30, 14);
      ctx.fillStyle = '#b88354';
      ctx.fillRect(x + 3, y + 8, 26, 9);
      break;
    }
    case 'chair': {
      ctx.fillStyle = '#4f321e';
      ctx.fillRect(x + 9, y + 6, 14, 10);
      ctx.fillStyle = '#8f5e39';
      ctx.fillRect(x + 10, y + 7, 12, 7);
      ctx.fillStyle = '#734828';
      ctx.fillRect(x + 8, y + 16, 16, 7);
      ctx.fillStyle = '#4f321e';
      ctx.fillRect(x + 9, y + 23, 3, 5);
      ctx.fillRect(x + 20, y + 23, 3, 5);
      break;
    }
    case 'chest': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 4, y + 23, 24, 6);
      ctx.fillStyle = f.ownedByVillage ? '#5e3c2c' : '#734a26';
      ctx.fillRect(x + 4, y + 10, 24, 16);
      ctx.fillStyle = f.ownedByVillage ? '#916044' : '#a8703b';
      ctx.fillRect(x + 5, y + 11, 22, 6);
      ctx.fillStyle = f.ownedByVillage ? '#d9a441' : '#e0b34c';
      ctx.fillRect(x + 4, y + 16, 24, 2);
      ctx.fillRect(x + 14, y + 15, 4, 5);
      break;
    }
    case 'bookshelf': {
      ctx.fillStyle = '#4f331f';
      ctx.fillRect(x + 2, y - 6, 28, 34);
      ctx.fillStyle = '#734c2f';
      ctx.fillRect(x + 4, y - 4, 24, 30);
      const bookCols = ['#b8423c', '#3f7ea6', '#5e964b', '#d9a441', '#7a4b75'];
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = '#3d2515';
        ctx.fillRect(x + 5, y - 1 + row * 9, 22, 7);
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = bookCols[(row * 2 + b) % bookCols.length];
          ctx.fillRect(x + 6 + b * 4, y - 1 + row * 9, 3, 6 + (b % 2));
        }
      }
      break;
    }
    case 'fireplace': {
      ctx.fillStyle = '#575352';
      ctx.fillRect(x - 2, y - 10, 36, 34);
      ctx.fillStyle = '#736f6c';
      ctx.fillRect(x, y - 8, 32, 8);
      ctx.fillStyle = '#241b1a';
      ctx.fillRect(x + 6, y + 4, 20, 18);
      const flick = Math.sin(animTime * 9) * 2;
      ctx.fillStyle = '#e8612c';
      ctx.fillRect(x + 9, y + 10 - flick * 0.4, 14, 11 + flick * 0.4);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(x + 12, y + 13, 8, 8);
      if (alpha >= 0.99) {
        const g = ctx.createRadialGradient(x + 16, y + 16, 4, x + 16, y + 16, isNight ? 110 : 75);
        g.addColorStop(0, 'rgba(255,175,75,0.28)');
        g.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, isNight ? 110 : 75, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'decoration': {
      ctx.fillStyle = '#6d472c';
      ctx.fillRect(x + 10, y + 14, 12, 12);
      ctx.fillStyle = '#9c6844';
      ctx.fillRect(x + 9, y + 12, 14, 3);
      ctx.fillStyle = '#4f9c4e';
      ctx.fillRect(x + 13, y + 6, 2, 7);
      ctx.fillRect(x + 17, y + 5, 2, 8);
      ctx.fillStyle = '#f26a7f';
      ctx.fillRect(x + 11, y + 3, 5, 5);
      ctx.fillStyle = '#ffd859';
      ctx.fillRect(x + 16, y + 2, 5, 5);
      break;
    }
    case 'workbench': {
      ctx.fillStyle = '#5c3b22';
      ctx.fillRect(x + 2, y + 8, 28, 18);
      ctx.fillStyle = '#a87544';
      ctx.fillRect(x + 2, y + 6, 28, 8);
      ctx.fillStyle = '#8b939c';
      ctx.fillRect(x + 6, y + 8, 8, 3);
      ctx.fillStyle = '#d9b56a';
      ctx.fillRect(x + 18, y + 8, 7, 4);
      break;
    }
    case 'cooking_station': {
      ctx.fillStyle = '#4d4847';
      ctx.fillRect(x + 2, y + 8, 28, 19);
      ctx.fillStyle = '#736c69';
      ctx.fillRect(x + 3, y + 6, 26, 7);
      ctx.fillStyle = '#241c1b';
      ctx.fillRect(x + 8, y + 8, 16, 6);
      ctx.fillStyle = '#f27d2e';
      ctx.fillRect(x + 10, y + 10, 12, 3);
      break;
    }
  }
  ctx.restore();
}

export function renderHouseInterior(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  interior: HouseInterior,
  player: PlayerState,
  spouse: Villager | null,
  children: ChildState[],
  animTime: number,
  isNight: boolean,
  selectedTile: { tx: number; ty: number; valid: boolean; previewKind?: FurnitureKind } | null,
  doorHighlight: boolean,
  sleepFade: number
): void {
  // Deep cozy outer backdrop
  ctx.fillStyle = '#181312';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const { ox, oy, scale } = findInteriorOrigin(canvasW, canvasH, interior);
  const roomWpx = interior.roomW * TILE_SIZE;
  const roomHpx = interior.roomH * TILE_SIZE;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Outer wall border shadow
  ctx.fillStyle = '#0d0908';
  ctx.fillRect(-10, -10, roomWpx + 20, roomHpx + 20);

  // Floor tiles
  for (let ty = 1; ty < interior.roomH; ty++) {
    for (let tx = 0; tx < interior.roomW; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const isEdge = tx === 0 || tx === interior.roomW - 1 || ty === interior.roomH - 1;
      if (isEdge && !(ty === interior.roomH - 1 && tx === Math.floor(interior.roomW / 2))) {
        ctx.fillStyle = interior.wallTint;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
      } else {
        const alt = (tx + ty) % 2 === 0;
        ctx.fillStyle = interior.floorTint;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = alt ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(px, py + 15, TILE_SIZE, 1);
        ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      }
    }
  }

  // North Wall + Windows
  ctx.fillStyle = interior.wallTint;
  ctx.fillRect(0, 0, roomWpx, TILE_SIZE + 4);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, TILE_SIZE, roomWpx, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, roomWpx, 4);

  // Two glowing windows on north wall
  const winXs = [2.5 * TILE_SIZE, (interior.roomW - 3.5) * TILE_SIZE];
  for (const wx of winXs) {
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(wx, 6, 30, 22);
    ctx.fillStyle = isNight ? '#1b2747' : '#8ed2f2';
    ctx.fillRect(wx + 3, 9, 24, 16);
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(wx + 14, 9, 2, 16);
    ctx.fillRect(wx + 3, 16, 24, 2);
    if (isNight) {
      ctx.fillStyle = '#ffe999';
      ctx.fillRect(wx + 20, 12, 2, 2);
    }
  }

  // Exit doorway & mat
  const door = getDoorTile(interior);
  const dx = door.tx * TILE_SIZE;
  const dy = door.ty * TILE_SIZE;
  ctx.fillStyle = doorHighlight ? '#8f5e32' : '#5e3d24';
  ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = doorHighlight ? '#f5cf6e' : '#a84f3f';
  ctx.fillRect(dx + 4, dy + 6, TILE_SIZE - 8, 16);
  ctx.fillStyle = '#f2e8cf';
  ctx.fillRect(dx + 12, dy + 24, 8, 3);
  ctx.fillRect(dx + 14, dy + 27, 4, 2);

  // Rugs rendered first under everything
  for (const f of interior.furniture) {
    if (f.kind === 'rug') drawFurniturePiece(ctx, f, animTime, isNight);
  }

  // Tile selection highlight + furniture ghost preview
  if (selectedTile) {
    const sx = selectedTile.tx * TILE_SIZE;
    const sy = selectedTile.ty * TILE_SIZE;
    ctx.strokeStyle = selectedTile.valid ? '#73f079' : '#f25a5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    if (selectedTile.previewKind) {
      drawFurniturePiece(
        ctx,
        {
          id: 'ghost',
          kind: selectedTile.previewKind,
          tx: selectedTile.tx,
          ty: selectedTile.ty,
          ownedByVillage: false,
        },
        animTime,
        isNight,
        0.58
      );
    }
  }

  // Sortable drawables: furniture, player, spouse, children
  const drawables: { y: number; draw: () => void }[] = [];

  for (const f of interior.furniture) {
    if (f.kind === 'rug') continue;
    drawables.push({
      y: f.ty * TILE_SIZE + (f.kind === 'fireplace' ? 8 : 20),
      draw: () => drawFurniturePiece(ctx, f, animTime, isNight),
    });
  }

  if (spouse) {
    drawables.push({
      y: spouse.y,
      draw: () => {
        drawPlayerSprite(
          ctx,
          spouse.x,
          spouse.y,
          spouse.dir,
          spouse.animTime,
          false,
          spouse.appearance,
          0,
          'hand',
          1,
          false
        );
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd1dc';
        ctx.fillText(`♥ ${spouse.name}`, spouse.x, spouse.y - 30);
      },
    });
  }

  for (const c of children) {
    drawables.push({
      y: c.y,
      draw: () => drawChildSprite(ctx, c, animTime),
    });
  }

  drawables.push({
    y: player.y,
    draw: () =>
      drawPlayerSprite(
        ctx,
        player.x,
        player.y,
        player.dir,
        player.animTime,
        player.moving,
        player.appearance,
        player.swingTimer > 0 ? player.swingTimer / player.swingDuration : 0,
        player.swingKind,
        1,
        player.sitting
      ),
  });

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Gentle night interior dimming
  if (isNight) {
    ctx.fillStyle = 'rgba(18, 22, 48, 0.22)';
    ctx.fillRect(0, 0, roomWpx, roomHpx);
  }

  ctx.restore();

  // Sleep transition fade
  if (sleepFade > 0) {
    ctx.fillStyle = `rgba(10, 12, 22, ${Math.min(1, sleepFade)})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
}

export function makeDefaultChildAppearance(
  p1: PlayerAppearance,
  p2: PlayerAppearance,
  seed: number
): PlayerAppearance {
  return {
    skin: seed % 2 === 0 ? p1.skin : p2.skin,
    hairStyle: seed % 2 === 0 ? 'bob' : 'short',
    hairColor: seed % 2 === 0 ? p2.hairColor : p1.hairColor,
    shirtColor: seed % 2 === 0 ? '#e6788e' : '#57a8d9',
    pantsColor: p1.pantsColor,
  };
}
