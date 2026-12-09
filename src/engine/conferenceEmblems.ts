import { CareerEra } from '../types/career';

export type ConferenceEmblemKey =
  | 'AAC'
  | 'ACC'
  | 'BIG10'
  | 'BIG12'
  | 'CUSA'
  | 'MAC'
  | 'MWC'
  | 'PAC12'
  | 'SEC'
  | 'SBC'
  | 'FCS'
  | 'D2'
  | 'AFC'
  | 'NFC'
  | 'HS'
  | 'CFB'
  | 'IND';

interface SpriteCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Exact measured pixel bounding boxes in public/assets/aistudio/image_6a301d4d.png (702x652)
const SHEET_URL = '/assets/aistudio/image_6a301d4d.png';
const SHEET_CROPS: Record<
  'AAC' | 'ACC' | 'BIG10' | 'BIG12' | 'CUSA' | 'MAC' | 'MWC' | 'PAC12' | 'SEC',
  SpriteCropRect
> = {
  AAC: { x: 31, y: 0, w: 177, h: 196 },
  ACC: { x: 233, y: 52, w: 217, h: 90 },
  BIG10: { x: 460, y: 59, w: 205, h: 90 },
  BIG12: { x: 11, y: 254, w: 217, h: 129 },
  CUSA: { x: 233, y: 288, w: 217, h: 68 },
  MAC: { x: 454, y: 214, w: 211, h: 216 },
  MWC: { x: 31, y: 441, w: 177, h: 198 },
  PAC12: { x: 267, y: 435, w: 149, h: 216 },
  SEC: { x: 454, y: 435, w: 217, h: 216 },
};

const CANVAS_CACHE = new Map<ConferenceEmblemKey, HTMLCanvasElement>();
const DATA_URL_CACHE = new Map<ConferenceEmblemKey, string>();
let sheetLoaded = false;
let sheetPromise: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

export function resolveConferenceKey(
  conference?: string,
  era?: CareerEra | string,
  subdivision?: string
): ConferenceEmblemKey {
  const raw = (conference || '').trim().toUpperCase();
  if (raw === 'AFC' || raw.startsWith('AFC ')) return 'AFC';
  if (raw === 'NFC' || raw.startsWith('NFC ')) return 'NFC';
  if (raw.includes('SEC') || raw.includes('SOUTHEASTERN')) return 'SEC';
  if (raw.includes('BIG TEN') || raw === 'B1G' || raw === 'BIG10') return 'BIG10';
  if (raw.includes('BIG 12') || raw === 'XII' || raw === 'BIG12') return 'BIG12';
  if (raw === 'ACC' || raw.includes('ATLANTIC COAST')) return 'ACC';
  if (raw.includes('PAC-12') || raw.includes('PAC 12') || raw.includes('PAC-4') || raw === 'PAC') return 'PAC12';
  if (raw.includes('MOUNTAIN WEST') || raw === 'MW' || raw === 'MWC') return 'MWC';
  if (raw === 'MAC' || raw.includes('MID-AMERICAN')) return 'MAC';
  if (raw.includes('C-USA') || raw === 'CUSA' || raw.includes('CONFERENCE USA')) return 'CUSA';
  if (raw === 'AAC' || raw.includes('AMERICAN')) return 'AAC';
  if (raw.includes('SUN BELT') || raw === 'SBC') return 'SBC';
  if (raw.includes('INDEPENDENT') || raw === 'IND') return 'IND';

  const sub = (subdivision || '').trim().toUpperCase();
  if (sub === 'FCS' || raw === 'FCS' || raw.includes('MISSOURI VALLEY') || raw.includes('BIG SKY') || raw.includes('CAA') || raw.includes('IVY') || raw.includes('SWAC') || raw.includes('MEAC') || raw.includes('PATRIOT') || raw.includes('SOUTHLAND') || raw.includes('SOCON') || raw.includes('UAC') || raw.includes('OHIO VALLEY') || raw.includes('NEC') || raw.includes('PIONEER')) {
    return 'FCS';
  }
  if (sub === 'D2' || raw === 'D2' || raw.includes('SIAC') || raw.includes('GLIAC') || raw.includes('GSC') || raw.includes('LSC') || raw.includes('MIAA') || raw.includes('NSIC') || raw.includes('PSAC') || raw.includes('RMAC') || raw.includes('CIAA') || raw.includes('GNAC') || raw.includes('GMAC') || raw.includes('GLVC') || raw.includes('MEC') || raw.includes('NE10') || raw.includes('GAC') || raw.includes('SAC')) {
    return 'D2';
  }
  if (era === 'HIGH_SCHOOL' || raw.includes('HS') || raw.includes('STATE')) return 'HS';
  if (era === 'NFL' || raw === 'PRO') return 'AFC';
  if (era === 'COLLEGE' || raw === 'CFB') return 'CFB';
  return 'CFB';
}

function isMatteBackgroundPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 20) return true;
  // Measured matte pixel on image_6a301d4d.png is rgb(41, 41, 45)
  const diff = Math.abs(r - 41) + Math.abs(g - 41) + Math.abs(b - 45);
  return diff <= 36 && Math.max(r, g, b) < 76;
}

function sliceSheetRegion(img: HTMLImageElement, rect: SpriteCropRect): HTMLCanvasElement {
  const work = document.createElement('canvas');
  work.width = rect.w;
  work.height = rect.h;
  const wCtx = work.getContext('2d');
  const out = document.createElement('canvas');
  out.width = 64;
  out.height = 64;
  const oCtx = out.getContext('2d');
  if (!wCtx || !oCtx) return out;

  wCtx.imageSmoothingEnabled = false;
  wCtx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);

  const imgData = wCtx.getImageData(0, 0, rect.w, rect.h);
  const d = imgData.data;
  const total = rect.w * rect.h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= rect.w || py >= rect.h) return;
    const idx = py * rect.w + px;
    if (visited[idx]) return;
    const off = idx * 4;
    if (isMatteBackgroundPixel(d[off], d[off + 1], d[off + 2], d[off + 3])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < rect.w; x++) {
    tryPush(x, 0);
    tryPush(x, rect.h - 1);
  }
  for (let y = 0; y < rect.h; y++) {
    tryPush(0, y);
    tryPush(rect.w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    d[cur * 4 + 3] = 0;
    const cx = cur % rect.w;
    const cy = Math.floor(cur / rect.w);
    tryPush(cx + 1, cy);
    tryPush(cx - 1, cy);
    tryPush(cx, cy + 1);
    tryPush(cx, cy - 1);
  }
  wCtx.putImageData(imgData, 0, 0);

  // Fit inside 58x58 centered on 64x64 with crisp nearest-neighbor scaling
  const scale = Math.min(58 / rect.w, 58 / rect.h);
  const dw = Math.max(1, Math.round(rect.w * scale));
  const dh = Math.max(1, Math.round(rect.h * scale));
  const dx = Math.round((64 - dw) / 2);
  const dy = Math.round((64 - dh) / 2);
  oCtx.imageSmoothingEnabled = false;
  oCtx.drawImage(work, 0, 0, rect.w, rect.h, dx, dy, dw, dh);
  return out;
}

