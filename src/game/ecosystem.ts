import { createRng } from './noise';
import type {
  BiomeType,
  DragonAbility,
  DragonEntity,
  DragonKind,
  EcosystemEvent,
  EcosystemState,
  GoblinCaptive,
  GoblinDisposition,
  GoblinTribe,
  ItemId,
  NomadCampObject,
  NomadGroup,
  NomadMember,
  Villager,
  WorldLandmark,
} from './types';

function pushEcoEvent(eco: EcosystemState, ev: Omit<EcosystemEvent, 'id'>): EcosystemEvent {
  const entry: EcosystemEvent = {
    ...ev,
    id: `eco_${ev.day}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
  };
  eco.events.unshift(entry);
  if (eco.events.length > 36) eco.events.length = 36;
  return entry;
}

export function addEcosystemEvent(eco: EcosystemState, ev: Omit<EcosystemEvent, 'id'>): EcosystemEvent {
  return pushEcoEvent(eco, ev);
}

export function buildTemporaryCampObjects(): NomadCampObject[] {
  return [
    { kind: 'tent', dx: -1.6, dy: -0.9 },
    { kind: 'campfire', dx: 0, dy: 0 },
    { kind: 'cooking_pot', dx: 0.45, dy: -0.35 },
    { kind: 'sleeping_bag', dx: 1.4, dy: -0.6 },
    { kind: 'storage_cart', dx: -1.5, dy: 1.1 },
    { kind: 'wooden_crate', dx: 1.3, dy: 0.9 },
    { kind: 'temporary_fence', dx: 0, dy: 1.65 },
  ];
}

function makeMembers(rng: () => number, type: NomadGroup['type'], leaderName: string): NomadMember[] {
  const pool = ['Arin', 'Bram', 'Cora', 'Dina', 'Ewan', 'Feya', 'Garr', 'Hali', 'Ivo', 'Juna', 'Kael', 'Lina'];
  const pick = () => pool[Math.floor(rng() * pool.length)];
  const list: NomadMember[] = [
    { id: `nm_l_${Math.floor(rng() * 99999)}`, name: leaderName, role: 'leader', hp: 80, maxHp: 80, alive: true },
  ];
  const extras: NomadMember['role'][] =
    type === 'traders'
      ? ['merchant', 'scout', 'cook']
      : type === 'adventurers'
        ? ['fighter', 'fighter', 'scout']
        : type === 'hunters'
          ? ['hunter', 'hunter', 'cook']
          : type === 'families'
            ? ['cook', 'child', 'child']
            : ['scout', 'cook', 'hunter'];

  extras.forEach((role, idx) => {
    const maxHp = role === 'fighter' ? 95 : role === 'child' ? 35 : 65;
    list.push({
      id: `nm_${idx}_${Math.floor(rng() * 99999)}`,
      name: pick(),
      role,
      hp: maxHp,
      maxHp,
      alive: true,
    });
  });
  return list;
}

function clampTile(v: number, max: number): number {
  return Math.max(16, Math.min(max - 16, Math.round(v)));
}

export function createInitialEcosystem(
  worldWidth: number,
  worldHeight: number,
  seed: number,
  landmarks: WorldLandmark[] = []
): EcosystemState {
  const rng = createRng(seed + 4409);
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;

  const findLandmark = (kind: WorldLandmark['kind'], fx: number, fy: number) => {
    const lm = landmarks.find((l) => l.kind === kind);
    return lm ? { tx: lm.tx, ty: lm.ty } : { tx: clampTile(fx, worldWidth), ty: clampTile(fy, worldHeight) };
  };

  const fortPos = findLandmark('goblin_fortress', cx - 108 * scale, cy + 72 * scale);
  const dragonNestPos = findLandmark('dragon_nest', cx + 118 * scale, cy - 102 * scale);

  const goblinTribes: GoblinTribe[] = [
    {
      id: 'tribe_moss',
      name: 'Mossjaw Camp',
      kind: 'forest_camp',
      biome: 'dense_forest',
      chiefName: 'Chief Grak',
      population: 14,
      warriors: 5,
      scouts: 3,
      builders: 2,
      traders: 2,
      hunters: 2,
      food: 48,
      defense: 28,
      buildings: 5,
      territoryRadius: 18,
      mapTx: clampTile(cx - 72 * scale, worldWidth),
      mapTy: clampTile(cy - 38 * scale, worldHeight),
      disposition: 'neutral',
      relationScore: -5,
      raidCooldownDays: 3,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_ironcrag',
      name: 'Ironcrag Fortress',
      kind: 'mountain_fortress',
      biome: 'snow_mountains',
      chiefName: 'Warlord Skar',
      population: 22,
      warriors: 10,
      scouts: 4,
      builders: 3,
      traders: 1,
      hunters: 4,
      food: 62,
      defense: 58,
      buildings: 9,
      territoryRadius: 24,
      mapTx: fortPos.tx,
      mapTy: fortPos.ty,
      disposition: 'aggressive',
      relationScore: -48,
      raidCooldownDays: 2,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_deepgloam',
      name: 'Deepgloam Warrens',
      kind: 'cave_settlement',
      biome: 'cave',
      chiefName: 'Elder Snig',
      population: 12,
      warriors: 3,
      scouts: 2,
      builders: 3,
      traders: 3,
      hunters: 1,
      food: 44,
      defense: 34,
      buildings: 6,
      territoryRadius: 16,
      mapTx: clampTile(cx + 68 * scale, worldWidth),
      mapTy: clampTile(cy - 68 * scale, worldHeight),
      disposition: 'friendly',
      relationScore: 34,
      raidCooldownDays: 8,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_mirefang',
      name: 'Mirefang Stilt-Village',
      kind: 'swamp_village',
      biome: 'swamp',
      chiefName: 'Bog-Chief Vrek',
      population: 16,
      warriors: 5,
      scouts: 4,
      builders: 2,
      traders: 2,
      hunters: 3,
      food: 52,
      defense: 32,
      buildings: 7,
      territoryRadius: 18,
      mapTx: clampTile(cx - 86 * scale, worldWidth),
      mapTy: clampTile(cy + 108 * scale, worldHeight),
      disposition: 'neutral',
      relationScore: 2,
      raidCooldownDays: 4,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_redtusk',
      name: 'Redtusk Raiders',
      kind: 'raider_outpost',
      biome: 'desert',
      chiefName: 'Captain Vorg',
      population: 18,
      warriors: 9,
      scouts: 5,
      builders: 1,
      traders: 0,
      hunters: 3,
      food: 30,
      defense: 44,
      buildings: 6,
      territoryRadius: 20,
      mapTx: clampTile(cx + 96 * scale, worldWidth),
      mapTy: clampTile(cy + 88 * scale, worldHeight),
      disposition: 'aggressive',
      relationScore: -62,
      raidCooldownDays: 1,
      discovered: false,
      lastActionDay: 1,
    },
  ];

  const nomads: NomadGroup[] = [
    {
      id: 'nomad_traders',
      name: 'Sunroad Caravan',
      type: 'traders',
      leaderName: 'Marek',
      members: makeMembers(rng, 'traders', 'Marek'),
      tx: clampTile(cx + 18, worldWidth),
      ty: clampTile(cy + 14, worldHeight),
      targetTx: clampTile(cx - 28 * scale, worldWidth),
      targetTy: clampTile(cy + 26 * scale, worldHeight),
      state: 'camping',
      food: 55,
      morale: 80,
      campTimer: 45,
      campObjects: buildTemporaryCampObjects(),
      campLit: true,
      discovered: true,
      lastTradeDay: 0,
      tradeOfferItem: 'pearl',
      tradeOfferPrice: 48,
      notes: 'Carries rare coastal pearls and desert spices between villages.',
    },
    {
      id: 'nomad_adventurers',
      name: 'Dawnblade Company',
      type: 'adventurers',
      leaderName: 'Ser Kael',
      members: makeMembers(rng, 'adventurers', 'Ser Kael'),
      tx: clampTile(cx - 26, worldWidth),
      ty: clampTile(cy - 18, worldHeight),
      targetTx: clampTile(cx - 58 * scale, worldWidth),
      targetTy: clampTile(cy - 54 * scale, worldHeight),
      state: 'traveling',
      food: 60,
      morale: 86,
      campTimer: 0,
      campObjects: [],
      campLit: false,
      discovered: false,
      lastTradeDay: 0,
      tradeOfferItem: 'iron_ingot',
      tradeOfferPrice: 36,
      notes: 'Explores ancient ruins and helps fight monsters near camp.',
    },
    {
      id: 'nomad_hunters',
      name: 'Pinewind Trackers',
      type: 'hunters',
      leaderName: 'Tala',
      members: makeMembers(rng, 'hunters', 'Tala'),
      tx: clampTile(cx - 52 * scale, worldWidth),
      ty: clampTile(cy + 24 * scale, worldHeight),
      targetTx: clampTile(cx - 42 * scale, worldWidth),
      targetTy: clampTile(cy + 58 * scale, worldHeight),
      state: 'hunting',
      food: 38,
      morale: 74,
      campTimer: 0,
      campObjects: [],
      campLit: false,
      discovered: false,
      lastTradeDay: 0,
      tradeOfferItem: 'cooked_meat',
      tradeOfferPrice: 22,
      notes: 'Tracks wild game across dense forests and rivers.',
    },
    {
      id: 'nomad_families',
      name: 'Hollowbrook Kin',
      type: 'families',
      leaderName: 'Oren',
      members: makeMembers(rng, 'families', 'Oren'),
      tx: clampTile(cx + 42 * scale, worldWidth),
      ty: clampTile(cy + 36 * scale, worldHeight),
      targetTx: clampTile(cx + 12, worldWidth),
      targetTy: clampTile(cy - 14, worldHeight),
      state: 'camping',
      food: 28,
      morale: 58,
      campTimer: 60,
      campObjects: buildTemporaryCampObjects(),
      campLit: true,
      discovered: false,
      lastTradeDay: 0,
      tradeOfferItem: 'carrot_seed',
      tradeOfferPrice: 12,
      notes: 'Traveling family seeking safe pastures away from dragons.',
    },
    {
      id: 'nomad_exiles',
      name: 'Ashen Exiles',
      type: 'exiles',
      leaderName: 'Sera',
      members: makeMembers(rng, 'exiles', 'Sera'),
      tx: clampTile(cx + 64 * scale, worldWidth),
      ty: clampTile(cy - 18 * scale, worldHeight),
      targetTx: clampTile(cx + 22, worldWidth),
      targetTy: clampTile(cy + 2, worldHeight),
      state: 'traveling',
      food: 22,
      morale: 48,
      campTimer: 0,
      campObjects: [],
      campLit: false,
      discovered: false,
      lastTradeDay: 0,
      tradeOfferItem: 'wood_plank',
      tradeOfferPrice: 16,
      notes: 'Displaced villagers fleeing conflict; may join your settlement.',
    },
  ];

  const makeDragon = (
    id: string,
    name: string,
    kind: DragonKind,
    biome: BiomeType,
    size: number,
    color: string,
    accentColor: string,
    maxHp: number,
    damage: number,
    nestTx: number,
    nestTy: number,
    territoryRadius: number,
    abilities: DragonAbility[],
    hasEgg: boolean
  ): DragonEntity => ({
    id,
    name,
    kind,
    biome,
    size,
    color,
    accentColor,
    hp: maxHp,
    maxHp,
    damage,
    nestTx: clampTile(nestTx, worldWidth),
    nestTy: clampTile(nestTy, worldHeight),
    tx: clampTile(nestTx, worldWidth),
    ty: clampTile(nestTy, worldHeight),
    targetTx: clampTile(nestTx + 10, worldWidth),
    targetTy: clampTile(nestTy + 8, worldHeight),
    territoryRadius,
    state: 'resting',
    abilities,
    activeAbility: null,
    abilityTimer: 0,
    attackCooldown: 0,
    wingPhase: rng() * Math.PI * 2,
    altitude: 0,
    facingLeft: false,
    hasEgg,
    lastAttackDay: 0,
    respawnDay: null,
    generation: 1,
    discovered: false,
  });

  const dragons: DragonEntity[] = [
    makeDragon(
      'dragon_forest',
      'Sylvaris the Verdant',
      'forest',
      'ancient_forest',
      1.15,
      '#2c7a4b',
      '#9ef07a',
      680,
      26,
      cx - 122 * scale,
      cy - 94 * scale,
      36,
      ['wing_gust', 'tail_attack', 'ground_slam'],
      true
    ),
    makeDragon(
      'dragon_mountain',
      'Cragmaw the Stonewing',
      'mountain',
      'mountain',
      1.28,
      '#696e75',
      '#d49d55',
      840,
      30,
      cx + 88 * scale,
      cy - 124 * scale,
      40,
      ['ground_slam', 'tail_attack', 'aerial_attack'],
      false
    ),
    makeDragon(
      'dragon_fire',
      'Ignis the Caldera King',
      'fire',
      'volcanic',
      1.38,
      '#b8291e',
      '#ffbd42',
      980,
      36,
      dragonNestPos.tx,
      dragonNestPos.ty,
      46,
      ['fire_breath', 'ground_slam', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_ice',
      'Glacia the Frostspire',
      'ice',
      'frozen_tundra',
      1.25,
      '#4696bf',
      '#d4f6ff',
      860,
      31,
      cx - 118 * scale,
      cy - 134 * scale,
      40,
      ['ice_breath', 'wing_gust', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_ancient',
      'Aurelion the Ancient',
      'ancient',
      'dragon_territory',
      1.5,
      '#8f6a20',
      '#ffe57f',
      1250,
      42,
      cx + 128 * scale,
      cy + 120 * scale,
      50,
      ['fire_breath', 'wing_gust', 'ground_slam', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_shadow',
      'Noxis the Umbral Dread',
      'shadow',
      'dark_forest',
      1.3,
      '#3a2a54',
      '#c77dff',
      940,
      35,
      cx - 134 * scale,
      cy + 118 * scale,
      42,
      ['tail_attack', 'wing_gust', 'aerial_attack'],
      false
    ),
  ];

  const eco: EcosystemState = {
    goblinTribes,
    captives: [],
    nomads,
    dragons,
    events: [],
    activeRaidTribeId: null,
    activeDragonDisasterId: null,
    nextSimDay: 2,
    lastRaidDay: 0,
  };

  pushEcoEvent(eco, {
    day: 1,
    kind: 'nomad_caravan',
    title: 'Sunroad Caravan Arrived',
    detail: 'Nomadic traders pitched temporary tents near Elaria Valley.',
    source: 'Village Gate',
    tx: nomads[0].tx,
    ty: nomads[0].ty,
  });

  return eco;
}

export function normalizeEcosystemState(
  raw: EcosystemState | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number,
  landmarks: WorldLandmark[]
): EcosystemState {
  if (!raw || !Array.isArray(raw.goblinTribes) || !Array.isArray(raw.nomads) || !Array.isArray(raw.dragons)) {
    return createInitialEcosystem(worldWidth, worldHeight, seed, landmarks);
  }
  return {
    goblinTribes: raw.goblinTribes.map((t) => ({ ...t })),
    captives: Array.isArray(raw.captives) ? raw.captives.map((c) => ({ ...c })) : [],
    nomads: raw.nomads.map((n) => ({
      ...n,
      members: Array.isArray(n.members) ? n.members.map((m) => ({ ...m })) : [],
      campObjects: Array.isArray(n.campObjects) ? n.campObjects.map((o) => ({ ...o })) : [],
    })),
    dragons: raw.dragons.map((d) => ({ ...d })),
    events: Array.isArray(raw.events) ? raw.events.slice(0, 36) : [],
    activeRaidTribeId: raw.activeRaidTribeId ?? null,
    activeDragonDisasterId: raw.activeDragonDisasterId ?? null,
    nextSimDay: raw.nextSimDay ?? 2,
    lastRaidDay: raw.lastRaidDay ?? 0,
  };
}

function updateDisposition(t: GoblinTribe): void {
  if (t.relationScore >= 25) t.disposition = 'friendly';
  else if (t.relationScore <= -25) t.disposition = 'aggressive';
  else t.disposition = 'neutral';
}

export function advanceEcosystemDay(
  eco: EcosystemState,
  day: number,
  worldWidth: number,
  worldHeight: number,
  villagers: Villager[],
  guardCount: number,
  playerTx: number,
  playerTy: number
): {
  headline: EcosystemEvent | null;
  triggerGoblinRaidTribeId: string | null;
  triggerDragonDisasterId: string | null;
  abductedVillagerId: string | null;
} {
  let headline: EcosystemEvent | null = null;
  let triggerGoblinRaidTribeId: string | null = null;
  let triggerDragonDisasterId: string | null = null;
  let abductedVillagerId: string | null = null;

  // 1. Goblin tribes autonomous growth, economy & raid evaluation
  for (const t of eco.goblinTribes) {
    if (t.raidCooldownDays > 0) t.raidCooldownDays -= 1;
    t.food = Math.max(8, t.food + t.hunters * 2 + t.traders - Math.ceil(t.population * 0.35));
    if (t.food >= 50 && t.population < 36 && day % 2 === 0) {
      t.population += 1;
      if (t.builders >= 2) t.buildings += 1;
      t.warriors += t.disposition === 'aggressive' ? 1 : 0;
      t.defense += 2;
    }
    // Check raid opportunity (not guaranteed — influenced by diplomacy, hunger, defense & cooldown)
    const hungryFactor = t.food < 30 ? 0.25 : 0.08;
    const defenseFactor = Math.max(0.4, 1.2 - guardCount * 0.14);
    if (
      !eco.activeRaidTribeId &&
      t.disposition === 'aggressive' &&
      t.raidCooldownDays <= 0 &&
      day - eco.lastRaidDay >= 2 &&
      Math.random() < hungryFactor * defenseFactor
    ) {
      t.raidCooldownDays = 4;
      eco.activeRaidTribeId = t.id;
      eco.lastRaidDay = day;
      triggerGoblinRaidTribeId = t.id;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'goblin_raid',
        title: `${t.name} Raiders Spotted!`,
        detail: `${t.chiefName} sent scouts and warriors toward Elaria Village.`,
        source: 'Watchtower Alarm',
        tx: t.mapTx,
        ty: t.mapTy,
      });

      // Abduction chance — ONLY adult female villagers, never guaranteed (guards can foil it!)
      const activeCaptives = eco.captives.filter((c) => !c.rescued);
      const femaleCandidates = villagers.filter(
        (v) =>
          v.gender === 'female' &&
          v.lifeStage !== 'child' &&
          v.profession !== 'guard' &&
          !activeCaptives.some((c) => c.villagerId === v.id)
      );
      const repelChance = Math.min(0.75, 0.22 + guardCount * 0.13);
      if (femaleCandidates.length > 0 && activeCaptives.length < 3 && Math.random() > repelChance) {
        const victim = femaleCandidates[Math.floor(Math.random() * femaleCandidates.length)];
        abductedVillagerId = victim.id;
        const captive: GoblinCaptive = {
          id: `gcap_${day}_${Date.now()}`,
          villagerId: victim.id,
          villagerName: victim.name,
          familyNote: victim.marriedToPlayer
            ? 'Your spouse was seized! Rescue them immediately.'
            : `${victim.name}'s family is begging for help at the village.`,
          fromSettlement: 'Elaria Village',
          tribeId: t.id,
          dayCaptured: day,
          ransomGold: 95 + day * 6,
          clueFound: false,
          rescued: false,
        };
        eco.captives.unshift(captive);
        headline = pushEcoEvent(eco, {
          day,
          kind: 'goblin_abduction',
          title: `${victim.name} Abducted by ${t.name}!`,
          detail: `Scouts tracked the raiders heading toward ${t.name} (${t.mapTx}, ${t.mapTy}). Rescue, negotiate, or pay ${captive.ransomGold}g.`,
          source: 'Villager Plea',
          tx: t.mapTx,
          ty: t.mapTy,
        });
      }
    } else if (t.food < 16 && day % 3 === 0) {
      // Goblin migration event
      t.mapTx = clampTile(t.mapTx + Math.round((Math.random() - 0.5) * 28), worldWidth);
      t.mapTy = clampTile(t.mapTy + Math.round((Math.random() - 0.5) * 28), worldHeight);
      headline = pushEcoEvent(eco, {
        day,
        kind: 'goblin_migration',
        title: `${t.name} Migrated`,
        detail: `Low supplies pushed ${t.name} to relocate near (${t.mapTx}, ${t.mapTy}).`,
        source: 'Wandering Scout',
        tx: t.mapTx,
        ty: t.mapTy,
      });
    }
  }

  // 2. Nomadic groups daily economy & rumors
  const rares: ItemId[] = ['pearl', 'coral', 'crystal', 'iron_ingot', 'cooked_meat', 'healing_potion', 'sunflower_seed', 'shadow_charm'];
  for (const n of eco.nomads) {
    const alive = n.members.filter((m) => m.alive);
    if (alive.length === 0) continue;
    n.food = Math.max(4, n.food - Math.ceil(alive.length * 0.5));
    if (n.type === 'hunters' || n.type === 'adventurers') n.food = Math.min(80, n.food + 3);
    if (n.food < 15) {
      n.state = 'hunting';
      n.morale = Math.max(20, n.morale - 6);
    } else {
      n.morale = Math.min(100, n.morale + 3);
    }
    if (day % 3 === 0) {
      n.tradeOfferItem = rares[(day + n.name.length) % rares.length];
      n.tradeOfferPrice = 18 + Math.floor(Math.random() * 44);
    }
  }

  // 3. Dragons generational respawn & world disaster chance
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  for (const d of eco.dragons) {
    if (d.state === 'dead') {
      if (d.respawnDay !== null && day >= d.respawnDay) {
        d.generation += 1;
        d.hp = d.maxHp;
        d.state = 'resting';
        d.respawnDay = null;
        d.tx = d.nestTx;
        d.ty = d.nestTy;
        headline = pushEcoEvent(eco, {
          day,
          kind: 'dragon_sighting',
          title: `New ${d.kind.toUpperCase()} Dragon Emerged`,
          detail: `A generation ${d.generation} dragon claimed ${d.name}'s old nest near (${d.nestTx}, ${d.nestTy}).`,
          source: 'Sky Watch',
          tx: d.nestTx,
          ty: d.nestTy,
        });
      }
      continue;
    }

    // Dragon world disaster chance (low enough to feel epic, real enough to threaten the realm!)
    const distFromVillage = Math.hypot(d.nestTx - cx, d.nestTy - cy);
    const attackChance = distFromVillage < 150 ? 0.045 : 0.025;
    if (
      !eco.activeDragonDisasterId &&
      day >= 3 &&
      day - d.lastAttackDay >= 4 &&
      Math.random() < attackChance
    ) {
      d.state = 'attacking';
      d.targetTx = cx + Math.round((Math.random() - 0.5) * 8);
      d.targetTy = cy + Math.round((Math.random() - 0.5) * 8);
      d.lastAttackDay = day;
      eco.activeDragonDisasterId = d.id;
      triggerDragonDisasterId = d.id;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'dragon_attack',
        title: `DRAGON ATTACK: ${d.name}!`,
        detail: `A roaring shadow sweeps toward Elaria Village! Guards sound the alarm!`,
        source: 'Sky Alarm',
        tx: cx,
        ty: cy,
      });
    }
  }

  // 4. Periodic ambient ecosystem reports
  if (day >= eco.nextSimDay) {
    eco.nextSimDay = day + 2;
    const roll = Math.random();
    if (roll < 0.28) {
      const adv = eco.nomads.find((n) => n.type === 'adventurers');
      if (adv) {
        pushEcoEvent(eco, {
          day,
          kind: 'adventurer_expedition',
          title: `${adv.name} Expedition`,
          detail: `${adv.leaderName}'s company scouted ruins near (${Math.round(adv.tx)}, ${Math.round(adv.ty)}).`,
          source: 'Bulletin Board',
          tx: Math.round(adv.tx),
          ty: Math.round(adv.ty),
        });
      }
    } else if (roll < 0.56) {
      const aliveDragon = eco.dragons.find((d) => d.state !== 'dead');
      if (aliveDragon) {
        pushEcoEvent(eco, {
          day,
          kind: 'dragon_sighting',
          title: `Dragon Sighted: ${aliveDragon.name}`,
          detail: `Merchants saw wing-shadows circling over (${aliveDragon.nestTx}, ${aliveDragon.nestTy}).`,
          source: 'Traveling Merchant',
          tx: aliveDragon.nestTx,
          ty: aliveDragon.nestTy,
        });
      }
    } else {
      pushEcoEvent(eco, {
        day,
        kind: 'monster_migration',
        title: 'Frontier Monster Migration',
        detail: `Packs shifted across the outer wilds near (${Math.round(playerTx + (Math.random() - 0.5) * 60)}, ${Math.round(playerTy + (Math.random() - 0.5) * 60)}).`,
        source: 'Guard Report',
      });
    }
  }

  return { headline, triggerGoblinRaidTribeId, triggerDragonDisasterId, abductedVillagerId };
}

