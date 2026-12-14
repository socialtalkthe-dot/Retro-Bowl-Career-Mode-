import { useEffect, useState } from 'react';
import { UniformSet } from '../types/career';

export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  xo: number;
  yo: number;
  cw: number;
  ch: number;
  ow: number;
  oh: number;
  tp: number;
}

export interface AtlasSprite {
  w: number;
  h: number;
  xOrigin: number;
  yOrigin: number;
  speed: number;
  frames: AtlasFrame[];
}

interface AtlasData {
  sprites: Record<string, AtlasSprite>;
}

export interface PortraitColors {
  helmet: string; // Hair / Helmet / Primary accent (key: 255, 0, 0)
  shirt: string;  // Jersey color (key: 0, 255, 0)
  pants: string;  // Collar / Trim / Pants (key: 255, 0, 255)
  pantsB?: string; // Secondary shade (key: 0, 255, 255)
  cleats?: string; // Dark accent / cleats (key: 255, 255, 0)
}

export interface FieldColorPalette {
  uniform: UniformSet;
  skin: string;
  cleats?: string;
}

let atlasCache: AtlasData | null = null;
const texturePages: (HTMLImageElement | null)[] = [null, null, null, null];
let loadPromise: Promise<boolean> | null = null;
let loadedReady = false;
const listeners = new Set<() => void>();

// Cache offscreen color-replaced or tinted canvases
const spriteCanvasCache = new Map<string, HTMLCanvasElement>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function darkenRgb(rgb: [number, number, number], factor = 0.72): [number, number, number] {
  return [
    Math.round(rgb[0] * factor),
    Math.round(rgb[1] * factor),
    Math.round(rgb[2] * factor),
  ];
}

function matchColor(
  r: number,
  g: number,
  b: number,
  kr: number,
  kg: number,
  kb: number,
  eps = 22
): boolean {
  return Math.abs(r - kr) <= eps && Math.abs(g - kg) <= eps && Math.abs(b - kb) <= eps;
}

/**
 * Fallback 16-bit pixel renderer for atlas frames whose PNG backing slice is empty (alpha=0).
 * Uses Retro Bowl's exact sh_ColorReplaceBlend key colors before the color-replace pass runs.
 */
