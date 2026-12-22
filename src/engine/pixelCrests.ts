import { LeagueTeam } from '../types/career';
import { isWhiteOrWashedGray, resolveTeamColors } from '../data/teamAssetLogos';

const CREST_CACHE = new Map<string, string>();

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function colorsAreClose(a: string, b: string): boolean {
  const ca = a.replace('#', '');
  const cb = b.replace('#', '');
  if (ca.length !== 6 || cb.length !== 6) return false;
  const dr = Math.abs(parseInt(ca.slice(0, 2), 16) - parseInt(cb.slice(0, 2), 16));
  const dg = Math.abs(parseInt(ca.slice(2, 4), 16) - parseInt(cb.slice(2, 4), 16));
  const db = Math.abs(parseInt(ca.slice(4, 6), 16) - parseInt(cb.slice(4, 6), 16));
  return dr + dg + db < 110;
}

/**
 * Extracts iconic varsity block-letter monogram(s):
 * - Single-word schools (e.g., "Duncanville", "Allen", "Katy") -> bold single letter ("D", "A", "K")
 * - Famous acronyms ("IMG Academy", "LSU") -> 2–3 letters ("IMG")
 * - Two-word schools ("Mater Dei", "North Shore", "Cedar Hill") -> 2 letters ("MD", "NS", "CH")
 * - Three-word saint/prefix schools ("St. John Bosco") -> 3 letters ("SJB")
 */
