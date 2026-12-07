import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { NebulaAccent } from '../../types/portfolio';
import type { CameraPose } from './math';

export type GalaxyStyle = 'grand-spiral' | 'spiral' | 'barred' | 'ring' | 'elliptical' | 'lenticular' | 'emission';
export type GalaxyKind = 'core' | 'flagship' | 'spotlight';

export interface GalaxyDef {
  id: string; kind: GalaxyKind; accent: NebulaAccent;
  style: GalaxyStyle; styleCode: number; arms: number;
  x: number; y: number; z: number; radius: number;
  axisA: [number, number, number]; axisB: [number, number, number]; normal: [number, number, number];
  spinSpeed: number; phase: number; seed: number;
}

export const WORLD_SCALE_X = 22;
export const WORLD_SCALE_Z = 24;
export const GALAXY_RADIUS: Record<GalaxyKind, number> = { core: 165, flagship: 118, spotlight: 84 };

const STYLE_CODE: Record<GalaxyStyle, number> = {
  'grand-spiral': 0, spiral: 1, barred: 2, ring: 3, elliptical: 4, lenticular: 5, emission: 6,
};

const MORPHOLOGY: Record<string, [GalaxyStyle, number]> = {
  capabilities: ['grand-spiral', 4], globalcare: ['spiral', 2], sciagent: ['spiral', 3],
  geopulse: ['ring', 0], 'aiops-platform': ['barred', 2], 'token-metering': ['barred', 2],
  'secbench-runner': ['lenticular', 0], fujutong: ['emission', 0], shopinsight: ['elliptical', 0],
  'cookie-app': ['emission', 0], 'campus-credit-os': ['spiral', 2],
};

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number): number {
  let u = 0, v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const nebulaToWorld = (xPct: number, yPct: number) => ({
  x: (xPct - 50) * WORLD_SCALE_X,
  z: (yPct - 49) * WORLD_SCALE_Z,
});

export function buildGalaxyDefs(): GalaxyDef[] {
  const seeds: [string, GalaxyKind, NebulaAccent, number, number][] = [
    [CAPABILITIES_NEBULA.id, 'core', CAPABILITIES_NEBULA.accent, CAPABILITIES_NEBULA.x, CAPABILITIES_NEBULA.y],
    ...PROJECTS.map<[string, GalaxyKind, NebulaAccent, number, number]>((p) => [
      p.slug, p.tier === 'flagship' ? 'flagship' : 'spotlight', p.nebula.accent, p.nebula.x, p.nebula.y,
    ]),
  ];

  return seeds.map(([id, kind, accent, xPct, yPct]) => {
    const seed = hashString(id), rand = mulberry32(seed);
    const { x, z } = nebulaToWorld(xPct, yPct);
    const [style, arms] = MORPHOLOGY[id] ?? ['spiral', 2];
    const isCore = kind === 'core';
    const tilt = isCore ? 0.08 : 0.16 + rand() * 0.4;
    const axis = rand() * Math.PI * 2;
    const kx = Math.cos(axis), kz = Math.sin(axis), st = Math.sin(tilt), ct = Math.cos(tilt);

    return {
      id, kind, accent, style, styleCode: STYLE_CODE[style], arms,
      x, y: isCore ? 0 : (rand() - 0.5) * 150, z, radius: GALAXY_RADIUS[kind],
      axisA: [kx, 0, kz], axisB: [kz * ct, st, -kx * ct], normal: [-kz * st, ct, kx * st],
      spinSpeed: (isCore ? 0.035 : 0.025 + rand() * 0.035) * (rand() < 0.5 ? -1 : 1),
      phase: rand() * Math.PI * 2, seed,
    };
  });
}

export const getFocusPose = (def: GalaxyDef, currentYaw: number): CameraPose => ({
  tx: def.x, ty: def.y, tz: def.z, yaw: currentYaw + 0.34, pitch: 0.8, distance: def.radius * 2.75,
});
