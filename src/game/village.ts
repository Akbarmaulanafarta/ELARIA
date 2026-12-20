import { ITEMS, PROFESSION_SHOP_POOLS, TILE_SIZE, VILLAGE_BUILDING_DEFS } from './constants';
import {
  type ItemId,
  type Monster,
  type PersonalityTrait,
  type PlayerAppearance,
  type VillageBuilding,
  type VillageBuildingType,
  type VillageGuardian,
  type Villager,
  type VillagerLifeStage,
  type VillagerProfession,
  type VillagerShopEntry,
  type VillageState,
  type WorldData,
} from './types';
import { isWaterTile } from './worldGen';

const VILLAGER_NAMES: Record<VillagerProfession, string[]> = {
  farmer: ['Mira', 'Toma', 'Lina'],
  blacksmith: ['Bram', 'Keld', 'Dora'],
  merchant: ['Rowan', 'Sera', 'Oren'],
  carpenter: ['Hale', 'Vero', 'Mina'],
  builder: ['Dain', 'Orla', 'Tarek'],
  fisherman: ['Niko', 'Fina', 'Jor'],
  miner: ['Garr', 'Tavi', 'Bryn'],
  guard: ['Alric', 'Rina', 'Kael'],
  cook: ['Nora', 'Hana', 'Piet'],
};

const PROFESSION_COLORS: Record<VillagerProfession, { shirt: string; pants: string; hair: string }> = {
  farmer: { shirt: '#6ea84c', pants: '#5b422f', hair: '#9c6230' },
  blacksmith: { shirt: '#4d4646', pants: '#2f2b2c', hair: '#3b2416' },
  merchant: { shirt: '#7a4b75', pants: '#4a3d36', hair: '#cfd6db' },
  carpenter: { shirt: '#c9883b', pants: '#4a3a2a', hair: '#5c3b28' },
  builder: { shirt: '#b87639', pants: '#443d39', hair: '#3b2d22' },
  fisherman: { shirt: '#3f7ea6', pants: '#344c5c', hair: '#694e34' },
  miner: { shirt: '#5b6c7a', pants: '#3b3d42', hair: '#4a3525' },
  guard: { shirt: '#b8423c', pants: '#383d47', hair: '#2c221e' },
  cook: { shirt: '#e8dec6', pants: '#5e493b', hair: '#a56b35' },
};

const VILLAGER_PROFILES: Record<
  VillagerProfession,
  {
    personality: string;
    likes: ItemId[];
    dislikes: ItemId[];
    story: string;
    romanceable: boolean;
    questItem: ItemId;
    questCount: number;
  }
> = {
  farmer: {
    personality: 'Warm & hardworking',
    likes: ['strawberry', 'sunflower', 'apple'],
    dislikes: ['bone', 'slime_gel'],
    story: 'Grew up tending Elaria orchards and dreams of a thriving harvest square.',
    romanceable: true,
    questItem: 'carrot',
    questCount: 4,
  },
  blacksmith: {
    personality: 'Steady & loyal',
    likes: ['iron_ingot', 'coal', 'cooked_meat'],
    dislikes: ['wildflower', 'shell'],
    story: 'Forged the first village gate hinges after surviving a wolf raid.',
    romanceable: true,
    questItem: 'iron_ore',
    questCount: 4,
  },
  merchant: {
    personality: 'Shrewd & curious',
    likes: ['pearl', 'crystal', 'sunflower'],
    dislikes: ['fiber', 'stone'],
    story: 'Traveled from the southern coast to open Elaria’s trading post.',
    romanceable: true,
    questItem: 'pearl',
    questCount: 1,
  },
  carpenter: {
    personality: 'Cheerful & practical',
    likes: ['wood_plank', 'corn_bread', 'berry_juice'],
    dislikes: ['slime_gel', 'coal'],
    story: 'Loves carving cozy beds and sturdy timber roofs for neighbors.',
    romanceable: true,
    questItem: 'wood_plank',
    questCount: 5,
  },
  builder: {
    personality: 'Focused & dependable',
    likes: ['stone', 'wood_plank', 'vegetable_soup'],
    dislikes: ['raw_meat', 'slime_gel'],
    story: 'Master mason leading house repairs and the Village Guardian project.',
    romanceable: true,
    questItem: 'stone',
    questCount: 8,
  },
  fisherman: {
    personality: 'Calm & patient',
    likes: ['rare_fish', 'sea_soup', 'kelp'],
    dislikes: ['bone', 'iron_ore'],
    story: 'Knows every calm cove where Golden Koi swim beneath the reeds.',
    romanceable: true,
    questItem: 'raw_fish',
    questCount: 3,
  },
  miner: {
    personality: 'Bold & outspoken',
    likes: ['crystal', 'cooked_meat', 'tonic'],
    dislikes: ['berry', 'wildflower'],
    story: 'Explored the northern caves and heard whispers of the Ruin Guardian.',
    romanceable: true,
    questItem: 'coal',
    questCount: 4,
  },
  guard: {
    personality: 'Brave & vigilant',
    likes: ['cooked_meat', 'iron_ingot', 'healing_potion'],
    dislikes: ['wildflower', 'slime_gel'],
    story: 'Swore to protect every door and villager from night predators.',
    romanceable: true,
    questItem: 'leather',
    questCount: 3,
  },
  cook: {
    personality: 'Kind & nurturing',
    likes: ['tomato', 'strawberry', 'wildflower'],
    dislikes: ['bone', 'iron_ore'],
    story: 'Believes a warm bowl of soup can mend fear after any dark night.',
    romanceable: true,
    questItem: 'berry',
    questCount: 5,
  },
};

