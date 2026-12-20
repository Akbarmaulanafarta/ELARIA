import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Backpack,
  BookOpen,
  Coins,
  Hammer,
  Heart,
  Home,
  Map as MapIcon,
  MapPin,
  ScrollText,
  Shield,
  Split,
  Store,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CROPS,
  ITEMS,
  MONSTER_DEFS,
  NPC_SHOP_ITEMS,
  QUESTS,
  RECIPES,
  SKILL_META,
  VILLAGE_BUILDING_DEFS,
  getRarityColor,
  xpForLevel,
} from '../game/constants';
import { getDynamicPrice } from '../game/village';
import {
  KINGDOM_STAGE_ORDER,
  KINGDOM_STAGE_REQUIREMENTS,
  OFFICIAL_ROLE_LABELS,
} from '../game/civilization';
import type { ElariaEngine, ModalTab } from '../game/engine';
import type {
  CraftRecipe,
  CropId,
  EquipmentState,
  GovernancePolicies,
  HudSnapshot,
  ItemCategory,
  ItemId,
  MapDetailLevel,
  MonsterKind,
  OfficialRole,
  SkillId,
  StationType,
} from '../game/types';
import { ItemIcon } from './PixelSprite';

interface GameMenuModalProps {
  tab: Exclude<ModalTab, 'none' | 'customize'>;
  onTabChange: (tab: Exclude<ModalTab, 'none' | 'customize'>) => void;
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  onClose: () => void;
}

const STATION_LABELS: { id: StationType; label: string }[] = [
  { id: 'hand', label: 'Basic' },
  { id: 'workbench', label: 'Workbench' },
  { id: 'furnace', label: 'Furnace' },
  { id: 'cooking', label: 'Cooking' },
];

const EQUIP_LABELS: { key: keyof EquipmentState; label: string }[] = [
  { key: 'weapon', label: 'Weapon' },
  { key: 'armor', label: 'Armor' },
  { key: 'axe', label: 'Axe' },
  { key: 'pickaxe', label: 'Pickaxe' },
  { key: 'hoe', label: 'Hoe' },
  { key: 'watering_can', label: 'Watering Can' },
  { key: 'fishing_rod', label: 'Fishing Rod' },
];

const DONATABLE_ITEMS: ItemId[] = ['wood', 'stone', 'wood_plank', 'iron_ore', 'raw_fish', 'cooked_meat', 'apple'];

const CRAFT_CATEGORIES: ('All' | CraftRecipe['category'])[] = [
  'All',
  'Basic',
  'Tools',
  'Defense',
  'Buildings',
  'Consumables',
];

const PIN_COLORS = ['#ff6b6b', '#ffd166', '#4ecdc4', '#a78bfa', '#72ef7a'];

