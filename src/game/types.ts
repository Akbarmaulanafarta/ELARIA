export type Direction = 'down' | 'up' | 'left' | 'right';

export type GameMode = 'TITLE' | 'PLAYING' | 'PAUSED';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow';

export type BiomeType =
  | 'meadow'
  | 'forest'
  | 'river'
  | 'lake'
  | 'mountain'
  | 'cave'
  | 'ruins'
  | 'secret'
  | 'dense_forest'
  | 'ancient_forest'
  | 'snow_mountains'
  | 'frozen_tundra'
  | 'desert'
  | 'swamp'
  | 'volcanic'
  | 'crystal_forest'
  | 'dark_forest'
  | 'dragon_territory';

export enum TileType {
  DEEP_WATER = 0,
  WATER = 1,
  SAND = 2,
  GRASS = 3,
  MEADOW_GRASS = 4,
  FOREST_FLOOR = 5,
  DIRT = 6,
  BRIDGE = 7,
  STONE_FLOOR = 8,
  MOUNTAIN = 9,
  CAVE_FLOOR = 10,
  RUINS_FLOOR = 11,
  TILLED_SOIL = 12,
  WATERED_SOIL = 13,
  SNOW = 14,
  DESERT_SAND = 15,
  SWAMP_MUD = 16,
  VOLCANIC_ROCK = 17,
  CRYSTAL_FLOOR = 18,
  DARK_FLOOR = 19,
  DRAGON_GROUND = 20,
  LAVA = 21,
}

export type ObjectType =
  | 'oak_tree'
  | 'pine_tree'
  | 'rock'
  | 'ore_rock'
  | 'iron_rock'
  | 'coal_rock'
  | 'berry_bush'
  | 'fiber_tuft'
  | 'wildflower'
  | 'mushroom'
  | 'log'
  | 'campfire'
  | 'large_bonfire'
  | 'torch'
  | 'shrine'
  | 'signpost'
  | 'lilypad'
  | 'reed'
  | 'treasure_chest'
  | 'chest'
  | 'workbench'
  | 'furnace'
  | 'cooking_station'
  | 'wooden_house'
  | 'stone_house'
  | 'wooden_fence'
  | 'wooden_wall'
  | 'stone_wall'
  | 'wooden_gate'
  | 'stone_gate'
  | 'watchtower'
  | 'defensive_spikes'
  | 'bench'
  | 'lamp'
  | 'ruin_pillar'
  | 'underwater_kelp'
  | 'underwater_coral'
  | 'underwater_pearl'
  | 'sunken_chest';

export type ItemCategory =
  | 'resource'
  | 'food'
  | 'seeds'
  | 'tool'
  | 'weapon'
  | 'armor'
  | 'material'
  | 'potion'
  | 'misc';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type ToolKind = 'axe' | 'pickaxe' | 'hoe' | 'watering_can' | 'fishing_rod' | 'sword' | 'armor';

export type StationType = 'hand' | 'workbench' | 'furnace' | 'cooking';

export type GameStage = 'early' | 'mid' | 'late';

export type CropId =
  | 'wheat'
  | 'carrot'
  | 'potato'
  | 'tomato'
  | 'strawberry'
  | 'corn'
  | 'pumpkin'
  | 'sunflower';

export type SkillId = 'farming' | 'mining' | 'woodcutting' | 'fishing' | 'combat' | 'crafting';

export type MonsterKind =
  | 'slime'
  | 'wild_boar'
  | 'forest_wolf'
  | 'bear'
  | 'skeleton'
  | 'forest_spirit'
  | 'ruin_guardian';

export type AnimalKind = 'rabbit' | 'deer' | 'chicken' | 'bird';

