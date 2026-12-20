import {
  type CaptiveQuestState,
  type CivilizationState,
  type DiplomacyStatus,
  type GovernancePolicies,
  type HeroTitle,
  type KingdomStage,
  type OfficialRole,
  type PlayerKingdomState,
  type SettlementState,
  type WorldEventEntry,
} from './types';

export const OFFICIAL_ROLE_LABELS: Record<OfficialRole, string> = {
  village_chief: 'Village Chief',
  treasurer: 'Treasurer',
  military_commander: 'Military Commander',
  head_builder: 'Head Builder',
  merchant_rep: 'Merchant Rep',
  agricultural_officer: 'Agricultural Officer',
  guard_captain: 'Guard Captain',
};

export const KINGDOM_STAGE_ORDER: KingdomStage[] = ['settlement', 'village', 'town', 'city', 'kingdom'];

export const KINGDOM_STAGE_REQUIREMENTS: Record<
  KingdomStage,
  { pop: number; buildings: number; treasury: number; security: number; label: string }
> = {
  settlement: { pop: 0, buildings: 0, treasury: 0, security: 0, label: 'Settlement' },
  village: { pop: 6, buildings: 3, treasury: 120, security: 35, label: 'Village' },
  town: { pop: 12, buildings: 6, treasury: 280, security: 50, label: 'Town' },
  city: { pop: 20, buildings: 10, treasury: 550, security: 65, label: 'City' },
  kingdom: { pop: 30, buildings: 14, treasury: 1000, security: 80, label: 'Kingdom' },
};

export function createEmptyPlayerKingdom(): PlayerKingdomState {
  return {
    founded: false,
    name: 'New Elaria',
    centerTx: 72,
    centerTy: 72,
    stage: 'settlement',
    population: 2,
    treasury: 60,
    foodSupply: 40,
    woodStock: 25,
    stoneStock: 20,
    happiness: 65,
    economy: 50,
    security: 40,
    satisfaction: 62,
    militaryStrength: 20,
    buildingsCount: 1,
    territory: 8,
    officials: {},
    policies: {
      taxRate: 'normal',
      foodDist: 'balanced',
      buildPriority: 'balanced',
      militaryRecruit: 'normal',
      tradePolicy: 'open',
    },
  };
}

export function computeHeroTitle(score: number): HeroTitle {
  if (score >= 420) return 'Lord of the Land';
  if (score >= 280) return 'Military Commander';
  if (score >= 180) return 'Royal Advisor';
  if (score >= 110) return 'Village Protector';
  if (score >= 50) return 'Village Hero';
  return 'Traveler';
}

function scoreToStatus(score: number, currentlyAtWar: boolean): DiplomacyStatus {
  if (currentlyAtWar && score < -15) return 'at_war';
  if (score >= 65) return 'allied';
  if (score >= 30) return 'friendly';
  if (score >= -10) return 'neutral';
  if (score >= -40) return 'tense';
  return 'hostile';
}