export function GameMenuModal({ tab, onTabChange, hud, engine, onClose }: GameMenuModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [movingIdx, setMovingIdx] = useState<number | null>(null);
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [craftCat, setCraftCat] = useState<'All' | CraftRecipe['category']>('All');
  const [stationTab, setStationTab] = useState<StationType>('hand');
  const [pinDraft, setPinDraft] = useState<{ tx: number; ty: number } | null>(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinColor, setPinColor] = useState(PIN_COLORS[0]);
  const [questSubTab, setQuestSubTab] = useState<'quests' | 'achievements'>('quests');
  const [kingdomNameDraft, setKingdomNameDraft] = useState('New Elaria');
  const fullMapRef = useRef<HTMLCanvasElement | null>(null);
  const prevTabRef = useRef<string | null>(null);

  const atlas = engine?.atlas ?? null;

  // Initialize stationTab ONLY ONCE when entering the crafting modal — never overwrite on hud.nearbyStations updates!
  useEffect(() => {
    const enteringCrafting = tab === 'crafting' && prevTabRef.current !== 'crafting';
    if (enteringCrafting) {
      const targetStation: StationType = hud.activeCraftingStation ?? 'hand';
      setStationTab(targetStation);
    }
    prevTabRef.current = tab;
  }, [tab, hud.activeCraftingStation]);

  useEffect(() => {
    if (tab === 'map' && fullMapRef.current && engine) {
      engine.renderMinimap(fullMapRef.current, true);
      if (pinDraft) {
        const ctx = fullMapRef.current.getContext('2d');
        if (ctx) {
          const sx = fullMapRef.current.width / hud.worldWidth;
          const sy = fullMapRef.current.height / hud.worldHeight;
          const px = pinDraft.tx * sx;
          const py = pinDraft.ty * sy;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = pinColor;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [tab, hud.tileX, hud.tileY, hud.day, hud.markers, hud.worldWidth, hud.worldHeight, hud.mapSettings, pinDraft, pinColor, engine]);

  const countOf = (item: ItemId) =>
    hud.inventory.reduce((sum, s) => (s && s.item === item ? sum + s.count : sum), 0);

  const activeSlot = selectedIdx !== null ? hud.inventory[selectedIdx] : null;
  const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;

  const handleSlotClick = (idx: number) => {
    if (movingIdx !== null && movingIdx !== idx) {
      engine?.moveOrMergeSlot(movingIdx, idx);
      setMovingIdx(null);
      setSelectedIdx(idx);
      return;
    }
    setSelectedIdx(idx);
  };

  const navTabs: { id: Exclude<ModalTab, 'none' | 'customize' | 'chest' | 'shop'>; label: string; icon: React.ReactNode }[] = [
    { id: 'inventory', label: 'Bag', icon: <Backpack className="h-3.5 w-3.5" /> },
    { id: 'crafting', label: 'Craft', icon: <Hammer className="h-3.5 w-3.5" /> },
    { id: 'village', label: 'Village', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'status', label: 'Status', icon: <Shield className="h-3.5 w-3.5" /> },
    { id: 'quests', label: 'Quests', icon: <ScrollText className="h-3.5 w-3.5" /> },
    { id: 'map', label: 'Map', icon: <MapIcon className="h-3.5 w-3.5" /> },
    { id: 'journal', label: 'Journal', icon: <BookOpen className="h-3.5 w-3.5" /> },
  ];

  const readyQuestCount = QUESTS.filter(
    (q) => !hud.quests[q.id]?.claimed && (hud.quests[q.id]?.progress ?? 0) >= q.targetCount
  ).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className={`parchment-panel flex max-h-[94vh] w-full flex-col overflow-hidden rounded-xl ${
          tab === 'map' ? 'max-w-3xl' : 'max-w-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#4a311f]/25 bg-[#e6cea0]/65 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {tab === 'chest' ? (
              <div className="flex items-center gap-2 font-pixel text-sm text-[#3a2415]">
                <Backpack className="h-4 w-4" />
                Storage Chest
              </div>
            ) : tab === 'shop' ? (
              <div className="flex items-center gap-2 font-pixel text-sm text-[#3a2415]">
                <Store className="h-4 w-4" />
                {hud.activeVillager
                  ? `${hud.activeVillager.name} · ${hud.activeVillager.profession[0].toUpperCase() + hud.activeVillager.profession.slice(1)}`
                  : "Elder Rowan's Shop"}
              </div>
            ) : (
              navTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTabChange(t.id)}
                  className={`relative flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    tab === t.id
                      ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                      : 'border-[#4a311f]/25 bg-[#fbf1da] text-[#3a2415] hover:bg-[#efe0bf]'
                  }`}
                >
                  {t.icon}
                  {t.label}
                  {t.id === 'quests' && readyQuestCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-[#e3423d] px-1.5 text-[10px] text-white tabular-nums">
                      {readyQuestCount}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1 text-xs font-bold text-[#6e4614] tabular-nums sm:flex">
              <Coins className="h-3.5 w-3.5 text-[#d99b1e]" />
              {hud.coins}g
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415] hover:bg-[#e5d0a7]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {/* ---- INVENTORY TAB ---- */}
          {tab === 'inventory' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {(['all', 'resource', 'food', 'seeds', 'tool', 'weapon', 'armor', 'material', 'potion', 'misc'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`rounded px-2 py-1 text-[11px] font-semibold capitalize transition-colors ${
                        catFilter === cat
                          ? 'bg-[#6b4829] text-[#fff4d6]'
                          : 'bg-[#e6d2aa] text-[#4a311f] hover:bg-[#d9c091]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => engine?.sortInventory()}
                  className="wood-button rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                >
                  Sort
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {hud.inventory.map((slot, idx) => {
                  const dimmed = slot && catFilter !== 'all' && ITEMS[slot.item].category !== catFilter;
                  const isSel = selectedIdx === idx;
                  const isMov = movingIdx === idx;
                  const isHotbar = idx < 7;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSlotClick(idx)}
                      onDoubleClick={() => slot && engine?.useSlot(idx)}
                      className={`relative flex aspect-square items-center justify-center rounded-lg border-2 transition-transform active:scale-95 ${
                        isMov
                          ? 'border-[#3a7fd9] bg-[#dcebff] ring-2 ring-[#6fa8f5]'
                          : isSel
                            ? 'border-[#b57a1c] bg-[#fff6d6] ring-2 ring-[#f0c05a]'
                            : isHotbar
                              ? 'border-[#6d4c2a]/55 bg-[#ebd7b0]'
                              : 'border-[#5a3b24]/30 bg-[#e2cba0]'
                      } ${dimmed ? 'opacity-30' : ''}`}
                    >
                      {isHotbar && (
                        <span className="font-pixel pointer-events-none absolute top-0.5 left-1 text-[8px] text-[#6d4c2a]/70">
                          {idx + 1}
                        </span>
                      )}
                      {slot && (
                        <>
                          <ItemIcon atlas={atlas} item={slot.item} size={28} />
                          {slot.count > 1 && (
                            <span className="font-pixel pointer-events-none absolute right-1 bottom-0.5 text-[10px] leading-none text-[#2c1a0f] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] tabular-nums">
                              {slot.count}
                            </span>
                          )}
                          {slot.durability !== undefined && ITEMS[slot.item].maxDurability && ITEMS[slot.item].maxDurability! < 500 && (
                            <div className="pointer-events-none absolute inset-x-1 bottom-0.5 h-1 rounded-full bg-black/40">
                              <div
                                className="h-full rounded-full bg-[#5bd464]"
                                style={{
                                  width: `${Math.max(0, Math.min(100, (slot.durability / ITEMS[slot.item].maxDurability!) * 100))}%`,
                                }}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Item Inspector + Actions */}
              <div className="flex flex-col gap-2 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3">
                {activeSlot && activeDef ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ItemIcon atlas={atlas} item={activeSlot.item} size={36} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#342115]">
                            <span>{activeDef.name}</span>
                            <span
                              className="text-[11px] font-semibold capitalize"
                              style={{ color: getRarityColor(activeDef.rarity) }}
                            >
                              · {activeDef.rarity}
                            </span>
                            <span className="text-xs font-medium text-[#6e4c30] tabular-nums">
                              ×{activeSlot.count}
                            </span>
                          </div>
                          <div className="text-xs text-[#5e4129]">{activeDef.description}</div>
                          <div className="mt-0.5 text-[11px] font-medium text-[#7a5738] tabular-nums">
                            {activeDef.usage} · Sell: {activeDef.sellPrice}g each
                            {activeSlot.durability !== undefined && activeDef.maxDurability && activeDef.maxDurability < 500
                              ? ` · Durability: ${activeSlot.durability}/${activeDef.maxDurability}`
                              : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 border-t border-[#4a311f]/15 pt-2">
                      {(activeDef.category === 'food' ||
                        activeDef.category === 'potion' ||
                        activeDef.category === 'seeds' ||
                        activeDef.toolKind ||
                        activeDef.placesObject ||
                        activeDef.placesTile !== undefined ||
                        activeSlot.item === 'fertilizer') && (
                        <button
                          type="button"
                          onClick={() => selectedIdx !== null && engine?.useSlot(selectedIdx)}
                          className="leaf-button rounded px-3 py-1.5 text-xs font-bold whitespace-nowrap"
                        >
                          {activeDef.toolKind
                            ? 'Equip'
                            : activeDef.category === 'food' || activeDef.category === 'potion'
                              ? 'Use'
                              : activeDef.category === 'seeds'
                                ? 'Plant'
                                : 'Place'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedIdx === null) return;
                          setMovingIdx(movingIdx === selectedIdx ? null : selectedIdx);
                        }}
                        className="wood-button flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        {movingIdx === selectedIdx ? 'Pick Target' : 'Move / Merge'}
                      </button>
                      {activeSlot.count >= 2 && (
                        <button
                          type="button"
                          onClick={() => selectedIdx !== null && engine?.splitSlot(selectedIdx)}
                          className="wood-button flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                        >
                          <Split className="h-3.5 w-3.5" />
                          Split
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedIdx === null) return;
                          engine?.dropSlot(selectedIdx);
                          setSelectedIdx(null);
                        }}
                        className="flex items-center gap-1 rounded border border-[#963029]/40 bg-[#fae1de] px-2.5 py-1.5 text-xs font-semibold text-[#8a2620] hover:bg-[#f5cac5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Drop
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#6e4c30]">
                    Tap a slot to inspect, move/merge, split, drop, equip, or use. Top row (1–7) is your hotbar.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---- CRAFTING TAB ---- */}
          {tab === 'crafting' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {STATION_LABELS.map((st) => {
                  const nearby = hud.nearbyStations.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStationTab(st.id);
                        engine?.setActiveCraftingStation(st.id);
                      }}
                      className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                        stationTab === st.id
                          ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                          : nearby
                            ? 'border-[#5a3b24]/40 bg-[#faf0d8] text-[#342115] hover:bg-[#efe0bf]'
                            : 'border-[#5a3b24]/20 bg-[#e0cca5] text-[#7a5b3e]'
                      }`}
                    >
                      {st.label}
                      {!nearby && st.id !== 'hand' && <span className="text-[10px] opacity-75">(far)</span>}
                    </button>
                  );
                })}
              </div>
              {!hud.nearbyStations.includes(stationTab) && stationTab !== 'hand' && (
                <div className="flex items-center gap-2 rounded-lg border border-[#b8423c]/40 bg-[#fde8e6] px-3 py-1.5 text-xs font-semibold text-[#8c231c]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Stand closer to a {stationTab} to craft these recipes.</span>
                </div>
              )}

              <div className="flex flex-wrap gap-1">
                {CRAFT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCraftCat(cat)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                      craftCat === cat
                        ? 'bg-[#6b4829] text-[#fff4d6]'
                        : 'bg-[#e6d2aa] text-[#4a311f] hover:bg-[#d9c091]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(() => {
                  const filtered = RECIPES.filter(
                    (r) => r.station === stationTab && (craftCat === 'All' || r.category === craftCat)
                  );
                  if (filtered.length === 0) {
                    return (
                      <div className="col-span-full rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] p-3 text-center text-xs text-[#6e4c30]">
                        No {craftCat} recipes at this station. Try switching station or category above.
                      </div>
                    );
                  }
                  return filtered.map((recipe) => {
                  const stationOk = hud.nearbyStations.includes(recipe.station);
                  const skillOk =
                    !recipe.unlockSkill ||
                    hud.skills[recipe.unlockSkill.skill].level >= recipe.unlockSkill.level;
                  const matOk = recipe.ingredients.every((ing) => countOf(ing.item) >= ing.count);
                  const canCraft = stationOk && skillOk && matOk;
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      disabled={!canCraft}
                      onClick={() => engine?.craftRecipe(recipe.id)}
                      className={`flex flex-col gap-1.5 rounded-lg border-2 p-2.5 text-left transition-colors ${
                        canCraft
                          ? 'border-[#3b6e35] bg-[#eef7e6] hover:bg-[#e1f2d5]'
                          : 'cursor-not-allowed border-[#4a311f]/20 bg-[#e6d5b2]/70 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ItemIcon atlas={atlas} item={recipe.result} size={28} />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#2f1d11]">{recipe.label}</div>
                            <div className="text-[10px] font-medium text-[#6e4c30]">{recipe.category}</div>
                          </div>
                        </div>
                        {!skillOk && recipe.unlockSkill && (
                          <span className="shrink-0 text-[10px] font-bold text-[#a33329]">
                            {recipe.unlockSkill.skill} Lv.{recipe.unlockSkill.level}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-semibold tabular-nums">
                        {recipe.ingredients.map((ing) => {
                          const have = countOf(ing.item);
                          return (
                            <span key={ing.item} className={have >= ing.count ? 'text-[#2c6628]' : 'text-[#a33329]'}>
                              {ITEMS[ing.item].name} {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </button>
                  );
                });
                })()}
              </div>
            </div>
          )}

          {/* ---- STATUS & EQUIPMENT TAB ---- */}
          {tab === 'status' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs font-bold tabular-nums">
                <StatBox label="Health" value={`${hud.hp}/${hud.maxHp}`} color="#d94545" pct={(hud.hp / hud.maxHp) * 100} />
                <StatBox label="Stamina" value={`${hud.stamina}/${hud.maxStamina}`} color="#4da842" pct={(hud.stamina / hud.maxStamina) * 100} />
                <StatBox label="Hunger" value={`${hud.hunger}/${hud.maxHunger}`} color="#d9892b" pct={(hud.hunger / hud.maxHunger) * 100} />
                <StatBox label="Thirst" value={`${hud.thirst}/${hud.maxThirst}`} color="#3a8fd9" pct={(hud.thirst / hud.maxThirst) * 100} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="text-[10px] font-semibold text-[#755336]">Defense</div>
                  <div className="font-pixel text-sm text-[#2c6628] tabular-nums">{hud.defense}%</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="text-[10px] font-semibold text-[#755336]">Game Stage</div>
                  <div className="font-pixel text-sm capitalize text-[#8a5d10]">{hud.stage}</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="text-[10px] font-semibold text-[#755336]">Nights Survived</div>
                  <div className="font-pixel text-sm text-[#3a2415] tabular-nums">{hud.journal.nightsSurvived}</div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold text-[#4a311f]">Equipped Gear (tap to unequip)</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {EQUIP_LABELS.map(({ key, label }) => {
                    const eq = hud.equipment[key];
                    const def = eq ? ITEMS[eq.item] : null;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => eq && engine?.unequip(key)}
                        className="flex items-center gap-2 rounded-lg border border-[#4a311f]/30 bg-[#faf0d8] p-2 text-left hover:bg-[#efe0bf]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#4a311f]/25 bg-[#e5d0a7]">
                          {eq ? <ItemIcon atlas={atlas} item={eq.item} size={26} /> : null}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold text-[#755336]">{label}</div>
                          <div className="truncate text-xs font-bold text-[#342115]">
                            {def ? def.name : 'Empty'}
                          </div>
                          {key === 'watering_can' && eq && (
                            <div className="text-[10px] text-[#2c72b0] tabular-nums">
                              Water: {hud.waterCanCharges}/{hud.maxWaterCanCharges}
                            </div>
                          )}
                          {key !== 'watering_can' && eq?.durability !== undefined && def?.maxDurability && (
                            <div className="text-[10px] text-[#5e4129] tabular-nums">
                              Dur: {eq.durability}/{def.maxDurability}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold text-[#4a311f]">Skills</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(Object.keys(SKILL_META) as SkillId[]).map((sid) => {
                    const meta = SKILL_META[sid];
                    const st = hud.skills[sid];
                    const req = xpForLevel(st.level);
                    return (
                      <div key={sid} className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#342115]">
                          <span>{meta.label}</span>
                          <span className="tabular-nums">Lv.{st.level}</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#4a311f]/20">
                          <div
                            className="h-full transition-[width]"
                            style={{ width: `${Math.min(100, (st.xp / req) * 100)}%`, backgroundColor: meta.color }}
                          />
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-[#6e4c30] tabular-nums">
                          <span>{meta.bonus}</span>
                          <span>
                            {st.xp}/{req} XP
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ---- QUESTS & ACHIEVEMENTS TAB ---- */}
          {tab === 'quests' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuestSubTab('quests')}
                  className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold ${
                    questSubTab === 'quests'
                      ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                      : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
                  }`}
                >
                  <ScrollText className="h-3.5 w-3.5" />
                  Quests ({QUESTS.filter((q) => hud.quests[q.id]?.claimed).length}/{QUESTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQuestSubTab('achievements')}
                  className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold ${
                    questSubTab === 'achievements'
                      ? 'border-[#2f1c10] bg-[#b57a1c] text-white'
                      : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Achievements ({ACHIEVEMENTS.filter((a) => hud.achievements[a.id]?.unlocked).length}/{ACHIEVEMENTS.length})
                </button>
              </div>

              {questSubTab === 'quests' ? (
                <div className="flex flex-col gap-3">
                  {(['early', 'mid', 'late'] as const).map((stage) => {
                    const list = QUESTS.filter((q) => q.stage === stage);
                    if (list.length === 0) return null;
                    const label = stage === 'early' ? 'Early Game' : stage === 'mid' ? 'Mid Game' : 'Late Game';
                    return (
                      <div key={stage} className="flex flex-col gap-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e4c30]">
                          {label}
                        </div>
                        {list.map((q) => {
                          const st = hud.quests[q.id] ?? { progress: 0, claimed: false };
                          const done = st.progress >= q.targetCount;
                          return (
                            <div
                              key={q.id}
                              className={`flex items-center justify-between gap-3 rounded-lg border-2 p-2.5 ${
                                st.claimed
                                  ? 'border-[#4a311f]/15 bg-[#e6d5b2]/55 opacity-65'
                                  : done
                                    ? 'border-[#3d7a36] bg-[#ebf7e4]'
                                    : 'border-[#4a311f]/25 bg-[#faf0d8]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-bold text-[#342115]">{q.title}</div>
                                <div className="text-xs text-[#61432a]">{q.description}</div>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5b3d26] tabular-nums">
                                  <span>
                                    Progress: {st.progress}/{q.targetCount}
                                  </span>
                                  <span>· {q.rewardCoins}g</span>
                                  {q.rewardItems.map((r) => (
                                    <span key={r.item}>
                                      + {r.count}× {ITEMS[r.item].name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              {st.claimed ? (
                                <span className="shrink-0 text-xs font-bold text-[#3a7034]">Done</span>
                              ) : done ? (
                                <button
                                  type="button"
                                  onClick={() => engine?.claimQuest(q.id)}
                                  className="leaf-button shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                                >
                                  Claim
                                </button>
                              ) : (
                                <span className="shrink-0 text-xs font-semibold text-[#755336] tabular-nums">
                                  {Math.round((st.progress / q.targetCount) * 100)}%
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = Boolean(hud.achievements[ach.id]?.unlocked);
                    return (
                      <div
                        key={ach.id}
                        className={`flex flex-col gap-1 rounded-lg border-2 p-2.5 ${
                          unlocked
                            ? 'border-[#b57a1c] bg-[#fff4d1]'
                            : 'border-[#4a311f]/20 bg-[#e6d5b2]/70 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#342115]">{ach.title}</span>
                          {unlocked && (
                            <span className="rounded bg-[#b57a1c] px-1.5 py-0.5 text-[9px] font-bold text-white">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#5e4129]">{ach.description}</div>
                        <div className="text-[10px] font-semibold text-[#7a5738] tabular-nums">
                          Reward: +{ach.rewardCoins}g
                          {ach.rewardMaxHp ? ` · +${ach.rewardMaxHp} Max HP` : ''}
                          {ach.rewardItems.map((r) => ` · ${r.count}× ${ITEMS[r.item].name}`).join('')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ---- FULL MAP TAB ---- */}
          {tab === 'map' && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex flex-col items-center gap-2 sm:flex-1">
                <div className="overflow-hidden rounded-lg border-4 border-[#4a311f] bg-[#245e8e] shadow-md">
                  <canvas
                    ref={fullMapRef}
                    width={432}
                    height={432}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                      const tx = Math.max(0, Math.min(hud.worldWidth - 1, Math.floor(nx * hud.worldWidth)));
                      const ty = Math.max(0, Math.min(hud.worldHeight - 1, Math.floor(ny * hud.worldHeight)));
                      setPinDraft({ tx, ty });
                      if (!pinLabel) setPinLabel('Pin');
                    }}
                    className="pixel-canvas block h-68 w-68 cursor-crosshair sm:h-96 sm:w-96"
                  />
                </div>
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#4a311f] tabular-nums">
                  <span>Pos: ({hud.tileX}, {hud.tileY})</span>
                  <span className="capitalize">Biome: {hud.biome}</span>
                  <span>{hud.season} · Day {hud.day}</span>
                </div>
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] font-medium text-[#6e4c30]">
                  <span>Tap map to place pin</span>
                  <span>· Yellow: You</span>
                  <span>· Orange: Camp/House</span>
                  <span>· Pink: Your Kingdom</span>
                  <span>· Grey: Walls/Tower</span>
                  <span>· Cyan: Shrine</span>
                  <span>· Gold: Treasure</span>
                </div>
                <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] px-2.5 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#5e4129]">Detail:</span>
                  {(['low', 'medium', 'high'] as MapDetailLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => engine?.setMapSettings({ detail: lvl })}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold capitalize ${
                        hud.mapSettings.detail === lvl
                          ? 'bg-[#4f8c46] text-white'
                          : 'border border-[#4a311f]/25 bg-white text-[#4a311f]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                  <span className="mx-1 text-[#4a311f]/30">|</span>
                  <button
                    type="button"
                    onClick={() => engine?.setMapSettings({ showVillages: !hud.mapSettings.showVillages })}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      hud.mapSettings.showVillages
                        ? 'bg-[#3b6f9c] text-white'
                        : 'border border-[#4a311f]/25 bg-white text-[#4a311f]'
                    }`}
                  >
                    Villages
                  </button>
                  <button
                    type="button"
                    onClick={() => engine?.setMapSettings({ showPlayer: !hud.mapSettings.showPlayer })}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      hud.mapSettings.showPlayer
                        ? 'bg-[#c48d1f] text-white'
                        : 'border border-[#4a311f]/25 bg-white text-[#4a311f]'
                    }`}
                  >
                    Player
                  </button>
                  <button
                    type="button"
                    onClick={() => engine?.setMapSettings({ showDiscovered: !hud.mapSettings.showDiscovered })}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      hud.mapSettings.showDiscovered
                        ? 'bg-[#5c4870] text-white'
                        : 'border border-[#4a311f]/25 bg-white text-[#4a311f]'
                    }`}
                  >
                    Fog
                  </button>
                </div>
              </div>

              {/* Custom Map Markers Panel */}
              <div className="flex w-full flex-col gap-2.5 sm:w-56">
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#342115]">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#c73c36]" />
                      Add Marker
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPinDraft({ tx: hud.tileX, ty: hud.tileY });
                        if (!pinLabel) setPinLabel('Camp');
                      }}
                      className="rounded bg-[#e6d2aa] px-1.5 py-0.5 text-[10px] font-semibold text-[#4a311f] hover:bg-[#d9c091]"
                    >
                      Use My Spot
                    </button>
                  </div>

                  {pinDraft ? (
                    <div className="flex flex-col gap-2">
                      <div className="text-[11px] font-medium text-[#6e4c30] tabular-nums">
                        Tile ({pinDraft.tx}, {pinDraft.ty})
                      </div>
                      <input
                        type="text"
                        maxLength={14}
                        value={pinLabel}
                        onChange={(e) => setPinLabel(e.target.value)}
                        placeholder="Marker name..."
                        className="w-full rounded border border-[#4a311f]/30 bg-white/90 px-2 py-1 text-xs font-semibold text-[#342115] outline-none focus:border-[#4f8c46]"
                      />
                      <div className="flex items-center gap-1.5">
                        {PIN_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setPinColor(c)}
                            className={`h-5 w-5 rounded-full border-2 ${
                              pinColor === c ? 'scale-110 border-[#2b1a0e]' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`Color ${c}`}
                          />
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            engine?.addMarker(pinDraft.tx, pinDraft.ty, pinLabel.trim() || 'Pin', pinColor);
                            setPinDraft(null);
                            setPinLabel('');
                          }}
                          className="leaf-button flex-1 rounded px-2.5 py-1.5 text-xs font-bold"
                        >
                          Save Pin
                        </button>
                        <button
                          type="button"
                          onClick={() => setPinDraft(null)}
                          className="wood-button rounded px-2 py-1.5 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#6e4c30]">
                      Tap anywhere on the map or click &ldquo;Use My Spot&rdquo; to save a custom marker.
                    </div>
                  )}
                </div>

                <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5">
                  <div className="text-xs font-bold text-[#342115]">
                    Saved Markers ({hud.markers.length})
                  </div>
                  {hud.markers.length === 0 ? (
                    <div className="text-[11px] text-[#7a5b3e]">No pins yet.</div>
                  ) : (
                    hud.markers.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#4a311f]/20 bg-[#efe0bf] px-2 py-1 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#2b1a0e]/40"
                            style={{ backgroundColor: m.color }}
                          />
                          <div className="min-w-0">
                            <div className="truncate font-bold text-[#342115]">{m.label}</div>
                            <div className="text-[10px] text-[#6e4c30] tabular-nums">
                              ({m.tx}, {m.ty})
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => engine?.removeMarker(m.id)}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#f5cac5] text-[#8a2620] hover:bg-[#ebaba3]"
                          aria-label={`Remove marker ${m.label}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---- JOURNAL TAB ---- */}
          {tab === 'journal' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center">
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.fishCaught}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Fish Caught</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.totalHarvested}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Harvested</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.totalCrafted}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Crafted</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.totalSlain}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Monsters Slain</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.nightsSurvived}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Nights Survived</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.divesCompleted}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Deep Dives</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.bossesDefeated}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Bosses Slain</div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
                  <div className="font-pixel text-base text-[#342115] tabular-nums">{hud.journal.stalkerSurvived}</div>
                  <div className="text-[11px] font-semibold text-[#6e4c30]">Stalker Survived</div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">
                  Biomes Visited ({hud.journal.biomes.length}/8)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['meadow', 'forest', 'river', 'lake', 'mountain', 'cave', 'ruins', 'secret'] as const).map((b) => {
                    const seen = hud.journal.biomes.includes(b);
                    return (
                      <span
                        key={b}
                        className={`rounded border px-2 py-1 text-xs font-semibold capitalize ${
                          seen ? 'border-[#3b6e35] bg-[#e3f4db] text-[#2a5425]' : 'border-[#4a311f]/20 bg-[#e6d5b2] text-[#8a6d50]'
                        }`}
                      >
                        {seen ? b : '???'}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">
                  Crops Grown ({hud.journal.crops.length}/{Object.keys(CROPS).length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CROPS) as CropId[]).map((cid) => {
                    const seen = hud.journal.crops.includes(cid);
                    return (
                      <span
                        key={cid}
                        className={`rounded border px-2 py-1 text-xs font-semibold ${
                          seen ? 'border-[#3b6e35] bg-[#e3f4db] text-[#2a5425]' : 'border-[#4a311f]/20 bg-[#e6d5b2] text-[#8a6d50]'
                        }`}
                      >
                        {seen ? CROPS[cid].name : '???'}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">
                  Monsters Discovered ({hud.journal.monsters.length}/{Object.keys(MONSTER_DEFS).length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(MONSTER_DEFS) as MonsterKind[]).map((mk) => {
                    const seen = hud.journal.monsters.includes(mk);
                    return (
                      <span
                        key={mk}
                        className={`rounded border px-2 py-1 text-xs font-semibold ${
                          seen ? 'border-[#8a3029] bg-[#f7e1de] text-[#6e211c]' : 'border-[#4a311f]/20 bg-[#e6d5b2] text-[#8a6d50]'
                        }`}
                      >
                        {seen ? MONSTER_DEFS[mk].name : '???'}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ---- NPC MERCHANT / AUTONOMOUS VILLAGER SHOP & VILLAGE ECONOMY TAB ---- */}
          {tab === 'shop' && (
            <div className="flex flex-col gap-3">
              {hud.npcDialogue && (
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3 text-xs font-medium text-[#3b2516]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{hud.npcDialogue.name}</span>
                    {hud.activeVillager && (
                      <span className="text-[10px] font-bold text-[#3a7034] tabular-nums">
                        Trust {hud.activeVillager.trust}%
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5">&ldquo;{hud.npcDialogue.text}&rdquo;</div>
                </div>
              )}

              {/* Live Autonomous Village Economy & Building Status */}
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#efe0bf]/80 p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#342115]">
                  <span>
                    Elaria Village · Lv.{hud.villageSummary.level} ({hud.villageSummary.buildingsComplete}/{hud.villageSummary.buildingsTotal} built)
                  </span>
                  <span className="text-[10px] text-[#6e4c30] tabular-nums">
                    {hud.villageSummary.villagerCount} Villagers · {hud.villageSummary.gold}g
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-semibold text-[#5b3d26] tabular-nums">
                  <span>Wood {hud.villageSummary.wood}</span>
                  <span>Stone {hud.villageSummary.stone}</span>
                  <span>Planks {hud.villageSummary.planks}</span>
                  <span>Food {hud.villageSummary.food}</span>
                  <span>Iron {hud.villageSummary.iron}</span>
                </div>
                {hud.villageSummary.activeBuilds.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-1">
                    {hud.villageSummary.activeBuilds.map((ab, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-[10px]">
                        <span className="font-semibold text-[#4a311f]">
                          Building: {VILLAGE_BUILDING_DEFS[ab.type]?.label ?? ab.type} (Stage {ab.stage}/4)
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#4a311f]/20">
                          <div className="h-full bg-[#c98b2e]" style={{ width: `${ab.progress}%` }} />
                        </div>
                        <span className="tabular-nums text-[#6e4c30]">{ab.progress}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Buy Panel (Dynamic Villager Stock OR Classic Rowan) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#4a311f]">
                  <span>{hud.activeVillager ? `${hud.activeVillager.name}'s Stock (Dynamic Prices)` : 'Buy Supplies & Seeds'}</span>
                  <span className="tabular-nums text-[#8a5d10]">Your Gold: {hud.coins}g</span>
                </div>
                {hud.villageSummary.tradeBanned && hud.activeVillager && (
                  <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#b8423c]/50 bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Trading banned (Reputation {hud.villageSummary.reputation}). Donate materials or give gifts to rebuild trust!</span>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {hud.activeVillager
                    ? hud.activeVillager.shopStock.map((entry) => {
                        const def = ITEMS[entry.item];
                        const { price, trend } = getDynamicPrice(entry, {
                          level: hud.villageSummary.level,
                          reputation: hud.villageSummary.reputation,
                        } as never);
                        const afford = !hud.villageSummary.tradeBanned && hud.coins >= price && entry.count > 0;
                        return (
                          <button
                            key={entry.item}
                            type="button"
                            disabled={!afford}
                            onClick={() => engine?.buyFromVillager(entry.item)}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              afford
                                ? 'border-[#3b6e35]/50 bg-[#faf0d8] hover:bg-[#e8f5de]'
                                : 'cursor-not-allowed border-[#4a311f]/20 bg-[#e6d5b2]/65 opacity-60'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <ItemIcon atlas={atlas} item={entry.item} size={24} />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-[#342115]">{def.name}</div>
                                <div className="truncate text-[10px] text-[#6e4c30] tabular-nums">
                                  Stock: {entry.count}
                                  {trend === 'high' ? ' · ↑ Scarce' : trend === 'low' ? ' · ↓ Abundant' : ''}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 font-pixel text-[11px] tabular-nums ${
                                trend === 'high' ? 'text-[#a33329]' : trend === 'low' ? 'text-[#2c6628]' : 'text-[#8a5d10]'
                              }`}
                            >
                              {price}g
                            </span>
                          </button>
                        );
                      })
                    : NPC_SHOP_ITEMS.map((itemId) => {
                        const def = ITEMS[itemId];
                        const price = def.buyPrice ?? def.sellPrice * 2;
                        const afford = hud.coins >= price;
                        return (
                          <button
                            key={itemId}
                            type="button"
                            disabled={!afford}
                            onClick={() => engine?.buyShopItem(itemId)}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              afford
                                ? 'border-[#3b6e35]/50 bg-[#faf0d8] hover:bg-[#e8f5de]'
                                : 'cursor-not-allowed border-[#4a311f]/20 bg-[#e6d5b2]/65 opacity-60'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <ItemIcon atlas={atlas} item={itemId} size={24} />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-[#342115]">{def.name}</div>
                                <div className="truncate text-[10px] text-[#6e4c30]">{def.usage}</div>
                              </div>
                            </div>
                            <span className="shrink-0 font-pixel text-[11px] text-[#8a5d10] tabular-nums">
                              {price}g
                            </span>
                          </button>
                        );
                      })}
                </div>
              </div>

              {/* Donate Materials to Accelerate Village Construction */}
              <div className="border-t border-[#4a311f]/20 pt-3">
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">
                  Donate Materials to Village (speeds up building &amp; earns gold)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DONATABLE_ITEMS.map((itemId) => {
                    const have = countOf(itemId);
                    return (
                      <button
                        key={itemId}
                        type="button"
                        disabled={have <= 0}
                        onClick={() => engine?.donateMaterialToVillage(itemId, 2)}
                        className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                          have > 0
                            ? 'border-[#3b6e35]/50 bg-[#e8f5de] text-[#2a5425] hover:bg-[#d6ecc5]'
                            : 'cursor-not-allowed border-[#4a311f]/20 bg-[#e6d5b2]/60 text-[#8a6d50] opacity-60'
                        }`}
                      >
                        <ItemIcon atlas={atlas} item={itemId} size={16} />
                        <span>
                          {ITEMS[itemId].name} ({have})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#4a311f]/20 pt-3">
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">Sell From Satchel (tap slot to sell stack)</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {hud.inventory.map((slot, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={!slot}
                      onClick={() => slot && engine?.sellSlot(idx)}
                      className={`relative flex aspect-square items-center justify-center rounded-lg border-2 ${
                        slot
                          ? 'border-[#8a5d10]/50 bg-[#fff3cf] hover:bg-[#ffe8a6]'
                          : 'border-[#5a3b24]/20 bg-[#e2cba0]/50'
                      }`}
                    >
                      {slot && (
                        <>
                          <ItemIcon atlas={atlas} item={slot.item} size={24} />
                          <span className="font-pixel absolute right-0.5 bottom-0 text-[9px] text-[#6e4614] tabular-nums">
                            {ITEMS[slot.item].sellPrice * slot.count}g
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---- VILLAGE, GUARDIAN, SOCIAL & FAMILY TAB ---- */}
          {tab === 'village' && (
            <div className="flex flex-col gap-3">
              {/* Village Summary & Reputation */}
              <div className="rounded-lg border border-[#4a311f]/30 bg-[#faf0d8] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-pixel text-xs text-[#3a2415]">
                    Elaria Village · Lv.{hud.villageSummary.level}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className={hud.villageSummary.reputation < 0 ? 'text-[#a33329]' : 'text-[#2c6628]'}>
                      Rep: {hud.villageSummary.reputation}
                    </span>
                    <span className="text-[#5b3d26]">Guards: {hud.villageSummary.guardCount}</span>
                    <span className="text-[#26736e]">Sentinels: {hud.villageSummary.guardianCount}</span>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-[#5b3d26] tabular-nums">
                  <span>Wood {hud.villageSummary.wood}</span>
                  <span>Stone {hud.villageSummary.stone}</span>
                  <span>Planks {hud.villageSummary.planks}</span>
                  <span>Food {hud.villageSummary.food}</span>
                  <span>Iron {hud.villageSummary.iron}</span>
                  <span>Crystal {hud.villageSummary.crystal}</span>
                  <span>Gold {hud.villageSummary.gold}g</span>
                </div>
                {hud.villageSummary.raidWarning && !hud.villageSummary.raidActive && (
                  <div className="mt-2 rounded border border-[#c98b2e]/60 bg-[#fff3cf] px-2.5 py-1 text-[11px] font-bold text-[#8a5d10]">
                    Warning: Monsters are stirring — a Village Raid approaches soon!
                  </div>
                )}
                {hud.villageSummary.raidActive && (
                  <div className="mt-2 rounded border border-[#b8423c]/60 bg-[#fde8e6] px-2.5 py-1 text-[11px] font-bold text-[#8c231c]">
                    Village Raid in progress! Defend buildings and villagers!
                  </div>
                )}
              </div>

              {/* Family & Free Relationship Card */}
              <div className="rounded-lg border border-[#a84a68]/35 bg-[#fff5f7] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#6e243d]">
                  <span className="flex items-center gap-1.5">
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    Home &amp; Family ({hud.playerHouseCount} House{hud.playerHouseCount === 1 ? '' : 's'})
                  </span>
                  <span className="text-[10px] text-[#8a3a54] tabular-nums">
                    Family Progress {hud.family.familyProgress}%
                  </span>
                </div>
                {((hud.family.spouseIds?.length ?? 0) > 0 || hud.family.spouseId) ? (
                  <div className="mt-2 flex flex-col gap-2 text-xs">
                    <div className="flex flex-col gap-1.5">
                      {(hud.family.spouseIds && hud.family.spouseIds.length > 0
                        ? hud.family.spouseIds
                        : hud.family.spouseId
                          ? [hud.family.spouseId]
                          : []
                      ).map((spId) => {
                        const spouse = hud.villagersList.find((v) => v.id === spId);
                        if (!spouse) return null;
                        return (
                          <div key={spId} className="flex flex-col gap-1.5 rounded border border-[#a84a68]/25 bg-white/85 px-2.5 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[11px] font-bold text-[#3a2415]">
                                ♥ {spouse.name}{' '}
                                <span className="font-normal text-[#6e4c30]">
                                  · Aff {spouse.affection ?? spouse.trust}
                                  {(spouse.jealousy ?? 0) > 0 ? ` · Jealousy ${spouse.jealousy}` : ''}
                                  {' · '}
                                  {spouse.livesAtPlayerHome !== false ? 'Lives at Home' : 'Village Home'}
                                </span>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => engine?.toggleSpouseHome(spouse.id)}
                                  className="rounded border border-[#4a311f]/25 bg-[#faf0d8] px-2 py-0.5 text-[10px] font-bold text-[#3a2415]"
                                >
                                  {spouse.livesAtPlayerHome !== false ? 'Stay Village' : 'Move Home'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => engine?.talkToVillager(spouse.id)}
                                  className="rounded border border-[#a84a68]/40 bg-white px-2 py-0.5 text-[10px] font-bold text-[#6e243d]"
                                >
                                  Chat
                                </button>
                              </div>
                            </div>
                            {spouse.spouseActivity && (
                              <div className="text-[10px] italic text-[#7a4b5d]">
                                Activity: {spouse.spouseActivity}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => engine?.askSpouseToCook(spouse.id)}
                                className="rounded bg-[#fff3cf] px-2 py-0.5 text-[10px] font-bold text-[#8a5d10]"
                              >
                                Cook
                              </button>
                              <button
                                type="button"
                                onClick={() => engine?.askSpouseToFarm(spouse.id)}
                                className="rounded bg-[#e8f5de] px-2 py-0.5 text-[10px] font-bold text-[#2c6628]"
                              >
                                Farm
                              </button>
                              <button
                                type="button"
                                onClick={() => engine?.eatTogetherWithSpouse(spouse.id)}
                                className="rounded bg-[#fde8e6] px-2 py-0.5 text-[10px] font-bold text-[#8c231c]"
                              >
                                Eat
                              </button>
                              <button
                                type="button"
                                onClick={() => engine?.spendTimeWithSpouse(spouse.id)}
                                className="rounded bg-[#e3f2fd] px-2 py-0.5 text-[10px] font-bold text-[#1565c0]"
                              >
                                Spend Time
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {hud.family.children.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        {hud.family.children.map((c) => (
                          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#a84a68]/25 bg-white/80 px-2.5 py-1.5">
                            <div className="text-[11px] font-bold text-[#3a2415]">
                              {c.name}{' '}
                              <span className="capitalize text-[#6e4c30]">
                                ({c.stage}, {c.ageDays}d · Bond {c.bond}
                                {c.parentNames ? ` · Parents: ${c.parentNames.join(' & ')}` : ''})
                              </span>
                            </div>
                            <div className="flex gap-1">
                              <button type="button" onClick={() => engine?.interactWithChild(c.id, 'talk')} className="rounded bg-[#e8f5de] px-2 py-0.5 text-[10px] font-bold text-[#2c6628]">Talk</button>
                              <button type="button" onClick={() => engine?.interactWithChild(c.id, 'play')} className="rounded bg-[#e3f2fd] px-2 py-0.5 text-[10px] font-bold text-[#1565c0]">Play</button>
                              <button type="button" onClick={() => engine?.interactWithChild(c.id, 'feed')} className="rounded bg-[#fff3cf] px-2 py-0.5 text-[10px] font-bold text-[#8a5d10]">Feed</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-[#6e4c30]">
                    Build a house with a Bed, reach 55+ Trust with any villager(s), and propose with a Starlight Ring.
                  </p>
                )}
              </div>

              {/* Hero Title & Monument Banner */}
              <div className="rounded-lg border border-[#c48d1f]/45 bg-[#fff8e1] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#6b4809]">
                    <Trophy className="h-3.5 w-3.5 text-[#c48d1f]" />
                    <span>Title: {hud.civilization.heroTitle ?? 'Traveler'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                    <span className="text-[#7a5738]">
                      Contribution: {hud.civilization.contributionScore ?? 0}
                    </span>
                    {hud.civilization.hasPlayerMonument && (
                      <span className="rounded bg-[#f0d068] px-1.5 py-0.5 text-[10px] font-bold text-[#4a311f]">
                        Hero Monument
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-1 text-[10px] text-[#6e4c30]">
                  Earn contribution by repairing village buildings, donating to the Guardian, investing in your settlement, and upgrading your realm.
                  {!hud.civilization.hasPlayerMonument ? ' Reach 150 Contribution to erect your Hero Monument.' : ''}
                </div>
              </div>

              {/* Player Settlement & Kingdom Governance */}
              {(() => {
                const k = hud.civilization.playerKingdom;
                const stageIdx = k ? KINGDOM_STAGE_ORDER.indexOf(k.stage) : 0;
                const nextStage =
                  k && stageIdx >= 0 && stageIdx < KINGDOM_STAGE_ORDER.length - 1
                    ? KINGDOM_STAGE_ORDER[stageIdx + 1]
                    : null;
                const nextReq = nextStage ? KINGDOM_STAGE_REQUIREMENTS[nextStage] : null;
                const policyOptions: {
                  key: keyof GovernancePolicies;
                  label: string;
                  choices: { value: GovernancePolicies[keyof GovernancePolicies]; text: string }[];
                }[] = [
                  {
                    key: 'taxRate',
                    label: 'Tax Rate',
                    choices: [
                      { value: 'low', text: 'Low' },
                      { value: 'normal', text: 'Normal' },
                      { value: 'high', text: 'High' },
                    ],
                  },
                  {
                    key: 'foodDist',
                    label: 'Food Dist.',
                    choices: [
                      { value: 'ration', text: 'Ration' },
                      { value: 'balanced', text: 'Balanced' },
                      { value: 'generous', text: 'Generous' },
                    ],
                  },
                  {
                    key: 'buildPriority',
                    label: 'Build Focus',
                    choices: [
                      { value: 'balanced', text: 'Balanced' },
                      { value: 'housing', text: 'Housing' },
                      { value: 'defense', text: 'Defense' },
                      { value: 'market', text: 'Market' },
                    ],
                  },
                  {
                    key: 'militaryRecruit',
                    label: 'Military',
                    choices: [
                      { value: 'minimal', text: 'Minimal' },
                      { value: 'normal', text: 'Normal' },
                      { value: 'heavy', text: 'Heavy' },
                    ],
                  },
                  {
                    key: 'tradePolicy',
                    label: 'Trade',
                    choices: [
                      { value: 'open', text: 'Open' },
                      { value: 'tariff', text: 'Tariff' },
                      { value: 'subsidized', text: 'Subsidized' },
                    ],
                  },
                ];

                return (
                  <div className="rounded-lg border border-[#3b6f9c]/35 bg-[#f2f7fc] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#1e3d59]">
                      <span className="flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5 text-[#3b6f9c]" />
                        {k?.founded ? `${k.name} · ${KINGDOM_STAGE_REQUIREMENTS[k.stage].label}` : 'Your Own Settlement'}
                      </span>
                      {k?.founded && (
                        <span className="text-[10px] font-semibold text-[#3b6f9c] tabular-nums">
                          Pop {k.population} · Bld {k.buildingsCount} · Treasury {k.treasury}g
                        </span>
                      )}
                    </div>

                    {!k?.founded ? (
                      <div className="mt-2 flex flex-col gap-2">
                        <p className="text-[11px] text-[#35526b]">
                          Found your own settlement at your current position (cost: 80g &amp; 10 Wood). Appoint 7 officials, set laws, and ascend to a Kingdom.
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <input
                            type="text"
                            maxLength={18}
                            value={kingdomNameDraft}
                            onChange={(e) => setKingdomNameDraft(e.target.value)}
                            placeholder="Settlement name..."
                            className="flex-1 rounded border border-[#3b6f9c]/35 bg-white px-2 py-1 text-xs font-semibold text-[#1e3d59] outline-none focus:border-[#3b6f9c]"
                          />
                          <button
                            type="button"
                            onClick={() => engine?.foundPlayerKingdom(kingdomNameDraft)}
                            className="rounded bg-[#3b6f9c] px-3 py-1 text-xs font-bold text-white hover:bg-[#315d82]"
                          >
                            Found Settlement
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-col gap-2.5 text-[11px]">
                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                          {[
                            { label: 'Happiness', val: k.happiness },
                            { label: 'Economy', val: k.economy },
                            { label: 'Food', val: k.foodSupply },
                            { label: 'Security', val: k.security },
                            { label: 'Satisf.', val: k.satisfaction },
                            { label: 'Military', val: k.militaryStrength },
                          ].map((st) => (
                            <div
                              key={st.label}
                              className="rounded border border-[#3b6f9c]/20 bg-white/90 px-2 py-1 text-center tabular-nums"
                            >
                              <div className="text-[9px] font-bold uppercase text-[#56748e]">{st.label}</div>
                              <div className="text-xs font-bold text-[#1e3d59]">{Math.round(st.val)}</div>
                            </div>
                          ))}
                        </div>

                        {/* Actions & Progression */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#3b6f9c]/20 bg-white/75 px-2.5 py-1.5">
                          <div className="text-[10px] text-[#35526b] tabular-nums">
                            {nextReq ? (
                              <>
                                Next: <strong>{nextReq.label}</strong> (Pop {nextReq.pop}, Bld {nextReq.buildings}, Treas {nextReq.treasury}g, Sec {nextReq.security})
                              </>
                            ) : (
                              <strong>Maximum rank: Kingdom!</strong>
                            )}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => engine?.investInKingdom()}
                              className="rounded bg-[#c48d1f] px-2.5 py-1 text-[10px] font-bold text-white"
                            >
                              Invest 50g
                            </button>
                            {nextReq && (
                              <button
                                type="button"
                                onClick={() => engine?.upgradeKingdomStage()}
                                className="rounded bg-[#3b6f9c] px-2.5 py-1 text-[10px] font-bold text-white"
                              >
                                Upgrade
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 7 Officials */}
                        <div>
                          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#35526b]">
                            Officials (7 Roles)
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {(Object.keys(OFFICIAL_ROLE_LABELS) as OfficialRole[]).map((role) => (
                              <label
                                key={role}
                                className="flex items-center justify-between gap-2 rounded border border-[#3b6f9c]/20 bg-white/85 px-2 py-1"
                              >
                                <span className="text-[10px] font-bold text-[#1e3d59]">
                                  {OFFICIAL_ROLE_LABELS[role]}
                                </span>
                                <select
                                  value={k.officials[role] ?? ''}
                                  onChange={(e) => {
                                    if (e.target.value) engine?.appointOfficial(role, e.target.value);
                                  }}
                                  className="max-w-[130px] rounded border border-[#3b6f9c]/30 bg-white px-1 py-0.5 text-[10px] font-semibold text-[#1e3d59]"
                                >
                                  <option value="">Unassigned</option>
                                  {hud.villagersList.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.name} ({v.profession})
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* 5 Governance Policies */}
                        <div>
                          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#35526b]">
                            Governance Policies
                          </div>
                          <div className="flex flex-col gap-1">
                            {policyOptions.map((pol) => (
                              <div
                                key={pol.key}
                                className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[#3b6f9c]/20 bg-white/85 px-2 py-1"
                              >
                                <span className="text-[10px] font-bold text-[#1e3d59]">{pol.label}</span>
                                <div className="flex flex-wrap gap-1">
                                  {pol.choices.map((ch) => (
                                    <button
                                      key={ch.value}
                                      type="button"
                                      onClick={() =>
                                        engine?.setKingdomPolicy(
                                          pol.key,
                                          ch.value as GovernancePolicies[typeof pol.key]
                                        )
                                      }
                                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                        k.policies[pol.key] === ch.value
                                          ? 'bg-[#3b6f9c] text-white'
                                          : 'border border-[#3b6f9c]/25 bg-white text-[#35526b]'
                                      }`}
                                    >
                                      {ch.text}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Separate Reputations */}
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3">
                <div className="mb-1.5 text-xs font-bold text-[#3a2415]">Faction Reputations</div>
                <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                  {([
                    ['Human', hud.civilization.reputations.human, '#3f7ea6'],
                    ['Goblin', hud.civilization.reputations.goblin, '#5a9442'],
                    ['Village', hud.civilization.reputations.village, '#d9982b'],
                    ['Military', hud.civilization.reputations.military, '#b8423c'],
                  ] as [string, number, string][]).map(([label, val, col]) => (
                    <div key={label} className="rounded border border-[#4a311f]/15 bg-white/75 p-1.5 text-center">
                      <div className="text-[10px] font-bold text-[#6e4c30]">{label}</div>
                      <div className="font-pixel text-xs" style={{ color: col }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Goblin Kidnapping & Rescue Quests */}
              {hud.civilization.captives.some((c) => !c.resolved) && (
                <div className="rounded-lg border border-[#b8423c]/50 bg-[#fde8e6] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#8c231c]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Active Rescue Requests
                  </div>
                  <div className="flex flex-col gap-2">
                    {hud.civilization.captives.filter((c) => !c.resolved).map((cap) => (
                      <div key={cap.id} className="rounded border border-[#b8423c]/30 bg-white/85 p-2 text-[11px]">
                        <div className="font-bold text-[#3a2415]">
                          {cap.villagerName} ({cap.fromSettlement}) held by {cap.goblinClanName}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <button type="button" onClick={() => engine?.resolveCaptive(cap.id, 'rescue')} className="rounded bg-[#b8423c] px-2 py-0.5 text-[10px] font-bold text-white">Rescue</button>
                          <button type="button" onClick={() => engine?.resolveCaptive(cap.id, 'troops')} className="rounded bg-[#3f7ea6] px-2 py-0.5 text-[10px] font-bold text-white">Troops (40g)</button>
                          <button type="button" onClick={() => engine?.resolveCaptive(cap.id, 'negotiate')} className="rounded bg-[#4f8c46] px-2 py-0.5 text-[10px] font-bold text-white">Negotiate</button>
                          <button type="button" onClick={() => engine?.resolveCaptive(cap.id, 'ransom')} className="rounded bg-[#c98b2e] px-2 py-0.5 text-[10px] font-bold text-white">Ransom ({cap.ransomGold}g)</button>
                          <button type="button" onClick={() => engine?.resolveCaptive(cap.id, 'ignore')} className="rounded bg-[#7a6b63] px-2 py-0.5 text-[10px] font-bold text-white">Ignore</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Village Guardian Construction Project */}
              {hud.villageSummary.guardianProject.active && (
                <div className="rounded-lg border border-[#26736e]/40 bg-[#ebf7f5] p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[#1c5450]">
                    <span className="flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5" />
                      Village Guardian Project
                    </span>
                    <span className="tabular-nums">{Math.round(hud.villageSummary.guardianProject.progress)}%</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-bold text-[#245955]">
                    {([
                      ['stone', 'Stone', hud.villageSummary.guardianProject.stone, hud.villageSummary.guardianProject.needsStone],
                      ['iron_ingot', 'Iron', hud.villageSummary.guardianProject.iron, hud.villageSummary.guardianProject.needsIron],
                      ['wood', 'Wood', hud.villageSummary.guardianProject.wood, hud.villageSummary.guardianProject.needsWood],
                      ['crystal', 'Crystal', hud.villageSummary.guardianProject.crystal, hud.villageSummary.guardianProject.needsCrystal],
                    ] as [ItemId, string, number, number][]).map(([itemId, label, cur, req]) => {
                      const have = countOf(itemId);
                      const done = cur >= req;
                      return (
                        <button
                          key={itemId}
                          type="button"
                          disabled={done || have <= 0}
                          onClick={() => engine?.donateToGuardian(itemId, 2)}
                          className={`rounded border px-2 py-1 ${
                            done
                              ? 'border-[#2c6628]/40 bg-[#dff2dd] text-[#2c6628]'
                              : have > 0
                                ? 'border-[#26736e]/50 bg-white text-[#1c5450] hover:bg-[#d6f0ed]'
                                : 'border-[#4a311f]/20 bg-[#e6ebe9] text-[#6d7a78] opacity-70'
                          }`}
                        >
                          {label} {cur}/{req} {have > 0 && !done ? `(+)` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Multiple Villages & Diplomacy */}
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3">
                <div className="mb-1.5 text-xs font-bold text-[#3a2415]">Settlements &amp; Diplomacy</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {hud.civilization.settlements.map((s) => (
                    <div key={s.id} className={`rounded border p-2 text-[11px] ${s.specialty === 'goblin' ? 'border-[#5a9442]/45 bg-[#eef5e6]' : 'border-[#4a311f]/20 bg-white/80'}`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[#342115]">{s.name} (Lv.{s.level})</span>
                        <span className="rounded bg-[#e6d7b8] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#5c3e18]">
                          {s.diplomacy.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#6e4c30] capitalize">
                        {s.specialty} · Pop {s.population} · Guards {s.guards} · Rel {s.relationScore}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <button type="button" onClick={() => engine?.runDiplomacyAction(s.id, 'trade')} className="rounded bg-[#e3f2fd] px-1.5 py-0.5 text-[9px] font-bold text-[#1565c0]">Trade (20g)</button>
                        <button type="button" onClick={() => engine?.runDiplomacyAction(s.id, 'aid')} className="rounded bg-[#e8f5de] px-1.5 py-0.5 text-[9px] font-bold text-[#2c6628]">Aid (35g)</button>
                        {s.diplomacy !== 'allied' && (
                          <button type="button" onClick={() => engine?.runDiplomacyAction(s.id, 'alliance')} className="rounded bg-[#fff3cf] px-1.5 py-0.5 text-[9px] font-bold text-[#8a5d10]">Ally (50g)</button>
                        )}
                        {s.diplomacy === 'at_war' || s.diplomacy === 'hostile' ? (
                          <button type="button" onClick={() => engine?.runDiplomacyAction(s.id, 'peace')} className="rounded bg-[#e6f7f5] px-1.5 py-0.5 text-[9px] font-bold text-[#1c5450]">Peace (40g)</button>
                        ) : (
                          <button type="button" onClick={() => engine?.runDiplomacyAction(s.id, 'war')} className="rounded bg-[#fde8e6] px-1.5 py-0.5 text-[9px] font-bold text-[#8c231c]">War</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Village Buildings & Repair */}
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#3a2415]">
                  <Home className="h-3.5 w-3.5" />
                  Buildings ({hud.villageSummary.buildingsComplete}/{hud.villageSummary.buildingsTotal} Built)
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {hud.villageSummary.buildingsList.map((b) => {
                    const damaged = b.stage >= 4 && b.hp < b.maxHp;
                    return (
                      <div key={b.id} className="flex items-center justify-between gap-2 rounded border border-[#4a311f]/20 bg-white/75 px-2.5 py-1.5 text-[11px]">
                        <div className="min-w-0">
                          <div className="truncate font-bold text-[#342115]">{VILLAGE_BUILDING_DEFS[b.type]?.label ?? b.type}</div>
                          <div className="text-[10px] text-[#6e4c30] tabular-nums">
                            {b.stage < 4 ? `Building ${b.progress}%` : `HP ${b.hp}/${b.maxHp}`}
                          </div>
                        </div>
                        {damaged && (
                          <button
                            type="button"
                            onClick={() => engine?.repairBuilding(b.id)}
                            className="shrink-0 rounded border border-[#c98b2e] bg-[#fff3cf] px-2 py-0.5 text-[10px] font-bold text-[#8a5d10]"
                          >
                            Repair (3W 2S)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Villagers Social Cards (Free Marriage + Aging & Generations) */}
              <div>
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">Villagers, Aging &amp; Relationships</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {hud.villagersList.map((v) => {
                    const favItem = v.likes.find((it) => countOf(it) > 0) ?? hud.inventory.find((s) => s !== null)?.item;
                    const canPropose =
                      !v.marriedToPlayer &&
                      v.romanceable &&
                      v.trust >= 55 &&
                      countOf('wedding_ring') > 0 &&
                      hud.playerHouseCount > 0;
                    return (
                      <div key={v.id} className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5 text-[11px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#342115]">
                            {v.name} {v.marriedToPlayer ? '♥' : ''}
                          </span>
                          <span className="capitalize text-[10px] text-[#6e4c30]">
                            {v.profession}{v.retired ? ' (Retired)' : ''} · Gen {v.generation ?? 1}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#5e4129]">
                          {v.personality} · <span className="capitalize">{v.personalityTrait ?? 'accepting'}</span> ·{' '}
                          <span className="capitalize">{v.lifeStage ?? 'adult'}</span> ({v.ageDays ?? 20}d)
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#4a311f]/15">
                          <div className="h-full bg-[#d95b7a]" style={{ width: `${Math.min(100, v.trust)}%` }} />
                        </div>
                        <div className="mt-0.5 flex justify-between text-[10px] text-[#6e4c30] tabular-nums">
                          <span>Trust {v.trust}/100 · Aff {v.affection ?? v.trust}</span>
                          <span>Likes: {v.likes.slice(0, 2).map((l) => ITEMS[l].name).join(', ')}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <button type="button" onClick={() => engine?.talkToVillager(v.id)} className="rounded border border-[#4a311f]/25 bg-white px-2 py-0.5 text-[10px] font-bold text-[#3a2415]">Talk</button>
                          <button type="button" onClick={() => engine?.inviteVillager(v.id)} className="rounded border border-[#3f7ea6]/40 bg-[#e3f2fd] px-2 py-0.5 text-[10px] font-bold text-[#1565c0]">Invite</button>
                          <button
                            type="button"
                            disabled={!favItem}
                            onClick={() => favItem && engine?.giftVillager(v.id, favItem)}
                            className="rounded border border-[#3b6e35]/40 bg-[#e8f5de] px-2 py-0.5 text-[10px] font-bold text-[#2c6628] disabled:opacity-50"
                          >
                            Gift {favItem ? ITEMS[favItem].name : ''}
                          </button>
                          {!v.personalQuestDone && v.personalQuestItem && (
                            <button
                              type="button"
                              onClick={() => engine?.completeVillagerQuest(v.id)}
                              className="rounded border border-[#c98b2e]/50 bg-[#fff3cf] px-2 py-0.5 text-[10px] font-bold text-[#8a5d10]"
                            >
                              Quest ({v.personalQuestCount}× {ITEMS[v.personalQuestItem].name})
                            </button>
                          )}
                          {canPropose && (
                            <button
                              type="button"
                              onClick={() => engine?.proposeToVillager(v.id)}
                              className="rounded border border-[#a84a68] bg-[#d95b7a] px-2 py-0.5 text-[10px] font-bold text-white"
                            >
                              Marry ♥
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* World Events Log */}
              {hud.civilization.events.length > 0 && (
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3">
                  <div className="mb-1.5 text-xs font-bold text-[#3a2415]">Recent World Events</div>
                  <div className="flex max-h-40 flex-col gap-1 overflow-y-auto pr-1 text-[11px]">
                    {hud.civilization.events.slice(0, 10).map((ev) => (
                      <div key={ev.id} className="rounded border border-[#4a311f]/15 bg-white/75 px-2 py-1">
                        <span className="font-bold text-[#342115]">Day {ev.day} · {ev.title}</span>
                        <div className="text-[10px] text-[#6e4c30]">{ev.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---- STORAGE CHEST TAB ---- */}
          {tab === 'chest' && (
            <div className="flex flex-col gap-3">
              {hud.openChestIsVillage && (
                <div className="flex items-center gap-2 rounded-lg border border-[#c98b2e]/60 bg-[#fff3cf] px-3 py-2 text-xs font-bold text-[#8a5d10]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>This chest belongs to a villager — taking items while seen will lower reputation!</span>
                </div>
              )}
              <div>
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">Chest Storage (tap to move to satchel)</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: 14 }, (_, idx) => {
                    const slot = hud.chestInventory[idx] ?? null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => slot && engine?.transferFromChest(idx)}
                        className="relative flex aspect-square items-center justify-center rounded-lg border-2 border-[#5a3b24]/40 bg-[#d9bf8e] hover:bg-[#e8d2a7]"
                      >
                        {slot && (
                          <>
                            <ItemIcon atlas={atlas} item={slot.item} size={26} />
                            <span className="font-pixel absolute right-1 bottom-0.5 text-[10px] text-[#2c1a0f] tabular-nums">
                              {slot.count}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="border-t border-[#4a311f]/20 pt-3">
                <div className="mb-1.5 text-xs font-bold text-[#4a311f]">Your Satchel (tap to store in chest)</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {hud.inventory.map((slot, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => slot && engine?.transferToChest(idx)}
                      className="relative flex aspect-square items-center justify-center rounded-lg border-2 border-[#5a3b24]/30 bg-[#faf0d8] hover:bg-[#efe0bf]"
                    >
                      {slot && (
                        <>
                          <ItemIcon atlas={atlas} item={slot.item} size={26} />
                          <span className="font-pixel absolute right-1 bottom-0.5 text-[10px] text-[#2c1a0f] tabular-nums">
                            {slot.count}
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color, pct }: { label: string; value: string; color: string; pct: number }) {
  return (
    <div className="rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2">
      <div className="flex justify-between text-[11px] font-bold text-[#3a2415]">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#4a311f]/20">
        <div className="h-full transition-[width]" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
