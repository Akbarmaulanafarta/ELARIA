import { useRef, useState } from 'react';
import { Anchor, ArrowDownToLine, Backpack, Check, Hand, Wind, X, Zap } from 'lucide-react';

interface TouchControlsProps {
  onVectorChange: (x: number, y: number) => void;
  onInteract: () => void;
  onCancel?: () => void;
  onDodge: () => void;
  onSprintChange: (active: boolean) => void;
  onOpenInventory: () => void;
  onDive?: () => void;
  onToggleBoat?: () => void;
  inWater?: boolean;
  inDeepWater?: boolean;
  isDiving?: boolean;
  hasBoat?: boolean;
  inBoat?: boolean;
  actionLabel: string | null;
  shortActionLabel?: string | null;
  canInteract?: boolean;
  hasSelection?: boolean;
  isBuildPreview?: boolean;
  selectionValid?: boolean;
  dodgeReady: boolean;
}

const STICK_RADIUS = 44;

export function TouchControls({
  onVectorChange,
  onInteract,
  onCancel,
  onDodge,
  onSprintChange,
  onOpenInventory,
  onDive,
  onToggleBoat,
  inWater = false,
  inDeepWater = false,
  isDiving = false,
  hasBoat = false,
  inBoat = false,
  actionLabel,
  shortActionLabel = null,
  canInteract = true,
  hasSelection = false,
  isBuildPreview = false,
  selectionValid = true,
  dodgeReady,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      dx = (dx / dist) * STICK_RADIUS;
      dy = (dy / dist) * STICK_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onVectorChange(dx / STICK_RADIUS, dy / STICK_RADIUS);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  const canConfirm = isBuildPreview ? selectionValid : canInteract;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-20 flex items-end justify-between px-3 sm:bottom-24 sm:px-6">
      {/* Virtual Analog Joystick (Movement ONLY) */}
      <div
        ref={baseRef}
        className="pointer-events-auto relative flex h-26 w-26 touch-none items-center justify-center rounded-full border-2 border-[#f4d3a1]/35 bg-[#26180f]/55 backdrop-blur-xs sm:h-28 sm:w-28"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        aria-label="Movement joystick"
      >
        <div className="absolute top-2 h-1.5 w-1.5 rounded-full bg-[#f4d3a1]/45" />
        <div className="absolute bottom-2 h-1.5 w-1.5 rounded-full bg-[#f4d3a1]/45" />
        <div className="absolute left-2 h-1.5 w-1.5 rounded-full bg-[#f4d3a1]/45" />
        <div className="absolute right-2 h-1.5 w-1.5 rounded-full bg-[#f4d3a1]/45" />
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="h-11 w-11 rounded-full border-2 border-[#26180f] bg-gradient-to-b from-[#d8b07b] to-[#9c6f3e] shadow-lg sm:h-12 sm:w-12"
        />
      </div>

      {/* Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {(inDeepWater || (hasBoat && inWater)) && (
          <div className="flex items-center gap-1.5">
            {hasBoat && inWater && onToggleBoat && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onToggleBoat();
                }}
                className={`flex h-9 items-center gap-1 rounded-full border-2 px-3 font-pixel text-[10px] shadow-md active:scale-95 ${
                  inBoat
                    ? 'border-[#ffe28a] bg-[#8f5b2d] text-[#fff6dc]'
                    : 'border-[#24160d] bg-[#5c3c22]/90 text-[#f4d3a1]'
                }`}
                aria-label="Toggle rowboat"
              >
                <Anchor className="h-3.5 w-3.5" />
                {inBoat ? 'STOW' : 'BOAT'}
              </button>
            )}
            {inDeepWater && onDive && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onDive();
                }}
                className={`flex h-9 items-center gap-1 rounded-full border-2 px-3 font-pixel text-[10px] shadow-md active:scale-95 ${
                  isDiving
                    ? 'border-[#a6e3ff] bg-[#1d6fa3] text-white'
                    : 'border-[#16364d] bg-[#2c88c4]/95 text-white'
                }`}
                aria-label={isDiving ? 'Surface' : 'Dive underwater'}
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                {isDiving ? 'STOP' : 'DIVE'}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenInventory}
            className="wood-button flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11"
            aria-label="Open menu"
          >
            <Backpack className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onDodge();
            }}
            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform active:scale-95 sm:h-11 sm:w-11 ${
              dodgeReady
                ? 'border-[#24160d] bg-[#3f7ea6]/90 text-white'
                : 'border-[#24160d] bg-[#332720]/70 text-[#9c8c7f] opacity-60'
            }`}
            aria-label="Dodge roll"
          >
            <Wind className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setSprinting(true);
              onSprintChange(true);
            }}
            onPointerUp={() => {
              setSprinting(false);
              onSprintChange(false);
            }}
            onPointerLeave={() => {
              setSprinting(false);
              onSprintChange(false);
            }}
            onPointerCancel={() => {
              setSprinting(false);
              onSprintChange(false);
            }}
            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform active:scale-95 sm:h-11 sm:w-11 ${
              sprinting
                ? 'border-[#ffe28a] bg-[#c98b2e] text-white'
                : 'border-[#24160d] bg-[#4b3322]/90 text-[#f4d3a1]'
            }`}
            aria-label="Hold to run"
          >
            <Zap className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="flex flex-col items-end gap-1">
          {canConfirm && shortActionLabel && (
            <span className="pointer-events-none rounded-md border border-[#f4d3a1]/50 bg-[#26180f]/88 px-2 py-0.5 font-pixel text-[9px] leading-none text-[#ffe899] shadow-md whitespace-nowrap">
              {shortActionLabel}
            </span>
          )}
          <div className="flex items-center gap-2">
            {hasSelection && onCancel && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onCancel();
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#2b120f] bg-[#a83832]/95 text-white shadow-lg active:scale-95"
                aria-label="Cancel selection"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                if (canConfirm) onInteract();
              }}
              disabled={!canConfirm}
              className={`flex h-14 min-w-18 items-center justify-center gap-1.5 rounded-full px-4 shadow-xl transition-transform active:scale-95 sm:h-16 ${
                !canConfirm
                  ? 'cursor-not-allowed border-2 border-[#2b1a12] bg-[#5c483d]/75 text-[#c9b7ab] opacity-55'
                  : 'leaf-button'
              }`}
              aria-label={actionLabel ?? 'USE'}
            >
              {isBuildPreview ? (
                <Check className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
              ) : (
                <Hand className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
              )}
              <span className="font-pixel text-[11px] leading-none whitespace-nowrap">
                {isBuildPreview ? 'PLACE' : 'USE'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