export function createInitialCivilization(worldWidth: number, worldHeight: number): CivilizationState {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const settlements: SettlementState[] = [
    {
      id: 'greenfield',
      name: 'Greenfield',
      specialty: 'farming',
      culture: 'Golden harvest guilds & open orchards',
      leader: 'Elder Rowan',
      population: 14,
      level: 1,
      prosperity: 56,
      food: 90,
      wood: 45,
      stone: 25,
      iron: 8,
      gold: 210,
      guards: 2,
      buildings: 6,
      territory: 12,
      diplomacy: 'friendly',
      relationScore: 38,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx - 34)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy + 16)),
    },
    {
      id: 'ironhold',
      name: 'Ironhold',
      specialty: 'mining',
      culture: 'Deep-forge masons & ore prospectors',
      leader: 'Warden Keld',
      population: 12,
      level: 1,
      prosperity: 62,
      food: 42,
      wood: 35,
      stone: 95,
      iron: 48,
      gold: 280,
      guards: 3,
      buildings: 5,
      territory: 11,
      diplomacy: 'neutral',
      relationScore: 12,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx - 22)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy - 32)),
    },
    {
      id: 'riverdale',
      name: 'Riverdale',
      specialty: 'fishing',
      culture: 'Tide-skiff fishers & pearl traders',
      leader: 'Captain Fina',
      population: 11,
      level: 1,
      prosperity: 54,
      food: 78,
      wood: 48,
      stone: 20,
      iron: 6,
      gold: 195,
      guards: 2,
      buildings: 5,
      territory: 10,
      diplomacy: 'friendly',
      relationScore: 34,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx + 30)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy + 28)),
    },
    {
      id: 'oakwood',
      name: 'Oakwood',
      specialty: 'woodcraft',
      culture: 'Timberwrights, archers & forest scouts',
      leader: 'Master Hale',
      population: 10,
      level: 1,
      prosperity: 50,
      food: 52,
      wood: 105,
      stone: 24,
      iron: 10,
      gold: 170,
      guards: 2,
      buildings: 5,
      territory: 11,
      diplomacy: 'neutral',
      relationScore: 18,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx + 36)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy - 18)),
    },
    {
      id: 'stonewatch',
      name: 'Stonewatch',
      specialty: 'military',
      culture: 'Bastion knights & frontier patrols',
      leader: 'Marshal Alric',
      population: 13,
      level: 1,
      prosperity: 58,
      food: 55,
      wood: 40,
      stone: 85,
      iron: 36,
      gold: 260,
      guards: 6,
      buildings: 6,
      territory: 14,
      diplomacy: 'friendly',
      relationScore: 30,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx + 8)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy - 38)),
    },
    {
      id: 'gloomfang',
      name: 'Gloomfang Clan',
      specialty: 'goblin',
      culture: 'Forest goblin raiders, shamans & cave traders',
      leader: 'Chief Grik',
      population: 15,
      level: 1,
      prosperity: 40,
      food: 48,
      wood: 52,
      stone: 44,
      iron: 18,
      gold: 140,
      guards: 5,
      buildings: 4,
      territory: 10,
      diplomacy: 'tense',
      relationScore: -24,
      warCooldownDays: 0,
      mapTx: Math.max(12, Math.min(worldWidth - 12, cx - 38)),
      mapTy: Math.max(12, Math.min(worldHeight - 12, cy - 26)),
    },
  ];

  return {
    settlements,
    reputations: {
      human: 20,
      goblin: -15,
      village: 15,
      military: 10,
    },
    captives: [],
    events: [
      {
        id: 'ev_init',
        day: 1,
        kind: 'treaty',
        title: 'Living Realm Established',
        detail: 'Five distant human villages and the Gloomfang goblin clan share the realm.',
      },
    ],
    playerAgeDays: 0,
    playerAgingSpeed: 0.15,
    nextEventDay: 2,
    contributionScore: 0,
    heroTitle: 'Traveler',
    hasPlayerMonument: false,
    playerKingdom: createEmptyPlayerKingdom(),
  };
}

export function normalizeCivilizationState(
  civ: CivilizationState | undefined,
  worldWidth: number,
  worldHeight: number,
  villageRep: number
): CivilizationState {
  if (!civ || !Array.isArray(civ.settlements) || civ.settlements.length === 0) {
    const fresh = createInitialCivilization(worldWidth, worldHeight);
    fresh.reputations.village = villageRep;
    return fresh;
  }
  if (!civ.reputations) {
    civ.reputations = { human: 20, goblin: -15, village: villageRep, military: 10 };
  }
  if (!Array.isArray(civ.captives)) civ.captives = [];
  if (!Array.isArray(civ.events)) civ.events = [];
  if (typeof civ.playerAgeDays !== 'number') civ.playerAgeDays = 0;
  if (typeof civ.playerAgingSpeed !== 'number') civ.playerAgingSpeed = 0.15;
  if (typeof civ.nextEventDay !== 'number') civ.nextEventDay = 2;
  if (typeof civ.contributionScore !== 'number') civ.contributionScore = 0;
  if (!civ.heroTitle) civ.heroTitle = computeHeroTitle(civ.contributionScore);
  if (typeof civ.hasPlayerMonument !== 'boolean') civ.hasPlayerMonument = false;
  if (!civ.playerKingdom) civ.playerKingdom = createEmptyPlayerKingdom();
  if (!civ.playerKingdom.officials) civ.playerKingdom.officials = {};
  if (!civ.playerKingdom.policies) {
    civ.playerKingdom.policies = createEmptyPlayerKingdom().policies;
  }
  return civ;
}