/**
 * Interval-based ecosystem AI stepper (called every ~0.35s–1s, NOT per-tile heavy!).
 * Handles nomadic traveling + building/packing temporary camps, distant dragon patrols,
 * and leader succession if a nomadic leader dies.
 */
export function stepEcosystemEntities(
  eco: EcosystemState,
  dt: number,
  worldWidth: number,
  worldHeight: number,
  playerTx: number,
  playerTy: number,
  day: number
): void {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);

  // Nomads
  for (const n of eco.nomads) {
    const alive = n.members.filter((m) => m.alive);
    if (alive.length === 0) continue;

    // Leader succession check
    if (!alive.some((m) => m.role === 'leader')) {
      alive[0].role = 'leader';
      n.leaderName = alive[0].name;
    }

    if (Math.hypot(n.tx - playerTx, n.ty - playerTy) < 18 && !n.discovered) {
      n.discovered = true;
      pushEcoEvent(eco, {
        day,
        kind: 'nomad_camp_discovery',
        title: `Discovered ${n.name}`,
        detail: `Met ${n.leaderName}'s wandering group near (${Math.round(n.tx)}, ${Math.round(n.ty)}).`,
        source: 'Discovery',
        tx: Math.round(n.tx),
        ty: Math.round(n.ty),
      });
    }

    // Avoid active dragon attacks by fleeing
    const activeThreat = eco.dragons.find(
      (d) => d.state !== 'dead' && Math.hypot(d.tx - n.tx, d.ty - n.ty) < 20
    );
    if (activeThreat && n.state !== 'fleeing') {
      n.state = 'fleeing';
      n.campObjects = [];
      n.campLit = false;
      const dx = n.tx - activeThreat.tx;
      const dy = n.ty - activeThreat.ty;
      const len = Math.hypot(dx, dy) || 1;
      n.targetTx = clampTile(n.tx + (dx / len) * 26, worldWidth);
      n.targetTy = clampTile(n.ty + (dy / len) * 26, worldHeight);
    }

    if (n.state === 'camping') {
      n.campTimer -= dt;
      if (n.campObjects.length === 0) {
        n.campObjects = buildTemporaryCampObjects();
        n.campLit = true;
      }
      if (n.campTimer <= 0) {
        // Pack camp automatically and move on!
        n.campObjects = [];
        n.campLit = false;
        n.state = n.type === 'hunters' ? 'hunting' : n.type === 'adventurers' ? 'exploring' : 'traveling';
        n.targetTx = clampTile(cx + (Math.random() - 0.5) * worldWidth * 0.65, worldWidth);
        n.targetTy = clampTile(cy + (Math.random() - 0.5) * worldHeight * 0.65, worldHeight);
      }
    } else {
      const dx = n.targetTx - n.tx;
      const dy = n.targetTy - n.ty;
      const dist = Math.hypot(dx, dy);
      const speed = n.state === 'fleeing' ? 2.1 : 1.05;
      if (dist < 1.5) {
        n.state = 'camping';
        n.campTimer = 32 + Math.random() * 42;
        n.campObjects = buildTemporaryCampObjects();
        n.campLit = true;
      } else {
        n.tx += (dx / dist) * speed * dt;
        n.ty += (dy / dist) * speed * dt;
      }
    }
  }

  // Dragons distant patrolling & animation phase
  for (const d of eco.dragons) {
    if (d.state === 'dead') continue;
    if (d.attackCooldown > 0) d.attackCooldown = Math.max(0, d.attackCooldown - dt);
    if (d.abilityTimer > 0) {
      d.abilityTimer = Math.max(0, d.abilityTimer - dt);
      if (d.abilityTimer <= 0) d.activeAbility = null;
    }

    const playerDist = Math.hypot(d.tx - playerTx, d.ty - playerTy);
    if (playerDist < 28 && !d.discovered) {
      d.discovered = true;
      pushEcoEvent(eco, {
        day,
        kind: 'dragon_sighting',
        title: `Encountered ${d.name}!`,
        detail: `You entered the territory of a ${d.kind} dragon!`,
        source: 'Field Log',
        tx: Math.round(d.tx),
        ty: Math.round(d.ty),
      });
    }

    // Only step full wing animation fast when near player (mobile CPU optimization)
    const wingSpeed = playerDist < 34 ? 5.2 : 1.8;
    d.wingPhase += dt * wingSpeed;

    if (d.state === 'resting') {
      d.altitude = Math.max(0, d.altitude - dt * 14);
      if (playerDist < 14) {
        d.state = 'attacking';
        d.targetTx = playerTx;
        d.targetTy = playerTy;
      } else if (Math.random() < 0.015 * dt) {
        d.state = 'patrolling';
        const ang = Math.random() * Math.PI * 2;
        const rad = 6 + Math.random() * Math.max(10, d.territoryRadius * 0.6);
        d.targetTx = clampTile(d.nestTx + Math.cos(ang) * rad, worldWidth);
        d.targetTy = clampTile(d.nestTy + Math.sin(ang) * rad, worldHeight);
      }
    } else if (d.state === 'patrolling' || d.state === 'returning') {
      d.altitude = Math.min(26, d.altitude + dt * 16);
      const dx = d.targetTx - d.tx;
      const dy = d.targetTy - d.ty;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.2) d.facingLeft = dx < 0;
      const speed = 2.4;
      if (dist < 1.8) {
        if (d.state === 'returning') {
          d.state = 'resting';
          if (eco.activeDragonDisasterId === d.id) eco.activeDragonDisasterId = null;
        } else {
          d.state = 'returning';
          d.targetTx = d.nestTx;
          d.targetTy = d.nestTy;
        }
      } else {
        d.tx += (dx / dist) * speed * dt;
        d.ty += (dy / dist) * speed * dt;
      }
      if (playerDist < 14 && d.state === 'patrolling') {
        d.state = 'attacking';
      }
    } else if (d.state === 'attacking') {
      d.altitude = Math.min(22, d.altitude + dt * 12);
      const isDisaster = eco.activeDragonDisasterId === d.id;
      const goalTx = isDisaster ? cx : playerTx;
      const goalTy = isDisaster ? cy : playerTy;
      const dx = goalTx - d.tx;
      const dy = goalTy - d.ty;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.2) d.facingLeft = dx < 0;
      const speed = isDisaster ? 3.2 : 2.9;
      if (dist > 2.2) {
        d.tx += (dx / dist) * speed * dt;
        d.ty += (dy / dist) * speed * dt;
      }
      // Retreat if far outside territory & not disaster, or critically wounded
      if ((!isDisaster && Math.hypot(d.tx - d.nestTx, d.ty - d.nestTy) > d.territoryRadius + 16) || d.hp < d.maxHp * 0.14) {
        d.state = 'returning';
        d.targetTx = d.nestTx;
        d.targetTy = d.nestTy;
        if (eco.activeDragonDisasterId === d.id) eco.activeDragonDisasterId = null;
      }
    }
  }
}

export function adjustGoblinTribeRelation(tribe: GoblinTribe, delta: number): void {
  tribe.relationScore = Math.max(-100, Math.min(100, tribe.relationScore + delta));
  updateDisposition(tribe);
}
