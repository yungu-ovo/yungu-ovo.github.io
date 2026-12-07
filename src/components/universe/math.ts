/**
 * Lightweight 3D orbit-camera math for the explorable galaxy universe.
 * World space is Y-up; the galactic plane is roughly the XZ plane.
 */

export interface CameraPose {
  /** Orbit target (look-at point) */
  tx: number;
  ty: number;
  tz: number;
  /** Horizontal orbit angle around the target (radians, unbounded) */
  yaw: number;
  /** Elevation above the galactic plane (radians, PITCH_MIN..PITCH_MAX) */
  pitch: number;
  /** Camera distance from the target (world units) */
  distance: number;
}

export interface CameraBasis {
  /** Camera position */
  px: number;
  py: number;
  pz: number;
  /** Right vector */
  rx: number;
  ry: number;
  rz: number;
  /** Up vector */
  ux: number;
  uy: number;
  uz: number;
  /** Forward vector */
  fx: number;
  fy: number;
  fz: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
  depth: number;
}

export const PITCH_MIN = 0.22;
export const PITCH_MAX = 1.42;
export const DISTANCE_MIN = 620;
export const DISTANCE_MAX = 3600;
export const NEAR_PLANE = 16;

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Wraps any angle into (-PI, PI] */
export function wrapAngle(a: number): number {
  const twoPi = Math.PI * 2;
  let x = (a + Math.PI) % twoPi;
  if (x < 0) x += twoPi;
  return x - Math.PI;
}

/** Interpolates angles along the shortest arc */
export function lerpAngle(a: number, b: number, t: number): number {
  return a + wrapAngle(b - a) * t;
}

/**
 * Interpolates two orbit poses. Distance is interpolated in log-space so dolly
 * moves feel uniform; `arc` temporarily pulls the camera back mid-flight to
 * create a cinematic depth move between two nebulae.
 */
export function interpolatePose(a: CameraPose, b: CameraPose, t: number, arc = 0): CameraPose {
  const k = clamp(t, 0, 1);
  const logD = lerp(Math.log(a.distance), Math.log(b.distance), k);
  return {
    tx: lerp(a.tx, b.tx, k),
    ty: lerp(a.ty, b.ty, k),
    tz: lerp(a.tz, b.tz, k),
    yaw: lerpAngle(a.yaw, b.yaw, k),
    pitch: lerp(a.pitch, b.pitch, k),
    distance: Math.exp(logD) * (1 + arc * Math.sin(Math.PI * k)),
  };
}

export function createBasis(): CameraBasis {
  return { px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: -1 };
}

export function computeBasis(pose: CameraPose, out: CameraBasis = createBasis()): CameraBasis {
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  const sy = Math.sin(pose.yaw);
  const cy = Math.cos(pose.yaw);

  // Unit offset from target to camera
  const ox = cp * sy;
  const oy = sp;
  const oz = cp * cy;

  out.px = pose.tx + ox * pose.distance;
  out.py = pose.ty + oy * pose.distance;
  out.pz = pose.tz + oz * pose.distance;

  out.fx = -ox;
  out.fy = -oy;
  out.fz = -oz;

  // right = normalize(cross(forward, worldUp))
  let rx = -out.fz;
  let rz = out.fx;
  const rLen = Math.hypot(rx, rz) || 1;
  rx /= rLen;
  rz /= rLen;
  out.rx = rx;
  out.ry = 0;
  out.rz = rz;

  // up = cross(right, forward)
  out.ux = out.ry * out.fz - out.rz * out.fy;
  out.uy = out.rz * out.fx - out.rx * out.fz;
  out.uz = out.rx * out.fy - out.ry * out.fx;

  return out;
}

/** Camera-space depth of a world point (positive = in front of the camera) */
export function depthOf(b: CameraBasis, wx: number, wy: number, wz: number): number {
  return (wx - b.px) * b.fx + (wy - b.py) * b.fy + (wz - b.pz) * b.fz;
}

/**
 * Perspective-projects a world point. Returns false when the point is behind
 * the near plane (and leaves `out` untouched).
 */
export function projectPoint(
  b: CameraBasis,
  focal: number,
  cx: number,
  cy: number,
  wx: number,
  wy: number,
  wz: number,
  out: ScreenPoint,
): boolean {
  const dx = wx - b.px;
  const dy = wy - b.py;
  const dz = wz - b.pz;
  const zc = dx * b.fx + dy * b.fy + dz * b.fz;
  if (zc < NEAR_PLANE) return false;
  const xc = dx * b.rx + dy * b.ry + dz * b.rz;
  const yc = dx * b.ux + dy * b.uy + dz * b.uz;
  out.x = cx + (focal * xc) / zc;
  out.y = cy - (focal * yc) / zc;
  out.depth = zc;
  return true;
}

export function getFocalLength(width: number, height: number): number {
  return Math.min(width, height) * 1.05;
}

export function isPortraitViewport(width: number, height: number): boolean {
  return height > width * 1.08;
}

/**
 * Default bird's-eye overview pose. Portrait screens rotate the universe by
 * ~90 degrees so the long axis of the nebula field runs vertically.
 */
export function getDefaultPose(width: number, height: number): CameraPose {
  if (isPortraitViewport(width, height)) {
    return { tx: 0, ty: 0, tz: 0, yaw: Math.PI / 2 - 0.2, pitch: 1.02, distance: 1640 };
  }
  return { tx: 0, ty: 0, tz: 0, yaw: -0.3, pitch: 0.98, distance: 1720 };
}
