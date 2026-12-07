export interface SkyCameraState {
  /** Normalized pointer/parallax offset in [-1, 1] */
  panX: number;
  panY: number;
  /** Target focal point in normalized viewport coordinates [0..1] during warp */
  focalX: number;
  focalY: number;
  /** Warp streak intensity [0..1] (0 = resting, 1 = peak warp) */
  warpIntensity: number;
  /** Subtle zoom/push scale [1..1.28] */
  zoom: number;
}

export const DEFAULT_SKY_CAMERA_STATE: SkyCameraState = {
  panX: 0,
  panY: 0,
  focalX: 0.5,
  focalY: 0.5,
  warpIntensity: 0,
  zoom: 1,
};
