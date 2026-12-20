import { sound } from './audio';
import { ChunkManager } from './chunks';
import {
  aabbOverlap,
  getObjectCollider,
  getObjectInteractRadius,
  getPlayerCollider,
  getShortActionLabel,
  getTargetPriorityTier,
} from './collision';
import {
  ACHIEVEMENTS,
  BONFIRE_MAX_FUEL,
  BONFIRE_SAFE_RADIUS_TILES,
  CAMPFIRE_MAX_FUEL,
  CAMPFIRE_SAFE_RADIUS_TILES,
  CHEST_SIZE,
  CROPS,
  DAYS_PER_SEASON,
  DEFAULT_APPEARANCE,
  GAME_MINUTES_PER_SECOND,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  ITEMS,
  LEGACY_SAVE_KEYS,
  MONSTER_DEFS,
  NIGHT_TIME_MULTIPLIER,
  QUESTS,
  RECIPES,
  SAVE_STORAGE_KEY,
  SEASONS,
  TILE_SIZE,
  formatGameTime,
  getDayPhase,
  isNightHour,
  xpForLevel,
} from './constants';
import {
  createSpriteAtlas,
  drawAnimalSprite,
  drawBoatSprite,
  drawMonsterSprite,
  drawPlayerSprite,
  drawStalkerSprite,
  drawVillageBuilding,
  drawGuardianSprite,
  type SpriteAtlas,
} from './sprites';
import {
  FURNITURE_ITEM_TO_KIND,
  createPlayerHouseInterior,
  createVillageInterior,
  expandPlayerInterior,
  findInteriorOrigin,
  getBedQuality,
  getBedRecovery,
  getDoorTile,
  getFurnitureLabel,
  isBedKind,
  isEnterableVillageBuilding,
  isFurnitureSolid,
  makeDefaultChildAppearance,
  renderHouseInterior,
} from './interior';
import {
  TileType,
  type AchievementProgress,
  type ActivityBar,
  type Animal,
  type CivilizationState,
  type Critter,
  type DemolishPromptState,
  type DroppedItem,
  type EquipmentState,
  type FamilyState,
  type FarmPlot,
  type FloatingText,
  type FurnitureKind,
  type GameMode,
  type GameStage,
  type GovernancePolicies,
  type HouseInterior,
  type HudSnapshot,
  type InteractionMode,
  type InventorySlot,
  type ItemId,
  type JournalState,
  type MapMarker,
  type MapSettings,
  type Monster,
  type MonsterKind,
  type MovingBuildingState,
  type NpcState,
  type ObjectType,
  type OfficialRole,
  type Particle,
  type PlayerAppearance,
  type PlayerState,
  type QuestProgress,
  type RewardBanner,
  type SaveDataV3,
  type SaveDataV4,
  type Season,
  type SelectedTileInfo,
  type SkillId,
  type SkillsState,
  type StalkerState,
  type StationType,
  type TargetInfo,
  type VillageBuilding,
  type VillageGuardian,
  type Villager,
  type VillageState,
  type WeatherType,
  type WorldData,
  type WorldObject,
} from './types';
import {
  KINGDOM_STAGE_ORDER,
  KINGDOM_STAGE_REQUIREMENTS,
  addContribution,
  adjustSettlementDiplomacy,
  advanceCivilizationDay,
  createEmptyPlayerKingdom,
  createInitialCivilization,
  normalizeCivilizationState,
  pushWorldEvent,
  setKingdomPolicyValue,
} from './civilization';
import {
  advanceVillageDay,
  createInitialVillage,
  donateToGuardianProject,
  donateToVillage,
  getDynamicPrice,
  normalizeVillageState,
  repairVillageBuilding,
  updateVillageSimulation,
} from './village';
import {
  biomeAt,
  createStarterNpc,
  generateWorld,
  isWaterTile,
  placeWorldObject,
  removeWorldObject,
  spawnAnimals,
  spawnCritters,
  spawnInitialMonsters,
} from './worldGen';

export type ModalTab = 'inventory' | 'crafting' | 'status' | 'quests' | 'map' | 'journal' | 'shop' | 'chest' | 'customize' | 'village' | 'none';

const MAX_PARTICLES = 180;
const MAX_FLOATING_TEXTS = 40;
const MAX_DROPS = 90;
const DROP_DESPAWN_SEC = 180;
const MANAGED_BUILDINGS = new Set<ObjectType>([
  'workbench',
  'furnace',
  'cooking_station',
  'campfire',
  'large_bonfire',
  'torch',
  'chest',
  'wooden_house',
  'stone_house',
  'wooden_fence',
  'wooden_wall',
  'stone_wall',
  'wooden_gate',
  'stone_gate',
  'watchtower',
  'defensive_spikes',
  'bench',
  'lamp',
]);

interface RenderEntry {
  sortY: number;
  kind: 'obj' | 'canopy' | 'npc' | 'villager' | 'building' | 'monster' | 'animal' | 'player' | 'drop' | 'stalker';
  ref: unknown;
}

function emptySkills(): SkillsState {
  return {
    farming: { level: 1, xp: 0 },
    mining: { level: 1, xp: 0 },
    woodcutting: { level: 1, xp: 0 },
    fishing: { level: 1, xp: 0 },
    combat: { level: 1, xp: 0 },
    crafting: { level: 1, xp: 0 },
  };
}

function emptyEquipment(): EquipmentState {
  return {
    weapon: null,
    axe: null,
    pickaxe: null,
    hoe: null,
    watering_can: null,
    fishing_rod: null,
    armor: null,
  };
}

function emptyJournal(): JournalState {
  return {
    items: [],
    crops: [],
    monsters: [],
    biomes: ['meadow'],
    fishCaught: 0,
    totalHarvested: 0,
    totalCrafted: 0,
    totalSlain: 0,
    nightsSurvived: 0,
    divesCompleted: 0,
    bossesDefeated: 0,
    stalkerSurvived: 0,
    donatedMaterials: 0,
    tradesCompleted: 0,
  };
}

function initialQuests(): Record<string, QuestProgress> {
  const q: Record<string, QuestProgress> = {};
  for (const def of QUESTS) q[def.id] = { progress: 0, claimed: false };
  return q;
}

function initialAchievements(): Record<string, AchievementProgress> {
  const a: Record<string, AchievementProgress> = {};
  for (const def of ACHIEVEMENTS) a[def.id] = { unlocked: false };
  return a;
}