function renderProceduralRetroSprite(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  frameIdx: number,
  w: number,
  h: number,
  styleSeed?: number
): boolean {
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(pw), Math.round(ph));
  };

  // 1. Cross / Delete Pixel Icon
  if (spriteName === 'spr_cross') {
    px(4, 4, 24, 24, '#000000');
    px(5, 5, 22, 22, '#991B1B');
    px(6, 6, 20, 20, '#DC2626');
    for (let i = 0; i < 12; i++) {
      px(9 + i, 9 + i, 3, 3, '#FFFFFF');
      px(20 - i, 9 + i, 3, 3, '#FFFFFF');
    }
    return true;
  }

  // 2. Pixel Die (ROLL)
  if (spriteName === 'spr_dice') {
    px(2, 2, 14, 14, '#000000');
    px(3, 3, 12, 12, '#FFFFFF');
    px(4, 13, 10, 1, '#CBD5E1');
    px(5, 5, 2, 2, '#0F172A');
    px(11, 5, 2, 2, '#0F172A');
    px(8, 8, 2, 2, '#0F172A');
    px(5, 11, 2, 2, '#0F172A');
    px(11, 11, 2, 2, '#0F172A');
    return true;
  }

  // 3. Play Right Pixel Arrow
  if (spriteName === 'spr_arrowR3') {
    px(0, 1, 2, 11, '#E8C14B');
    px(2, 3, 2, 7, '#E8C14B');
    px(4, 5, 2, 3, '#E8C14B');
    return true;
  }

  // 4. On-Field Standing / Running Player Sprites (16x16 keyed for fieldPalette)
  if (spriteName.startsWith('spr_stand') || spriteName.startsWith('spr_run')) {
    const isBulky = spriteName.includes('bulky');
    const isThin = spriteName.includes('thin');
    const hasBall = spriteName.includes('ball');
    const isRun = spriteName.startsWith('spr_run');
    const legShift = isRun ? (frameIdx % 2 === 0 ? 1 : -1) : 0;
    const armShift = isRun ? (frameIdx % 3 === 1 ? -1 : 0) : 0;
    const ox = isBulky ? -1 : 0;
    const bodyW = isBulky ? 8 : isThin ? 5 : 6;

    // Outline silhouette
    px(5, 1, 6, 5, '#000000');
    // Helmet dome + logo stripe + visor skin
    px(5, 1, 5, 4, 'rgb(255,0,0)');
    px(6, 1, 3, 1, 'rgb(128,0,0)');
    px(8, 3, 2, 2, 'rgb(0,0,255)');
    px(9, 4, 2, 1, '#e5e7eb'); // facemask bar

    // Shoulders & Jersey torso
    px(4 + ox, 5, bodyW + 2, 6, '#000000');
    px(5 + ox, 5, bodyW, 5, 'rgb(128,128,255)');
    // Sleeves & arms
    px(3 + ox, 6 + armShift, 2, 3, 'rgb(128,128,128)');
    px(3 + ox, 9 + armShift, 2, 1, 'rgb(0,0,255)');
    px(5 + ox + bodyW, 6 - armShift, 2, 3, 'rgb(128,128,128)');
    px(5 + ox + bodyW, 9 - armShift, 2, 1, 'rgb(0,0,255)');

    if (hasBall) {
      px(9, 7, 4, 3, '#7c2d12');
      px(10, 8, 2, 1, '#ffffff');
    }

    // Pants + stripe
    px(5 + ox, 10, bodyW, 2, 'rgb(255,0,255)');
    px(5 + ox, 11, bodyW, 1, 'rgb(128,0,128)');
    px(6 + ox, 10, 1, 2, 'rgb(0,0,128)');

    // Socks + cleats
    px(5 + legShift, 12, 2, 2, 'rgb(0,255,0)');
    px(9 - legShift, 12, 2, 2, 'rgb(0,255,0)');
    px(5 + legShift, 14, 3, 2, 'rgb(255,255,0)');
    px(9 - legShift, 14, 3, 2, 'rgb(255,255,0)');
    return true;
  }

  // 5. Player & Coach Bust Portraits (32x36 keyed for portraitColors)
  if (
    spriteName.startsWith('spr_light_') ||
    spriteName.startsWith('spr_mix_') ||
    spriteName.startsWith('spr_dark_') ||
    spriteName.startsWith('spr_coaches_')
  ) {
    const isCoach = spriteName.startsWith('spr_coaches_');
    const seedVal = styleSeed !== undefined ? styleSeed : frameIdx;
    const styleHash =
      (spriteName.split('').reduce((acc, c) => acc + c.charCodeAt(0) * 7, 0) + seedVal * 17) >>> 0;

    // Skin palette matching spr_light / spr_mix / spr_dark sheets
    let skinMain = '#f1c29b';
    let skinDark = '#d19b72';
    if (spriteName.startsWith('spr_mix_')) {
      skinMain = '#c68642';
      skinDark = '#9e652b';
    } else if (spriteName === 'spr_dark_001' || spriteName === 'spr_dark_002' || spriteName === 'spr_dark_003' || spriteName === 'spr_dark_004') {
      skinMain = '#8d5524';
      skinDark = '#6b3e17';
    } else if (spriteName.startsWith('spr_dark_')) {
      skinMain = '#5c3818';
      skinDark = '#3f250d';
    } else if (spriteName === 'spr_light_002') {
      skinMain = '#e0ac82';
      skinDark = '#ba855c';
    }

    const scaleX = w / 32;
    const scaleY = h / 36;
    const p = (x: number, y: number, pw: number, ph: number, col: string) => {
      px(x * scaleX, y * scaleY, Math.max(1, pw * scaleX), Math.max(1, ph * scaleY), col);
    };

    // Jersey / Coach polo bust (y=26..36)
    p(4, 27, 24, 9, '#000000');
    p(5, 28, 22, 8, 'rgb(0,255,0)'); // Jersey shirt
    // Collar / trim (keyed rgb(255,0,255))
    p(10, 27, 12, 3, 'rgb(255,0,255)');
    p(12, 29, 8, 2, 'rgb(255,0,255)');
    // Shoulder numbers / coach collar V
    p(13, 27, 6, 2, skinDark);

    // Neck + chin shadow
    p(12, 22, 8, 6, skinMain);
    p(12, 22, 8, 2, skinDark);

    // Head silhouette + outline
    p(8, 7, 16, 16, '#000000');
    p(9, 8, 14, 14, skinMain);
    p(7, 13, 2, 4, skinDark); // left ear
    p(23, 13, 2, 4, skinDark); // right ear
    p(10, 20, 12, 2, skinDark); // jawline shading

    // Hair key (rgb(255,0,0) -> replaced by hairColor!)
    const hairStyle = seedVal % 12;
    const beardStyle = Math.floor(seedVal / 12) % 5;
    const hasHeadband = !isCoach && (seedVal >= 96 || Math.floor(seedVal / 60) % 2 === 1);

    if (isCoach) {
      // Coach baseball visor/cap
      p(8, 5, 16, 6, 'rgb(255,0,0)');
      p(9, 9, 18, 2, 'rgb(255,0,255)');
      p(14, 6, 4, 2, '#FFFFFF');
    } else {
      switch (hairStyle) {
        case 0: // Classic fade
          p(9, 6, 14, 4, 'rgb(255,0,0)');
          p(9, 9, 2, 4, 'rgb(255,0,0)');
          p(21, 9, 2, 4, 'rgb(255,0,0)');
          break;
        case 1: // Tall high-top fade
          p(9, 3, 14, 7, 'rgb(255,0,0)');
          p(11, 2, 10, 2, 'rgb(255,0,0)');
          break;
        case 2: // Swoop side part
          p(9, 5, 15, 5, 'rgb(255,0,0)');
          p(19, 9, 4, 4, 'rgb(255,0,0)');
          break;
        case 3: // Spiky
          p(9, 6, 14, 3, 'rgb(255,0,0)');
          p(10, 4, 2, 2, 'rgb(255,0,0)');
          p(14, 3, 3, 3, 'rgb(255,0,0)');
          p(19, 4, 2, 2, 'rgb(255,0,0)');
          break;
        case 4: // Full rounded Afro
          p(7, 4, 18, 8, 'rgb(255,0,0)');
          p(7, 9, 3, 6, 'rgb(255,0,0)');
          p(22, 9, 3, 6, 'rgb(255,0,0)');
          break;
        case 5: // Clean Buzz / Bald highlight
          p(10, 7, 12, 2, 'rgb(255,0,0)');
          break;
        case 6: // Dreadlocks / Long Locks
          p(8, 6, 16, 4, 'rgb(255,0,0)');
          p(6, 9, 3, 14, 'rgb(255,0,0)');
          p(23, 9, 3, 14, 'rgb(255,0,0)');
          break;
        case 7: // Mohawk
          p(13, 2, 6, 7, 'rgb(255,0,0)');
          break;
        case 8: // Flat top wide
          p(8, 4, 16, 5, 'rgb(255,0,0)');
          break;
        case 9: // Curly top
          p(8, 5, 16, 5, 'rgb(255,0,0)');
          p(10, 4, 3, 2, 'rgb(255,0,0)');
          p(15, 4, 3, 2, 'rgb(255,0,0)');
          p(20, 4, 2, 2, 'rgb(255,0,0)');
          break;
        case 10: // Flow shoulder cut
          p(8, 6, 16, 4, 'rgb(255,0,0)');
          p(7, 10, 2, 11, 'rgb(255,0,0)');
          p(23, 10, 2, 11, 'rgb(255,0,0)');
          break;
        default: // Receding temple / Veteran
          p(11, 6, 10, 3, 'rgb(255,0,0)');
          p(9, 10, 2, 4, 'rgb(255,0,0)');
          p(21, 10, 2, 4, 'rgb(255,0,0)');
          break;
      }
    }

    if (hasHeadband) {
      p(8, 9, 16, 2, 'rgb(255,0,255)');
    }

    // Eyebrows + Eyes
    p(11, 12, 3, 1, 'rgb(255,0,0)');
    p(18, 12, 3, 1, 'rgb(255,0,0)');
    p(12, 14, 2, 2, '#0F172A');
    p(18, 14, 2, 2, '#0F172A');
    if (isCoach && styleHash % 2 === 0) {
      // Classic coach dark glasses frame
      p(10, 13, 5, 4, '#000000');
      p(17, 13, 5, 4, '#000000');
      p(15, 14, 2, 1, '#000000');
      p(11, 14, 3, 2, '#1E293B');
      p(18, 14, 3, 2, '#1E293B');
    }

    // Nose & Mouth
    p(15, 15, 2, 2, skinDark);
    p(14, 19, 4, 1, '#7c2d12');

    // Facial hair variants (keyed rgb(255,0,0))
    if (beardStyle === 1) {
      // Mustache
      p(13, 17, 6, 2, 'rgb(255,0,0)');
    } else if (beardStyle === 2) {
      // Goatee
      p(13, 17, 6, 1, 'rgb(255,0,0)');
      p(13, 19, 6, 3, 'rgb(255,0,0)');
    } else if (beardStyle === 3) {
      // Full beard
      p(9, 16, 2, 5, 'rgb(255,0,0)');
      p(21, 16, 2, 5, 'rgb(255,0,0)');
      p(10, 18, 12, 4, 'rgb(255,0,0)');
      p(14, 19, 4, 1, '#7c2d12');
    } else if (beardStyle === 4) {
      // Chinstrap
      p(9, 15, 1, 6, 'rgb(255,0,0)');
      p(22, 15, 1, 6, 'rgb(255,0,0)');
      p(10, 21, 12, 1, 'rgb(255,0,0)');
    }

    return true;
  }

  return false;
}