export type ItemId =
  // Resources & Materials
  | 'wood'
  | 'wood_plank'
  | 'wood_stick'
  | 'stone'
  | 'fiber'
  | 'rope'
  | 'iron_ore'
  | 'iron_ingot'
  | 'coal'
  | 'crystal'
  | 'wildflower'
  | 'fertilizer'
  | 'slime_gel'
  | 'bone'
  | 'spirit_essence'
  | 'leather'
  | 'raw_meat'
  // Food & Potions
  | 'berry'
  | 'apple'
  | 'mushroom'
  | 'raw_fish'
  | 'rare_fish'
  | 'cooked_fish'
  | 'cooked_meat'
  | 'berry_juice'
  | 'vegetable_soup'
  | 'tonic'
  | 'healing_potion'
  | 'corn_bread'
  // Crops
  | 'wheat'
  | 'carrot'
  | 'potato'
  | 'tomato'
  | 'strawberry'
  | 'corn'
  | 'pumpkin'
  | 'sunflower'
  // Seeds
  | 'wheat_seed'
  | 'carrot_seed'
  | 'potato_seed'
  | 'tomato_seed'
  | 'strawberry_seed'
  | 'corn_seed'
  | 'pumpkin_seed'
  | 'sunflower_seed'
  // Tools & Weapons
  | 'wooden_axe'
  | 'stone_axe'
  | 'wooden_pickaxe'
  | 'stone_pickaxe'
  | 'wooden_hoe'
  | 'watering_can'
  | 'fishing_rod'
  | 'wooden_sword'
  | 'stone_sword'
  | 'crystal_blade'
  // Placeables, Defenses & Buildings
  | 'campfire_kit'
  | 'large_bonfire_kit'
  | 'torch_kit'
  | 'chest_kit'
  | 'workbench_kit'
  | 'furnace_kit'
  | 'cooking_kit'
  | 'wooden_house_kit'
  | 'stone_house_kit'
  | 'wooden_fence_kit'
  | 'wooden_wall_kit'
  | 'stone_wall_kit'
  | 'wooden_gate_kit'
  | 'stone_gate_kit'
  | 'watchtower_kit'
  | 'defensive_spikes_kit'
  | 'bench_kit'
  | 'stone_path'
  | 'lamp_kit'
  | 'farm_plot_kit'
  // Water, Armor, Stalker & Boss Items
  | 'kelp'
  | 'coral'
  | 'pearl'
  | 'shell'
  | 'sunken_wood'
  | 'sea_soup'
  | 'rowboat_kit'
  | 'leather_armor'
  | 'iron_armor'
  | 'crystal_armor'
  | 'shadow_charm'
  | 'shadow_relic'
  | 'guardian_core'
  // Furniture, Beds & Social Items
  | 'bed_simple_kit'
  | 'bed_comfortable_kit'
  | 'bed_luxury_kit'
  | 'table_kit'
  | 'chair_kit'
  | 'bookshelf_kit'
  | 'rug_kit'
  | 'decoration_kit'
  | 'wedding_ring'
  // Dragon Hunting Rewards & Legendary Gear
  | 'dragon_scale'
  | 'dragon_bone'
  | 'dragon_claw'
  | 'dragon_heart'
  | 'dragon_blade'
  | 'dragon_armor';

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  maxStack: number;
  sellPrice: number;
  buyPrice?: number;
  usage: string;
  healHp?: number;
  healStamina?: number;
  healHunger?: number;
  healThirst?: number;
  toolKind?: ToolKind;
  toolPower?: number;
  damage?: number;
  defense?: number;
  maxDurability?: number;
  cropId?: CropId;
  placesObject?: ObjectType;
  placesTile?: TileType;
}

export interface CropDef {
  id: CropId;
  name: string;
  seedItem: ItemId;
  harvestItem: ItemId;
  growDays: number;
  seasons: Season[];
  regrows: boolean;
  color: string;
  accentColor: string;
}

export interface CraftRecipe {
  id: string;
  result: ItemId;
  resultCount: number;
  ingredients: { item: ItemId; count: number }[];
  label: string;
  station: StationType;
  category: 'Basic' | 'Tools' | 'Consumables' | 'Buildings' | 'Defense';
  unlockSkill?: { skill: SkillId; level: number };
}

export interface InventorySlot {
  item: ItemId;
  count: number;
  durability?: number;
}

export interface FarmPlot {
  tx: number;
  ty: number;
  cropId: CropId | null;
  progress: number;
  watered: boolean;
  fertilized: boolean;
}

export interface WorldObject {
  id: number;
  type: ObjectType;
  tx: number;
  ty: number;
  variant: number;
  hp: number;
  maxHp: number;
  solid: boolean;
  hasFruit?: boolean;
  opened?: boolean;
  /** For gates: true = open (walkable), false = closed (blocks movement) */
  isOpen?: boolean;
  /** For campfires / large bonfires: burn fuel in seconds */
  fuel?: number;
  maxFuel?: number;
  shakeTimer: number;
  flashTimer: number;
  regrowDay?: number;
  chestId?: string;
}

export type HairStyle = 'short' | 'bob' | 'long' | 'spiky';

export interface PlayerAppearance {
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
}

export interface EquipmentState {
  weapon: InventorySlot | null;
  axe: InventorySlot | null;
  pickaxe: InventorySlot | null;
  hoe: InventorySlot | null;
  watering_can: InventorySlot | null;
  fishing_rod: InventorySlot | null;
  armor: InventorySlot | null;
}

