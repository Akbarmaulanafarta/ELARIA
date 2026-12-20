import { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  BedDouble,
  Check,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coins,
  Compass,
  Droplets,
  Eye,
  Flame,
  Gamepad2,
  Hammer,
  Heart,
  Home,
  Map as MapIcon,
  Maximize2,
  Moon,
  Move,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  Shirt,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Utensils,
  Users,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { CustomizeModal } from './components/CustomizeModal';
import { GameMenuModal } from './components/GameMenuModal';
import { ItemIcon } from './components/PixelSprite';
import { TouchControls } from './components/TouchControls';
import { DEFAULT_APPEARANCE, HOTBAR_SIZE, ITEMS, QUESTS, formatGameTime } from './game/constants';
import { ElariaEngine, type ModalTab } from './game/engine';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE',
  day: 1,
  season: 'Spring',
  weather: 'clear',
  minute: 420,
  timeString: formatGameTime(420),
  phaseLabel: 'Morning',
  isNight: false,
  timeSpeed: 1,
  lowFx: false,
  debugColliders: false,
  stage: 'early',
  biome: 'meadow',
  inSafeZone: false,
  sitting: false,
  lookoutActive: false,
  isSwimming: false,
  inShallowWater: false,
  isDiving: false,
  oxygen: 100,
  maxOxygen: 100,
  inBoat: false,
  hasBoat: false,
  stalkerDistance: null,
  stalkerBehavior: null,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  hunger: 100,
  maxHunger: 100,
  thirst: 100,
  maxThirst: 100,
  defense: 0,
  coins: 60,
  waterCanCharges: 12,
  maxWaterCanCharges: 12,
  inventory: [],
  equipment: {
    weapon: null,
    axe: null,
    pickaxe: null,
    hoe: null,
    watering_can: null,
    fishing_rod: null,
    armor: null,
  },
  selectedSlot: 0,
  selectedTile: null,
  targetLabel: null,
  targetShortLabel: null,
  targetAction: null,
  canInteract: false,
  nearbyStations: ['hand'],
  activeCraftingStation: null,
  activeInterior: null,
  sleepPrompt: null,
  family: {
    spouseId: null,
    spouseIds: [],
    marriedDay: null,
    familyProgress: 0,
    children: [],
    pendingChildName: false,
  },
  playerHouseCount: 0,
  buildModeItem: null,
  interactionMode: 'normal',
  movingBuilding: null,
  demolishPrompt: null,
  civilization: {
    settlements: [],
    reputations: { human: 20, goblin: -15, village: 15, military: 10 },
    captives: [],
    events: [],
    playerAgeDays: 0,
    playerAgingSpeed: 0.15,
    nextEventDay: 2,
    contributionScore: 0,
    heroTitle: 'Traveler',
    hasPlayerMonument: false,
  },
  mapSettings: {
    detail: 'medium',
    showVillages: true,
    showPlayer: true,
    showDiscovered: false,
  },
  fishingActive: false,
  dodgeReady: true,
  toast: null,
  banner: null,
  activity: null,
  appearance: DEFAULT_APPEARANCE,
  skills: {
    farming: { level: 1, xp: 0 },
    mining: { level: 1, xp: 0 },
    woodcutting: { level: 1, xp: 0 },
    fishing: { level: 1, xp: 0 },
    combat: { level: 1, xp: 0 },
    crafting: { level: 1, xp: 0 },
  },
  quests: {},
  achievements: {},
  journal: {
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
  },
  markers: [],
  openChestId: null,
  openChestIsVillage: false,
  chestInventory: [],
  npcDialogue: null,
  activeVillager: null,
  villageSummary: {
    wood: 18,
    stone: 14,
    planks: 6,
    food: 16,
    iron: 4,
    crystal: 0,
    gold: 120,
    level: 1,
    reputation: 15,
    tradeBanned: false,
    raidActive: false,
    raidWarning: false,
    buildingsTotal: 4,
    buildingsComplete: 3,
    buildingsDamaged: 0,
    activeBuilds: [],
    buildingsList: [],
    villagerCount: 9,
    guardCount: 1,
    guardianCount: 0,
    guardianProject: {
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
    },
  },
  villagersList: [],
  seed: 0,
  muted: false,
  hasSave: false,
  tileX: 72,
  tileY: 72,
  worldWidth: 144,
  worldHeight: 144,
};

