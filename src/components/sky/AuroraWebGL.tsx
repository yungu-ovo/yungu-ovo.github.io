import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type { SkyCameraState } from './types';

export interface AuroraWebGLProps {
  calmMode: boolean;
  cameraRef: MutableRefObject<SkyCameraState>;
}

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uCamera;
  uniform vec2 uFocal;
  uniform float uWarp;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  // Domain-warped wispy emission/reflection nebula cloud
  float nebulaCloud(vec2 p, vec2 drift, float scale) {
    vec2 q = p * scale;
    float w1 = fbm(q + drift);
    float w2 = fbm(q * 1.65 + vec2(w1 * 1.45, -w1 * 1.15) - drift * 0.6);
    return smoothstep(0.32, 0.84, w2);
  }

  // Subtle cosmic aurora-like filament flowing along magnetic field lines
  vec3 cosmicFilament(vec2 uv, float t, float baseY, float scaleX, float phase, float strength) {
    float x = uv.x * scaleX + phase;
    float wave =
      sin(x * 1.12 + t * 0.14) * 0.055 +
      sin(x * 2.35 - t * 0.09 + 1.4) * 0.028 +
      (noise(vec2(x * 0.85, t * 0.05 + phase)) - 0.5) * 0.07;

    float dy = uv.y - (baseY + wave);
    float lowerEdge = smoothstep(-0.045, 0.018, dy);
    float upperDecay = exp(-max(dy, 0.0) * 6.2);
    float verticalProfile = lowerEdge * upperDecay;

    float rayField =
      noise(vec2(x * 4.4 + sin(t * 0.07 + dy * 2.0) * 0.3, dy * 1.5 - t * 0.04)) * 0.65 +
      noise(vec2(x * 10.5 - t * 0.035, dy * 0.9)) * 0.35;
    float rays = smoothstep(0.30, 0.88, rayField);

    float spanMask = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.76, uv.x);
    float shimmer = 0.68 + 0.32 * sin(x * 1.7 - t * 0.19 + phase);
    float intensity = verticalProfile * (0.42 + 0.82 * rays) * spanMask * shimmer * strength;

    vec3 emerald = vec3(0.16, 0.90, 0.64);
    vec3 cyan = vec3(0.14, 0.76, 0.92);
    vec3 violet = vec3(0.56, 0.34, 0.96);

    float alt = clamp(dy / 0.25, 0.0, 1.0);
    vec3 col = mix(emerald, cyan, smoothstep(0.05, 0.44, alt));
    col = mix(col, violet, smoothstep(0.38, 0.92, alt));
    return col * intensity;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float t = uTime;
    float warp = clamp(uWarp, 0.0, 1.0);

    // Orbit-coupled deep sky drift (smooth 360-degree wrap via sin/cos + pitch shift)
    vec2 warpedUv = uv;
    float yawShiftX = sin(uCamera.x) * 0.16;
    float yawShiftY = (cos(uCamera.x) - 1.0) * 0.08;
    vec2 camOffset = vec2(yawShiftX, yawShiftY - clamp(uCamera.y, -0.8, 0.8) * 0.18);

    // 1. Deep cosmic void dome
    vec3 zenithCol = vec3(0.008, 0.016, 0.044);
    vec3 midSkyCol = vec3(0.018, 0.042, 0.098);
    vec3 horizonAirglow = vec3(0.036, 0.082, 0.168);

    vec3 sky = mix(midSkyCol, zenithCol, smoothstep(0.05, 0.92, warpedUv.y));
    float lowHorizonGlow = exp(-warpedUv.y * 4.4) * 0.42;
    sky = mix(sky, horizonAirglow, lowHorizonGlow * 0.48);

    // 2. Diagonal Milky Way Galactic Band (~30 deg tilt)
    vec2 centered = (warpedUv - vec2(0.50, 0.52) + camOffset) * vec2(aspect, 1.0);
    float ang = -0.52;
    mat2 rotMW = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
    vec2 mw = rotMW * centered;

    float bandCore = exp(-mw.y * mw.y * 12.5);
    float bandHalo = exp(-mw.y * mw.y * 3.1);
    float dustMain = fbm(mw * vec2(2.1, 3.5) + vec2(2.4 + t * 0.003, -1.1));
    float dustFine = fbm(mw * vec2(5.2, 7.0) + vec2(-3.2, 4.7 - t * 0.002));

    // Great Rift dark dust absorption lane splitting the Milky Way spine
    float riftNoise = fbm(mw * vec2(3.0, 6.0) + vec2(8.1, 1.9));
    float darkRift = exp(-pow(mw.y + (riftNoise - 0.5) * 0.13, 2.0) * 62.0) * smoothstep(0.30, 0.74, riftNoise);

    // Warm galactic core bulge
    float coreGlow = exp(-length((mw - vec2(0.24, 0.02)) * vec2(1.05, 2.1)) * 1.9);

    vec3 mwWarm = vec3(0.97, 0.87, 0.71);
    vec3 mwCool = vec3(0.34, 0.58, 0.94);
    vec3 mwViolet = vec3(0.50, 0.36, 0.84);

    vec3 milkyWay =
      mwCool * bandHalo * dustMain * 0.24 +
      mwWarm * bandCore * (0.44 * dustMain + 0.56 * dustFine) * (0.18 + 0.24 * coreGlow) +
      mwViolet * bandHalo * dustFine * 0.10;

    milkyWay *= 1.0 - darkRift * 0.66;
    sky += milkyWay;

    // 3. Multi-layered colorful emission & reflection nebulae
    vec2 nebSpace = (warpedUv - 0.5 + camOffset * 1.35) * vec2(aspect, 1.0);
    vec2 driftA = vec2(t * 0.006, -t * 0.004);
    vec2 driftB = vec2(-t * 0.005, t * 0.005);

    // Emerald-Teal Lagoon Nebula (top-center / inner core)
    float dEmerald = length((nebSpace - vec2(-0.08, 0.18)) * vec2(0.95, 1.35));
    float maskEmerald = exp(-dEmerald * dEmerald * 3.8);
    float cloudEmerald = nebulaCloud(nebSpace + vec2(1.2, 0.4), driftA, 2.2);
    vec3 colEmerald = vec3(0.14, 0.88, 0.64) * maskEmerald * cloudEmerald * 0.34;

    // Glacial Cyan Veil Nebula (left / outer wing)
    float dCyan = length((nebSpace - vec2(-0.56, 0.06)) * vec2(1.05, 1.2));
    float maskCyan = exp(-dCyan * dCyan * 3.6);
    float cloudCyan = nebulaCloud(nebSpace - vec2(2.1, -0.7), driftB, 2.5);
    vec3 colCyan = vec3(0.13, 0.78, 0.95) * maskCyan * cloudCyan * 0.32;

    // Ionized Violet & Magenta Nebula (upper-right & right sector)
    float dViolet = length((nebSpace - vec2(0.48, 0.16)) * vec2(0.95, 1.25));
    float maskViolet = exp(-dViolet * dViolet * 3.3);
    float cloudViolet = nebulaCloud(nebSpace + vec2(-1.8, 2.3), driftA * 0.8, 2.35);
    vec3 colViolet = vec3(0.56, 0.35, 0.96) * maskViolet * cloudViolet * 0.36;

    // Warm Amber & Rose Core Dust (lower-left & lower-right galactic rim)
    float dAmberL = length((nebSpace - vec2(-0.42, -0.26)) * vec2(1.0, 1.35));
    float dAmberR = length((nebSpace - vec2(0.38, -0.24)) * vec2(1.0, 1.3));
    float maskAmber = exp(-dAmberL * dAmberL * 4.0) + exp(-dAmberR * dAmberR * 4.2) * 0.75;
    float cloudAmber = nebulaCloud(nebSpace + vec2(3.4, -1.9), driftB * 0.7, 2.7);
    vec3 colAmber = mix(vec3(0.96, 0.66, 0.24), vec3(0.94, 0.42, 0.56), cloudAmber * 0.45) * maskAmber * cloudAmber * 0.24;

    sky += colEmerald + colCyan + colViolet + colAmber;

    // 4. Subtle cosmic filaments drifting gently through upper sky
    vec2 fUv = vec2(warpedUv.x + camOffset.x * 0.6, warpedUv.y + camOffset.y * 0.6);
    vec3 filaments = vec3(0.0);
    filaments += cosmicFilament(fUv, t, 0.58, 2.5, 0.4, 0.24);
    filaments += cosmicFilament(fUv, t * 0.82, 0.66, 3.2, 2.4, 0.18);
    filaments += cosmicFilament(fUv, t * 1.08, 0.46, 2.1, 4.9, 0.13);
    sky += filaments;

    // Soft cinema-graded perimeter vignette (no bright warp flash)
    float distCenter = length((uv - vec2(0.5, 0.5)) * vec2(1.08, 1.0));
    float vignetteStrength = 0.28 + warp * 0.04;
    sky *= 1.0 - smoothstep(0.56, 1.18, distCenter) * vignetteStrength;

    // Gentle filmic tone-curve & 8-bit anti-banding dither
    sky = sky / (1.0 + sky * 0.34);
    float dither = (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
    gl_FragColor = vec4(clamp(sky + dither, 0.0, 1.0), 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AuroraWebGL({ calmMode, cameraRef }: AuroraWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const calmRef = useRef(calmMode);
  const redrawCalmRef = useRef<(() => void) | null>(null);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const [fallback, setFallback] = useState(false);

  calmRef.current = calmMode;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'uResolution');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uCamera = gl.getUniformLocation(program, 'uCamera');
    const uFocal = gl.getUniformLocation(program, 'uFocal');
    const uWarp = gl.getUniformLocation(program, 'uWarp');

    let rafId = 0;
    let startTime = performance.now();
    let frozenTime = 8.4;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // 0.75x atmospheric scale keeps GPU light and softens nebula edges naturally
      const scale = dpr * 0.75;
      const w = Math.max(1, Math.floor(window.innerWidth * scale));
      const h = Math.max(1, Math.floor(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      if (calmRef.current) {
        drawFrame(frozenTime, true);
      }
    };

    const drawFrame = (elapsedSec: number, isCalm: boolean) => {
      const cam = cameraRef.current;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsedSec);
      gl.uniform2f(uCamera, cam.panX, cam.panY);
      gl.uniform2f(uFocal, cam.focalX, cam.focalY);
      gl.uniform1f(uWarp, isCalm ? 0 : cam.warpIntensity);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }

      if (calmRef.current) {
        drawFrame(frozenTime, true);
        rafId = 0;
        return;
      }

      const elapsedSec = frozenTime + (now - startTime) * 0.001;
      drawFrame(elapsedSec, false);
      rafId = requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (calmRef.current) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame(frozenTime, true);
        return;
      }
      if (!rafId && document.visibilityState !== 'hidden') {
        startTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    redrawCalmRef.current = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      frozenTime += (performance.now() - startTime) * 0.001;
      drawFrame(frozenTime, true);
    };

    resumeLoopRef.current = ensureRunning;

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (!calmRef.current) {
          frozenTime += (performance.now() - startTime) * 0.001;
        }
      } else {
        ensureRunning();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setFallback(true);
    };

    resize();
    drawFrame(frozenTime, calmRef.current);
    ensureRunning();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      redrawCalmRef.current = null;
      resumeLoopRef.current = null;
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [cameraRef]);

  useEffect(() => {
    if (calmMode) {
      redrawCalmRef.current?.();
    } else {
      resumeLoopRef.current?.();
    }
  }, [calmMode]);

  if (fallback) {
    return <div className="aurora-fallback-bg fixed inset-0 -z-20 pointer-events-none" aria-hidden="true" />;
  }

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-20 h-full w-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