export interface SkillProgress {
  level: number;
  xp: number;
}

export type SkillsState = Record<SkillId, SkillProgress>;

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  stage: GameStage;
  type: 'collect' | 'craft' | 'fish' | 'harvest' | 'kill' | 'build' | 'eat' | 'dive' | 'survive' | 'donate' | 'boss';
  targetItem?: ItemId;
  targetCount: number;
  rewardCoins: number;
  rewardItems: { item: ItemId; count: number }[];
}

export interface QuestProgress {
  progress: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardItems: { item: ItemId; count: number }[];
  rewardMaxHp?: number;
}

export interface AchievementProgress {
  unlocked: boolean;
  unlockedDay?: number;
}

export interface MonsterDef {
  kind: MonsterKind;
  name: string;
  maxHp: number;
  damage: number;
  speed: number;
  xp: number;
  drops: { item: ItemId; min: number; max: number; chance: number }[];
  color: string;
  accent: string;
  nightOnly?: boolean;
  isBeast: boolean;
  /** True for wild beasts that respect lit campfire protection zones */
  fearsFire: boolean;
  /** True for passive/territorial animals that attack mostly at night or when provoked */
  dayPassive?: boolean;
  isBoss?: boolean;
  biomes: BiomeType[];
}

export interface Monster {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  attackCooldown: number;
  hurtTimer: number;
  aiTimer: number;
  phase: number;
  aggro: boolean;
}

export interface Animal {
  id: number;
  kind: AnimalKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  fleeTimer: number;
  aiTimer: number;
  phase: number;
  color: string;
}

export interface MapMarker {
  id: string;
  tx: number;
  ty: number;
  label: string;
  color: string;
}

export interface NpcState {
  id: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  dir: Direction;
  waitTimer: number;
  animTime: number;
  dialogue: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  moving: boolean;
  sprinting: boolean;
  sitting: boolean;
  lookoutActive: boolean;
  isSwimming: boolean;
  inShallowWater: boolean;
  isDiving: boolean;
  diveTimer: number;
  oxygen: number;
  maxOxygen: number;
  inBoat: boolean;
  hasBoat: boolean;
  animTime: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  maxHunger: number;
  thirst: number;
  maxThirst: number;
  coins: number;
  waterCanCharges: number;
  maxWaterCanCharges: number;
  swingTimer: number;
  swingDuration: number;
  swingKind: 'axe' | 'pick' | 'hand' | 'sword' | 'hoe' | 'water' | 'fish';
  interactCooldown: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirY: number;
  invulnTimer: number;
  fishingTimer: number;
  fishingTarget: { tx: number; ty: number } | null;
  exhaustedNoticeTimer: number;
  footstepTimer: number;
  appearance: PlayerAppearance;
}

export type StalkerBehavior = 'stalking' | 'chasing' | 'telegraph' | 'recoiling' | 'fleeing' | 'distracted';

export interface StalkerState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  behavior: StalkerBehavior;
  telegraphTimer: number;
  attackCooldown: number;
  hurtTimer: number;
  whisperTimer: number;
  steerAngle: number;
  steerTimer: number;
  distractX: number;
  distractY: number;
  distractTimer: number;
  phase: number;
  spawnedNight: number;
}

export type VillagerProfession =
  | 'farmer'
  | 'blacksmith'
  | 'merchant'
  | 'carpenter'
  | 'builder'
  | 'fisherman'
  | 'miner'
  | 'guard'
  | 'cook';

export type VillageBuildingType =
  | 'small_house'
  | 'stone_house'
  | 'farmer_house'
  | 'merchant_house'
  | 'blacksmith_house'
  | 'blacksmith_workshop'
  | 'guard_house'
  | 'storage'
  | 'market'
  | 'guard_tower'
  | 'community_hall'
  | 'well';

export interface VillageBuilding {
  id: number;
  type: VillageBuildingType;
  tx: number;
  ty: number;
  /** 0 = foundation, 1 = framing, 2 = walls, 3 = roof, 4 = complete */
  stage: number;
  progress: number;
  hp: number;
  maxHp: number;
  ownerId: string | null;
  interiorId?: string;
  needsWood: number;
  needsStone: number;
  needsPlanks: number;
  woodDelivered: number;
  stoneDelivered: number;
  planksDelivered: number;
}

export interface VillageGuardian {
  id: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  animTime: number;
  attackCooldown: number;
  slamTimer: number;
  slamX: number;
  slamY: number;
  hurtTimer: number;
}