function buildFallbackPixelEmblem(key: ConferenceEmblemKey): HTMLCanvasElement {
  const cvs = document.createElement('canvas');
  cvs.width = 64;
  cvs.height = 64;
  const ctx = cvs.getContext('2d');
  if (!ctx) return cvs;
  ctx.imageSmoothingEnabled = false;

  const drawShield = (fill: string, border: string, band: string, label: string, subStars = false) => {
    // 2px crisp black outer outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(8, 6, 48, 36);
    ctx.fillRect(12, 42, 40, 8);
    ctx.fillRect(18, 50, 28, 6);
    ctx.fillRect(24, 56, 16, 4);

    // 2px white/accent frame
    ctx.fillStyle = border;
    ctx.fillRect(10, 8, 44, 32);
    ctx.fillRect(14, 40, 36, 8);
    ctx.fillRect(20, 48, 24, 6);
    ctx.fillRect(26, 54, 12, 3);

    // Interior fill
    ctx.fillStyle = fill;
    ctx.fillRect(14, 12, 36, 26);
    ctx.fillRect(18, 38, 28, 8);
    ctx.fillRect(24, 46, 16, 6);

    // Horizontal ribbon band
    ctx.fillStyle = band;
    ctx.fillRect(14, 14, 36, 8);

    if (subStars) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(20, 16, 4, 4);
      ctx.fillRect(30, 16, 4, 4);
      ctx.fillRect(40, 16, 4, 4);
    }

    ctx.fillStyle = '#000000';
    ctx.font = `bold ${label.length >= 4 ? 13 : 16}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 33, 35);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, 32, 34);
  };

  switch (key) {
    case 'AFC':
      // Classic bold Red/White AFC conference mark with 3 blue/white stars
      ctx.fillStyle = '#000000';
      ctx.fillRect(10, 8, 44, 48);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(12, 10, 40, 44);
      ctx.fillStyle = '#D50A0A';
      ctx.fillRect(14, 12, 36, 40);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(18, 16, 28, 32);
      ctx.fillStyle = '#D50A0A';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', 29, 34);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(40, 18, 5, 5);
      ctx.fillRect(40, 29, 5, 5);
      ctx.fillRect(40, 40, 5, 5);
      break;
    case 'NFC':
      // Classic bold Royal Blue/White NFC conference mark with 3 red stars
      ctx.fillStyle = '#000000';
      ctx.fillRect(10, 8, 44, 48);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(12, 10, 40, 44);
      ctx.fillStyle = '#013369';
      ctx.fillRect(14, 12, 36, 40);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(18, 16, 28, 32);
      ctx.fillStyle = '#013369';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', 29, 34);
      ctx.fillStyle = '#D50A0A';
      ctx.fillRect(40, 18, 5, 5);
      ctx.fillRect(40, 29, 5, 5);
      ctx.fillRect(40, 40, 5, 5);
      break;
    case 'SBC':
      drawShield('#002D72', '#FFFFFF', '#E8C14B', 'SBC', false);
      break;
    case 'FCS':
      drawShield('#041E42', '#FFFFFF', '#0077C8', 'FCS', true);
      break;
    case 'D2':
      drawShield('#7F1D1D', '#FFFFFF', '#E8C14B', 'D2', false);
      break;
    case 'HS':
      drawShield('#062B66', '#FFFFFF', '#E8C14B', 'HS', true);
      break;
    case 'IND':
      drawShield('#1E293B', '#FFFFFF', '#CBD5E1', 'IND', true);
      break;
    default:
      drawShield('#1E40AF', '#FFFFFF', '#E8C14B', key, true);
      break;
  }
  return cvs;
}

export function preloadConferenceEmblems(): Promise<boolean> {
  if (sheetLoaded) return Promise.resolve(true);
  if (sheetPromise) return sheetPromise;

  sheetPromise = new Promise<boolean>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(false);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        (Object.keys(SHEET_CROPS) as Array<keyof typeof SHEET_CROPS>).forEach((key) => {
          const cvs = sliceSheetRegion(img, SHEET_CROPS[key]);
          CANVAS_CACHE.set(key, cvs);
          DATA_URL_CACHE.set(key, cvs.toDataURL('image/png'));
        });
        sheetLoaded = true;
        listeners.forEach((cb) => cb());
        resolve(true);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = SHEET_URL;
  });

  return sheetPromise;
}

// Kick off preload immediately in browser environments
if (typeof window !== 'undefined') {
  preloadConferenceEmblems();
}

export function getConferenceEmblemCanvas(
  conference?: string,
  era?: CareerEra | string,
  subdivision?: string
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = resolveConferenceKey(conference, era, subdivision);
  const existing = CANVAS_CACHE.get(key);
  if (existing) return existing;

  const built = buildFallbackPixelEmblem(key);
  CANVAS_CACHE.set(key, built);
  DATA_URL_CACHE.set(key, built.toDataURL('image/png'));
  return built;
}

export function getConferenceEmblemDataUrl(
  conference?: string,
  era?: CareerEra | string,
  subdivision?: string
): string {
  if (typeof document === 'undefined') return '';
  const key = resolveConferenceKey(conference, era, subdivision);
  if (!DATA_URL_CACHE.has(key)) {
    getConferenceEmblemCanvas(conference, era, subdivision);
  }
  return DATA_URL_CACHE.get(key) ?? '';
}

export function subscribeConferenceEmblems(cb: () => void): () => void {
  listeners.add(cb);
  preloadConferenceEmblems();
  return () => {
    listeners.delete(cb);
  };
}