function deriveVarsityMonogram(
  team: Pick<LeagueTeam, 'name' | 'shortName' | 'mascot' | 'era'>
): string {
  const rawName = (team.name || '').trim();
  const mascotClean = (team.mascot || '').trim().toLowerCase();
  const withoutMascot =
    mascotClean && rawName.toLowerCase().endsWith(mascotClean)
      ? rawName.slice(0, rawName.length - mascotClean.length).trim()
      : rawName;

  const cleaned = withoutMascot
    .replace(/\b(Senior|Sr\.?|Junior\/Senior|Jr\.?\/Sr\.?|High School|High|H\.?S\.?|School|Academy|Preparatory|Prep|Magnet|Charter|Consolidated|Unified|Regional|Union)\b/gi, ' ')
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned
    .split(/[\s-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !/^(OF|THE|AT|AND|IN|FOR)$/i.test(w));

  if (words.length >= 3) {
    // Classic 3-letter varsity initials (e.g., SJB, STA, WHS)
    return words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
  if (words.length === 2) {
    if (words[0].length <= 3 && words[0] === words[0].toUpperCase() && /^[A-Z]+$/.test(words[0])) {
      return words[0];
    }
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    const w = words[0];
    // Preserve famous uppercase acronyms like IMG, SMU, TCU, SMU
    if (w.length >= 2 && w.length <= 3 && w === w.toUpperCase() && /^[A-Z]+$/.test(w)) {
      return w;
    }
    // Single bold varsity block letter for classic single-word towns (Allen -> A, Katy -> K, Hoover -> H)
    return w[0].toUpperCase();
  }

  const fallback = (team.shortName || team.name || 'HS')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 2);
  return fallback || 'H';
}

function drawBlockLetterGlyph(
  ctx: CanvasRenderingContext2D,
  ch: string,
  cx: number,
  cy: number,
  fontSize: number,
  fill: string,
  innerTrim: string,
  outerOutline: string,
  addSerifs: boolean
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.font = `900 ${fontSize}px Georgia, "Times New Roman", Impact, serif`;
  if (!addSerifs) {
    ctx.font = `900 ${fontSize}px Impact, "Arial Black", "Helvetica Neue", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 2.5;

  // Hard athletic drop shadow
  ctx.save();
  ctx.translate(4, 5);
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.2));
  ctx.strokeStyle = 'rgba(7, 11, 20, 0.85)';
  ctx.strokeText(ch, 0, 0);
  ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
  ctx.fillText(ch, 0, 0);
  ctx.restore();

  // Outer contrast stroke (keeps dark & light letters crisp on grass & dark UI)
  ctx.lineWidth = Math.max(11, Math.round(fontSize * 0.21));
  ctx.strokeStyle = outerOutline;
  ctx.strokeText(ch, 0, 0);

  // Secondary varsity trim stroke
  ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.11));
  ctx.strokeStyle = innerTrim;
  ctx.strokeText(ch, 0, 0);

  // Solid varsity primary fill
  ctx.fillStyle = fill;
  ctx.fillText(ch, 0, 0);

  // Subtle upper bevel highlight gradient for sculpted 3D collegiate feel
  const grad = ctx.createLinearGradient(0, -fontSize * 0.42, 0, fontSize * 0.36);
  grad.addColorStop(0, 'rgba(255,255,255,0.28)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = grad;
  ctx.fillText(ch, 0, 0);

  // Add subtle crisp slab bar for single varsity block letters (classic high school serif feel)
  if (addSerifs && ch.length === 1 && /[HITLMNUVWXYFEPRBKD]/.test(ch)) {
    const barW = Math.round(fontSize * 0.18);
    const barH = Math.max(4, Math.round(fontSize * 0.065));
    const topY = -Math.round(fontSize * 0.35);
    const botY = Math.round(fontSize * 0.3);
    if (ch === 'I' || ch === 'H' || ch === 'T') {
      // Top/bottom accent polish handled naturally by Georgia bold slab
      ctx.fillStyle = innerTrim;
      ctx.globalAlpha = 0.0;
      ctx.fillRect(-barW * 0.5, topY, barW, barH);
      ctx.fillRect(-barW * 0.5, botY, barW, barH);
      ctx.globalAlpha = 1.0;
    }
  }

  ctx.restore();
}

export function getTeamPixelCrestDataUrl(
  team: Pick<LeagueTeam, 'id' | 'name' | 'shortName' | 'mascot' | 'state' | 'era' | 'uniforms'>
): string {
  const { primaryColor: rawPrimary, secondaryColor: rawSecondary } = resolveTeamColors(team);
  const primary = isWhiteOrWashedGray(rawPrimary) ? '#1e3a8a' : rawPrimary;
  const secondaryCandidate =
    team.uniforms?.home?.stripe && !colorsAreClose(team.uniforms.home.stripe, primary)
      ? team.uniforms.home.stripe
      : rawSecondary;
  const secondary = colorsAreClose(secondaryCandidate, primary)
    ? hexLuminance(primary) > 0.55
      ? '#0f172a'
      : '#f8fafc'
    : secondaryCandidate;

  // Outer keyline: white if both primary & secondary are dark, dark if both are bright
  const bothDark = hexLuminance(primary) < 0.24 && hexLuminance(secondary) < 0.24;
  const bothLight = hexLuminance(primary) > 0.72 && hexLuminance(secondary) > 0.72;
  const outerOutline = bothDark ? '#ffffff' : bothLight ? '#0f172a' : '#090d16';

  const monogram = deriveVarsityMonogram(team);
  const seed = hashString(`${team.id}|${team.mascot || ''}|${team.state || ''}`);
  // 0 = Classic Slab Block, 1 = Interlock/Stacked Athletic Block, 2 = Varsity Diamond Crest, 3 = Bold Shield Block
  const styleVariant = seed % 4;
  const useSerif = (seed >> 2) % 2 === 0;
  const cacheKey = `v2_block_${team.id}|${monogram}|${primary}|${secondary}|${outerOutline}|${styleVariant}|${useSerif ? 1 : 0}`;
  const hit = CREST_CACHE.get(cacheKey);
  if (hit !== undefined) return hit;

  if (typeof document === 'undefined') return '';
  try {
    const size = 128;
    const cvs = document.createElement('canvas');
    cvs.width = size;
    cvs.height = size;
    const ctx = cvs.getContext('2d');
    if (!ctx) return '';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const cx = size * 0.5;
    const cy = size * 0.52;

    if (styleVariant === 2) {
      // Style 2: Slanted Varsity Diamond/Rhombus Backing + Bold Block Letter
      ctx.save();
      ctx.translate(cx, size * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(54, 0);
      ctx.lineTo(0, 54);
      ctx.lineTo(-54, 0);
      ctx.closePath();
      ctx.fillStyle = outerOutline;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(48, 0);
      ctx.lineTo(0, 48);
      ctx.lineTo(-48, 0);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -41);
      ctx.lineTo(41, 0);
      ctx.lineTo(0, 41);
      ctx.lineTo(-41, 0);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.restore();

      const fs = monogram.length === 1 ? 68 : monogram.length === 2 ? 46 : 34;
      const letterFill = hexLuminance(primary) < 0.2 ? '#ffffff' : secondary;
      const letterTrim = letterFill === secondary ? outerOutline : secondary;
      drawBlockLetterGlyph(ctx, monogram, cx, cy, fs, letterFill, letterTrim, outerOutline, useSerif);
    } else if (styleVariant === 3) {
      // Style 3: Varsity Athletic Circle-Shield Badge + Block Letter
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, size * 0.5, 54, 0, Math.PI * 2);
      ctx.fillStyle = outerOutline;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, size * 0.5, 48, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, size * 0.5, 41, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();

      // Subtle varsity angled slash behind letter
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, size * 0.5, 40, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath();
      ctx.moveTo(cx - 50, 0);
      ctx.lineTo(cx + 15, 0);
      ctx.lineTo(cx - 25, size);
      ctx.lineTo(cx - 90, size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();

      const fs = monogram.length === 1 ? 68 : monogram.length === 2 ? 46 : 32;
      const letterFill = colorsAreClose(secondary, primary) ? '#ffffff' : '#ffffff';
      const innerT = hexLuminance(primary) > 0.65 ? '#0f172a' : secondary;
      drawBlockLetterGlyph(
        ctx,
        monogram,
        cx,
        cy,
        fs,
        hexLuminance(primary) > 0.72 ? '#0f172a' : letterFill,
        innerT,
        outerOutline,
        useSerif
      );
    } else if (styleVariant === 1 && monogram.length === 2) {
      // Style 1 (2-letter): Classic Interlocking Varsity Monogram (slightly staggered!)
      const c1 = monogram[0];
      const c2 = monogram[1];
      drawBlockLetterGlyph(ctx, c1, cx - 22, cy - 11, 76, primary, secondary, outerOutline, true);
      drawBlockLetterGlyph(ctx, c2, cx + 22, cy + 12, 76, secondary, primary, outerOutline, true);
    } else {
      // Style 0: Iconic Pure Varsity Block Letter(s) (looks awesome on turf at midfield & UI!)
      if (monogram.length === 1) {
        drawBlockLetterGlyph(ctx, monogram, cx, cy, 102, primary, secondary, outerOutline, useSerif);
      } else if (monogram.length === 2) {
        drawBlockLetterGlyph(ctx, monogram, cx, cy, 78, primary, secondary, outerOutline, useSerif);
      } else {
        // 3-letter varsity stack bar (e.g., SJB, IMG, STA)
        drawBlockLetterGlyph(ctx, monogram, cx, cy - 2, 54, primary, secondary, outerOutline, useSerif);
      }
    }

    const url = cvs.toDataURL('image/png');
    CREST_CACHE.set(cacheKey, url);
    return url;
  } catch {
    return '';
  }
}