export interface GuardianProject {
  active: boolean;
  progress: number;
  stone: number;
  iron: number;
  wood: number;
  crystal: number;
  needsStone: number;
  needsIron: number;
  needsWood: number;
  needsCrystal: number;
}

export type BedQuality = 'simple' | 'comfortable' | 'luxury';

export type FurnitureKind =
  | 'bed_simple'
  | 'bed_comfortable'
  | 'bed_luxury'
  | 'table'
  | 'chair'
  | 'chest'
  | 'bookshelf'
  | 'fireplace'
  | 'decoration'
  | 'rug'
  | 'workbench'
  | 'cooking_station';

export interface InteriorFurniture {
  id: string;
  kind: FurnitureKind;
  tx: number;
  ty: number;
  ownedByVillage: boolean;
  chestId?: string;
  looted?: boolean;
}

export type PlayerHouseType =
  | 'wooden_cabin'
  | 'small_cottage'
  | 'stone_house'
  | 'large_house'
  | 'farmhouse';

export interface HouseInterior {
  id: string;
  name: string;
  ownerType: 'village' | 'player';
  ownerId: string | null;
  buildingId?: number;
  houseType: VillageBuildingType | PlayerHouseType;
  outdoorTx: number;
  outdoorTy: number;
  roomW: number;
  roomH: number;
  level: number;
  furniture: InteriorFurniture[];
  floorTint: string;
  wallTint: string;
}

export type ChildStage = 'baby' | 'toddler' | 'child';

export interface ChildState {
  id: string;
  name: string;
  stage: ChildStage;
  ageDays: number;
  appearance: PlayerAppearance;
  bond: number;
  lastInteractedDay: number;
  x: number;
  y: number;
  parentIds?: string[];
  parentNames?: string[];
}

export interface FamilyState {
  spouseId: string | null;
  spouseIds?: string[];
  marriedDay: number | null;
  familyProgress: number;
  children: ChildState[];
  pendingChildName: boolean;
}

export interface VillagerShopEntry {
  item: ItemId;
  count: number;
  basePrice: number;
}

export type VillagerActivity =
  | 'sleeping'
  | 'working'
  | 'socializing'
  | 'building'
  | 'repairing'
  | 'patrolling'
  | 'chasing_thief'
  | 'fleeing'
  | 'heading_home'
  | 'spouse_chore';

export type VillagerLifeStage = 'infant' | 'child' | 'teen' | 'adult' | 'elder';
export type PersonalityTrait = 'accepting' | 'romantic' | 'traditional' | 'independent';

export interface Villager {
  id: string;
  name: string;
  profession: VillagerProfession;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  workX: number;
  workY: number;
  targetX: number;
  targetY: number;
  dir: Direction;
  animTime: number;
  appearance: PlayerAppearance;
  activity: VillagerActivity;
  activityTimer: number;
  workAccum: number;
  aiTimer: number;
  gold: number;
  hunger: number;
  trust: number;
  affection?: number;
  jealousy?: number;
  personality: string;
  personalityTrait?: PersonalityTrait;
  likes: ItemId[];
  dislikes: ItemId[];
  story: string;
  romanceable: boolean;
  marriedToPlayer?: boolean;
  livesAtPlayerHome?: boolean;
  lastTalkDay?: number;
  lastGiftDay?: number;
  lastInviteDay?: number;
  personalQuestDone?: boolean;
  personalQuestItem?: ItemId;
  personalQuestCount?: number;
  spouseActivity?: string;
  spouseTask?: 'auto' | 'cook' | 'farm' | 'rest';
  ageDays?: number;
  lifeStage?: VillagerLifeStage;
  retired?: boolean;
  generation?: number;
  parentIds?: string[];
  childrenIds?: string[];
  villageId?: string;
  homeBuildingId: number | null;
  shopStock: VillagerShopEntry[];
  hp: number;
  maxHp: number;
  attackCooldown: number;
  angryTimer?: number;
  dialogue: string;
}

export interface VillageState {
  centerTx: number;
  centerTy: number;
  wood: number;
  stone: number;
  planks: number;
  food: number;
  iron: number;
  crystal: number;
  gold: number;
  level: number;
  reputation: number;
  raidActive: boolean;
  raidTimer: number;
  raidWarningDay: number | null;
  buildings: VillageBuilding[];
  villagers: Villager[];
  guardians: VillageGuardian[];
  guardianProject: GuardianProject;
  nextBuildingId: number;
  nextVillagerId: number;
  nextGuardianId: number;
}

