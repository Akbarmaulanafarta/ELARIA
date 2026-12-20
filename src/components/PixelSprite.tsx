import { useEffect, useRef } from 'react';
import { drawPlayerSprite, type SpriteAtlas } from '../game/sprites';
import type { Direction, ItemId, PlayerAppearance } from '../game/types';

export function ItemIcon({
  atlas,
  item,
  size = 28,
}: {
  atlas: SpriteAtlas | null;
  item: ItemId;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !atlas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const src = atlas.items[item];
    if (src) ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }, [atlas, item]);

  return (
    <canvas
      ref={ref}
      width={24}
      height={24}
      style={{ width: size, height: size }}
      className="pixel-canvas pointer-events-none block"
    />
  );
}

export function CharacterPreview({
  appearance,
  dir = 'down',
  animate = true,
  size = 112,
}: {
  appearance: PlayerAppearance;
  dir?: Direction;
  animate?: boolean;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPlayerSprite(
        ctx,
        canvas.width / 2,
        canvas.height - 10,
        dir,
        t * 0.7,
        animate,
        appearance,
        0,
        'hand',
        2.1
      );
      if (animate) raf = requestAnimationFrame(draw);
    };
    draw(start);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [appearance, dir, animate]);

  return (
    <canvas
      ref={ref}
      width={96}
      height={104}
      style={{ width: size, height: Math.round((size * 104) / 96) }}
      className="pixel-canvas pointer-events-none block"
    />
  );
}