export class ElariaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  public atlas: SpriteAtlas;
  private chunks: ChunkManager;
  private renderQueue: RenderEntry[] = [];
  private renderQueueLen = 0;

  private world: WorldData;
  private objectById = new Map<number, WorldObject>();
  private farmPlots = new Map<string, FarmPlot>();
  private chests = new Map<string, (InventorySlot | null)[]>();
  private openChestId: string | null = null;
  private openChestIsVillage = false;
  private activeCraftingStation: StationType | null = null;
  private craftInFlight = false;
  private interiors = new Map<string, HouseInterior>();
  private activeInteriorId: string | null = null;
  private outdoorPos: { x: number; y: number } | null = null;
  private sleepPrompt: HudSnapshot['sleepPrompt'] = null;
  private crimeAlertTimer = 0;
  private invFullNoticeCooldown = 0;
  private interactionMode: InteractionMode = 'normal';
  private movingBuilding: MovingBuildingState | null = null;
  private demolishPrompt: DemolishPromptState | null = null;
  private family: FamilyState = {
    spouseId: null,
    spouseIds: [],
    marriedDay: null,
    familyProgress: 0,
    children: [],
    pendingChildName: false,
  };
  private npc: NpcState;
  private npcDialogue: { name: string; text: string } | null = null;
  private village: VillageState;
  private civilization: CivilizationState;
  private activeVillagerId: string | null = null;
  private minimapCacheCanvas: HTMLCanvasElement;
  private minimapDirty = true;
  private discoveredChunks = new Set<string>();
  private mapSettings: MapSettings = {
    detail: 'medium',
    showVillages: true,
    showPlayer: true,
    showDiscovered: false,
  };
  private spouseScheduleAccum = 0;

  private player: PlayerState;
  private critters: Critter[] = [];
  private animals: Animal[] = [];
  private monsters: Monster[] = [];
  private stalker: StalkerState | null = null;
  private stalkerCheckTimer = 14;
  private drops: DroppedItem[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextDropId = 1;
  private nextMonsterId = 1000;

  private inventory: (InventorySlot | null)[] = new Array(INVENTORY_SIZE).fill(null);
  private equipment: EquipmentState = emptyEquipment();
  private skills: SkillsState = emptySkills();
  private quests: Record<string, QuestProgress> = initialQuests();
  private achievements: Record<string, AchievementProgress> = initialAchievements();
  private journal: JournalState = emptyJournal();
  private markers: MapMarker[] = [];
  private selectedSlot = 0;

  private mode: GameMode = 'TITLE';
  private day = 1;
  private season: Season = 'Spring';
  private weather: WeatherType = 'clear';
  private weatherTimer = 95;
  private lightningFlash = 0;
  private fireCrackleTimer = 0;
  private minute = 420; // 7:00 AM
  private timeSpeed = 1;
  private lowFx = false;
  private debugColliders = false;
  private preSitPos: { x: number; y: number } | null = null;
  private sittingBenchPos: { x: number; y: number; objectId: number; tx: number; ty: number } | null = null;
  private lastWasNight = false;
  private timeAccum = 0;
  private worldAnimTime = 0;
  private monsterSpawnTimer = 14;
  private shakeTimer = 0;
  private shakeStrength = 0;

  private camX = 0;
  private camY = 0;
  private viewWidth = 1;
  private viewHeight = 1;
  private basePixelScale = 2;
  private pixelScale = 2;

  private keys = new Set<string>();
  private touchVec = { x: 0, y: 0 };
  private touchSprint = false;
  private modalOpen = false;

  private selectedTile: { tx: number; ty: number } | null = null;
  private currentTarget: TargetInfo | null = null;
  private toast: { id: number; text: string; timer: number } | null = null;
  private banner: (RewardBanner & { timer: number }) | null = null;
  private toastSeq = 1;
  private bannerSeq = 1;
  private sleepFade = 0;
  private sleepCallback: (() => void) | null = null;
  private activityBar: ActivityBar | null = null;

  private removedObjectKeys = new Set<string>();
  private addedObjectMap = new Map<
    string,
    { type: ObjectType; tx: number; ty: number; variant: number; chestId?: string; hp?: number; isOpen?: boolean; fuel?: number }
  >();
  private modifiedTileMap = new Map<string, TileType>();
  private depletedBushMap = new Map<string, number>();
  private openedChests = new Set<string>();

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;
  private autoSaveAccum = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onOpenModal?: (modal: ModalTab) => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundBlur: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onOpenModal?: (modal: ModalTab) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.minimapCacheCanvas = document.createElement('canvas');
    this.atlas = createSpriteAtlas();
    this.onHudUpdate = onHudUpdate;
    this.onOpenModal = onOpenModal;

    const initialSeed = Math.floor(Math.random() * 899999) + 100000;
    this.world = generateWorld(initialSeed);
    this.village = createInitialVillage(this.world);
    this.civilization = createInitialCivilization(this.world.width, this.world.height);
    this.ensureVillageInteriors();
    this.rebuildObjectIndex();
    this.chunks = new ChunkManager(this.world, this.atlas);
    this.critters = spawnCritters(this.world);
    this.animals = spawnAnimals(this.world);
    this.monsters = spawnInitialMonsters(this.world);
    this.npc = createStarterNpc(this.world);
    this.player = this.createInitialPlayer(this.world.spawnX, this.world.spawnY, { ...DEFAULT_APPEARANCE });
    this.seedStarterGear();
    this.centerCameraImmediate();

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundResize = this.resize.bind(this);
    this.boundBlur = () => this.keys.clear();

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('blur', this.boundBlur);

    this.resize();
    this.emitHud();
  }

  private rebuildObjectIndex(): void {
    this.objectById.clear();
    for (const obj of this.world.objects) this.objectById.set(obj.id, obj);
  }

  private createInitialPlayer(x: number, y: number, appearance: PlayerAppearance): PlayerState {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      dir: 'down',
      moving: false,
      sprinting: false,
      sitting: false,
      lookoutActive: false,
      isSwimming: false,
      inShallowWater: false,
      isDiving: false,
      diveTimer: 0,
      oxygen: 100,
      maxOxygen: 100,
      inBoat: false,
      hasBoat: false,
      animTime: 0,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      hunger: 100,
      maxHunger: 100,
      thirst: 100,
      maxThirst: 100,
      coins: 60,
      waterCanCharges: 12,
      maxWaterCanCharges: 12,
      swingTimer: 0,
      swingDuration: 0.23,
      swingKind: 'axe',
      interactCooldown: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      dodgeDirX: 0,
      dodgeDirY: 1,
      invulnTimer: 0,
      fishingTimer: 0,
      fishingTarget: null,
      exhaustedNoticeTimer: 0,
      footstepTimer: 0,
      appearance,
    };
  }

  private seedStarterGear(): void {
    this.inventory = new Array(INVENTORY_SIZE).fill(null);
    this.equipment = {
      axe: { item: 'wooden_axe', count: 1, durability: ITEMS.wooden_axe.maxDurability },
      pickaxe: { item: 'wooden_pickaxe', count: 1, durability: ITEMS.wooden_pickaxe.maxDurability },
      hoe: { item: 'wooden_hoe', count: 1, durability: ITEMS.wooden_hoe.maxDurability },
      watering_can: { item: 'watering_can', count: 1, durability: 999 },
      fishing_rod: { item: 'fishing_rod', count: 1, durability: ITEMS.fishing_rod.maxDurability },
      weapon: { item: 'wooden_sword', count: 1, durability: ITEMS.wooden_sword.maxDurability },
      armor: null,
    };
    this.skills = emptySkills();
    this.quests = initialQuests();
    this.achievements = initialAchievements();
    this.journal = emptyJournal();
    this.addItem('berry', 5, false);
    this.addItem('carrot_seed', 4, false);
    this.addItem('wheat_seed', 4, false);
    this.addItem('stone_path', 4, false);
    this.addItem('wood', 4, false);
    this.recordJournalItem('wooden_axe');
    this.recordJournalItem('wooden_pickaxe');
    this.recordJournalItem('wooden_hoe');
    this.recordJournalItem('watering_can');
    this.recordJournalItem('fishing_rod');
    this.recordJournalItem('wooden_sword');
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.max(0, Math.min(rawDt, 0.05));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('blur', this.boundBlur);
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = w;
    this.viewHeight = h;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    // Quarter-resolution light buffer for smooth low-spec Android FPS
    this.lightCanvas.width = Math.max(1, Math.floor(w / 4));
    this.lightCanvas.height = Math.max(1, Math.floor(h / 4));

    if (w < 520) this.basePixelScale = 1.6;
    else if (w < 900) this.basePixelScale = 1.9;
    else if (w < 1300) this.basePixelScale = 2.15;
    else this.basePixelScale = 2.35;
    this.pixelScale = this.player?.lookoutActive ? this.basePixelScale * 0.6 : this.basePixelScale;
  }

  public hasSave(): boolean {
    try {
      if (localStorage.getItem(SAVE_STORAGE_KEY) !== null) return true;
      return LEGACY_SAVE_KEYS.some((k) => localStorage.getItem(k) !== null);
    } catch {
      return false;
    }
  }

  public startNewGame(customSeed?: number): void {
    sound.unlock();
    sound.playClick();
    const seed = customSeed ?? Math.floor(Math.random() * 899999) + 100000;
    const savedAppearance = { ...this.player.appearance };
    this.removedObjectKeys.clear();
    this.addedObjectMap.clear();
    this.modifiedTileMap.clear();
    this.depletedBushMap.clear();
    this.openedChests.clear();
    this.farmPlots.clear();
    this.chests.clear();
    this.openChestId = null;
    this.openChestIsVillage = false;
    this.activeCraftingStation = null;
    this.interiors.clear();
    this.activeInteriorId = null;
    this.outdoorPos = null;
    this.sleepPrompt = null;
    this.crimeAlertTimer = 0;
    this.interactionMode = 'normal';
    this.movingBuilding = null;
    this.demolishPrompt = null;
    this.invFullNoticeCooldown = 0;
    this.family = { spouseId: null, spouseIds: [], marriedDay: null, familyProgress: 0, children: [], pendingChildName: false };
    this.drops = [];
    this.particles = [];
    this.floatingTexts = [];

    this.world = generateWorld(seed);
    this.minimapDirty = true;
    this.discoveredChunks.clear();
    this.village = createInitialVillage(this.world);
    this.civilization = createInitialCivilization(this.world.width, this.world.height);
    this.ensureVillageInteriors();
    this.rebuildObjectIndex();
    this.chunks.resetWorld(this.world);
    this.critters = spawnCritters(this.world);
    this.animals = spawnAnimals(this.world);
    this.monsters = spawnInitialMonsters(this.world);
    this.stalker = null;
    this.npc = createStarterNpc(this.world);
    this.player = this.createInitialPlayer(this.world.spawnX, this.world.spawnY, savedAppearance);
    this.day = 1;
    this.season = 'Spring';
    this.weather = 'clear';
    this.weatherTimer = 95;
    this.minute = 420;
    this.lastWasNight = false;
    this.achievements = initialAchievements();
    this.quests = initialQuests();
    this.journal = emptyJournal();
    this.markers = [];
    this.selectedTile = null;
    this.activeVillagerId = null;
    this.selectedSlot = 0;
    this.pixelScale = this.basePixelScale;
    this.seedStarterGear();
    this.centerCameraImmediate();
    this.mode = 'PLAYING';
    this.showToast('Welcome to Elaria! Village lies east — prepare before night falls.');
    this.saveGame();
    this.emitHud();
  }

  public continueGame(): boolean {
    sound.unlock();
    try {
      let raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_SAVE_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (!raw) return false;
      const data = JSON.parse(raw) as Partial<SaveDataV4 | SaveDataV3>;
      if (!data || typeof data.seed !== 'number') return false;

      this.world = generateWorld(data.seed);
      const v4 = data as Partial<SaveDataV4>;
      this.village = v4.village && Array.isArray(v4.village.villagers) ? v4.village : createInitialVillage(this.world);
      normalizeVillageState(this.village);
      this.interiors = new Map();
      if (v4.interiors) {
        for (const [k, intr] of Object.entries(v4.interiors)) {
          this.interiors.set(k, intr);
        }
      }
      this.family = v4.family
        ? {
            ...v4.family,
            spouseIds: Array.isArray(v4.family.spouseIds)
              ? v4.family.spouseIds
              : v4.family.spouseId
                ? [v4.family.spouseId]
                : [],
            children: Array.isArray(v4.family.children) ? v4.family.children : [],
          }
        : { spouseId: null, spouseIds: [], marriedDay: null, familyProgress: 0, children: [], pendingChildName: false };
      this.civilization = normalizeCivilizationState(
        v4.civilization,
        this.world.width,
        this.world.height,
        this.village.reputation
      );
      this.minimapDirty = true;
      this.discoveredChunks = new Set(Array.isArray(v4.discoveredChunks) ? v4.discoveredChunks : []);
      if (v4.mapSettings) this.mapSettings = { ...this.mapSettings, ...v4.mapSettings };
      this.activeInteriorId = v4.activeInteriorId && this.interiors.has(v4.activeInteriorId) ? v4.activeInteriorId : null;
      this.outdoorPos = v4.outdoorPos ?? null;
      this.sleepPrompt = null;
      this.activeCraftingStation = null;
      this.crimeAlertTimer = 0;
      this.interactionMode = 'normal';
      this.movingBuilding = null;
      this.demolishPrompt = null;
      this.invFullNoticeCooldown = 0;
      this.ensureVillageInteriors();
      this.rebuildObjectIndex();
      this.chunks.resetWorld(this.world);
      this.removedObjectKeys = new Set(data.removedObjectKeys ?? []);
      this.addedObjectMap = new Map();
      this.modifiedTileMap = new Map();
      this.depletedBushMap = new Map();
      this.openedChests = new Set(data.openedChests ?? []);
      this.farmPlots = new Map();
      this.chests = new Map();
      this.markers = Array.isArray(data.markers) ? [...data.markers] : [];
      this.selectedTile = null;

      for (const mt of data.modifiedTiles ?? []) {
        const idx = mt.ty * this.world.width + mt.tx;
        if (idx >= 0 && idx < this.world.tiles.length) {
          this.world.tiles[idx] = mt.tile;
          this.modifiedTileMap.set(`${mt.tx},${mt.ty}`, mt.tile);
        }
      }
      for (const key of this.removedObjectKeys) {
        const [tx, ty] = key.split(',').map(Number);
        const objId = this.world.objectGrid[ty * this.world.width + tx];
        if (objId !== -1) {
          removeWorldObject(this.world, objId);
          this.objectById.delete(objId);
        }
      }
      for (const ao of data.addedObjects ?? []) {
        const obj = placeWorldObject(this.world, ao.type, ao.tx, ao.ty, ao.variant, undefined, ao.chestId);
        if (obj) {
          if (ao.hp !== undefined) obj.hp = ao.hp;
          if (ao.isOpen !== undefined) {
            obj.isOpen = ao.isOpen;
            if (obj.type === 'wooden_gate' || obj.type === 'stone_gate') obj.solid = !ao.isOpen;
          }
          if (ao.fuel !== undefined) obj.fuel = ao.fuel;
          this.objectById.set(obj.id, obj);
        }
        this.addedObjectMap.set(`${ao.tx},${ao.ty}`, ao);
      }
      for (const cf of data.campfireFuels ?? []) {
        const objId = this.world.objectGrid[cf.ty * this.world.width + cf.tx];
        const obj = this.objectById.get(objId);
        if (obj && (obj.type === 'campfire' || obj.type === 'large_bonfire')) obj.fuel = cf.fuel;
      }
      for (const db of data.depletedBushes ?? []) {
        const objId = this.world.objectGrid[db.ty * this.world.width + db.tx];
        const obj = this.objectById.get(objId);
        if (obj && (obj.type === 'berry_bush' || obj.type === 'oak_tree') && (data.day ?? 1) < db.regrowDay) {
          obj.hasFruit = false;
          obj.regrowDay = db.regrowDay;
          this.depletedBushMap.set(`${db.tx},${db.ty}`, db.regrowDay);
        }
      }
      for (const key of this.openedChests) {
        const [tx, ty] = key.split(',').map(Number);
        const objId = this.world.objectGrid[ty * this.world.width + tx];
        const obj = this.objectById.get(objId);
        if (obj && obj.type === 'treasure_chest') obj.opened = true;
      }
      for (const fp of data.farmPlots ?? []) {
        this.farmPlots.set(`${fp.tx},${fp.ty}`, fp);
        const idx = fp.ty * this.world.width + fp.tx;
        this.world.tiles[idx] = fp.watered ? TileType.WATERED_SOIL : TileType.TILLED_SOIL;
        this.chunks.markTileDirty(fp.tx, fp.ty);
      }
      if (data.chests) {
        for (const [cid, slots] of Object.entries(data.chests)) {
          this.chests.set(cid, Array.isArray(slots) ? slots.slice(0, CHEST_SIZE) : new Array(CHEST_SIZE).fill(null));
        }
      }

      this.critters = spawnCritters(this.world);
      this.animals = spawnAnimals(this.world);
      this.monsters = spawnInitialMonsters(this.world);
      this.npc = createStarterNpc(this.world);
      this.player = this.createInitialPlayer(
        data.playerX ?? this.world.spawnX,
        data.playerY ?? this.world.spawnY,
        data.appearance ?? { ...DEFAULT_APPEARANCE }
      );
      this.player.hp = Math.max(10, Math.min(100, data.hp ?? 100));
      this.player.stamina = Math.max(0, Math.min(100, data.stamina ?? 100));
      this.player.hunger = Math.max(0, Math.min(100, data.hunger ?? 100));
      this.player.thirst = Math.max(0, Math.min(100, data.thirst ?? 100));
      this.player.coins = data.coins ?? 60;
      this.player.waterCanCharges = data.waterCanCharges ?? 12;

      this.day = data.day ?? 1;
      this.season = data.season ?? 'Spring';
      this.weather = data.weather ?? 'clear';
      this.minute = data.minute ?? 420;
      this.inventory = new Array(INVENTORY_SIZE).fill(null);
      if (Array.isArray(data.inventory)) {
        data.inventory.slice(0, INVENTORY_SIZE).forEach((s, i) => {
          this.inventory[i] = s && ITEMS[s.item] ? { ...s } : null;
        });
      }
      this.equipment = data.equipment ? { ...emptyEquipment(), ...data.equipment } : emptyEquipment();
      if (!data.equipment) {
        this.equipment = {
          axe: { item: 'wooden_axe', count: 1, durability: ITEMS.wooden_axe.maxDurability },
          pickaxe: { item: 'wooden_pickaxe', count: 1, durability: ITEMS.wooden_pickaxe.maxDurability },
          hoe: { item: 'wooden_hoe', count: 1, durability: ITEMS.wooden_hoe.maxDurability },
          watering_can: { item: 'watering_can', count: 1, durability: 999 },
          fishing_rod: { item: 'fishing_rod', count: 1, durability: ITEMS.fishing_rod.maxDurability },
          weapon: { item: 'wooden_sword', count: 1, durability: ITEMS.wooden_sword.maxDurability },
          armor: null,
        };
      }
      this.timeSpeed = typeof v4.timeSpeed === 'number' ? v4.timeSpeed : 1;
      this.lowFx = Boolean(v4.lowFx);
      this.player.hasBoat = Boolean(v4.hasBoat);
      this.achievements = { ...initialAchievements(), ...(v4.achievements ?? {}) };
      this.skills = data.skills ? { ...emptySkills(), ...data.skills } : emptySkills();
      this.quests = { ...initialQuests(), ...(data.quests ?? {}) };
      this.journal = data.journal ? { ...emptyJournal(), ...data.journal } : emptyJournal();
      this.selectedSlot = Math.max(0, Math.min(HOTBAR_SIZE - 1, data.selectedSlot ?? 0));
      this.lastWasNight = isNightHour(this.minute);
      this.stalker = null;
      this.chunks.resetWorld(this.world);

      this.centerCameraImmediate();
      this.mode = 'PLAYING';
      sound.playClick();
      this.showToast(`Welcome back — ${this.season}, Day ${this.day}`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveGame(): void {
    try {
      const chestsObj: Record<string, (InventorySlot | null)[]> = {};
      for (const [k, v] of this.chests.entries()) chestsObj[k] = v;
      const campfireFuels: { tx: number; ty: number; fuel: number }[] = [];
      for (const obj of this.world.objects) {
        if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && obj.fuel !== undefined) {
          campfireFuels.push({ tx: obj.tx, ty: obj.ty, fuel: obj.fuel });
          const added = this.addedObjectMap.get(`${obj.tx},${obj.ty}`);
          if (added) added.fuel = obj.fuel;
        }
        const added = this.addedObjectMap.get(`${obj.tx},${obj.ty}`);
        if (added) {
          added.hp = obj.hp;
          added.isOpen = obj.isOpen;
        }
      }
      const data: SaveDataV4 = {
        version: 4,
        seed: this.world.seed,
        day: this.day,
        season: this.season,
        weather: this.weather,
        minute: this.minute,
        timeSpeed: this.timeSpeed,
        lowFx: this.lowFx,
        hasBoat: this.player.hasBoat,
        playerX: this.player.x,
        playerY: this.player.y,
        hp: this.player.hp,
        stamina: this.player.stamina,
        hunger: this.player.hunger,
        thirst: this.player.thirst,
        coins: this.player.coins,
        waterCanCharges: this.player.waterCanCharges,
        appearance: this.player.appearance,
        inventory: this.inventory,
        equipment: this.equipment,
        selectedSlot: this.selectedSlot,
        removedObjectKeys: Array.from(this.removedObjectKeys),
        addedObjects: Array.from(this.addedObjectMap.values()),
        modifiedTiles: Array.from(this.modifiedTileMap.entries()).map(([k, tile]) => {
          const [tx, ty] = k.split(',').map(Number);
          return { tx, ty, tile };
        }),
        depletedBushes: Array.from(this.depletedBushMap.entries()).map(([k, regrowDay]) => {
          const [tx, ty] = k.split(',').map(Number);
          return { tx, ty, regrowDay };
        }),
        openedChests: Array.from(this.openedChests),
        campfireFuels,
        farmPlots: Array.from(this.farmPlots.values()),
        chests: chestsObj,
        skills: this.skills,
        quests: this.quests,
        achievements: this.achievements,
        journal: this.journal,
        markers: this.markers,
        village: this.village,
        interiors: Object.fromEntries(this.interiors.entries()),
        family: this.family,
        civilization: this.civilization,
        discoveredChunks: Array.from(this.discoveredChunks),
        mapSettings: this.mapSettings,
        activeInteriorId: this.activeInteriorId,
        outdoorPos: this.outdoorPos,
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    if (mode !== 'PLAYING') {
      this.keys.clear();
      this.touchVec = { x: 0, y: 0 };
    }
    this.emitHud();
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.touchVec = { x: 0, y: 0 };
      this.touchSprint = false;
    } else {
      this.openChestId = null;
      this.npcDialogue = null;
      this.activeVillagerId = null;
    }
  }

  public setTimeSpeed(speed: number): void {
    this.timeSpeed = Math.max(0.5, Math.min(2, speed));
    this.saveGame();
    this.emitHud();
  }

  public setLowFx(enabled: boolean): void {
    this.lowFx = enabled;
    this.saveGame();
    this.emitHud();
  }

  public setDebugColliders(enabled: boolean): void {
    this.debugColliders = enabled;
    this.emitHud();
  }

  public toggleBoat(): void {
    if (!this.player.hasBoat) {
      this.showToast('Craft or buy a Wooden Rowboat first!');
      return;
    }
    const tile = this.world.tiles[Math.floor(this.player.y / TILE_SIZE) * this.world.width + Math.floor(this.player.x / TILE_SIZE)];
    if (!this.player.inBoat && !isWaterTile(tile)) {
      this.showToast('Enter water to launch your boat.');
      return;
    }
    this.player.inBoat = !this.player.inBoat;
    this.player.isDiving = false;
    sound.playSplash();
    this.showToast(this.player.inBoat ? 'Launched Wooden Rowboat!' : 'Stowed boat.');
    this.emitHud();
  }

  public triggerDive(): void {
    if (this.mode !== 'PLAYING') return;
    if (this.player.inBoat) {
      this.player.inBoat = false;
    }
    const tile = this.world.tiles[Math.floor(this.player.y / TILE_SIZE) * this.world.width + Math.floor(this.player.x / TILE_SIZE)];
    if (tile !== TileType.DEEP_WATER) {
      this.showToast('Swim into deep water to dive.');
      return;
    }
    if (this.player.isDiving) {
      this.player.isDiving = false;
      this.player.diveTimer = 0;
      this.activityBar = null;
      this.emitHud();
      return;
    }
    if (this.player.oxygen < 22) {
      this.showToast('Low oxygen! Catch your breath first.');
      return;
    }
    this.player.isDiving = true;
    this.player.diveTimer = 2.6;
    sound.playDive();
    this.spawnParticles(this.player.x, this.player.y - 4, '#a6e3ff', 10, 48);
    this.emitHud();
  }

  public buyFromVillager(itemId: ItemId): void {
    if (this.village.reputation < -25) {
      this.showToast('Village banned you from trading! Donate or give gifts to rebuild trust.');
      return;
    }
    const v = this.village.villagers.find((x) => x.id === this.activeVillagerId);
    if (!v) return;
    const entry = v.shopStock.find((s) => s.item === itemId);
    if (!entry || entry.count <= 0) {
      this.showToast('Out of stock — check back later.');
      return;
    }
    const { price } = getDynamicPrice(entry, this.village);
    if (this.player.coins < price) {
      this.showToast('Not enough gold.');
      return;
    }
    const added = this.addItem(itemId, 1, true, ITEMS[itemId].maxDurability);
    if (added > 0) {
      this.player.coins -= price;
      v.gold += price;
      v.trust = Math.min(100, v.trust + 4);
      entry.count -= 1;
      this.village.gold += Math.round(price * 0.4);
      this.journal.tradesCompleted += 1;
      if (itemId === 'rowboat_kit') {
        this.player.hasBoat = true;
        this.unlockAchievement('boat_builder');
      }
      if (this.journal.tradesCompleted >= 5) this.unlockAchievement('trader');
      sound.playCoin();
      this.showToast(`Bought ${ITEMS[itemId].name} (-${price}g)`);
      this.saveGame();
      this.emitHud();
    }
  }

  public donateMaterialToVillage(itemId: ItemId, count = 2): void {
    const have = this.countItem(itemId);
    if (have <= 0) {
      this.showToast(`No ${ITEMS[itemId].name} to donate.`);
      return;
    }
    const give = Math.min(have, count);
    if (!donateToVillage(this.village, itemId, give)) return;
    this.consumeItem(itemId, give);
    this.journal.donatedMaterials += 1;
    this.advanceQuest('donate', undefined, 1);
    const reward = give * Math.max(2, Math.round(ITEMS[itemId].sellPrice * 0.6));
    this.player.coins += reward;
    sound.playCoin();
    this.showToast(`Donated ${give}× ${ITEMS[itemId].name}! Village thanked you (+${reward}g)`);
    this.saveGame();
    this.emitHud();
  }

  public setAppearance(appearance: PlayerAppearance): void {
    this.player.appearance = { ...appearance };
    this.saveGame();
    this.emitHud();
  }

  public toggleMute(): void {
    sound.toggleMute();
    this.emitHud();
  }

  public setSelectedSlot(idx: number): void {
    if (idx < 0 || idx >= HOTBAR_SIZE) return;
    sound.unlock();
    sound.playClick();
    this.selectedSlot = idx;
    this.emitHud();
  }

  public setTouchVector(x: number, y: number): void {
    const DEADZONE = 0.16;
    const mag = Math.hypot(x, y);
    if (mag < DEADZONE) {
      this.touchVec.x = 0;
      this.touchVec.y = 0;
      return;
    }
    const scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
    this.touchVec.x = (x / mag) * scaled;
    this.touchVec.y = (y / mag) * scaled;
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  // ---- INVENTORY OPERATIONS ----
  public moveOrMergeSlot(fromIdx: number, toIdx: number): void {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= INVENTORY_SIZE || toIdx >= INVENTORY_SIZE) return;
    const src = this.inventory[fromIdx];
    const dst = this.inventory[toIdx];
    if (!src) return;
    if (!dst) {
      this.inventory[toIdx] = src;
      this.inventory[fromIdx] = null;
    } else if (dst.item === src.item && ITEMS[src.item].maxStack > 1) {
      const space = ITEMS[src.item].maxStack - dst.count;
      const take = Math.min(space, src.count);
      dst.count += take;
      src.count -= take;
      if (src.count <= 0) this.inventory[fromIdx] = null;
    } else {
      this.inventory[toIdx] = src;
      this.inventory[fromIdx] = dst;
    }
    sound.playClick();
    this.emitHud();
  }

  public splitSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot || slot.count < 2) return;
    const emptyIdx = this.inventory.findIndex((s) => s === null);
    if (emptyIdx === -1) {
      this.showToast('No empty slot to split into');
      return;
    }
    const half = Math.floor(slot.count / 2);
    slot.count -= half;
    this.inventory[emptyIdx] = { item: slot.item, count: half };
    sound.playClick();
    this.emitHud();
  }

  public dropSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    const { dx, dy } = this.dirOffset();
    this.spawnDrop(slot.item, slot.count, this.player.x + dx * 28, this.player.y + dy * 28, 1.8);
    this.inventory[index] = null;
    sound.playClick();
    this.showToast(`Dropped ${ITEMS[slot.item].name}`);
    this.emitHud();
  }

  public sortInventory(): void {
    const filled = this.inventory.filter((s): s is InventorySlot => s !== null);
    filled.sort((a, b) => {
      const catA = ITEMS[a.item].category;
      const catB = ITEMS[b.item].category;
      if (catA !== catB) return catA.localeCompare(catB);
      return ITEMS[a.item].name.localeCompare(ITEMS[b.item].name);
    });
    this.inventory = new Array(INVENTORY_SIZE).fill(null);
    filled.forEach((s, i) => {
      this.inventory[i] = s;
    });
    sound.playClick();
    this.emitHud();
  }

  public transferToChest(invIdx: number): void {
    if (!this.openChestId) return;
    const slot = this.inventory[invIdx];
    if (!slot) return;
    let chest = this.chests.get(this.openChestId);
    if (!chest) {
      chest = new Array(CHEST_SIZE).fill(null);
      this.chests.set(this.openChestId, chest);
    }
    const empty = chest.findIndex((s) => s === null);
    const same = chest.findIndex((s) => s && s.item === slot.item && s.count < ITEMS[slot.item].maxStack);
    if (same !== -1) {
      const target = chest[same]!;
      const take = Math.min(ITEMS[slot.item].maxStack - target.count, slot.count);
      target.count += take;
      slot.count -= take;
      if (slot.count <= 0) this.inventory[invIdx] = null;
    } else if (empty !== -1) {
      chest[empty] = slot;
      this.inventory[invIdx] = null;
    } else {
      this.showToast('Chest is full');
      return;
    }
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public transferFromChest(chestIdx: number): void {
    if (!this.openChestId) return;
    const chest = this.chests.get(this.openChestId);
    if (!chest || !chest[chestIdx]) return;
    const slot = chest[chestIdx]!;
    const added = this.addItem(slot.item, slot.count, true, slot.durability);
    if (added > 0) {
      slot.count -= added;
      if (slot.count <= 0) chest[chestIdx] = null;
      if (this.openChestIsVillage) {
        this.checkTheftWitness();
      }
      sound.playClick();
      this.saveGame();
      this.emitHud();
    }
  }

  public equipFromSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    const def = ITEMS[slot.item];
    if (!def.toolKind) return;
    const key: keyof EquipmentState = def.toolKind === 'sword' ? 'weapon' : def.toolKind;
    const prev = this.equipment[key];
    this.equipment[key] = { ...slot, durability: slot.durability ?? def.maxDurability };
    this.inventory[index] = prev;
    sound.playClick();
    this.showToast(`Equipped ${def.name}`);
    this.saveGame();
    this.emitHud();
  }

  public unequip(key: keyof EquipmentState): void {
    const eq = this.equipment[key];
    if (!eq) return;
    const empty = this.inventory.findIndex((s) => s === null);
    if (empty === -1) {
      this.showToast('Inventory is full');
      return;
    }
    this.inventory[empty] = eq;
    this.equipment[key] = null;
    sound.playClick();
    this.emitHud();
  }

  public sellSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    const def = ITEMS[slot.item];
    const earned = def.sellPrice * slot.count;
    this.player.coins += earned;
    this.inventory[index] = null;
    sound.playCoin();
    this.showToast(`Sold ${slot.count}× ${def.name} for ${earned}g`);
    this.saveGame();
    this.emitHud();
  }

  public buyShopItem(itemId: ItemId): void {
    const def = ITEMS[itemId];
    const price = def.buyPrice ?? def.sellPrice * 2;
    if (this.player.coins < price) {
      this.showToast('Not enough gold');
      return;
    }
    const added = this.addItem(itemId, 1, true, def.maxDurability);
    if (added > 0) {
      this.player.coins -= price;
      sound.playCoin();
      this.showToast(`Bought ${def.name} (-${price}g)`);
      this.saveGame();
      this.emitHud();
    }
  }

  public useSlot(index: number): boolean {
    const slot = this.inventory[index];
    if (!slot) return false;
    const def = ITEMS[slot.item];

    // Boat unlock item
    if (slot.item === 'rowboat_kit') {
      this.player.hasBoat = true;
      this.removeItemAt(index, 1);
      this.unlockAchievement('boat_builder');
      sound.playSplash();
      this.showBanner('rare', 'Wooden Rowboat Ready!', 'Use the Boat button in water to glide fast without stamina drain.');
      this.saveGame();
      this.emitHud();
      return true;
    }

    // Shadow Lure Charm distracts The Stalker!
    if (slot.item === 'shadow_charm') {
      this.removeItemAt(index, 1);
      const tx = this.player.x + this.dirOffset().dx * 150;
      const ty = this.player.y + this.dirOffset().dy * 150;
      if (this.stalker && this.stalker.active) {
        this.stalker.behavior = 'distracted';
        this.stalker.distractX = tx;
        this.stalker.distractY = ty;
        this.stalker.distractTimer = 11;
        this.showToast('The Stalker is drawn toward your Shadow Lure!');
      } else {
        this.showToast('The charm pulses softly... nothing answers yet.');
      }
      sound.playStalkerWhisper();
      this.spawnParticles(tx, ty, '#b88cff', 14, 70);
      this.emitHud();
      return true;
    }

    // Equip tools, weapons & armor
    if (def.toolKind) {
      this.equipFromSlot(index);
      return true;
    }

    // Consume food & potions
    if (def.category === 'food' || def.category === 'potion') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (def.healHp ?? 0));
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + (def.healStamina ?? 0));
      this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (def.healHunger ?? 0));
      this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + (def.healThirst ?? 0));
      this.removeItemAt(index, 1);
      sound.playEat();
      this.spawnFloatingText(this.player.x, this.player.y - 34, def.name, '#8ef596');
      this.spawnParticles(this.player.x, this.player.y - 16, '#8ef596', 8, 55);
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return true;
    }

    // Plant seeds on facing tilled soil
    if (def.category === 'seeds' && def.cropId) {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      return this.tryPlantCrop(tx, ty, index);
    }

    // Apply fertilizer
    if (slot.item === 'fertilizer') {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      const fp = this.farmPlots.get(`${tx},${ty}`);
      if (!fp) {
        this.showToast('Face tilled soil to fertilize');
        return false;
      }
      fp.fertilized = true;
      this.removeItemAt(index, 1);
      sound.playForage();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#82db5c', 10, 55);
      this.showToast('Soil fertilized! Crops grow faster.');
      this.emitHud();
      return true;
    }

    // Place tiles / buildings
    if (def.placesTile !== undefined || def.placesObject) {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      return this.tryPlaceAt(index, tx, ty);
    }
    return false;
  }

  private tryPlantCrop(tx: number, ty: number, slotIndex: number): boolean {
    const slot = this.inventory[slotIndex];
    if (!slot) return false;
    const def = ITEMS[slot.item];
    if (!def.cropId) return false;
    const key = `${tx},${ty}`;
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    if (tile !== TileType.TILLED_SOIL && tile !== TileType.WATERED_SOIL) {
      this.showToast('Till soil with your Hoe first');
      return false;
    }
    let fp = this.farmPlots.get(key);
    if (!fp) {
      fp = { tx, ty, cropId: null, progress: 0, watered: tile === TileType.WATERED_SOIL, fertilized: false };
      this.farmPlots.set(key, fp);
    }
    if (fp.cropId) {
      this.showToast('Crop already planted here');
      return false;
    }
    const cropDef = CROPS[def.cropId];
    if (!cropDef.seasons.includes(this.season)) {
      this.showToast(`${cropDef.name} prefers ${cropDef.seasons.join('/')}`);
      return false;
    }
    fp.cropId = def.cropId;
    fp.progress = 0;
    this.removeItemAt(slotIndex, 1);
    sound.playForage();
    this.gainSkillXp('farming', 8);
    this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, cropDef.color, 7, 45);
    this.showToast(`Planted ${cropDef.name}! Water it to grow.`);
    this.saveGame();
    this.emitHud();
    return true;
  }

  private tryPlaceAt(slotIndex: number, tx: number, ty: number): boolean {
    const slot = this.inventory[slotIndex];
    if (!slot) return false;
    const def = ITEMS[slot.item];
    if (tx < 1 || ty < 1 || tx >= this.world.width - 1 || ty >= this.world.height - 1) return false;
    const idx = ty * this.world.width + tx;
    if (isWaterTile(this.world.tiles[idx])) {
      this.showToast("Can't build on water");
      return false;
    }

    if (def.placesTile !== undefined) {
      this.world.tiles[idx] = def.placesTile;
      this.chunks.markTileDirty(tx, ty);
      this.modifiedTileMap.set(`${tx},${ty}`, def.placesTile);
      this.minimapDirty = true;
      if (def.placesTile === TileType.TILLED_SOIL) {
        this.farmPlots.set(`${tx},${ty}`, { tx, ty, cropId: null, progress: 0, watered: false, fertilized: false });
      }
      this.removeItemAt(slotIndex, 1);
      sound.playMine();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#c2ccc7', 8, 50);
      this.saveGame();
      this.emitHud();
      return true;
    }

    if (def.placesObject) {
      if (this.world.objectGrid[idx] !== -1) {
        this.showToast('Space is occupied');
        return false;
      }
      const chestId = def.placesObject === 'chest' ? `chest_${Date.now()}_${Math.floor(Math.random() * 999)}` : undefined;
      const placed = placeWorldObject(this.world, def.placesObject, tx, ty, 0, undefined, chestId);
      if (placed) {
        this.objectById.set(placed.id, placed);
        this.chunks.addObject(placed);
      }
      if (chestId) this.chests.set(chestId, new Array(CHEST_SIZE).fill(null));
      this.addedObjectMap.set(`${tx},${ty}`, {
        type: def.placesObject,
        tx,
        ty,
        variant: 0,
        chestId,
        hp: placed?.hp,
        isOpen: placed?.isOpen,
        fuel: placed?.fuel,
      });
      this.removedObjectKeys.delete(`${tx},${ty}`);
      this.removeItemAt(slotIndex, 1);
      sound.playRest();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#ffcf66', 14, 70);
      this.showToast(`Built ${def.name}!`);
      if (def.placesObject === 'campfire' || def.placesObject === 'large_bonfire') {
        this.unlockAchievement('first_shelter');
      }
      if (def.placesObject === 'wooden_house' || def.placesObject === 'stone_house') {
        const hid = `player_h_${tx}_${ty}`;
        if (!this.interiors.has(hid)) {
          const pType = def.placesObject === 'stone_house' ? 'stone_house' : 'wooden_cabin';
          const intr = createPlayerHouseInterior(hid, pType, tx, ty);
          this.interiors.set(hid, intr);
          const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (pChest?.chestId) this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
        }
        this.advanceQuest('build', 'wooden_house_kit', 1);
        this.unlockAchievement('first_shelter');
        this.showToast(`Built ${def.name}! Tap the door to enter & sleep in your Bed.`);
      }
      this.saveGame();
      this.emitHud();
      return true;
    }
    return false;
  }

  public addMarker(tx: number, ty: number, label: string, color = '#ff6b6b'): void {
    const id = `m_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    this.markers.push({ id, tx, ty, label: label.slice(0, 18) || 'Pin', color });
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public removeMarker(id: string): void {
    this.markers = this.markers.filter((m) => m.id !== id);
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public openCraftingStation(station: StationType): void {
    this.activeCraftingStation = station;
    sound.playClick();
    this.onOpenModal?.('crafting');
    this.emitHud();
  }

  public setActiveCraftingStation(station: StationType | null): void {
    this.activeCraftingStation = station;
    this.emitHud();
  }

  public getNearbyStations(): StationType[] {
    const stations = new Set<StationType>(['hand']);
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const ptx = this.player.x / TILE_SIZE;
        const pty = this.player.y / TILE_SIZE;
        for (const f of intr.furniture) {
          if (Math.hypot(f.tx + 0.5 - ptx, f.ty + 0.5 - pty) > 3.2) continue;
          if (f.kind === 'workbench') stations.add('workbench');
          else if (f.kind === 'cooking_station' || f.kind === 'fireplace') stations.add('cooking');
        }
      }
      return Array.from(stations);
    }
    const ptx = this.player.x / TILE_SIZE;
    const pty = this.player.y / TILE_SIZE;
    for (const obj of this.world.objects) {
      if (Math.hypot(obj.tx + 0.5 - ptx, obj.ty + 0.5 - pty) > 3.6) continue;
      if (obj.type === 'workbench') stations.add('workbench');
      else if (obj.type === 'furnace') stations.add('furnace');
      else if (
        obj.type === 'cooking_station' ||
        ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0)
      ) {
        stations.add('cooking');
      }
    }
    return Array.from(stations);
  }

  public craftRecipe(recipeId: string): boolean {
    if (this.craftInFlight) return false;
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    const stations = this.getNearbyStations();
    if (!stations.includes(recipe.station)) {
      this.showToast(`Move closer to a ${recipe.station} to craft this.`);
      return false;
    }
    if (this.activeCraftingStation && this.activeCraftingStation !== recipe.station) {
      this.showToast(`Open the ${recipe.station} menu to craft this.`);
      return false;
    }
    if (recipe.unlockSkill && this.skills[recipe.unlockSkill.skill].level < recipe.unlockSkill.level) {
      this.showToast(`Requires ${recipe.unlockSkill.skill} Lv.${recipe.unlockSkill.level}`);
      return false;
    }
    for (const ing of recipe.ingredients) {
      if (this.countItem(ing.item) < ing.count) {
        this.showToast(`Need more ${ITEMS[ing.item].name}`);
        return false;
      }
    }
    this.craftInFlight = true;
    try {
      for (const ing of recipe.ingredients) this.consumeItem(ing.item, ing.count);
      const resultDef = ITEMS[recipe.result];
      this.addItem(recipe.result, recipe.resultCount, true, resultDef.maxDurability);
      this.journal.totalCrafted += 1;
      this.gainSkillXp('crafting', 16);
      this.advanceQuest('craft', recipe.result, recipe.resultCount);
      sound.playCraft();
      this.showToast(`Crafted ${recipe.label}`);
      this.saveGame();
      this.emitHud();
      return true;
    } finally {
      window.setTimeout(() => {
        this.craftInFlight = false;
      }, 120);
    }
  }

  public claimQuest(questId: string): void {
    const def = QUESTS.find((q) => q.id === questId);
    const state = this.quests[questId];
    if (!def || !state || state.claimed || state.progress < def.targetCount) return;
    state.claimed = true;
    this.player.coins += def.rewardCoins;
    for (const r of def.rewardItems) this.addItem(r.item, r.count, true);
    sound.playFanfare();
    this.showToast(`Quest Complete! +${def.rewardCoins}g`);
    this.saveGame();
    this.emitHud();
  }

  private advanceQuest(type: QuestProgress['claimed'] extends boolean ? string : never, item: ItemId | undefined, amount: number): void {
    for (const def of QUESTS) {
      if (def.type !== type) continue;
      if (def.targetItem && def.targetItem !== item) continue;
      const st = this.quests[def.id];
      if (!st || st.claimed || st.progress >= def.targetCount) continue;
      st.progress = Math.min(def.targetCount, st.progress + amount);
      if (st.progress >= def.targetCount) {
        sound.playFanfare();
        this.showToast(`Quest ready to claim: ${def.title}`);
      }
    }
  }

  private gainSkillXp(skill: SkillId, amount: number): void {
    const s = this.skills[skill];
    s.xp += amount;
    const req = xpForLevel(s.level);
    if (s.xp >= req && s.level < 10) {
      s.xp -= req;
      s.level += 1;
      sound.playLevelUp();
      this.spawnParticles(this.player.x, this.player.y - 24, '#ffe875', 16, 85);
      this.spawnFloatingText(this.player.x, this.player.y - 46, `${skill.toUpperCase()} LV.${s.level}!`, '#ffe875');
      this.showBanner('levelup', `${skill[0].toUpperCase() + skill.slice(1)} Level ${s.level}!`, 'Your mastery across Elaria grows stronger.');
    }
  }

  private showBanner(kind: RewardBanner['kind'], title: string, subtitle: string): void {
    this.banner = { id: this.bannerSeq++, kind, title, subtitle, timer: 3.8 };
    this.emitHud();
  }

  private unlockAchievement(id: string): void {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    if (this.achievements[id]?.unlocked) return;
    this.achievements[id] = { unlocked: true, unlockedDay: this.day };
    this.player.coins += def.rewardCoins;
    if (def.rewardMaxHp) {
      this.player.maxHp += def.rewardMaxHp;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + def.rewardMaxHp);
    }
    for (const r of def.rewardItems) this.addItem(r.item, r.count, false);
    sound.playAchievement();
    this.showBanner(
      'achievement',
      `Achievement: ${def.title}`,
      `${def.description} (+${def.rewardCoins}g${def.rewardMaxHp ? `, +${def.rewardMaxHp} Max HP` : ''})`
    );
    this.saveGame();
  }

  private getDefense(): number {
    if (!this.equipment.armor) return 0;
    return ITEMS[this.equipment.armor.item].defense ?? 0;
  }

  private getProgressionStage(): GameStage {
    if (this.journal.bossesDefeated > 0 || this.journal.nightsSurvived >= 5 || this.day >= 8) return 'late';
    if (this.journal.biomes.length >= 3 || this.village.buildings.filter((b) => b.stage >= 4).length >= 3 || this.day >= 3) {
      return 'mid';
    }
    return 'early';
  }

  private recordJournalItem(item: ItemId): void {
    if (!this.journal.items.includes(item)) this.journal.items.push(item);
  }

  public countItem(item: ItemId): number {
    let total = 0;
    for (const slot of this.inventory) {
      if (slot && slot.item === item) total += slot.count;
    }
    return total;
  }

  /** Computes how many more units of `item` fit in the bag without mutating state. */
  private getAvailableSpace(item: ItemId): number {
    const maxStack = ITEMS[item].maxStack;
    let space = 0;
    for (const slot of this.inventory) {
      if (!slot) space += maxStack;
      else if (slot.item === item && slot.count < maxStack) space += maxStack - slot.count;
    }
    return space;
  }

  private addItem(item: ItemId, count: number, notify = true, durability?: number): number {
    let remaining = count;
    const maxStack = ITEMS[item].maxStack;
    if (maxStack > 1) {
      for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
        const slot = this.inventory[i];
        if (slot && slot.item === item && slot.count < maxStack) {
          const take = Math.min(maxStack - slot.count, remaining);
          slot.count += take;
          remaining -= take;
        }
      }
    }
    for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
      if (!this.inventory[i]) {
        const take = Math.min(maxStack, remaining);
        this.inventory[i] = { item, count: take, durability: durability ?? ITEMS[item].maxDurability };
        remaining -= take;
      }
    }
    const added = count - remaining;
    if (added > 0) {
      this.recordJournalItem(item);
      this.advanceQuest('collect', item, added);
    }
    if (remaining > 0 && notify) this.showToast('Inventory is full!');
    return added;
  }

  private removeItemAt(index: number, count: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    slot.count -= count;
    if (slot.count <= 0) this.inventory[index] = null;
  }

  private consumeItem(item: ItemId, count: number): void {
    let left = count;
    for (let i = 0; i < this.inventory.length && left > 0; i++) {
      const slot = this.inventory[i];
      if (slot && slot.item === item) {
        const take = Math.min(slot.count, left);
        slot.count -= take;
        left -= take;
        if (slot.count <= 0) this.inventory[i] = null;
      }
    }
  }

  private consumeToolDurability(key: keyof EquipmentState): void {
    const eq = this.equipment[key];
    if (!eq || eq.durability === undefined) return;
    if (key === 'watering_can') return;
    eq.durability -= 1;
    if (eq.durability <= 0) {
      const name = ITEMS[eq.item].name;
      this.equipment[key] = null;
      sound.playBreak();
      this.showToast(`${name} broke! Craft or buy a new one.`);
    }
  }

  public showToast(text: string): void {
    this.toast = { id: this.toastSeq++, text, timer: 2.8 };
    this.emitHud();
  }

  private ensureVillageInteriors(): void {
    for (const b of this.village.buildings) {
      if (b.stage >= 4 && isEnterableVillageBuilding(b.type)) {
        const id = `village_b_${b.id}`;
        if (!this.interiors.has(id)) {
          const owner = b.ownerId ? this.village.villagers.find((v) => v.id === b.ownerId) ?? null : null;
          const intr = createVillageInterior(b, owner);
          this.interiors.set(id, intr);
          b.interiorId = id;
          const chestFurn = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (chestFurn?.chestId && !this.chests.has(chestFurn.chestId)) {
            const loot: (InventorySlot | null)[] = new Array(CHEST_SIZE).fill(null);
            loot[0] = { item: b.type === 'blacksmith_workshop' ? 'iron_ingot' : 'berry', count: b.type === 'blacksmith_workshop' ? 2 : 5 };
            loot[1] = { item: b.type === 'merchant_house' ? 'pearl' : 'wood_plank', count: b.type === 'merchant_house' ? 1 : 4 };
            loot[2] = { item: 'stone', count: 6 };
            this.chests.set(chestFurn.chestId, loot);
          }
        } else {
          b.interiorId = id;
        }
      }
    }
    // Also ensure any placed player houses have interiors
    for (const ao of this.addedObjectMap.values()) {
      if (ao.type === 'wooden_house' || ao.type === 'stone_house') {
        const hid = `player_h_${ao.tx}_${ao.ty}`;
        if (!this.interiors.has(hid)) {
          const pType = ao.type === 'stone_house' ? 'stone_house' : 'wooden_cabin';
          const intr = createPlayerHouseInterior(hid, pType, ao.tx, ao.ty);
          this.interiors.set(hid, intr);
          const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (pChest?.chestId && !this.chests.has(pChest.chestId)) {
            this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
          }
        }
      }
    }
  }

  public enterInterior(interiorId: string): void {
    const intr = this.interiors.get(interiorId);
    if (!intr) return;
    if (!this.activeInteriorId) {
      this.outdoorPos = { x: this.player.x, y: this.player.y };
    }
    this.activeInteriorId = interiorId;
    this.selectedTile = null;
    this.player.sitting = false;
    this.player.inBoat = false;
    this.player.isSwimming = false;
    this.player.isDiving = false;
    const door = getDoorTile(intr);
    // Guarantee safe walkable interior spawn near door (never inside furniture!)
    let spawnTx = door.tx;
    let spawnTy = Math.max(1, door.ty - 1);
    if (intr.furniture.some((f) => isFurnitureSolid(f.kind) && f.tx === spawnTx && f.ty === spawnTy)) {
      const candidates = [
        { tx: door.tx - 1, ty: Math.max(1, door.ty - 1) },
        { tx: door.tx + 1, ty: Math.max(1, door.ty - 1) },
        { tx: Math.floor(intr.roomW / 2), ty: Math.floor(intr.roomH / 2) },
      ];
      for (const c of candidates) {
        if (c.tx >= 1 && c.tx < intr.roomW - 1 && c.ty >= 1 && c.ty < intr.roomH - 1 &&
            !intr.furniture.some((f) => isFurnitureSolid(f.kind) && f.tx === c.tx && f.ty === c.ty)) {
          spawnTx = c.tx;
          spawnTy = c.ty;
          break;
        }
      }
    }
    this.player.x = (spawnTx + 0.5) * TILE_SIZE;
    this.player.y = (spawnTy + 0.55) * TILE_SIZE;
    this.player.dir = 'up';
    // Position spouse(s) & children neatly if entering player's house
    const spouseIds = this.getSpouseIds();
    if (intr.ownerType === 'player' && spouseIds.length > 0) {
      let placedIdx = 0;
      for (const spId of spouseIds) {
        const sp = this.village.villagers.find((v) => v.id === spId);
        if (!sp || sp.livesAtPlayerHome === false) continue;
        sp.x = (Math.floor(intr.roomW / 2) + 1.5 - placedIdx * 1.1) * TILE_SIZE;
        sp.y = (Math.floor(intr.roomH / 2) - 0.6 + (placedIdx % 2) * 0.8) * TILE_SIZE;
        sp.dir = 'down';
        placedIdx += 1;
      }
      this.family.children.forEach((c, i) => {
        c.x = (3 + i * 1.4) * TILE_SIZE;
        c.y = (3.4 + (i % 2) * 0.6) * TILE_SIZE;
      });
    }
    sound.playClick();
    this.showToast(`Entered ${intr.name}`);
    this.saveGame();
    this.emitHud();
  }

  private isSafeOutdoorPosition(wx: number, wy: number): boolean {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx < 1 || ty < 1 || tx >= this.world.width - 1 || ty >= this.world.height - 1) return false;
    const tile = this.world.tiles[ty * this.world.width + tx];
    if (isWaterTile(tile) || tile === TileType.MOUNTAIN) return false;
    const pCol = getPlayerCollider(wx, wy);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= this.world.width || ny >= this.world.height) continue;
        const objId = this.world.objectGrid[ny * this.world.width + nx];
        if (objId === -1) continue;
        const obj = this.objectById.get(objId);
        if (!obj || !obj.solid) continue;
        const oCol = getObjectCollider(obj);
        if (oCol && aabbOverlap(pCol, oCol)) return false;
      }
    }
    return true;
  }

  private findSafeOutdoorExit(baseTx: number, baseTy: number): { x: number; y: number } {
    const preferred = [
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy + 1.45) * TILE_SIZE },
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy + 2.2) * TILE_SIZE },
      { x: (baseTx - 0.65) * TILE_SIZE, y: (baseTy + 1.1) * TILE_SIZE },
      { x: (baseTx + 1.65) * TILE_SIZE, y: (baseTy + 1.1) * TILE_SIZE },
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy - 0.7) * TILE_SIZE },
    ];
    for (const p of preferred) {
      if (this.isSafeOutdoorPosition(p.x, p.y)) return p;
    }
    // Spiral search outward up to radius 6 tiles
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const wx = (baseTx + dx + 0.5) * TILE_SIZE;
          const wy = (baseTy + dy + 0.5) * TILE_SIZE;
          if (this.isSafeOutdoorPosition(wx, wy)) return { x: wx, y: wy };
        }
      }
    }
    return { x: this.world.spawnX, y: this.world.spawnY };
  }

  public exitInterior(): void {
    if (!this.activeInteriorId) return;
    const intr = this.interiors.get(this.activeInteriorId);
    this.activeInteriorId = null;
    this.selectedTile = null;
    this.sleepPrompt = null;
    this.player.fishingTimer = 0;
    this.player.fishingTarget = null;
    if (this.outdoorPos && this.isSafeOutdoorPosition(this.outdoorPos.x, this.outdoorPos.y)) {
      this.player.x = this.outdoorPos.x;
      this.player.y = this.outdoorPos.y;
    } else if (intr) {
      const safe = this.findSafeOutdoorExit(intr.outdoorTx, intr.outdoorTy);
      this.player.x = safe.x;
      this.player.y = safe.y;
    } else {
      this.player.x = this.world.spawnX;
      this.player.y = this.world.spawnY;
    }
    this.outdoorPos = null;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dir = 'down';
    this.centerCameraImmediate();
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public expandActivePlayerHouse(): void {
    if (!this.activeInteriorId) return;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr || intr.ownerType !== 'player') return;
    if (intr.level >= 3) {
      this.showToast('House is already fully expanded!');
      return;
    }
    const costGold = intr.level * 120;
    const costWood = 10;
    if (this.player.coins < costGold || this.countItem('wood') < costWood) {
      this.showToast(`Need ${costGold}g & ${costWood} Wood to expand.`);
      return;
    }
    this.player.coins -= costGold;
    this.consumeItem('wood', costWood);
    expandPlayerInterior(intr);
    sound.playFanfare();
    this.showToast(`Expanded ${intr.name} to Lv.${intr.level}!`);
    this.saveGame();
    this.emitHud();
  }

  private checkTheftWitness(): void {
    const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
    if (!intr || intr.ownerType !== 'village') return;
    const owner = intr.ownerId ? this.village.villagers.find((v) => v.id === intr.ownerId) : null;
    // Check realistic sight/sound radius outdoors near the house
    const hx = (intr.outdoorTx + 0.5) * TILE_SIZE;
    const hy = (intr.outdoorTy + 0.5) * TILE_SIZE;
    const witness = this.village.villagers.find(
      (v) =>
        (v.id === owner?.id && Math.hypot(v.x - hx, v.y - hy) < 190) ||
        (v.profession === 'guard' && Math.hypot(v.x - hx, v.y - hy) < 220)
    );
    if (witness) {
      this.village.reputation = Math.max(-100, this.village.reputation - 14);
      this.crimeAlertTimer = 45;
      if (owner) {
        owner.trust = Math.max(0, owner.trust - 18);
        owner.angryTimer = 35;
      }
      witness.angryTimer = 35;
      sound.playHit();
      this.showBanner('raid', 'Caught Stealing!', `${witness.name} saw you! Village Reputation dropped (-14).`);
    } else {
      this.showToast('Took items quietly... nobody saw you.');
    }
  }

  public openSleepPrompt(bedKind: FurnitureKind): void {
    const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
    if (!intr) return;
    const allowed =
      intr.ownerType === 'player' ||
      (intr.ownerId !== null && this.getSpouseIds().includes(intr.ownerId));
    if (!allowed) {
      this.showToast("That's a villager's bed. Build your own house to sleep!");
      return;
    }
    const q = getBedQuality(bedKind);
    const rec = getBedRecovery(q);
    // Block sleep if hostile monsters are actively close outside the house door
    let blockedReason: string | null = null;
    const hx = (intr.outdoorTx + 0.5) * TILE_SIZE;
    const hy = (intr.outdoorTy + 0.5) * TILE_SIZE;
    if (this.monsters.some((m) => Math.hypot(m.x - hx, m.y - hy) < 120)) {
      blockedReason = 'Hostile monsters are attacking nearby!';
    }
    this.sleepPrompt = {
      bedQuality: q,
      bedLabel: rec.label,
      hpGainPct: rec.hpPct,
      staminaGainPct: rec.staminaPct,
      blockedReason,
    };
    sound.playClick();
    this.emitHud();
  }

  public cancelSleep(): void {
    this.sleepPrompt = null;
    this.emitHud();
  }

  public confirmSleep(): void {
    if (!this.sleepPrompt || this.sleepPrompt.blockedReason || this.sleepFade > 0) return;
    const rec = getBedRecovery(this.sleepPrompt.bedQuality);
    this.sleepPrompt = null;
    sound.playRest();
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      this.advanceToNextDay();
      this.player.hp = Math.min(this.player.maxHp, Math.max(this.player.hp, Math.round(this.player.maxHp * (rec.hpPct / 100))));
      this.player.stamina = Math.min(this.player.maxStamina, Math.round(this.player.maxStamina * (rec.staminaPct / 100)));
      this.player.hunger = Math.min(this.player.maxHunger, Math.max(this.player.hunger, 72 + rec.hungerBonus));
      this.player.thirst = Math.min(this.player.maxThirst, Math.max(this.player.thirst, 75));
      this.saveGame();
      this.showToast(`${this.season}, Day ${this.day} — Slept well in your ${rec.label}!`);
      this.emitHud();
    };
  }

  public restUntilDawn(): void {
    // Kept strictly for internal compatibility; gameplay now uses Beds via openSleepPrompt()!
    this.openSleepPrompt('bed_simple');
  }

  public donateToGuardian(itemId: ItemId, count = 2): void {
    const have = this.countItem(itemId);
    if (have <= 0) {
      this.showToast(`No ${ITEMS[itemId].name} available.`);
      return;
    }
    const give = Math.min(have, count);
    if (!donateToGuardianProject(this.village, itemId, give)) {
      this.showToast('The Guardian project does not need that item right now.');
      return;
    }
    this.consumeItem(itemId, give);
    const contrib = addContribution(this.civilization, give * 4);
    sound.playCraft();
    this.showToast(
      contrib.promoted
        ? `Added ${give}× ${ITEMS[itemId].name}! Promoted to ${contrib.promoted}!`
        : `Added ${give}× ${ITEMS[itemId].name} to the Village Guardian project!`
    );
    if (contrib.monument) {
      this.showBanner('achievement', 'Hero Monument Erected!', 'Elaria Village honored your deeds with a stone monument.');
    }
    this.saveGame();
    this.emitHud();
  }

  public repairBuilding(buildingId: number): void {
    if (this.countItem('wood') < 3 || this.countItem('stone') < 2) {
      this.showToast('Need 3 Wood & 2 Stone to repair this building.');
      return;
    }
    if (!repairVillageBuilding(this.village, buildingId)) return;
    this.consumeItem('wood', 3);
    this.consumeItem('stone', 2);
    const contrib = addContribution(this.civilization, 12);
    sound.playBuildHammer();
    this.showToast(
      contrib.promoted
        ? `Repaired building! Promoted to ${contrib.promoted}!`
        : 'Repaired village building! Reputation +6.'
    );
    this.saveGame();
    this.emitHud();
  }

  public setMapSettings(next: Partial<MapSettings>): void {
    this.mapSettings = { ...this.mapSettings, ...next };
    this.saveGame();
    this.emitHud();
  }

  public foundPlayerKingdom(name: string): void {
    const k = this.civilization.playerKingdom ?? createEmptyPlayerKingdom();
    if (k.founded) {
      this.showToast(`${k.name} is already founded!`);
      return;
    }
    if (this.player.coins < 80 || this.countItem('wood') < 10) {
      this.showToast('Need 80g & 10 Wood to found your settlement.');
      return;
    }
    this.player.coins -= 80;
    this.consumeItem('wood', 10);
    k.founded = true;
    k.name = name.trim().slice(0, 18) || 'New Elaria';
    k.centerTx = Math.floor(this.player.x / TILE_SIZE);
    k.centerTy = Math.floor(this.player.y / TILE_SIZE);
    k.population = Math.max(2, 2 + this.getSpouseIds().length + this.family.children.length);
    k.buildingsCount = Math.max(1, Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player').length);
    this.civilization.playerKingdom = k;
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'expansion',
      title: `Founded ${k.name}!`,
      detail: 'A new settlement has risen under your leadership.',
    });
    sound.playAchievement();
    this.showBanner('achievement', `Founded ${k.name}!`, 'Appoint officials & guide your settlement toward a Kingdom.');
    this.saveGame();
    this.emitHud();
  }

  public appointOfficial(role: OfficialRole, villagerId: string): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    k.officials[role] = villagerId;
    const v = this.village.villagers.find((x) => x.id === villagerId);
    sound.playClick();
    this.showToast(`Appointed ${v?.name ?? 'Villager'} as ${role.replace('_', ' ')}.`);
    this.saveGame();
    this.emitHud();
  }

  public setKingdomPolicy<K extends keyof GovernancePolicies>(key: K, value: GovernancePolicies[K]): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    setKingdomPolicyValue(k, key, value);
    sound.playClick();
    this.showToast(`Updated policy: ${key} → ${value}.`);
    this.saveGame();
    this.emitHud();
  }

  public investInKingdom(): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    if (this.player.coins < 50) {
      this.showToast('Need 50g to invest into treasury.');
      return;
    }
    this.player.coins -= 50;
    k.treasury += 50;
    addContribution(this.civilization, 10);
    sound.playPickup(true);
    this.showToast(`Deposited 50g into ${k.name}'s treasury.`);
    this.saveGame();
    this.emitHud();
  }

  public upgradeKingdomStage(): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    const idx = KINGDOM_STAGE_ORDER.indexOf(k.stage);
    if (idx < 0 || idx >= KINGDOM_STAGE_ORDER.length - 1) {
      this.showToast(`${k.name} has already reached Kingdom status!`);
      return;
    }
    const nextStage = KINGDOM_STAGE_ORDER[idx + 1];
    const req = KINGDOM_STAGE_REQUIREMENTS[nextStage];
    if (k.population < req.pop || k.buildingsCount < req.buildings || k.treasury < req.treasury || k.security < req.security) {
      this.showToast(`Need Pop ${req.pop}, Buildings ${req.buildings}, Treasury ${req.treasury}g, Security ${req.security}.`);
      return;
    }
    k.treasury -= Math.round(req.treasury * 0.4);
    k.stage = nextStage;
    addContribution(this.civilization, 60);
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'expansion',
      title: `${k.name} Became a ${req.label}!`,
      detail: `Your realm ascended to ${req.label} rank!`,
    });
    sound.playAchievement();
    this.showBanner('achievement', `${k.name} is now a ${req.label}!`, 'Your leadership reshapes the realm.');
    this.saveGame();
    this.emitHud();
  }

  public askSpouseToCook(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    // Must consume REAL food ingredients from player bag (never conjure free food!)
    const rawItems: ItemId[] = ['raw_fish', 'raw_meat', 'carrot', 'potato', 'tomato', 'berry'];
    const found = rawItems.find((it) => this.countItem(it) >= 1);
    if (!found) {
      this.showToast(`${sp.name} needs an ingredient (fish, meat, veggie, or berry) in your bag to cook!`);
      return;
    }
    this.consumeItem(found, 1);
    const meal: ItemId =
      found === 'raw_fish'
        ? 'cooked_fish'
        : found === 'raw_meat'
          ? 'cooked_meat'
          : found === 'berry'
            ? 'berry_juice'
            : 'vegetable_soup';
    this.addItem(meal, 1, true);
    sp.spouseTask = 'cook';
    sp.spouseActivity = `Cooking ${ITEMS[meal].name}`;
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 6);
    sound.playCraft();
    this.showToast(`${sp.name} cooked ${ITEMS[meal].name} using your ${ITEMS[found].name}!`);
    this.saveGame();
    this.emitHud();
  }

  public askSpouseToFarm(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    let watered = 0;
    for (const fp of this.farmPlots.values()) {
      if (!fp.watered) {
        fp.watered = true;
        this.world.tiles[fp.ty * this.world.width + fp.tx] = TileType.WATERED_SOIL;
        this.chunks.markTileDirty(fp.tx, fp.ty);
        watered += 1;
        if (watered >= 6) break;
      }
    }
    sp.spouseTask = 'farm';
    sp.spouseActivity = watered > 0 ? 'Watering garden crops' : 'Tending soil';
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 5);
    sound.playSplash();
    this.showToast(
      watered > 0
        ? `${sp.name} watered ${watered} farm plot(s)!`
        : `${sp.name} checked the garden — all plots are already watered.`
    );
    this.saveGame();
    this.emitHud();
  }

  public eatTogetherWithSpouse(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    const foodIdx = this.inventory.findIndex((s) => s && ITEMS[s.item].category === 'food');
    if (foodIdx === -1) {
      this.showToast('Bring food in your bag to share a meal.');
      return;
    }
    const foodName = ITEMS[this.inventory[foodIdx]!.item].name;
    this.removeItemAt(foodIdx, 1);
    this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 30);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 25);
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 10);
    sp.jealousy = Math.max(0, (sp.jealousy ?? 0) - 10);
    sp.spouseActivity = 'Sharing a warm meal';
    sound.playEat();
    this.showToast(`Shared ${foodName} with ${sp.name}! (+30 Hunger, +10 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public spendTimeWithSpouse(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 8);
    sp.trust = Math.min(100, sp.trust + 5);
    sp.jealousy = Math.max(0, (sp.jealousy ?? 0) - 12);
    this.family.familyProgress = Math.min(100, this.family.familyProgress + 8);
    sp.spouseActivity = 'Relaxing with family';
    sound.playPickup(true);
    this.showToast(`Spent quality time with ${sp.name}! (+8 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public talkToVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.lastTalkDay === this.day) {
      this.showToast(`${v.name} smiles warmly — chat again tomorrow!`);
      return;
    }
    v.lastTalkDay = this.day;
    v.trust = Math.min(100, v.trust + 6);
    this.village.reputation = Math.min(100, this.village.reputation + 1);
    if (v.marriedToPlayer) this.family.familyProgress = Math.min(100, this.family.familyProgress + 12);
    sound.playClick();
    this.showToast(`Chatted with ${v.name} (+6 Trust)`);
    this.saveGame();
    this.emitHud();
  }

  public giftVillager(id: string, itemId: ItemId): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.lastGiftDay === this.day) {
      this.showToast(`${v.name} already received a gift today.`);
      return;
    }
    if (this.countItem(itemId) < 1) {
      this.showToast(`You don't have ${ITEMS[itemId].name}.`);
      return;
    }
    this.consumeItem(itemId, 1);
    v.lastGiftDay = this.day;
    const isLike = v.likes.includes(itemId);
    const isDislike = v.dislikes.includes(itemId);
    const gain = isLike ? 18 : isDislike ? -8 : 8;
    v.trust = Math.max(0, Math.min(100, v.trust + gain));
    this.village.reputation = Math.max(-100, Math.min(100, this.village.reputation + (isLike ? 4 : isDislike ? -2 : 2)));
    if (v.marriedToPlayer && gain > 0) this.family.familyProgress = Math.min(100, this.family.familyProgress + 14);
    sound.playPickup(isLike);
    this.showToast(isLike ? `${v.name} LOVES ${ITEMS[itemId].name}! (+${gain} Trust)` : isDislike ? `${v.name} didn't like that... (${gain} Trust)` : `Gifted ${ITEMS[itemId].name} to ${v.name} (+${gain} Trust)`);
    this.saveGame();
    this.emitHud();
  }

  public completeVillagerQuest(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || v.personalQuestDone || !v.personalQuestItem || !v.personalQuestCount) return;
    if (this.countItem(v.personalQuestItem) < v.personalQuestCount) {
      this.showToast(`Need ${v.personalQuestCount}× ${ITEMS[v.personalQuestItem].name}.`);
      return;
    }
    this.consumeItem(v.personalQuestItem, v.personalQuestCount);
    v.personalQuestDone = true;
    v.trust = Math.min(100, v.trust + 20);
    this.village.reputation = Math.min(100, this.village.reputation + 8);
    this.player.coins += 65;
    sound.playFanfare();
    this.showToast(`Completed ${v.name}'s request! +65g & +20 Trust!`);
    this.saveGame();
    this.emitHud();
  }

  private getSpouseIds(): string[] {
    if (Array.isArray(this.family.spouseIds) && this.family.spouseIds.length > 0) return this.family.spouseIds;
    return this.family.spouseId ? [this.family.spouseId] : [];
  }

  public inviteVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.lastInviteDay === this.day) {
      this.showToast(`You already invited ${v.name} today.`);
      return;
    }
    v.lastInviteDay = this.day;
    v.trust = Math.min(100, v.trust + 10);
    v.affection = Math.min(100, (v.affection ?? v.trust) + 12);
    sound.playPickup(true);
    this.showToast(`Invited ${v.name} to visit! (+10 Trust, +12 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public toggleSpouseHome(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || !v.marriedToPlayer) return;
    v.livesAtPlayerHome = v.livesAtPlayerHome === false;
    this.showToast(
      v.livesAtPlayerHome
        ? `${v.name} moved into your home.`
        : `${v.name} will stay in their village house and visit daily.`
    );
    this.saveGame();
    this.emitHud();
  }

  public proposeToVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || !v.romanceable) return;
    const spouseIds = this.getSpouseIds();
    if (spouseIds.includes(v.id) || v.marriedToPlayer) {
      this.showToast(`You are already married to ${v.name}!`);
      return;
    }
    if (v.trust < 55) {
      this.showToast(`Build Trust to 55+ first (now ${v.trust}).`);
      return;
    }
    const playerHouse = Array.from(this.interiors.values()).find((i) => i.ownerType === 'player');
    if (!playerHouse || !playerHouse.furniture.some((f) => isBedKind(f.kind))) {
      this.showToast('Build a player house with a Bed first!');
      return;
    }
    if (this.countItem('wedding_ring') < 1) {
      this.showToast('Craft or buy a Starlight Ring first!');
      return;
    }

    // Dynamic personality-based acceptance when already married (no hard monogamy cap!)
    const trait = v.personalityTrait ?? 'accepting';
    if (spouseIds.length > 0 && trait === 'traditional' && v.trust < 75) {
      v.jealousy = Math.min(100, (v.jealousy ?? 0) + 18);
      this.showToast(`${v.name} values traditional vows and wants higher Trust (75+) first.`);
      this.emitHud();
      return;
    }

    this.consumeItem('wedding_ring', 1);
    v.marriedToPlayer = true;
    v.livesAtPlayerHome = true;
    v.affection = Math.min(100, (v.affection ?? v.trust) + 25);
    const nextIds = [...spouseIds, v.id];
    this.family.spouseIds = nextIds;
    this.family.spouseId = nextIds[0] ?? v.id;
    if (!this.family.marriedDay) this.family.marriedDay = this.day;
    this.family.familyProgress = Math.min(100, this.family.familyProgress + 16);

    // Dynamic social reactions from existing spouses (accepting / indifferent / jealous)
    let reactionNote = `${v.name} joined your family!`;
    if (spouseIds.length > 0) {
      for (const existingId of spouseIds) {
        const sp = this.village.villagers.find((x) => x.id === existingId);
        if (!sp) continue;
        const spTrait = sp.personalityTrait ?? 'accepting';
        if (spTrait === 'traditional' || spTrait === 'romantic') {
          sp.jealousy = Math.min(100, (sp.jealousy ?? 0) + (spTrait === 'traditional' ? 22 : 14));
          sp.trust = Math.max(0, sp.trust - 6);
          reactionNote = `${sp.name} felt some jealousy, while ${v.name} smiled warmly.`;
        } else {
          sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 4);
          reactionNote = `${sp.name} warmly welcomed ${v.name} into the household!`;
        }
      }
    }

    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'marriage',
      title: `Wedding: ${v.name}`,
      detail: reactionNote,
    });
    sound.playAchievement();
    this.showBanner('achievement', `Married ${v.name}!`, reactionNote);
    this.saveGame();
    this.emitHud();
  }

  public setChildName(name: string): void {
    if (!this.family.pendingChildName) return;
    const spouseIds = this.getSpouseIds();
    const spouse =
      this.village.villagers.find((v) => v.id === spouseIds[spouseIds.length - 1]) ??
      this.village.villagers.find((v) => v.id === this.family.spouseId);
    const trimmed = name.trim().slice(0, 14) || 'Luma';
    const childId = `child_${Date.now()}`;
    const intr = Array.from(this.interiors.values()).find((i) => i.ownerType === 'player');
    this.family.children.push({
      id: childId,
      name: trimmed,
      stage: 'baby',
      ageDays: 0,
      appearance: makeDefaultChildAppearance(this.player.appearance, spouse?.appearance ?? this.player.appearance, this.family.children.length),
      bond: 20,
      lastInteractedDay: this.day,
      x: intr ? 3.5 * TILE_SIZE : this.player.x,
      y: intr ? 3.5 * TILE_SIZE : this.player.y,
      parentIds: spouse ? ['player', spouse.id] : ['player'],
      parentNames: spouse ? ['You', spouse.name] : ['You'],
    });
    if (spouse) {
      spouse.childrenIds = [...(spouse.childrenIds ?? []), childId];
    }
    this.family.pendingChildName = false;
    this.family.familyProgress = 0;
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'birth',
      title: `Birth of ${trimmed}`,
      detail: spouse ? `A joyful newborn arrived to you and ${spouse.name}.` : `Welcome home, ${trimmed}!`,
    });
    sound.playAchievement();
    this.showToast(`Welcome home, baby ${trimmed}!`);
    this.saveGame();
    this.emitHud();
  }

  public interactWithChild(childId: string, action: 'talk' | 'play' | 'feed'): void {
    const child = this.family.children.find((c) => c.id === childId);
    if (!child) return;
    if (action === 'feed') {
      const foodIdx = this.inventory.findIndex((s) => s && ITEMS[s.item].category === 'food');
      if (foodIdx === -1) {
        this.showToast('You need food in your bag to feed your child.');
        return;
      }
      this.removeItemAt(foodIdx, 1);
      child.bond = Math.min(100, child.bond + 15);
      this.showToast(`Fed ${child.name}! (+15 Bond)`);
    } else if (action === 'play') {
      child.bond = Math.min(100, child.bond + 10);
      this.showToast(`Played with ${child.name}! (+10 Bond)`);
    } else {
      child.bond = Math.min(100, child.bond + 6);
      this.showToast(`Talked with ${child.name}! (+6 Bond)`);
    }
    child.lastInteractedDay = this.day;
    sound.playPickup(false);
    this.saveGame();
    this.emitHud();
  }

  private handleFaint(): void {
    sound.playBreak();
    this.showToast('You fainted! Returned to camp safely.');
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      this.advanceToNextDay();
      this.player.sitting = false;
      this.preSitPos = null;
      this.sittingBenchPos = null;
      this.player.x = this.world.spawnX;
      this.player.y = this.world.spawnY;
      this.player.hp = 60;
      this.player.stamina = 70;
      this.player.hunger = 60;
      this.player.thirst = 60;
      // Gentle penalty: lose up to 2 loose wood/stone
      this.consumeItem('wood', Math.min(2, this.countItem('wood')));
      this.consumeItem('stone', Math.min(2, this.countItem('stone')));
      this.centerCameraImmediate();
      this.saveGame();
      this.emitHud();
    };
  }

  private advanceToNextDay(): void {
    if (this.lastWasNight) {
      this.onNightSurvived();
    }
    this.lastWasNight = false;
    this.village.raidActive = false;
    this.village.raidTimer = 0;
    this.day += 1;
    this.minute = 390; // 6:30 AM
    const sIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
    const newSeason = SEASONS[sIdx];
    if (newSeason !== this.season) {
      this.season = newSeason;
      this.showToast(`A new season begins: ${this.season}!`);
    }
    this.regrowDailyResources();
    // Morning spouse chores across all spouses & child growth
    const spouseIds = this.getSpouseIds();
    if (spouseIds.length > 0) {
      let totalGold = 0;
      for (const spId of spouseIds) {
        const spouse = this.village.villagers.find((v) => v.id === spId);
        if (!spouse) continue;
        totalGold += 14;
        this.addItem('carrot', 1, false);
        spouse.affection = Math.min(100, (spouse.affection ?? spouse.trust) + 2);
      }
      if (totalGold > 0) {
        this.player.coins += totalGold;
        this.family.familyProgress = Math.min(100, this.family.familyProgress + 16 + spouseIds.length * 6);
        const leadSpouse = this.village.villagers.find((v) => v.id === spouseIds[0]);
        if (this.family.familyProgress >= 100 && this.family.children.length < 4 && !this.family.pendingChildName) {
          this.family.pendingChildName = true;
          this.showBanner('achievement', 'A New Life!', `${leadSpouse?.name ?? 'Your spouse'} has wonderful news — name your child!`);
        } else {
          this.showToast(`Household chores done (+${totalGold}g, +${spouseIds.length} Carrot).`);
        }
      }
      for (const c of this.family.children) {
        c.ageDays += 1;
        if (c.ageDays >= 7 && c.stage !== 'child') {
          c.stage = 'child';
          this.showToast(`${c.name} has grown into a bright Child!`);
        } else if (c.ageDays >= 3 && c.stage === 'baby') {
          c.stage = 'toddler';
          this.showToast(`${c.name} took their first steps as a Toddler!`);
        }
      }
    }

    // Villager aging & next-generation progression
    advanceVillageDay(this.village, (title, detail) => {
      pushWorldEvent(this.civilization, { day: this.day, kind: 'generation', title, detail });
      this.showToast(title);
    });

    // Autonomous civilization & world events
    const event = advanceCivilizationDay(this.civilization, this.day, this.village.reputation);
    if (event) {
      this.showToast(`${event.title}`);
    }

    this.village.raidWarningDay = this.day >= 2 && (this.day + 1) % 3 === 0 ? this.day + 1 : null;
  }

  public setPlayerAgingSpeed(speed: number): void {
    this.civilization.playerAgingSpeed = Math.max(0, Math.min(1, speed));
    this.saveGame();
    this.emitHud();
  }

  public runDiplomacyAction(
    settlementId: string,
    action: 'trade' | 'aid' | 'alliance' | 'peace' | 'war'
  ): void {
    const costMap = { trade: 20, aid: 35, alliance: 50, peace: 40, war: 0 };
    const needed = costMap[action];
    if (this.player.coins < needed) {
      this.showToast(`Need ${needed}g for that diplomatic action.`);
      return;
    }
    const res = adjustSettlementDiplomacy(this.civilization, settlementId, action);
    if (!res.ok) {
      this.showToast(res.message);
      return;
    }
    this.player.coins -= res.goldCost;
    this.civilization.reputations.human = Math.max(-100, Math.min(100, this.civilization.reputations.human + res.repHuman));
    this.civilization.reputations.goblin = Math.max(-100, Math.min(100, this.civilization.reputations.goblin + res.repGoblin));
    this.civilization.reputations.military = Math.max(-100, Math.min(100, this.civilization.reputations.military + res.repMilitary));
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: action === 'war' ? 'war' : 'treaty',
      title: action === 'war' ? 'War Declared' : 'Diplomatic Action',
      detail: res.message,
    });
    sound.playPickup(true);
    this.showToast(res.message);
    this.saveGame();
    this.emitHud();
  }

  public resolveCaptive(captiveId: string, method: 'rescue' | 'negotiate' | 'ransom' | 'troops' | 'ignore'): void {
    const cap = this.civilization.captives.find((c) => c.id === captiveId && !c.resolved);
    if (!cap) return;
    if (method === 'ransom') {
      if (this.player.coins < cap.ransomGold) {
        this.showToast(`Need ${cap.ransomGold}g to pay ransom.`);
        return;
      }
      this.player.coins -= cap.ransomGold;
      cap.resolved = true;
      cap.outcome = 'ransomed';
      this.village.reputation = Math.min(100, this.village.reputation + 10);
      this.civilization.reputations.human = Math.min(100, this.civilization.reputations.human + 8);
      this.civilization.reputations.goblin = Math.min(100, this.civilization.reputations.goblin + 6);
      this.showToast(`Paid ransom and freed ${cap.villagerName}!`);
    } else if (method === 'negotiate') {
      if (this.civilization.reputations.goblin < -5) {
        this.showToast('Improve Goblin reputation (Aid/Trade) or use Rescue/Ransom.');
        return;
      }
      cap.resolved = true;
      cap.outcome = 'negotiated';
      this.village.reputation = Math.min(100, this.village.reputation + 14);
      this.civilization.reputations.goblin = Math.min(100, this.civilization.reputations.goblin + 10);
      this.showToast(`Negotiated ${cap.villagerName}'s safe release!`);
    } else if (method === 'rescue') {
      if (this.player.stamina < 20 || this.player.hp < 25) {
        this.showToast('Rest & eat before leading a rescue raid!');
        return;
      }
      this.player.stamina -= 20;
      this.player.hp = Math.max(10, this.player.hp - 12);
      this.player.coins += 55;
      cap.resolved = true;
      cap.outcome = 'rescued';
      this.village.reputation = Math.min(100, this.village.reputation + 18);
      this.civilization.reputations.human = Math.min(100, this.civilization.reputations.human + 14);
      this.civilization.reputations.military = Math.min(100, this.civilization.reputations.military + 10);
      this.civilization.reputations.goblin = Math.max(-100, this.civilization.reputations.goblin - 10);
      sound.playFanfare();
      this.showBanner('achievement', `Rescued ${cap.villagerName}!`, '+55g reward & village gratitude.');
    } else if (method === 'troops') {
      if (this.village.gold < 40 && this.player.coins < 40) {
        this.showToast('Need 40g to dispatch guards.');
        return;
      }
      this.player.coins = Math.max(0, this.player.coins - 40);
      cap.resolved = true;
      cap.outcome = 'troops';
      this.village.reputation = Math.min(100, this.village.reputation + 12);
      this.civilization.reputations.military = Math.min(100, this.civilization.reputations.military + 12);
      this.showToast(`Village guards liberated ${cap.villagerName}!`);
    } else {
      cap.resolved = true;
      cap.outcome = 'ignored';
      this.village.reputation = Math.max(-100, this.village.reputation - 12);
      this.civilization.reputations.human = Math.max(-100, this.civilization.reputations.human - 10);
      this.showToast(`You ignored the plea for ${cap.villagerName}. Trust fell.`);
    }
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'kidnap',
      title: `Captive ${cap.villagerName}: ${cap.outcome}`,
      detail: `${cap.fromSettlement} heard the outcome of the rescue effort.`,
    });
    this.saveGame();
    this.emitHud();
  }

  private onNightSurvived(): void {
    this.journal.nightsSurvived += 1;
    this.advanceQuest('survive', undefined, 1);
    if (this.journal.nightsSurvived >= 5) {
      this.unlockAchievement('night_survivor');
    }
    if (this.stalker && this.stalker.active) {
      this.stalker.active = false;
      this.stalker = null;
      this.journal.stalkerSurvived += 1;
      this.unlockAchievement('stalker_survive');
      this.showBanner('stalker', 'Dawn Broke!', 'The Stalker vanished into the retreating shadows.');
    }
  }

  private pickNextWeather(): WeatherType {
    const r = Math.random();
    if (this.season === 'Winter') {
      if (r < 0.42) return 'snow';
      if (r < 0.65) return 'cloudy';
      if (r < 0.8) return 'fog';
      return 'clear';
    }
    if (r < 0.42) return 'clear';
    if (r < 0.62) return 'cloudy';
    if (r < 0.8) return 'rain';
    if (r < 0.91) return 'fog';
    return 'storm';
  }

  private regrowDailyResources(): void {
    for (const obj of this.world.objects) {
      if (
        (obj.type === 'berry_bush' || (obj.type === 'oak_tree' && obj.variant === 2)) &&
        !obj.hasFruit &&
        obj.regrowDay !== undefined &&
        this.day >= obj.regrowDay
      ) {
        obj.hasFruit = true;
        obj.regrowDay = undefined;
        this.depletedBushMap.delete(`${obj.tx},${obj.ty}`);
      }
    }
    // Change weather on morning
    this.weather = this.pickNextWeather();
    this.weatherTimer = 85 + Math.random() * 55;
    const rainWaters = this.weather === 'rain' || this.weather === 'storm';

    // Grow watered crops overnight
    for (const fp of this.farmPlots.values()) {
      if (fp.cropId && fp.watered) {
        const speed = fp.fertilized ? 1.6 : 1.0;
        const def = CROPS[fp.cropId];
        fp.progress = Math.min(def.growDays, fp.progress + speed);
      }
      fp.watered = rainWaters;
      const idx = fp.ty * this.world.width + fp.tx;
      this.world.tiles[idx] = rainWaters ? TileType.WATERED_SOIL : TileType.TILLED_SOIL;
      this.chunks.markTileDirty(fp.tx, fp.ty);
    }
    if (rainWaters) {
      this.showToast(`${this.weather === 'storm' ? 'Stormy' : 'Rainy'} morning — crops watered!`);
    }
    // Replenish wild monsters softly
    if (this.monsters.length < 22) {
      this.monsters.push(...spawnInitialMonsters(this.world).slice(0, 6));
    }
  }

  public triggerDodge(): void {
    if (this.mode !== 'PLAYING' || this.player.dodgeCooldown > 0 || this.player.stamina < 8) return;
    sound.unlock();
    sound.playDodge();
    this.player.stamina = Math.max(0, this.player.stamina - 8);
    const { dx, dy } = this.dirOffset();
    this.player.dodgeDirX = dx;
    this.player.dodgeDirY = dy;
    this.player.dodgeTimer = 0.22;
    this.player.dodgeCooldown = 0.85;
    this.player.invulnTimer = 0.32;
    this.spawnParticles(this.player.x, this.player.y, '#e8e0cf', 8, 50);
  }

  public clearSelectedTile(): void {
    this.selectedTile = null;
    if (this.interactionMode === 'move' && this.movingBuilding) {
      this.movingBuilding = null;
      this.interactionMode = 'normal';
    }
    this.emitHud();
  }

  public setInteractionMode(mode: InteractionMode): void {
    this.interactionMode = mode;
    if (mode !== 'move') this.movingBuilding = null;
    if (mode !== 'demolish') this.demolishPrompt = null;
    sound.playClick();
    this.emitHud();
  }

  private computeRefund(type: ObjectType, hpRatio: number): { item: ItemId; count: number }[] {
    const ratio = Math.max(0.35, Math.min(0.8, 0.35 + hpRatio * 0.45));
    const recipe = RECIPES.find((r) => ITEMS[r.result]?.placesObject === type);
    if (recipe) {
      return recipe.ingredients.map((ing) => ({
        item: ing.item,
        count: Math.max(1, Math.round(ing.count * ratio)),
      }));
    }
    if (type === 'wooden_house') return [{ item: 'wood_plank', count: Math.max(2, Math.round(6 * ratio)) }, { item: 'stone', count: 2 }];
    if (type === 'stone_house') return [{ item: 'stone', count: Math.max(4, Math.round(10 * ratio)) }, { item: 'wood_plank', count: 2 }];
    if (type === 'campfire' || type === 'large_bonfire') return [{ item: 'wood', count: Math.max(1, Math.round(3 * ratio)) }, { item: 'stone', count: 1 }];
    return [{ item: 'wood', count: 1 }];
  }

  private formatObjectName(type: ObjectType): string {
    return type
      .split('_')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
  }

  public requestDemolishSelected(): void {
    if (!this.selectedTile || this.activeInteriorId) return;
    const { tx, ty } = this.selectedTile;
    const idx = ty * this.world.width + tx;
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    const tile = this.world.tiles[idx];

    if (obj && MANAGED_BUILDINGS.has(obj.type)) {
      const hpRatio = obj.maxHp > 0 ? Math.max(0, Math.min(1, obj.hp / obj.maxHp)) : 1;
      const isPlayerPlaced = this.addedObjectMap.has(`${tx},${ty}`);
      const isVillageOwned = !isPlayerPlaced;
      let blockedReason: string | null = null;
      let warningText: string | null = null;

      if (obj.chestId && this.openChestId === obj.chestId) {
        blockedReason = 'Close this chest before demolishing it.';
      } else if (obj.type === 'chest' && obj.chestId) {
        const inv = this.chests.get(obj.chestId) ?? [];
        if (inv.some((s) => s !== null)) {
          blockedReason = 'Empty the chest items first before demolishing.';
        }
      } else if ((obj.type === 'wooden_house' || obj.type === 'stone_house') && this.family.children.length > 0 && this.getSpouseIds().length > 0 && isPlayerPlaced) {
        const playerHouses = Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player');
        if (playerHouses.length <= 1) {
          blockedReason = 'Your family lives here! Build another house first.';
        }
      }
      if (isVillageOwned) {
        warningText = 'This belongs to Elaria Village! Destroying it lowers reputation (-20) and alerts guards.';
      }
      this.demolishPrompt = {
        tx,
        ty,
        objectId: obj.id,
        isFarmPlot: false,
        label: this.formatObjectName(obj.type),
        isVillageOwned,
        hpPct: Math.round(hpRatio * 100),
        refund: this.computeRefund(obj.type, hpRatio),
        blockedReason,
        warningText,
      };
      this.emitHud();
      return;
    }

    if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
      const fp = this.farmPlots.get(`${tx},${ty}`);
      this.demolishPrompt = {
        tx,
        ty,
        objectId: null,
        isFarmPlot: true,
        label: 'Farm Plot',
        isVillageOwned: false,
        hpPct: 100,
        refund: fp?.cropId ? [{ item: CROPS[fp.cropId].seedItem, count: 1 }] : [],
        blockedReason: null,
        warningText: fp?.cropId ? 'Removes the planted crop and returns 1 seed.' : 'Restores this tile back to grass.',
      };
      this.emitHud();
      return;
    }
    this.showToast('Select a built structure or farm plot to demolish.');
  }

  public cancelDemolish(): void {
    this.demolishPrompt = null;
    this.emitHud();
  }

  public confirmDemolish(): void {
    const p = this.demolishPrompt;
    if (!p || p.blockedReason) return;
    const cx = (p.tx + 0.5) * TILE_SIZE;
    const cy = (p.ty + 0.5) * TILE_SIZE;

    if (p.isFarmPlot) {
      const idx = p.ty * this.world.width + p.tx;
      this.world.tiles[idx] = TileType.GRASS;
      this.modifiedTileMap.set(`${p.tx},${p.ty}`, TileType.GRASS);
      this.minimapDirty = true;
      this.farmPlots.delete(`${p.tx},${p.ty}`);
      this.chunks.markTileDirty(p.tx, p.ty);
    } else if (p.objectId !== null) {
      const obj = this.objectById.get(p.objectId);
      if (obj) {
        if (obj.chestId) this.chests.delete(obj.chestId);
        // Remove matching player interior if demolishing a house
        for (const [id, intr] of this.interiors.entries()) {
          if (intr.ownerType === 'player' && intr.outdoorTx === obj.tx && intr.outdoorTy === obj.ty) {
            this.interiors.delete(id);
          }
        }
        this.destroyObject(obj);
      }
      if (p.isVillageOwned) {
        this.village.reputation = Math.max(-100, this.village.reputation - 20);
        this.civilization.reputations.village = this.village.reputation;
        this.crimeAlertTimer = 25;
        this.showToast('Village structure destroyed! -20 Reputation, guards alerted!');
      }
    }

    for (const r of p.refund) {
      this.spawnDrop(r.item, r.count, cx, cy);
    }
    this.spawnParticles(cx, cy, '#d9b27c', 12, 75);
    sound.playBreak();
    this.demolishPrompt = null;
    this.selectedTile = null;
    this.interactionMode = 'normal';
    this.saveGame();
    this.emitHud();
  }

  public startMoveSelected(): void {
    if (!this.selectedTile || this.activeInteriorId) return;
    const { tx, ty } = this.selectedTile;
    const idx = ty * this.world.width + tx;
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    if (!obj || !MANAGED_BUILDINGS.has(obj.type)) {
      this.showToast('Select a movable building first.');
      return;
    }
    if (!this.addedObjectMap.has(`${tx},${ty}`)) {
      this.showToast('You can only move structures you built.');
      return;
    }
    let interiorId: string | undefined;
    for (const [id, intr] of this.interiors.entries()) {
      if (intr.ownerType === 'player' && intr.outdoorTx === tx && intr.outdoorTy === ty) {
        interiorId = id;
        break;
      }
    }
    this.movingBuilding = {
      tx,
      ty,
      type: obj.type,
      variant: obj.variant,
      hp: obj.hp,
      maxHp: obj.maxHp,
      chestId: obj.chestId,
      fuel: obj.fuel,
      maxFuel: obj.maxFuel,
      isOpen: obj.isOpen,
      interiorId,
    };
    this.interactionMode = 'move';
    sound.playClick();
    this.showToast(`Moving ${this.formatObjectName(obj.type)}: tap an empty tile and confirm.`);
    this.emitHud();
  }

  public confirmMoveBuilding(destTx: number, destTy: number): boolean {
    const mv = this.movingBuilding;
    if (!mv) return false;
    if (destTx < 1 || destTy < 1 || destTx >= this.world.width - 1 || destTy >= this.world.height - 1) return false;
    const destIdx = destTy * this.world.width + destTx;
    if (isWaterTile(this.world.tiles[destIdx]) || this.world.objectGrid[destIdx] !== -1) {
      this.showToast('Destination tile is blocked or water.');
      return false;
    }
    const oldId = this.world.objectGrid[mv.ty * this.world.width + mv.tx];
    const oldObj = oldId !== -1 ? this.objectById.get(oldId) : undefined;
    if (!oldObj) {
      this.movingBuilding = null;
      this.interactionMode = 'normal';
      this.emitHud();
      return false;
    }
    // Clear old tile cleanly
    this.chunks.removeObject(oldObj);
    removeWorldObject(this.world, oldObj.id);
    this.objectById.delete(oldObj.id);
    this.addedObjectMap.delete(`${mv.tx},${mv.ty}`);

    // Place on destination preserving exact state (chestId, fuel, HP, interior link)
    const placed = placeWorldObject(this.world, mv.type, destTx, destTy, mv.variant, undefined, mv.chestId);
    if (placed) {
      placed.hp = mv.hp;
      placed.maxHp = mv.maxHp;
      placed.fuel = mv.fuel;
      placed.maxFuel = mv.maxFuel;
      placed.isOpen = mv.isOpen;
      this.objectById.set(placed.id, placed);
      this.chunks.addObject(placed);
    }
    this.addedObjectMap.set(`${destTx},${destTy}`, {
      type: mv.type,
      tx: destTx,
      ty: destTy,
      variant: mv.variant,
      chestId: mv.chestId,
      hp: mv.hp,
      isOpen: mv.isOpen,
      fuel: mv.fuel,
    });
    if (mv.interiorId) {
      const intr = this.interiors.get(mv.interiorId);
      if (intr) {
        intr.outdoorTx = destTx;
        intr.outdoorTy = destTy;
      }
    }
    sound.playMine();
    this.spawnParticles((destTx + 0.5) * TILE_SIZE, (destTy + 0.5) * TILE_SIZE, '#8cff99', 10, 55);
    this.showToast(`Moved ${this.formatObjectName(mv.type)}!`);
    this.movingBuilding = null;
    this.interactionMode = 'normal';
    this.selectedTile = null;
    this.saveGame();
    this.emitHud();
    return true;
  }

  public confirmSelectedTile(): void {
    if (this.interactionMode === 'demolish' && this.selectedTile) {
      this.requestDemolishSelected();
      return;
    }
    if (this.interactionMode === 'move' && this.selectedTile) {
      if (this.movingBuilding) {
        this.confirmMoveBuilding(this.selectedTile.tx, this.selectedTile.ty);
      } else {
        this.startMoveSelected();
      }
      return;
    }
    this.triggerInteract();
  }

  public selectTileAtClient(clientX: number, clientY: number): void {
    sound.unlock();
    if (this.mode !== 'PLAYING') return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    // Handle tapping inside a house interior cleanly
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (!intr) return;
      const { ox, oy, scale } = findInteriorOrigin(this.viewWidth, this.viewHeight, intr);
      const roomX = (sx - ox) / scale;
      const roomY = (sy - oy) / scale;
      const tx = Math.floor(roomX / TILE_SIZE);
      const ty = Math.floor(roomY / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= intr.roomW || ty >= intr.roomH) return;
      if (this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty) {
        this.selectedTile = null;
      } else {
        this.selectedTile = { tx, ty };
        sound.playClick();
      }
      this.emitHud();
      return;
    }

    const worldX = sx / this.pixelScale + Math.round(this.camX);
    const worldY = sy / this.pixelScale + Math.round(this.camY);

    // Quick-attack monster if player directly taps a close enemy
    for (const m of this.monsters) {
      if (Math.hypot(m.x - worldX, m.y - 10 - worldY) <= 22 && Math.hypot(m.x - this.player.x, m.y - this.player.y) <= 56) {
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) > 4) {
          this.player.dir = Math.abs(m.x - this.player.x) > Math.abs(m.y - this.player.y) ? (m.x < this.player.x ? 'left' : 'right') : m.y < this.player.y ? 'up' : 'down';
        }
        this.tryAttackMonster();
        return;
      }
    }

    const tx = Math.floor(worldX / TILE_SIZE);
    const ty = Math.floor(worldY / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) return;

    // Tapping same tile twice toggles off smoothly
    if (this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty) {
      this.selectedTile = null;
    } else {
      this.selectedTile = { tx, ty };
      sound.playClick();
    }
    this.emitHud();
  }

  public handleCanvasClick(clientX: number, clientY: number): void {
    this.selectTileAtClient(clientX, clientY);
  }

  private standUpFromBench(): void {
    if (!this.player.sitting) return;
    this.player.sitting = false;
    const bench = this.sittingBenchPos;
    const candidates: { x: number; y: number }[] = [];
    if (this.preSitPos) candidates.push(this.preSitPos);
    if (bench) {
      candidates.push(
        { x: bench.x, y: bench.y + 20 },
        { x: bench.x, y: bench.y - 14 },
        { x: bench.x - 24, y: bench.y + 2 },
        { x: bench.x + 24, y: bench.y + 2 },
        { x: bench.x, y: bench.y + 28 }
      );
    }
    for (const spot of candidates) {
      if (!this.isSolidAt(spot.x, spot.y)) {
        this.player.x = spot.x;
        this.player.y = spot.y;
        break;
      }
    }
    this.preSitPos = null;
    this.sittingBenchPos = null;
    this.selectedTile = null;
    this.player.interactCooldown = 0.22;
    sound.playClick();
    this.emitHud();
  }

  private isFarmingModeActive(): boolean {
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    if (!activeDef) return false;
    return activeDef.toolKind === 'hoe' || Boolean(activeDef.cropId) || activeSlot?.item === 'fertilizer';
  }

  public triggerInteract(): void {
    sound.unlock();
    if (this.mode !== 'PLAYING' || this.player.interactCooldown > 0 || this.sleepFade > 0) return;

    // 1) If sitting on a bench, USE always stands up cleanly
    if (this.player.sitting) {
      this.standUpFromBench();
      return;
    }

    // 2) If fishing, cancel or reel
    if (this.player.fishingTimer > 0) {
      this.player.fishingTimer = 0;
      this.player.fishingTarget = null;
      return;
    }

    // 3) Explicit tapped/selected tile ALWAYS has priority over proximity search
    if (this.selectedTile) {
      const selTarget = this.evaluateTargetForTile(this.selectedTile.tx, this.selectedTile.ty);
      if (selTarget) {
        const dist = Math.hypot((selTarget.tx + 0.5) * TILE_SIZE - this.player.x, (selTarget.ty + 0.5) * TILE_SIZE - this.player.y);
        if (dist <= TILE_SIZE * 4.2 || selTarget.actionType === 'watchtower') {
          this.executeTargetAction(selTarget);
          return;
        }
        this.showToast('Move closer to interact with that tile.');
        return;
      }
      // Invalid / empty selected tile → clear and do nothing (no auto-till/swing!)
      this.selectedTile = null;
      this.emitHud();
      return;
    }

    // 4) Contextual prioritized proximity target (strictly ONE action, never defaults to till/swing/eat)
    const target = this.findInteractTarget();
    this.currentTarget = target;
    if (!target) {
      return;
    }
    this.executeTargetAction(target);
  }

  private executeTargetAction(target: TargetInfo): void {
    // Face target smoothly
    const tcx = (target.tx + 0.5) * TILE_SIZE;
    const tcy = (target.ty + 0.5) * TILE_SIZE;
    const fdx = tcx - this.player.x;
    const fdy = tcy - this.player.y;
    if (Math.hypot(fdx, fdy) > 6) {
      this.player.dir = Math.abs(fdx) > Math.abs(fdy) ? (fdx < 0 ? 'left' : 'right') : fdy < 0 ? 'up' : 'down';
    }

    if (target.actionType === 'enter_door' && target.interiorId) {
      this.enterInterior(target.interiorId);
      return;
    }
    if (target.actionType === 'exit_door') {
      this.exitInterior();
      return;
    }
    if (target.actionType === 'sleep_bed' && target.interiorId && target.furnitureId) {
      const intr = this.interiors.get(target.interiorId);
      const furn = intr?.furniture.find((f) => f.id === target.furnitureId);
      if (furn) this.openSleepPrompt(furn.kind);
      return;
    }
    if (target.actionType === 'interior_chest' && target.chestId) {
      const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
      this.openChestId = target.chestId;
      this.openChestIsVillage = intr?.ownerType === 'village';
      sound.playClick();
      this.onOpenModal?.('chest');
      this.emitHud();
      return;
    }
    if (target.actionType === 'repair_building' && target.buildingId !== undefined) {
      this.repairBuilding(target.buildingId);
      return;
    }

    // Place furniture inside player house if holding a furniture kit & targeting empty tile
    if (this.activeInteriorId && target.actionType === 'place') {
      const intr = this.interiors.get(this.activeInteriorId);
      const slot = this.inventory[this.selectedSlot];
      const kind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
      if (intr && intr.ownerType === 'player' && kind && slot) {
        const chestId = kind === 'chest' ? `pchest_${intr.id}_${Date.now()}` : undefined;
        intr.furniture.push({
          id: `f_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          kind,
          tx: target.tx,
          ty: target.ty,
          ownedByVillage: false,
          chestId,
        });
        if (chestId) this.chests.set(chestId, new Array(CHEST_SIZE).fill(null));
        this.removeItemAt(this.selectedSlot, 1);
        this.selectedTile = null;
        sound.playBuildHammer();
        this.showToast(`Placed ${getFurnitureLabel(kind)}!`);
        this.saveGame();
        this.emitHud();
        return;
      }
    }

    if (target.actionType === 'station' && target.station) {
      this.openCraftingStation(target.station);
      return;
    }

    if (target.actionType === 'villager' && target.villagerId) {
      const v = this.village.villagers.find((x) => x.id === target.villagerId);
      if (v) {
        sound.playClick();
        this.activeVillagerId = v.id;
        this.npcDialogue = { name: `${v.name} (${v.profession})`, text: v.dialogue };
        this.onOpenModal?.('shop');
        this.emitHud();
      }
      return;
    }

    if (target.actionType === 'bench_stand') {
      this.standUpFromBench();
      return;
    }

    if (target.actionType === 'attack') {
      this.tryAttackMonster();
      this.player.interactCooldown = 0.26;
      return;
    }

    if (target.actionType === 'collect_drop' && target.dropId !== undefined) {
      const idx = this.drops.findIndex((d) => d.id === target.dropId);
      if (idx !== -1) {
        const d = this.drops[idx];
        const added = this.addItem(d.item, d.count, true);
        if (added > 0) {
          sound.playPickup(ITEMS[d.item].rarity === 'rare' || ITEMS[d.item].rarity === 'epic');
          this.spawnFloatingText(this.player.x, this.player.y - 36, `+${added} ${ITEMS[d.item].name}`, '#fff3b0');
          d.count -= added;
          if (d.count <= 0) {
            this.drops.splice(idx, 1);
          } else {
            d.pickupCooldown = 0.9;
            this.showToast(`Bag full — ${d.count} ${ITEMS[d.item].name} stayed on the ground.`);
          }
        } else {
          d.pickupCooldown = 1.0;
        }
      }
      this.player.interactCooldown = 0.16;
      this.emitHud();
      return;
    }

    if (target.actionType === 'dive') {
      this.triggerDive();
      return;
    }

    if (target.actionType === 'npc') {
      sound.playClick();
      this.activeVillagerId = null;
      const phase = getDayPhase(this.minute);
      const line =
        phase === 'Night'
          ? 'Stay close to a lit campfire! The Stalker hates bright flames.'
          : phase === 'Evening'
            ? 'Sun is setting! Head home or visit Elaria Village east of here.'
            : 'Need seeds, tools, or armor? Trade with me or visit the village!';
      this.npcDialogue = { name: this.npc.name, text: line };
      this.onOpenModal?.('shop');
      this.emitHud();
      return;
    }

    if (target.actionType === 'place') {
      const ok = this.tryPlaceAt(this.selectedSlot, target.tx, target.ty);
      if (ok) this.selectedTile = null;
      this.player.interactCooldown = 0.22;
      return;
    }

    if (target.actionType === 'plant') {
      this.tryPlantCrop(target.tx, target.ty, this.selectedSlot);
      this.player.interactCooldown = 0.22;
      return;
    }

    if (target.actionType === 'fertilize') {
      const slot = this.inventory[this.selectedSlot];
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (slot && fp) {
        fp.fertilized = true;
        this.removeItemAt(this.selectedSlot, 1);
        sound.playForage();
        this.spawnParticles(tcx, tcy, '#82db5c', 10, 55);
        this.showToast('Soil fertilized! Crops grow faster.');
      }
      this.player.interactCooldown = 0.22;
      this.emitHud();
      return;
    }

    if (target.actionType === 'till') {
      if (this.player.stamina < 3) {
        this.warnLowStamina();
        return;
      }
      this.player.stamina -= 3;
      this.player.swingKind = 'hoe';
      this.player.swingTimer = 0.22;
      const idx = target.ty * this.world.width + target.tx;
      this.world.tiles[idx] = TileType.TILLED_SOIL;
      this.chunks.markTileDirty(target.tx, target.ty);
      this.modifiedTileMap.set(`${target.tx},${target.ty}`, TileType.TILLED_SOIL);
      this.minimapDirty = true;
      this.farmPlots.set(`${target.tx},${target.ty}`, {
        tx: target.tx,
        ty: target.ty,
        cropId: null,
        progress: 0,
        watered: this.weather === 'rain' || this.weather === 'storm',
        fertilized: false,
      });
      this.consumeToolDurability('hoe');
      sound.playChop();
      this.spawnParticles(tcx, tcy, '#8c613b', 9, 55);
      this.player.interactCooldown = 0.26;
      this.emitHud();
      return;
    }

    if (target.actionType === 'water') {
      if (this.player.waterCanCharges <= 0) {
        this.showToast('Watering Can empty! Refill at river or lake.');
        return;
      }
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (!fp) return;
      fp.watered = true;
      this.player.waterCanCharges -= 1;
      const idx = target.ty * this.world.width + target.tx;
      this.world.tiles[idx] = TileType.WATERED_SOIL;
      this.chunks.markTileDirty(target.tx, target.ty);
      this.player.swingKind = 'water';
      this.player.swingTimer = 0.22;
      sound.playSplash();
      this.spawnParticles(tcx, tcy, '#78caff', 9, 50);
      this.player.interactCooldown = 0.24;
      this.emitHud();
      return;
    }

    if (target.actionType === 'harvest') {
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (!fp || !fp.cropId) return;
      const cropDef = CROPS[fp.cropId];
      const bonus = this.skills.farming.level >= 3 && Math.random() < 0.35 ? 1 : 0;
      const amt = 1 + bonus;
      this.spawnDrop(cropDef.harvestItem, amt, tcx, tcy);
      if (!this.journal.crops.includes(fp.cropId)) this.journal.crops.push(fp.cropId);
      this.journal.totalHarvested += amt;
      this.gainSkillXp('farming', 22);
      this.advanceQuest('harvest', undefined, 1);
      if (cropDef.regrows) fp.progress = Math.max(1, cropDef.growDays - 1.5);
      else {
        fp.cropId = null;
        fp.progress = 0;
      }
      sound.playPickup(true);
      this.spawnParticles(tcx, tcy, cropDef.color, 12, 70);
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'fish') {
      if (this.activeInteriorId) {
        this.showToast('You cannot fish inside a house! Go outside near water.');
        return;
      }
      const wIdx = target.ty * this.world.width + target.tx;
      const wTile = this.world.tiles[wIdx];
      const distTiles = Math.hypot(target.tx + 0.5 - this.player.x / TILE_SIZE, target.ty + 0.5 - this.player.y / TILE_SIZE);
      if (!isWaterTile(wTile) || distTiles > 3.2) {
        this.showToast('Move closer and face a river or lake to fish.');
        return;
      }
      if (!this.equipment.fishing_rod) {
        this.showToast('Equip a Fishing Rod to fish');
        return;
      }
      if (this.player.stamina < 4) {
        this.warnLowStamina();
        return;
      }
      this.player.stamina -= 4;
      this.player.swingKind = 'fish';
      this.player.swingTimer = 0.26;
      this.player.fishingTimer = 1.65;
      this.player.fishingTarget = { tx: target.tx, ty: target.ty };
      sound.playSplash();
      this.spawnParticles(tcx, tcy, '#c2ebff', 10, 48);
      this.showToast('Casting line...');
      this.player.interactCooldown = 0.4;
      this.emitHud();
      return;
    }

    if (target.actionType === 'drink') {
      this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + 34);
      this.player.waterCanCharges = this.player.maxWaterCanCharges;
      sound.playSplash();
      this.spawnFloatingText(this.player.x, this.player.y - 36, '+34 Thirst · Refilled!', '#78d9ff');
      this.spawnParticles(this.player.x, this.player.y - 12, '#78d9ff', 10, 50);
      this.player.interactCooldown = 0.35;
      this.emitHud();
      return;
    }

    const obj = target.objectId !== null ? this.objectById.get(target.objectId) : undefined;
    if (!obj) return;
    this.player.interactCooldown = 0.28;
    const objCx = (obj.tx + 0.5) * TILE_SIZE;
    const objCy = (obj.ty + 0.5) * TILE_SIZE;

    if (target.actionType === 'fuel' && (obj.type === 'campfire' || obj.type === 'large_bonfire')) {
      const maxFuel = obj.maxFuel ?? (obj.type === 'large_bonfire' ? BONFIRE_MAX_FUEL : CAMPFIRE_MAX_FUEL);
      if (this.countItem('wood') > 0) {
        this.consumeItem('wood', 1);
        obj.fuel = Math.min(maxFuel, (obj.fuel ?? 0) + 60);
        sound.playFireCrackle();
        this.spawnParticles(objCx, objCy - 8, '#ffae2b', 12, 65);
        this.spawnFloatingText(objCx, objCy - 20, '+60s Fuel!', '#ffd24c');
        this.showToast('Added Wood to fire!');
      } else {
        this.showToast('Need 1 Oak Wood to refuel fire.');
      }
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'gate' && (obj.type === 'wooden_gate' || obj.type === 'stone_gate')) {
      obj.isOpen = !obj.isOpen;
      obj.solid = !obj.isOpen;
      sound.playGate();
      this.spawnFloatingText(objCx, objCy - 20, obj.isOpen ? 'Open' : 'Closed', '#ffe89c');
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'watchtower') {
      this.player.lookoutActive = !this.player.lookoutActive;
      this.pixelScale = this.player.lookoutActive ? this.basePixelScale * 0.6 : this.basePixelScale;
      sound.playClick();
      this.showToast(this.player.lookoutActive ? 'Watchtower Lookout ON — wide view!' : 'Returned to normal view');
      this.emitHud();
      return;
    }

    if (target.actionType === 'sit') {
      if (this.player.sitting) {
        this.standUpFromBench();
      } else {
        this.preSitPos = { x: this.player.x, y: this.player.y };
        this.sittingBenchPos = { x: objCx, y: objCy, objectId: obj.id, tx: obj.tx, ty: obj.ty };
        this.player.sitting = true;
        this.player.moving = false;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.dir = 'down';
        this.player.x = objCx;
        this.player.y = objCy + 2;
        this.selectedTile = null;
        this.player.interactCooldown = 0.22;
        sound.playClick();
        this.showToast('Sitting — tap Stand Up to get up.');
        this.emitHud();
      }
      return;
    }

    if (target.actionType === 'repair') {
      const mat: ItemId = obj.type === 'stone_wall' || obj.type === 'stone_gate' ? 'stone' : 'wood';
      if (this.countItem(mat) < 1) {
        this.showToast(`Need 1 ${ITEMS[mat].name} to repair.`);
        return;
      }
      this.consumeItem(mat, 1);
      obj.hp = Math.min(obj.maxHp, obj.hp + 40);
      sound.playMine();
      this.spawnParticles(objCx, objCy - 8, '#8cff99', 10, 55);
      this.spawnFloatingText(objCx, objCy - 20, 'Repaired +40 HP', '#8cff99');
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'pick_fruit' && obj.type === 'oak_tree' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.24;
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('apple', 2, objCx, objCy);
      this.showToast('Picked crisp Orchard Apples!');
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return;
    }

    if (target.actionType === 'pick_fruit' && obj.type === 'berry_bush' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.22;
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('berry', 2 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
      this.showToast('Harvested Sunberries!');
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return;
    }

    if (obj.type === 'campfire' || obj.type === 'large_bonfire') {
      // Campfire is strictly for light, warmth, protection, and cooking — NOT sleeping!
      this.openCraftingStation('cooking');
      return;
    }
    if (obj.type === 'wooden_house' || obj.type === 'stone_house') {
      const hid = `player_h_${obj.tx}_${obj.ty}`;
      if (!this.interiors.has(hid)) {
        const pType = obj.type === 'stone_house' ? 'stone_house' : 'wooden_cabin';
        const intr = createPlayerHouseInterior(hid, pType, obj.tx, obj.ty);
        this.interiors.set(hid, intr);
        const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
        if (pChest?.chestId) this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
      }
      this.enterInterior(hid);
      return;
    }
    if (obj.type === 'workbench') {
      this.openCraftingStation('workbench');
      return;
    }
    if (obj.type === 'furnace') {
      this.openCraftingStation('furnace');
      return;
    }
    if (obj.type === 'cooking_station') {
      this.openCraftingStation('cooking');
      return;
    }
    if (obj.type === 'chest' && obj.chestId) {
      sound.playClick();
      this.openChestId = obj.chestId;
      this.openChestIsVillage = false;
      this.onOpenModal?.('chest');
      this.emitHud();
      return;
    }
    if (obj.type === 'treasure_chest' && !obj.opened) {
      obj.opened = true;
      this.openedChests.add(`${obj.tx},${obj.ty}`);
      sound.playFanfare();
      const gold = 80 + Math.floor(Math.random() * 65);
      this.player.coins += gold;
      this.spawnDrop('crystal', 2, objCx, objCy);
      this.spawnDrop('healing_potion', 1, objCx, objCy);
      this.spawnDrop('pumpkin_seed', 2, objCx, objCy);
      this.spawnFloatingText(objCx, objCy - 20, `Treasure! +${gold}g`, '#ffe875');
      this.spawnParticles(objCx, objCy - 8, '#ffe875', 22, 95);
      this.showToast(`Opened Treasure Chest! Found ${gold}g & rare gems!`);
      this.saveGame();
      this.emitHud();
      return;
    }
    if (obj.type === 'shrine') {
      sound.playRest();
      this.player.hp = this.player.maxHp;
      this.player.stamina = this.player.maxStamina;
      this.player.hunger = this.player.maxHunger;
      this.player.thirst = this.player.maxThirst;
      this.spawnParticles(objCx, objCy - 14, '#63f0f5', 22, 85);
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Fully Restored!', '#7df8ff');
      this.emitHud();
      return;
    }
    if (obj.type === 'signpost') {
      sound.playClick();
      this.showToast('East: Bridge, Cave & Crystal Hollow · NW: Ruins · SW: Sanctuary');
      return;
    }

    // Gather resources with durability & appropriate tool power
    const staminaCost = obj.type === 'oak_tree' || obj.type === 'pine_tree' || obj.type.includes('rock') ? 4 : 2;
    if (this.player.stamina < staminaCost) {
      this.warnLowStamina();
      return;
    }
    this.player.stamina = Math.max(0, this.player.stamina - staminaCost);
    this.player.hunger = Math.max(0, this.player.hunger - 0.5);
    this.player.thirst = Math.max(0, this.player.thirst - 0.6);

    if (obj.type === 'oak_tree' || obj.type === 'pine_tree' || obj.type === 'log') {
      const axeDef = this.equipment.axe ? ITEMS[this.equipment.axe.item] : null;
      const dmg = (axeDef?.toolPower ?? 0.5) * 2 + (this.skills.woodcutting.level >= 3 ? 0.5 : 0);
      this.player.swingKind = 'axe';
      this.player.swingTimer = this.player.swingDuration;
      sound.playChop();
      obj.hp -= dmg;
      obj.shakeTimer = 0.22;
      obj.flashTimer = 0.1;
      this.consumeToolDurability('axe');
      this.spawnParticles(objCx, objCy - 10, '#c48d57', 8, 70);
      if (obj.hp <= 0) {
        sound.playBreak();
        this.destroyObject(obj);
        this.selectedTile = null;
        const bonus = this.skills.woodcutting.level >= 2 && Math.random() < 0.4 ? 1 : 0;
        this.spawnDrop('wood', (obj.type === 'log' ? 2 : 4) + bonus, objCx, objCy);
        if (obj.type === 'oak_tree' && (obj.variant === 2 || Math.random() < 0.3)) {
          this.spawnDrop('apple', 1, objCx, objCy);
        }
        this.gainSkillXp('woodcutting', 18);
      }
    } else if (obj.type === 'rock' || obj.type === 'ore_rock' || obj.type === 'iron_rock' || obj.type === 'coal_rock') {
      const pickDef = this.equipment.pickaxe ? ITEMS[this.equipment.pickaxe.item] : null;
      const dmg = (pickDef?.toolPower ?? 0.5) * 2 + (this.skills.mining.level >= 3 ? 0.5 : 0);
      this.player.swingKind = 'pick';
      this.player.swingTimer = this.player.swingDuration;
      sound.playMine();
      obj.hp -= dmg;
      obj.shakeTimer = 0.2;
      obj.flashTimer = 0.1;
      this.consumeToolDurability('pickaxe');
      this.spawnParticles(objCx, objCy - 6, obj.type === 'ore_rock' ? '#65e3d8' : obj.type === 'iron_rock' ? '#d19b6b' : '#b2bcc4', 9, 80);
      if (obj.hp <= 0) {
        sound.playBreak();
        this.destroyObject(obj);
        this.selectedTile = null;
        const bonus = this.skills.mining.level >= 2 && Math.random() < 0.4 ? 1 : 0;
        if (obj.type === 'rock') this.spawnDrop('stone', 3 + bonus, objCx, objCy);
        else if (obj.type === 'iron_rock') {
          this.spawnDrop('stone', 1, objCx, objCy);
          this.spawnDrop('iron_ore', 2 + bonus, objCx, objCy);
        } else if (obj.type === 'coal_rock') {
          this.spawnDrop('stone', 1, objCx, objCy);
          this.spawnDrop('coal', 2 + bonus, objCx, objCy);
        } else {
          this.spawnDrop('stone', 2, objCx, objCy);
          this.spawnDrop('crystal', 1 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
        }
        this.gainSkillXp('mining', 22);
      }
    } else if (obj.type === 'berry_bush' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.22;
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('berry', 2 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
      this.advanceQuest('eat', undefined, 1);
    } else if (obj.type === 'fiber_tuft') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('fiber', 2, objCx, objCy);
      if (Math.random() < 0.22) this.spawnDrop('wheat_seed', 1, objCx, objCy);
    } else if (obj.type === 'wildflower') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('wildflower', 1, objCx, objCy);
    } else if (obj.type === 'mushroom') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('mushroom', 1, objCx, objCy);
    }

    this.emitHud();
  }

  private tryAttackMonster(): boolean {
    const { dx, dy } = this.dirOffset();
    const reachX = this.player.x + dx * 22;
    const reachY = this.player.y + dy * 22;
    let hit = false;
    const weaponDef = this.equipment.weapon ? ITEMS[this.equipment.weapon.item] : null;
    const baseDmg = (weaponDef?.damage ?? 8) + (this.skills.combat.level - 1) * 3;

    // Attack The Stalker (resistant to starter wooden weapons!)
    if (this.stalker && this.stalker.active) {
      if (Math.hypot(this.stalker.x - reachX, this.stalker.y - reachY) <= 44 || Math.hypot(this.stalker.x - this.player.x, this.stalker.y - this.player.y) <= 42) {
        hit = true;
        const wItem = this.equipment.weapon?.item;
        const isStarter = !wItem || wItem === 'wooden_sword';
        if (isStarter) {
          this.spawnFloatingText(this.stalker.x, this.stalker.y - 52, 'RESIST!', '#b88cff');
          this.showToast('Starter weapons barely scratch The Stalker! Craft a Stone or Crystal Blade.');
        } else {
          const dmg = wItem === 'crystal_blade' ? Math.round(baseDmg * 1.4) : Math.round(baseDmg * 0.65);
          this.stalker.hp -= dmg;
          this.stalker.hurtTimer = 0.22;
          this.stalker.behavior = 'recoiling';
          this.shakeTimer = 0.14;
          this.shakeStrength = 3.5;
          this.spawnFloatingText(this.stalker.x, this.stalker.y - 54, `-${dmg}`, '#e0aaff');
          this.spawnParticles(this.stalker.x, this.stalker.y - 26, '#8d5ef2', 12, 75);
          if (this.stalker.hp <= 0) {
            this.spawnDrop('shadow_relic', 1, this.stalker.x, this.stalker.y);
            this.spawnDrop('crystal', 3, this.stalker.x, this.stalker.y);
            this.stalker = null;
            this.journal.stalkerSurvived += 1;
            this.unlockAchievement('stalker_survive');
            sound.playAchievement();
            this.showBanner('boss', 'The Stalker Banished!', 'Its shadow shatters into a glowing Shadow Relic.');
          }
        }
      }
    }

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (Math.hypot(m.x - reachX, m.y - reachY) <= 38 || Math.hypot(m.x - this.player.x, m.y - this.player.y) <= 36) {
        hit = true;
        m.hp -= baseDmg;
        m.hurtTimer = 0.16;
        m.aggro = true;
        this.shakeTimer = Math.max(this.shakeTimer, 0.08);
        this.shakeStrength = 2.2;
        const kDist = Math.max(1, Math.hypot(m.x - this.player.x, m.y - this.player.y));
        m.vx = ((m.x - this.player.x) / kDist) * (MONSTER_DEFS[m.kind].isBoss ? 65 : 140);
        m.vy = ((m.y - this.player.y) / kDist) * (MONSTER_DEFS[m.kind].isBoss ? 65 : 140);
        this.spawnFloatingText(m.x, m.y - 26, `-${baseDmg}`, '#ff9494');
        this.spawnParticles(m.x, m.y - 12, '#ff7d7d', 7, 65);
        if (m.hp <= 0) {
          const def = MONSTER_DEFS[m.kind];
          for (const drop of def.drops) {
            if (Math.random() <= drop.chance) {
              const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
              this.spawnDrop(drop.item, count, m.x, m.y);
            }
          }
          if (!this.journal.monsters.includes(m.kind)) this.journal.monsters.push(m.kind);
          this.journal.totalSlain += 1;
          this.gainSkillXp('combat', def.xp);
          this.advanceQuest('kill', undefined, 1);
          if (def.isBoss) {
            this.journal.bossesDefeated += 1;
            this.advanceQuest('boss', undefined, 1);
            this.unlockAchievement('fearless');
            this.showBanner('boss', 'Ruin Guardian Defeated!', 'You claimed the Guardian Core & conquered the Ancient Ruins!');
          }
          this.monsters.splice(i, 1);
          sound.playBreak();
        }
      }
    }

    // Hunt passive wildlife (rabbit, chicken, deer) for meat & hide
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (Math.hypot(a.x - reachX, a.y - reachY) <= 32 || Math.hypot(a.x - this.player.x, a.y - this.player.y) <= 30) {
        hit = true;
        a.hp -= baseDmg;
        a.hurtTimer = 0.18;
        a.fleeTimer = 3.2;
        this.spawnFloatingText(a.x, a.y - 22, `-${baseDmg}`, '#ffbe7b');
        this.spawnParticles(a.x, a.y - 8, '#f5c299', 6, 55);
        if (a.hp <= 0) {
          this.spawnDrop('raw_meat', a.kind === 'deer' ? 2 : 1, a.x, a.y);
          if (a.kind === 'deer' || Math.random() < 0.55) this.spawnDrop('leather', 1, a.x, a.y);
          this.animals.splice(i, 1);
          sound.playBreak();
        }
      }
    }

    if (hit) {
      this.player.swingKind = 'sword';
      this.player.swingTimer = this.player.swingDuration;
      this.consumeToolDurability('weapon');
      sound.playHit();
      this.emitHud();
    }
    return hit;
  }

  private warnLowStamina(): void {
    if (this.player.exhaustedNoticeTimer <= 0) {
      this.player.exhaustedNoticeTimer = 2.0;
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Low Stamina!', '#ffb86b');
      this.showToast('Low stamina! Eat food or rest at campfire.');
    }
  }

  private destroyObject(obj: WorldObject): void {
    this.chunks.removeObject(obj);
    removeWorldObject(this.world, obj.id);
    this.objectById.delete(obj.id);
    const key = `${obj.tx},${obj.ty}`;
    if (this.addedObjectMap.has(key)) this.addedObjectMap.delete(key);
    else this.removedObjectKeys.add(key);
  }

  private spawnDrop(item: ItemId, count: number, x: number, y: number, initialCooldown = 0): void {
    const def = ITEMS[item];
    const important = def.rarity === 'rare' || def.rarity === 'epic' || item === 'wedding_ring';
    // Merge into an existing nearby stack of the same item to avoid entity bloat
    if (def.maxStack > 1) {
      for (const d of this.drops) {
        if (d.item === item && d.count < def.maxStack && Math.hypot(d.x - x, d.y - y) < 28) {
          const take = Math.min(def.maxStack - d.count, count);
          d.count += take;
          count -= take;
          if (count <= 0) return;
        }
      }
    }
    // Cap total dropped item entities cleanly (never evict rare/important items first)
    if (this.drops.length >= MAX_DROPS) {
      const evictIdx = this.drops.findIndex((d) => !d.important);
      if (evictIdx !== -1) this.drops.splice(evictIdx, 1);
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = 34 + Math.random() * 20;
    this.drops.push({
      id: this.nextDropId++,
      item,
      count,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      z: 8,
      vz: 112,
      age: 0,
      pickupCooldown: initialCooldown,
      important,
    });
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number): void {
    const actualCount = this.lowFx ? Math.max(2, Math.floor(count * 0.45)) : count;
    for (let i = 0; i < actualCount; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 24,
        size: Math.random() > 0.5 ? 3 : 2,
        color,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.32,
        gravity: 165,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    if (this.floatingTexts.length >= MAX_FLOATING_TEXTS) this.floatingTexts.shift();
    this.floatingTexts.push({ x, y, text, color, life: 0, maxLife: 1.05 });
  }

  private dirOffset(): { dx: number; dy: number } {
    switch (this.player.dir) {
      case 'up':
        return { dx: 0, dy: -1 };
      case 'down':
        return { dx: 0, dy: 1 };
      case 'left':
        return { dx: -1, dy: 0 };
      case 'right':
        return { dx: 1, dy: 0 };
    }
  }

  private makeTarget(info: Omit<TargetInfo, 'shortLabel'>): TargetInfo {
    return { ...info, shortLabel: getShortActionLabel(info.actionType, info.label) };
  }

  private evaluateObjectTarget(obj: WorldObject): TargetInfo | null {
    const { tx, ty } = obj;
    const activeSlot = this.inventory[this.selectedSlot];
    if (obj.type === 'lilypad' || obj.type === 'reed' || obj.type === 'ruin_pillar') return null;

    if (obj.type === 'campfire' || obj.type === 'large_bonfire') {
      const maxFuel = obj.maxFuel ?? CAMPFIRE_MAX_FUEL;
      if ((obj.fuel ?? 0) <= 0 || (activeSlot?.item === 'wood' && (obj.fuel ?? 0) < maxFuel - 10)) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Add Wood (Fuel)', actionType: 'fuel' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Cook by Fire', actionType: 'station', station: 'cooking' });
    }
    if (obj.type === 'wooden_gate' || obj.type === 'stone_gate') {
      if (obj.hp < obj.maxHp && activeSlot && (activeSlot.item === 'wood' || activeSlot.item === 'stone')) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Repair Gate', actionType: 'repair' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: obj.isOpen ? 'Close Gate' : 'Open Gate', actionType: 'gate' });
    }
    if (obj.type === 'wooden_wall' || obj.type === 'stone_wall' || obj.type === 'wooden_fence' || obj.type === 'defensive_spikes') {
      if (obj.hp < obj.maxHp) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Repair Defense', actionType: 'repair' });
      }
      return null;
    }
    if (obj.type === 'watchtower') {
      return this.makeTarget({
        objectId: obj.id,
        tx,
        ty,
        label: this.player.lookoutActive ? 'Exit Lookout' : 'Lookout View',
        actionType: 'watchtower',
      });
    }
    if (obj.type === 'bench') {
      if (this.player.sitting && this.sittingBenchPos?.objectId === obj.id) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Stand Up', actionType: 'bench_stand' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Sit & Rest', actionType: 'sit' });
    }
    if (obj.type === 'oak_tree') {
      if (obj.hasFruit) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Apples', actionType: 'pick_fruit' });
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Oak Tree', actionType: 'chop' });
    }
    switch (obj.type) {
      case 'pine_tree':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Pine Tree', actionType: 'chop' });
      case 'log':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Log', actionType: 'chop' });
      case 'rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Stone', actionType: 'mine' });
      case 'iron_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Iron Ore', actionType: 'mine' });
      case 'coal_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Coal', actionType: 'mine' });
      case 'ore_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Crystal Ore', actionType: 'mine' });
      case 'berry_bush':
        if (obj.hasFruit) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Sunberries', actionType: 'pick_fruit' });
        return null;
      case 'fiber_tuft':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Gather Fiber', actionType: 'forage' });
      case 'wildflower':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Flower', actionType: 'forage' });
      case 'mushroom':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Mushroom', actionType: 'forage' });
      case 'wooden_house':
      case 'stone_house':
        return this.makeTarget({
          objectId: obj.id,
          tx,
          ty,
          label: 'Enter House',
          actionType: 'enter_door',
          interiorId: `player_h_${tx}_${ty}`,
        });
      case 'workbench':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' });
      case 'furnace':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Use Furnace', actionType: 'station', station: 'furnace' });
      case 'cooking_station':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' });
      case 'chest':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Open Chest', actionType: 'chest', chestId: obj.chestId });
      case 'treasure_chest':
        if (!obj.opened) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Open Treasure!', actionType: 'treasure' });
        return null;
      case 'shrine':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Restore Energy', actionType: 'rest' });
      case 'signpost':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Read Sign', actionType: 'read' });
    }
    return null;
  }

  private evaluateTargetForTile(tx: number, ty: number): TargetInfo | null {
    if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) return null;
    const tcx = (tx + 0.5) * TILE_SIZE;
    const tcy = (ty + 0.5) * TILE_SIZE;
    if (Math.hypot(this.npc.x - tcx, this.npc.y - tcy) < 24) {
      return this.makeTarget({ objectId: null, tx, ty, label: 'Talk / Shop (Rowan)', actionType: 'npc' });
    }
    for (const v of this.village.villagers) {
      if (v.marriedToPlayer) continue;
      if (Math.hypot(v.x - tcx, v.y - tcy) < 22) {
        return this.makeTarget({
          objectId: null,
          tx,
          ty,
          label: `Trade: ${v.name} (${v.profession})`,
          actionType: 'villager',
          villagerId: v.id,
        });
      }
    }
    // Check completed village buildings (enterable doors & repairs!)
    for (const b of this.village.buildings) {
      if (b.stage >= 4 && Math.abs(b.tx - tx) <= 1 && Math.abs(b.ty - ty) <= 1) {
        if (b.hp < b.maxHp) {
          return this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: `Repair ${b.type.replace('_', ' ')}`, actionType: 'repair_building', buildingId: b.id });
        }
        if (b.interiorId && isEnterableVillageBuilding(b.type)) {
          return this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: 'Enter House', actionType: 'enter_door', interiorId: b.interiorId });
        }
      }
    }

    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;

    // 1) If holding a buildable/placeable item and tile is empty/non-water, show build preview
    if (activeDef && (activeDef.placesObject || activeDef.placesTile !== undefined)) {
      const canPlace =
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        (activeDef.placesTile !== undefined || objId === -1);
      if (canPlace || !obj) {
        return this.makeTarget({ objectId: null, tx, ty, label: canPlace ? `Build ${activeDef.name}` : `Blocked`, actionType: 'place' });
      }
    }

    // 2) Farm plot checks
    const fp = this.farmPlots.get(`${tx},${ty}`);
    if (fp && fp.cropId) {
      const cropDef = CROPS[fp.cropId];
      if (fp.progress >= cropDef.growDays) {
        return this.makeTarget({ objectId: null, tx, ty, label: `Harvest ${cropDef.name}`, actionType: 'harvest' });
      }
      if (activeSlot?.item === 'fertilizer' && !fp.fertilized) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Crop', actionType: 'fertilize' });
      }
      if (!fp.watered && this.equipment.watering_can) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Water Crop', actionType: 'water' });
      }
    } else if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
      if (activeDef?.cropId) {
        return this.makeTarget({ objectId: null, tx, ty, label: `Plant ${CROPS[activeDef.cropId].name}`, actionType: 'plant' });
      }
      if (activeSlot?.item === 'fertilizer') {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Soil', actionType: 'fertilize' });
      }
      if (!fp?.watered && this.equipment.watering_can) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Water Soil', actionType: 'water' });
      }
    }

    // 3) Ground drops on this tile
    for (const d of this.drops) {
      if (Math.hypot(d.x - tcx, d.y - tcy) < 22) {
        return this.makeTarget({
          objectId: null,
          dropId: d.id,
          tx,
          ty,
          label: `Collect ${ITEMS[d.item].name}`,
          actionType: 'collect_drop',
        });
      }
    }

    // 4) Water interactions
    if (isWaterTile(tile)) {
      if (tile === TileType.DEEP_WATER && (this.player.isSwimming || this.player.inBoat)) {
        const ptx = Math.floor(this.player.x / TILE_SIZE);
        const pty = Math.floor(this.player.y / TILE_SIZE);
        if (Math.abs(tx - ptx) <= 1 && Math.abs(ty - pty) <= 1) {
          return this.makeTarget({ objectId: null, tx, ty, label: 'Dive Underwater', actionType: 'dive' });
        }
      }
      if (this.player.thirst < 88 || this.player.waterCanCharges < this.player.maxWaterCanCharges) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Drink & Refill Can', actionType: 'drink' });
      }
      if (this.equipment.fishing_rod) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fish', actionType: 'fish' });
      }
    }

    // 5) World object interactions
    if (obj) {
      const objTarget = this.evaluateObjectTarget(obj);
      if (objTarget) return objTarget;
    }

    // 6) Till soil on explicitly tapped soil tile (when Hoe is equipped in equipment slot)
    //    or when holding a farming item (Hoe / Seed / Fertilizer) — never overrides build items.
    const isSelectedTileTap = Boolean(this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty);
    if (
      this.equipment.hoe &&
      (this.isFarmingModeActive() || isSelectedTileTap) &&
      objId === -1 &&
      (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.DIRT)
    ) {
      return this.makeTarget({ objectId: null, tx, ty, label: 'Till Soil', actionType: 'till' });
    }
    return null;
  }

  private getSelectedTileInfo(): SelectedTileInfo | null {
    if (!this.selectedTile) return null;
    const { tx, ty } = this.selectedTile;
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    const isBuildPreview = Boolean(activeDef && (activeDef.placesObject || activeDef.placesTile !== undefined));
    const isMovePreview = this.interactionMode === 'move' && Boolean(this.movingBuilding);
    const isDemolishTarget = this.interactionMode === 'demolish';
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    const t = this.evaluateTargetForTile(tx, ty);
    const distOk = Math.hypot((tx + 0.5) * TILE_SIZE - this.player.x, (ty + 0.5) * TILE_SIZE - this.player.y) <= TILE_SIZE * 4.2;
    const canManageBuilding = Boolean(
      !this.activeInteriorId &&
        ((obj && MANAGED_BUILDINGS.has(obj.type)) || tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL)
    );

    let valid = Boolean(t) && (distOk || t?.actionType === 'watchtower');
    let label = t?.label ?? null;
    if (isDemolishTarget) {
      valid = canManageBuilding;
      label = canManageBuilding
        ? `Demolish ${obj ? this.formatObjectName(obj.type) : 'Farm Plot'}`
        : 'Select a building or farm plot';
    } else if (isMovePreview) {
      valid =
        distOk &&
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        objId === -1;
      label = valid
        ? `Place ${this.formatObjectName(this.movingBuilding!.type)}`
        : 'Blocked tile';
    } else if (this.interactionMode === 'move') {
      valid = Boolean(obj && MANAGED_BUILDINGS.has(obj.type) && this.addedObjectMap.has(`${tx},${ty}`));
      label = valid && obj ? `Move ${this.formatObjectName(obj.type)}` : 'Select your building';
    } else if (isBuildPreview) {
      valid =
        distOk &&
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        (activeDef?.placesTile !== undefined || objId === -1);
      label = t?.label ?? 'Blocked';
    }

    const fuelPct =
      obj && (obj.type === 'campfire' || obj.type === 'large_bonfire') && obj.maxFuel
        ? Math.round(((obj.fuel ?? 0) / obj.maxFuel) * 100)
        : undefined;
    const hpPct =
      obj &&
      (obj.type === 'wooden_wall' ||
        obj.type === 'stone_wall' ||
        obj.type === 'wooden_gate' ||
        obj.type === 'stone_gate' ||
        obj.type === 'wooden_fence' ||
        obj.type === 'defensive_spikes' ||
        MANAGED_BUILDINGS.has(obj.type)) &&
      obj.maxHp > 0
        ? Math.round((obj.hp / obj.maxHp) * 100)
        : undefined;

    return {
      tx,
      ty,
      valid,
      label,
      actionType: t?.actionType ?? null,
      isBuildPreview: isBuildPreview && this.interactionMode === 'normal',
      isMovePreview,
      isDemolishTarget,
      canManageBuilding,
      previewItem: isBuildPreview && activeSlot ? activeSlot.item : null,
      objectId: obj?.id ?? null,
      fuelPct,
      hpPct,
    };
  }

  private findInteractTarget(): TargetInfo | null {
    // 1) While sitting on a bench, Stand Up is the sole contextual USE action
    if (this.player.sitting && this.sittingBenchPos) {
      return this.makeTarget({
        objectId: this.sittingBenchPos.objectId,
        tx: this.sittingBenchPos.tx,
        ty: this.sittingBenchPos.ty,
        label: 'Stand Up',
        actionType: 'bench_stand',
      });
    }

    // Interior interactions: exit door, bed, chest, workbench, cooking station, furniture placement
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (!intr) return null;
      const door = getDoorTile(intr);
      const px = this.player.x;
      const py = this.player.y;
      if (this.selectedTile) {
        const stx = this.selectedTile.tx;
        const sty = this.selectedTile.ty;
        if (stx === door.tx && sty === door.ty) {
          return this.makeTarget({ objectId: null, tx: door.tx, ty: door.ty, label: 'Exit House', actionType: 'exit_door' });
        }
        const furn = intr.furniture.find((f) => f.tx === stx && f.ty === sty && f.kind !== 'rug');
        if (furn) {
          if (isBedKind(furn.kind)) {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: `Sleep (${getFurnitureLabel(furn.kind)})`, actionType: 'sleep_bed', interiorId: intr.id, furnitureId: furn.id });
          }
          if (furn.kind === 'chest' && furn.chestId) {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: furn.ownedByVillage ? 'Inspect Villager Chest' : 'Open Chest', actionType: 'interior_chest', chestId: furn.chestId });
          }
          if (furn.kind === 'workbench') {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' });
          }
          if (furn.kind === 'cooking_station' || furn.kind === 'fireplace') {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' });
          }
        }
        const slot = this.inventory[this.selectedSlot];
        const kind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
        if (intr.ownerType === 'player' && kind && stx >= 1 && stx < intr.roomW - 1 && sty >= 2 && sty < intr.roomH - 1 && !intr.furniture.some((f) => f.kind !== 'rug' && f.tx === stx && f.ty === sty)) {
          return this.makeTarget({ objectId: null, tx: stx, ty: sty, label: `Place ${getFurnitureLabel(kind)}`, actionType: 'place' });
        }
      }
      // Proximity interior targets
      if (Math.hypot((door.tx + 0.5) * TILE_SIZE - px, (door.ty + 0.5) * TILE_SIZE - py) < 38) {
        return this.makeTarget({ objectId: null, tx: door.tx, ty: door.ty, label: 'Exit House', actionType: 'exit_door' });
      }
      for (const f of intr.furniture) {
        if (f.kind === 'rug') continue;
        if (Math.hypot((f.tx + 0.5) * TILE_SIZE - px, (f.ty + 0.5) * TILE_SIZE - py) < 42) {
          if (isBedKind(f.kind)) {
            return this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: `Sleep (${getFurnitureLabel(f.kind)})`, actionType: 'sleep_bed', interiorId: intr.id, furnitureId: f.id });
          }
          if (f.kind === 'chest' && f.chestId) {
            return this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: f.ownedByVillage ? 'Inspect Villager Chest' : 'Open Chest', actionType: 'interior_chest', chestId: f.chestId });
          }
          if (f.kind === 'workbench') {
            return this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' });
          }
          if (f.kind === 'cooking_station' || f.kind === 'fireplace') {
            return this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' });
          }
        }
      }
      return null;
    }

    // 2) Player's tapped/selected tile always takes top priority
    if (this.selectedTile) {
      return this.evaluateTargetForTile(this.selectedTile.tx, this.selectedTile.ty);
    }

    const px = this.player.x;
    const py = this.player.y;
    const candidates: { target: TargetInfo; tier: number; dist: number }[] = [];
    const pushCandidate = (target: TargetInfo | null, dist: number) => {
      if (!target || target.actionType === 'place') return;
      candidates.push({ target, tier: getTargetPriorityTier(target.actionType), dist });
    };

    // Elder Rowan
    const npcDist = Math.hypot(this.npc.x - px, this.npc.y - py);
    if (npcDist <= 48) {
      pushCandidate(
        this.makeTarget({
          objectId: null,
          tx: Math.floor(this.npc.x / TILE_SIZE),
          ty: Math.floor(this.npc.y / TILE_SIZE),
          label: 'Talk / Shop (Rowan)',
          actionType: 'npc',
        }),
        npcDist
      );
    }

    // Autonomous villagers
    for (const v of this.village.villagers) {
      if (v.marriedToPlayer) continue;
      const vd = Math.hypot(v.x - px, v.y - py);
      if (vd <= 46) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            tx: Math.floor(v.x / TILE_SIZE),
            ty: Math.floor(v.y / TILE_SIZE),
            label: `Trade: ${v.name} (${v.profession})`,
            actionType: 'villager',
            villagerId: v.id,
          }),
          vd
        );
      }
    }

    // Nearby enterable village building doors & damaged building repair
    for (const b of this.village.buildings) {
      if (b.stage >= 4) {
        const bx = (b.tx + 0.5) * TILE_SIZE;
        const by = (b.ty + 0.9) * TILE_SIZE;
        const bd = Math.hypot(bx - px, by - py);
        if (bd <= 54) {
          if (b.hp < b.maxHp) {
            pushCandidate(this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: `Repair ${b.type.replace('_', ' ')}`, actionType: 'repair_building', buildingId: b.id }), bd);
          } else if (b.interiorId && isEnterableVillageBuilding(b.type)) {
            pushCandidate(this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: 'Enter House', actionType: 'enter_door', interiorId: b.interiorId }), bd);
          }
        }
      }
    }

    // Nearby ground drops
    for (const d of this.drops) {
      const dd = Math.hypot(d.x - px, d.y - py);
      if (dd <= 46) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            dropId: d.id,
            tx: Math.floor(d.x / TILE_SIZE),
            ty: Math.floor(d.y / TILE_SIZE),
            label: `Collect ${ITEMS[d.item].name}`,
            actionType: 'collect_drop',
          }),
          dd
        );
      }
    }

    // Nearby world objects within flexible world-pixel interaction radii (separate from collision!)
    const ptx = Math.floor(px / TILE_SIZE);
    const pty = Math.floor(py / TILE_SIZE);
    this.chunks.forEachVisibleObject(ptx - 2, ptx + 2, pty - 2, pty + 2, (obj) => {
      const ocx = (obj.tx + 0.5) * TILE_SIZE;
      const ocy = (obj.ty + 0.5) * TILE_SIZE;
      const dist = Math.hypot(ocx - px, ocy - py);
      if (dist <= getObjectInteractRadius(obj.type)) {
        pushCandidate(this.evaluateObjectTarget(obj), dist);
      }
    });

    // Nearby farm plots (harvest / water / plant / fertilize)
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) continue;
        const tcx = (tx + 0.5) * TILE_SIZE;
        const tcy = (ty + 0.5) * TILE_SIZE;
        const dist = Math.hypot(tcx - px, tcy - py);
        if (dist > 44) continue;
        const fp = this.farmPlots.get(`${tx},${ty}`);
        const tile = this.world.tiles[ty * this.world.width + tx];
        if (fp && fp.cropId) {
          const cropDef = CROPS[fp.cropId];
          if (fp.progress >= cropDef.growDays) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: `Harvest ${cropDef.name}`, actionType: 'harvest' }), dist);
          } else if (activeSlot?.item === 'fertilizer' && !fp.fertilized) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Crop', actionType: 'fertilize' }), dist);
          } else if (!fp.watered && this.equipment.watering_can) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Water Crop', actionType: 'water' }), dist);
          }
        } else if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
          if (activeDef?.cropId) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: `Plant ${CROPS[activeDef.cropId].name}`, actionType: 'plant' }), dist);
          } else if (activeSlot?.item === 'fertilizer') {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Soil', actionType: 'fertilize' }), dist);
          } else if (!fp?.watered && this.equipment.watering_can) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Water Soil', actionType: 'water' }), dist);
          }
        }
      }
    }

    // Water interaction (dive underwater in deep water, or drink/fish from shore)
    const curTile = this.world.tiles[pty * this.world.width + ptx];
    if (curTile === TileType.DEEP_WATER && !this.player.isDiving) {
      pushCandidate(this.makeTarget({ objectId: null, tx: ptx, ty: pty, label: 'Dive Underwater', actionType: 'dive' }), 0);
    } else {
      const { dx, dy } = this.dirOffset();
      const fx = ptx + dx;
      const fy = pty + dy;
      if (fx >= 0 && fy >= 0 && fx < this.world.width && fy < this.world.height) {
        const fTile = this.world.tiles[fy * this.world.width + fx];
        if (isWaterTile(fTile)) {
          if (this.player.thirst < 88 || this.player.waterCanCharges < this.player.maxWaterCanCharges) {
            pushCandidate(this.makeTarget({ objectId: null, tx: fx, ty: fy, label: 'Drink & Refill Can', actionType: 'drink' }), 26);
          } else if (this.equipment.fishing_rod) {
            pushCandidate(this.makeTarget({ objectId: null, tx: fx, ty: fy, label: 'Fish', actionType: 'fish' }), 30);
          }
        }
      }
    }

    // Till soil via proximity USE ONLY when player is actively in farming mode (holding Hoe / Seed / Fertilizer)
    if (this.equipment.hoe && this.isFarmingModeActive()) {
      const { dx, dy } = this.dirOffset();
      const tx = ptx + dx;
      const ty = pty + dy;
      if (tx >= 0 && ty >= 0 && tx < this.world.width && ty < this.world.height) {
        const idx = ty * this.world.width + tx;
        const tile = this.world.tiles[idx];
        const objId = this.world.objectGrid[idx];
        if (objId === -1 && (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.DIRT)) {
          pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Till Soil', actionType: 'till' }), 28);
        }
      }
    }

    // Hostile monster in close attack range (only when no higher-priority interaction takes precedence)
    for (const m of this.monsters) {
      const md = Math.hypot(m.x - px, m.y - py);
      if (md <= 50) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            tx: Math.floor(m.x / TILE_SIZE),
            ty: Math.floor(m.y / TILE_SIZE),
            label: `Attack ${MONSTER_DEFS[m.kind].name}`,
            actionType: 'attack',
          }),
          md
        );
      }
    }
    if (this.stalker?.active) {
      const sd = Math.hypot(this.stalker.x - px, this.stalker.y - py);
      if (sd <= 52) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            tx: Math.floor(this.stalker.x / TILE_SIZE),
            ty: Math.floor(this.stalker.y / TILE_SIZE),
            label: 'Attack The Stalker',
            actionType: 'attack',
          }),
          sd
        );
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => (a.tier !== b.tier ? a.tier - b.tier : a.dist - b.dist));
    return candidates[0].target;
  }

  private isSolidAt(x: number, y: number): boolean {
    const pBox = getPlayerCollider(x, y);
    if (
      pBox.left < 0 ||
      pBox.top < 0 ||
      pBox.right > this.world.width * TILE_SIZE ||
      pBox.bottom > this.world.height * TILE_SIZE
    ) {
      return true;
    }
    const minTx = Math.max(0, Math.floor(pBox.left / TILE_SIZE) - 1);
    const maxTx = Math.min(this.world.width - 1, Math.floor(pBox.right / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor(pBox.top / TILE_SIZE) - 1);
    const maxTy = Math.min(this.world.height - 1, Math.floor(pBox.bottom / TILE_SIZE) + 1);
    let blocked = false;
    this.chunks.forEachVisibleObject(minTx, maxTx, minTy, maxTy, (obj) => {
      if (blocked) return;
      const oBox = getObjectCollider(obj);
      if (oBox && aabbOverlap(pBox, oBox)) {
        blocked = true;
      }
    });
    return blocked;
  }

  /**
   * Sliding collision resolution with gentle corner-nudge so diagonal movement
   * glides effortlessly around tree trunks, rocks, and narrow gaps.
   */
  private movePlayerWithSlide(dx: number, dy: number): void {
    const MAX_NUDGE = 6;
    if (dx !== 0) {
      const nextX = this.player.x + dx;
      if (!this.isSolidAt(nextX, this.player.y)) {
        this.player.x = nextX;
      } else if (dy === 0) {
        // Pure horizontal move clipped a corner — nudge softly up/down to slide around
        for (let step = 1; step <= MAX_NUDGE; step++) {
          if (!this.isSolidAt(nextX, this.player.y - step)) {
            this.player.x = nextX;
            this.player.y -= Math.min(step, Math.abs(dx) * 0.65);
            break;
          }
          if (!this.isSolidAt(nextX, this.player.y + step)) {
            this.player.x = nextX;
            this.player.y += Math.min(step, Math.abs(dx) * 0.65);
            break;
          }
        }
      }
    }
    if (dy !== 0) {
      const nextY = this.player.y + dy;
      if (!this.isSolidAt(this.player.x, nextY)) {
        this.player.y = nextY;
      } else if (dx === 0) {
        // Pure vertical move clipped a corner — nudge softly left/right to slide around
        for (let step = 1; step <= MAX_NUDGE; step++) {
          if (!this.isSolidAt(this.player.x - step, nextY)) {
            this.player.y = nextY;
            this.player.x -= Math.min(step, Math.abs(dy) * 0.65);
            break;
          }
          if (!this.isSolidAt(this.player.x + step, nextY)) {
            this.player.y = nextY;
            this.player.x += Math.min(step, Math.abs(dy) * 0.65);
            break;
          }
        }
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    sound.unlock();

    if (this.modalOpen) {
      if (code === 'Escape' || code === 'KeyI' || code === 'Tab' || code === 'KeyB' || code === 'KeyC') {
        this.onOpenModal?.('none');
      }
      return;
    }

    if (this.mode === 'PLAYING') {
      if (code === 'KeyE' || code === 'Space' || code === 'Enter') this.triggerInteract();
      else if (code === 'KeyQ') this.triggerDodge();
      else if (code.startsWith('Digit')) {
        const num = parseInt(code.slice(5), 10);
        if (num >= 1 && num <= HOTBAR_SIZE) this.setSelectedSlot(num - 1);
      } else if (code === 'KeyI' || code === 'Tab' || code === 'KeyB') this.onOpenModal?.('inventory');
      else if (code === 'KeyK') this.openCraftingStation('hand');
      else if (code === 'KeyV') this.onOpenModal?.('village');
      else if (code === 'KeyJ') this.onOpenModal?.('quests');
      else if (code === 'KeyM') this.onOpenModal?.('map');
      else if (code === 'KeyC') this.onOpenModal?.('customize');
      else if (code === 'Escape') this.setMode('PAUSED');
      else if (code === 'KeyF') this.useSlot(this.selectedSlot);
    } else if (this.mode === 'PAUSED' && code === 'Escape') {
      this.setMode('PLAYING');
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private centerCameraImmediate(): void {
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const worldPxW = this.world.width * TILE_SIZE;
    const worldPxH = this.world.height * TILE_SIZE;
    this.camX = Math.max(0, Math.min(worldPxW - viewWWorld, this.player.x - viewWWorld / 2));
    this.camY = Math.max(0, Math.min(worldPxH - viewHWorld, this.player.y - viewHWorld / 2));
  }

  private update(dt: number): void {
    this.worldAnimTime += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) {
        this.toast = null;
        this.emitHud();
      }
    }
    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) {
        this.banner = null;
        this.emitHud();
      }
    }

    if (this.sleepFade > 0) {
      if (this.sleepCallback) {
        this.sleepFade += dt * 1.4;
        if (this.sleepFade >= 1) {
          this.sleepFade = 1;
          const cb = this.sleepCallback;
          this.sleepCallback = null;
          cb();
        }
      } else {
        this.sleepFade = Math.max(0, this.sleepFade - dt * 1.1);
      }
    }

    this.updateCritters(dt);
    this.updateAmbientParticles(dt);
    this.updateParticles(dt);

    if (this.mode === 'TITLE') {
      const viewWWorld = this.viewWidth / this.pixelScale;
      const viewHWorld = this.viewHeight / this.pixelScale;
      this.camX = this.player.x + Math.sin(this.worldAnimTime * 0.22) * 38 - viewWWorld / 2;
      this.camY = this.player.y - 16 + Math.cos(this.worldAnimTime * 0.17) * 20 - viewHWorld / 2;
      return;
    }

    if (this.mode !== 'PLAYING') return;

    // Day/night time progression (extended atmospheric nights + adjustable timeSpeed)
    const nightNow = isNightHour(this.minute);
    const rateMul = this.timeSpeed * (nightNow ? NIGHT_TIME_MULTIPLIER : 1);
    this.timeAccum += dt * GAME_MINUTES_PER_SECOND * rateMul;
    if (this.timeAccum >= 1) {
      const whole = Math.floor(this.timeAccum);
      this.timeAccum -= whole;
      this.minute += whole;
      if (this.minute >= 1440) {
        this.minute -= 1440;
        this.day += 1;
        const sIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
        const newSeason = SEASONS[sIdx];
        if (newSeason !== this.season) {
          this.season = newSeason;
          this.showToast(`A new season begins: ${this.season}!`);
        }
        this.regrowDailyResources();
        this.showToast(`${this.season}, Day ${this.day}`);
      }
    }

    // Track dusk/dawn transitions for survival progression & village raid nights
    const isNight = isNightHour(this.minute);
    if (isNight && !this.lastWasNight) {
      this.lastWasNight = true;
      if (this.day >= 3 && this.day % 3 === 0) {
        this.village.raidActive = true;
        this.village.raidTimer = 95;
        this.showBanner('raid', 'Village Raid Night!', 'Monsters gather around Elaria Village. Seek light or help defend!');
      } else {
        this.showToast('Night has fallen. Stay near a lit campfire!');
      }
    } else if (!isNight && this.lastWasNight) {
      this.lastWasNight = false;
      this.village.raidActive = false;
      this.village.raidTimer = 0;
      this.onNightSurvived();
    }

    // Dynamic weather progression & auto-watering during rain/storm
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weather = this.pickNextWeather();
      this.weatherTimer = 85 + Math.random() * 55;
      if (this.weather === 'rain' || this.weather === 'storm') {
        for (const fp of this.farmPlots.values()) {
          fp.watered = true;
          this.world.tiles[fp.ty * this.world.width + fp.tx] = TileType.WATERED_SOIL;
          this.chunks.markTileDirty(fp.tx, fp.ty);
        }
        this.showToast(this.weather === 'storm' ? 'Storm approaching — crops watered!' : 'Rain began — crops watered!');
      }
    }
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.5);
    if (this.weather === 'storm' && Math.random() < dt * 0.08) {
      this.lightningFlash = 0.72;
      sound.playThunder();
    }

    // Campfire & Bonfire fuel burn + soft crackle (spatial nearby lights only for crackle!)
    this.fireCrackleTimer -= dt;
    for (const obj of this.world.objects) {
      if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) {
        obj.fuel = Math.max(0, (obj.fuel ?? 0) - dt);
      }
      if (obj.shakeTimer > 0) obj.shakeTimer = Math.max(0, obj.shakeTimer - dt);
      if (obj.flashTimer > 0) obj.flashTimer = Math.max(0, obj.flashTimer - dt);
    }
    if (this.fireCrackleTimer <= 0) {
      let playedCrackle = false;
      this.chunks.forEachNearbyLight(this.player.x, this.player.y, 170, (obj) => {
        if (playedCrackle) return;
        if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) {
          if (Math.hypot((obj.tx + 0.5) * TILE_SIZE - this.player.x, (obj.ty + 0.5) * TILE_SIZE - this.player.y) < 160) {
            this.fireCrackleTimer = 1.8 + Math.random() * 1.4;
            sound.playFireCrackle();
            playedCrackle = true;
          }
        }
      });
    }

    // Balanced gentle survival drain
    this.player.hunger = Math.max(0, this.player.hunger - dt * 0.28);
    this.player.thirst = Math.max(0, this.player.thirst - dt * 0.36);

    // Gentle real-time crop growth while watered so farming feels responsive
    for (const fp of this.farmPlots.values()) {
      if (fp.cropId && fp.watered) {
        const rate = (fp.fertilized ? 0.0085 : 0.0052) * (1 + (this.skills.farming.level - 1) * 0.08);
        const def = CROPS[fp.cropId];
        fp.progress = Math.min(def.growDays, fp.progress + dt * rate);
      }
    }

    // Fishing timer & progress bar (auto-cancelled if inside house!)
    if (this.player.fishingTimer > 0) {
      if (this.activeInteriorId) {
        this.player.fishingTimer = 0;
        this.player.fishingTarget = null;
        this.activityBar = null;
      } else {
        this.player.fishingTimer -= dt;
        this.activityBar = {
          label: 'Fishing...',
          progress: Math.max(0, Math.min(1, 1 - this.player.fishingTimer / 2.2)),
          color: '#63d1ff',
        };
        if (this.player.fishingTimer <= 0) {
          this.activityBar = null;
          const ft = this.player.fishingTarget;
          const fishBiome = ft ? biomeAt(this.world, ft.tx, ft.ty) : 'river';
          const isNightNow = isNightHour(this.minute);
          const isRaining = this.weather === 'rain' || this.weather === 'storm';
          const rareBoost =
            (this.skills.fishing.level - 1) * 0.04 +
            (isNightNow ? 0.12 : 0) +
            (isRaining ? 0.14 : 0) +
            (this.season === 'Summer' || this.season === 'Autumn' ? 0.06 : 0) +
            (fishBiome === 'lake' || fishBiome === 'secret' ? 0.08 : 0);
          const roll = Math.random();
          const caught: ItemId = roll < 0.14 + rareBoost ? 'rare_fish' : 'raw_fish';
          const label =
            caught === 'rare_fish'
              ? roll < 0.03 + (isNightNow ? 0.03 : 0)
                ? 'Legendary Midnight Koi!'
                : isNightNow
                  ? 'Night Lantern Fish'
                  : `${this.season} Rare Fish`
              : `${fishBiome === 'lake' ? 'Lake' : 'River'} Common Fish`;
          this.spawnDrop(caught, 1, this.player.x, this.player.y - 8);
          this.journal.fishCaught += 1;
          this.gainSkillXp('fishing', caught === 'rare_fish' ? 45 : 22);
          this.advanceQuest('fish', undefined, 1);
          this.consumeToolDurability('fishing_rod');
          sound.playPickup(caught === 'rare_fish');
          this.showToast(`Caught a ${label}!`);
          this.player.fishingTarget = null;
          this.emitHud();
        }
      }
    } else if (!this.player.isDiving && this.activityBar) {
      this.activityBar = null;
    }

    // Track explored map chunks (12x12 tile sectors) + spouse autonomous daily routines
    const chKey = `${Math.floor(this.player.x / (TILE_SIZE * 12))},${Math.floor(this.player.y / (TILE_SIZE * 12))}`;
    if (!this.discoveredChunks.has(chKey)) this.discoveredChunks.add(chKey);
    this.spouseScheduleAccum += dt;
    if (this.spouseScheduleAccum >= 4.0) {
      this.spouseScheduleAccum = 0;
      const phase = getDayPhase(this.minute);
      for (const spId of this.getSpouseIds()) {
        const sp = this.village.villagers.find((v) => v.id === spId);
        if (!sp) continue;
        if (phase === 'Morning') sp.spouseActivity = sp.spouseTask === 'farm' ? 'Watering garden' : 'Making breakfast & tidying';
        else if (phase === 'Night') sp.spouseActivity = 'Reading & resting at home';
        else if (phase === 'Evening') sp.spouseActivity = 'Preparing dinner & storing goods';
        else sp.spouseActivity = sp.spouseTask === 'cook' ? 'Preparing ingredients' : 'Tending home & visiting market';
      }
    }

    // Diving & underwater loot collection
    if (this.player.isDiving) {
      this.player.oxygen = Math.max(0, this.player.oxygen - dt * 16);
      this.player.diveTimer -= dt;
      this.activityBar = {
        label: 'Diving...',
        progress: Math.max(0, Math.min(1, 1 - this.player.diveTimer / 2.6)),
        color: '#45b6fe',
      };
      if (Math.random() < dt * 4) {
        this.spawnParticles(this.player.x + (Math.random() - 0.5) * 12, this.player.y - 6, '#b8ebff', 1, 22);
      }
      if (this.player.oxygen <= 0) {
        this.player.isDiving = false;
        this.player.diveTimer = 0;
        this.activityBar = null;
        this.player.hp = Math.max(0, this.player.hp - 8);
        this.spawnFloatingText(this.player.x, this.player.y - 34, 'Out of Air! -8', '#63d1ff');
        sound.playHit();
        if (this.player.hp <= 0) this.handleFaint();
      } else if (this.player.diveTimer <= 0) {
        this.player.isDiving = false;
        this.activityBar = null;
        const r = Math.random();
        const found: ItemId =
          r < 0.08 ? 'pearl' : r < 0.28 ? 'coral' : r < 0.48 ? 'sunken_wood' : r < 0.72 ? 'kelp' : r < 0.88 ? 'shell' : 'raw_fish';
        this.addItem(found, 1, true);
        if (found === 'pearl') {
          this.showBanner('rare', 'Rare Discovery!', 'You salvaged a glowing Pearl from the deep!');
        } else {
          this.showToast(`Salvaged ${ITEMS[found].name}!`);
        }
        sound.playPickup(found === 'pearl' || found === 'coral');
        this.journal.divesCompleted += 1;
        this.advanceQuest('dive', undefined, 1);
        this.gainSkillXp('fishing', found === 'pearl' ? 45 : 18);
        this.unlockAchievement('deep_diver');
        this.emitHud();
      }
    } else {
      this.player.oxygen = Math.min(this.player.maxOxygen, this.player.oxygen + dt * 28);
    }

    // Current tile water check (shallow = wade, deep = swim/boat)
    const pTileX = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
    const pTileY = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
    const underTile = this.world.tiles[pTileY * this.world.width + pTileX];
    const inShallow = underTile === TileType.WATER;
    const inDeep = underTile === TileType.DEEP_WATER;

    if (!isWaterTile(underTile) && this.player.inBoat) {
      this.player.inBoat = false;
      this.showToast('Stowed boat on shore.');
    }
    this.player.inShallowWater = inShallow && !this.player.inBoat;
    this.player.isSwimming = inDeep && !this.player.inBoat;

    if (this.player.isSwimming && !this.achievements.swimmer?.unlocked) {
      this.unlockAchievement('swimmer');
    }

    // Movement & dodge roll
    let ix = this.touchVec.x;
    let iy = this.touchVec.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    if (this.player.sitting) {
      // Lock walking completely while seated — player must press USE (Stand Up) first!
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.moving = false;
      this.player.sprinting = false;
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + dt * 11);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + dt * 3.5);
    } else if (this.player.isDiving) {
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.moving = false;
    } else if (this.player.dodgeTimer > 0) {
      this.player.dodgeTimer = Math.max(0, this.player.dodgeTimer - dt);
      this.player.vx = this.player.dodgeDirX * 265;
      this.player.vy = this.player.dodgeDirY * 265;
      this.player.moving = true;
    } else {
      const wantsSprint = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const canSprint = wantsSprint && this.player.stamina > 3 && len > 0.1 && !this.player.isSwimming && !this.player.inShallowWater;
      this.player.sprinting = canSprint;
      let speed = this.player.stamina <= 0 ? 78 : canSprint ? 156 : 114;
      if (this.player.inBoat) speed = 152;
      else if (this.player.isSwimming) speed = 64;
      else if (this.player.inShallowWater) speed = 78;

      this.player.vx = ix * speed;
      this.player.vy = iy * speed;
      this.player.moving = len > 0.05;

      if (this.player.isSwimming) {
        this.player.stamina = Math.max(0, this.player.stamina - dt * (this.player.moving ? 4.2 : 1.6));
        if (this.player.stamina <= 0) {
          this.player.hp = Math.max(0, this.player.hp - dt * 6);
          if (Math.random() < dt * 2.5) {
            this.spawnFloatingText(this.player.x, this.player.y - 34, 'Drowning!', '#63d1ff');
            sound.playSplash();
          }
          if (this.player.hp <= 0) this.handleFaint();
        }
      } else if (canSprint) {
        this.player.stamina = Math.max(0, this.player.stamina - dt * 4.8);
      } else if (!this.player.moving || this.player.inBoat) {
        const hungerFactor = this.player.hunger < 20 ? 0.35 : 1;
        const thirstFactor = this.player.thirst < 20 ? 0.45 : 1;
        const regen = (this.isNearWarmth() ? 9.0 : 2.1) * hungerFactor * thirstFactor;
        this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + dt * regen);
        if (this.isNearWarmth()) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dt * 2.5);
      }

      if (this.player.moving) {
        this.player.fishingTimer = 0;
        this.player.fishingTarget = null;
        // Stable facing-direction hysteresis prevents flicker on diagonal input
        const ax = Math.abs(ix);
        const ay = Math.abs(iy);
        if (ax > ay + 0.14) this.player.dir = ix < 0 ? 'left' : 'right';
        else if (ay > ax + 0.14) this.player.dir = iy < 0 ? 'up' : 'down';
        else if (ax > 0.05 && this.player.dir !== 'left' && this.player.dir !== 'right') {
          this.player.dir = ix < 0 ? 'left' : 'right';
        }
        const moveScale = Math.min(1, len);
        this.player.animTime += dt * moveScale * (canSprint ? 1.38 : this.player.isSwimming ? 0.85 : 1.0);
        this.player.footstepTimer -= dt;
        if (this.player.footstepTimer <= 0) {
          if (this.player.isSwimming || this.player.inShallowWater) {
            this.player.footstepTimer = 0.42;
            sound.playSplash();
            this.spawnParticles(this.player.x, this.player.y + 4, '#c2ecff', 2, 20);
          } else if (!this.player.inBoat) {
            this.player.footstepTimer = canSprint ? 0.24 : 0.34;
            sound.playStep(underTile === TileType.BRIDGE ? 'wood' : underTile === TileType.STONE_FLOOR ? 'stone' : underTile === TileType.SAND ? 'sand' : 'grass');
          } else {
            this.player.footstepTimer = 0.5;
          }
        }
      }
    }

    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const nx = this.player.x + this.player.vx * dt;
        const ny = this.player.y + this.player.vy * dt;
        const isBlockedIn = (x: number, y: number) => {
          const margin = 10;
          if (x < TILE_SIZE + margin || x > (intr.roomW - 1) * TILE_SIZE - margin) return true;
          if (y < TILE_SIZE + 14 || y > (intr.roomH - 1) * TILE_SIZE + 8) return true;
          for (const f of intr.furniture) {
            if (!isFurnitureSolid(f.kind)) continue;
            const fx = f.tx * TILE_SIZE;
            const fy = f.ty * TILE_SIZE;
            if (x + 6 > fx + 3 && x - 6 < fx + 29 && y + 4 > fy + 8 && y - 4 < fy + 28) return true;
          }
          return false;
        };
        if (!isBlockedIn(nx, this.player.y)) this.player.x = nx;
        if (!isBlockedIn(this.player.x, ny)) this.player.y = ny;
      }
    } else if (!this.player.sitting && !this.player.isDiving) {
      this.movePlayerWithSlide(this.player.vx * dt, this.player.vy * dt);
    }

    // Record visited biome in journal + exploration achievements
    const curBiome = biomeAt(this.world, Math.floor(this.player.x / TILE_SIZE), Math.floor(this.player.y / TILE_SIZE));
    if (!this.journal.biomes.includes(curBiome)) {
      this.journal.biomes.push(curBiome);
      this.showToast(`Discovered: ${curBiome[0].toUpperCase() + curBiome.slice(1)}`);
      if (this.journal.biomes.length >= 3) this.unlockAchievement('explorer');
      if (this.journal.biomes.includes('cave') && this.journal.biomes.includes('ruins')) {
        this.unlockAchievement('deep_explorer');
      }
    }

    // Update NPC, Autonomous Village, Passive Animals, Monsters & The Stalker
    this.updateNpc(dt);
    if (this.crimeAlertTimer > 0) this.crimeAlertTimer = Math.max(0, this.crimeAlertTimer - dt);
    updateVillageSimulation(
      this.village,
      this.world,
      this.player.x,
      this.player.y,
      isNight,
      this.monsters,
      dt,
      this.crimeAlertTimer,
      (b) => {
        this.ensureVillageInteriors();
        this.showBanner('levelup', 'Village Built!', `Elaria Village completed a ${b.type.replace('_', ' ')}!`);
        if (this.village.buildings.filter((x) => x.stage >= 4).length >= 3) {
          this.unlockAchievement('village_founder');
        }
      },
      (wx, wy) => {
        if (Math.hypot(wx - this.player.x, wy - this.player.y) < 260) {
          sound.playBuildHammer();
        }
      },
      (m, dmg) => {
        m.hp -= dmg;
        m.hurtTimer = 0.2;
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 380) {
          this.spawnFloatingText(m.x, m.y - 26, `-${dmg}`, '#ffd97d');
        }
        if (m.hp <= 0) {
          const idx = this.monsters.indexOf(m);
          if (idx !== -1) this.monsters.splice(idx, 1);
          this.village.gold += 8;
        }
      },
      (dmg) => {
        if (this.player.invulnTimer <= 0 && !this.activeInteriorId) {
          this.player.hp = Math.max(0, this.player.hp - dmg);
          this.player.invulnTimer = 0.65;
          sound.playHit();
          this.spawnFloatingText(this.player.x, this.player.y - 34, `Guard -${dmg}`, '#ff8a80');
          if (this.player.hp <= 0) this.handleFaint();
        }
      },
      (b, dmg) => {
        b.hp = Math.max(10, b.hp - dmg);
        if (Math.random() < 0.25) {
          this.showToast(`A raid monster damaged the ${b.type.replace('_', ' ')}!`);
        }
      },
      (g) => {
        sound.playAchievement();
        this.showBanner('achievement', 'Village Guardian Awakened!', `${g.name} now protects Elaria with shockwave slams!`);
      }
    );
    if (this.village.buildings.filter((x) => x.stage >= 4).length >= 3 && !this.achievements.village_founder?.unlocked) {
      this.unlockAchievement('village_founder');
    }
    this.updateAnimals(dt);
    this.updateMonsters(dt);
    this.updateStalker(dt, isNight);

    // Timers
    if (this.player.swingTimer > 0) this.player.swingTimer = Math.max(0, this.player.swingTimer - dt);
    if (this.player.interactCooldown > 0) this.player.interactCooldown = Math.max(0, this.player.interactCooldown - dt);
    if (this.player.dodgeCooldown > 0) this.player.dodgeCooldown = Math.max(0, this.player.dodgeCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.exhaustedNoticeTimer > 0) this.player.exhaustedNoticeTimer = Math.max(0, this.player.exhaustedNoticeTimer - dt);

    if (this.invFullNoticeCooldown > 0) this.invFullNoticeCooldown = Math.max(0, this.invFullNoticeCooldown - dt);

    // Dropped items: stay firmly on ground when inventory is full, allow partial pickup, despawn safely
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.pickupCooldown && d.pickupCooldown > 0) {
        d.pickupCooldown = Math.max(0, d.pickupCooldown - dt);
      }
      // Despawn only common non-important drops after 3 minutes
      if (!d.important && d.age > DROP_DESPAWN_SEC) {
        this.drops.splice(i, 1);
        continue;
      }
      // Settle physics smoothly then stop moving
      if (Math.abs(d.vx) > 0.5 || Math.abs(d.vy) > 0.5 || d.z > 0 || d.vz !== 0) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.86;
        d.vy *= 0.86;
        d.z += d.vz * dt;
        d.vz -= 420 * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = Math.abs(d.vz) * 0.35;
          if (d.vz < 20) d.vz = 0;
        }
      }
      if (this.activeInteriorId) continue;
      const dist = Math.hypot(this.player.x - d.x, this.player.y - 8 - d.y);
      if (d.age > 0.25 && dist < 56) {
        const space = this.getAvailableSpace(d.item);
        // Only pull magnetically if player actually has space & cooldown elapsed (never stick to player!)
        if (space > 0 && (d.pickupCooldown ?? 0) <= 0) {
          const pull = (1 - dist / 56) * 240 + 60;
          d.x += ((this.player.x - d.x) / Math.max(1, dist)) * pull * dt;
          d.y += ((this.player.y - 8 - d.y) / Math.max(1, dist)) * pull * dt;
          if (dist < 18) {
            const added = this.addItem(d.item, d.count, false);
            if (added > 0) {
              sound.playPickup(ITEMS[d.item].rarity === 'rare' || ITEMS[d.item].rarity === 'epic');
              this.spawnFloatingText(this.player.x, this.player.y - 36, `+${added} ${ITEMS[d.item].name}`, '#fff3b0');
              d.count -= added;
              if (d.count <= 0) {
                this.drops.splice(i, 1);
              } else {
                d.pickupCooldown = 0.8;
              }
              this.emitHud();
            } else {
              d.pickupCooldown = 1.0;
            }
          }
        } else if (space <= 0 && dist < 18 && this.invFullNoticeCooldown <= 0) {
          this.invFullNoticeCooldown = 3.2;
          this.showToast('Inventory is full! Items remain on the ground.');
        }
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y -= 26 * dt;
      if (ft.life >= ft.maxLife) this.floatingTexts.splice(i, 1);
    }

    // Camera follow (smooth exponential damp with tiny deadband snap to stop jitter)
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const targetCamX = Math.max(0, Math.min(this.world.width * TILE_SIZE - viewWWorld, this.player.x - viewWWorld / 2));
    const targetCamY = Math.max(0, Math.min(this.world.height * TILE_SIZE - viewHWorld, this.player.y - 10 - viewHWorld / 2));
    const lerp = 1 - Math.exp(-12 * dt);
    const dxCam = targetCamX - this.camX;
    const dyCam = targetCamY - this.camY;
    this.camX = Math.abs(dxCam) < 0.15 ? targetCamX : this.camX + dxCam * lerp;
    this.camY = Math.abs(dyCam) < 0.15 ? targetCamY : this.camY + dyCam * lerp;

    this.currentTarget = this.findInteractTarget();

    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 15) {
      this.autoSaveAccum = 0;
      this.saveGame();
    }
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateNpc(dt: number): void {
    const isNight = this.getNightDarkness() > 0.35;
    if (isNight) {
      // Head near the campfire at night
      this.npc.targetX = this.world.spawnX + 18;
      this.npc.targetY = this.world.spawnY - 4;
    } else {
      this.npc.waitTimer -= dt;
      if (this.npc.waitTimer <= 0) {
        this.npc.waitTimer = 3.5 + Math.random() * 3.5;
        this.npc.targetX = this.npc.homeX + (Math.random() - 0.5) * 64;
        this.npc.targetY = this.npc.homeY + (Math.random() - 0.5) * 44;
      }
    }
    const dx = this.npc.targetX - this.npc.x;
    const dy = this.npc.targetY - this.npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const sp = 28;
      this.npc.x += (dx / dist) * sp * dt;
      this.npc.y += (dy / dist) * sp * dt;
      this.npc.animTime += dt * 0.7;
      this.npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
  }

  private isInSafeZone(x: number, y: number): boolean {
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    let safe = false;
    this.chunks.forEachNearbyLight(x, y, (BONFIRE_SAFE_RADIUS_TILES + 1) * TILE_SIZE, (obj) => {
      if (safe) return;
      if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) {
        const radius = obj.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : CAMPFIRE_SAFE_RADIUS_TILES;
        if (Math.hypot(obj.tx + 0.5 - tx, obj.ty + 0.5 - ty) <= radius) safe = true;
      }
    });
    return safe;
  }

  private updateAnimals(dt: number): void {
    const minX = 8 * TILE_SIZE;
    const maxX = (this.world.width - 8) * TILE_SIZE;
    const minY = 8 * TILE_SIZE;
    const maxY = (this.world.height - 8) * TILE_SIZE;

    for (const a of this.animals) {
      a.phase += dt * (a.fleeTimer > 0 ? 11 : 4.2);
      if (a.hurtTimer > 0) a.hurtTimer = Math.max(0, a.hurtTimer - dt);
      if (a.fleeTimer > 0) a.fleeTimer = Math.max(0, a.fleeTimer - dt);

      const d = Math.hypot(a.x - this.player.x, a.y - this.player.y);
      if (d < 78 || a.fleeTimer > 0) {
        // Passive animals flee away when player approaches
        const dist = Math.max(1, d);
        const fleeSpeed = a.kind === 'deer' ? 92 : 70;
        a.vx = ((a.x - this.player.x) / dist) * fleeSpeed;
        a.vy = ((a.y - this.player.y) / dist) * fleeSpeed;
      } else {
        a.aiTimer -= dt;
        if (a.aiTimer <= 0) {
          a.aiTimer = 1.8 + Math.random() * 2.8;
          if (Math.random() < 0.5) {
            a.vx = 0;
            a.vy = 0;
          } else {
            const ang = Math.random() * Math.PI * 2;
            const sp = a.kind === 'deer' ? 28 : 20;
            a.vx = Math.cos(ang) * sp;
            a.vy = Math.sin(ang) * sp;
          }
        }
      }
      const nx = a.x + a.vx * dt;
      const ny = a.y + a.vy * dt;
      if (nx > minX && nx < maxX && !isWaterTile(this.world.tiles[Math.floor(a.y / TILE_SIZE) * this.world.width + Math.floor(nx / TILE_SIZE)])) {
        a.x = nx;
      }
      if (ny > minY && ny < maxY && !isWaterTile(this.world.tiles[Math.floor(ny / TILE_SIZE) * this.world.width + Math.floor(a.x / TILE_SIZE)])) {
        a.y = ny;
      }
    }
  }

  private updateMonsters(dt: number): void {
    const isNight = isNightHour(this.minute);
    const maxMonsters = this.village.raidActive ? 42 : isNight ? 36 : 24;
    this.monsterSpawnTimer -= dt;
    if (this.monsterSpawnTimer <= 0 && this.monsters.length < maxMonsters && isNight) {
      this.monsterSpawnTimer = this.village.raidActive ? 9 : 13;
      const anchorX = this.village.raidActive ? this.village.centerTx * TILE_SIZE : this.player.x;
      const anchorY = this.village.raidActive ? this.village.centerTy * TILE_SIZE : this.player.y;
      const angle = Math.random() * Math.PI * 2;
      const distSpawn = this.village.raidActive ? 250 + Math.random() * 80 : 280 + Math.random() * 90;
      const sx = anchorX + Math.cos(angle) * distSpawn;
      const sy = anchorY + Math.sin(angle) * distSpawn;
      const tx = Math.floor(sx / TILE_SIZE);
      const ty = Math.floor(sy / TILE_SIZE);
      if (
        tx > 8 &&
        ty > 8 &&
        tx < this.world.width - 8 &&
        ty < this.world.height - 8 &&
        !isWaterTile(this.world.tiles[ty * this.world.width + tx]) &&
        !this.isInSafeZone(sx, sy)
      ) {
        const r = Math.random();
        const kind: MonsterKind =
          r < 0.24 ? 'forest_spirit' : r < 0.48 ? 'skeleton' : r < 0.72 ? 'forest_wolf' : r < 0.88 ? 'wild_boar' : 'bear';
        const def = MONSTER_DEFS[kind];
        this.monsters.push({
          id: this.nextMonsterId++,
          kind,
          x: sx,
          y: sy,
          homeX: sx,
          homeY: sy,
          vx: 0,
          vy: 0,
          hp: def.maxHp,
          maxHp: def.maxHp,
          dir: 'down',
          attackCooldown: 0.5,
          hurtTimer: 0,
          aiTimer: 1,
          phase: 0,
          aggro: this.village.raidActive,
        });
      }
    }

    const dayScale = Math.min(1.5, 1 + Math.max(0, this.day - 1) * 0.05);
    const defense = this.getDefense();

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      const def = MONSTER_DEFS[m.kind];
      m.phase += dt * 5.2;
      if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);

      const dToPlayer = Math.hypot(this.player.x - m.x, this.player.y - m.y);
      const detectRange = def.isBoss ? 240 : def.dayPassive ? (isNight ? 240 : 52) : isNight ? 220 : 155;
      const inSafe = def.fearsFire && this.isInSafeZone(m.x, m.y);
      const playerSafe = def.fearsFire && this.isInSafeZone(this.player.x, this.player.y);

      if (inSafe) {
        m.aggro = false;
        let fx = 0;
        let fy = 0;
        let foundFire = false;
        this.chunks.forEachNearbyLight(m.x, m.y, (BONFIRE_SAFE_RADIUS_TILES + 1) * TILE_SIZE, (o) => {
          if (foundFire) return;
          if ((o.type === 'campfire' || o.type === 'large_bonfire') && (o.fuel ?? 0) > 0) {
            const r = (o.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : CAMPFIRE_SAFE_RADIUS_TILES) * TILE_SIZE;
            if (Math.hypot((o.tx + 0.5) * TILE_SIZE - m.x, (o.ty + 0.5) * TILE_SIZE - m.y) < r) {
              fx = (o.tx + 0.5) * TILE_SIZE;
              fy = (o.ty + 0.5) * TILE_SIZE;
              foundFire = true;
            }
          }
        });
        if (foundFire) {
          const fd = Math.max(1, Math.hypot(m.x - fx, m.y - fy));
          m.vx = ((m.x - fx) / fd) * def.speed * 1.15;
          m.vy = ((m.y - fy) / fd) * def.speed * 1.15;
        }
      } else if (m.hurtTimer > 0) {
        m.vx *= 0.85;
        m.vy *= 0.85;
      } else {
        if (!playerSafe && dToPlayer < detectRange) m.aggro = true;
        else if (playerSafe || dToPlayer > (def.isBoss ? 380 : 300)) m.aggro = false;

        if (m.aggro) {
          const dx = this.player.x - m.x;
          const dy = this.player.y - m.y;
          const dist = Math.max(1, dToPlayer);
          const nightBoost = isNight ? (def.isBeast ? 1.16 : 1.08) : 1;
          m.vx = (dx / dist) * def.speed * nightBoost;
          m.vy = (dy / dist) * def.speed * nightBoost;
          if (dist < (def.isBoss ? 34 : 24) && m.attackCooldown <= 0 && this.player.invulnTimer <= 0) {
            m.attackCooldown = def.isBoss ? 1.0 : 1.1;
            this.player.invulnTimer = 0.6;
            const rawDmg = def.damage * dayScale * (isNight && !def.isBoss ? 1.15 : 1);
            // Fair mitigation: never one-shot above 38% of maxHp
            const mitigated = Math.max(4, Math.min(Math.round(this.player.maxHp * 0.38), Math.round(rawDmg * (1 - defense * 0.01))));
            this.player.hp = Math.max(0, this.player.hp - mitigated);
            this.shakeTimer = 0.16;
            this.shakeStrength = def.isBoss ? 5 : 3;
            sound.playHit();
            this.spawnFloatingText(this.player.x, this.player.y - 34, `-${mitigated}`, '#ff5e5e');
            this.spawnParticles(this.player.x, this.player.y - 12, '#ff6e6e', 8, 60);
            if (this.player.hp <= 0) this.handleFaint();
            this.emitHud();
          }
        } else {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.5 + Math.random() * 2.5;
            if (Math.random() < 0.45) {
              m.vx = 0;
              m.vy = 0;
            } else {
              const a = Math.random() * Math.PI * 2;
              m.vx = Math.cos(a) * def.speed * 0.45;
              m.vy = Math.sin(a) * def.speed * 0.45;
            }
          }
        }
      }

      const nx = m.x + m.vx * dt;
      const ny = m.y + m.vy * dt;
      const ntx = Math.floor(nx / TILE_SIZE);
      const nty = Math.floor(ny / TILE_SIZE);
      if (ntx > 7 && nty > 7 && ntx < this.world.width - 7 && nty < this.world.height - 7) {
        const blockIdx = nty * this.world.width + ntx;
        const objId = this.world.objectGrid[blockIdx];
        const obj = objId !== -1 ? this.objectById.get(objId) : undefined;

        if (obj && obj.type === 'defensive_spikes') {
          if (m.hurtTimer <= 0) {
            m.hp -= 12;
            m.hurtTimer = 0.45;
            obj.hp -= 4;
            obj.shakeTimer = 0.16;
            sound.playHit();
            this.spawnFloatingText(m.x, m.y - 24, '-12', '#ffaa55');
            if (obj.hp <= 0) {
              this.destroyObject(obj);
              sound.playBreak();
            }
            if (m.hp <= 0) {
              for (const drop of def.drops) {
                if (Math.random() <= drop.chance) {
                  this.spawnDrop(drop.item, drop.min, m.x, m.y);
                }
              }
              this.monsters.splice(i, 1);
              continue;
            }
          }
        }

        if (
          obj &&
          obj.solid &&
          (obj.type === 'wooden_wall' ||
            obj.type === 'stone_wall' ||
            obj.type === 'wooden_gate' ||
            obj.type === 'stone_gate' ||
            obj.type === 'wooden_fence')
        ) {
          if (m.attackCooldown <= 0 && m.aggro) {
            m.attackCooldown = 1.25;
            obj.hp -= Math.max(4, Math.floor(def.damage * 0.65));
            obj.shakeTimer = 0.22;
            sound.playChop();
            this.spawnParticles((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.5) * TILE_SIZE, '#c48f58', 6, 45);
            if (obj.hp <= 0) {
              this.destroyObject(obj);
              sound.playBreak();
              this.showToast('A fortification broke!');
            }
          }
        } else if (!isWaterTile(this.world.tiles[blockIdx]) && !(obj && obj.solid)) {
          m.x = nx;
          m.y = ny;
        }
      }
    }
  }

  private updateStalker(dt: number, isNight: boolean): void {
    if (!isNight) {
      if (this.stalker?.active) {
        this.stalker.active = false;
        this.stalker = null;
      }
      return;
    }

    // Rare night spawn after Day 1
    if (!this.stalker && this.day >= 2) {
      this.stalkerCheckTimer -= dt;
      if (this.stalkerCheckTimer <= 0) {
        this.stalkerCheckTimer = 18 + Math.random() * 16;
        const h = (this.minute % 1440) / 60;
        const lateNight = h >= 21 || h < 4;
        const spawnChance = lateNight ? 0.42 : 0.22;
        if (Math.random() < spawnChance) {
          const ang = Math.random() * Math.PI * 2;
          const sx = Math.max(10 * TILE_SIZE, Math.min((this.world.width - 10) * TILE_SIZE, this.player.x + Math.cos(ang) * 320));
          const sy = Math.max(10 * TILE_SIZE, Math.min((this.world.height - 10) * TILE_SIZE, this.player.y + Math.sin(ang) * 320));
          if (!this.isInSafeZone(sx, sy)) {
            this.stalker = {
              active: true,
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              hp: 150,
              maxHp: 150,
              behavior: 'stalking',
              telegraphTimer: 0,
              attackCooldown: 1.2,
              hurtTimer: 0,
              whisperTimer: 3.5,
              steerAngle: 0,
              steerTimer: 0,
              distractX: 0,
              distractY: 0,
              distractTimer: 0,
              phase: 0,
              spawnedNight: this.day,
            };
            sound.playStalkerAlert();
            this.showBanner('stalker', 'Something Watches You...', 'Stay in campfire light. Wooden blades barely scratch it.');
          }
        }
      }
      return;
    }

    const st = this.stalker;
    if (!st || !st.active) return;

    st.phase += dt * (st.behavior === 'telegraph' ? 8 : 3.4);
    if (st.hurtTimer > 0) st.hurtTimer = Math.max(0, st.hurtTimer - dt);
    if (st.attackCooldown > 0) st.attackCooldown = Math.max(0, st.attackCooldown - dt);
    if (st.distractTimer > 0) {
      st.distractTimer = Math.max(0, st.distractTimer - dt);
      if (st.distractTimer <= 0 && st.behavior === 'distracted') st.behavior = 'stalking';
    }

    const dToPlayer = Math.hypot(this.player.x - st.x, this.player.y - st.y);
    const inLight = this.isInSafeZone(st.x, st.y);
    const playerInLight = this.isInSafeZone(this.player.x, this.player.y);

    // Whisper audio cue as The Stalker creeps closer
    st.whisperTimer -= dt;
    if (st.whisperTimer <= 0 && dToPlayer < 290) {
      st.whisperTimer = Math.max(2.6, dToPlayer / 45);
      sound.playStalkerWhisper();
    }

    // Light repels/slows The Stalker
    if (inLight) {
      st.behavior = 'fleeing';
      const dx = st.x - this.player.x;
      const dy = st.y - this.player.y;
      const d = Math.max(1, dToPlayer);
      st.vx = (dx / d) * 78;
      st.vy = (dy / d) * 78;
    } else if (st.behavior === 'distracted') {
      const dx = st.distractX - st.x;
      const dy = st.distractY - st.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      st.vx = (dx / d) * 62;
      st.vy = (dy / d) * 62;
    } else if (st.behavior === 'telegraph') {
      st.vx *= 0.7;
      st.vy *= 0.7;
      st.telegraphTimer -= dt;
      if (st.telegraphTimer <= 0) {
        // Lunge strike!
        const d = Math.max(1, dToPlayer);
        if (d < 46 && this.player.invulnTimer <= 0 && !playerInLight) {
          const def = this.getDefense();
          const dmg = Math.max(10, Math.min(Math.round(this.player.maxHp * 0.36), Math.round(28 * (1 - def * 0.01))));
          this.player.hp = Math.max(0, this.player.hp - dmg);
          this.player.invulnTimer = 0.75;
          this.shakeTimer = 0.25;
          this.shakeStrength = 5;
          sound.playHit();
          this.spawnFloatingText(this.player.x, this.player.y - 36, `-${dmg}`, '#ff4a6b');
          if (this.player.hp <= 0) this.handleFaint();
        }
        st.behavior = 'recoiling';
        st.attackCooldown = 2.6;
        st.steerTimer = 1.2;
      }
    } else if (st.behavior === 'recoiling') {
      const d = Math.max(1, dToPlayer);
      st.vx = ((st.x - this.player.x) / d) * 92;
      st.vy = ((st.y - this.player.y) / d) * 92;
      st.steerTimer -= dt;
      if (st.steerTimer <= 0) st.behavior = 'stalking';
    } else {
      const h = (this.minute % 1440) / 60;
      const escalate = h >= 0 && h < 4.5 ? 1.2 : 1;
      const baseSp = (playerInLight ? 38 : dToPlayer < 160 ? 84 : 58) * escalate;
      st.behavior = dToPlayer < 160 && !playerInLight ? 'chasing' : 'stalking';

      if (dToPlayer < 38 && st.attackCooldown <= 0 && !playerInLight) {
        st.behavior = 'telegraph';
        st.telegraphTimer = 0.65;
        sound.playStalkerAlert();
      } else {
        // Obstacle-steering toward player
        const toAngle = Math.atan2(this.player.y - st.y, this.player.x - st.x);
        let chosenAngle = toAngle;
        for (const offset of [0, 0.55, -0.55, 1.1, -1.1]) {
          const tx = Math.floor((st.x + Math.cos(toAngle + offset) * 28) / TILE_SIZE);
          const ty = Math.floor((st.y + Math.sin(toAngle + offset) * 28) / TILE_SIZE);
          if (tx > 1 && ty > 1 && tx < this.world.width - 1 && ty < this.world.height - 1) {
            const oid = this.world.objectGrid[ty * this.world.width + tx];
            const blocking = oid !== -1 && this.objectById.get(oid)?.solid;
            if (!blocking) {
              chosenAngle = toAngle + offset;
              break;
            }
          }
        }
        st.vx = Math.cos(chosenAngle) * baseSp;
        st.vy = Math.sin(chosenAngle) * baseSp;
      }
    }

    st.x = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, st.x + st.vx * dt));
    st.y = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, st.y + st.vy * dt));
  }

  private isNearWarmth(): boolean {
    const ptx = this.player.x / TILE_SIZE;
    const pty = this.player.y / TILE_SIZE;
    for (const obj of this.world.objects) {
      if (
        ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) ||
        obj.type === 'shrine' ||
        obj.type === 'wooden_house' ||
        obj.type === 'stone_house'
      ) {
        if (Math.hypot(obj.tx + 0.5 - ptx, obj.ty + 0.5 - pty) < (obj.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : 3.8)) return true;
      }
    }
    return false;
  }

  private updateCritters(dt: number): void {
    const minX = 6 * TILE_SIZE;
    const maxX = (this.world.width - 6) * TILE_SIZE;
    const minY = 6 * TILE_SIZE;
    const maxY = (this.world.height - 6) * TILE_SIZE;
    for (const c of this.critters) {
      c.phase += dt * (c.kind === 'butterfly' ? 8 : c.kind === 'dragonfly' ? 14 : c.kind === 'bird' ? 5 : 3.2);
      if (c.perchTimer && c.perchTimer > 0) {
        c.perchTimer -= dt;
        continue;
      }
      c.timer -= dt;
      if (c.timer <= 0) {
        // Occasional gentle perching for butterflies & fireflies on flowers/grass
        if ((c.kind === 'firefly' || c.kind === 'butterfly') && Math.random() < 0.22) {
          c.perchTimer = 1.6 + Math.random() * 2.4;
          c.vx = 0;
          c.vy = 0;
          c.timer = 1.2 + Math.random() * 1.8;
          continue;
        }
        if (c.kind === 'leaf') {
          c.vx = 10 + Math.random() * 14;
          c.vy = 8 + Math.random() * 10;
          c.timer = 2.5 + Math.random() * 3;
        } else if (c.kind === 'bird') {
          const a = Math.random() * Math.PI * 2;
          c.vx = Math.cos(a) * 32;
          c.vy = Math.sin(a) * 20;
          c.timer = 2.2 + Math.random() * 3;
        } else if (c.kind === 'dragonfly') {
          const a = Math.random() * Math.PI * 2;
          c.vx = Math.cos(a) * 26;
          c.vy = Math.sin(a) * 26;
          c.timer = 0.7 + Math.random() * 1.2;
        } else {
          const a = Math.random() * Math.PI * 2;
          const sp = c.kind === 'butterfly' ? 20 : 11;
          c.vx = Math.cos(a) * sp;
          c.vy = Math.sin(a) * sp;
          c.timer = 1.4 + Math.random() * 2.4;
        }
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < minX) c.x = maxX - 10;
      else if (c.x > maxX) c.x = minX + 10;
      if (c.y < minY) c.y = maxY - 10;
      else if (c.y > maxY) c.y = minY + 10;
    }
  }

  private updateAmbientParticles(dt: number): void {
    const chance = this.lowFx ? dt * 5 : dt * 12;
    if (Math.random() < chance && this.particles.length < MAX_PARTICLES) {
      this.chunks.forEachNearbyLight(this.player.x, this.player.y, 380, (obj) => {
        if (obj.type !== 'campfire' && obj.type !== 'large_bonfire' && obj.type !== 'furnace' && obj.type !== 'torch') return;
        if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) <= 0) return;
        const x = (obj.tx + 0.5) * TILE_SIZE;
        const y = (obj.ty + 0.45) * TILE_SIZE;
        if (Math.abs(x - this.player.x) > 360 || Math.abs(y - this.player.y) > 260) return;
        if (Math.random() < 0.42 && this.particles.length < MAX_PARTICLES) {
          this.particles.push({
            x: x + (Math.random() - 0.5) * 10,
            y: y - 4,
            vx: (Math.random() - 0.5) * 14,
            vy: -24 - Math.random() * 22,
            size: Math.random() > 0.6 ? 2 : 1.5,
            color: Math.random() > 0.3 ? (Math.random() > 0.5 ? '#ffbe4f' : '#ff7b29') : 'rgba(180,180,185,0.65)',
            life: 0,
            maxLife: 0.7 + Math.random() * 0.5,
            gravity: -12,
          });
        }
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
  }

  private getNightDarkness(): number {
    const h = (this.minute % 1440) / 60;
    if (h >= 7.0 && h < 17.0) return 0;
    if (h >= 17.0 && h < 19.2) return ((h - 17.0) / 2.2) * 0.8;
    if (h >= 19.2 || h < 5.0) return 0.8;
    return (1 - (h - 5.0) / 2.0) * 0.8;
  }

  private pushRenderEntry(sortY: number, kind: RenderEntry['kind'], ref: unknown): void {
    if (this.renderQueueLen < this.renderQueue.length) {
      const e = this.renderQueue[this.renderQueueLen];
      e.sortY = sortY;
      e.kind = kind;
      e.ref = ref;
    } else {
      this.renderQueue.push({ sortY, kind, ref });
    }
    this.renderQueueLen += 1;
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const spouse = this.family.spouseId && intr.ownerType === 'player'
          ? this.village.villagers.find((v) => v.id === this.family.spouseId) ?? null
          : null;
        const slot = this.inventory[this.selectedSlot];
        const previewKind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
        const door = getDoorTile(intr);
        const sel = this.selectedTile
          ? {
              tx: this.selectedTile.tx,
              ty: this.selectedTile.ty,
              valid:
                this.selectedTile.tx >= 1 &&
                this.selectedTile.tx < intr.roomW - 1 &&
                this.selectedTile.ty >= 2 &&
                this.selectedTile.ty < intr.roomH - 1 &&
                !intr.furniture.some((f) => f.kind !== 'rug' && f.tx === this.selectedTile!.tx && f.ty === this.selectedTile!.ty),
              previewKind: intr.ownerType === 'player' ? previewKind : undefined,
            }
          : null;
        const doorHighlight = Math.hypot((door.tx + 0.5) * TILE_SIZE - this.player.x, (door.ty + 0.5) * TILE_SIZE - this.player.y) < 38;
        renderHouseInterior(
          ctx,
          this.viewWidth,
          this.viewHeight,
          intr,
          this.player,
          spouse,
          intr.ownerType === 'player' ? this.family.children : [],
          this.worldAnimTime,
          isNightHour(this.minute),
          sel,
          doorHighlight,
          this.sleepFade
        );
        return;
      }
    }
    ctx.fillStyle = '#1b476e';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeStrength : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeStrength : 0;

    ctx.save();
    ctx.scale(this.pixelScale, this.pixelScale);
    const camX = Math.round(this.camX + shakeX);
    const camY = Math.round(this.camY + shakeY);
    ctx.translate(-camX, -camY);

    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endTx = Math.min(this.world.width - 1, Math.ceil((camX + viewWWorld) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endTy = Math.min(this.world.height - 1, Math.ceil((camY + viewHWorld) / TILE_SIZE) + 2);

    const waterFrame = ((Math.floor(this.worldAnimTime * 2.6) % 4) + 4) % 4;
    const campfireFrame = ((Math.floor(this.worldAnimTime * 6.5) % 3) + 3) % 3;
    const furnaceFrame = ((Math.floor(this.worldAnimTime * 4) % 2) + 2) % 2;
    const isNight = isNightHour(this.minute);

    // Pre-baked cached chunk terrain (4–6 blits instead of ~400!)
    this.chunks.drawVisibleTerrain(ctx, camX, camY, viewWWorld, viewHWorld, waterFrame, this.lowFx);

    // Draw planted crop stages (iterate farmPlots map directly — far fewer than total visible tiles!)
    for (const fp of this.farmPlots.values()) {
      if (fp.tx < startTx || fp.tx > endTx || fp.ty < startTy || fp.ty > endTy) continue;
      const pxX = fp.tx * TILE_SIZE;
      const pxY = fp.ty * TILE_SIZE;
      if (fp.fertilized) {
        ctx.fillStyle = 'rgba(130, 224, 92, 0.25)';
        ctx.fillRect(pxX + 2, pxY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
      if (fp.cropId) {
        const def = CROPS[fp.cropId];
        const ratio = fp.progress / def.growDays;
        const stage = ratio >= 1 ? 3 : ratio >= 0.62 ? 2 : ratio >= 0.28 ? 1 : 0;
        const sprites = this.atlas.crops[fp.cropId];
        if (sprites) ctx.drawImage(sprites[stage], pxX, pxY - 2);
      }
    }

    // Selected Tile Selection Box + Ghost Build Preview + Fire Protection Radius
    if (this.mode === 'PLAYING' && this.selectedTile) {
      const selInfo = this.getSelectedTileInfo();
      const tx = this.selectedTile.tx * TILE_SIZE;
      const ty = this.selectedTile.ty * TILE_SIZE;
      const objId = this.world.objectGrid[this.selectedTile.ty * this.world.width + this.selectedTile.tx];
      const selObj = objId !== -1 ? this.objectById.get(objId) : undefined;

      const previewFire =
        selInfo?.previewItem === 'campfire_kit'
          ? CAMPFIRE_SAFE_RADIUS_TILES
          : selInfo?.previewItem === 'large_bonfire_kit'
            ? BONFIRE_SAFE_RADIUS_TILES
            : selObj?.type === 'campfire'
              ? CAMPFIRE_SAFE_RADIUS_TILES
              : selObj?.type === 'large_bonfire'
                ? BONFIRE_SAFE_RADIUS_TILES
                : 0;
      if (previewFire > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 200, 80, 0.75)';
        ctx.fillStyle = 'rgba(255, 190, 70, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(tx + TILE_SIZE / 2, ty + TILE_SIZE / 2, previewFire * TILE_SIZE, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (selInfo?.isDemolishTarget) {
        const pulse = 0.72 + Math.sin(this.worldAnimTime * 9) * 0.24;
        ctx.fillStyle = selInfo.valid ? 'rgba(235, 68, 68, 0.34)' : 'rgba(120, 120, 120, 0.18)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? `rgba(255, 92, 92, ${pulse})` : 'rgba(200, 200, 200, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx + 1.5, ty + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      } else if (selInfo?.isMovePreview) {
        ctx.fillStyle = selInfo.valid ? 'rgba(72, 200, 255, 0.3)' : 'rgba(235, 70, 70, 0.35)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? '#7be6ff' : '#ff6666';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (selInfo?.isBuildPreview && selInfo.previewItem) {
        ctx.fillStyle = selInfo.valid ? 'rgba(95, 224, 110, 0.3)' : 'rgba(235, 70, 70, 0.35)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? '#8cff99' : '#ff6666';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const ghostIcon = this.atlas.items[selInfo.previewItem];
        if (ghostIcon) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(ghostIcon, tx + 3, ty + 2, 26, 26);
          ctx.restore();
        }
      } else {
        const pulse = 0.7 + Math.sin(this.worldAnimTime * 7) * 0.25;
        ctx.strokeStyle = selInfo?.valid ? `rgba(255, 232, 130, ${pulse})` : `rgba(255, 120, 120, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1.5, ty + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      }
    }

    // Fishing line indicator
    if (this.player.fishingTimer > 0 && this.player.fishingTarget) {
      const fx = (this.player.fishingTarget.tx + 0.5) * TILE_SIZE;
      const fy = (this.player.fishingTarget.ty + 0.5) * TILE_SIZE;
      ctx.strokeStyle = '#e8f5ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.player.x, this.player.y - 16);
      ctx.lineTo(fx, fy + Math.sin(this.worldAnimTime * 10) * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff5757';
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
    }

    // Pooled closure-free Y-sorted render queue
    this.renderQueueLen = 0;

    this.chunks.forEachVisibleObject(startTx - 1, endTx + 1, startTy - 1, endTy + 2, (obj) => {
      if (obj.type === 'lilypad') {
        ctx.drawImage(this.atlas.lilypad[Math.abs(obj.variant) % 2], obj.tx * TILE_SIZE, obj.ty * TILE_SIZE);
        return;
      }
      if (obj.type === 'reed') {
        ctx.drawImage(this.atlas.reed, obj.tx * TILE_SIZE, obj.ty * TILE_SIZE);
        return;
      }
      if (obj.type === 'oak_tree' || obj.type === 'pine_tree') {
        // Split tree into trunk/base layer and canopy overhang layer for accurate depth sorting
        this.pushRenderEntry((obj.ty + 0.68) * TILE_SIZE, 'obj', obj);
        this.pushRenderEntry((obj.ty + 0.72) * TILE_SIZE, 'canopy', obj);
        return;
      }
      const baseFootY = (obj.ty + 0.92) * TILE_SIZE;
      const sortY = obj.type === 'wildflower' || obj.type === 'mushroom' || obj.type === 'fiber_tuft' ? baseFootY - 6 : baseFootY;
      this.pushRenderEntry(sortY, 'obj', obj);
    });

    // Village buildings
    for (const b of this.village.buildings) {
      if (b.tx < startTx - 2 || b.tx > endTx + 2 || b.ty < startTy - 2 || b.ty > endTy + 3) continue;
      this.pushRenderEntry((b.ty + 0.92) * TILE_SIZE, 'building', b);
    }

    // Autonomous villagers
    for (const v of this.village.villagers) {
      if (v.x < camX - 40 || v.x > camX + viewWWorld + 40 || v.y < camY - 40 || v.y > camY + viewHWorld + 40) continue;
      this.pushRenderEntry(v.y + 4, 'villager', v);
    }

    // Elder Rowan
    this.pushRenderEntry(this.npc.y + 4, 'npc', this.npc);

    // Monsters & Boss
    for (const m of this.monsters) {
      if (m.x < camX - 48 || m.x > camX + viewWWorld + 48 || m.y < camY - 48 || m.y > camY + viewHWorld + 48) continue;
      this.pushRenderEntry(m.y + 3, 'monster', m);
    }

    // The Stalker
    if (this.stalker?.active) {
      const s = this.stalker;
      if (s.x >= camX - 60 && s.x <= camX + viewWWorld + 60 && s.y >= camY - 60 && s.y <= camY + viewHWorld + 60) {
        this.pushRenderEntry(s.y + 4, 'stalker', s);
      }
    }

    // Passive Wildlife
    for (const a of this.animals) {
      if (a.x < camX - 36 || a.x > camX + viewWWorld + 36 || a.y < camY - 36 || a.y > camY + viewHWorld + 36) continue;
      this.pushRenderEntry(a.y + 2, 'animal', a);
    }

    // Player
    this.pushRenderEntry(this.player.y + 4, 'player', this.player);

    // Drops
    for (const d of this.drops) {
      this.pushRenderEntry(d.y + 2, 'drop', d);
    }

    // Sort only active slice (zero allocations!)
    const activeEntries = this.renderQueue.slice(0, this.renderQueueLen);
    activeEntries.sort((a, b) => a.sortY - b.sortY);

    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';

    for (let i = 0; i < activeEntries.length; i++) {
      const entry = activeEntries[i];
      switch (entry.kind) {
        case 'obj':
          this.drawWorldObject(ctx, entry.ref as WorldObject, campfireFrame, furnaceFrame);
          break;
        case 'canopy':
          this.drawTreeCanopy(ctx, entry.ref as WorldObject);
          break;
        case 'building': {
          const b = entry.ref as VillageBuilding;
          drawVillageBuilding(ctx, b.type, b.stage, (b.tx + 0.5) * TILE_SIZE, (b.ty + 0.92) * TILE_SIZE, isNight, b.maxHp > 0 ? b.hp / b.maxHp : 1);
          if (b.stage < 4) {
            const bx = (b.tx + 0.5) * TILE_SIZE;
            const by = (b.ty - 0.8) * TILE_SIZE;
            ctx.fillStyle = '#24140d';
            ctx.fillRect(Math.round(bx - 16), Math.round(by), 32, 4);
            ctx.fillStyle = '#f2c14e';
            ctx.fillRect(Math.round(bx - 15), Math.round(by + 1), Math.round(30 * (b.progress / 100)), 2);
          }
          break;
        }
        case 'villager': {
          const v = entry.ref as Villager;
          if (v.marriedToPlayer) break;
          drawPlayerSprite(
            ctx,
            v.x,
            v.y + 6,
            v.dir,
            v.animTime,
            Math.hypot(v.targetX - v.x, v.targetY - v.y) > 4,
            v.appearance,
            0,
            'hand',
            1
          );
          if (v.profession === 'guard') {
            // Crisp steel guard helmet accent
            ctx.fillStyle = '#8b99a3';
            ctx.fillRect(Math.round(v.x - 5), Math.round(v.y - 25), 10, 4);
            ctx.fillStyle = '#d94d48';
            ctx.fillRect(Math.round(v.x - 1), Math.round(v.y - 28), 2, 3);
          }
          ctx.fillStyle = v.profession === 'guard' ? '#ff9d94' : v.angryTimer && v.angryTimer > 0 ? '#ff6b6b' : '#e6f5ff';
          ctx.fillText(v.angryTimer && v.angryTimer > 0 ? `! ${v.name}` : v.name, Math.round(v.x), Math.round(v.y - 34));
          break;
        }
        case 'npc':
          drawPlayerSprite(
            ctx,
            this.npc.x,
            this.npc.y + 6,
            this.npc.dir,
            this.npc.animTime,
            Math.hypot(this.npc.targetX - this.npc.x, this.npc.targetY - this.npc.y) > 4,
            { skin: '#e8c49e', hairStyle: 'bob', hairColor: '#cfd6db', shirtColor: '#7a4b75', pantsColor: '#4a3d36' },
            0,
            'hand',
            1
          );
          ctx.fillStyle = '#fff5b8';
          ctx.fillText('Rowan', Math.round(this.npc.x), Math.round(this.npc.y - 34));
          break;
        case 'monster': {
          const m = entry.ref as Monster;
          const isBoss = m.kind === 'ruin_guardian';
          drawMonsterSprite(ctx, m.kind, m.x, m.y + 4, m.phase, m.hurtTimer > 0);
          if (m.hp < m.maxHp || isBoss) {
            const bw = isBoss ? 40 : 24;
            const by = isBoss ? m.y - 52 : m.y - 30;
            ctx.fillStyle = '#24140d';
            ctx.fillRect(Math.round(m.x - bw / 2), Math.round(by), bw, 4);
            ctx.fillStyle = isBoss ? '#5ce1e6' : '#e84848';
            ctx.fillRect(Math.round(m.x - bw / 2 + 1), Math.round(by + 1), Math.round((bw - 2) * Math.max(0, m.hp / m.maxHp)), 2);
          }
          break;
        }
        case 'stalker': {
          const s = entry.ref as StalkerState;
          drawStalkerSprite(ctx, s.x, s.y + 6, s.phase, s.behavior, s.hurtTimer > 0);
          if (s.hp < s.maxHp) {
            ctx.fillStyle = '#14081f';
            ctx.fillRect(Math.round(s.x - 16), Math.round(s.y - 68), 32, 4);
            ctx.fillStyle = '#a86bff';
            ctx.fillRect(Math.round(s.x - 15), Math.round(s.y - 67), Math.round(30 * Math.max(0, s.hp / s.maxHp)), 2);
          }
          break;
        }
        case 'animal': {
          const a = entry.ref as Animal;
          drawAnimalSprite(ctx, a.kind, a.x, a.y + 4, a.phase, a.hurtTimer > 0, a.color);
          break;
        }
        case 'player': {
          // Render Village Guardians right around player layer depth cleanly
          for (const g of this.village.guardians) {
            drawGuardianSprite(ctx, g, this.worldAnimTime);
          }
          if (this.player.inBoat) {
            drawBoatSprite(ctx, this.player.x, this.player.y + 8, this.player.dir, this.worldAnimTime);
          }
          const blink = this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 18) % 2 === 0;
          if (blink) ctx.globalAlpha = 0.65;
          const swingProg = this.player.swingTimer > 0 ? this.player.swingTimer / this.player.swingDuration : 0;
          drawPlayerSprite(
            ctx,
            this.player.x,
            this.player.y + (this.player.inBoat ? 2 : 6),
            this.player.dir,
            this.player.animTime,
            this.player.moving && !this.player.inBoat,
            this.player.appearance,
            swingProg,
            this.player.swingKind,
            1,
            this.player.sitting || this.player.inBoat,
            this.player.isSwimming,
            this.player.isDiving
          );
          ctx.globalAlpha = 1;
          break;
        }
        case 'drop': {
          const d = entry.ref as DroppedItem;
          const bob = Math.sin(this.worldAnimTime * 5 + d.id) * 1.5;
          ctx.fillStyle = 'rgba(18, 30, 18, 0.28)';
          ctx.fillRect(Math.round(d.x - 6), Math.round(d.y - 2), 12, 4);
          const icon = this.atlas.items[d.item];
          if (icon) ctx.drawImage(icon, Math.round(d.x - 9), Math.round(d.y - 16 - d.z + bob), 18, 18);
          break;
        }
      }
    }

    // Living critters (butterflies, dragonflies, glowing firefly varieties, leaves, birds)
    const darkness = this.getNightDarkness();
    const isSummerNight = this.season === 'Summer' && darkness > 0.2;
    for (const c of this.critters) {
      if (c.x < camX - 24 || c.x > camX + viewWWorld + 24 || c.y < camY - 24 || c.y > camY + viewHWorld + 24) continue;
      if (c.kind === 'butterfly' && darkness < 0.45) {
        const perched = (c.perchTimer ?? 0) > 0;
        const flap = perched ? 2 : Math.sin(c.phase) > 0 ? 3 : 1;
        const bob = perched ? 0 : Math.sin(c.phase * 0.4) * 3;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - flap), Math.round(c.y - 12 + bob), flap, 3);
        ctx.fillRect(Math.round(c.x + 1), Math.round(c.y - 12 + bob), flap, 3);
      } else if (c.kind === 'dragonfly' && darkness < 0.38) {
        const bob = Math.sin(c.phase * 0.25) * 2;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - 1), Math.round(c.y - 10 + bob), 5, 2);
        ctx.fillStyle = 'rgba(230,255,255,0.75)';
        ctx.fillRect(Math.round(c.x), Math.round(c.y - 12 + bob), 2, 5);
      } else if (c.kind === 'firefly' && (darkness > 0.16 || c.variant === 'magical')) {
        const perched = (c.perchTimer ?? 0) > 0;
        const bob = perched ? 0 : Math.sin(c.phase * 0.55) * 3.5;
        const pulse = 0.42 + Math.sin(c.phase) * 0.45 + (isSummerNight ? 0.15 : 0);
        const halo = c.variant === 'magical' ? 11 : 7;
        ctx.globalAlpha = Math.max(0.1, Math.min(0.9, pulse * 0.45));
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - halo / 2), Math.round(c.y - 10 + bob - halo / 2), halo, halo);
        ctx.globalAlpha = Math.max(0.25, Math.min(1, pulse));
        ctx.fillStyle = '#fffde6';
        ctx.fillRect(Math.round(c.x - 1), Math.round(c.y - 11 + bob), 2, 2);
        ctx.globalAlpha = 1;
      } else if (c.kind === 'leaf') {
        ctx.fillStyle = c.color;
        const sway = Math.sin(c.phase) * 3;
        ctx.fillRect(Math.round(c.x + sway), Math.round(c.y - 10), 3, 2);
      } else if (c.kind === 'bird') {
        drawAnimalSprite(ctx, 'bird', c.x, c.y - 18, c.phase, false, c.color);
      }
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.round(p.size), Math.round(p.size));
    }
    ctx.globalAlpha = 1;

    // Floating texts
    ctx.font = 'bold 9px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
      ctx.fillStyle = '#1b110a';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    // Collision & Interaction Debug Overlay (toggleable from Pause menu, OFF by default)
    if (this.debugColliders) {
      ctx.save();
      ctx.lineWidth = 1;
      this.chunks.forEachVisibleObject(startTx - 1, endTx + 1, startTy - 1, endTy + 2, (obj) => {
        const box = getObjectCollider(obj);
        if (!box) return;
        ctx.fillStyle = 'rgba(255, 68, 68, 0.24)';
        ctx.strokeStyle = 'rgba(255, 110, 110, 0.85)';
        ctx.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        ctx.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
      });
      const pBox = getPlayerCollider(this.player.x, this.player.y);
      ctx.fillStyle = 'rgba(72, 235, 120, 0.35)';
      ctx.strokeStyle = '#6bff97';
      ctx.fillRect(pBox.left, pBox.top, pBox.right - pBox.left, pBox.bottom - pBox.top);
      ctx.strokeRect(pBox.left, pBox.top, pBox.right - pBox.left, pBox.bottom - pBox.top);

      ctx.strokeStyle = 'rgba(110, 225, 255, 0.55)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.currentTarget) {
        const tx = (this.currentTarget.tx + 0.5) * TILE_SIZE;
        const ty = (this.currentTarget.ty + 0.5) * TILE_SIZE;
        ctx.fillStyle = '#ffe866';
        ctx.beginPath();
        ctx.arc(tx, ty, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();

    // Subtle seasonal tint
    if (this.season === 'Autumn') {
      ctx.fillStyle = 'rgba(214, 138, 56, 0.08)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if (this.season === 'Winter') {
      ctx.fillStyle = 'rgba(176, 214, 245, 0.14)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    // Weather Overlays (rain, storm, fog, snow, cloudy)
    this.renderWeatherOverlay(ctx);

    this.renderDayNightLighting(darkness, camX, camY);

    if (this.lightningFlash > 0) {
      ctx.fillStyle = `rgba(240, 248, 255, ${this.lightningFlash * 0.5})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    if (this.sleepFade > 0) {
      ctx.fillStyle = `rgba(12, 16, 26, ${Math.min(1, this.sleepFade)})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }
  }

  private renderWeatherOverlay(ctx: CanvasRenderingContext2D): void {
    const w = this.viewWidth;
    const h = this.viewHeight;
    if (this.weather === 'cloudy') {
      ctx.fillStyle = 'rgba(60, 74, 88, 0.1)';
      ctx.fillRect(0, 0, w, h);
    } else if (this.weather === 'fog') {
      ctx.fillStyle = 'rgba(210, 224, 232, 0.24)';
      ctx.fillRect(0, 0, w, h);
    } else if (this.weather === 'rain' || this.weather === 'storm') {
      ctx.fillStyle = this.weather === 'storm' ? 'rgba(22, 34, 54, 0.26)' : 'rgba(38, 58, 80, 0.14)';
      ctx.fillRect(0, 0, w, h);
      const count = this.lowFx ? (this.weather === 'storm' ? 40 : 24) : this.weather === 'storm' ? 95 : 58;
      ctx.strokeStyle = 'rgba(190, 225, 255, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const px = ((i * 97 + this.worldAnimTime * 220) % (w + 60)) - 30;
        const py = ((i * 173 + this.worldAnimTime * 540) % (h + 40)) - 20;
        ctx.moveTo(px, py);
        ctx.lineTo(px - 6, py + 16);
      }
      ctx.stroke();
    } else if (this.weather === 'snow') {
      ctx.fillStyle = 'rgba(235, 245, 255, 0.72)';
      const snowCount = this.lowFx ? 28 : 65;
      for (let i = 0; i < snowCount; i++) {
        const sx = ((i * 113 + Math.sin(this.worldAnimTime + i) * 28 + this.worldAnimTime * 22) % w + w) % w;
        const sy = (i * 89 + this.worldAnimTime * (42 + (i % 4) * 10)) % h;
        const sz = i % 3 === 0 ? 3 : 2;
        ctx.fillRect(sx, sy, sz, sz);
      }
    }
  }

  private drawTreeCanopy(ctx: CanvasRenderingContext2D, obj: WorldObject): void {
    const shakeX = obj.shakeTimer > 0 ? Math.sin(obj.shakeTimer * 65) * 2.5 : 0;
    const baseX = obj.tx * TILE_SIZE + shakeX;
    const baseY = obj.ty * TILE_SIZE;
    const v = Math.abs(Math.floor(obj.variant || 0));
    const cx = (obj.tx + 0.5) * TILE_SIZE;
    const behindCanopy = this.player.y < baseY + 18 && Math.abs(this.player.x - cx) < 30 && this.player.y > baseY - 46;
    const windSway = Math.sin(this.worldAnimTime * 1.8 + obj.tx * 0.7 + obj.ty * 0.4) * 1.1;
    const drawX = Math.round(baseX + windSway);

    if (behindCanopy) {
      ctx.save();
      ctx.globalAlpha = 0.52;
    }

    if (obj.type === 'oak_tree') {
      const useVariant = obj.variant === 2 && !obj.hasFruit ? 0 : v % this.atlas.oakTree.length;
      const img = this.atlas.oakTree[useVariant];
      ctx.drawImage(img, 0, 0, 64, 46, drawX - 16, Math.round(baseY - 40), 64, 46);
    } else if (obj.type === 'pine_tree') {
      const img = this.atlas.pineTree[v % this.atlas.pineTree.length];
      ctx.drawImage(img, 0, 0, 56, 54, drawX - 12, Math.round(baseY - 44), 56, 54);
    }

    if (behindCanopy) ctx.restore();
  }

  private drawWorldObject(ctx: CanvasRenderingContext2D, obj: WorldObject, campfireFrame: number, furnaceFrame: number): void {
    const shakeX = obj.shakeTimer > 0 ? Math.sin(obj.shakeTimer * 65) * 2.5 : 0;
    const baseX = obj.tx * TILE_SIZE + shakeX;
    const baseY = obj.ty * TILE_SIZE;
    const v = Math.abs(Math.floor(obj.variant || 0));

    const windSway =
      obj.type === 'fiber_tuft' || obj.type === 'wildflower'
        ? Math.sin(this.worldAnimTime * 1.8 + obj.tx * 0.7 + obj.ty * 0.4) * 1.5
        : 0;
    const drawX = Math.round(baseX + windSway);

    switch (obj.type) {
      case 'oak_tree': {
        // Trunk & ground shadow layer only (canopy drawn in separate Y-sorted pass)
        const useVariant = obj.variant === 2 && !obj.hasFruit ? 0 : v % this.atlas.oakTree.length;
        const img = this.atlas.oakTree[useVariant];
        ctx.drawImage(img, 0, 46, 64, 26, Math.round(baseX) - 16, Math.round(baseY + 6), 64, 26);
        break;
      }
      case 'pine_tree': {
        // Trunk & ground shadow layer only (foliage drawn in separate Y-sorted pass)
        const img = this.atlas.pineTree[v % this.atlas.pineTree.length];
        ctx.drawImage(img, 0, 54, 56, 22, Math.round(baseX) - 12, Math.round(baseY + 10), 56, 22);
        break;
      }
      case 'rock':
        ctx.drawImage(this.atlas.rock[v % this.atlas.rock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'ore_rock':
        ctx.drawImage(this.atlas.oreRock[v % this.atlas.oreRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'iron_rock':
        ctx.drawImage(this.atlas.ironRock[v % this.atlas.ironRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'coal_rock':
        ctx.drawImage(this.atlas.coalRock[v % this.atlas.coalRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'berry_bush':
        ctx.drawImage(obj.hasFruit ? this.atlas.berryBushFull : this.atlas.berryBushEmpty, Math.round(baseX), Math.round(baseY));
        break;
      case 'fiber_tuft':
        ctx.drawImage(this.atlas.fiberTuft[v % this.atlas.fiberTuft.length], drawX, Math.round(baseY));
        break;
      case 'wildflower':
        ctx.drawImage(this.atlas.wildflower[v % this.atlas.wildflower.length], drawX, Math.round(baseY));
        break;
      case 'mushroom':
        ctx.drawImage(this.atlas.mushroom[v % this.atlas.mushroom.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'log':
        ctx.drawImage(this.atlas.log, Math.round(baseX), Math.round(baseY));
        break;
      case 'campfire':
        ctx.drawImage((obj.fuel ?? 0) > 0 ? this.atlas.campfireFrames[campfireFrame % 3] : this.atlas.campfireOut, Math.round(baseX), Math.round(baseY));
        break;
      case 'large_bonfire':
        ctx.drawImage((obj.fuel ?? 0) > 0 ? this.atlas.bonfireFrames[campfireFrame % 3] : this.atlas.bonfireOut, Math.round(baseX - 6), Math.round(baseY - 10));
        break;
      case 'torch':
        ctx.drawImage(this.atlas.torchFrames[furnaceFrame % 2], Math.round(baseX), Math.round(baseY - 6));
        break;
      case 'furnace':
        ctx.drawImage(this.atlas.furnaceFrames[furnaceFrame % 2], Math.round(baseX), Math.round(baseY));
        break;
      case 'workbench':
        ctx.drawImage(this.atlas.workbench, Math.round(baseX), Math.round(baseY));
        break;
      case 'cooking_station':
        ctx.drawImage(this.atlas.cookingStation, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_house':
        ctx.drawImage(this.atlas.woodenHouse, Math.round(baseX - 16), Math.round(baseY - 36));
        break;
      case 'stone_house':
        ctx.drawImage(this.atlas.stoneHouse, Math.round(baseX - 16), Math.round(baseY - 36));
        break;
      case 'wooden_fence':
        ctx.drawImage(this.atlas.woodenFence, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_wall':
        ctx.drawImage(this.atlas.woodenWall, Math.round(baseX), Math.round(baseY - 2));
        break;
      case 'stone_wall':
        ctx.drawImage(this.atlas.stoneWall, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_gate':
        ctx.drawImage(obj.isOpen ? this.atlas.woodenGateOpen : this.atlas.woodenGateClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'stone_gate':
        ctx.drawImage(obj.isOpen ? this.atlas.stoneGateOpen : this.atlas.stoneGateClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'watchtower':
        ctx.drawImage(this.atlas.watchtower, Math.round(baseX - 12), Math.round(baseY - 44));
        break;
      case 'defensive_spikes':
        ctx.drawImage(this.atlas.defensiveSpikes, Math.round(baseX), Math.round(baseY));
        break;
      case 'bench':
        ctx.drawImage(this.atlas.bench, Math.round(baseX), Math.round(baseY));
        break;
      case 'lamp':
        ctx.drawImage(this.atlas.lamp, Math.round(baseX), Math.round(baseY - 12));
        break;
      case 'chest':
        ctx.drawImage(this.atlas.chest, Math.round(baseX), Math.round(baseY));
        break;
      case 'treasure_chest':
        ctx.drawImage(obj.opened ? this.atlas.treasureOpen : this.atlas.treasureClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'ruin_pillar':
        ctx.drawImage(this.atlas.ruinPillar, Math.round(baseX - 2), Math.round(baseY - 16));
        break;
      case 'shrine':
        ctx.drawImage(this.atlas.shrine, Math.round(baseX - 6), Math.round(baseY - 18));
        break;
      case 'signpost':
        ctx.drawImage(this.atlas.signpost, Math.round(baseX), Math.round(baseY));
        break;
    }
  }

  private renderDayNightLighting(darkness: number, camX: number, camY: number): void {
    const h = (this.minute % 1440) / 60;
    if (h >= 16.5 && h < 19.2) {
      const t = 1 - Math.abs(h - 17.85) / 1.35;
      this.ctx.fillStyle = `rgba(245, 138, 66, ${t * 0.16})`;
      this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if (h >= 5.0 && h < 7.2) {
      const t = 1 - Math.abs(h - 6.1) / 1.1;
      this.ctx.fillStyle = `rgba(255, 198, 128, ${t * 0.12})`;
      this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    if (darkness <= 0.01) return;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const lctx = this.lightCtx;
    lctx.clearRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(10, 15, 36, ${darkness})`;
    lctx.fillRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'destination-out';
    const scaleX = lw / this.viewWidth;
    const scaleY = lh / this.viewHeight;
    const mask = this.chunks.lightMask;

    // Fast sprite stamping — zero createRadialGradient calls per frame!
    const punch = (wx: number, wy: number, radiusPx: number, alpha = 1) => {
      const sx = (wx - camX) * this.pixelScale * scaleX;
      const sy = (wy - camY) * this.pixelScale * scaleY;
      const r = radiusPx * this.pixelScale * scaleX;
      if (sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;
      lctx.globalAlpha = alpha;
      lctx.drawImage(mask, sx - r, sy - r, r * 2, r * 2);
    };

    punch(this.player.x, this.player.y - 10, this.player.lookoutActive ? 105 : 74, 0.88);
    const flicker = this.lowFx ? 0 : Math.sin(this.worldAnimTime * 9.5) * 4;
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    this.chunks.forEachNearbyLight(
      camX + viewWWorld * 0.5,
      camY + viewHWorld * 0.5,
      Math.max(viewWWorld, viewHWorld) * 0.75 + 220,
      (obj) => {
        if (obj.type === 'campfire' && (obj.fuel ?? 0) > 0) punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 134 + flicker, 1);
        else if (obj.type === 'large_bonfire' && (obj.fuel ?? 0) > 0) punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 224 + flicker, 1);
        else if (obj.type === 'torch') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 96 + flicker, 0.95);
        else if (obj.type === 'furnace') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 118 + flicker, 1);
        else if (obj.type === 'lamp' || obj.type === 'wooden_house' || obj.type === 'stone_house') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.35) * TILE_SIZE, 130, 1);
        else if (obj.type === 'shrine') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.2) * TILE_SIZE, 96, 0.95);
      }
    );

    // Completed village buildings glow softly at night
    for (const b of this.village.buildings) {
      if (b.stage >= 4) {
        punch((b.tx + 0.5) * TILE_SIZE, (b.ty + 0.3) * TILE_SIZE, 118, 0.92);
      }
    }

    lctx.globalAlpha = 1;
    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewWidth, this.viewHeight);
    this.ctx.restore();
  }

  private rebuildMinimapCache(): void {
    const w = this.world.width;
    const h = this.world.height;
    this.minimapCacheCanvas.width = w;
    this.minimapCacheCanvas.height = h;
    const mctx = this.minimapCacheCanvas.getContext('2d');
    if (!mctx) return;
    const img = mctx.createImageData(w, h);
    const data = img.data;
    const palette: Record<number, [number, number, number]> = {
      [TileType.DEEP_WATER]: [36, 94, 142],
      [TileType.WATER]: [60, 138, 194],
      [TileType.SAND]: [227, 199, 138],
      [TileType.FOREST_FLOOR]: [52, 102, 54],
      [TileType.MEADOW_GRASS]: [116, 179, 78],
      [TileType.DIRT]: [189, 145, 90],
      [TileType.BRIDGE]: [140, 90, 50],
      [TileType.STONE_FLOOR]: [151, 161, 156],
      [TileType.MOUNTAIN]: [120, 126, 128],
      [TileType.CAVE_FLOOR]: [56, 56, 66],
      [TileType.RUINS_FLOOR]: [111, 130, 124],
      [TileType.TILLED_SOIL]: [138, 96, 59],
      [TileType.WATERED_SOIL]: [110, 74, 44],
    };
    for (let i = 0; i < w * h; i++) {
      const rgb = palette[this.world.tiles[i]] ?? [91, 156, 70];
      const o = i * 4;
      data[o] = rgb[0];
      data[o + 1] = rgb[1];
      data[o + 2] = rgb[2];
      data[o + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
    this.minimapDirty = false;
  }

  public renderMinimap(targetCanvas: HTMLCanvasElement, showFullLabels = false): void {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    if (this.minimapDirty || this.minimapCacheCanvas.width !== this.world.width) {
      this.rebuildMinimapCache();
    }
    const cw = targetCanvas.width;
    const ch = targetCanvas.height;
    const sx = cw / this.world.width;
    const sy = ch / this.world.height;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.minimapCacheCanvas, 0, 0, cw, ch);

    // Optional fog-of-war showing discovered 12x12 chunks
    if (this.mapSettings.showDiscovered) {
      ctx.fillStyle = 'rgba(18, 16, 26, 0.58)';
      const step = 12;
      for (let cy = 0; cy < this.world.height; cy += step) {
        for (let cx = 0; cx < this.world.width; cx += step) {
          const key = `${Math.floor(cx / step)},${Math.floor(cy / step)}`;
          if (!this.discoveredChunks.has(key)) {
            ctx.fillRect(cx * sx, cy * sy, step * sx + 1, step * sy + 1);
          }
        }
      }
    }

    // Trade roads linking distant settlements (shown on Medium/High full map)
    if (showFullLabels && this.mapSettings.showVillages && this.mapSettings.detail !== 'low') {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 212, 152, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      const homeX = this.village.centerTx * sx;
      const homeY = this.village.centerTy * sy;
      for (const s of this.civilization.settlements) {
        if (s.specialty === 'goblin') continue;
        ctx.beginPath();
        ctx.moveTo(homeX, homeY);
        ctx.lineTo(s.mapTx * sx, s.mapTy * sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Key structures only when detail is Medium/High
    if (this.mapSettings.detail !== 'low') {
      for (const obj of this.world.objects) {
        if (obj.type === 'campfire' || obj.type === 'large_bonfire' || obj.type === 'wooden_house' || obj.type === 'stone_house') {
          ctx.fillStyle = '#ff992b';
          ctx.fillRect(obj.tx * sx - 1, obj.ty * sy - 1, 3.5, 3.5);
        } else if (this.mapSettings.detail === 'high' && (obj.type === 'wooden_wall' || obj.type === 'stone_wall' || obj.type === 'watchtower')) {
          ctx.fillStyle = '#d9cbb8';
          ctx.fillRect(obj.tx * sx - 0.5, obj.ty * sy - 0.5, 2, 2);
        } else if (obj.type === 'shrine') {
          ctx.fillStyle = '#56f0f5';
          ctx.fillRect(obj.tx * sx - 1.5, obj.ty * sy - 1.5, 4, 4);
        } else if (this.mapSettings.detail === 'high' && obj.type === 'treasure_chest' && !obj.opened) {
          ctx.fillStyle = '#ffd94a';
          ctx.fillRect(obj.tx * sx - 1, obj.ty * sy - 1, 3, 3);
        }
      }
    }

    // Elaria Village & distant civilizations
    if (this.mapSettings.showVillages) {
      for (const b of this.village.buildings) {
        ctx.fillStyle = b.stage >= 4 ? '#f2c14e' : '#b89468';
        ctx.fillRect(b.tx * sx - 1.5, b.ty * sy - 1.5, 4, 4);
      }
      for (const s of this.civilization.settlements) {
        const vx = s.mapTx * sx;
        const vy = s.mapTy * sy;
        ctx.fillStyle = s.specialty === 'goblin' ? '#6ac44f' : '#ffe38a';
        ctx.beginPath();
        ctx.arc(vx, vy, showFullLabels ? 4.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (showFullLabels) {
          ctx.font = 'bold 8px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#1b110a';
          ctx.fillText(s.name, vx + 1, vy - 6);
          ctx.fillStyle = s.specialty === 'goblin' ? '#b8ff9e' : '#fff3c4';
          ctx.fillText(s.name, vx, vy - 7);
        }
      }
      if (this.civilization.playerKingdom?.founded) {
        const kx = this.civilization.playerKingdom.centerTx * sx;
        const ky = this.civilization.playerKingdom.centerTy * sy;
        ctx.fillStyle = '#ff94c2';
        ctx.beginPath();
        ctx.arc(kx, ky, showFullLabels ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (this.mapSettings.detail === 'high') {
      ctx.fillStyle = '#8fe8ff';
      for (const v of this.village.villagers) {
        ctx.fillRect((v.x / TILE_SIZE) * sx - 1, (v.y / TILE_SIZE) * sy - 1, 2, 2);
      }
    }

    // World Landmarks
    if (showFullLabels && this.mapSettings.detail !== 'low') {
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      for (const lm of this.world.landmarks) {
        const lx = lm.tx * sx;
        const ly = lm.ty * sy;
        ctx.fillStyle = '#1b110a';
        ctx.fillText(lm.label, lx + 1, ly - 5);
        ctx.fillStyle = lm.color;
        ctx.fillText(lm.label, lx, ly - 6);
      }
    }

    // Custom Player Map Markers
    for (const m of this.markers) {
      const mx = m.tx * sx;
      const my = m.ty * sy;
      ctx.fillStyle = '#1b110a';
      ctx.beginPath();
      ctx.arc(mx, my, showFullLabels ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(mx, my, showFullLabels ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (showFullLabels) {
        ctx.font = 'bold 9px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5d6';
        ctx.fillText(m.label, mx, my + 13);
      }
    }

    // Player Dot
    if (this.mapSettings.showPlayer) {
      const px = (this.player.x / TILE_SIZE) * sx;
      const py = (this.player.y / TILE_SIZE) * sy;
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = '#fff59c';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  private emitHud(): void {
    const activeSlot = this.inventory[this.selectedSlot];
    const buildModeItem = activeSlot && (ITEMS[activeSlot.item].placesObject || ITEMS[activeSlot.item].placesTile !== undefined) ? activeSlot.item : null;
    const activeV = this.activeVillagerId ? this.village.villagers.find((v) => v.id === this.activeVillagerId) ?? null : null;
    const stalkerDistance = this.stalker?.active
      ? Math.round(Math.hypot(this.player.x - this.stalker.x, this.player.y - this.stalker.y))
      : null;

    this.onHudUpdate({
      mode: this.mode,
      day: this.day,
      season: this.season,
      weather: this.weather,
      minute: this.minute,
      timeString: formatGameTime(this.minute),
      phaseLabel: getDayPhase(this.minute),
      isNight: isNightHour(this.minute),
      timeSpeed: this.timeSpeed,
      lowFx: this.lowFx,
      debugColliders: this.debugColliders,
      stage: this.getProgressionStage(),
      biome: biomeAt(this.world, Math.floor(this.player.x / TILE_SIZE), Math.floor(this.player.y / TILE_SIZE)),
      inSafeZone: this.isInSafeZone(this.player.x, this.player.y),
      sitting: this.player.sitting,
      lookoutActive: this.player.lookoutActive,
      isSwimming: this.player.isSwimming,
      inShallowWater: this.player.inShallowWater,
      isDiving: this.player.isDiving,
      oxygen: Math.round(this.player.oxygen),
      maxOxygen: this.player.maxOxygen,
      inBoat: this.player.inBoat,
      hasBoat: this.player.hasBoat,
      stalkerDistance,
      stalkerBehavior: this.stalker?.active ? this.stalker.behavior : null,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      hunger: Math.round(this.player.hunger),
      maxHunger: this.player.maxHunger,
      thirst: Math.round(this.player.thirst),
      maxThirst: this.player.maxThirst,
      defense: this.getDefense(),
      coins: this.player.coins,
      waterCanCharges: this.player.waterCanCharges,
      maxWaterCanCharges: this.player.maxWaterCanCharges,
      inventory: this.inventory.map((s) => (s ? { ...s } : null)),
      equipment: { ...this.equipment },
      selectedSlot: this.selectedSlot,
      selectedTile: this.getSelectedTileInfo(),
      targetLabel: this.currentTarget?.label ?? null,
      targetShortLabel: this.currentTarget?.shortLabel ?? null,
      targetAction: this.currentTarget?.actionType ?? null,
      canInteract: Boolean(this.currentTarget),
      nearbyStations: this.getNearbyStations(),
      activeCraftingStation: this.activeCraftingStation,
      activeInterior: this.activeInteriorId
        ? (() => {
            const intr = this.interiors.get(this.activeInteriorId!);
            return intr
              ? {
                  id: intr.id,
                  name: intr.name,
                  ownerType: intr.ownerType,
                  houseType: intr.houseType,
                  level: intr.level,
                  hasSpouse: Boolean(this.family.spouseId && intr.ownerType === 'player'),
                  childCount: intr.ownerType === 'player' ? this.family.children.length : 0,
                }
              : null;
          })()
        : null,
      sleepPrompt: this.sleepPrompt ? { ...this.sleepPrompt } : null,
      family: {
        ...this.family,
        spouseIds: this.getSpouseIds(),
        children: this.family.children.map((c) => ({ ...c })),
      },
      playerHouseCount: Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player').length,
      buildModeItem,
      interactionMode: this.interactionMode,
      movingBuilding: this.movingBuilding
        ? { type: this.movingBuilding.type, label: this.formatObjectName(this.movingBuilding.type) }
        : null,
      demolishPrompt: this.demolishPrompt ? { ...this.demolishPrompt } : null,
      civilization: {
        ...this.civilization,
        reputations: { ...this.civilization.reputations, village: this.village.reputation },
        settlements: this.civilization.settlements.map((s) => ({ ...s })),
        captives: this.civilization.captives.map((c) => ({ ...c })),
        events: this.civilization.events.slice(0, 18).map((e) => ({ ...e })),
        playerKingdom: this.civilization.playerKingdom
          ? {
              ...this.civilization.playerKingdom,
              officials: { ...this.civilization.playerKingdom.officials },
              policies: { ...this.civilization.playerKingdom.policies },
            }
          : undefined,
      },
      mapSettings: { ...this.mapSettings },
      fishingActive: this.player.fishingTimer > 0,
      dodgeReady: this.player.dodgeCooldown <= 0,
      toast: this.toast ? { id: this.toast.id, text: this.toast.text } : null,
      banner: this.banner ? { id: this.banner.id, kind: this.banner.kind, title: this.banner.title, subtitle: this.banner.subtitle } : null,
      activity: this.activityBar ? { ...this.activityBar } : null,
      appearance: { ...this.player.appearance },
      skills: {
        farming: { ...this.skills.farming },
        mining: { ...this.skills.mining },
        woodcutting: { ...this.skills.woodcutting },
        fishing: { ...this.skills.fishing },
        combat: { ...this.skills.combat },
        crafting: { ...this.skills.crafting },
      },
      quests: { ...this.quests },
      achievements: { ...this.achievements },
      journal: {
        ...this.journal,
        items: [...this.journal.items],
        crops: [...this.journal.crops],
        monsters: [...this.journal.monsters],
        biomes: [...this.journal.biomes],
      },
      markers: [...this.markers],
      openChestId: this.openChestId,
      openChestIsVillage: this.openChestIsVillage,
      chestInventory: this.openChestId ? (this.chests.get(this.openChestId) ?? []).map((s) => (s ? { ...s } : null)) : [],
      npcDialogue: this.npcDialogue,
      activeVillager: activeV ? { ...activeV, shopStock: activeV.shopStock.map((e) => ({ ...e })) } : null,
      villageSummary: {
        wood: this.village.wood,
        stone: this.village.stone,
        planks: this.village.planks,
        food: this.village.food,
        iron: this.village.iron,
        crystal: this.village.crystal,
        gold: this.village.gold,
        level: this.village.level,
        reputation: this.village.reputation,
        tradeBanned: this.village.reputation < -25,
        raidActive: this.village.raidActive,
        raidWarning: this.village.raidWarningDay === this.day + 1 || (this.day >= 3 && this.day % 3 === 0 && !isNightHour(this.minute)),
        buildingsTotal: this.village.buildings.length,
        buildingsComplete: this.village.buildings.filter((b) => b.stage >= 4).length,
        buildingsDamaged: this.village.buildings.filter((b) => b.stage >= 4 && b.hp < b.maxHp).length,
        activeBuilds: this.village.buildings
          .filter((b) => b.stage < 4)
          .map((b) => ({ id: b.id, type: b.type, stage: b.stage, progress: Math.round(b.progress), hp: Math.round(b.hp), maxHp: b.maxHp })),
        buildingsList: this.village.buildings.map((b) => ({ id: b.id, type: b.type, stage: b.stage, progress: Math.round(b.progress), hp: Math.round(b.hp), maxHp: b.maxHp })),
        villagerCount: this.village.villagers.length,
        guardCount: this.village.villagers.filter((v) => v.profession === 'guard').length,
        guardianCount: this.village.guardians.length,
        guardianProject: { ...this.village.guardianProject },
      },
      villagersList: this.village.villagers.map((v) => ({ ...v, shopStock: v.shopStock.map((e) => ({ ...e })) })),
      seed: this.world.seed,
      muted: sound.muted,
      hasSave: this.hasSave(),
      tileX: Math.floor(this.player.x / TILE_SIZE),
      tileY: Math.floor(this.player.y / TILE_SIZE),
      worldWidth: this.world.width,
      worldHeight: this.world.height,
    });
  }
}
