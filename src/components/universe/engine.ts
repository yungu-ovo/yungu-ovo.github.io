import type { NebulaAccent } from '../../types/portfolio';
import {
  clamp, computeBasis, createBasis, depthOf, DISTANCE_MAX, DISTANCE_MIN, easeInOutCubic,
  getDefaultPose, getFocalLength, interpolatePose, lerp, PITCH_MAX, PITCH_MIN, projectPoint,
  type CameraBasis, type CameraPose, type ScreenPoint,
} from './math';
import { BLIT_FS, FULLSCREEN_VS, GALAXY_FS, GALAXY_VS, HAZE_FS, HAZE_VS, SKY_FS, STAR_FS, STAR_VS } from './shaders';
import { buildGalaxyDefs, gaussian, getFocusPose, mulberry32, type GalaxyDef } from './world';

export interface NebulaScreenFrame { id: string; x: number; y: number; radius: number; depth: number; visible: boolean; }
export type UniverseMode = 'overview' | 'flying' | 'focused';
export interface UniverseEngineOptions {
  canvas: HTMLCanvasElement;
  initialFocusId?: string | null;
  calm?: boolean;
  onFrame?: (frames: readonly NebulaScreenFrame[]) => void;
  onViewMovedChange?: (moved: boolean) => void;
}

export interface FlightCallbacks {
  revealAt?: number;
  onReveal?: () => void;
}

type RGB = [number, number, number];
interface Flight {
  from: CameraPose; to: CameraPose; start: number; duration: number; arc: number;
  dofFrom: number; dofTo: number; fromFocus: string | null; toFocus: string | null;
  revealAt: number; revealed: boolean; onReveal?: () => void;
  resolve: (completed: boolean) => void;
}
interface GalaxyRuntime { def: GalaxyDef; pal: { p: RGB; s: RGB; k: RGB; hex: string }; seedFrac: number; frame: NebulaScreenFrame; }
interface GLProg { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; }
interface GLRes {
  gl: WebGLRenderingContext;
  sky: GLProg; blit: GLProg; star: GLProg; haze: GLProg; galaxy: GLProg;
  triBuf: WebGLBuffer; quadBuf: WebGLBuffer; skyBuf: WebGLBuffer; starBuf: WebGLBuffer; hazeBuf: WebGLBuffer;
  skyCount: number; starCount: number; hazeVerts: number; maxPt: number;
  fbo: WebGLFramebuffer | null; fboTex: WebGLTexture | null; fboW: number; fboH: number;
}

const PALETTES: Record<NebulaAccent, { p: RGB; s: RGB; k: RGB; hex: string }> = {
  emerald: { p: [0.18, 0.90, 0.65], s: [0.13, 0.83, 0.93], k: [0.65, 0.95, 0.82], hex: '#2ee6a6' },
  cyan: { p: [0.13, 0.83, 0.93], s: [0.38, 0.65, 0.98], k: [0.73, 0.90, 0.99], hex: '#22d3ee' },
  violet: { p: [0.65, 0.55, 0.98], s: [0.91, 0.47, 0.98], k: [0.96, 0.45, 0.71], hex: '#a78bfa' },
  amber: { p: [0.98, 0.75, 0.14], s: [0.98, 0.44, 0.52], k: [0.99, 0.84, 0.67], hex: '#fbbf24' },
  blue: { p: [0.38, 0.65, 0.98], s: [0.65, 0.55, 0.98], k: [0.58, 0.77, 0.99], hex: '#60a5fa' },
};
const STAR_RGB: RGB[] = [[0.84,0.89,1],[0.73,0.82,1],[0.94,0.96,1],[1,1,1],[1,0.93,0.81],[1,0.84,0.67],[0.66,0.94,0.87],[0.89,0.77,1]];
const HAZE_RGB: RGB[] = [[0.47,0.59,1],[0.38,0.77,0.96],[0.66,0.52,1],[1,0.55,0.78],[0.47,0.93,0.81],[0.78,0.84,1],[1,0.82,0.65]];
const DISK_R = 2600;
const SKY_INTERVAL = 0.05;
const pick = <T>(r: () => number, a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];

