import React, { useEffect, useRef } from 'react';

interface RetroOnFieldControlsProps {
  visible: boolean;
  audibles: number;
  timeouts: number;
  onAudible: () => void;
  onTimeout: () => void;
}

const PIXEL_FONT_5X7: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  X: ['10001', '01010', '00100', '00100', '00100', '01010', '10001'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
};

function drawBitmapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  shadowColor = '#000000',
  scale = 1
): void {
  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const glyph = PIXEL_FONT_5X7[text[i].toUpperCase()];
    if (glyph) {
      for (let r = 0; r < 7; r++) {
        const row = glyph[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillStyle = shadowColor;
            ctx.fillRect(cursor + c * scale + scale, y + r * scale + scale, scale, scale);
            ctx.fillStyle = color;
            ctx.fillRect(cursor + c * scale, y + r * scale, scale, scale);
          }
        }
      }
      cursor += 6 * scale;
    } else {
      cursor += 4 * scale;
    }
  }
}

function drawChamferedFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgTop: string,
  bgBottom: string,
  borderColor: string
): void {
  ctx.clearRect(0, 0, w, h);

  // Outer 2px black pixel shadow / bezel with chamfered corners
  ctx.fillStyle = '#000000';
  ctx.fillRect(2, 0, w - 4, h);
  ctx.fillRect(0, 2, w, h - 4);
  ctx.fillRect(1, 1, w - 2, h - 2);

  // White 16-bit frame rim
  ctx.fillStyle = borderColor;
  ctx.fillRect(3, 1, w - 6, h - 2);
  ctx.fillRect(1, 3, w - 2, h - 6);
  ctx.fillRect(2, 2, w - 4, h - 4);

  // Inner pixel black hairline
  ctx.fillStyle = '#000000';
  ctx.fillRect(4, 3, w - 8, h - 6);
  ctx.fillRect(3, 4, w - 6, h - 8);

  // Two-tone Retro Bowl interior panel
  ctx.fillStyle = bgTop;
  ctx.fillRect(5, 4, w - 10, Math.floor((h - 8) / 2));
  ctx.fillStyle = bgBottom;
  ctx.fillRect(5, 4 + Math.floor((h - 8) / 2), w - 10, h - 8 - Math.floor((h - 8) / 2));
}

function drawAudibleSprite(canvas: HTMLCanvasElement, audibles: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const active = audibles > 0;
  drawChamferedFrame(
    ctx,
    96,
    32,
    active ? '#1E40AF' : '#1E293B',
    active ? '#062B66' : '#0F172A',
    active ? '#FFFFFF' : '#64748B'
  );

  // Crisp 16-bit Megaphone / Play-flip icon on left (x=8..28, y=7..25)
  const iconCol = active ? '#FACC15' : '#64748B';
  const rimCol = active ? '#FFFFFF' : '#475569';
  ctx.fillStyle = '#000000';
  ctx.fillRect(8, 12, 10, 8);
  ctx.fillRect(17, 9, 9, 14);
  ctx.fillRect(11, 20, 4, 5);
  ctx.fillStyle = iconCol;
  ctx.fillRect(9, 13, 8, 6);
  ctx.fillRect(17, 10, 7, 12);
  ctx.fillRect(12, 20, 2, 4);
  ctx.fillStyle = rimCol;
  ctx.fillRect(24, 10, 2, 12);
  if (active) {
    // Sound wave arcs
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(28, 11, 2, 2);
    ctx.fillRect(29, 15, 2, 2);
    ctx.fillRect(28, 19, 2, 2);
  }

  // Pixel label "AUD"
  drawBitmapText(ctx, 'AUD', 35, 7, active ? '#FFFFFF' : '#94A3B8', '#000000', 1);

  // Audible pips + remaining counter
  const count = Math.max(0, Math.min(9, Math.round(audibles)));
  const pips = Math.min(3, count);
  for (let i = 0; i < 3; i++) {
    const px = 35 + i * 11;
    const filled = i < pips;
    ctx.fillStyle = '#000000';
    ctx.fillRect(px, 18, 9, 7);
    ctx.fillStyle = filled ? '#FACC15' : '#334155';
    ctx.fillRect(px + 1, 19, 7, 5);
    if (filled) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(px + 1, 19, 7, 1);
    }
  }
  drawBitmapText(ctx, `X${count}`, 72, 18, active ? '#FACC15' : '#64748B', '#000000', 1);
}