export function addContribution(civ: CivilizationState, amount: number): { promoted: HeroTitle | null; monument: boolean } {
  const prevTitle = civ.heroTitle ?? 'Traveler';
  civ.contributionScore = (civ.contributionScore ?? 0) + amount;
  const nextTitle = computeHeroTitle(civ.contributionScore);
  civ.heroTitle = nextTitle;
  let monument = false;
  if (!civ.hasPlayerMonument && civ.contributionScore >= 150) {
    civ.hasPlayerMonument = true;
    monument = true;
  }
  return { promoted: nextTitle !== prevTitle ? nextTitle : null, monument };
}

export function applyKingdomDailyTick(civ: CivilizationState): void {
  const k = civ.playerKingdom;
  if (!k || !k.founded) return;
  const p = k.policies;
  const officialsCount = Object.values(k.officials).filter(Boolean).length;

  const taxIncome = p.taxRate === 'high' ? k.population * 5 : p.taxRate === 'normal' ? k.population * 3 : k.population * 1.5;
  const tradeBonus = p.tradePolicy === 'subsidized' ? 14 : p.tradePolicy === 'open' ? 8 : 11;
  const recruitCost = p.militaryRecruit === 'heavy' ? 20 : p.militaryRecruit === 'normal' ? 10 : 4;
  const treasurerBonus = k.officials.treasurer ? 12 : 0;

  k.treasury = Math.max(0, Math.round(k.treasury + taxIncome + tradeBonus + treasurerBonus - recruitCost));

  const foodGain = (k.officials.agricultural_officer ? 10 : 4) + (p.buildPriority === 'market' ? 2 : 0);
  const foodUse = Math.ceil(k.population * (p.foodDist === 'generous' ? 1.1 : p.foodDist === 'balanced' ? 0.75 : 0.45));
  k.foodSupply = Math.max(0, Math.min(400, k.foodSupply + foodGain - foodUse));

  const hapDelta =
    (p.taxRate === 'low' ? 4 : p.taxRate === 'high' ? -5 : 1) +
    (p.foodDist === 'generous' ? 5 : p.foodDist === 'ration' ? -5 : 1) +
    (k.foodSupply <= 0 ? -8 : 0) +
    (k.officials.village_chief ? 2 : 0);
  k.happiness = Math.max(10, Math.min(100, k.happiness + hapDelta));

  const secDelta =
    (p.militaryRecruit === 'heavy' ? 5 : p.militaryRecruit === 'normal' ? 2 : -1) +
    (p.buildPriority === 'defense' ? 4 : 0) +
    (k.officials.guard_captain ? 3 : 0) +
    (k.officials.military_commander ? 3 : 0);
  k.security = Math.max(10, Math.min(100, k.security + secDelta));

  k.militaryStrength = Math.max(10, Math.min(200, k.militaryStrength + (p.militaryRecruit === 'heavy' ? 6 : p.militaryRecruit === 'normal' ? 2 : 0)));
  k.economy = Math.max(10, Math.min(100, Math.round(40 + Math.min(40, k.treasury / 15) + officialsCount * 3)));
  k.satisfaction = Math.max(10, Math.min(100, Math.round(k.happiness * 0.55 + k.security * 0.25 + k.economy * 0.2)));

  if (k.satisfaction >= 60 && k.foodSupply >= 15) {
    k.population = Math.min(60, k.population + 1);
    if (k.population % 3 === 0 || k.officials.head_builder) {
      k.buildingsCount = Math.min(30, k.buildingsCount + 1);
      k.territory = Math.min(40, k.territory + 1);
    }
  }
}

export function setKingdomPolicyValue<K extends keyof GovernancePolicies>(
  k: PlayerKingdomState,
  key: K,
  value: GovernancePolicies[K]
): void {
  k.policies[key] = value;
}