const BUILDING_PLAN_ORDER: VillageBuildingType[] = [
  'small_house',
  'farmer_house',
  'stone_house',
  'blacksmith_workshop',
  'blacksmith_house',
  'merchant_house',
  'guard_house',
  'storage',
  'guard_tower',
  'community_hall',
];

function makeStock(profession: VillagerProfession): VillagerShopEntry[] {
  const pool = PROFESSION_SHOP_POOLS[profession];
  return pool.map((item) => {
    const def = ITEMS[item];
    const basePrice = def.buyPrice ?? Math.max(8, Math.round(def.sellPrice * 2.1));
    const count =
      def.rarity === 'epic' ? 1 : def.rarity === 'rare' ? 2 : def.category === 'seeds' ? 10 : 5;
    return { item, count, basePrice };
  });
}

function makeAppearance(profession: VillagerProfession, seed: number): PlayerAppearance {
  const c = PROFESSION_COLORS[profession];
  const skins = ['#fae0c6', '#f2c39c', '#e0a375', '#bd7b4f'];
  const styles: PlayerAppearance['hairStyle'][] = ['short', 'bob', 'long', 'spiky'];
  return {
    skin: skins[seed % skins.length],
    hairStyle: styles[seed % styles.length],
    hairColor: c.hair,
    shirtColor: c.shirt,
    pantsColor: c.pants,
  };
}

function greetingFor(profession: VillagerProfession, name: string): string {
  switch (profession) {
    case 'farmer':
      return `Morning! I'm ${name}. Fresh seeds and harvests keep Elaria fed.`;
    case 'blacksmith':
      return `Need strong steel for night survival? I forge tools, blades, and armor.`;
    case 'merchant':
      return `Rare goods move fast. Trade well or invest in our village!`;
    case 'carpenter':
      return `Bring timber or planks and I'll raise homes and furniture faster.`;
    case 'builder':
      return `I build and repair village homes — and help assemble our Stone Guardian!`;
    case 'fisherman':
      return `Deep lakes hold pearls and sunken wood. Watch your stamina out there!`;
    case 'miner':
      return `The mountains and caves hide iron and crystal for stronger gear.`;
    case 'guard':
      return `Stay inside the light after dusk. Touch no one's chest without asking!`;
    case 'cook':
      return `A warm bowl of kelp soup will keep your strength up on long journeys.`;
  }
}

export function createInitialGuardianProject() {
  return {
    active: true,
    progress: 0,
    stone: 0,
    iron: 0,
    wood: 0,
    crystal: 0,
    needsStone: 35,
    needsIron: 12,
    needsWood: 20,
    needsCrystal: 6,
  };
}

