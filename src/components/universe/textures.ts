import type { NebulaAccent } from '../../types/portfolio';
import { mulberry32, type GalaxyDef } from './world';

export type RGB = [number, number, number];

export interface AccentPalette {
  primary: RGB;
  secondary: RGB;
  knot: RGB;
}

export const ACCENT_PALETTES: Record<NebulaAccent, AccentPalette> = {
  emerald: { primary: [46, 230, 166], secondary: [34, 211, 238], knot: [167, 243, 208] },
  cyan: { primary: [34, 211, 238], secondary: [96, 165, 250], knot: [186, 230, 253] },
  violet: { primary: [167, 139, 250], secondary: [232, 121, 249], knot: [244, 114, 182] },
  amber: { primary: [251, 191, 36], secondary: [251, 113, 133], knot: [254, 215, 170] },
  blue: { primary: [96, 165, 250], secondary: [167, 139, 250], knot: [147, 197, 253] },
};

const WARM: RGB = [255, 240, 214];
const WHITE: RGB = [236, 242, 255];
const BLACK: RGB = [0, 0, 0];

export interface GalaxyTexture {
  sharp: HTMLCanvasElement;
  soft: HTMLCanvasElement;
  size: number;
}

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function rgba(c: RGB, a: number): string {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function gaussian(rand: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const spriteCache = new Map<string, HTMLCanvasElement>();

/** Cached soft radial glow sprite used for haze, star bloom and HII knots */
export function getGlowSprite(color: RGB): HTMLCanvasElement {
  const key = `${color[0] | 0},${color[1] | 0},${color[2] | 0}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const size = 64;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(color, 1));
    g.addColorStop(0.16, rgba(color, 0.6));
    g.addColorStop(0.45, rgba(color, 0.16));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  spriteCache.set(key, c);
  return c;
}

interface Painter {
  ctx: CanvasRenderingContext2D;
  half: number;
  R: number;
  rand: () => number;
}

function blob(p: Painter, x: number, y: number, radius: number, color: RGB, alpha: number) {
  if (radius <= 0.2) return;
  p.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  p.ctx.drawImage(getGlowSprite(color), x - radius, y - radius, radius * 2, radius * 2);
  p.ctx.globalAlpha = 1;
}

function dot(p: Painter, x: number, y: number, s: number, color: RGB, alpha: number) {
  p.ctx.fillStyle = rgba(color, alpha);
  p.ctx.fillRect(x - s / 2, y - s / 2, s, s);
}

function flareStar(p: Painter, x: number, y: number, size: number, color: RGB) {
  blob(p, x, y, size * 3.4, color, 0.8);
  blob(p, x, y, size * 1.2, WHITE, 0.95);
  const ctx = p.ctx;
  ctx.strokeStyle = rgba(mixRgb(color, WHITE, 0.5), 0.45);
  ctx.lineWidth = Math.max(0.6, size * 0.28);
  ctx.beginPath();
  ctx.moveTo(x - size * 6, y);
  ctx.lineTo(x + size * 6, y);
  ctx.moveTo(x, y - size * 6);
  ctx.lineTo(x, y + size * 6);
  ctx.stroke();
}

function paintBulge(p: Painter, radiusFrac: number, tint: RGB, strength = 1) {
  const { ctx, half, R } = p;
  const g = ctx.createRadialGradient(half, half, 0, half, half, R * radiusFrac);
  g.addColorStop(0, rgba([255, 251, 238], 0.95 * strength));
  g.addColorStop(0.22, rgba(WARM, 0.6 * strength));
  g.addColorStop(0.6, rgba(tint, 0.14 * strength));
  g.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, half * 2, half * 2);
}

function paintHalo(p: Painter, tint: RGB, alpha: number) {
  const { ctx, half, R } = p;
  const g = ctx.createRadialGradient(half, half, R * 0.1, half, half, half);
  g.addColorStop(0, rgba(tint, alpha));
  g.addColorStop(0.55, rgba(tint, alpha * 0.4));
  g.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, half * 2, half * 2);
}

interface ArmOptions {
  arms: number;
  twist: number;
  startR: number;
  count: number;
  spread: number;
  phase: number;
  palettes: AccentPalette[];
}

function paintSpiralArms(p: Painter, o: ArmOptions) {
  const { half, R, rand } = p;
  for (let i = 0; i < o.count; i++) {
    const arm = i % o.arms;
    const pal = o.palettes[arm % o.palettes.length];
    const t = Math.pow(rand(), 0.9);
    const r = (o.startR + (1 - o.startR) * t) * R;
    const theta = o.phase + (arm * Math.PI * 2) / o.arms + t * o.twist;
    const off = gaussian(rand) * R * o.spread * (0.55 + 0.9 * t);
    const cs = Math.cos(theta);
    const sn = Math.sin(theta);
    const x = half + cs * r - sn * off;
    const y = half + sn * r + cs * off;

    let col = mixRgb(WARM, pal.primary, smoothstep(0, 0.42, t));
    col = mixRgb(col, pal.secondary, smoothstep(0.5, 1, t) * 0.65);
    col = mixRgb(col, WHITE, rand() * 0.35);
    dot(p, x, y, 0.8 + rand() * 1.5, col, (0.22 + rand() * 0.55) * (1 - t * 0.45));

    if (rand() < 0.028) {
      blob(p, x, y, R * (0.012 + rand() * 0.02), pal.knot, 0.55);
    }
  }

  // Diffuse luminous haze along the arms
  const hazeCount = Math.round(o.count * 0.05);
  for (let i = 0; i < hazeCount; i++) {
    const arm = i % o.arms;
    const pal = o.palettes[arm % o.palettes.length];
    const t = 0.05 + rand() * 0.95;
    const r = (o.startR + (1 - o.startR) * t) * R;
    const theta = o.phase + (arm * Math.PI * 2) / o.arms + t * o.twist + gaussian(rand) * 0.08;
    blob(
      p,
      half + Math.cos(theta) * r,
      half + Math.sin(theta) * r,
      R * (0.04 + rand() * 0.07),
      mixRgb(pal.primary, pal.secondary, t),
      0.05 + rand() * 0.035,
    );
  }
}

function paintDustLanes(p: Painter, o: ArmOptions, count: number) {
  const { ctx, half, R, rand } = p;
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < count; i++) {
    const arm = i % o.arms;
    const t = 0.1 + rand() * 0.75;
    const r = (o.startR + (1 - o.startR) * t) * R;
    const theta = o.phase + (arm * Math.PI * 2) / o.arms + t * o.twist - 0.2;
    blob(
      p,
      half + Math.cos(theta) * r,
      half + Math.sin(theta) * r,
      R * (0.018 + rand() * 0.03),
      BLACK,
      0.2,
    );
  }
  ctx.globalCompositeOperation = 'lighter';
}

function paintDiskFiller(p: Painter, count: number, pal: AccentPalette, scale = 0.28) {
  const { half, R, rand } = p;
  for (let i = 0; i < count; i++) {
    const r = Math.min(R, R * -Math.log(1 - rand() * 0.95) * scale);
    const theta = rand() * Math.PI * 2;
    const t = r / R;
    const col = mixRgb(mixRgb(WARM, pal.primary, t * 0.8), WHITE, rand() * 0.3);
    dot(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, 0.7 + rand(), col, 0.15 + rand() * 0.25);
  }
}

function paintSparkles(p: Painter, count: number, pal: AccentPalette, spreadFrac: number) {
  const { half, R, rand } = p;
  for (let i = 0; i < count; i++) {
    const r = R * spreadFrac * Math.sqrt(rand());
    const theta = rand() * Math.PI * 2;
    const color = rand() < 0.5 ? pal.knot : WHITE;
    flareStar(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, 0.9 + rand() * 1.6, color);
  }
}

function paintElliptical(p: Painter, pal: AccentPalette, count: number) {
  const { ctx, half, R, rand } = p;
  const ang = rand() * Math.PI;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let i = 0; i < count; i++) {
    const gx = gaussian(rand) * R * 0.3;
    const gy = gaussian(rand) * R * 0.19;
    const x = half + gx * ca - gy * sa;
    const y = half + gx * sa + gy * ca;
    const t = Math.min(1, Math.hypot(gx / 0.3, gy / 0.19) / R);
    const col = mixRgb(mixRgb([255, 236, 200], pal.primary, t * 0.55), WHITE, rand() * 0.25);
    dot(p, x, y, 0.7 + rand() * 1.2, col, (0.2 + rand() * 0.5) * (1 - t * 0.5));
  }
  // Elongated luminous envelope
  ctx.save();
  ctx.translate(half, half);
  ctx.rotate(ang);
  ctx.scale(1, 0.64);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.85);
  g.addColorStop(0, rgba([255, 246, 225], 0.85));
  g.addColorStop(0.25, rgba([255, 214, 160], 0.35));
  g.addColorStop(0.6, rgba(pal.primary, 0.1));
  g.addColorStop(1, rgba(pal.primary, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-half * 2, -half * 2, half * 4, half * 4);
  ctx.restore();
}

function paintRing(p: Painter, pal: AccentPalette) {
  const { half, R, rand } = p;
  for (let i = 0; i < 4200; i++) {
    const r = R * (0.62 + gaussian(rand) * 0.055);
    const theta = rand() * Math.PI * 2;
    const col = mixRgb(mixRgb(pal.primary, pal.secondary, rand()), WHITE, rand() * 0.3);
    dot(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, 0.8 + rand() * 1.4, col, 0.25 + rand() * 0.5);
    if (rand() < 0.035) blob(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, R * (0.015 + rand() * 0.02), pal.knot, 0.6);
  }
  for (let i = 0; i < 180; i++) {
    const r = R * (0.62 + gaussian(rand) * 0.04);
    const theta = rand() * Math.PI * 2;
    blob(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, R * (0.05 + rand() * 0.05), pal.primary, 0.05);
  }
  paintDiskFiller(p, 1200, pal, 0.16);
}

function paintBar(p: Painter, pal: AccentPalette, angle: number, count: number) {
  const { half, R, rand } = p;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    const along = (rand() * 2 - 1) * R * 0.32;
    const across = gaussian(rand) * R * 0.045;
    const col = mixRgb(WARM, pal.primary, Math.abs(along) / (R * 0.32) * 0.6);
    dot(p, half + along * ca - across * sa, half + along * sa + across * ca, 0.8 + rand() * 1.3, col, 0.3 + rand() * 0.45);
  }
}

function paintLenticular(p: Painter, pal: AccentPalette) {
  const { ctx, half, R, rand } = p;
  for (let i = 0; i < 2600; i++) {
    const r = Math.abs(gaussian(rand)) * R * 0.14;
    const theta = rand() * Math.PI * 2;
    dot(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, 0.8 + rand(), mixRgb(WARM, WHITE, rand() * 0.4), 0.3 + rand() * 0.5);
  }
  paintDiskFiller(p, 4200, pal, 0.3);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 160; i++) {
    const r = R * (0.46 + gaussian(rand) * 0.025);
    const theta = rand() * Math.PI * 2;
    blob(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, R * 0.035, BLACK, 0.22);
  }
  ctx.globalCompositeOperation = 'lighter';
  paintHalo(p, pal.primary, 0.12);
}

function paintEmission(p: Painter, pal: AccentPalette) {
  const { ctx, half, R, rand } = p;
  const colors: RGB[] = [pal.primary, pal.secondary, pal.knot, [244, 114, 182]];

  // Billowing emission clouds via a gentle random walk
  let wx = 0;
  let wy = 0;
  for (let i = 0; i < 80; i++) {
    wx = Math.max(-0.55, Math.min(0.55, wx + gaussian(rand) * 0.12));
    wy = Math.max(-0.55, Math.min(0.55, wy + gaussian(rand) * 0.12));
    blob(p, half + wx * R, half + wy * R, R * (0.12 + rand() * 0.22), colors[i % colors.length], 0.06 + rand() * 0.06);
  }

  // Wispy filaments
  for (let f = 0; f < 6; f++) {
    const a0 = rand() * Math.PI * 2;
    const curl = (rand() - 0.5) * 3.2;
    const len = 0.5 + rand() * 0.4;
    const color = colors[f % colors.length];
    for (let s = 0; s < 70; s++) {
      const k = s / 70;
      const r = R * len * k;
      const a = a0 + curl * k;
      blob(p, half + Math.cos(a) * r, half + Math.sin(a) * r, R * (0.02 + rand() * 0.035), color, 0.07);
    }
  }

  // Embedded stars and a young bright open cluster
  for (let i = 0; i < 2600; i++) {
    const r = Math.abs(gaussian(rand)) * R * 0.42;
    const theta = rand() * Math.PI * 2;
    dot(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, 0.7 + rand() * 1.2, mixRgb(WHITE, pal.knot, rand() * 0.5), 0.25 + rand() * 0.5);
  }
  paintSparkles(p, 16, pal, 0.35);

  // Dark Bok-globule dust pockets
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 34; i++) {
    const r = R * 0.55 * Math.sqrt(rand());
    const theta = rand() * Math.PI * 2;
    blob(p, half + Math.cos(theta) * r, half + Math.sin(theta) * r, R * (0.04 + rand() * 0.09), BLACK, 0.28);
  }
  ctx.globalCompositeOperation = 'lighter';
}

function applyEdgeMask(p: Painter) {
  const { ctx, half } = p;
  ctx.globalCompositeOperation = 'destination-in';
  const g = ctx.createRadialGradient(half, half, half * 0.68, half, half, half);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, half * 2, half * 2);
  ctx.globalCompositeOperation = 'source-over';
}

export function getTextureSize(def: GalaxyDef): number {
  return def.kind === 'core' ? 640 : def.kind === 'flagship' ? 448 : 384;
}

/**
 * Procedurally bakes a face-on galaxy/nebula texture (sharp + depth-of-field
 * blurred variant). The renderer later maps it onto the galaxy plane with a
 * per-frame affine transform derived from the 3D projection.
 */
export function bakeGalaxyTexture(def: GalaxyDef): GalaxyTexture | null {
  if (typeof document === 'undefined') return null;
  const size = getTextureSize(def);
  const sharp = makeCanvas(size);
  const ctx = sharp.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const p: Painter = { ctx, half, R: half * 0.94, rand: mulberry32(def.seed ^ 0x9e3779b9) };
  const pal = ACCENT_PALETTES[def.accent];
  const density = size / 448;
  ctx.globalCompositeOperation = 'lighter';

  paintHalo(p, pal.primary, 0.08);

  switch (def.style) {
    case 'grand-spiral': {
      const arms: ArmOptions = {
        arms: 4,
        twist: 3.1,
        startR: 0.08,
        count: Math.round(9000 * density),
        spread: 0.045,
        phase: p.rand() * Math.PI,
        palettes: [ACCENT_PALETTES.emerald, ACCENT_PALETTES.cyan, ACCENT_PALETTES.violet, ACCENT_PALETTES.amber],
      };
      paintDiskFiller(p, Math.round(2600 * density), pal);
      paintSpiralArms(p, arms);
      paintDustLanes(p, arms, Math.round(260 * density));
      paintBulge(p, 0.36, pal.primary, 1.05);
      paintSparkles(p, 26, pal, 0.85);
      break;
    }
    case 'spiral': {
      const arms: ArmOptions = {
        arms: def.arms,
        twist: def.arms === 2 ? 3.6 : 2.9,
        startR: 0.1,
        count: Math.round(6200 * density),
        spread: 0.05,
        phase: p.rand() * Math.PI,
        palettes: [pal],
      };
      paintDiskFiller(p, Math.round(1600 * density), pal);
      paintSpiralArms(p, arms);
      paintDustLanes(p, arms, Math.round(200 * density));
      paintBulge(p, 0.3, pal.primary);
      paintSparkles(p, 14, pal, 0.85);
      break;
    }
    case 'barred': {
      const barAngle = p.rand() * Math.PI;
      const arms: ArmOptions = {
        arms: 2,
        twist: 3.0,
        startR: 0.3,
        count: Math.round(5400 * density),
        spread: 0.05,
        phase: barAngle,
        palettes: [pal],
      };
      paintDiskFiller(p, Math.round(1300 * density), pal);
      paintBar(p, pal, barAngle, Math.round(1500 * density));
      paintSpiralArms(p, arms);
      paintDustLanes(p, arms, Math.round(170 * density));
      paintBulge(p, 0.26, pal.primary);
      paintSparkles(p, 12, pal, 0.85);
      break;
    }
    case 'ring': {
      paintRing(p, pal);
      paintBulge(p, 0.24, pal.primary);
      paintSparkles(p, 12, pal, 0.75);
      break;
    }
    case 'elliptical': {
      paintElliptical(p, pal, Math.round(7000 * density));
      paintSparkles(p, 8, pal, 0.6);
      break;
    }
    case 'lenticular': {
      paintLenticular(p, pal);
      paintBulge(p, 0.22, pal.primary);
      paintSparkles(p, 8, pal, 0.7);
      break;
    }
    case 'emission': {
      paintEmission(p, pal);
      paintBulge(p, 0.14, pal.knot, 0.55);
      break;
    }
  }

  applyEdgeMask(p);

  // Depth-of-field variant: pre-blurred once so per-frame cost is a single drawImage
  const soft = makeCanvas(size);
  const sctx = soft.getContext('2d');
  if (sctx) {
    if ('filter' in sctx) {
      sctx.filter = `blur(${Math.round(size * 0.022)}px)`;
    }
    sctx.drawImage(sharp, 0, 0);
    if ('filter' in sctx) sctx.filter = 'none';
  }

  return { sharp, soft, size };
}