function WeatherIcon({ weather }: { weather: HudSnapshot['weather'] }) {
  switch (weather) {
    case 'clear':
      return <Sun className="h-3.5 w-3.5 text-[#ffd95a]" />;
    case 'cloudy':
      return <Cloud className="h-3.5 w-3.5 text-[#d4dce3]" />;
    case 'rain':
      return <CloudRain className="h-3.5 w-3.5 text-[#7cc4ff]" />;
    case 'storm':
      return <CloudLightning className="h-3.5 w-3.5 text-[#ffe16b]" />;
    case 'fog':
      return <CloudFog className="h-3.5 w-3.5 text-[#c7cfcc]" />;
    case 'snow':
      return <Snowflake className="h-3.5 w-3.5 text-[#d6f0ff]" />;
  }
}

function PhaseIcon({ phase }: { phase: HudSnapshot['phaseLabel'] }) {
  switch (phase) {
    case 'Dawn':
      return <Sunrise className="h-4 w-4 text-[#ffb86c]" />;
    case 'Morning':
    case 'Afternoon':
      return <Sun className="h-4 w-4 text-[#ffd95a]" />;
    case 'Evening':
      return <Sunset className="h-4 w-4 text-[#ff9352]" />;
    case 'Night':
      return <Moon className="h-4 w-4 text-[#a9d0ff]" />;
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ElariaEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modal, setModal] = useState<ModalTab>('none');
  const [childNameDraft, setChildNameDraft] = useState('');
  const [showMinimap, setShowMinimap] = useState(true);
  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 820;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ElariaEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      (reqModal) => setModal((prev) => (prev === reqModal ? 'none' : reqModal))
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setModalOpen(modal !== 'none');
  }, [modal]);

  useEffect(() => {
    if (hud.mode !== 'PLAYING' || !showMinimap) return;
    const mm = minimapRef.current;
    const engine = engineRef.current;
    if (mm && engine) engine.renderMinimap(mm);
  }, [hud.mode, hud.tileX, hud.tileY, hud.seed, hud.day, hud.markers, showMinimap]);

  const atlas = engineRef.current?.atlas ?? null;
  const hotbarSlots = Array.from({ length: HOTBAR_SIZE }, (_, i) => hud.inventory[i] ?? null);
  const readyQuests = QUESTS.filter(
    (q) => !hud.quests[q.id]?.claimed && (hud.quests[q.id]?.progress ?? 0) >= q.targetCount
  ).length;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1b3120]">
      {/* Live Full-Viewport Pixel Art World Canvas */}
      <canvas
        ref={canvasRef}
        onClick={(e) => {
          if (modal !== 'none') return;
          engineRef.current?.selectTileAtClient(e.clientX, e.clientY);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (hud.mode === 'PLAYING' && modal === 'none') engineRef.current?.triggerDodge();
        }}
        className="pixel-canvas block h-full w-full cursor-crosshair"
      />

      {/* Title Screen */}
      {hud.mode === 'TITLE' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-black/35 via-black/20 to-black/55 p-6 text-center">
          <div className="flex max-w-lg flex-col items-center gap-5">
            <div>
              <h1
                className="font-pixel text-3xl leading-tight tracking-wide text-[#fff4ce] drop-shadow-[0_4px_0_#2b1a0e] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Elaria
              </h1>
              <p className="font-pixel mt-2 text-xs tracking-wider text-[#e8d29c] drop-shadow-[0_2px_0_#26170c] sm:text-sm">
                Beyond the Living World
              </p>
            </div>

            <div className="flex flex-col items-center gap-2.5 sm:flex-row">
              {hud.hasSave && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.continueGame()}
                  className="leaf-button flex min-w-44 items-center justify-center gap-2 rounded-lg px-6 py-3 font-pixel text-sm whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Continue
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className={`${
                  hud.hasSave ? 'wood-button' : 'leaf-button'
                } flex min-w-44 items-center justify-center gap-2 rounded-lg px-6 py-3 font-pixel text-sm whitespace-nowrap`}
              >
                <Compass className="h-4 w-4" />
                {hud.hasSave ? 'New World' : 'Play'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModal('customize')}
              className="wood-button flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Shirt className="h-4 w-4" />
              Customize Traveler
            </button>

            <div className="text-xs font-medium text-[#f5ecd6]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              WASD move · E/Space gather &amp; fight · Q dodge · I bag · K craft · J quests · M map
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {hud.mode !== 'TITLE' && (
        <>
          {/* Top-Left: Season/Day/Time/Biome/Gold & Quick Controls */}
          <div className="pointer-events-none fixed top-2.5 left-2.5 z-20 flex flex-col gap-1.5 sm:top-4 sm:left-4">
            <div className="wood-panel pointer-events-auto flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[#fdf3dc] sm:py-2">
              <PhaseIcon phase={hud.phaseLabel} />
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-pixel text-xs tabular-nums sm:text-sm">{hud.timeString}</span>
                  <span className="flex items-center gap-0.5 text-[11px] font-bold text-[#ffd666] tabular-nums">
                    <Coins className="h-3 w-3" />
                    {hud.coins}
                  </span>
                  <span
                    className="flex items-center gap-0.5 text-[10px] font-semibold capitalize text-[#d6e8f8]"
                    title={`Weather: ${hud.weather}`}
                  >
                    <WeatherIcon weather={hud.weather} />
                    <span className="hidden sm:inline">{hud.weather}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium capitalize text-[#e0c495] tabular-nums">
                  <span>
                    {hud.season} · Day {hud.day} · {hud.biome}
                  </span>
                </div>
              </div>
            </div>

            {(hud.inSafeZone || hud.sitting || hud.lookoutActive || hud.isSwimming || hud.inBoat || hud.villageSummary.raidActive) && (
              <div className="pointer-events-none flex flex-wrap items-center gap-1">
                {hud.inSafeZone && (
                  <span className="wood-panel flex items-center gap-1 rounded-md border-[#f59f42]/60 px-2 py-0.5 text-[10px] font-bold text-[#ffd68a]">
                    <Shield className="h-3 w-3 text-[#ff9f43]" />
                    Safe
                  </span>
                )}
                {hud.inBoat && (
                  <span className="wood-panel flex items-center gap-1 rounded-md border-[#c78f5c]/60 px-2 py-0.5 text-[10px] font-bold text-[#ffe2b3]">
                    <Anchor className="h-3 w-3 text-[#e0aa6e]" />
                    Boating
                  </span>
                )}
                {hud.isSwimming && (
                  <span className="wood-panel flex items-center gap-1 rounded-md border-[#45b6fe]/60 px-2 py-0.5 text-[10px] font-bold text-[#a6e3ff]">
                    <Waves className="h-3 w-3 text-[#63d1ff]" />
                    {hud.isDiving ? 'Diving' : 'Swimming'}
                  </span>
                )}
                {hud.villageSummary.raidActive && (
                  <span className="animate-pulse rounded-md border border-[#ff4a6b] bg-[#4a1019]/90 px-2 py-0.5 text-[10px] font-bold text-[#ffb8c5]">
                    Raid Night!
                  </span>
                )}
                {hud.sitting && (
                  <span className="wood-panel rounded-md px-2 py-0.5 text-[10px] font-bold text-[#c7f5a6]">
                    Resting
                  </span>
                )}
                {hud.lookoutActive && (
                  <span className="wood-panel rounded-md px-2 py-0.5 text-[10px] font-bold text-[#a6e3ff]">
                    Lookout View
                  </span>
                )}
              </div>
            )}

            <div className="pointer-events-auto flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => engineRef.current?.setMode(hud.mode === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                className="wood-button flex h-8 w-8 items-center justify-center rounded-lg"
                title="Pause (Esc)"
                aria-label="Pause"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setModal('crafting')}
                className="wood-button flex h-8 w-8 items-center justify-center rounded-lg"
                title="Crafting (K)"
                aria-label="Crafting"
              >
                <Hammer className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setModal('quests')}
                className="wood-button relative flex h-8 w-8 items-center justify-center rounded-lg"
                title="Quests (J)"
                aria-label="Quests"
              >
                <ScrollText className="h-3.5 w-3.5" />
                {readyQuests > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e3423d] text-[9px] font-bold text-white tabular-nums">
                    {readyQuests}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setModal('customize')}
                className="wood-button flex h-8 w-8 items-center justify-center rounded-lg"
                title="Customize (C)"
                aria-label="Customize traveler"
              >
                <Shirt className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="wood-button flex h-8 w-8 items-center justify-center rounded-lg"
                title="Sound"
                aria-label="Toggle sound"
              >
                {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowTouch((v) => !v)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 transition-colors ${
                  showTouch ? 'border-[#f4c66a] bg-[#4f8c46] text-white' : 'wood-button'
                }`}
                title="Touch Controls"
                aria-label="Toggle touch controls"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Top-Right: Survival Meters (HP, ST, Hunger, Thirst) & Minimap */}
          <div className="pointer-events-none fixed top-2.5 right-2.5 z-20 flex flex-col items-end gap-1.5 sm:top-4 sm:right-4">
            <div className="wood-panel pointer-events-auto flex w-36 flex-col gap-1 rounded-lg p-2 sm:w-44 sm:gap-1.5">
              <HudBar
                icon={<Heart className="h-3 w-3 shrink-0 fill-[#e04646] text-[#ff9494]" />}
                val={hud.hp}
                max={hud.maxHp}
                gradient="from-[#ef5c5c] to-[#b82d2d]"
              />
              <HudBar
                icon={<Zap className="h-3 w-3 shrink-0 fill-[#f4c644] text-[#ffe99a]" />}
                val={hud.stamina}
                max={hud.maxStamina}
                gradient="from-[#6fd15e] to-[#3c8f36]"
              />
              <HudBar
                icon={<Utensils className="h-3 w-3 shrink-0 text-[#f5b056]" />}
                val={hud.hunger}
                max={hud.maxHunger}
                gradient="from-[#f0a448] to-[#b86723]"
              />
              <HudBar
                icon={<Droplets className="h-3 w-3 shrink-0 text-[#72ccff]" />}
                val={hud.thirst}
                max={hud.maxThirst}
                gradient="from-[#5ab8f2] to-[#2871a8]"
              />
              {(hud.isDiving || hud.oxygen < hud.maxOxygen) && (
                <HudBar
                  icon={<Waves className="h-3 w-3 shrink-0 text-[#8fe8ff]" />}
                  val={hud.oxygen}
                  max={hud.maxOxygen}
                  gradient="from-[#7be6ff] to-[#1e88c7]"
                />
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setModal('map')}
                className="wood-button flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold whitespace-nowrap"
                title="Expand Fullscreen Map (M)"
              >
                <Maximize2 className="h-3 w-3" />
                Map
              </button>
              <button
                type="button"
                onClick={() => setShowMinimap((v) => !v)}
                className="wood-button flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold whitespace-nowrap"
              >
                <MapIcon className="h-3 w-3" />
                {showMinimap ? 'Hide' : 'Show'}
              </button>
            </div>
            {showMinimap && (
              <div className="wood-panel pointer-events-auto relative overflow-hidden rounded-lg p-1">
                <canvas
                  ref={minimapRef}
                  width={144}
                  height={144}
                  onClick={() => setModal('map')}
                  className="pixel-canvas block h-24 w-24 cursor-pointer rounded-sm sm:h-32 sm:w-32"
                />
                <button
                  type="button"
                  onClick={() => setModal('map')}
                  className="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded border border-[#2b1a0e] bg-[#2b1a0e]/75 text-[#ffe899] hover:bg-[#4a2f1a]"
                  aria-label="Open full map"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Stalker Proximity Vignette & Alert */}
          {hud.mode === 'PLAYING' && hud.stalkerDistance !== null && hud.stalkerDistance < 320 && (
            <>
              <div
                className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
                style={{
                  boxShadow:
                    hud.stalkerBehavior === 'telegraph'
                      ? 'inset 0 0 140px rgba(200, 28, 56, 0.72)'
                      : `inset 0 0 120px rgba(10, 6, 22, ${Math.min(0.75, Math.max(0.2, 1 - hud.stalkerDistance / 340))})`,
                }}
              />
              {hud.stalkerDistance < 210 && (
                <div className="pointer-events-none fixed top-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-[#ff4a6b]/70 bg-[#1c0814]/85 px-3 py-1 text-[11px] font-bold text-[#ffb8c5] animate-pulse">
                  <Eye className="h-3.5 w-3.5 text-[#ff4a6b]" />
                  {hud.stalkerBehavior === 'telegraph' ? 'DODGE NOW!' : 'Something is close...'}
                </div>
              )}
            </>
          )}

          {/* Reward / Level-Up / Achievement / Boss / Stalker Banner */}
          {hud.banner && (
            <div
              key={hud.banner.id}
              className={`pointer-events-none fixed top-14 left-1/2 z-30 flex max-w-[90vw] -translate-x-1/2 flex-col items-center rounded-xl border-2 px-5 py-2.5 text-center shadow-2xl sm:top-8 ${
                hud.banner.kind === 'stalker' || hud.banner.kind === 'raid'
                  ? 'border-[#ff4a6b] bg-[#210b15]/92 text-[#ffd8df]'
                  : hud.banner.kind === 'boss'
                    ? 'border-[#5ce1e6] bg-[#0e262b]/92 text-[#d6fbff]'
                    : 'border-[#f5c65b] bg-[#2e1e11]/92 text-[#fff4d1]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-pixel text-xs sm:text-sm">
                {hud.banner.kind === 'stalker' ? (
                  <Eye className="h-4 w-4 text-[#ff4a6b]" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#ffe07d]" />
                )}
                <span>{hud.banner.title}</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium opacity-90">{hud.banner.subtitle}</div>
            </div>
          )}

          {/* Activity Progress Bar (Diving / Fishing) */}
          {hud.mode === 'PLAYING' && hud.activity && (
            <div className="wood-panel pointer-events-none fixed bottom-30 left-1/2 z-20 flex w-52 -translate-x-1/2 flex-col gap-1 rounded-lg px-3 py-2 sm:bottom-34">
              <div className="flex justify-between font-pixel text-[10px] text-[#fff4d6]">
                <span>{hud.activity.label}</span>
                <span className="tabular-nums">{Math.round(hud.activity.progress * 100)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#1a0f08]">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.activity.progress * 100)}%`, backgroundColor: hud.activity.color }}
                />
              </div>
            </div>
          )}

          {/* Toast */}
          {hud.toast && !hud.banner && (
            <div
              key={hud.toast.id}
              className="wood-panel pointer-events-none fixed top-24 left-1/2 z-20 max-w-[88vw] -translate-x-1/2 rounded-lg px-3.5 py-1.5 text-center text-xs font-semibold text-[#fff4d6] sm:top-5 sm:text-sm"
            >
              {hud.toast.text}
            </div>
          )}

          {/* Selected Tile Action & Build Preview Bar */}
          {hud.mode === 'PLAYING' && hud.selectedTile && (
            <div
              className={`wood-panel fixed bottom-18 left-1/2 z-20 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-lg border-2 px-2.5 py-1.5 text-xs text-[#fff4d6] sm:bottom-20 sm:gap-3 sm:px-3 ${
                hud.selectedTile.isBuildPreview
                  ? hud.selectedTile.valid
                    ? 'border-[#5bd464]'
                    : 'border-[#e05252]'
                  : 'border-[#f4d3a1]/45'
              }`}
            >
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 font-semibold">
                  <span className="max-w-36 truncate sm:max-w-52">
                    {hud.selectedTile.label ?? `Tile (${hud.selectedTile.tx}, ${hud.selectedTile.ty})`}
                  </span>
                  <span className="hidden text-[10px] text-[#d9bd8c] tabular-nums sm:inline">
                    ({hud.selectedTile.tx},{hud.selectedTile.ty})
                  </span>
                </div>
                {(hud.selectedTile.fuelPct !== undefined || hud.selectedTile.hpPct !== undefined) && (
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold tabular-nums">
                    {hud.selectedTile.fuelPct !== undefined && (
                      <span className="text-[#ffb86c]">Fuel {Math.round(hud.selectedTile.fuelPct)}%</span>
                    )}
                    {hud.selectedTile.hpPct !== undefined && (
                      <span className="text-[#a8e68f]">HP {Math.round(hud.selectedTile.hpPct)}%</span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!hud.selectedTile.valid}
                onClick={() => engineRef.current?.confirmSelectedTile()}
                className={`flex shrink-0 items-center gap-1 rounded px-2.5 py-1 font-pixel text-[10px] whitespace-nowrap ${
                  !hud.selectedTile.valid
                    ? 'cursor-not-allowed bg-[#5a4236] text-[#bda89c]'
                    : hud.selectedTile.isDemolishTarget
                      ? 'border border-[#ff9d9d] bg-[#a8322c] text-white'
                      : 'leaf-button'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {hud.selectedTile.isDemolishTarget
                  ? 'DEMOLISH'
                  : hud.selectedTile.isMovePreview
                    ? 'MOVE HERE'
                    : hud.selectedTile.isBuildPreview
                      ? 'PLACE'
                      : hud.targetShortLabel ?? 'USE'}
              </button>

              {hud.selectedTile.canManageBuilding && hud.interactionMode === 'normal' && (
                <>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startMoveSelected()}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2b3a4a] bg-[#2f6f99] text-white hover:bg-[#3d88ba]"
                    title="Move building"
                    aria-label="Move building"
                  >
                    <Move className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.requestDemolishSelected()}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2b120f] bg-[#8f2e28] text-white hover:bg-[#b53a33]"
                    title="Demolish building"
                    aria-label="Demolish building"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => engineRef.current?.clearSelectedTile()}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2b120f] bg-[#5e382e] text-white hover:bg-[#7d493c]"
                aria-label="Cancel selection"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Active Move/Demolish Mode Banner */}
          {hud.mode === 'PLAYING' && hud.interactionMode !== 'normal' && (
            <div
              className={`fixed top-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border-2 px-3 py-1 text-[11px] font-bold text-white shadow-lg ${
                hud.interactionMode === 'demolish'
                  ? 'border-[#ff8e8e] bg-[#7a201c]/92'
                  : 'border-[#7be6ff] bg-[#1c4b66]/92'
              }`}
            >
              {hud.interactionMode === 'demolish' ? (
                <span>Demolish Mode · Tap a building</span>
              ) : (
                <span>
                  {hud.movingBuilding
                    ? `Moving ${hud.movingBuilding.label} · Tap destination`
                    : 'Move Mode · Tap your building'}
                </span>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.setInteractionMode('normal')}
                className="rounded bg-black/35 px-2 py-0.5 text-[10px] hover:bg-black/55"
              >
                Done
              </button>
            </div>
          )}

          {/* Fallback Context Action Pill (when no explicit tile is selected) */}
          {hud.mode === 'PLAYING' && !hud.selectedTile && hud.targetLabel && (
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="wood-panel fixed bottom-18 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#fff2c2] transition-transform hover:scale-105 active:scale-95 sm:bottom-20"
            >
              {!showTouch && (
                <span className="font-pixel rounded bg-[#6b4829] px-1.5 py-0.5 text-[10px] text-[#ffe899]">
                  E
                </span>
              )}
              <span className="whitespace-nowrap">{hud.targetLabel}</span>
            </button>
          )}

          {/* Android Touch Controls */}
          {hud.mode === 'PLAYING' && showTouch && (
            <TouchControls
              onVectorChange={(x, y) => engineRef.current?.setTouchVector(x, y)}
              onInteract={() => {
                if (hud.selectedTile) engineRef.current?.confirmSelectedTile();
                else engineRef.current?.triggerInteract();
              }}
              onCancel={() => engineRef.current?.clearSelectedTile()}
              onDodge={() => engineRef.current?.triggerDodge()}
              onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
              onOpenInventory={() => setModal('inventory')}
              onDive={() => engineRef.current?.triggerDive()}
              onToggleBoat={() => engineRef.current?.toggleBoat()}
              inWater={hud.inShallowWater || hud.isSwimming || hud.inBoat}
              inDeepWater={hud.isSwimming || hud.inBoat}
              isDiving={hud.isDiving}
              hasBoat={hud.hasBoat}
              inBoat={hud.inBoat}
              actionLabel={hud.selectedTile?.label ?? hud.targetLabel}
              shortActionLabel={hud.selectedTile?.isBuildPreview ? 'Build' : hud.targetShortLabel}
              canInteract={hud.selectedTile ? hud.selectedTile.valid : hud.canInteract}
              hasSelection={Boolean(hud.selectedTile)}
              isBuildPreview={Boolean(hud.selectedTile?.isBuildPreview)}
              selectionValid={hud.selectedTile ? hud.selectedTile.valid : true}
              dodgeReady={hud.dodgeReady}
            />
          )}

          {/* Bottom Hotbar */}
          <div className="fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 sm:bottom-4">
            <div className="wood-panel flex items-center gap-1 rounded-xl p-1.5 sm:gap-1.5">
              {hotbarSlots.map((slot, idx) => {
                const active = hud.selectedSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (active && slot) engineRef.current?.useSlot(idx);
                      else engineRef.current?.setSelectedSlot(idx);
                    }}
                    title={slot ? ITEMS[slot.item].name : `Slot ${idx + 1}`}
                    className={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-transform active:scale-95 sm:h-12 sm:w-12 ${
                      active ? 'wood-slot-active' : 'wood-slot'
                    }`}
                  >
                    <span className="font-pixel pointer-events-none absolute top-0.5 left-1 text-[8px] text-[#c7ab80]/75">
                      {idx + 1}
                    </span>
                    {slot && (
                      <>
                        <ItemIcon atlas={atlas} item={slot.item} size={26} />
                        {slot.count > 1 && (
                          <span className="font-pixel pointer-events-none absolute right-0.5 bottom-0.5 text-[9px] leading-none text-[#fff5d6] drop-shadow-[0_1px_0_#1c1108] tabular-nums">
                            {slot.count}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}

              {!hud.activeInterior && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      engineRef.current?.setInteractionMode(hud.interactionMode === 'move' ? 'normal' : 'move')
                    }
                    className={`ml-0.5 flex h-10 w-10 items-center justify-center rounded-lg border-2 sm:h-12 sm:w-12 ${
                      hud.interactionMode === 'move'
                        ? 'border-[#7be6ff] bg-[#2a6b94] text-white'
                        : 'wood-button'
                    }`}
                    title="Move Buildings"
                    aria-label="Move buildings"
                  >
                    <Move className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      engineRef.current?.setInteractionMode(hud.interactionMode === 'demolish' ? 'normal' : 'demolish')
                    }
                    className={`ml-0.5 flex h-10 w-10 items-center justify-center rounded-lg border-2 sm:h-12 sm:w-12 ${
                      hud.interactionMode === 'demolish'
                        ? 'border-[#ff8e8e] bg-[#a8322c] text-white'
                        : 'wood-button'
                    }`}
                    title="Demolish Mode"
                    aria-label="Demolish mode"
                  >
                    <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setModal('village')}
                className="wood-button ml-0.5 flex h-10 w-10 items-center justify-center rounded-lg sm:h-12 sm:w-12"
                title="Village & World (V)"
                aria-label="Open village and world"
              >
                <Users className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setModal('inventory')}
                className="wood-button ml-0.5 flex h-10 w-10 items-center justify-center rounded-lg sm:h-12 sm:w-12"
                title="Menu & Bag (I)"
                aria-label="Open menu and bag"
              >
                <Backpack className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Indoor Header Action Bar */}
          {hud.activeInterior && (
            <div className="fixed top-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border-2 border-[#3a2415] bg-[#2c1b12]/92 px-3 py-1.5 text-xs font-bold text-[#f7e7c4] shadow-lg">
              <Home className="h-3.5 w-3.5 text-[#ffd97d]" />
              <span>{hud.activeInterior.name}</span>
              {hud.activeInterior.ownerType === 'player' && hud.activeInterior.level < 3 && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.expandActivePlayerHouse()}
                  className="rounded border border-[#d9a441] bg-[#5c3e18] px-2 py-0.5 text-[10px] text-[#ffe899]"
                >
                  Expand ({hud.activeInterior.level * 120}g)
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.exitInterior()}
                className="rounded border border-[#e0d3bd]/40 bg-[#6e3b2e] px-2 py-0.5 text-[10px] text-white"
              >
                Exit
              </button>
            </div>
          )}
        </>
      )}

      {/* Pause Overlay */}
      {hud.mode === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-6 text-center">
            <h2 className="font-pixel text-lg text-[#3a2415]">Paused</h2>
            <p className="text-xs font-medium text-[#6e4c30] tabular-nums">
              {hud.season} · Day {hud.day} · {hud.timeString} · Seed {hud.seed}
            </p>
            <div className="w-full rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5 text-left">
              <div className="mb-1.5 text-[11px] font-bold text-[#4a311f]">Time Speed</div>
              <div className="grid grid-cols-4 gap-1">
                {[0.5, 1, 1.5, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => engineRef.current?.setTimeSpeed(sp)}
                    className={`rounded border px-2 py-1 font-pixel text-[10px] ${
                      hud.timeSpeed === sp
                        ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                        : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#4a311f]">Low-FX (Android)</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setLowFx(!hud.lowFx)}
                  className={`rounded border px-2.5 py-1 font-pixel text-[10px] ${
                    hud.lowFx
                      ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                      : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                  }`}
                >
                  {hud.lowFx ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#4a311f]">Collision Debug</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setDebugColliders(!hud.debugColliders)}
                  className={`rounded border px-2.5 py-1 font-pixel text-[10px] ${
                    hud.debugColliders
                      ? 'border-[#2f1c10] bg-[#c97a2e] text-white'
                      : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                  }`}
                >
                  {hud.debugColliders ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="mt-2.5">
                <div className="mb-1 flex justify-between text-[11px] font-bold text-[#4a311f]">
                  <span>Player Aging Speed</span>
                  <span className="tabular-nums">Age +{Math.floor(hud.civilization.playerAgeDays)}d</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 0.15, 0.5, 1].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => engineRef.current?.setPlayerAgingSpeed(sp)}
                      className={`rounded border px-1 py-1 font-pixel text-[10px] ${
                        hud.civilization.playerAgingSpeed === sp
                          ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                          : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-1 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setMode('PLAYING')}
                className="leaf-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setMode('PLAYING');
                  setModal('customize');
                }}
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
              >
                <Shirt className="h-4 w-4" />
                Customize Traveler
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                New World
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sleep Confirmation Modal (Beds Only!) */}
      {hud.sleepPrompt && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <BedDouble className="h-8 w-8 text-[#5c3b24]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Sleep Until Morning?</h2>
            <div className="text-xs font-semibold text-[#5b3d26]">
              {hud.sleepPrompt.bedLabel} · Recover {hud.sleepPrompt.hpGainPct}% HP &amp; {hud.sleepPrompt.staminaGainPct}% Stamina
            </div>
            {hud.sleepPrompt.blockedReason ? (
              <div className="w-full rounded border border-[#b8423c]/60 bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
                {hud.sleepPrompt.blockedReason}
              </div>
            ) : (
              <p className="text-[11px] text-[#6e4c30]">
                Saves your progress and advances safely to Dawn (6:30 AM).
              </p>
            )}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.cancelSleep()}
                className="wood-button flex-1 rounded-lg py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(hud.sleepPrompt.blockedReason)}
                onClick={() => engineRef.current?.confirmSleep()}
                className="leaf-button flex-1 rounded-lg py-2 text-xs font-bold disabled:opacity-50"
              >
                Sleep
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demolition Confirmation Modal */}
      {hud.demolishPrompt && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <Trash2 className="h-8 w-8 text-[#a8322c]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Demolish {hud.demolishPrompt.label}?</h2>
            <div className="text-xs font-semibold text-[#5b3d26]">
              Condition: {hud.demolishPrompt.hpPct}% HP
            </div>
            {hud.demolishPrompt.refund.length > 0 && (
              <div className="w-full rounded border border-[#4a311f]/20 bg-[#faf0d8] px-3 py-2 text-xs text-[#3a2415]">
                <div className="mb-1 text-[10px] font-bold uppercase text-[#7a5a3c]">Material Refund</div>
                <div className="flex flex-wrap justify-center gap-2">
                  {hud.demolishPrompt.refund.map((r) => (
                    <span key={r.item} className="rounded bg-[#e8d7b5] px-2 py-0.5 text-[11px] font-bold">
                      +{r.count} {ITEMS[r.item].name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {hud.demolishPrompt.warningText && (
              <div className="w-full rounded border border-[#c98b2c]/60 bg-[#fff5d8] px-3 py-2 text-[11px] font-bold text-[#7d4c10]">
                {hud.demolishPrompt.warningText}
              </div>
            )}
            {hud.demolishPrompt.blockedReason && (
              <div className="w-full rounded border border-[#b8423c]/60 bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
                {hud.demolishPrompt.blockedReason}
              </div>
            )}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.cancelDemolish()}
                className="wood-button flex-1 rounded-lg py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(hud.demolishPrompt.blockedReason)}
                onClick={() => engineRef.current?.confirmDemolish()}
                className="flex-1 rounded-lg border-2 border-[#3d120f] bg-[#b53a33] py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Demolish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Name Your Child Modal */}
      {hud.family.pendingChildName && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <Heart className="h-8 w-8 fill-[#d95b7a] text-[#a84a68]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Welcome Your Child!</h2>
            <p className="text-xs text-[#6e4c30]">Choose a name for your newborn baby.</p>
            <input
              type="text"
              value={childNameDraft}
              onChange={(e) => setChildNameDraft(e.target.value)}
              placeholder="e.g. Luma"
              maxLength={14}
              className="w-full rounded-lg border-2 border-[#5a3b24]/40 bg-[#fff9ea] px-3 py-2 text-center text-sm font-bold text-[#3a2415] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                engineRef.current?.setChildName(childNameDraft);
                setChildNameDraft('');
              }}
              className="leaf-button w-full rounded-lg py-2 text-sm font-bold"
            >
              Confirm Name
            </button>
          </div>
        </div>
      )}

      {/* Character Customization Modal */}
      {modal === 'customize' && (
        <CustomizeModal
          appearance={hud.appearance}
          onChange={(next) => engineRef.current?.setAppearance(next)}
          onClose={() => setModal('none')}
        />
      )}

      {/* Unified RPG Menu Modal */}
      {modal !== 'none' && modal !== 'customize' && hud.mode !== 'TITLE' && (
        <GameMenuModal
          tab={modal}
          onTabChange={(next) => setModal(next)}
          hud={hud}
          engine={engineRef.current}
          onClose={() => {
            if (modal === 'crafting') engineRef.current?.setActiveCraftingStation(null);
            setModal('none');
          }}
        />
      )}
    </div>
  );
}

function HudBar({
  icon,
  val,
  max,
  gradient,
}: {
  icon: React.ReactNode;
  val: number;
  max: number;
  gradient: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <div className="relative h-2.5 flex-1 overflow-hidden rounded-sm border border-[#1f120b] bg-[#24150d]">
        <div
          className={`h-full bg-gradient-to-b ${gradient} transition-[width] duration-150`}
          style={{ width: `${Math.max(0, Math.min(100, (val / max) * 100))}%` }}
        />
      </div>
      <span className="font-pixel w-7 text-right text-[9px] text-[#fdf3dc] tabular-nums">{val}</span>
    </div>
  );
}