export function createInitialVillage(world: WorldData): VillageState {
  const cx = Math.floor(world.spawnX / TILE_SIZE) + 9;
  const cy = Math.floor(world.spawnY / TILE_SIZE) + 1;

  const buildings: VillageBuilding[] = [
    {
      id: 1,
      type: 'well',
      tx: cx,
      ty: cy,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.well.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.well.maxHp,
      ownerId: null,
      needsWood: 4,
      needsStone: 14,
      needsPlanks: 0,
      woodDelivered: 4,
      stoneDelivered: 14,
      planksDelivered: 0,
    },
    {
      id: 2,
      type: 'market',
      tx: cx - 3,
      ty: cy - 2,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.market.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.market.maxHp,
      ownerId: null,
      needsWood: 16,
      needsStone: 4,
      needsPlanks: 8,
      woodDelivered: 16,
      stoneDelivered: 4,
      planksDelivered: 8,
    },
    {
      id: 3,
      type: 'small_house',
      tx: cx + 3,
      ty: cy - 2,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.small_house.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.small_house.maxHp,
      ownerId: 'v_1',
      interiorId: 'village_b_3',
      needsWood: 14,
      needsStone: 6,
      needsPlanks: 6,
      woodDelivered: 14,
      stoneDelivered: 6,
      planksDelivered: 6,
    },
    {
      id: 4,
      type: 'farmer_house',
      tx: cx + 4,
      ty: cy + 2,
      stage: 2,
      progress: 52,
      hp: VILLAGE_BUILDING_DEFS.farmer_house.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.farmer_house.maxHp,
      ownerId: 'v_2',
      needsWood: 16,
      needsStone: 6,
      needsPlanks: 8,
      woodDelivered: 12,
      stoneDelivered: 4,
      planksDelivered: 4,
    },
  ];

  for (const b of buildings) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = b.tx + dx;
        const ty = b.ty + dy;
        if (tx > 2 && ty > 2 && tx < world.width - 2 && ty < world.height - 2) {
          const idx = ty * world.width + tx;
          if (world.objectGrid[idx] !== -1) {
            const id = world.objectGrid[idx];
            world.objectGrid[idx] = -1;
            const oi = world.objects.findIndex((o) => o.id === id);
            if (oi !== -1) world.objects.splice(oi, 1);
          }
        }
      }
    }
  }

  const professions: VillagerProfession[] = [
    'merchant',
    'farmer',
    'carpenter',
    'builder',
    'blacksmith',
    'guard',
    'fisherman',
    'miner',
    'cook',
  ];

  const villagers: Villager[] = professions.map((prof, idx) => {
    const angle = (idx / professions.length) * Math.PI * 2;
    const wx = (cx + Math.cos(angle) * 3.2) * TILE_SIZE;
    const wy = (cy + Math.sin(angle) * 2.6) * TILE_SIZE;
    const name = VILLAGER_NAMES[prof][0];
    const profile = VILLAGER_PROFILES[prof];
    return {
      id: `v_${idx + 1}`,
      name,
      profession: prof,
      x: wx,
      y: wy,
      homeX: (cx + (idx % 2 === 0 ? 3 : -2)) * TILE_SIZE,
      homeY: (cy + (idx % 3 === 0 ? -1 : 2)) * TILE_SIZE,
      workX: wx,
      workY: wy,
      targetX: wx,
      targetY: wy,
      dir: 'down',
      animTime: idx * 0.4,
      appearance: makeAppearance(prof, idx),
      activity: prof === 'guard' ? 'patrolling' : 'working',
      activityTimer: 2 + (idx % 4),
      workAccum: 0,
      aiTimer: 0.4 + (idx % 5) * 0.2,
      gold: 80 + idx * 15,
      hunger: 90,
      trust: 20,
      personality: profile.personality,
      likes: profile.likes,
      dislikes: profile.dislikes,
      story: profile.story,
      romanceable: profile.romanceable,
      personalQuestDone: false,
      personalQuestItem: profile.questItem,
      personalQuestCount: profile.questCount,
      homeBuildingId: idx === 0 ? 3 : idx === 1 ? 4 : null,
      shopStock: makeStock(prof),
      hp: prof === 'guard' ? 160 : 85,
      maxHp: prof === 'guard' ? 160 : 85,
      attackCooldown: 0,
      angryTimer: 0,
      dialogue: greetingFor(prof, name),
    };
  });

  world.landmarks.push({
    tx: cx,
    ty: cy,
    label: 'Elaria Village',
    color: '#ffe899',
  });

  return {
    centerTx: cx,
    centerTy: cy,
    wood: 18,
    stone: 14,
    planks: 6,
    food: 16,
    iron: 4,
    crystal: 0,
    gold: 120,
    level: 1,
    reputation: 15,
    raidActive: false,
    raidTimer: 0,
    raidWarningDay: null,
    buildings,
    villagers,
    guardians: [],
    guardianProject: createInitialGuardianProject(),
    nextBuildingId: 5,
    nextVillagerId: villagers.length + 1,
    nextGuardianId: 1,
  };
}

/** Upgrades older V4 saves cleanly so no field is ever undefined. */
export function normalizeVillageState(village: VillageState): void {
  if (typeof village.crystal !== 'number') village.crystal = 0;
  if (typeof village.reputation !== 'number') village.reputation = 15;
  if (village.raidWarningDay === undefined) village.raidWarningDay = null;
  if (!Array.isArray(village.guardians)) village.guardians = [];
  if (!village.guardianProject) village.guardianProject = createInitialGuardianProject();
  if (typeof village.nextGuardianId !== 'number') village.nextGuardianId = village.guardians.length + 1;

  for (const b of village.buildings) {
    const def = VILLAGE_BUILDING_DEFS[b.type] ?? VILLAGE_BUILDING_DEFS.small_house;
    if (typeof b.maxHp !== 'number') b.maxHp = def.maxHp;
    if (typeof b.hp !== 'number') b.hp = b.maxHp;
  }

  const traits: PersonalityTrait[] = ['accepting', 'romantic', 'traditional', 'independent'];
  for (let i = 0; i < village.villagers.length; i++) {
    const v = village.villagers[i];
    const prof = v.profession in VILLAGER_PROFILES ? v.profession : 'farmer';
    const profile = VILLAGER_PROFILES[prof];
    if (!v.personality) v.personality = profile.personality;
    if (!v.personalityTrait) v.personalityTrait = traits[i % traits.length];
    if (typeof v.affection !== 'number') v.affection = v.marriedToPlayer ? 80 : Math.min(100, v.trust);
    if (typeof v.jealousy !== 'number') v.jealousy = 0;
    if (typeof v.livesAtPlayerHome !== 'boolean') v.livesAtPlayerHome = Boolean(v.marriedToPlayer);
    if (!Array.isArray(v.likes)) v.likes = profile.likes;
    if (!Array.isArray(v.dislikes)) v.dislikes = profile.dislikes;
    if (!v.story) v.story = profile.story;
    if (typeof v.romanceable !== 'boolean') v.romanceable = profile.romanceable;
    if (!v.personalQuestItem) v.personalQuestItem = profile.questItem;
    if (typeof v.personalQuestCount !== 'number') v.personalQuestCount = profile.questCount;
    if (typeof v.angryTimer !== 'number') v.angryTimer = 0;
    if (typeof v.ageDays !== 'number') v.ageDays = 18 + (i * 5) % 24;
    if (!v.lifeStage) v.lifeStage = ageToLifeStage(v.ageDays);
    if (typeof v.retired !== 'boolean') v.retired = v.lifeStage === 'elder';
    if (typeof v.generation !== 'number') v.generation = 1;
    if (!Array.isArray(v.parentIds)) v.parentIds = [];
    if (!Array.isArray(v.childrenIds)) v.childrenIds = [];
    if (!v.villageId) v.villageId = 'elaria';
  }

  // Ensure village has at least one builder if loaded from an older save
  if (!village.villagers.some((v) => v.profession === 'builder')) {
    const idx = village.nextVillagerId++;
    const wx = (village.centerTx - 2.5) * TILE_SIZE;
    const wy = (village.centerTy + 2.5) * TILE_SIZE;
    const p = VILLAGER_PROFILES.builder;
    village.villagers.push({
      id: `v_${idx}`,
      name: VILLAGER_NAMES.builder[0],
      profession: 'builder',
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      workX: wx,
      workY: wy,
      targetX: wx,
      targetY: wy,
      dir: 'down',
      animTime: 0,
      appearance: makeAppearance('builder', idx),
      activity: 'working',
      activityTimer: 2,
      workAccum: 0,
      aiTimer: 1,
      gold: 90,
      hunger: 90,
      trust: 20,
      personality: p.personality,
      likes: p.likes,
      dislikes: p.dislikes,
      story: p.story,
      romanceable: p.romanceable,
      personalQuestDone: false,
      personalQuestItem: p.questItem,
      personalQuestCount: p.questCount,
      homeBuildingId: null,
      shopStock: makeStock('builder'),
      hp: 95,
      maxHp: 95,
      attackCooldown: 0,
      angryTimer: 0,
      dialogue: greetingFor('builder', VILLAGER_NAMES.builder[0]),
    });
  }
}

