import { LeagueTeam } from '../types/career';

const CREST_CACHE = new Map<string, string>();

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function contrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170 ? '#0b1220' : '#ffffff';
}

type MotifKind = 'BIRD' | 'CAT' | 'KNIGHT' | 'BOLT' | 'STAR' | 'VARSITY';

function detectMotif(mascot: string, seed: number): MotifKind {
  const m = mascot.toLowerCase();
  if (/eagle|hawk|falcon|raven|owl|cardinal|bluejay|jay|condor|osprey|seahawk|pelican|crow|duck/.test(m)) {
    return 'BIRD';
  }
  if (/tiger|lion|panther|cougar|wildcat|bobcat|jaguar|bear|wolf|husky|bulldog|dog|wolverine|coyote|lynx|ram|bull|mustang|bronco|stallion/.test(m)) {
    return 'CAT';
  }
  if (/knight|warrior|spartan|trojan|viking|pirate|buccaneer|raider|titan|crusader|cavalier|patriot|rebel|giant|guardian|sentinel/.test(m)) {
    return 'KNIGHT';
  }
  if (/bolt|lightning|charger|thunder|storm|flash|comet|rocket|flare|flame|dragon|phoenix|demon|devil|blazer/.test(m)) {
    return 'BOLT';
  }
  if (/star|cowboy|ranger|sheriff|marshal|captain|admiral|general|king|royal|monarch|saint/.test(m)) {
    return 'STAR';
  }
  const list: MotifKind[] = ['VARSITY', 'BIRD', 'CAT', 'KNIGHT', 'BOLT', 'STAR'];
  return list[seed % list.length];
}

function drawMotifPixels(
  ctx: CanvasRenderingContext2D,
  motif: MotifKind,
  accent: string,
  trim: string,
  ox: number,
  oy: number
): void {
  // Draws a crisp 16x10 16-bit emblem in top half of crest (2px per pixel = 32x20 box)
  const px = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * 2, oy + gy * 2, w * 2, h * 2);
  };

  if (motif === 'BIRD') {
    // Winged Eagle silhouette
    px(1, 2, 4, 2, accent);
    px(11, 2, 4, 2, accent);
    px(2, 4, 4, 2, trim);
    px(10, 4, 4, 2, trim);
    px(6, 1, 4, 6, trim);
    px(7, 2, 2, 2, accent);
    px(8, 3, 2, 1, '#f59e0b');
    px(5, 7, 6, 2, accent);
  } else if (motif === 'CAT') {
    // Fierce Claw / Mascot Crest
    px(3, 1, 2, 2, accent);
    px(11, 1, 2, 2, accent);
    px(4, 3, 8, 5, trim);
    px(5, 4, 2, 2, '#0b1220');
    px(9, 4, 2, 2, '#0b1220');
    px(7, 6, 2, 1, accent);
    px(5, 7, 6, 2, accent);
  } else if (motif === 'KNIGHT') {
    // Spartan Helmet / Crest
    px(5, 0, 6, 2, accent);
    px(4, 2, 8, 5, trim);
    px(6, 4, 4, 2, '#0b1220');
    px(7, 4, 2, 4, '#0b1220');
    px(5, 7, 6, 2, accent);
  } else if (motif === 'BOLT') {
    // Lightning Bolt
    px(8, 0, 4, 2, accent);
    px(6, 2, 4, 2, accent);
    px(4, 4, 7, 2, trim);
    px(7, 6, 4, 2, accent);
    px(5, 8, 3, 2, trim);
  } else if (motif === 'STAR') {
    // Lone Varsity Star
    px(7, 0, 2, 2, accent);
    px(6, 2, 4, 2, accent);
    px(2, 4, 12, 2, trim);
    px(4, 6, 8, 2, accent);
    px(3, 8, 3, 2, trim);
    px(10, 8, 3, 2, trim);
  } else {
    // Varsity Twin Stripes & Diamond
    px(2, 2, 12, 2, accent);
    px(6, 0, 4, 6, trim);
    px(4, 5, 8, 2, accent);
  }
}