export function loadRetroAtlas(): Promise<boolean> {
  if (loadedReady && atlasCache) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const res = await fetch('/retrobowl/atlas.json');
      atlasCache = (await res.json()) as AtlasData;

      await Promise.all(
        [0, 1, 2, 3].map(
          (tpIdx) =>
            new Promise<void>((resolve, reject) => {
              const img = new Image();
              img.onload = () => {
                texturePages[tpIdx] = img;
                resolve();
              };
              img.onerror = () => reject(new Error(`Failed loading texture page ${tpIdx}`));
              img.src = `/retrobowl/RetroBowl_texture_${tpIdx}.png`;
            })
        )
      );

      loadedReady = true;
      listeners.forEach((cb) => cb());
      return true;
    } catch {
      return false;
    }
  })();

  return loadPromise;
}

export function useRetroAtlasReady(): boolean {
  const [ready, setReady] = useState(loadedReady);
  useEffect(() => {
    if (loadedReady) {
      setReady(true);
      return;
    }
    const cb = () => setReady(true);
    listeners.add(cb);
    loadRetroAtlas();
    return () => {
      listeners.delete(cb);
    };
  }, []);
  return ready;
}

export function getAtlasSprite(name: string): AtlasSprite | null {
  return atlasCache?.sprites[name] ?? null;
}