export function ageToLifeStage(ageDays: number): VillagerLifeStage {
  if (ageDays < 4) return 'infant';
  if (ageDays < 9) return 'child';
  if (ageDays < 15) return 'teen';
  if (ageDays < 45) return 'adult';
  return 'elder';
}

export function advanceVillageDay(
  village: VillageState,
  onNews?: (title: string, detail: string) => void
): void {
  const newHeirs: Villager[] = [];
  for (let i = village.villagers.length - 1; i >= 0; i--) {
    const v = village.villagers[i];
    if (v.marriedToPlayer && v.jealousy && v.jealousy > 0) {
      v.jealousy = Math.max(0, v.jealousy - 6);
    }
    const prevStage = v.lifeStage ?? 'adult';
    const nextAge = (v.ageDays ?? 20) + 1;
    v.ageDays = nextAge;
    const nextStage = ageToLifeStage(nextAge);
    v.lifeStage = nextStage;
    if (nextStage === 'elder' && prevStage !== 'elder') {
      v.retired = true;
      v.appearance = { ...v.appearance, hairColor: '#cfd6db' };
      onNews?.(`${v.name} Became an Elder`, `${v.name} retired from heavy labor and shares wisdom with the village.`);
    } else if (nextStage !== prevStage && (nextStage === 'teen' || nextStage === 'adult')) {
      onNews?.(`${v.name} Grew Up`, `${v.name} entered the ${nextStage} stage of life.`);
    }

    // Peaceful old-age passing for non-spouse elders, leaving a next-generation heir
    if (!v.marriedToPlayer && nextAge >= 62 && Math.random() < 0.25) {
      const heirIdx = village.nextVillagerId++;
      const heirNames = VILLAGER_NAMES[v.profession] ?? ['Aria', 'Toma', 'Mira'];
      const heirName = heirNames[heirIdx % heirNames.length];
      const profile = VILLAGER_PROFILES[v.profession];
      const traits: PersonalityTrait[] = ['accepting', 'romantic', 'traditional', 'independent'];
      const heir: Villager = {
        id: `v_${heirIdx}`,
        name: heirName,
        profession: v.profession,
        x: v.homeX,
        y: v.homeY,
        homeX: v.homeX,
        homeY: v.homeY,
        workX: v.workX,
        workY: v.workY,
        targetX: v.workX,
        targetY: v.workY,
        dir: 'down',
        animTime: 0,
        appearance: makeAppearance(v.profession, heirIdx),
        activity: v.profession === 'guard' ? 'patrolling' : 'working',
        activityTimer: 2,
        workAccum: 0,
        aiTimer: 1,
        gold: 60,
        hunger: 95,
        trust: Math.max(15, Math.round(v.trust * 0.5)),
        affection: 15,
        jealousy: 0,
        personality: profile.personality,
        personalityTrait: traits[heirIdx % traits.length],
        likes: profile.likes,
        dislikes: profile.dislikes,
        story: `Child of ${v.name}, carrying on the family trade as ${v.profession}.`,
        romanceable: profile.romanceable,
        personalQuestDone: false,
        personalQuestItem: profile.questItem,
        personalQuestCount: profile.questCount,
        ageDays: 16,
        lifeStage: 'adult',
        retired: false,
        generation: (v.generation ?? 1) + 1,
        parentIds: [v.id],
        childrenIds: [],
        villageId: v.villageId ?? 'elaria',
        homeBuildingId: v.homeBuildingId,
        shopStock: makeStock(v.profession),
        hp: v.profession === 'guard' ? 160 : 85,
        maxHp: v.profession === 'guard' ? 160 : 85,
        attackCooldown: 0,
        angryTimer: 0,
        dialogue: greetingFor(v.profession, heirName),
      };
      newHeirs.push(heir);
      village.villagers.splice(i, 1);
      onNews?.(
        `New Generation: ${heirName}`,
        `${v.name} passed peacefully of old age. Their heir ${heirName} (Gen ${heir.generation}) continues as ${v.profession}.`
      );
    }
  }
  for (const h of newHeirs) village.villagers.push(h);
}

