import {
  clamp,
  computeBasis,
  createBasis,
  depthOf,
  DISTANCE_MAX,
  DISTANCE_MIN,
  easeInOutCubic,
  getDefaultPose,
  getFocalLength,
  interpolatePose,
  lerp,
  PITCH_MAX,
  PITCH_MIN,
  projectPoint,
  type CameraBasis,
  type CameraPose,
  type ScreenPoint,
} from './math';
import {
  ACCENT_PALETTES,
  bakeGalaxyTexture,
  gaussian,
  getGlowSprite,
  type GalaxyTexture,
  type RGB,
} from './textures';
import { buildGalaxyDefs, getFocusPose, mulberry32, type GalaxyDef } from './world';

export interface NebulaScreenFrame {
  id: string;
  x: number;
  y: number;
  /** Projected on-screen radius of the galaxy disk (CSS px) */
  radius: number;
  depth: number;
  visible: boolean;
}

export type UniverseMode = 'overview' | 'flying' | 'focused';

export interface UniverseEngineOptions {
  canvas: HTMLCanvasElement;
  initialFocusId?: string | null;
  calm?: boolean;
  onFrame?: (frames: readonly NebulaScreenFrame[]) => void;
  onCamera?: (pose: CameraPose) => void;
}

const STAR_COLORS: RGB[] = [
  [214, 228, 255],
  [186, 210, 255],
  [240, 244, 255],
  [255, 255, 255],
  [255, 236, 206],
  [255, 214, 170],
  [168, 240, 222],
  [226, 196, 255],
];

const HAZE_COLORS: RGB[] = [
  [120, 150, 255],
  [96, 196, 246],
  [168, 132, 255],
  [255, 140, 200],
  [120, 236, 206],
  [200, 214, 255],
  [255, 210, 165],
];

const ALPHA_LEVELS = 10;
const DISK_RADIUS = 2600;
const REF_DEPTH = 1100;

interface PointCloud {
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  size: Float32Array;
  alpha: Float32Array;
  color: Uint8Array;
  /** Twinkle angular speed; 0 = steady star */
  twinkle: Float32Array;
}

interface HazeCloud {
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  radius: Float32Array;
  alpha: Float32Array;
  color: Uint8Array;
}

interface Flight {
  from: CameraPose;
  to: CameraPose;
  start: number;
  duration: number;
  arc: number;
  dofFrom: number;
  dofTo: number;
  fromFocus: string | null;
  toFocus: string | null;
  resolve: (completed: boolean) => void;
}

interface GalaxyRuntime {
  def: GalaxyDef;
  tex: GalaxyTexture | null;
  glow: HTMLCanvasElement;
  ringStyle: string;
  sortDepth: number;
  frame: NebulaScreenFrame;
}

function allocCloud(n: number): PointCloud {
  return {
    count: 0,
    x: new Float32Array(n),
    y: new Float32Array(n),
    z: new Float32Array(n),
    size: new Float32Array(n),
    alpha: new Float32Array(n),
    color: new Uint8Array(n),
    twinkle: new Float32Array(n),
  };
}

function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
}

/**
 * Canvas 2D "software 3D" renderer for the explorable universe:
 * - a whole spiral galactic disk built from thousands of 3D stars, open
 *   clusters and volumetric star-cloud haze,
 * - 11 procedurally textured galaxies/nebulae mapped onto tilted 3D planes,
 * - an orbit camera (drag / inertia / zoom / idle drift),
 * - slow cinematic fly-to transitions with a real depth-of-field model.
 */
