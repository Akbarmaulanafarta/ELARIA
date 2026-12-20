import { useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import {
  HAIR_COLORS,
  HAIR_STYLES,
  PANTS_COLORS,
  SHIRT_COLORS,
  SKIN_PALETTES,
} from '../game/constants';
import type { Direction, PlayerAppearance } from '../game/types';
import { CharacterPreview } from './PixelSprite';

interface CustomizeModalProps {
  appearance: PlayerAppearance;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}

const DIRS: Direction[] = ['down', 'right', 'up', 'left'];

export function CustomizeModal({ appearance, onChange, onClose }: CustomizeModalProps) {
  const [dirIdx, setDirIdx] = useState(0);

  const rotate = () => setDirIdx((i) => (i + 1) % DIRS.length);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel w-full max-w-md rounded-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[#4a311f]/20 pb-3">
          <h2 className="font-pixel text-base text-[#3a2415]">Customize Traveler</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#e6cea0] text-[#3a2415] hover:bg-[#d8bc88]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row">
          {/* Live Character Preview */}
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-[#4a311f]/25 bg-[#6ea655]/25 px-5 py-3">
            <CharacterPreview appearance={appearance} dir={DIRS[dirIdx]} size={96} />
            <button
              type="button"
              onClick={rotate}
              className="wood-button flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rotate
            </button>
          </div>

          {/* Swatch Controls */}
          <div className="flex flex-1 flex-col gap-3">
            <div>
              <div className="mb-1 text-xs font-semibold text-[#5b3d26]">Hair Style</div>
              <div className="grid grid-cols-4 gap-1.5">
                {HAIR_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onChange({ ...appearance, hairStyle: style.id })}
                    className={`rounded-md border px-1.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      appearance.hairStyle === style.id
                        ? 'border-[#3a2415] bg-[#4f8c46] text-white'
                        : 'border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415] hover:bg-[#efe0bf]'
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            <ColorRow
              label="Skin Tone"
              colors={SKIN_PALETTES}
              value={appearance.skin}
              onSelect={(skin) => onChange({ ...appearance, skin })}
            />
            <ColorRow
              label="Hair Color"
              colors={HAIR_COLORS}
              value={appearance.hairColor}
              onSelect={(hairColor) => onChange({ ...appearance, hairColor })}
            />
            <ColorRow
              label="Tunic"
              colors={SHIRT_COLORS}
              value={appearance.shirtColor}
              onSelect={(shirtColor) => onChange({ ...appearance, shirtColor })}
            />
            <ColorRow
              label="Pants"
              colors={PANTS_COLORS}
              value={appearance.pantsColor}
              onSelect={(pantsColor) => onChange({ ...appearance, pantsColor })}
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-[#4a311f]/20 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="leaf-button rounded-lg px-5 py-2 text-sm font-bold whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function ColorRow({
  label,
  colors,
  value,
  onSelect,
}: {
  label: string;
  colors: string[];
  value: string;
  onSelect: (c: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-[#5b3d26]">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => {
          const active = value.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => onSelect(c)}
              style={{ backgroundColor: c }}
              className={`h-6 w-6 rounded-md border-2 transition-transform ${
                active
                  ? 'scale-110 border-[#24140a] ring-2 ring-[#f4c66a]'
                  : 'border-[#4a311f]/40 hover:scale-105'
              }`}
              aria-label={`${label} ${c}`}
            />
          );
        })}
      </div>
    </div>
  );
}