export interface ActivityBar {
  label: string;
  progress: number;
  color: string;
}

export interface RewardBanner {
  id: number;
  kind: 'achievement' | 'levelup' | 'rare' | 'stalker' | 'raid' | 'boss';
  title: string;
  subtitle: string;
}

export type InteractionMode = 'normal' | 'demolish' | 'move';

export interface MovingBuildingState {
  tx: number;
  ty: number;
  type: ObjectType;
  variant: number;
  hp: number;
  maxHp: number;
  chestId?: string;
  fuel?: number;
  maxFuel?: number;
  isOpen?: boolean;
  interiorId?: string;
}

export interface DemolishPromptState {
  tx: number;
  ty: number;
  objectId: number | null;
  isFarmPlot: boolean;
  label: string;
  isVillageOwned: boolean;
  hpPct: number;
  refund: { item: ItemId; count: number }[];
  blockedReason: string | null;
  warningText: string | null;
}

export type DiplomacyStatus = 'allied' | 'friendly' | 'neutral' | 'tense' | 'hostile' | 'at_war';

export interface ReputationState {
  human: number;
  goblin: number;
  village: number;
  military: number;
}

export interface SettlementState {
  id: string;
  name: string;
  specialty: 'farming' | 'mining' | 'fishing' | 'woodcraft' | 'military' | 'goblin';
  culture: string;
  leader: string;
  population: number;
  level: number;
  prosperity: number;
  food: number;
  wood: number;
  stone: number;
  iron: number;
  gold: number;
  guards: number;
  buildings: number;
  territory: number;
  diplomacy: DiplomacyStatus;
  relationScore: number;
  warCooldownDays: number;
  mapTx: number;
  mapTy: number;
}

export interface CaptiveQuestState {
  id: string;
  villagerName: string;
  fromSettlement: string;
  goblinClanName: string;
  ransomGold: number;
  dayStarted: number;
  resolved: boolean;
  outcome?: 'rescued' | 'negotiated' | 'ransomed' | 'troops' | 'ignored';
}

export interface WorldEventEntry {
  id: string;
  day: number;
  kind:
    | 'raid'
    | 'festival'
    | 'border'
    | 'caravan'
    | 'refugee'
    | 'treaty'
    | 'war'
    | 'expansion'
    | 'birth'
    | 'marriage'
    | 'kidnap'
    | 'generation';
  title: string;
  detail: string;
}

export type HeroTitle =
  | 'Traveler'
  | 'Village Hero'
  | 'Village Protector'
  | 'Royal Advisor'
  | 'Military Commander'
  | 'Lord of the Land';

export type KingdomStage = 'settlement' | 'village' | 'town' | 'city' | 'kingdom';

export type OfficialRole =
  | 'village_chief'
  | 'treasurer'
  | 'military_commander'
  | 'head_builder'
  | 'merchant_rep'
  | 'agricultural_officer'
  | 'guard_captain';

export interface GovernancePolicies {
  taxRate: 'low' | 'normal' | 'high';
  foodDist: 'ration' | 'balanced' | 'generous';
  buildPriority: 'balanced' | 'housing' | 'defense' | 'market';
  militaryRecruit: 'minimal' | 'normal' | 'heavy';
  tradePolicy: 'open' | 'tariff' | 'subsidized';
}

export interface PlayerKingdomState {
  founded: boolean;
  name: string;
  centerTx: number;
  centerTy: number;
  stage: KingdomStage;
  population: number;
  treasury: number;
  foodSupply: number;
  woodStock: number;
  stoneStock: number;
  happiness: number;
  economy: number;
  security: number;
  satisfaction: number;
  militaryStrength: number;
  buildingsCount: number;
  territory: number;
  officials: Partial<Record<OfficialRole, string>>;
  policies: GovernancePolicies;
}

export type MapDetailLevel = 'low' | 'medium' | 'high';

export interface MapSettings {
  detail: MapDetailLevel;
  showVillages: boolean;
  showPlayer: boolean;
  showDiscovered: boolean;
}

export interface CivilizationState {
  settlements: SettlementState[];
  reputations: ReputationState;
  captives: CaptiveQuestState[];
  events: WorldEventEntry[];
  playerAgeDays: number;
  playerAgingSpeed: number;
  nextEventDay: number;
  contributionScore?: number;
  heroTitle?: HeroTitle;
  hasPlayerMonument?: boolean;
  playerKingdom?: PlayerKingdomState;
}