export function getTeamPixelCrestDataUrl(
  team: Pick<LeagueTeam, 'id' | 'name' | 'shortName' | 'mascot' | 'state' | 'era' | 'uniforms'>
): string {
  const primary = team.uniforms?.home?.shirt || '#1d4ed8';
  const secondary =
    team.uniforms?.home?.stripe && team.uniforms.home.stripe !== primary
      ? team.uniforms.home.stripe
      : team.uniforms?.home?.helmet && team.uniforms.home.helmet !== primary
        ? team.uniforms.home.helmet
        : '#E8C14B';
  const trim =
    team.uniforms?.home?.logo && team.uniforms.home.logo !== primary
      ? team.uniforms.home.logo
      : '#ffffff';

  const abbr = (team.shortName || team.name.slice(0, 3))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3) || 'HS';

  const seed = hashString(`${team.id}|${team.mascot || ''}|${team.state || ''}`);
  const motif = detectMotif(team.mascot || team.name, seed);
  const shapeVariant = seed % 3; // 0=Shield, 1=Hexagon, 2=Diamond Pennant
  const cacheKey = `${team.id}|${abbr}|${primary}|${secondary}|${trim}|${motif}|${shapeVariant}`;
  const hit = CREST_CACHE.get(cacheKey);
  if (hit !== undefined) return hit;

  if (typeof document === 'undefined') return '';
  try {
    const cvs = document.createElement('canvas');
    cvs.width = 64;
    cvs.height = 64;
    const ctx = cvs.getContext('2d');
    if (!ctx) return '';
    ctx.imageSmoothingEnabled = false;

    const fillShield = (inset: number, col: string) => {
      ctx.fillStyle = col;
      if (shapeVariant === 1) {
        // Athletic Hexagon Badge
        ctx.fillRect(10 + inset, 8 + inset, 44 - inset * 2, 34 - inset * 2);
        ctx.fillRect(14 + inset, 4 + inset, 36 - inset * 2, 48 - inset * 2);
        ctx.fillRect(20 + inset, 52 - inset, 24 - inset * 2, 6);
      } else if (shapeVariant === 2) {
        // Classic Varsity Circle-Shield
        ctx.fillRect(12 + inset, 6 + inset, 40 - inset * 2, 40 - inset * 2);
        ctx.fillRect(6 + inset, 12 + inset, 52 - inset * 2, 28 - inset * 2);
        ctx.fillRect(18 + inset, 46 - inset, 28 - inset * 2, 8);
        ctx.fillRect(24 + inset, 54 - inset, 16 - inset * 2, 4);
      } else {
        // Classic Varsity Shield
        ctx.fillRect(8 + inset, 6 + inset, 48 - inset * 2, 30 - inset * 2);
        ctx.fillRect(12 + inset, 36 - inset, 40 - inset * 2, 10);
        ctx.fillRect(18 + inset, 46 - inset, 28 - inset * 2, 8);
        ctx.fillRect(24 + inset, 54 - inset, 16 - inset * 2, 4);
      }
    };

    // Dark pixel outline, bright trim frame, primary interior
    fillShield(0, '#090d16');
    fillShield(2, trim);
    fillShield(4, primary);

    // Horizontal varsity sash
    ctx.fillStyle = secondary;
    ctx.fillRect(12, 26, 40, 6);

    // Top 16-bit mascot pixel art
    drawMotifPixels(ctx, motif, secondary, trim, 16, 9);

    // Bold athletic monogram banner
    ctx.fillStyle = '#090d16';
    ctx.fillRect(10, 31, 44, 18);
    ctx.fillStyle = primary;
    ctx.fillRect(12, 33, 40, 14);
    ctx.fillStyle = contrastText(primary);
    ctx.font = 'bold 14px "8-bit Operator+ 8", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(abbr, 32, 41);

    // Crisp state/era tag at bottom point
    const tag = (team.state || (team.era === 'COLLEGE' ? 'D2' : 'HS')).slice(0, 2).toUpperCase();
    ctx.fillStyle = secondary;
    ctx.fillRect(22, 50, 20, 7);
    ctx.fillStyle = contrastText(secondary);
    ctx.font = 'bold 7px "8-bit Operator+ 8", monospace';
    ctx.fillText(tag, 32, 54);

    const url = cvs.toDataURL('image/png');
    CREST_CACHE.set(cacheKey, url);
    return url;
  } catch {
    return '';
  }
}
