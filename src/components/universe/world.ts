import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { NebulaAccent } from '../../types/portfolio';
import type { CameraPose } from './math';

export type GalaxyStyle =
  | 'grand-spiral'
  | 'spiral'
  | 'barred'
  | 'ring'
  | 'elliptical'
  | 'lenticular'
  | 'emission';

export type GalaxyKind = 'core' | 'flagship' | 'spotlight';

export interface GalaxyDef {
  id: string;
  kind: GalaxyKind;
  accent: NebulaAccent;
  style: GalaxyStyle;
  arms: number;
  /** World-space center */
  x: number;
  y: number;
  z: number;
  /** World-space disk radius */
  radius: number;
  /** Orthonormal in-plane axes (before spin) and plane normal */
  axisA: [number, number, number];
  axisB: [number, number, number];
  normal: [number, number, number];
  /** Disk rotation speed (rad/s) and initial phase */
  spinSpeed: number;
  phase: number;
  seed: number;
}

export const WORLD_SCALE_X = 22;
export const WORLD_SCALE_Z = 24;

export const GALAXY_RADIUS: Record<GalaxyKind, number> = {
  core: 165,
  flagship: 118,
  spotlight: 84,
};

/** Each nebula gets a distinct galaxy morphology inspired by real galaxy classes */
const MORPHOLOGY: Record<string, { style: GalaxyStyle; arms: number }> = {
  capabilities: { style: 'grand-spiral', arms: 4 },
  globalcare: { style: 'spiral', arms: 2 },
  sciagent: { style: 'spiral', arms: 3 },
  geopulse: { style: 'ring', arms: 0 },
  'aiops-platform': { style: 'barred', arms: 2 },
  'token-metering': { style: 'barred', arms: 2 },
  'secbench-runner': { style: 'lenticular', arms: 0 },
  fujutong: { style: 'emission', arms: 0 },
  shopinsight: { style: 'elliptical', arms: 0 },
  'cookie-app': { style: 'emission', arms: 0 },
  'campus-credit-os': { style: 'spiral', arms: 2 },
};

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small, fast deterministic PRNG so the universe looks identical on every visit */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Maps the legacy 2D star-map percentage coordinates onto the galactic plane */
export function nebulaToWorld(xPct: number, yPct: number): { x: number; z: number } {
  return { x: (xPct - 50) * WORLD_SCALE_X, z: (yPct - 49) * WORLD_SCALE_Z };
}

interface NebulaSeed {
  id: string;
  kind: GalaxyKind;
  accent: NebulaAccent;
  xPct: number;
  yPct: number;
}

function collectNebulaSeeds(): NebulaSeed[] {
  return [
    {
      id: CAPABILITIES_NEBULA.id,
      kind: 'core',
      accent: CAPABILITIES_NEBULA.accent,
      xPct: CAPABILITIES_NEBULA.x,
      yPct: CAPABILITIES_NEBULA.y,
    },
    ...PROJECTS.map((p) => ({
      id: p.slug,
      kind: (p.tier === 'flagship' ? 'flagship' : 'spotlight') as GalaxyKind,
      accent: p.nebula.accent,
      xPct: p.nebula.x,
      yPct: p.nebula.y,
    })),
  ];
}

export function buildGalaxyDefs(): GalaxyDef[] {
  return collectNebulaSeeds().map((seedItem) => {
    const seed = hashString(seedItem.id);
    const rand = mulberry32(seed);
    const pos = nebulaToWorld(seedItem.xPct, seedItem.yPct);
    const morph = MORPHOLOGY[seedItem.id] ?? { style: 'spiral' as GalaxyStyle, arms: 2 };

    const isCore = seedItem.kind === 'core';
    const height = isCore ? 0 : (rand() - 0.5) * 150;
    const tilt = isCore ? 0.08 : 0.16 + rand() * 0.4;
    const tiltAxis = rand() * Math.PI * 2;
    const kx = Math.cos(tiltAxis);
    const kz = Math.sin(tiltAxis);
    const st = Math.sin(tilt);
    const ct = Math.cos(tilt);

    // Rodrigues rotation of world-up around the in-plane axis k
    const normal: [number, number, number] = [-kz * st, ct, kx * st];
    const axisA: [number, number, number] = [kx, 0, kz];
    const axisB: [number, number, number] = [kz * ct, st, -kx * ct];

    return {
      id: seedItem.id,
      kind: seedItem.kind,
      accent: seedItem.accent,
      style: morph.style,
      arms: morph.arms,
      x: pos.x,
      y: height,
      z: pos.z,
      radius: GALAXY_RADIUS[seedItem.kind],
      axisA,
      axisB,
      normal,
      spinSpeed: (isCore ? 0.035 : 0.025 + rand() * 0.035) * (rand() < 0.5 ? -1 : 1),
      phase: rand() * Math.PI * 2,
      seed,
    };
  });
}

/** Close-up pose used when diving into a nebula (depth-of-field focus) */
export function getFocusPose(def: GalaxyDef, currentYaw: number): CameraPose {
  return {
    tx: def.x,
    ty: def.y,
    tz: def.z,
    yaw: currentYaw + 0.34,
    pitch: 0.8,
    distance: def.radius * 2.75,
  };
}