export function getDynamicPrice(
  entry: VillagerShopEntry,
  village: VillageState
): { price: number; trend: 'high' | 'low' | 'normal' } {
  const scarceBoost = entry.count <= 1 ? 1.35 : entry.count >= 8 ? 0.85 : 1;
  const levelDiscount = Math.max(0.8, 1 - (village.level - 1) * 0.04);
  const repMod =
    village.reputation >= 50
      ? 0.88
      : village.reputation >= 20
        ? 0.96
        : village.reputation < 0
          ? 1.25
          : 1;
  const price = Math.max(3, Math.round(entry.basePrice * scarceBoost * levelDiscount * repMod));
  const trend = scarceBoost * repMod > 1.08 ? 'high' : scarceBoost * repMod < 0.92 ? 'low' : 'normal';
  return { price, trend };
}

function findBuildSite(village: VillageState, world: WorldData): { tx: number; ty: number } | null {
  for (let r = 4; r <= 12; r++) {
    for (let attempt = 0; attempt < 18; attempt++) {
      const ang = (attempt / 18) * Math.PI * 2 + r * 0.4;
      const tx = Math.round(village.centerTx + Math.cos(ang) * r);
      const ty = Math.round(village.centerTy + Math.sin(ang) * r);
      if (tx < 8 || ty < 8 || tx >= world.width - 8 || ty >= world.height - 8) continue;
      if (isWaterTile(world.tiles[ty * world.width + tx])) continue;
      if (world.objectGrid[ty * world.width + tx] !== -1) continue;
      const tooClose = village.buildings.some((b) => Math.hypot(b.tx - tx, b.ty - ty) < 3.4);
      if (!tooClose) return { tx, ty };
    }
  }
  return null;
}

export function spawnExtraGuard(village: VillageState): Villager {
  const idx = village.nextVillagerId++;
  const name = VILLAGER_NAMES.guard[idx % VILLAGER_NAMES.guard.length];
  const wx = (village.centerTx + (Math.random() - 0.5) * 3) * TILE_SIZE;
  const wy = (village.centerTy + 2.5) * TILE_SIZE;
  const p = VILLAGER_PROFILES.guard;
  const g: Villager = {
    id: `v_${idx}`,
    name,
    profession: 'guard',
    x: wx,
    y: wy,
    homeX: wx,
    homeY: wy,
    workX: wx,
    workY: wy,
    targetX: wx,
    targetY: wy,
    dir: 'down',
    animTime: 0,
    appearance: makeAppearance('guard', idx),
    activity: 'patrolling',
    activityTimer: 2,
    workAccum: 0,
    aiTimer: 1,
    gold: 75,
    hunger: 90,
    trust: 20,
    personality: p.personality,
    likes: p.likes,
    dislikes: p.dislikes,
    story: p.story,
    romanceable: p.romanceable,
    personalQuestDone: false,
    personalQuestItem: p.questItem,
    personalQuestCount: p.questCount,
    homeBuildingId: null,
    shopStock: makeStock('guard'),
    hp: 165,
    maxHp: 165,
    attackCooldown: 0,
    angryTimer: 0,
    dialogue: greetingFor('guard', name),
  };
  village.villagers.push(g);
  return g;
}

export function spawnVillageGuardian(village: VillageState): VillageGuardian {
  const id = `vg_${village.nextGuardianId++}`;
  const x = (village.centerTx + (village.guardians.length % 2 === 0 ? -1.8 : 1.8)) * TILE_SIZE;
  const y = (village.centerTy + 1.5) * TILE_SIZE;
  const g: VillageGuardian = {
    id,
    name: `Sentinel ${village.guardians.length + 1}`,
    x,
    y,
    homeX: village.centerTx * TILE_SIZE,
    homeY: village.centerTy * TILE_SIZE,
    hp: 420,
    maxHp: 420,
    dir: 'down',
    animTime: 0,
    attackCooldown: 0,
    slamTimer: 0,
    slamX: x,
    slamY: y,
    hurtTimer: 0,
  };
  village.guardians.push(g);
  return g;
}