function buildProg(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string, attribs: string[], uniforms: string[]): GLProg | null {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
    gl.deleteShader(s); return null;
  };
  const vs = mk(gl.VERTEX_SHADER, vsSrc), fs = mk(gl.FRAGMENT_SHADER, fsSrc);
  const prog = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !prog) { if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs); return null; }
  gl.attachShader(prog, vs); gl.attachShader(prog, fs);
  attribs.forEach((name, idx) => gl.bindAttribLocation(prog, idx, name));
  gl.linkProgram(prog);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const k of uniforms) u[k] = gl.getUniformLocation(prog, k);
  return { prog, u };
}

function write10(arr: Float32Array, o: number, v0: number, v1: number, v2: number, v3: number, v4: number, v5: number, v6: number, c: RGB) {
  arr[o] = v0; arr[o + 1] = v1; arr[o + 2] = v2; arr[o + 3] = v3; arr[o + 4] = v4;
  arr[o + 5] = v5; arr[o + 6] = v6; arr[o + 7] = c[0]; arr[o + 8] = c[1]; arr[o + 9] = c[2];
}

function buildGeometry(q: number) {
  const rand = mulberry32(0x5eed1234);
  const nDisk = Math.round(6200 * q), starArr = new Float32Array((nDisk + 16 * Math.round(230 * q)) * 10);
  let si = 0;

  for (let i = 0; i < nDisk; i++) {
    const t = Math.pow(rand(), 0.75), field = rand() < 0.34;
    const r = field ? DISK_R * Math.pow(rand(), 0.62) : (0.05 + 0.95 * t) * DISK_R;
    const th = field ? rand() * Math.PI * 2 : ((i % 4) * Math.PI) / 2 + t * 4.4 + 0.35;
    const off = field ? 0 : gaussian(rand) * DISK_R * (0.028 + 0.055 * t), rn = r / DISK_R;
    const col = STAR_RGB[rn < 0.18 ? (rand() < 0.7 ? 4 : 5) : pick(rand, [0, 1, 2, 3, 3, 6, 7])];
    write10(starArr, si++ * 10, Math.cos(th) * r - Math.sin(th) * off, gaussian(rand) * (16 + 80 * (1 - rn)) - 40, Math.sin(th) * r + Math.cos(th) * off,
      0.7 + Math.pow(rand(), 3) * 2.4, 0.32 + rand() * 0.62, rand() < 0.3 ? 0.8 + rand() * 2.4 : 0, i * 1.7, col);
  }
  for (let c = 0; c < 16; c++) {
    const cr = 480 + rand() * 1850, ca = rand() * Math.PI * 2, sig = 26 + rand() * 46, warm = rand() < 0.4;
    const cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr, cy = -40 + gaussian(rand) * 30, n = Math.round((110 + rand() * 110) * q);
    for (let k = 0; k < n && si * 10 < starArr.length; k++) {
      const col = STAR_RGB[warm ? (rand() < 0.6 ? 4 : 5) : pick(rand, [0, 2, 3, 6])];
      write10(starArr, si * 10, cx + gaussian(rand) * sig, cy + gaussian(rand) * sig * 0.7, cz + gaussian(rand) * sig,
        0.6 + Math.pow(rand(), 2) * 1.8, 0.4 + rand() * 0.55, rand() < 0.25 ? 1 + rand() * 2 : 0, si * 1.7, col);
      si++;
    }
  }

  const nSky = Math.round(1700 * q), skyData = new Float32Array(nSky * 10);
  for (let k = 0; k < nSky; k++) {
    const u = rand() * 2 - 1, phi = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    write10(skyData, k * 10, s * Math.cos(phi), u, s * Math.sin(phi),
      0.6 + Math.pow(rand(), 4) * 1.8, 0.25 + rand() * 0.6, rand() < 0.4 ? 0.5 + rand() * 2 : 0, k, STAR_RGB[pick(rand, [0, 1, 2, 3, 4, 7])]);
  }

  const nArm = Math.round(560 * q), nHaze = nArm + 28, hazeData = new Float32Array(nHaze * 60);
  const quad = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
  for (let k = 0; k < nHaze; k++) {
    const isArm = k < nArm, t = Math.pow(rand(), 0.8);
    const r = isArm ? (0.08 + 0.92 * t) * DISK_R : rand() * 320;
    const th = isArm ? ((k % 4) * Math.PI) / 2 + t * 4.4 + 0.35 + gaussian(rand) * 0.12 : rand() * Math.PI * 2;
    const off = isArm ? gaussian(rand) * DISK_R * 0.04 : 0;
    const x = Math.cos(th) * r - Math.sin(th) * off, z = Math.sin(th) * r + Math.cos(th) * off;
    const y = (isArm ? -50 : -60) + gaussian(rand) * (isArm ? 25 : 20);
    const rad = isArm ? 90 + rand() * 170 : 200 + rand() * 260, al = isArm ? 0.042 + rand() * 0.055 : 0.045 + rand() * 0.028;
    const col = HAZE_RGB[isArm ? pick(rand, [0, 0, 1, 1, 2, 3, 4, 5]) : 6];
    for (let v = 0; v < 6; v++) write10(hazeData, (k * 6 + v) * 10, x, y, z, quad[v * 2], quad[v * 2 + 1], rad, al, col);
  }
  return { starData: starArr.subarray(0, si * 10), starCount: si, skyData, skyCount: nSky, hazeData, hazeVerts: nHaze * 6 };
}

