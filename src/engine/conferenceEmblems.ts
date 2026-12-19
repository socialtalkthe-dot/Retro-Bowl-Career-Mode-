import { CareerEra } from '../types/career';

interface EmblemPalette {
  label: string;
  bg: string;
  fg: string;
  border: string;
}

function resolveEmblemPalette(
  conference: string,
  era?: CareerEra,
  subdivision?: string
): EmblemPalette {
  const up = (conference || '').toUpperCase();
  if (up.includes('SEC')) {
    return { label: 'SEC', bg: '#002D72', fg: '#FFD046', border: '#FFD046' };
  }
  if (up.includes('BIG TEN') || up === 'B1G') {
    return { label: 'B1G', bg: '#0088CE', fg: '#FFFFFF', border: '#FFFFFF' };
  }
  if (up.includes('BIG 12') || up === 'XII') {
    return { label: 'XII', bg: '#C8102E', fg: '#FFFFFF', border: '#FFFFFF' };
  }
  if (up.includes('ACC')) {
    return { label: 'ACC', bg: '#013CA6', fg: '#FFFFFF', border: '#A5ACAF' };
  }
  if (up.includes('PAC')) {
    return { label: 'PAC', bg: '#004B8D', fg: '#FFFFFF', border: '#FFFFFF' };
  }
  if (up.includes('SUN BELT') || up === 'SBC') {
    return { label: 'SBC', bg: '#0A2240', fg: '#F5B335', border: '#F5B335' };
  }
  if (up.includes('C-USA') || up.includes('CUSA') || up.includes('CONFERENCE USA')) {
    return { label: 'CUSA', bg: '#0C2340', fg: '#E03A3E', border: '#FFFFFF' };
  }
  if (up.includes('MOUNTAIN') || up === 'MW' || up === 'MWC') {
    return { label: 'MW', bg: '#4B2E83', fg: '#FFFFFF', border: '#B3A369' };
  }
  if (up.includes('MAC')) {
    return { label: 'MAC', bg: '#005A31', fg: '#FFFFFF', border: '#E8C14B' };
  }
  if (up.includes('AMERICAN') || up === 'AAC') {
    return { label: 'AAC', bg: '#0C2340', fg: '#38BDF8', border: '#C8102E' };
  }
  if (up.includes('INDEP') || up === 'IND') {
    return { label: 'IND', bg: '#0C2340', fg: '#FFFFFF', border: '#E8C14B' };
  }
  if (up.includes('AFC')) {
    return { label: 'AFC', bg: '#D50A0A', fg: '#FFFFFF', border: '#FFFFFF' };
  }
  if (up.includes('NFC')) {
    return { label: 'NFC', bg: '#013369', fg: '#FFFFFF', border: '#FFFFFF' };
  }
  if (subdivision === 'FCS') {
    return { label: 'FCS', bg: '#0F2A4D', fg: '#E8C14B', border: '#FFFFFF' };
  }
  if (subdivision === 'D2') {
    return { label: 'D2', bg: '#1E293B', fg: '#38BDF8', border: '#FFFFFF' };
  }
  if (era === 'HIGH_SCHOOL') {
    return { label: 'HS', bg: '#1E3A8A', fg: '#E8C14B', border: '#FFFFFF' };
  }
  if (era === 'COLLEGE') {
    return { label: 'CFB', bg: '#062B66', fg: '#FFFFFF', border: '#E8C14B' };
  }
  return { label: 'PRO', bg: '#013369', fg: '#FFFFFF', border: '#FFFFFF' };
}

const emblemCache = new Map<string, HTMLCanvasElement>();

export function getConferenceEmblemCanvas(
  conference: string,
  era?: CareerEra,
  subdivision?: string
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${conference}|${era || ''}|${subdivision || ''}`;
  const existing = emblemCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pal = resolveEmblemPalette(conference, era, subdivision);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(1, 1, 30, 30);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 28, 28);

  ctx.fillStyle = pal.fg;
  ctx.font =
    pal.label.length >= 4
      ? 'bold 8px "8-bit Operator+ 8", monospace'
      : 'bold 10px "8-bit Operator+ 8", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pal.label, 16, 17);

  emblemCache.set(key, canvas);
  return canvas;
}
