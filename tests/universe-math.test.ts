import { describe, expect, it } from 'vitest';
import { resolveHashView } from '../src/App';
import {
  computeBasis,
  getDefaultPose,
  getFocalLength,
  interpolatePose,
  projectPoint,
  wrapAngle,
  type ScreenPoint,
} from '../src/components/universe/math';
import { buildGalaxyDefs, getFocusPose } from '../src/components/universe/world';

describe('3D universe camera & galaxy world layout', () => {
  it('builds all 11 tilted 3D galaxies with valid orthonormal planes and distinct morphologies', () => {
    const defs = buildGalaxyDefs();
    expect(defs).toHaveLength(11);

    const core = defs.find((d) => d.id === 'capabilities');
    expect(core).toBeDefined();
    expect(core!.style).toBe('grand-spiral');
    expect(core!.arms).toBe(4);

    const styles = new Set(defs.map((d) => d.style));
    expect(styles.size).toBeGreaterThanOrEqual(6);

    for (const d of defs) {
      const lenA = Math.hypot(...d.axisA);
      const lenB = Math.hypot(...d.axisB);
      const lenN = Math.hypot(...d.normal);
      const dotAB = d.axisA[0] * d.axisB[0] + d.axisA[1] * d.axisB[1] + d.axisA[2] * d.axisB[2];

      expect(lenA).toBeCloseTo(1, 5);
      expect(lenB).toBeCloseTo(1, 5);
      expect(lenN).toBeCloseTo(1, 5);
      expect(Math.abs(dotAB)).toBeLessThan(1e-5);
      expect(d.radius).toBeGreaterThan(60);
    }
  });

  it('re-projects galaxy screen positions smoothly when orbiting yaw/pitch', () => {
    const defs = buildGalaxyDefs();
    const target = defs.find((d) => d.id === 'globalcare')!;
    const poseA = getDefaultPose(1440, 900);
    const poseB = { ...poseA, yaw: poseA.yaw + 0.65, pitch: poseA.pitch - 0.18 };
    const focal = getFocalLength(1440, 900);

    const pA: ScreenPoint = { x: 0, y: 0, depth: 0 };
    const pB: ScreenPoint = { x: 0, y: 0, depth: 0 };

    expect(projectPoint(computeBasis(poseA), focal, 720, 450, target.x, target.y, target.z, pA)).toBe(
      true,
    );
    expect(projectPoint(computeBasis(poseB), focal, 720, 450, target.x, target.y, target.z, pB)).toBe(
      true,
    );

    const shift = Math.hypot(pB.x - pA.x, pB.y - pA.y);
    expect(shift).toBeGreaterThan(40);
  });

  it('interpolates focus flights smoothly along shortest angle with mid-flight depth arc', () => {
    const defs = buildGalaxyDefs();
    const g1 = defs.find((d) => d.id === 'globalcare')!;
    const g2 = defs.find((d) => d.id === 'sciagent')!;
    const from = getFocusPose(g1, -0.3);
    const to = getFocusPose(g2, 0.2);

    const mid = interpolatePose(from, to, 0.5, 0.6);
    expect(mid.distance).toBeGreaterThan(Math.max(from.distance, to.distance));
    expect(mid.tx).toBeCloseTo((from.tx + to.tx) / 2, 4);
    expect(mid.tz).toBeCloseTo((from.tz + to.tz) / 2, 4);
  });

  it('remains orthonormal and gimbal-lock free at polar pitch ±PI/2 and guards non-positive distance', () => {
    for (const pitch of [Math.PI / 2, -Math.PI / 2]) {
      const b = computeBasis({ tx: 0, ty: 0, tz: 0, yaw: 0.7, pitch, distance: 1200 });
      const lenR = Math.hypot(b.rx, b.ry, b.rz);
      const lenU = Math.hypot(b.ux, b.uy, b.uz);
      const lenF = Math.hypot(b.fx, b.fy, b.fz);
      expect(lenR).toBeCloseTo(1, 5);
      expect(lenU).toBeCloseTo(1, 5);
      expect(lenF).toBeCloseTo(1, 5);
      expect(Math.abs(b.rx * b.fx + b.ry * b.fy + b.rz * b.fz)).toBeLessThan(1e-6);
      expect(Math.abs(b.ux * b.fx + b.uy * b.fy + b.uz * b.fz)).toBeLessThan(1e-6);
      expect(Math.abs(b.rx * b.ux + b.ry * b.uy + b.rz * b.uz)).toBeLessThan(1e-6);
    }

    const safe = interpolatePose(
      { tx: 0, ty: 0, tz: 0, yaw: Math.PI - 0.1, pitch: 0.8, distance: 0 },
      { tx: 10, ty: 0, tz: 0, yaw: -Math.PI + 0.1, pitch: 0.8, distance: -50 },
      0.5,
    );
    expect(Number.isFinite(safe.distance)).toBe(true);
    expect(safe.distance).toBeGreaterThanOrEqual(1);
    expect(Math.abs(wrapAngle(3 * Math.PI) - Math.PI)).toBeLessThan(1e-6);
    expect(Math.abs(wrapAngle(-5 * Math.PI) - Math.PI)).toBeLessThan(1e-6);
  });

  it('resolves URL hash routes case-insensitively and falls back safely on unknown slugs', () => {
    expect(resolveHashView('#project/GlobalCare')).toEqual({ kind: 'project', slug: 'globalcare' });
    expect(resolveHashView('#CAPABILITIES')).toEqual({ kind: 'capabilities', focusCapabilityId: null });
    expect(resolveHashView('#project/non-existent')).toEqual({ kind: 'starfield' });
    expect(resolveHashView('')).toEqual({ kind: 'starfield' });
  });

  it('frames all 11 nebulae within safe HUD bounds across desktop, laptop, and mobile viewports', () => {
    const defs = buildGalaxyDefs();
    const pt: ScreenPoint = { x: 0, y: 0, depth: 0 };
    const viewports: [number, number, number, number][] = [
      [1440, 900, 76, 828],
      [1280, 720, 76, 648],
      [1024, 768, 76, 696],
      [390, 844, 116, 772],
    ];

    for (const [w, h, topHud, botHud] of viewports) {
      const pose = getDefaultPose(w, h);
      const basis = computeBasis(pose);
      const focal = getFocalLength(w, h);
      const compactMob = w < 640;
      for (const d of defs) {
        expect(projectPoint(basis, focal, w / 2, h / 2, d.x, d.y, d.z, pt)).toBe(true);
        const r = Math.round(Math.min(210, Math.max(26, ((d.radius * focal) / pt.depth) * 0.8)) / 2) * 2;
        const plateTop = pt.y + Math.round(r * (compactMob ? 0.56 : 0.66) + (compactMob ? 3 : 4));
        const plateBottom = plateTop + (compactMob ? 23 : 38);
        expect(pt.x, `${w}x${h} ${d.id} x`).toBeGreaterThan(24);
        expect(pt.x, `${w}x${h} ${d.id} x`).toBeLessThan(w - 24);
        expect(plateTop, `${w}x${h} ${d.id} plateTop`).toBeGreaterThanOrEqual(topHud);
        expect(plateBottom, `${w}x${h} ${d.id} plateBottom`).toBeLessThanOrEqual(botHud);
      }
    }
  });
});
