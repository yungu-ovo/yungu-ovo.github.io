/** 3D orbit-camera math (Y-up; galactic plane is XZ). */

export interface CameraPose {
  tx: number; ty: number; tz: number;
  yaw: number; pitch: number; distance: number;
}

export interface CameraBasis {
  px: number; py: number; pz: number;
  rx: number; ry: number; rz: number;
  ux: number; uy: number; uz: number;
  fx: number; fy: number; fz: number;
}

export interface ScreenPoint { x: number; y: number; depth: number; }

export const PITCH_MIN = 0.22;
export const PITCH_MAX = 1.42;
export const DISTANCE_MIN = 620;
export const DISTANCE_MAX = 3600;
export const NEAR_PLANE = 16;

export const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOutCubic = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Wraps any angle into (-PI, PI]. */
export function wrapAngle(a: number): number {
  const twoPi = Math.PI * 2;
  let x = (a + Math.PI) % twoPi;
  if (x <= 0) x += twoPi;
  return x - Math.PI;
}

export const lerpAngle = (a: number, b: number, t: number) => a + wrapAngle(b - a) * t;

/** Interpolates poses with log-space distance and optional mid-flight pull-back arc. */
export function interpolatePose(a: CameraPose, b: CameraPose, t: number, arc = 0): CameraPose {
  const k = clamp(t, 0, 1);
  const logD = lerp(Math.log(Math.max(1, a.distance)), Math.log(Math.max(1, b.distance)), k);
  return {
    tx: lerp(a.tx, b.tx, k), ty: lerp(a.ty, b.ty, k), tz: lerp(a.tz, b.tz, k),
    yaw: lerpAngle(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k),
    distance: Math.exp(logD) * (1 + arc * Math.sin(Math.PI * k)),
  };
}

export const createBasis = (): CameraBasis => ({
  px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: -1,
});

/** Closed-form orthonormal camera basis (gimbal-lock free at pitch = ±PI/2). */
export function computeBasis(pose: CameraPose, out: CameraBasis = createBasis()): CameraBasis {
  const cp = Math.cos(pose.pitch), sp = Math.sin(pose.pitch);
  const sy = Math.sin(pose.yaw), cy = Math.cos(pose.yaw);
  const ox = cp * sy, oy = sp, oz = cp * cy;
  out.px = pose.tx + ox * pose.distance; out.py = pose.ty + oy * pose.distance; out.pz = pose.tz + oz * pose.distance;
  out.fx = -ox; out.fy = -oy; out.fz = -oz;
  out.rx = cy; out.ry = 0; out.rz = -sy;
  out.ux = -sp * sy; out.uy = cp; out.uz = -sp * cy;
  return out;
}

export const depthOf = (b: CameraBasis, wx: number, wy: number, wz: number) =>
  (wx - b.px) * b.fx + (wy - b.py) * b.fy + (wz - b.pz) * b.fz;

export function projectPoint(
  b: CameraBasis, focal: number, cx: number, cy: number,
  wx: number, wy: number, wz: number, out: ScreenPoint,
): boolean {
  const dx = wx - b.px, dy = wy - b.py, dz = wz - b.pz;
  const zc = dx * b.fx + dy * b.fy + dz * b.fz;
  if (zc < NEAR_PLANE) return false;
  out.x = cx + (focal * (dx * b.rx + dy * b.ry + dz * b.rz)) / zc;
  out.y = cy - (focal * (dx * b.ux + dy * b.uy + dz * b.uz)) / zc;
  out.depth = zc;
  return true;
}

export const getFocalLength = (width: number, height: number) => Math.min(width, height) * 1.05;
export const isPortraitViewport = (width: number, height: number) => height > width * 1.08;
export const getDefaultPose = (width: number, height: number): CameraPose => {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const aspect = w / h;
  if (isPortraitViewport(w, h)) {
    const distance = Math.round(clamp(2080 + (0.62 - Math.min(aspect, 0.62)) * 1050, 2060, 2480));
    return { tx: -10, ty: 0, tz: -10, yaw: Math.PI / 2 - 0.16, pitch: 1.24, distance };
  }
  const narrowBoost = Math.max(0, 1.55 - aspect) * 620;
  const shortBoost = Math.max(0, 820 - h) * 1.15;
  const distance = Math.round(clamp(2120 + narrowBoost + shortBoost, 2100, 2850));
  return { tx: -25, ty: 0, tz: 115, yaw: -0.22, pitch: 1.08, distance };
};