export class UniverseEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onFrame?: (frames: readonly NebulaScreenFrame[]) => void;
  private readonly onCamera?: (pose: CameraPose) => void;

  private readonly galaxies: GalaxyRuntime[];
  private readonly galaxyById = new Map<string, GalaxyRuntime>();
  private readonly drawOrder: GalaxyRuntime[];
  private readonly frames: NebulaScreenFrame[];
  private bakeIndex = 0;

  private stars: PointCloud = allocCloud(0);
  private sky: PointCloud = allocCloud(0);
  private haze: HazeCloud = {
    count: 0,
    x: new Float32Array(0),
    y: new Float32Array(0),
    z: new Float32Array(0),
    radius: new Float32Array(0),
    alpha: new Float32Array(0),
    color: new Uint8Array(0),
  };
  private readonly starStyles: string[][];
  private readonly starSprites: HTMLCanvasElement[];
  private readonly hazeSprites: HTMLCanvasElement[];

  private width = 1;
  private height = 1;
  private dpr = 1;
  private focal = 1;

  private pose: CameraPose;
  private homePose: CameraPose;
  private zoomTarget: number;
  private readonly basis: CameraBasis = createBasis();

  private mode: UniverseMode = 'overview';
  private focusId: string | null = null;
  private dofStrength = 0;
  private flight: Flight | null = null;
  private flightProgress = 0;

  private calm: boolean;
  private interactive = true;
  private hoveredId: string | null = null;
  private dimmed = new Set<string>();

  private dragging = false;
  private velYaw = 0;
  private velPitch = 0;
  private lastOrbitAt = 0;
  private lastInteraction = 0;
  private userMoved = false;

  private spinTime = 0;
  private elapsed = 0;
  private rafId = 0;
  private lastNow = 0;
  private destroyed = false;

  private readonly pc: ScreenPoint = { x: 0, y: 0, depth: 0 };
  private readonly pu: ScreenPoint = { x: 0, y: 0, depth: 0 };
  private readonly pv: ScreenPoint = { x: 0, y: 0, depth: 0 };

  constructor(opts: UniverseEngineOptions) {
    this.canvas = opts.canvas;
    const ctx = opts.canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.onFrame = opts.onFrame;
    this.onCamera = opts.onCamera;
    this.calm = Boolean(opts.calm);

    this.galaxies = buildGalaxyDefs().map((def) => {
      const primary = ACCENT_PALETTES[def.accent].primary;
      const runtime: GalaxyRuntime = {
        def,
        tex: null,
        glow: getGlowSprite(primary),
        ringStyle: `rgba(${primary[0]},${primary[1]},${primary[2]},0.85)`,
        sortDepth: 0,
        frame: { id: def.id, x: 0, y: 0, radius: 0, depth: 0, visible: false },
      };
      this.galaxyById.set(def.id, runtime);
      return runtime;
    });
    this.drawOrder = [...this.galaxies];
    this.frames = this.galaxies.map((g) => g.frame);

    this.starStyles = STAR_COLORS.map((c) =>
      Array.from(
        { length: ALPHA_LEVELS },
        (_, k) => `rgba(${c[0]},${c[1]},${c[2]},${((k + 1) / ALPHA_LEVELS).toFixed(2)})`,
      ),
    );
    this.starSprites = STAR_COLORS.map((c) => getGlowSprite(c));
    this.hazeSprites = HAZE_COLORS.map((c) => getGlowSprite(c));

    this.measure();
    this.homePose = getDefaultPose(this.width, this.height);
    this.pose = { ...this.homePose };
    this.zoomTarget = this.pose.distance;

    const focusGalaxy = opts.initialFocusId ? this.galaxyById.get(opts.initialFocusId) : undefined;
    if (focusGalaxy) {
      this.pose = getFocusPose(focusGalaxy.def, this.homePose.yaw);
      this.mode = 'focused';
      this.focusId = focusGalaxy.def.id;
      this.dofStrength = 1;
    }

    this.buildClouds();

    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.lastNow = performance.now();
    this.lastInteraction = this.lastNow;
    this.rafId = requestAnimationFrame(this.tick);
  }

  // ------------------------------------------------------------------ public API

  getMode(): UniverseMode {
    return this.mode;
  }

  getPose(): CameraPose {
    return { ...this.pose };
  }

  setCalm(calm: boolean) {
    this.calm = calm;
  }

  setInteractive(interactive: boolean) {
    this.interactive = interactive;
    if (!interactive) {
      this.dragging = false;
      this.velYaw = 0;
      this.velPitch = 0;
    }
  }

  setHovered(id: string | null) {
    this.hoveredId = id;
  }

  setDimmed(ids: Iterable<string>) {
    this.dimmed = new Set(ids);
  }

  canOrbit(): boolean {
    return this.interactive && this.mode === 'overview' && this.flight === null;
  }

  beginDrag(): boolean {
    if (!this.canOrbit()) return false;
    this.dragging = true;
    this.velYaw = 0;
    this.velPitch = 0;
    this.lastOrbitAt = performance.now();
    this.userMoved = true;
    return true;
  }

  orbitBy(dxPx: number, dyPx: number) {
    if (!this.dragging) return;
    const now = performance.now();
    const dt = clamp((now - this.lastOrbitAt) / 1000, 0.008, 0.1);
    const dYaw = -dxPx * 0.0052;
    const dPitch = dyPx * 0.004;
    this.pose.yaw += dYaw;
    this.pose.pitch = clamp(this.pose.pitch + dPitch, PITCH_MIN, PITCH_MAX);
    this.velYaw = lerp(this.velYaw, dYaw / dt, 0.45);
    this.velPitch = lerp(this.velPitch, dPitch / dt, 0.45);
    this.lastOrbitAt = now;
    this.lastInteraction = now;
  }

  endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    const now = performance.now();
    if (now - this.lastOrbitAt > 110) {
      this.velYaw = 0;
      this.velPitch = 0;
    } else {
      this.velYaw = clamp(this.velYaw, -2.6, 2.6);
      this.velPitch = clamp(this.velPitch, -1.6, 1.6);
    }
    this.lastInteraction = now;
  }

  /** Keyboard / button orbit nudge (radians) */
  nudge(dYaw: number, dPitch: number) {
    if (!this.canOrbit()) return;
    this.velYaw += dYaw * 4.2;
    this.velPitch += dPitch * 4.2;
    this.lastInteraction = performance.now();
    this.userMoved = true;
  }

  zoomBy(factor: number) {
    if (!this.canOrbit()) return;
    this.zoomTarget = clamp(this.zoomTarget * factor, DISTANCE_MIN, DISTANCE_MAX);
    this.lastInteraction = performance.now();
    this.userMoved = true;
  }

  resetView(instant = false): Promise<boolean> {
    if (this.mode === 'focused') return Promise.resolve(false);
    const to = getDefaultPose(this.width, this.height);
    this.homePose = { ...to };
    this.userMoved = false;
    return this.startFlight(to, instant ? 0 : 1500, 0.04, 0, null, null);
  }

  /** Slow cinematic dolly into a nebula, ending in a depth-of-field focus pose */
  flyTo(id: string, instant = false): Promise<boolean> {
    const g = this.galaxyById.get(id);
    if (!g) return Promise.resolve(false);
    if (this.mode === 'overview' && this.flight === null) {
      this.homePose = { ...this.pose, distance: this.zoomTarget };
    }
    const fromFocus = this.flight ? this.flight.toFocus : this.focusId;
    const to = getFocusPose(g.def, this.pose.yaw);
    const travel = Math.hypot(to.tx - this.pose.tx, to.ty - this.pose.ty, to.tz - this.pose.tz);
    const switching = fromFocus !== null && fromFocus !== id;
    const duration = instant ? 0 : clamp(1350 + travel * 0.6, 1500, 2600);
    return this.startFlight(to, duration, switching ? 0.6 : 0.06, 1, id, fromFocus);
  }

  /** Pull back out of the focused nebula to the user's last bird's-eye pose */
  flyHome(instant = false): Promise<boolean> {
    const fromFocus = this.flight ? this.flight.toFocus : this.focusId;
    return this.startFlight({ ...this.homePose }, instant ? 0 : 1700, 0.05, 0, null, fromFocus);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    if (this.flight) {
      const f = this.flight;
      this.flight = null;
      f.resolve(false);
    }
  }

  // ------------------------------------------------------------------ internals

  private startFlight(
    to: CameraPose,
    duration: number,
    arc: number,
    dofTo: number,
    toFocus: string | null,
    fromFocus: string | null,
  ): Promise<boolean> {
    if (this.flight) {
      const prev = this.flight;
      this.flight = null;
      prev.resolve(false);
    }
    this.dragging = false;
    this.velYaw = 0;
    this.velPitch = 0;

    return new Promise<boolean>((resolve) => {
      this.flight = {
        from: { ...this.pose },
        to,
        start: performance.now(),
        duration,
        arc,
        dofFrom: this.dofStrength,
        dofTo,
        fromFocus,
        toFocus,
        resolve,
      };
      this.mode = 'flying';
      if (duration <= 0) {
        this.update(0, performance.now());
      }
    });
  }

  private measure() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dprCap = w * h > 1_600_000 ? 1.25 : 1.6;
    this.dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.focal = getFocalLength(w, h);
  }

  private readonly handleResize = () => {
    if (this.destroyed) return;
    this.measure();
    if (!this.userMoved) {
      this.homePose = getDefaultPose(this.width, this.height);
      if (this.mode === 'overview' && this.flight === null) {
        this.pose = { ...this.homePose };
        this.zoomTarget = this.pose.distance;
      }
    }
  };

  private readonly handleVisibility = () => {
    if (this.destroyed) return;
    if (document.visibilityState === 'hidden') {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    } else if (!this.rafId) {
      this.lastNow = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private readonly tick = (now: number) => {
    if (this.destroyed) return;
    if (document.visibilityState === 'hidden') {
      this.rafId = 0;
      return;
    }
    const dt = clamp((now - this.lastNow) / 1000, 0, 0.05);
    this.lastNow = now;
    this.bakeNext();
    this.update(dt, now);
    this.render();
    this.rafId = requestAnimationFrame(this.tick);
  };

  /** Progressive texture baking (one galaxy per frame keeps first paint instant) */
  private bakeNext() {
    if (this.bakeIndex >= this.galaxies.length) return;
    const g = this.galaxies[this.bakeIndex++];
    try {
      g.tex = bakeGalaxyTexture(g.def);
    } catch {
      g.tex = null;
    }
  }

  private buildClouds() {
    const q = clamp((this.width * this.height) / 1_300_000, 0.45, 1);
    const rand = mulberry32(0x5eed1234);

    const nDisk = Math.round(6200 * q);
    const nClusters = 16;
    const maxPerCluster = Math.round(230 * q);
    const stars = allocCloud(nDisk + nClusters * maxPerCluster);
    let i = 0;

    // Galactic disk: four logarithmic-ish spiral arms + inter-arm field stars
    for (; i < nDisk; i++) {
      const t = Math.pow(rand(), 0.75);
      let r: number;
      let theta: number;
      let off: number;
      if (rand() < 0.34) {
        r = DISK_RADIUS * Math.pow(rand(), 0.62);
        theta = rand() * Math.PI * 2;
        off = 0;
      } else {
        const arm = i % 4;
        r = (0.05 + 0.95 * t) * DISK_RADIUS;
        theta = (arm * Math.PI) / 2 + t * 4.4 + 0.35;
        off = gaussian(rand) * DISK_RADIUS * (0.028 + 0.055 * t);
      }
      const cs = Math.cos(theta);
      const sn = Math.sin(theta);
      const rn = r / DISK_RADIUS;
      stars.x[i] = cs * r - sn * off;
      stars.z[i] = sn * r + cs * off;
      stars.y[i] = gaussian(rand) * (16 + 80 * (1 - rn)) - 40;
      stars.color[i] = rn < 0.18 ? (rand() < 0.7 ? 4 : 5) : pick(rand, [0, 1, 2, 3, 3, 6, 7]);
      stars.size[i] = 0.7 + Math.pow(rand(), 3) * 2.4;
      stars.alpha[i] = 0.32 + rand() * 0.62;
      stars.twinkle[i] = rand() < 0.3 ? 0.8 + rand() * 2.4 : 0;
    }

    // Dense open & globular star clusters ("成片聚合的星团")
    for (let c = 0; c < nClusters; c++) {
      const cr = 480 + rand() * 1850;
      const ca = rand() * Math.PI * 2;
      const cx = Math.cos(ca) * cr;
      const cz = Math.sin(ca) * cr;
      const cy = -40 + gaussian(rand) * 30;
      const sigma = 26 + rand() * 46;
      const warm = rand() < 0.4;
      const n = Math.round((110 + rand() * 110) * q);
      for (let k = 0; k < n && i < stars.x.length; k++, i++) {
        stars.x[i] = cx + gaussian(rand) * sigma;
        stars.y[i] = cy + gaussian(rand) * sigma * 0.7;
        stars.z[i] = cz + gaussian(rand) * sigma;
        stars.color[i] = warm ? (rand() < 0.6 ? 4 : 5) : pick(rand, [0, 2, 3, 6]);
        stars.size[i] = 0.6 + Math.pow(rand(), 2) * 1.8;
        stars.alpha[i] = 0.4 + rand() * 0.55;
        stars.twinkle[i] = rand() < 0.25 ? 1 + rand() * 2 : 0;
      }
    }
    stars.count = i;
    this.stars = stars;

    // Infinitely distant celestial sphere (pure rotation parallax)
    const nSky = Math.round(1700 * q);
    const sky = allocCloud(nSky);
    for (let k = 0; k < nSky; k++) {
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      sky.x[k] = s * Math.cos(phi);
      sky.y[k] = u;
      sky.z[k] = s * Math.sin(phi);
      sky.size[k] = 0.6 + Math.pow(rand(), 4) * 1.8;
      sky.alpha[k] = 0.25 + rand() * 0.6;
      sky.color[k] = pick(rand, [0, 1, 2, 3, 4, 7]);
      sky.twinkle[k] = rand() < 0.4 ? 0.5 + rand() * 2 : 0;
    }
    sky.count = nSky;
    this.sky = sky;

    // Volumetric star-cloud haze following the spiral arms + warm central bulge
    const nArmHaze = Math.round(560 * q);
    const nBulge = 28;
    const total = nArmHaze + nBulge;
    const haze: HazeCloud = {
      count: total,
      x: new Float32Array(total),
      y: new Float32Array(total),
      z: new Float32Array(total),
      radius: new Float32Array(total),
      alpha: new Float32Array(total),
      color: new Uint8Array(total),
    };
    for (let k = 0; k < nArmHaze; k++) {
      const arm = k % 4;
      const t = Math.pow(rand(), 0.8);
      const r = (0.08 + 0.92 * t) * DISK_RADIUS;
      const theta = (arm * Math.PI) / 2 + t * 4.4 + 0.35 + gaussian(rand) * 0.12;
      const off = gaussian(rand) * DISK_RADIUS * 0.04;
      const cs = Math.cos(theta);
      const sn = Math.sin(theta);
      haze.x[k] = cs * r - sn * off;
      haze.z[k] = sn * r + cs * off;
      haze.y[k] = -50 + gaussian(rand) * 25;
      haze.radius[k] = 90 + rand() * 170;
      haze.alpha[k] = 0.045 + rand() * 0.06;
      haze.color[k] = pick(rand, [0, 0, 1, 1, 2, 3, 4, 5]);
    }
    for (let k = nArmHaze; k < total; k++) {
      const r = rand() * 320;
      const a = rand() * Math.PI * 2;
      haze.x[k] = Math.cos(a) * r;
      haze.z[k] = Math.sin(a) * r;
      haze.y[k] = -60 + gaussian(rand) * 20;
      haze.radius[k] = 200 + rand() * 260;
      haze.alpha[k] = 0.05 + rand() * 0.03;
      haze.color[k] = 6;
    }
    this.haze = haze;
  }

  private update(dt: number, now: number) {
    if (!this.calm) {
      this.spinTime += dt;
      this.elapsed += dt;
    }

    const f = this.flight;
    if (f) {
      const t = f.duration <= 0 ? 1 : clamp((now - f.start) / f.duration, 0, 1);
      const e = easeInOutCubic(t);
      this.pose = interpolatePose(f.from, f.to, e, f.arc);
      this.dofStrength = lerp(f.dofFrom, f.dofTo, e);
      this.flightProgress = e;
      if (t >= 1) {
        this.pose = { ...f.to };
        this.flight = null;
        this.focusId = f.toFocus;
        this.mode = f.toFocus ? 'focused' : 'overview';
        this.dofStrength = f.dofTo;
        if (this.mode === 'overview') {
          this.zoomTarget = this.pose.distance;
          this.lastInteraction = now;
        }
        f.resolve(true);
      }
      return;
    }

    if (this.mode === 'overview') {
      if (!this.dragging) {
        if (Math.abs(this.velYaw) > 1e-4 || Math.abs(this.velPitch) > 1e-4) {
          const decay = Math.exp(-dt * 4.2);
          this.pose.yaw += this.velYaw * dt;
          this.pose.pitch = clamp(this.pose.pitch + this.velPitch * dt, PITCH_MIN, PITCH_MAX);
          this.velYaw *= decay;
          this.velPitch *= decay;
        }
        if (!this.calm && this.interactive && now - this.lastInteraction > 3200) {
          this.pose.yaw += 0.02 * dt;
        }
      }
      const k = 1 - Math.exp(-dt * 7);
      this.pose.distance += (this.zoomTarget - this.pose.distance) * k;
    } else if (this.mode === 'focused' && !this.calm) {
      // Gentle orbit around the focused nebula, visible through the frosted panel
      this.pose.yaw += 0.03 * dt;
    }
  }

  private focusDepthFor(id: string | null): number {
    if (!id) return this.pose.distance;
    const g = this.galaxyById.get(id);
    if (!g) return this.pose.distance;
    return depthOf(this.basis, g.def.x, g.def.y, g.def.z);
  }

  private render() {
    const ctx = this.ctx;
    const { width: w, height: h, dpr } = this;
    const cx = w / 2;
    const cy = h / 2;
    const b = computeBasis(this.pose, this.basis);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';

    const dof = this.dofStrength;
    const focusDepth = this.flight
      ? lerp(
          this.focusDepthFor(this.flight.fromFocus),
          this.focusDepthFor(this.flight.toFocus),
          this.flightProgress,
        )
      : this.focusDepthFor(this.focusId);
    const dofRange = focusDepth * 0.45 + 60;
    const blurAt = (depth: number) =>
      dof <= 0.001 ? 0 : dof * clamp(Math.abs(depth - focusDepth) / dofRange, 0, 1);

    this.renderSky(b, cx, cy, dof);
    this.renderHaze(b, cx, cy, blurAt);
    this.renderStars(b, cx, cy, blurAt);
    this.renderGalaxies(b, cx, cy, blurAt);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    this.onFrame?.(this.frames);
    this.onCamera?.(this.pose);
  }

  private drawStar(x: number, y: number, size: number, alpha: number, ci: number) {
    if (alpha < 0.03) return;
    const ctx = this.ctx;
    if (size > 2.3) {
      const r = size * 1.6;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(this.starSprites[ci], x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
      return;
    }
    const ai = Math.min(ALPHA_LEVELS - 1, (alpha * ALPHA_LEVELS) | 0);
    ctx.fillStyle = this.starStyles[ci][ai];
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }

  private renderSky(b: CameraBasis, cx: number, cy: number, dof: number) {
    const s = this.sky;
    const { width: w, height: h, focal } = this;
    const t = this.elapsed;
    const blur = dof * 0.75;
    for (let i = 0; i < s.count; i++) {
      const dx = s.x[i];
      const dy = s.y[i];
      const dz = s.z[i];
      const zc = dx * b.fx + dy * b.fy + dz * b.fz;
      if (zc <= 0.05) continue;
      const sx = cx + (focal * (dx * b.rx + dy * b.ry + dz * b.rz)) / zc;
      const sy = cy - (focal * (dx * b.ux + dy * b.uy + dz * b.uz)) / zc;
      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
      let a = s.alpha[i];
      if (s.twinkle[i] > 0 && !this.calm) a *= 0.7 + 0.3 * Math.sin(t * s.twinkle[i] + i);
      let size = s.size[i];
      if (blur > 0.01) {
        size *= 1 + blur * 1.6;
        a /= 1 + blur * 2.2;
      }
      this.drawStar(sx, sy, size, a, s.color[i]);
    }
  }

  private renderHaze(b: CameraBasis, cx: number, cy: number, blurAt: (d: number) => number) {
    const hz = this.haze;
    const ctx = this.ctx;
    const { width: w, height: h, focal } = this;
    const p = this.pc;
    for (let i = 0; i < hz.count; i++) {
      if (!projectPoint(b, focal, cx, cy, hz.x[i], hz.y[i], hz.z[i], p)) continue;
      const sr = (hz.radius[i] * focal) / p.depth;
      if (sr < 1.5) continue;
      if (p.x < -sr || p.x > w + sr || p.y < -sr || p.y > h + sr) continue;
      const bl = blurAt(p.depth);
      let a = hz.alpha[i] * (1 - bl * 0.35);
      if (p.depth < 260) a *= p.depth / 260;
      if (a < 0.004) continue;
      const r = sr * (1 + bl * 0.35);
      ctx.globalAlpha = a;
      ctx.drawImage(this.hazeSprites[hz.color[i]], p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  private renderStars(b: CameraBasis, cx: number, cy: number, blurAt: (d: number) => number) {
    const st = this.stars;
    const { width: w, height: h, focal } = this;
    const t = this.elapsed;
    const p = this.pc;
    for (let i = 0; i < st.count; i++) {
      if (!projectPoint(b, focal, cx, cy, st.x[i], st.y[i], st.z[i], p)) continue;
      if (p.x < -8 || p.x > w + 8 || p.y < -8 || p.y > h + 8) continue;
      const persp = clamp(REF_DEPTH / p.depth, 0.45, 2.6);
      let size = st.size[i] * persp;
      let a = st.alpha[i] * clamp(0.55 + persp * 0.45, 0.4, 1);
      if (st.twinkle[i] > 0 && !this.calm) a *= 0.72 + 0.28 * Math.sin(t * st.twinkle[i] + i * 1.7);
      const bl = blurAt(p.depth);
      if (bl > 0.01) {
        size *= 1 + bl * 2.4;
        a /= 1 + bl * 2.8;
        if (size > 2.3 && st.alpha[i] < 0.6) continue;
      }
      this.drawStar(p.x, p.y, size, a, st.color[i]);
    }
  }

  private renderGalaxies(b: CameraBasis, cx: number, cy: number, blurAt: (d: number) => number) {
    const ctx = this.ctx;
    const { width: w, height: h, dpr, focal } = this;
    const pc = this.pc;
    const pu = this.pu;
    const pv = this.pv;

    for (const g of this.drawOrder) {
      g.sortDepth = depthOf(b, g.def.x, g.def.y, g.def.z);
    }
    this.drawOrder.sort((a, c) => c.sortDepth - a.sortDepth);

    for (const g of this.drawOrder) {
      const d = g.def;
      const fr = g.frame;
      const phi = d.phase + d.spinSpeed * this.spinTime;
      const cs = Math.cos(phi);
      const sn = Math.sin(phi);
      const R = d.radius;
      const ux = (d.axisA[0] * cs + d.axisB[0] * sn) * R;
      const uy = (d.axisA[1] * cs + d.axisB[1] * sn) * R;
      const uz = (d.axisA[2] * cs + d.axisB[2] * sn) * R;
      const vx = (-d.axisA[0] * sn + d.axisB[0] * cs) * R;
      const vy = (-d.axisA[1] * sn + d.axisB[1] * cs) * R;
      const vz = (-d.axisA[2] * sn + d.axisB[2] * cs) * R;

      if (
        !projectPoint(b, focal, cx, cy, d.x, d.y, d.z, pc) ||
        !projectPoint(b, focal, cx, cy, d.x + ux, d.y + uy, d.z + uz, pu) ||
        !projectPoint(b, focal, cx, cy, d.x + vx, d.y + vy, d.z + vz, pv)
      ) {
        fr.visible = false;
        continue;
      }

      const ax = pu.x - pc.x;
      const ay = pu.y - pc.y;
      const bx = pv.x - pc.x;
      const by = pv.y - pc.y;
      const rScreen = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));

      fr.x = pc.x;
      fr.y = pc.y;
      fr.radius = rScreen;
      fr.depth = pc.depth;
      fr.visible =
        pc.x > -rScreen && pc.x < w + rScreen && pc.y > -rScreen && pc.y < h + rScreen;
      if (!fr.visible) continue;

      const bl = blurAt(pc.depth);
      const hovered = this.hoveredId === d.id;
      let base = this.dimmed.has(d.id) ? 0.3 : 1;
      if (hovered) base *= 1.22;
      base *= clamp((pc.depth - R * 0.9) / (R * 0.8), 0, 1);
      if (base <= 0.005) continue;

      // Screen-aligned volumetric glow
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = clamp(0.22 * base * (1 + bl * 0.6), 0, 1);
      const hr = rScreen * (1.15 + bl * 0.25);
      ctx.drawImage(g.glow, pc.x - hr, pc.y - hr, hr * 2, hr * 2);

      if (!g.tex) continue;
      const half = g.tex.size / 2;
      ctx.setTransform(
        (dpr * ax) / half,
        (dpr * ay) / half,
        (dpr * bx) / half,
        (dpr * by) / half,
        dpr * pc.x,
        dpr * pc.y,
      );

      const sharpAlpha = base * (1 - bl);
      if (sharpAlpha > 0.01) {
        ctx.globalAlpha = clamp(sharpAlpha, 0, 1);
        ctx.drawImage(g.tex.sharp, -half, -half);
      }
      if (bl > 0.01) {
        const e = 1 + bl * 0.12;
        ctx.globalAlpha = clamp(base * bl * 0.95, 0, 1);
        ctx.drawImage(g.tex.soft, -half * e, -half * e, half * 2 * e, half * 2 * e);
      }

      if (hovered && this.mode === 'overview') {
        const scale = Math.max(0.0001, rScreen / half);
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = g.ringStyle;
        ctx.lineWidth = 1.4 / scale;
        ctx.setLineDash([7 / scale, 9 / scale]);
        ctx.lineDashOffset = (-this.elapsed * 14) / scale;
        ctx.beginPath();
        ctx.arc(0, 0, half * 0.98, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
  }
}