export function updateVillageSimulation(
  village: VillageState,
  world: WorldData,
  playerX: number,
  playerY: number,
  isNight: boolean,
  monsters: Monster[],
  dt: number,
  crimeAlertTimer: number,
  onBuildingComplete: (b: VillageBuilding) => void,
  onHammerSound: (wx: number, wy: number) => void,
  onGuardHitMonster: (m: Monster, damage: number) => void,
  onGuardHitPlayer: (damage: number) => void,
  onMonsterHitBuilding: (b: VillageBuilding, damage: number) => void,
  onGuardianSpawned: (g: VillageGuardian) => void
): void {
  // Plan a new building when stockpile is healthy
  const activeBuild = village.buildings.find((b) => b.stage < 4);
  if (!activeBuild && village.buildings.length < 13) {
    const nextType =
      BUILDING_PLAN_ORDER.find((t) => !village.buildings.some((b) => b.type === t)) ?? 'stone_house';
    const def = VILLAGE_BUILDING_DEFS[nextType];
    if (village.wood >= Math.floor(def.wood * 0.4) && village.stone >= Math.floor(def.stone * 0.4)) {
      const site = findBuildSite(village, world);
      if (site) {
        village.buildings.push({
          id: village.nextBuildingId++,
          type: nextType,
          tx: site.tx,
          ty: site.ty,
          stage: 0,
          progress: 0,
          hp: def.maxHp,
          maxHp: def.maxHp,
          ownerId: null,
          needsWood: def.wood,
          needsStone: def.stone,
          needsPlanks: def.planks,
          woodDelivered: 0,
          stoneDelivered: 0,
          planksDelivered: 0,
        });
      }
    }
  }

  // Guardian Project auto-progress once materials are complete
  const gp = village.guardianProject;
  if (gp.active) {
    const matsDone =
      gp.stone >= gp.needsStone &&
      gp.iron >= gp.needsIron &&
      gp.wood >= gp.needsWood &&
      gp.crystal >= gp.needsCrystal;
    if (matsDone) {
      gp.progress = Math.min(100, gp.progress + dt * 5);
      if (gp.progress >= 100) {
        gp.active = false;
        const g = spawnVillageGuardian(village);
        onGuardianSpawned(g);
        // Scale next Guardian project for village growth
        if (village.guardians.length < 3) {
          village.guardianProject = {
            active: true,
            progress: 0,
            stone: 0,
            iron: 0,
            wood: 0,
            crystal: 0,
            needsStone: 45 + village.guardians.length * 15,
            needsIron: 16 + village.guardians.length * 6,
            needsWood: 25 + village.guardians.length * 10,
            needsCrystal: 8 + village.guardians.length * 4,
          };
        }
      }
    }
  }

  // Scale guards automatically when guard_house or high level is reached
  const guardHouseDone = village.buildings.some((b) => b.type === 'guard_house' && b.stage >= 4);
  const targetGuards = guardHouseDone ? 3 : village.level >= 3 ? 2 : 1;
  const currentGuards = village.villagers.filter((v) => v.profession === 'guard').length;
  if (currentGuards < targetGuards) {
    spawnExtraGuard(village);
  }

  // Monster damage to village buildings during raids
  if (village.raidActive) {
    for (const m of monsters) {
      if (m.attackCooldown > 0) continue;
      for (const b of village.buildings) {
        if (b.stage < 4 || b.hp <= 0) continue;
        const bx = (b.tx + 0.5) * TILE_SIZE;
        const by = (b.ty + 0.5) * TILE_SIZE;
        if (Math.hypot(m.x - bx, m.y - by) < 38) {
          m.attackCooldown = 1.6;
          onMonsterHitBuilding(b, m.kind === 'ruin_guardian' ? 28 : 10);
          break;
        }
      }
    }
  }

  // Update Village Guardians (heavy stone-crystal sentinel with AoE shockwave!)
  for (const g of village.guardians) {
    if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
    if (g.slamTimer > 0) g.slamTimer = Math.max(0, g.slamTimer - dt);
    if (g.hurtTimer > 0) g.hurtTimer = Math.max(0, g.hurtTimer - dt);

    let threat: Monster | null = null;
    let bestDist = 260;
    for (const m of monsters) {
      const d = Math.hypot(m.x - g.x, m.y - g.y);
      if (d < bestDist) {
        bestDist = d;
        threat = m;
      }
    }

    if (threat) {
      const dx = threat.x - g.x;
      const dy = threat.y - g.y;
      const d = Math.hypot(dx, dy);
      if (d > 30) {
        const sp = 34;
        g.x += (dx / d) * sp * dt;
        g.y += (dy / d) * sp * dt;
        g.animTime += dt * 0.75;
        g.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
      if (d <= 54 && g.attackCooldown <= 0) {
        g.attackCooldown = 2.2;
        g.slamTimer = 0.55;
        g.slamX = g.x;
        g.slamY = g.y;
        // Heavy AoE shockwave hits all nearby monsters!
        for (const m of monsters) {
          if (Math.hypot(m.x - g.x, m.y - g.y) <= 78) {
            onGuardHitMonster(m, 34 + village.level * 5);
          }
        }
      }
    } else {
      // Slow patrol around village square & regenerate slowly
      g.hp = Math.min(g.maxHp, g.hp + dt * 2.5);
      const px = g.homeX + Math.cos(g.animTime * 0.25) * 86;
      const py = g.homeY + Math.sin(g.animTime * 0.25) * 64;
      const dx = px - g.x;
      const dy = py - g.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        g.x += (dx / d) * 20 * dt;
        g.y += (dy / d) * 20 * dt;
        g.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
      g.animTime += dt * 0.55;
    }
  }

  // Update each villager (throttled lightweight sim when far from camera)
  for (const v of village.villagers) {
    if (v.marriedToPlayer && v.livesAtPlayerHome !== false) continue; // Spouse lives in player's house interior!
    const distToPlayer = Math.hypot(v.x - playerX, v.y - playerY);
    const nearCamera = distToPlayer < 520;

    if (v.attackCooldown > 0) v.attackCooldown = Math.max(0, v.attackCooldown - dt);
    if (v.angryTimer && v.angryTimer > 0) v.angryTimer = Math.max(0, v.angryTimer - dt);
    v.aiTimer -= dt;
    v.workAccum += dt;

    // Economy production tick (every ~14s daytime)
    if (v.workAccum >= 14 && !isNight) {
      v.workAccum = 0;
      if (v.profession === 'farmer') {
        village.food += 2;
        const entry = v.shopStock.find((s) => s.item === 'carrot' || s.item === 'berry');
        if (entry && entry.count < 14) entry.count += 1;
      } else if (v.profession === 'carpenter') {
        village.wood += 2;
        village.planks += 1;
        const entry = v.shopStock.find((s) => s.item === 'wood_plank');
        if (entry && entry.count < 14) entry.count += 1;
      } else if (v.profession === 'builder') {
        village.stone += 1;
        village.planks += 1;
      } else if (v.profession === 'miner') {
        village.stone += 2;
        if (Math.random() < 0.35) village.iron += 1;
        if (Math.random() < 0.08) village.crystal += 1;
      } else if (v.profession === 'blacksmith' && village.iron > 0) {
        const entry = v.shopStock.find((s) => s.item === 'iron_ingot');
        if (entry && entry.count < 10) {
          entry.count += 1;
          village.gold += 8;
        }
      } else if (v.profession === 'fisherman') {
        village.food += 1;
        const entry = v.shopStock.find((s) => s.item === 'raw_fish');
        if (entry && entry.count < 12) entry.count += 1;
      } else if (v.profession === 'cook' && village.food > 0) {
        const entry = v.shopStock.find((s) => s.item === 'cooked_fish' || s.item === 'berry_juice');
        if (entry && entry.count < 8) entry.count += 1;
      } else if (v.profession === 'merchant') {
        village.gold += 6;
        const idx = Math.floor(Math.random() * v.shopStock.length);
        const s = v.shopStock[idx];
        if (s && s.count < 8) s.count += 1;
      }
      if (village.food > 4 && Math.random() < 0.25) village.food -= 1;
    }

    // Check nearby monsters
    let threat: Monster | null = null;
    if (nearCamera || village.raidActive) {
      let best = 190;
      for (const m of monsters) {
        const dm = Math.hypot(m.x - v.x, m.y - v.y);
        if (dm < best) {
          best = dm;
          threat = m;
        }
      }
    }

    const guardChasingThief =
      v.profession === 'guard' &&
      !threat &&
      crimeAlertTimer > 0 &&
      village.reputation < 0 &&
      distToPlayer < 290;

    if (v.profession === 'guard' && threat) {
      v.activity = 'patrolling';
      v.targetX = threat.x;
      v.targetY = threat.y;
      if (Math.hypot(threat.x - v.x, threat.y - v.y) < 28 && v.attackCooldown <= 0) {
        v.attackCooldown = 1.05;
        onGuardHitMonster(threat, 16 + village.level * 2);
      }
    } else if (guardChasingThief) {
      v.activity = 'chasing_thief';
      v.targetX = playerX;
      v.targetY = playerY;
      if (distToPlayer < 30 && v.attackCooldown <= 0) {
        v.attackCooldown = 1.3;
        onGuardHitPlayer(8);
      }
    } else if (threat && v.profession !== 'guard') {
      v.activity = 'fleeing';
      v.targetX = v.homeX;
      v.targetY = v.homeY;
    } else if (isNight) {
      if (v.profession === 'guard') {
        v.activity = 'patrolling';
        if (v.aiTimer <= 0) {
          v.aiTimer = 3.2;
          const a = Math.random() * Math.PI * 2;
          v.targetX = (village.centerTx + Math.cos(a) * 5.2) * TILE_SIZE;
          v.targetY = (village.centerTy + Math.sin(a) * 4.5) * TILE_SIZE;
        }
      } else {
        v.activity = 'heading_home';
        v.targetX = v.homeX;
        v.targetY = v.homeY;
      }
    } else {
      // Daytime: Builder & Carpenter repair damaged buildings FIRST, then build new ones
      const damaged = village.buildings.find((b) => b.stage >= 4 && b.hp < b.maxHp);
      const buildTarget = village.buildings.find((b) => b.stage < 4);
      if ((v.profession === 'builder' || v.profession === 'carpenter') && damaged) {
        v.activity = 'repairing';
        const bx = (damaged.tx + 0.5) * TILE_SIZE;
        const by = (damaged.ty + 0.9) * TILE_SIZE;
        v.targetX = bx;
        v.targetY = by;
        if (Math.hypot(bx - v.x, by - v.y) < 40) {
          damaged.hp = Math.min(damaged.maxHp, damaged.hp + dt * 7);
          if (v.aiTimer <= 0 && nearCamera) {
            v.aiTimer = 1.5;
            onHammerSound(bx, by);
          }
        }
      } else if ((v.profession === 'builder' || v.profession === 'carpenter') && buildTarget) {
        v.activity = 'building';
        const bx = (buildTarget.tx + 0.5) * TILE_SIZE;
        const by = (buildTarget.ty + 0.9) * TILE_SIZE;
        v.targetX = bx;
        v.targetY = by;
        if (Math.hypot(bx - v.x, by - v.y) < 38) {
          if (buildTarget.woodDelivered < buildTarget.needsWood && village.wood > 0) {
            const give = Math.min(2, buildTarget.needsWood - buildTarget.woodDelivered, village.wood);
            buildTarget.woodDelivered += give;
            village.wood -= give;
          }
          if (buildTarget.stoneDelivered < buildTarget.needsStone && village.stone > 0) {
            const give = Math.min(2, buildTarget.needsStone - buildTarget.stoneDelivered, village.stone);
            buildTarget.stoneDelivered += give;
            village.stone -= give;
          }
          if (buildTarget.planksDelivered < buildTarget.needsPlanks && village.planks > 0) {
            const give = Math.min(1, buildTarget.needsPlanks - buildTarget.planksDelivered, village.planks);
            buildTarget.planksDelivered += give;
            village.planks -= give;
          }
          const matTotal = Math.max(1, buildTarget.needsWood + buildTarget.needsStone + buildTarget.needsPlanks);
          const delivered = buildTarget.woodDelivered + buildTarget.stoneDelivered + buildTarget.planksDelivered;
          const matRatio = delivered / matTotal;

          if (buildTarget.progress < matRatio * 100) {
            buildTarget.progress = Math.min(100, buildTarget.progress + dt * (v.profession === 'builder' ? 6.2 : 4.6));
            const newStage =
              buildTarget.progress >= 100
                ? 4
                : buildTarget.progress >= 72
                  ? 3
                  : buildTarget.progress >= 44
                    ? 2
                    : buildTarget.progress >= 18
                      ? 1
                      : 0;
            if (newStage !== buildTarget.stage) {
              buildTarget.stage = newStage;
              if (newStage === 4) {
                buildTarget.hp = buildTarget.maxHp;
                village.level = Math.min(
                  5,
                  1 + Math.floor(village.buildings.filter((b) => b.stage >= 4).length / 2)
                );
                onBuildingComplete(buildTarget);
              }
            }
            if (v.aiTimer <= 0 && nearCamera) {
              v.aiTimer = 1.6;
              onHammerSound(bx, by);
            }
          }
        }
      } else if (v.aiTimer <= 0) {
        v.aiTimer = 3.5 + Math.random() * 4;
        if (Math.random() < 0.28) {
          v.activity = 'socializing';
          v.targetX = (village.centerTx + (Math.random() - 0.5) * 3) * TILE_SIZE;
          v.targetY = (village.centerTy + (Math.random() - 0.5) * 3) * TILE_SIZE;
        } else {
          v.activity = 'working';
          v.targetX = v.workX + (Math.random() - 0.5) * 52;
          v.targetY = v.workY + (Math.random() - 0.5) * 40;
        }
      }
    }

    const dx = v.targetX - v.x;
    const dy = v.targetY - v.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const ageMod = v.lifeStage === 'elder' ? 0.72 : v.lifeStage === 'child' ? 1.12 : v.lifeStage === 'infant' ? 0.6 : 1;
      const baseSp =
        v.activity === 'fleeing'
          ? 58
          : v.activity === 'chasing_thief' || (v.profession === 'guard' && threat)
            ? 68
            : 32;
      const sp = baseSp * ageMod;
      v.x += (dx / dist) * sp * dt;
      v.y += (dy / dist) * sp * dt;
      if (nearCamera) {
        v.animTime += dt * (v.activity === 'fleeing' || v.activity === 'chasing_thief' ? 1.2 : 0.72);
        v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
    }
  }
}

export function donateToVillage(village: VillageState, item: ItemId, count: number): boolean {
  if (item === 'wood') village.wood += count;
  else if (item === 'stone') village.stone += count;
  else if (item === 'wood_plank') village.planks += count;
  else if (item === 'iron_ingot' || item === 'iron_ore') village.iron += count;
  else if (item === 'crystal') village.crystal += count;
  else if (ITEMS[item].category === 'food') village.food += count;
  else return false;

  village.reputation = Math.min(100, village.reputation + 5);
  for (const v of village.villagers) {
    v.trust = Math.min(100, v.trust + 3);
  }
  return true;
}

export function donateToGuardianProject(
  village: VillageState,
  item: ItemId,
  count: number
): boolean {
  const gp = village.guardianProject;
  if (!gp.active) return false;
  if (item === 'stone' && gp.stone < gp.needsStone) {
    gp.stone = Math.min(gp.needsStone, gp.stone + count);
  } else if ((item === 'iron_ingot' || item === 'iron_ore') && gp.iron < gp.needsIron) {
    gp.iron = Math.min(gp.needsIron, gp.iron + count);
  } else if (item === 'wood' && gp.wood < gp.needsWood) {
    gp.wood = Math.min(gp.needsWood, gp.wood + count);
  } else if (item === 'crystal' && gp.crystal < gp.needsCrystal) {
    gp.crystal = Math.min(gp.needsCrystal, gp.crystal + count);
  } else {
    return false;
  }
  village.reputation = Math.min(100, village.reputation + 6);
  return true;
}

export function repairVillageBuilding(
  village: VillageState,
  buildingId: number
): boolean {
  const b = village.buildings.find((x) => x.id === buildingId);
  if (!b || b.stage < 4 || b.hp >= b.maxHp) return false;
  b.hp = b.maxHp;
  village.reputation = Math.min(100, village.reputation + 6);
  return true;
}