export function pushWorldEvent(civ: CivilizationState, entry: Omit<WorldEventEntry, 'id'>): void {
  civ.events.unshift({
    ...entry,
    id: `ev_${entry.day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
  });
  if (civ.events.length > 24) civ.events.length = 24;
}

export function advanceCivilizationDay(
  civ: CivilizationState,
  day: number,
  villageReputation: number
): WorldEventEntry | null {
  civ.reputations.village = villageReputation;
  civ.playerAgeDays += Math.max(0, civ.playerAgingSpeed);

  let headline: WorldEventEntry | null = null;

  for (const s of civ.settlements) {
    if (s.warCooldownDays > 0) s.warCooldownDays -= 1;

    // Specialty resource growth
    if (s.specialty === 'farming') s.food += 8 + s.level * 2;
    else if (s.specialty === 'mining') {
      s.stone += 7 + s.level * 2;
      s.iron += 4 + s.level;
    } else if (s.specialty === 'fishing') {
      s.food += 7 + s.level * 2;
      s.gold += 8;
    } else if (s.specialty === 'woodcraft') {
      s.wood += 9 + s.level * 2;
    } else if (s.specialty === 'military') {
      s.gold += 10;
      if (s.guards < 4 + s.level * 2 && s.gold >= 30) {
        s.gold -= 30;
        s.guards += 1;
      }
    } else if (s.specialty === 'goblin') {
      s.wood += 4;
      s.stone += 4;
      s.iron += 2;
      s.food += 4;
    }

    // Consume food slowly & grow population/buildings autonomously
    s.food = Math.max(10, s.food - Math.ceil(s.population * 0.25));
    s.gold += Math.round(s.population * 1.1);
    const healthy = s.food >= 28 && s.gold >= 40;
    if (healthy && day % 2 === 0) {
      s.prosperity = Math.min(100, s.prosperity + 4);
      if (s.prosperity >= 75 && s.population < 40) {
        s.population += 1;
        s.buildings += s.population % 3 === 0 ? 1 : 0;
        s.territory += s.population % 4 === 0 ? 1 : 0;
        if (s.buildings >= 6 + s.level * 2 && s.level < 4) {
          s.level += 1;
          pushWorldEvent(civ, {
            day,
            kind: 'expansion',
            title: `${s.name} Expanded to Lv.${s.level}`,
            detail: `${s.name} grew into a larger settlement with stronger defenses.`,
          });
        }
      }
    }

    // Drift diplomacy gently away from perpetual war
    if (s.diplomacy === 'at_war' && s.warCooldownDays <= 0) {
      s.relationScore = Math.max(s.relationScore, -25);
      s.diplomacy = 'tense';
      pushWorldEvent(civ, {
        day,
        kind: 'treaty',
        title: `Ceasefire with ${s.name}`,
        detail: `Exhausted forces paused hostilities with ${s.name}.`,
      });
    } else {
      s.diplomacy = scoreToStatus(s.relationScore, s.diplomacy === 'at_war');
    }
  }

  // Trigger periodic dynamic world events
  applyKingdomDailyTick(civ);
  if (day >= civ.nextEventDay) {
    civ.nextEventDay = day + 2 + (day % 2);
    const roll = Math.random();
    const goblin = civ.settlements.find((s) => s.specialty === 'goblin');
    const activeCaptives = civ.captives.filter((c) => !c.resolved);

    if (goblin && goblin.diplomacy !== 'allied' && goblin.diplomacy !== 'friendly' && activeCaptives.length < 2 && roll < 0.28) {
      const names = ['Toma', 'Mira', 'Nora', 'Hana', 'Piet', 'Lina'];
      const victim = names[(day + Math.floor(Math.random() * names.length)) % names.length];
      const target = civ.settlements[day % 5]?.name ?? 'Greenfield';
      const captive: CaptiveQuestState = {
        id: `cap_${day}_${Date.now()}`,
        villagerName: victim,
        fromSettlement: target,
        goblinClanName: goblin.name,
        ransomGold: 75 + day * 5,
        dayStarted: day,
        resolved: false,
      };
      civ.captives.unshift(captive);
      const ev = {
        day,
        kind: 'kidnap' as const,
        title: `Goblin Kidnapping!`,
        detail: `${goblin.name} captured ${victim} near ${target}. Rescue, negotiate, or pay ${captive.ransomGold}g.`,
      };
      pushWorldEvent(civ, ev);
      headline = civ.events[0];
    } else if (roll < 0.5) {
      const s = civ.settlements[Math.floor(Math.random() * 5)];
      if (s) {
        s.prosperity = Math.min(100, s.prosperity + 8);
        s.gold += 35;
        pushWorldEvent(civ, {
          day,
          kind: 'festival',
          title: `${s.name} Harvest Festival`,
          detail: `${s.name} celebrated with lively markets and raised prosperity.`,
        });
        headline = civ.events[0];
      }
    } else if (roll < 0.72) {
      const s = civ.settlements[Math.floor(Math.random() * 5)];
      if (s) {
        s.gold += 45;
        s.relationScore = Math.min(100, s.relationScore + 4);
        s.diplomacy = scoreToStatus(s.relationScore, s.diplomacy === 'at_war');
        pushWorldEvent(civ, {
          day,
          kind: 'caravan',
          title: `Trade Caravan from ${s.name}`,
          detail: `Merchants strengthened routes across the valley.`,
        });
        headline = civ.events[0];
      }
    } else if (roll < 0.86) {
      const s = civ.settlements[Math.floor(Math.random() * 5)];
      if (s && s.relationScore < 10 && s.warCooldownDays <= 0) {
        s.diplomacy = 'at_war';
        s.warCooldownDays = 4;
        pushWorldEvent(civ, {
          day,
          kind: 'war',
          title: `Border Skirmish: ${s.name}`,
          detail: `Guards marched toward contested borders near ${s.name}.`,
        });
        headline = civ.events[0];
      } else {
        pushWorldEvent(civ, {
          day,
          kind: 'refugee',
          title: 'Refugees Arrive',
          detail: 'Wandering families strengthened local labor and population.',
        });
        if (civ.settlements[0]) civ.settlements[0].population += 1;
        headline = civ.events[0];
      }
    } else {
      const s = civ.settlements[Math.floor(Math.random() * civ.settlements.length)];
      if (s) {
        pushWorldEvent(civ, {
          day,
          kind: 'border',
          title: `${s.name} Patrol Report`,
          detail: `Scouts reported calm watchtowers around ${s.name}.`,
        });
        headline = civ.events[0];
      }
    }
  }

  return headline;
}

export function adjustSettlementDiplomacy(
  civ: CivilizationState,
  settlementId: string,
  action: 'trade' | 'aid' | 'alliance' | 'peace' | 'war'
): { ok: boolean; message: string; goldCost: number; repHuman: number; repGoblin: number; repMilitary: number } {
  const s = civ.settlements.find((x) => x.id === settlementId);
  if (!s) return { ok: false, message: 'Settlement not found.', goldCost: 0, repHuman: 0, repGoblin: 0, repMilitary: 0 };

  const isGoblin = s.specialty === 'goblin';
  if (action === 'aid') {
    s.relationScore = Math.min(100, s.relationScore + 18);
    s.gold += 35;
    s.food += 18;
    s.diplomacy = scoreToStatus(s.relationScore, false);
    return {
      ok: true,
      message: `Sent supplies to ${s.name}! Relations improved (${s.diplomacy}).`,
      goldCost: 35,
      repHuman: isGoblin ? 0 : 8,
      repGoblin: isGoblin ? 14 : 0,
      repMilitary: s.specialty === 'military' ? 6 : 2,
    };
  }
  if (action === 'trade') {
    s.relationScore = Math.min(100, s.relationScore + 8);
    s.diplomacy = scoreToStatus(s.relationScore, s.diplomacy === 'at_war');
    return {
      ok: true,
      message: `Signed a trade pact with ${s.name}.`,
      goldCost: 20,
      repHuman: isGoblin ? 0 : 4,
      repGoblin: isGoblin ? 8 : 0,
      repMilitary: 0,
    };
  }
  if (action === 'alliance') {
    if (s.relationScore < 40) {
      return {
        ok: false,
        message: `${s.name} needs higher trust (40+) before forming an alliance.`,
        goldCost: 0,
        repHuman: 0,
        repGoblin: 0,
        repMilitary: 0,
      };
    }
    s.relationScore = Math.min(100, s.relationScore + 25);
    s.diplomacy = 'allied';
    return {
      ok: true,
      message: `Allied with ${s.name}!`,
      goldCost: 50,
      repHuman: isGoblin ? 0 : 12,
      repGoblin: isGoblin ? 18 : 0,
      repMilitary: 8,
    };
  }
  if (action === 'peace') {
    s.relationScore = Math.max(-5, s.relationScore + 28);
    s.diplomacy = scoreToStatus(s.relationScore, false);
    s.warCooldownDays = 4;
    return {
      ok: true,
      message: `Peace treaty signed with ${s.name}!`,
      goldCost: 40,
      repHuman: isGoblin ? 0 : 8,
      repGoblin: isGoblin ? 12 : 0,
      repMilitary: 4,
    };
  }
  // war
  s.relationScore = Math.max(-100, s.relationScore - 45);
  s.diplomacy = 'at_war';
  s.warCooldownDays = 4;
  return {
    ok: true,
    message: `Declared war on ${s.name}!`,
    goldCost: 0,
    repHuman: isGoblin ? 6 : -18,
    repGoblin: isGoblin ? -25 : 4,
    repMilitary: 6,
  };
}