/**
 * Extracts a frame into an offscreen full-size (ow x oh) canvas,
 * falling back cleanly to 16-bit procedural pixel sprites if the backing texture region is empty,
 * then applying Retro Bowl's exact sh_ColorReplaceBlend shader or solid color tint.
 */
export function getProcessedFrameCanvas(
  spriteName: string,
  frameIdx: number,
  opts?: {
    fieldPalette?: FieldColorPalette;
    portraitColors?: PortraitColors;
    tint?: string;
    styleSeed?: number;
  }
): { canvas: HTMLCanvasElement; sprite: AtlasSprite } | null {
  const sprite = atlasCache?.sprites[spriteName];
  if (!sprite || sprite.frames.length === 0) return null;

  const safeIdx = ((frameIdx % sprite.frames.length) + sprite.frames.length) % sprite.frames.length;
  const f = sprite.frames[safeIdx];
  const page = texturePages[f.tp];
  if (!page) return null;

  const keyParts = [spriteName, safeIdx, opts?.styleSeed ?? ''];
  if (opts?.fieldPalette) {
    const u = opts.fieldPalette.uniform;
    keyParts.push(
      'F',
      u.helmet,
      u.logo,
      u.shirt,
      u.sleeve,
      u.pants,
      u.stripe,
      u.socks1,
      u.socks2,
      opts.fieldPalette.skin,
      opts.fieldPalette.cleats ?? '#18181b'
    );
  } else if (opts?.portraitColors) {
    const p = opts.portraitColors;
    keyParts.push('P', p.helmet, p.shirt, p.pants, p.pantsB ?? '', p.cleats ?? '');
  } else if (opts?.tint) {
    keyParts.push('T', opts.tint);
  }
  const cacheKey = keyParts.join('|');

  const cached = spriteCanvasCache.get(cacheKey);
  if (cached) return { canvas: cached, sprite };

  const outW = Math.max(1, f.ow || sprite.w || f.w);
  const outH = Math.max(1, f.oh || sprite.h || f.h);
  const off = document.createElement('canvas');
  off.width = outW;
  off.height = outH;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(page, f.x, f.y, f.w, f.h, f.xo, f.yo, f.cw || f.w, f.ch || f.h);

  // Check if texture backing pixels are blank (y >= 512 on truncated atlases)
  const rawCheck = ctx.getImageData(0, 0, outW, outH).data;
  let opaqueCount = 0;
  for (let i = 3; i < rawCheck.length; i += 4) {
    if (rawCheck[i] > 10) {
      opaqueCount++;
      if (opaqueCount >= 4) break;
    }
  }
  if (opaqueCount < 4) {
    ctx.clearRect(0, 0, outW, outH);
    renderProceduralRetroSprite(ctx, spriteName, safeIdx, outW, outH, opts?.styleSeed);
  }

  // Apply Retro Bowl sh_ColorReplaceBlend if fieldPalette or portraitColors provided
  if (opts?.fieldPalette) {
    const u = opts.fieldPalette.uniform;
    const repHelmet = hexToRgb(u.helmet);
    const repLogo = hexToRgb(u.logo);
    const repShirt = hexToRgb(u.shirt);
    const repSleeve = hexToRgb(u.sleeve);
    const repPants = hexToRgb(u.pants);
    const repPantsB = darkenRgb(repPants, 0.78);
    const repStripe = hexToRgb(u.stripe);
    const repSocks = hexToRgb(u.socks1);
    const repSocksB = hexToRgb(u.socks2);
    const repSkin = hexToRgb(opts.fieldPalette.skin);
    const repCleats = hexToRgb(opts.fieldPalette.cleats ?? '#18181b');

    const imgData = ctx.getImageData(0, 0, outW, outH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 245) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      let rep: [number, number, number] | null = null;
      if (matchColor(r, g, b, 128, 128, 255)) rep = repShirt;
      else if (matchColor(r, g, b, 0, 0, 255)) rep = repSkin;
      else if (matchColor(r, g, b, 255, 0, 0)) rep = repHelmet;
      else if (matchColor(r, g, b, 255, 0, 255)) rep = repPants;
      else if (matchColor(r, g, b, 128, 0, 128)) rep = repPantsB;
      else if (matchColor(r, g, b, 0, 0, 128)) rep = repStripe;
      else if (matchColor(r, g, b, 0, 255, 0)) rep = repSocks;
      else if (matchColor(r, g, b, 0, 128, 0)) rep = repSocksB;
      else if (matchColor(r, g, b, 255, 255, 0)) rep = repCleats;
      else if (matchColor(r, g, b, 128, 128, 128)) rep = repSleeve;
      else if (matchColor(r, g, b, 128, 0, 0)) rep = repLogo;
      if (rep) {
        d[i] = rep[0];
        d[i + 1] = rep[1];
        d[i + 2] = rep[2];
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (opts?.portraitColors) {
    const repHelmet = hexToRgb(opts.portraitColors.helmet);
    const repShirt = hexToRgb(opts.portraitColors.shirt);
    const repPants = hexToRgb(opts.portraitColors.pants);
    const repPantsB = opts.portraitColors.pantsB ? hexToRgb(opts.portraitColors.pantsB) : null;
    const repCleats = opts.portraitColors.cleats ? hexToRgb(opts.portraitColors.cleats) : null;

    const imgData = ctx.getImageData(0, 0, outW, outH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 245) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      let rep: [number, number, number] | null = null;
      if (matchColor(r, g, b, 255, 0, 0)) rep = repHelmet;
      else if (matchColor(r, g, b, 0, 255, 0)) rep = repShirt;
      else if (matchColor(r, g, b, 255, 0, 255)) rep = repPants;
      else if (repPantsB && matchColor(r, g, b, 0, 255, 255)) rep = repPantsB;
      else if (repCleats && matchColor(r, g, b, 255, 255, 0)) rep = repCleats;
      if (rep) {
        d[i] = rep[0];
        d[i + 1] = rep[1];
        d[i + 2] = rep[2];
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (opts?.tint) {
    const [tr, tg, tb] = hexToRgb(opts.tint);
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      d[i] = Math.round((d[i] * tr) / 255);
      d[i + 1] = Math.round((d[i + 1] * tg) / 255);
      d[i + 2] = Math.round((d[i + 2] * tb) / 255);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  spriteCanvasCache.set(cacheKey, off);
  return { canvas: off, sprite };
}

/**
 * Draws a Retro Bowl sprite onto a target 2D Canvas respecting xOrigin/yOrigin,
 * scale, horizontal flip, rotation, and alpha.
 */
export function drawRetroSprite(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  frameIdx: number,
  x: number,
  y: number,
  scaleX = 2,
  scaleY = 2,
  opts?: {
    fieldPalette?: FieldColorPalette;
    portraitColors?: PortraitColors;
    tint?: string;
    alpha?: number;
    rotationRad?: number;
    ignoreOrigin?: boolean;
    styleSeed?: number;
  }
): boolean {
  const res = getProcessedFrameCanvas(spriteName, frameIdx, opts);
  if (!res) return false;
  const { canvas, sprite } = res;
  const ox = opts?.ignoreOrigin ? 0 : sprite.xOrigin;
  const oy = opts?.ignoreOrigin ? 0 : sprite.yOrigin;

  ctx.save();
  if (opts?.alpha !== undefined && opts.alpha < 1) {
    ctx.globalAlpha = opts.alpha;
  }
  ctx.translate(Math.round(x), Math.round(y));
  if (opts?.rotationRad) {
    ctx.rotate(opts.rotationRad);
  }
  ctx.scale(scaleX, scaleY);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, -ox, -oy);
  ctx.restore();
  return true;
}

/**
 * Draws a raw un-transformed texture entry directly (fast path for 1300x237 spr_field / spr_fieldfans).
 */
export function drawRetroSpriteFast(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  frameIdx: number,
  x: number,
  y: number,
  scaleX = 2,
  scaleY = 2
): boolean {
  const sprite = atlasCache?.sprites[spriteName];
  if (!sprite || sprite.frames.length === 0) return false;
  const safeIdx = ((frameIdx % sprite.frames.length) + sprite.frames.length) % sprite.frames.length;
  const f = sprite.frames[safeIdx];
  const page = texturePages[f.tp];
  if (!page) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    page,
    f.x,
    f.y,
    f.w,
    f.h,
    Math.round(x + f.xo * scaleX),
    Math.round(y + f.yo * scaleY),
    Math.round((f.cw || f.w) * scaleX),
    Math.round((f.ch || f.h) * scaleY)
  );
  return true;
}

export const ALL_RETRO_FACE_SHEETS = [
  'spr_light_001',
  'spr_light_002',
  'spr_light_003',
  'spr_mix_001',
  'spr_dark_001',
  'spr_dark_002',
  'spr_dark_003',
  'spr_dark_004',
  'spr_dark_005',
  'spr_dark_006',
  'spr_dark_007',
  'spr_dark_008',
] as const;

export const ALL_COACH_FACE_SHEETS = [
  'spr_coaches_01',
  'spr_coaches_02',
  'spr_coaches_03',
  'spr_coaches_04',
] as const;

export const TOTAL_RETRO_PLAYER_FACES = ALL_RETRO_FACE_SHEETS.length * 8; // 96 faces (8 pages x 12)
export const TOTAL_RETRO_COACH_FACES = ALL_COACH_FACE_SHEETS.length * 9; // 36 coach faces (3 pages x 12)

/**
 * Maps faceStyle cleanly across ALL 96 authentic Retro Bowl player faces
 * (12 sheets x 8 frames = 8 full pages of 12 faces) with NO skin or hair filter.
 */
export function getRetroPortraitSprite(_skinTone: string, faceStyle: number): {
  spriteName: string;
  frame: number;
} {
  const raw = Math.round(Number(faceStyle) || 0);
  const idx = ((raw % TOTAL_RETRO_PLAYER_FACES) + TOTAL_RETRO_PLAYER_FACES) % TOTAL_RETRO_PLAYER_FACES;
  const sheetIdx = Math.floor(idx / 8);
  const frame = idx % 8;
  return {
    spriteName: ALL_RETRO_FACE_SHEETS[sheetIdx],
    frame,
  };
}

/**
 * Maps faceStyle cleanly across ALL 36 authentic Retro Bowl coach portraits (4 sheets x 9 frames).
 */
export function getRetroCoachSprite(faceStyle: number): {
  spriteName: string;
  frame: number;
} {
  const raw = Math.round(Number(faceStyle) || 0);
  const idx = ((raw % TOTAL_RETRO_COACH_FACES) + TOTAL_RETRO_COACH_FACES) % TOTAL_RETRO_COACH_FACES;
  const sheetIdx = Math.floor(idx / 9);
  const frame = idx % 9;
  return {
    spriteName: ALL_COACH_FACE_SHEETS[sheetIdx],
    frame,
  };
}
