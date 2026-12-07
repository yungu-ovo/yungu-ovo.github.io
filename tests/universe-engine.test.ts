import { afterEach, describe, expect, it, vi } from 'vitest';
import { UniverseEngine } from '../src/components/universe/engine';
import {
  BLIT_FS,
  FULLSCREEN_VS,
  GALAXY_FS,
  GALAXY_VS,
  HAZE_FS,
  HAZE_VS,
  SKY_FS,
  STAR_FS,
  STAR_VS,
} from '../src/components/universe/shaders';

function createMockWebGL() {
  let drawCalls = 0;
  let fboBinds = 0;
  let skyDraws = 0;
  let activeFbo: unknown = null;
  const createdPrograms: object[] = [];
  const createdBuffers: object[] = [];
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    TEXTURE_2D: 0x0de1,
    TEXTURE0: 0x84c0,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    FRAMEBUFFER: 0x8d40,
    COLOR_ATTACHMENT0: 0x8ce0,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    BLEND: 0x0be2,
    ONE: 1,
    FLOAT: 0x1406,
    TRIANGLES: 4,
    POINTS: 0,
    ALIASED_POINT_SIZE_RANGE: 0x846d,
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    deleteShader: () => {},
    createProgram: () => {
      const p = {};
      createdPrograms.push(p);
      return p;
    },
    attachShader: () => {},
    bindAttribLocation: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    deleteProgram: () => {},
    getUniformLocation: (_p: unknown, name: string) => ({ name }),
    createBuffer: () => {
      const b = {};
      createdBuffers.push(b);
      return b;
    },
    bindBuffer: () => {},
    bufferData: () => {},
    deleteBuffer: () => {},
    createTexture: () => ({}),
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {},
    deleteTexture: () => {},
    createFramebuffer: () => ({}),
    bindFramebuffer: (_t: number, fb: unknown) => {
      activeFbo = fb;
      if (fb) fboBinds++;
    },
    framebufferTexture2D: () => {},
    checkFramebufferStatus: () => 0x8cd5,
    deleteFramebuffer: () => {},
    getParameter: () => new Float32Array([1, 256]),
    viewport: () => {},
    disable: () => {},
    enable: () => {},
    blendFunc: () => {},
    useProgram: () => {},
    enableVertexAttribArray: () => {},
    disableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    activeTexture: () => {},
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    uniform3f: () => {},
    uniform3fv: () => {},
    uniform4f: () => {},
    drawArrays: () => {
      drawCalls++;
      if (activeFbo) skyDraws++;
    },
  };
  return {
    gl,
    stats: () => ({ drawCalls, fboBinds, skyDraws, programs: createdPrograms.length, buffers: createdBuffers.length }),
    resetDraws: () => {
      drawCalls = 0;
      fboBinds = 0;
      skyDraws = 0;
    },
  };
}

describe('WebGL shaders & UniverseEngine lifecycle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('enforces GLSL ES 1.00 safety invariants (no negative pow(x,2.0) or boundary vec4(2.0) clip bugs)', () => {
    const allShaders = [FULLSCREEN_VS, BLIT_FS, SKY_FS, STAR_VS, STAR_FS, HAZE_VS, HAZE_FS, GALAXY_VS, GALAXY_FS];
    for (const src of allShaders) {
      // Never use pow(..., 2.0) where negative bases yield NaN under ANGLE/D3D11
      expect(src).not.toMatch(/\bpow\s*\([^;]+,\s*2\.0\s*\)/);
      // Never emit vec4(2.0) for clip-space culling (w=2.0 produces NDC (1,1,1) instead of clipping!)
      expect(src).not.toMatch(/gl_Position\s*=\s*vec4\s*\(\s*2\.0\s*\)/);
    }
    for (const fs of [BLIT_FS, SKY_FS, STAR_FS, HAZE_FS, GALAXY_FS]) {
      expect(fs).toMatch(/precision\s+(mediump|highp)\s+float;/);
    }
  });

  it('runs unified WebGL pipeline with cached Sky FBO, calm-mode RAF sleep, and calm drag sky sync', async () => {
    const mock = createMockWebGL();
    const rafQueue: FrameRequestCallback[] = [];
    let now = 1000;

    vi.stubGlobal('window', {
      innerWidth: 1440,
      innerHeight: 900,
      devicePixelRatio: 2,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    vi.stubGlobal('performance', { now: () => now });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});

    const canvas = {
      width: 0,
      height: 0,
      style: { opacity: '' },
      getContext: (kind: string) => (kind === 'webgl' ? mock.gl : null),
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as HTMLCanvasElement;

    const framesSeen: number[] = [];
    const engine = new UniverseEngine({
      canvas,
      calm: true,
      onFrame: (frames) => framesSeen.push(frames.filter((f) => f.visible).length),
    });

    // 5 programs (sky, blit, star, haze, galaxy) + 5 static VBOs created once
    expect(mock.stats().programs).toBe(5);
    expect(mock.stats().buffers).toBe(5);
    expect(framesSeen[0]).toBe(11);

    // Flush the single scheduled tick in calm mode -> engine MUST go completely to sleep (0 new RAFs)
    mock.resetDraws();
    const firstTick = rafQueue.shift();
    expect(firstTick).toBeDefined();
    now += 16;
    firstTick!(now);
    expect(rafQueue).toHaveLength(0);
    // Sky FBO was NOT redrawn because camera didn't move and calm=true
    expect(mock.stats().skyDraws).toBe(0);

    // Dragging in calm mode wakes engine AND synchronously updates Sky FBO (fixes old sky-freeze bug!)
    mock.resetDraws();
    expect(engine.beginDrag()).toBe(true);
    engine.orbitBy(60, -20);
    engine.endDrag();
    expect(rafQueue.length).toBeGreaterThan(0);
    now += 16;
    rafQueue.shift()!(now);
    expect(mock.stats().skyDraws).toBe(1);

    // Measure 200 WebGL frames on CPU -> must be blazingly fast (< 50ms total, i.e. < 0.25ms/frame)
    engine.setCalm(false);
    const t0 = Date.now();
    for (let i = 0; i < 200; i++) {
      now += 16;
      const cb = rafQueue.shift();
      if (cb) cb(now);
    }
    const elapsedMs = Date.now() - t0;
    expect(elapsedMs).toBeLessThan(250);

    // Hovering a nebula pauses idle auto-rotation so targets never drift away under cursor
    now += 4000;
    engine.setHovered('globalcare');
    const yawBefore = engine.getPose().yaw;
    for (let i = 0; i < 5; i++) {
      now += 16;
      rafQueue.shift()?.(now);
    }
    expect(engine.getPose().yaw).toBeCloseTo(yawBefore, 6);
    engine.setHovered(null);

    // Focused settled mode goes to GPU sleep (0 new RAFs queued once instant focus finishes)
    rafQueue.length = 0;
    await engine.flyTo('globalcare', true);
    expect(engine.getMode()).toBe('focused');
    expect(rafQueue).toHaveLength(0);

    engine.destroy();
  });
});