export interface DroppedItem {
  id: number;
  item: ItemId;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  age: number;
  pickupCooldown?: number;
  important?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Critter {
  kind: 'butterfly' | 'firefly' | 'dragonfly' | 'leaf' | 'bird';
  variant?: 'green' | 'golden' | 'blue' | 'magical';
  x: number;
  y: number;
  vx: number;
  vy: number;
  timer: number;
  phase: number;
  perchTimer?: number;
  color: string;
}

export type LandmarkKind =
  | 'ancient_ruins'
  | 'abandoned_castle'
  | 'forgotten_village'
  | 'underground_dungeon'
  | 'goblin_fortress'
  | 'dragon_nest'
  | 'ancient_battlefield'
  | 'mysterious_tower'
  | 'cave'
  | 'secret_sanctuary';

export interface WorldLandmark {
  id?: string;
  kind?: LandmarkKind;
  tx: number;
  ty: number;
  label: string;
  color: string;
  biome?: BiomeType;
  discovered?: boolean;
  rewardClaimed?: boolean;
  description?: string;
}

export type GoblinTribeKind =
  | 'forest_camp'
  | 'mountain_fortress'
  | 'cave_settlement'
  | 'swamp_village'
  | 'raider_outpost';

export type GoblinDisposition = 'friendly' | 'neutral' | 'aggressive';

export interface GoblinCaptive {
  id: string;
  villagerId?: string;
  villagerName: string;
  familyNote: string;
  fromSettlement: string;
  tribeId: string;
  dayCaptured: number;
  ransomGold: number;
  clueFound: boolean;
  rescued: boolean;
}

export interface GoblinTribe {
  id: string;
  name: string;
  kind: GoblinTribeKind;
  biome: BiomeType;
  chiefName: string;
  population: number;
  warriors: number;
  scouts: number;
  builders: number;
  traders: number;
  hunters: number;
  food: number;
  defense: number;
  buildings: number;
  territoryRadius: number;
  mapTx: number;
  mapTy: number;
  disposition: GoblinDisposition;
  relationScore: number;
  raidCooldownDays: number;
  discovered: boolean;
  lastActionDay: number;
}

export type NomadGroupType =
  | 'traders'
  | 'adventurers'
  | 'hunters'
  | 'families'
  | 'exiles';

export type NomadActivityState =
  | 'traveling'
  | 'camping'
  | 'hunting'
  | 'trading'
  | 'exploring'
  | 'fleeing';

export type NomadCampObjectKind =
  | 'tent'
  | 'campfire'
  | 'sleeping_bag'
  | 'storage_cart'
  | 'cooking_pot'
  | 'wooden_crate'
  | 'temporary_fence';

export interface NomadCampObject {
  kind: NomadCampObjectKind;
  dx: number;
  dy: number;
}

export interface NomadMember {
  id: string;
  name: string;
  role: 'leader' | 'scout' | 'fighter' | 'merchant' | 'hunter' | 'cook' | 'child';
  hp: number;
  maxHp: number;
  alive: boolean;
}

export interface NomadGroup {
  id: string;
  name: string;
  type: NomadGroupType;
  leaderName: string;
  members: NomadMember[];
  tx: number;
  ty: number;
  targetTx: number;
  targetTy: number;
  state: NomadActivityState;
  food: number;
  morale: number;
  campTimer: number;
  campObjects: NomadCampObject[];
  campLit: boolean;
  discovered: boolean;
  lastTradeDay: number;
  tradeOfferItem: ItemId;
  tradeOfferPrice: number;
  notes: string;
}

export type DragonKind =
  | 'forest'
  | 'mountain'
  | 'fire'
  | 'ice'
  | 'ancient'
  | 'shadow';

export type DragonAbility =
  | 'fire_breath'
  | 'ice_breath'
  | 'tail_attack'
  | 'wing_gust'
  | 'ground_slam'
  | 'aerial_attack';

export type DragonBehaviorState =
  | 'resting'
  | 'patrolling'
  | 'hunting'
  | 'attacking'
  | 'returning'
  | 'dead';

export interface DragonEntity {
  id: string;
  name: string;
  kind: DragonKind;
  biome: BiomeType;
  size: number;
  color: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  damage: number;
  nestTx: number;
  nestTy: number;
  tx: number;
  ty: number;
  targetTx: number;
  targetTy: number;
  territoryRadius: number;
  state: DragonBehaviorState;
  abilities: DragonAbility[];
  activeAbility: DragonAbility | null;
  abilityTimer: number;
  attackCooldown: number;
  wingPhase: number;
  altitude: number;
  facingLeft: boolean;
  hasEgg: boolean;
  lastAttackDay: number;
  respawnDay: number | null;
  generation: number;
  discovered: boolean;
}

export type EcosystemEventKind =
  | 'goblin_raid'
  | 'goblin_abduction'
  | 'goblin_migration'
  | 'nomad_caravan'
  | 'adventurer_expedition'
  | 'nomad_camp_discovery'
  | 'dragon_sighting'
  | 'dragon_attack'
  | 'dragon_slain'
  | 'village_evacuation'
  | 'ruins_discovery'
  | 'monster_migration'
  | 'rescue_success';

export interface EcosystemEvent {
  id: string;
  day: number;
  kind: EcosystemEventKind;
  title: string;
  detail: string;
  source: string;
  tx?: number;
  ty?: number;
}

export interface EcosystemState {
  goblinTribes: GoblinTribe[];
  captives: GoblinCaptive[];
  nomads: NomadGroup[];
  dragons: DragonEntity[];
  events: EcosystemEvent[];
  activeRaidTribeId: string | null;
  activeDragonDisasterId: string | null;
  nextSimDay: number;
  lastRaidDay: number;
}

export interface WorldData {
  seed: number;
  width: number;
  height: number;
  tiles: Uint8Array;
  tileVariants: Uint8Array;
  biomes: Uint8Array;
  objects: WorldObject[];
  objectGrid: Int32Array;
  spawnX: number;
  spawnY: number;
  nextObjectId: number;
  landmarks: WorldLandmark[];
  generatedChunks?: Set<string>;
}

export interface SelectedTileInfo {
  tx: number;
  ty: number;
  valid: boolean;
  label: string | null;
  actionType: TargetInfo['actionType'] | null;
  isBuildPreview: boolean;
  isMovePreview?: boolean;
  isDemolishTarget?: boolean;
  canManageBuilding?: boolean;
  previewItem: ItemId | null;
  objectId: number | null;
  fuelPct?: number;
  hpPct?: number;
}

export interface TargetInfo {
  objectId: number | null;
  dropId?: number;
  tx: number;
  ty: number;
  label: string;
  shortLabel?: string;
  actionType:
    | 'chop'
    | 'mine'
    | 'forage'
    | 'pick_fruit'
    | 'collect_drop'
    | 'rest'
    | 'fuel'
    | 'read'
    | 'place'
    | 'eat'
    | 'fish'
    | 'drink'
    | 'till'
    | 'plant'
    | 'water'
    | 'harvest'
    | 'fertilize'
    | 'station'
    | 'chest'
    | 'treasure'
    | 'npc'
    | 'sleep'
    | 'gate'
    | 'watchtower'
    | 'sit'
    | 'bench_stand'
    | 'repair'
    | 'attack'
    | 'dive'
    | 'villager'
    | 'enter_door'
    | 'exit_door'
    | 'sleep_bed'
    | 'interior_chest'
    | 'repair_building';
  station?: StationType;
  chestId?: string;
  villagerId?: string;
  interiorId?: string;
  furnitureId?: string;
  buildingId?: number;
}

export interface JournalState {
  items: ItemId[];
  crops: CropId[];
  monsters: MonsterKind[];
  biomes: BiomeType[];
  fishCaught: number;
  totalHarvested: number;
  totalCrafted: number;
  totalSlain: number;
  nightsSurvived: number;
  divesCompleted: number;
  bossesDefeated: number;
  stalkerSurvived: number;
  donatedMaterials: number;
  tradesCompleted: number;
}

export interface HudSnapshot {
  mode: GameMode;
  day: number;
  season: Season;
  weather: WeatherType;
  minute: number;
  timeString: string;
  phaseLabel: 'Dawn' | 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  isNight: boolean;
  timeSpeed: number;
  lowFx: boolean;
  debugColliders: boolean;
  stage: GameStage;
  biome: BiomeType;
  inSafeZone: boolean;
  sitting: boolean;
  lookoutActive: boolean;
  isSwimming: boolean;
  inShallowWater: boolean;
  isDiving: boolean;
  oxygen: number;
  maxOxygen: number;
  inBoat: boolean;
  hasBoat: boolean;
  stalkerDistance: number | null;
  stalkerBehavior: StalkerBehavior | null;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  maxHunger: number;
  thirst: number;
  maxThirst: number;
  defense: number;
  coins: number;
  waterCanCharges: number;
  maxWaterCanCharges: number;
  inventory: (InventorySlot | null)[];
  equipment: EquipmentState;
  selectedSlot: number;
  selectedTile: SelectedTileInfo | null;
  targetLabel: string | null;
  targetShortLabel: string | null;
  targetAction: TargetInfo['actionType'] | null;
  canInteract: boolean;
  nearbyStations: StationType[];
  activeCraftingStation: StationType | null;
  activeInterior: {
    id: string;
    name: string;
    ownerType: 'village' | 'player';
    houseType: string;
    level: number;
    hasSpouse: boolean;
    childCount: number;
  } | null;
  sleepPrompt: {
    bedQuality: BedQuality;
    bedLabel: string;
    hpGainPct: number;
    staminaGainPct: number;
    blockedReason: string | null;
  } | null;
  family: FamilyState;
  playerHouseCount: number;
  buildModeItem: ItemId | null;
  interactionMode: InteractionMode;
  movingBuilding: { type: ObjectType; label: string } | null;
  demolishPrompt: DemolishPromptState | null;
  civilization: CivilizationState;
  ecosystem: EcosystemState;
  activeDragonAlert: {
    name: string;
    kind: DragonKind;
    distTiles: number;
    hp: number;
    maxHp: number;
    attackActive: boolean;
  } | null;
  worldLandmarks: WorldLandmark[];
  mapSettings: MapSettings;
  fishingActive: boolean;
  dodgeReady: boolean;
  toast: { id: number; text: string } | null;
  banner: RewardBanner | null;
  activity: ActivityBar | null;
  appearance: PlayerAppearance;
  skills: SkillsState;
  quests: Record<string, QuestProgress>;
  achievements: Record<string, AchievementProgress>;
  journal: JournalState;
  markers: MapMarker[];
  openChestId: string | null;
  openChestIsVillage: boolean;
  chestInventory: (InventorySlot | null)[];
  npcDialogue: { name: string; text: string } | null;
  activeVillager: Villager | null;
  villageSummary: {
    wood: number;
    stone: number;
    planks: number;
    food: number;
    iron: number;
    crystal: number;
    gold: number;
    level: number;
    reputation: number;
    tradeBanned: boolean;
    raidActive: boolean;
    raidWarning: boolean;
    buildingsTotal: number;
    buildingsComplete: number;
    buildingsDamaged: number;
    activeBuilds: { id: number; type: VillageBuildingType; stage: number; progress: number; hp: number; maxHp: number }[];
    buildingsList: { id: number; type: VillageBuildingType; stage: number; progress: number; hp: number; maxHp: number }[];
    villagerCount: number;
    guardCount: number;
    guardianCount: number;
    guardianProject: GuardianProject;
  };
  villagersList: Villager[];
  seed: number;
  muted: boolean;
  hasSave: boolean;
  tileX: number;
  tileY: number;
  worldWidth: number;
  worldHeight: number;
}

export interface SaveDataV3 {
  version: 3;
  seed: number;
  day: number;
  season: Season;
  weather: WeatherType;
  minute: number;
  playerX: number;
  playerY: number;
  hp: number;
  stamina: number;
  hunger: number;
  thirst: number;
  coins: number;
  waterCanCharges: number;
  appearance: PlayerAppearance;
  inventory: (InventorySlot | null)[];
  equipment: EquipmentState;
  selectedSlot: number;
  removedObjectKeys: string[];
  addedObjects: { type: ObjectType; tx: number; ty: number; variant: number; chestId?: string; hp?: number; isOpen?: boolean; fuel?: number }[];
  modifiedTiles: { tx: number; ty: number; tile: TileType }[];
  depletedBushes: { tx: number; ty: number; regrowDay: number }[];
  openedChests: string[];
  campfireFuels: { tx: number; ty: number; fuel: number }[];
  farmPlots: FarmPlot[];
  chests: Record<string, (InventorySlot | null)[]>;
  skills: SkillsState;
  quests: Record<string, QuestProgress>;
  journal: JournalState;
  markers: MapMarker[];
}

export interface SaveDataV4 extends Omit<SaveDataV3, 'version'> {
  version: 4;
  timeSpeed: number;
  lowFx: boolean;
  hasBoat: boolean;
  achievements: Record<string, AchievementProgress>;
  village: VillageState;
  interiors?: Record<string, HouseInterior>;
  family?: FamilyState;
  civilization?: CivilizationState;
  ecosystem?: EcosystemState;
  discoveredChunks?: string[];
  mapSettings?: MapSettings;
  activeInteriorId?: string | null;
  outdoorPos?: { x: number; y: number } | null;
}