function drawTimeoutSprite(canvas: HTMLCanvasElement, timeouts: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const active = timeouts > 0;
  drawChamferedFrame(
    ctx,
    96,
    32,
    active ? '#1E40AF' : '#1E293B',
    active ? '#062B66' : '#0F172A',
    active ? '#FFFFFF' : '#64748B'
  );

  // Crisp 16-bit Stopwatch pixel sprite on left (x=8..28, y=6..26)
  ctx.fillStyle = '#000000';
  ctx.fillRect(14, 6, 8, 3);
  ctx.fillRect(10, 9, 16, 16);
  ctx.fillStyle = active ? '#E8C14B' : '#64748B';
  ctx.fillRect(15, 7, 6, 2);
  ctx.fillStyle = active ? '#FFFFFF' : '#94A3B8';
  ctx.fillRect(11, 10, 14, 14);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(13, 12, 10, 10);
  // Clock hands
  ctx.fillStyle = active ? '#FACC15' : '#64748B';
  ctx.fillRect(17, 13, 2, 5);
  ctx.fillRect(17, 17, 5, 2);

  // Bold pixel "TO" label
  drawBitmapText(ctx, 'TO', 35, 7, active ? '#FFFFFF' : '#94A3B8', '#000000', 1);
  drawBitmapText(ctx, `${Math.max(0, Math.min(3, Math.round(timeouts)))}`, 76, 7, active ? '#FACC15' : '#64748B', '#000000', 1);

  // 3 Authentic Retro Bowl Yellow (#FACC15) Timeout Blocks (darken as timeouts are spent)
  const leftCount = Math.max(0, Math.min(3, Math.round(timeouts)));
  for (let i = 0; i < 3; i++) {
    const bx = 35 + i * 17;
    const by = 18;
    const isLit = i < leftCount;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx, by, 14, 7);
    ctx.fillStyle = isLit ? '#FACC15' : '#334155';
    ctx.fillRect(bx + 1, by + 1, 12, 5);
    if (isLit) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(bx + 1, by + 1, 12, 1);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx + 2, by + 2, 10, 3);
    }
  }
}

export const RetroOnFieldControls: React.FC<RetroOnFieldControlsProps> = ({
  visible,
  audibles,
  timeouts,
  onAudible,
  onTimeout,
}) => {
  const audCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const toCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (audCanvasRef.current) {
      drawAudibleSprite(audCanvasRef.current, audibles);
    }
    if (toCanvasRef.current) {
      drawTimeoutSprite(toCanvasRef.current, timeouts);
    }
  }, [visible, audibles, timeouts]);

  if (!visible) return null;

  return (
    <>
      {/* Native 96x32 Retro Bowl AUD corner sprite (scaled crisp 2x at 192x64 on desktop) */}
      <button
        type="button"
        disabled={audibles <= 0}
        onClick={onAudible}
        aria-label={`Audible (${audibles} remaining)`}
        className={`absolute bottom-2.5 left-2.5 z-30 p-0 border-0 bg-transparent pointer-events-auto focus:outline-none transition-transform active:translate-y-[1px] ${
          audibles > 0 ? 'cursor-pointer hover:brightness-110' : 'cursor-not-allowed opacity-75'
        }`}
      >
        <canvas
          ref={audCanvasRef}
          width={96}
          height={32}
          className="w-[144px] h-[48px] sm:w-[192px] sm:h-[64px] pixelated block"
        />
      </button>

      {/* Native 96x32 Retro Bowl TO corner sprite with 3 yellow timeout blocks */}
      <button
        type="button"
        disabled={timeouts <= 0}
        onClick={onTimeout}
        aria-label={`Timeout (${timeouts} remaining)`}
        className={`absolute bottom-2.5 right-2.5 z-30 p-0 border-0 bg-transparent pointer-events-auto focus:outline-none transition-transform active:translate-y-[1px] ${
          timeouts > 0 ? 'cursor-pointer hover:brightness-110' : 'cursor-not-allowed opacity-75'
        }`}
      >
        <canvas
          ref={toCanvasRef}
          width={96}
          height={32}
          className="w-[144px] h-[48px] sm:w-[192px] sm:h-[64px] pixelated block"
        />
      </button>
    </>
  );
};
