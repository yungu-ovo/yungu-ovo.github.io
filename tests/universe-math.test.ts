import { describe, expect, it } from 'vitest';
import {
  computeBasis,
  getDefaultPose,
  getFocalLength,
  interpolatePose,
  projectPoint,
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
});