/**
 * Unified single-context WebGL 1 universe engine:
 * half-res cached sky dome FBO, static VBO 3D starfield & haze quads (0-GC hot loop),
 * 11 true-3D procedural galaxies with continuous bokeh DOF, demand-driven RAF sleep,
 * and automatic Canvas 2D fallback when WebGL is unavailable.
 */
export class UniverseEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly onFrame?: (frames: readonly NebulaScreenFrame[]) => void;
  private readonly onViewMovedChange?: (moved: boolean) => void;
  private readonly galaxies: GalaxyRuntime[];
  private readonly byId = new Map<string, GalaxyRuntime>();
  private readonly frames: NebulaScreenFrame[];
  private readonly basis: CameraBasis = createBasis();
  private readonly pc: ScreenPoint = { x: 0, y: 0, depth: 0 };
  private readonly pu: ScreenPoint = { x: 0, y: 0, depth: 0 };
  private readonly pv: ScreenPoint = { x: 0, y: 0, depth: 0 };

  private glRes: GLRes | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private width = 1; private height = 1; private dpr = 1; private focal = 1;
  private pose: CameraPose; private homePose: CameraPose; private zoomTarget: number;
  private mode: UniverseMode = 'overview'; private focusId: string | null = null;
  private dof = 0; private flight: Flight | null = null; private flightProg = 0;
  private calm: boolean; private interactive = true; private hoveredId: string | null = null;
  private dimmed = new Set<string>();
  private dragging = false; private velYaw = 0; private velPitch = 0;
  private lastOrbitAt = 0; private lastInteract = 0; private userMoved = false;
  private spinTime = 0; private elapsed = 8.4; private lastSkyT = -1;
  private lastSkyYaw = NaN; private lastSkyPitch = NaN;
  private dirty = true; private rafId = 0; private lastNow = 0; private destroyed = false;

  constructor(opts: UniverseEngineOptions) {
    this.canvas = opts.canvas; this.onFrame = opts.onFrame; this.onViewMovedChange = opts.onViewMovedChange; this.calm = Boolean(opts.calm);
    this.galaxies = buildGalaxyDefs().map((def) => {
      const rt: GalaxyRuntime = {
        def, pal: PALETTES[def.accent], seedFrac: (def.seed % 10000) / 10000,
        frame: { id: def.id, x: 0, y: 0, radius: 0, depth: 0, visible: false },
      };
      this.byId.set(def.id, rt);
      return rt;
    });
    this.frames = this.galaxies.map((g) => g.frame);
    this.measure();
    this.homePose = getDefaultPose(this.width, this.height);
    this.pose = { ...this.homePose }; this.zoomTarget = this.pose.distance;
    const init = opts.initialFocusId ? this.byId.get(opts.initialFocusId) : undefined;
    if (init) { this.pose = getFocusPose(init.def, this.homePose.yaw); this.mode = 'focused'; this.focusId = init.def.id; this.dof = 1; }

    if (!this.initWebGL()) {
      this.ctx2d = this.canvas.getContext('2d', { alpha: true });
      if (!this.ctx2d) this.canvas.style.opacity = '0';
    }
    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('visibilitychange', this.onVis);
    this.canvas.addEventListener('webglcontextlost', this.onCtxLost);
    this.canvas.addEventListener('webglcontextrestored', this.onCtxRestored);
    this.lastNow = this.lastInteract = performance.now();
    this.render();
    this.schedule();
  }

  syncFrames() { this.onFrame?.(this.frames); }
  getMode(): UniverseMode { return this.mode; }
  getPose(): CameraPose { return { ...this.pose }; }
  setCalm(calm: boolean) { if (this.calm !== calm) { this.calm = calm; this.wake(); } }
  setHovered(id: string | null) { if (this.hoveredId !== id) { this.hoveredId = id; this.wake(); } }
  setDimmed(ids: Iterable<string>) { this.dimmed = new Set(ids); this.wake(); }
  canOrbit() { return this.interactive && (this.mode === 'overview' || (this.flight !== null && this.flight.toFocus === null)); }
  isViewMoved() { return this.userMoved; }
  setInteractive(v: boolean) { this.interactive = v; if (!v) { this.dragging = false; this.velYaw = this.velPitch = 0; } this.wake(); }

  private setUserMoved(moved: boolean) {
    if (this.userMoved !== moved) {
      this.userMoved = moved;
      this.onViewMovedChange?.(moved);
    }
  }

  private cancelReturnFlight() {
    if (this.flight && this.flight.toFocus === null) {
      const f = this.flight;
      this.flight = null;
      this.mode = 'overview';
      this.focusId = null;
      this.dof = 0;
      this.zoomTarget = this.pose.distance;
      f.resolve(false);
    }
  }

  beginDrag(): boolean {
    if (!this.canOrbit()) return false;
    this.cancelReturnFlight();
    this.dragging = true; this.velYaw = this.velPitch = 0;
    this.lastOrbitAt = performance.now(); this.setUserMoved(true);
    this.wake(); return true;
  }

  orbitBy(dxPx: number, dyPx: number) {
    if (!this.dragging) return;
    const now = performance.now(), dt = clamp((now - this.lastOrbitAt) / 1000, 0.008, 0.1);
    const dY = -dxPx * 0.0052, dP = dyPx * 0.004;
    this.pose.yaw += dY; this.pose.pitch = clamp(this.pose.pitch + dP, PITCH_MIN, PITCH_MAX);
    this.velYaw = lerp(this.velYaw, dY / dt, 0.45); this.velPitch = lerp(this.velPitch, dP / dt, 0.45);
    this.lastOrbitAt = this.lastInteract = now; this.wake();
  }

  endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    const now = performance.now(), stale = now - this.lastOrbitAt > 110;
    this.velYaw = stale ? 0 : clamp(this.velYaw, -2.6, 2.6);
    this.velPitch = stale ? 0 : clamp(this.velPitch, -1.6, 1.6);
    this.lastInteract = now; this.wake();
  }

  nudge(dYaw: number, dPitch: number) {
    if (!this.canOrbit()) return;
    this.cancelReturnFlight();
    this.velYaw += dYaw * 4.2; this.velPitch += dPitch * 4.2;
    this.lastInteract = performance.now(); this.setUserMoved(true); this.wake();
  }

  zoomBy(factor: number) {
    if (!this.canOrbit()) return;
    this.cancelReturnFlight();
    this.zoomTarget = clamp(this.zoomTarget * factor, DISTANCE_MIN, DISTANCE_MAX);
    this.lastInteract = performance.now(); this.setUserMoved(true); this.wake();
  }

  resetView(instant = false): Promise<boolean> {
    if (this.mode === 'focused') return Promise.resolve(false);
    const to = getDefaultPose(this.width, this.height);
    this.homePose = { ...to }; this.setUserMoved(false);
    return this.startFlight(to, instant ? 0 : 760, 0.04, 0, null, null);
  }

  flyTo(id: string, instant = false, callbacks?: FlightCallbacks): Promise<boolean> {
    const g = this.byId.get(id);
    if (!g) return Promise.resolve(false);
    if (this.mode === 'overview' && !this.flight) this.homePose = { ...this.pose, distance: this.zoomTarget };
    const fromFocus = this.flight ? this.flight.toFocus : this.focusId;
    const to = getFocusPose(g.def, this.pose.yaw);
    const dist = Math.hypot(to.tx - this.pose.tx, to.ty - this.pose.ty, to.tz - this.pose.tz);
    const duration = instant ? 0 : clamp(620 + dist * 0.22, 660, 940);
    const arc = fromFocus && fromFocus !== id ? 0.34 : 0.05;
    return this.startFlight(to, duration, arc, 1, id, fromFocus, callbacks);
  }

  flyHome(instant = false, callbacks?: FlightCallbacks): Promise<boolean> {
    return this.startFlight(
      { ...this.homePose },
      instant ? 0 : 620,
      0.04,
      0,
      null,
      this.flight ? this.flight.toFocus : this.focusId,
      callbacks,
    );
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
    this.canvas.removeEventListener('webglcontextlost', this.onCtxLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onCtxRestored);
    const r = this.glRes;
    if (r) {
      if (r.fbo) r.gl.deleteFramebuffer(r.fbo);
      if (r.fboTex) r.gl.deleteTexture(r.fboTex);
      for (const b of [r.triBuf, r.quadBuf, r.skyBuf, r.starBuf, r.hazeBuf]) r.gl.deleteBuffer(b);
      for (const p of [r.sky, r.blit, r.star, r.haze, r.galaxy]) r.gl.deleteProgram(p.prog);
      this.glRes = null;
    }
    if (this.flight) { const f = this.flight; this.flight = null; f.resolve(false); }
  }

  private initWebGL(): boolean {
    const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl) return false;
    const camU = ['uCamPos', 'uRight', 'uUp', 'uFwd', 'uHalfRes'];
    const sky = buildProg(gl, FULLSCREEN_VS, SKY_FS, ['aPos'], ['uRes', 'uTime', 'uCamera']);
    const blit = buildProg(gl, FULLSCREEN_VS, BLIT_FS, ['aPos'], ['uTex']);
    const star = buildProg(gl, STAR_VS, STAR_FS, ['aPos', 'aMeta', 'aColor'], [...camU, 'uDof', 'uCfg']);
    const haze = buildProg(gl, HAZE_VS, HAZE_FS, ['aPos', 'aCorner', 'aMeta', 'aColor'], [...camU, 'uDof']);
    const galaxy = buildProg(gl, GALAXY_VS, GALAXY_FS, ['aQuad'], [...camU, 'uCenter', 'uAxisA', 'uAxisB', 'uGeom', 'uMeta', 'uFx', 'uPrimary', 'uSecondary', 'uKnot']);
    if (!sky || !blit || !star || !haze || !galaxy) return false;

    const mkBuf = (data: Float32Array) => {
      const b = gl.createBuffer();
      if (!b) return null;
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    const geom = buildGeometry(clamp((this.width * this.height) / 1_300_000, 0.55, 1));
    const triBuf = mkBuf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const quadBuf = mkBuf(new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
    const skyBuf = mkBuf(geom.skyData), starBuf = mkBuf(geom.starData), hazeBuf = mkBuf(geom.hazeData);
    if (!triBuf || !quadBuf || !skyBuf || !starBuf || !hazeBuf) return false;
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
    this.glRes = {
      gl, sky, blit, star, haze, galaxy, triBuf, quadBuf, skyBuf, starBuf, hazeBuf,
      skyCount: geom.skyCount, starCount: geom.starCount, hazeVerts: geom.hazeVerts,
      maxPt: range ? Math.min(range[1], 128) : 64, fbo: null, fboTex: null, fboW: 0, fboH: 0,
    };
    this.ensureSkyFbo();
    return true;
  }

  private ensureSkyFbo() {
    const r = this.glRes;
    if (!r) return;
    const { gl } = r;
    const fw = Math.max(1, Math.min(960, Math.round(this.width * 0.5)));
    const fh = Math.max(1, Math.min(540, Math.round(this.height * 0.5)));
    if (r.fbo && r.fboW === fw && r.fboH === fh) return;
    if (r.fbo) gl.deleteFramebuffer(r.fbo);
    if (r.fboTex) gl.deleteTexture(r.fboTex);
    r.fbo = r.fboTex = null;
    const tex = gl.createTexture(), fbo = gl.createFramebuffer();
    if (!tex || !fbo) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      r.fbo = fbo; r.fboTex = tex; r.fboW = fw; r.fboH = fh; this.lastSkyT = -1;
    } else { gl.deleteFramebuffer(fbo); gl.deleteTexture(tex); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private wake() { this.dirty = true; this.schedule(); }
  private needsLoop() {
    if (this.mode === 'focused' && !this.flight) return false;
    return Boolean(this.flight || this.dragging || Math.abs(this.velYaw) > 1e-4 || Math.abs(this.velPitch) > 1e-4
      || (this.mode === 'overview' && Math.abs(this.zoomTarget - this.pose.distance) > 0.25) || !this.calm);
  }
  private schedule() {
    if (this.destroyed || this.rafId || document.visibilityState === 'hidden') return;
    this.lastNow = performance.now(); this.rafId = requestAnimationFrame(this.tick);
  }

  private startFlight(
    to: CameraPose, duration: number, arc: number, dofTo: number,
    toFocus: string | null, fromFocus: string | null, callbacks?: FlightCallbacks,
  ) {
    if (this.flight) { const prev = this.flight; this.flight = null; prev.resolve(false); }
    this.dragging = false; this.velYaw = this.velPitch = 0;
    const revealAt = callbacks?.revealAt ?? 1;
    return new Promise<boolean>((resolve) => {
      this.flight = {
        from: { ...this.pose }, to, start: performance.now(), duration, arc,
        dofFrom: this.dof, dofTo, fromFocus, toFocus,
        revealAt, revealed: false, onReveal: callbacks?.onReveal, resolve,
      };
      this.mode = 'flying';
      if (duration <= 0) { this.update(0, performance.now()); this.render(); } else this.wake();
    });
  }

  private measure() {
    this.width = Math.max(1, window.innerWidth); this.height = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr); this.canvas.height = Math.round(this.height * this.dpr);
    this.focal = getFocalLength(this.width, this.height);
  }

  private readonly onResize = () => {
    if (this.destroyed) return;
    this.measure(); this.ensureSkyFbo();
    if (!this.userMoved) {
      this.homePose = getDefaultPose(this.width, this.height);
      if (this.mode === 'overview' && !this.flight) { this.pose = { ...this.homePose }; this.zoomTarget = this.pose.distance; }
    }
    this.lastSkyT = -1; this.wake();
  };
  private readonly onVis = () => {
    if (this.destroyed) return;
    if (document.visibilityState === 'hidden') { if (this.rafId) cancelAnimationFrame(this.rafId); this.rafId = 0; }
    else if (this.dirty || this.needsLoop()) this.schedule();
  };
  private readonly onCtxLost = (e: Event) => { e.preventDefault(); if (this.rafId) cancelAnimationFrame(this.rafId); this.rafId = 0; this.glRes = null; this.canvas.style.opacity = '0'; };
  private readonly onCtxRestored = () => { if (!this.destroyed && this.initWebGL()) { this.canvas.style.opacity = '1'; this.lastSkyT = -1; this.wake(); } };

  private readonly tick = (now: number) => {
    this.rafId = 0;
    if (this.destroyed || document.visibilityState === 'hidden') return;
    const dt = clamp((now - this.lastNow) / 1000, 0, 0.05);
    this.lastNow = now;
    this.update(dt, now);
    this.render();
    this.dirty = false;
    if (this.needsLoop()) this.rafId = requestAnimationFrame(this.tick);
  };

  private update(dt: number, now: number) {
    if (!this.calm) { this.spinTime += dt; this.elapsed += dt; }
    const f = this.flight;
    if (f) {
      const t = f.duration <= 0 ? 1 : clamp((now - f.start) / f.duration, 0, 1), e = easeInOutCubic(t);
      this.pose = interpolatePose(f.from, f.to, e, f.arc);
      this.dof = lerp(f.dofFrom, f.dofTo, e); this.flightProg = e;
      if (!f.revealed && t >= f.revealAt) {
        f.revealed = true;
        f.onReveal?.();
      }
      if (t >= 1) {
        this.pose = { ...f.to }; this.flight = null; this.focusId = f.toFocus;
        this.mode = f.toFocus ? 'focused' : 'overview'; this.dof = f.dofTo;
        if (this.mode === 'overview') { this.zoomTarget = this.pose.distance; this.lastInteract = now; }
        f.resolve(true);
      }
      return;
    }
    if (this.mode === 'overview') {
      if (!this.dragging) {
        if (Math.abs(this.velYaw) > 1e-4 || Math.abs(this.velPitch) > 1e-4) {
          const dec = Math.exp(-dt * 4.2);
          this.pose.yaw += this.velYaw * dt;
          this.pose.pitch = clamp(this.pose.pitch + this.velPitch * dt, PITCH_MIN, PITCH_MAX);
          this.velYaw = Math.abs(this.velYaw * dec) <= 1e-4 ? 0 : this.velYaw * dec;
          this.velPitch = Math.abs(this.velPitch * dec) <= 1e-4 ? 0 : this.velPitch * dec;
        }
        // Pause idle auto-rotation whenever the user hovers/focuses a nebula so targets never drift away
        if (!this.calm && this.interactive && !this.hoveredId && now - this.lastInteract > 3200) this.pose.yaw += 0.018 * dt;
      }
      const diff = this.zoomTarget - this.pose.distance;
      this.pose.distance = Math.abs(diff) > 0.25 ? this.pose.distance + diff * (1 - Math.exp(-dt * 7)) : this.zoomTarget;
    }
  }

  private focusDepthFor(id: string | null) {
    const g = id ? this.byId.get(id) : undefined;
    return g ? depthOf(this.basis, g.def.x, g.def.y, g.def.z) : this.pose.distance;
  }

  private setAttribCount(gl: WebGLRenderingContext, count: number) {
    for (let i = 0; i < 4; i++) if (i < count) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i);
  }

  private setCam(gl: WebGLRenderingContext, p: GLProg, b: CameraBasis) {
    gl.useProgram(p.prog);
    gl.uniform3f(p.u.uCamPos, b.px, b.py, b.pz); gl.uniform3f(p.u.uRight, b.rx, b.ry, b.rz);
    gl.uniform3f(p.u.uUp, b.ux, b.uy, b.uz); gl.uniform3f(p.u.uFwd, b.fx, b.fy, b.fz);
    gl.uniform2f(p.u.uHalfRes, this.width / 2, this.height / 2);
  }

  private render() {
    const b = computeBasis(this.pose, this.basis);
    const { width: w, height: h, focal, pc, pu, pv } = this, cx = w / 2, cy = h / 2;
    for (const g of this.galaxies) {
      const d = g.def, fr = g.frame;
      if (!projectPoint(b, focal, cx, cy, d.x, d.y, d.z, pc)) { fr.visible = false; continue; }
      const phi = d.phase + d.spinSpeed * this.spinTime, cs = Math.cos(phi), sn = Math.sin(phi), R = d.radius;
      const a = d.axisA, e = d.axisB;
      const rScreen =
        projectPoint(b, focal, cx, cy, d.x + (a[0] * cs + e[0] * sn) * R, d.y + (a[1] * cs + e[1] * sn) * R, d.z + (a[2] * cs + e[2] * sn) * R, pu) &&
        projectPoint(b, focal, cx, cy, d.x + (-a[0] * sn + e[0] * cs) * R, d.y + (-a[1] * sn + e[1] * cs) * R, d.z + (-a[2] * sn + e[2] * cs) * R, pv)
          ? Math.max(Math.hypot(pu.x - pc.x, pu.y - pc.y), Math.hypot(pv.x - pc.x, pv.y - pc.y))
          : (R * focal) / pc.depth;
      fr.x = pc.x; fr.y = pc.y; fr.radius = rScreen; fr.depth = pc.depth;
      fr.visible = pc.x > -rScreen && pc.x < w + rScreen && pc.y > -rScreen && pc.y < h + rScreen;
    }

    const focusD = this.flight
      ? lerp(this.focusDepthFor(this.flight.fromFocus), this.focusDepthFor(this.flight.toFocus), this.flightProg)
      : this.focusDepthFor(this.focusId);
    if (this.glRes) this.renderWebGL(b, focusD, focusD * 0.45 + 60);
    else if (this.ctx2d) this.renderFallback2D();
    this.onFrame?.(this.frames);
  }

  private renderWebGL(b: CameraBasis, focusD: number, dofRange: number) {
    const r = this.glRes!, { gl } = r;
    const cw = this.canvas.width, ch = this.canvas.height;
    const camMoved = Math.abs(this.pose.yaw - this.lastSkyYaw) > 1e-4 || Math.abs(this.pose.pitch - this.lastSkyPitch) > 1e-4;
    const skyStale = this.lastSkyT < 0 || (!this.calm && this.elapsed - this.lastSkyT >= SKY_INTERVAL);

    const drawSky = (vw: number, vh: number) => {
      gl.viewport(0, 0, vw, vh); gl.useProgram(r.sky.prog); gl.bindBuffer(gl.ARRAY_BUFFER, r.triBuf); this.setAttribCount(gl, 1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(r.sky.u.uRes, vw, vh); gl.uniform1f(r.sky.u.uTime, this.elapsed); gl.uniform2f(r.sky.u.uCamera, this.pose.yaw, this.pose.pitch - 0.98);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.disable(gl.BLEND);
    if (r.fbo && r.fboTex) {
      if (camMoved || skyStale) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, r.fbo); drawSky(r.fboW, r.fboH); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this.lastSkyT = this.elapsed; this.lastSkyYaw = this.pose.yaw; this.lastSkyPitch = this.pose.pitch;
      }
      gl.viewport(0, 0, cw, ch); gl.useProgram(r.blit.prog); gl.bindBuffer(gl.ARRAY_BUFFER, r.triBuf); this.setAttribCount(gl, 1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.fboTex); gl.uniform1i(r.blit.u.uTex, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else drawSky(cw, ch);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const drawStars = (buf: WebGLBuffer, count: number, inf: number) => {
      this.setCam(gl, r.star, b); gl.uniform4f(r.star.u.uDof, this.dof, focusD, dofRange, inf);
      gl.uniform4f(r.star.u.uCfg, this.focal, this.dpr, this.elapsed, this.calm ? -r.maxPt : r.maxPt);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); this.setAttribCount(gl, 3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 28);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    drawStars(r.skyBuf, r.skyCount, 1);

    this.setCam(gl, r.haze, b); gl.uniform4f(r.haze.u.uDof, this.dof, focusD, dofRange, this.focal);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.hazeBuf); this.setAttribCount(gl, 4);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, 20); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 40, 28);
    gl.drawArrays(gl.TRIANGLES, 0, r.hazeVerts);
    drawStars(r.starBuf, r.starCount, 0);

    const gp = r.galaxy;
    this.setCam(gl, gp, b);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.quadBuf); this.setAttribCount(gl, 1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const g of this.galaxies) {
      if (!g.frame.visible) continue;
      const d = g.def, depth = g.frame.depth;
      const bl = this.dof <= 0.001 ? 0 : this.dof * clamp(Math.abs(depth - focusD) / dofRange, 0, 1);
      const hov = this.hoveredId === d.id;
      const alpha = (this.dimmed.has(d.id) ? 0.3 : 1) * (hov ? 1.2 : 1) * clamp((depth - d.radius * 0.85) / (d.radius * 0.8), 0, 1);
      if (alpha <= 0.005) continue;
      gl.uniform3f(gp.u.uCenter, d.x, d.y, d.z);
      gl.uniform3fv(gp.u.uAxisA, d.axisA); gl.uniform3fv(gp.u.uAxisB, d.axisB);
      gl.uniform3f(gp.u.uGeom, this.focal, d.radius, d.phase + d.spinSpeed * this.spinTime);
      gl.uniform4f(gp.u.uMeta, d.styleCode, d.arms, g.seedFrac, bl);
      gl.uniform3f(gp.u.uFx, alpha, hov && this.mode === 'overview' ? 1 : 0, this.elapsed);
      gl.uniform3fv(gp.u.uPrimary, g.pal.p); gl.uniform3fv(gp.u.uSecondary, g.pal.s); gl.uniform3fv(gp.u.uKnot, g.pal.k);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  private renderFallback2D() {
    const ctx = this.ctx2d!;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, this.width, this.height);
    // Subtle fallback background stars so non-WebGL view remains cosmic
    ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
    const rand = mulberry32(0x2d57a2);
    for (let i = 0; i < 120; i++) {
      const sx = rand() * this.width, sy = rand() * this.height, sr = 0.6 + rand() * 1.3;
      ctx.globalAlpha = 0.22 + rand() * 0.55;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const g of this.galaxies) {
      if (!g.frame.visible) continue;
      const rad = Math.max(18, g.frame.radius), gr = ctx.createRadialGradient(g.frame.x, g.frame.y, 0, g.frame.x, g.frame.y, rad);
      const hov = this.hoveredId === g.def.id;
      gr.addColorStop(0, '#fff7e6'); gr.addColorStop(0.28, g.pal.hex); gr.addColorStop(1, 'transparent');
      ctx.globalAlpha = (this.dimmed.has(g.def.id) ? 0.25 : 0.72) * (hov ? 1.2 : 1);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(g.frame.x, g.frame.y, rad, 0, Math.PI * 2); ctx.fill();
      if (hov) {
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = g.pal.hex;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(g.frame.x, g.frame.y, rad * 0.92, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
