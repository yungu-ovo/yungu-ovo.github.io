/** Pure WebGL 1 GLSL shaders for sky dome, GPU starfield, volumetric haze, and 7 procedural 3D galaxies. */

const NOISE = `
float sq(float x){return x*x;}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y);}
float fbm3(vec2 p){float v=0.0,a=0.52;mat2 r=mat2(0.8,0.6,-0.6,0.8);for(int i=0;i<3;i++){v+=a*noise(p);p=r*p*2.05+vec2(13.4,27.9);a*=0.5;}return v;}
float fbm4(vec2 p){float v=0.0,a=0.5;mat2 r=mat2(0.8,0.6,-0.6,0.8);for(int i=0;i<4;i++){v+=a*noise(p);p=r*p*2.03+vec2(17.1,31.7);a*=0.5;}return v;}`;

export const FULLSCREEN_VS = `attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.0,1.0);}`;
export const BLIT_FS = `precision mediump float;varying vec2 vUv;uniform sampler2D uTex;void main(){gl_FragColor=texture2D(uTex,vUv);}`;

export const SKY_FS = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uCamera;
uniform float uTime;
${NOISE}

float nebCloud(vec2 p, vec2 drift, float sc) {
  vec2 q = p * sc;
  float w1 = fbm3(q + drift);
  return smoothstep(0.32, 0.84, fbm4(q * 1.65 + vec2(w1 * 1.45, -w1 * 1.15) - drift * 0.6));
}

vec3 nebLayer(vec2 ns, vec2 ctr, vec2 str, float k, vec2 sh, vec2 dr, float sc, vec3 tint, float gain) {
  vec2 q = (ns - ctr) * str;
  float m = exp(-dot(q, q) * k);
  return m > 0.01 ? tint * (m * nebCloud(ns + sh, dr, sc) * gain) : vec3(0.0);
}

vec3 filament(vec2 uv, float t, float baseY, float sx, float ph, float str) {
  float x = uv.x * sx + ph;
  float wave = sin(x * 1.12 + t * 0.14) * 0.055 + sin(x * 2.35 - t * 0.09 + 1.4) * 0.028
    + (noise(vec2(x * 0.85, t * 0.05 + ph)) - 0.5) * 0.07;
  float dy = uv.y - (baseY + wave);
  if (dy < -0.05 || dy > 0.55) return vec3(0.0);
  float prof = smoothstep(-0.045, 0.018, dy) * exp(-max(dy, 0.0) * 6.2);
  float rays = smoothstep(0.30, 0.88,
    noise(vec2(x * 4.4 + sin(t * 0.07 + dy * 2.0) * 0.3, dy * 1.5 - t * 0.04)) * 0.65 +
    noise(vec2(x * 10.5 - t * 0.035, dy * 0.9)) * 0.35);
  float span = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.76, uv.x);
  float alt = clamp(dy / 0.25, 0.0, 1.0);
  vec3 col = mix(mix(vec3(0.16, 0.90, 0.64), vec3(0.14, 0.76, 0.92), smoothstep(0.05, 0.44, alt)),
    vec3(0.56, 0.34, 0.96), smoothstep(0.38, 0.92, alt));
  return col * (prof * (0.42 + 0.82 * rays) * span * (0.68 + 0.32 * sin(x * 1.7 - t * 0.19 + ph)) * str);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(uRes.y, 1.0), t = uTime;
  vec2 camOff = vec2(sin(uCamera.x) * 0.16, (cos(uCamera.x) - 1.0) * 0.08 - clamp(uCamera.y, -0.8, 0.8) * 0.18);
  vec3 sky = mix(vec3(0.018, 0.042, 0.098), vec3(0.008, 0.016, 0.044), smoothstep(0.05, 0.92, uv.y));
  sky = mix(sky, vec3(0.036, 0.082, 0.168), exp(-uv.y * 4.4) * 0.20);

  vec2 mw = mat2(0.8678, 0.4969, -0.4969, 0.8678) * ((uv - vec2(0.5, 0.52) + camOff) * vec2(aspect, 1.0));
  float halo = exp(-mw.y * mw.y * 3.1);
  if (halo > 0.01) {
    float core = exp(-mw.y * mw.y * 12.5);
    float dM = fbm4(mw * vec2(2.1, 3.5) + vec2(2.4 + t * 0.003, -1.1));
    float dF = fbm3(mw * vec2(5.2, 7.0) + vec2(-3.2, 4.7 - t * 0.002));
    float rN = fbm3(mw * vec2(3.0, 6.0) + vec2(8.1, 1.9));
    float rift = exp(-sq(mw.y + (rN - 0.5) * 0.13) * 62.0) * smoothstep(0.30, 0.74, rN);
    float bulge = exp(-length((mw - vec2(0.24, 0.02)) * vec2(1.05, 2.1)) * 1.9);
    sky += (vec3(0.34, 0.58, 0.94) * halo * dM * 0.24
      + vec3(0.97, 0.87, 0.71) * core * (0.44 * dM + 0.56 * dF) * (0.18 + 0.24 * bulge)
      + vec3(0.50, 0.36, 0.84) * halo * dF * 0.10) * (1.0 - rift * 0.66);
  }

  vec2 ns = (uv - 0.5 + camOff * 1.35) * vec2(aspect, 1.0);
  vec2 dA = vec2(t * 0.006, -t * 0.004), dB = vec2(-t * 0.005, t * 0.005);
  sky += nebLayer(ns, vec2(-0.08, 0.18), vec2(0.95, 1.35), 3.8, vec2(1.2, 0.4), dA, 2.2, vec3(0.14, 0.88, 0.64), 0.34);
  sky += nebLayer(ns, vec2(-0.56, 0.06), vec2(1.05, 1.2), 3.6, vec2(-2.1, 0.7), dB, 2.5, vec3(0.13, 0.78, 0.95), 0.32);
  sky += nebLayer(ns, vec2(0.48, 0.16), vec2(0.95, 1.25), 3.3, vec2(-1.8, 2.3), dA * 0.8, 2.35, vec3(0.56, 0.35, 0.96), 0.36);
  vec2 aL = (ns - vec2(-0.42, -0.26)) * vec2(1.0, 1.35), aR = (ns - vec2(0.38, -0.24)) * vec2(1.0, 1.3);
  float mA = exp(-dot(aL, aL) * 4.0) + exp(-dot(aR, aR) * 4.2) * 0.75;
  if (mA > 0.01) {
    float cA = nebCloud(ns + vec2(3.4, -1.9), dB * 0.7, 2.7);
    sky += mix(vec3(0.96, 0.66, 0.24), vec3(0.94, 0.42, 0.56), cA * 0.45) * (mA * cA * 0.24);
  }

  vec2 fUv = uv + camOff * 0.6;
  sky += filament(fUv, t, 0.58, 2.5, 0.4, 0.24) + filament(fUv, t * 0.82, 0.66, 3.2, 2.4, 0.18) + filament(fUv, t * 1.08, 0.46, 2.1, 4.9, 0.13);
  sky *= 1.0 - smoothstep(0.56, 1.18, length((uv - 0.5) * vec2(1.08, 1.0))) * 0.30;
  sky = sky / (1.0 + sky * 0.34);
  gl_FragColor = vec4(clamp(sky + (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0, 0.0, 1.0), 1.0);
}`;

export const STAR_VS = `precision highp float;
attribute vec3 aPos, aColor; attribute vec4 aMeta;
uniform vec3 uCamPos, uRight, uUp, uFwd; uniform vec2 uHalfRes;
uniform vec4 uDof, uCfg; // uDof: dof,focusD,dofRange,inf | uCfg: focal,dpr,time,sign(calm)*maxPt
varying vec3 vColor; varying float vAlpha, vSoft;
void main() {
  float inf = uDof.w; vec3 d = inf > 0.5 ? aPos : (aPos - uCamPos); float zc = dot(d, uFwd);
  if (zc < (inf > 0.5 ? 0.05 : 16.0)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vAlpha = 0.0; return; }
  vec2 ndc = vec2(dot(d, uRight), dot(d, uUp)) * (uCfg.x / (zc * uHalfRes));
  float persp = inf > 0.5 ? 1.0 : clamp(1100.0 / zc, 0.45, 2.6);
  float bl = inf > 0.5 ? uDof.x * 0.75 : (uDof.x <= 0.001 ? 0.0 : uDof.x * clamp(abs(zc - uDof.y) / uDof.z, 0.0, 1.0));
  float tw = (aMeta.z > 0.0 && uCfg.w > 0.0) ? (0.72 + 0.28 * sin(uCfg.z * aMeta.z + aMeta.w)) : 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = clamp(max(1.2, aMeta.x * persp * (1.0 + bl * 2.2) * 2.5) * uCfg.y, 1.0, abs(uCfg.w));
  vColor = aColor; vAlpha = aMeta.y * tw * (inf > 0.5 ? 1.0 : clamp(0.55 + persp * 0.45, 0.4, 1.0)) / (1.0 + bl * 2.4); vSoft = bl;
}`;

export const STAR_FS = `precision mediump float;
varying vec3 vColor; varying float vAlpha, vSoft;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0; float r2 = dot(p, p); if (r2 > 1.0) discard;
  gl_FragColor = vec4(vColor * (exp(-r2 * mix(9.5, 2.6, vSoft)) + exp(-r2 * 2.4) * 0.35) * vAlpha, 1.0);
}`;

export const HAZE_VS = `precision highp float;
attribute vec3 aPos, aColor; attribute vec2 aCorner, aMeta;
uniform vec3 uCamPos, uRight, uUp, uFwd; uniform vec2 uHalfRes; uniform vec4 uDof;
varying vec2 vUv; varying vec3 vColor; varying float vAlpha;
void main() {
  vec3 d = aPos - uCamPos; float zc = dot(d, uFwd);
  if (zc < 24.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vAlpha = 0.0; vUv = aCorner; return; }
  float bl = uDof.x <= 0.001 ? 0.0 : uDof.x * clamp(abs(zc - uDof.y) / uDof.z, 0.0, 1.0);
  float sr = (aMeta.x * uDof.w / zc) * (1.0 + bl * 0.35);
  vec2 center = vec2(dot(d, uRight), dot(d, uUp)) * (uDof.w / (zc * uHalfRes));
  gl_Position = vec4(center + aCorner * (sr / uHalfRes), 0.0, 1.0);
  vUv = aCorner; vColor = aColor; vAlpha = aMeta.y * (1.0 - bl * 0.35) * clamp(zc / 260.0, 0.0, 1.0);
}`;

export const HAZE_FS = `precision mediump float;
varying vec2 vUv; varying vec3 vColor; varying float vAlpha;
void main() { float r2 = dot(vUv, vUv); if (r2 > 1.0) discard; gl_FragColor = vec4(vColor * (exp(-r2 * 4.2) * (1.0 - r2)) * vAlpha, 1.0); }`;

export const GALAXY_VS = `precision highp float;
attribute vec2 aQuad;
uniform vec3 uCamPos, uRight, uUp, uFwd, uCenter, uAxisA, uAxisB, uGeom; uniform vec2 uHalfRes;
varying vec2 vUv;
void main() {
  float cs = cos(uGeom.z), sn = sin(uGeom.z); vec2 q = aQuad * 1.12;
  vec3 wp = uCenter + (q.x * (uAxisA * cs + uAxisB * sn) + q.y * (-uAxisA * sn + uAxisB * cs)) * uGeom.y;
  vec3 d = wp - uCamPos; float zc = dot(d, uFwd);
  gl_Position = vec4(dot(d, uRight) * uGeom.x / uHalfRes.x, dot(d, uUp) * uGeom.x / uHalfRes.y, (12016.0 * zc - 384000.0) / 11984.0, zc);
  vUv = q;
}`;

export const GALAXY_FS = `
precision highp float;
varying vec2 vUv;
uniform vec4 uMeta; // style, arms, seed, blur
uniform vec3 uFx;   // alpha, hovered, time
uniform vec3 uPrimary, uSecondary, uKnot;
${NOISE}

float starField(vec2 p, float sc, float sd, float th) {
  vec2 g = p * sc, id = floor(g), f = fract(g) - 0.5;
  float h = hash(id + sd);
  if (h < th) return 0.0;
  vec2 off = vec2(hash(id + sd + 11.3), hash(id + sd + 27.1)) - 0.5;
  float d = length(f - off * 0.62);
  return exp(-d * d * 48.0) * smoothstep(th, 1.0, h);
}

void main() {
  vec2 p = vUv;
  float r = length(p);
  if (r > 1.08) discard;
  float st = uMeta.x, arms = uMeta.y, sd = uMeta.z, bl = uMeta.w;
  float ang = r > 0.0001 ? atan(p.y, p.x) : 0.0, p0 = sd * 6.28318;
  float edge = 1.0 - smoothstep(0.66, 0.98, r), sharp = 1.0 - bl * 0.78;
  vec3 warm = vec3(1.0, 0.94, 0.84), white = vec3(0.93, 0.95, 1.0);
  vec3 col = uPrimary * exp(-r * r * (3.0 - bl * 0.9)) * (0.22 + bl * 0.14);
  float stars = (starField(p, 26.0, sd * 31.0, 0.82) * 0.85 + starField(p, 52.0, sd * 67.0 + 5.0, 0.84) * 0.55) * sharp;
  float knots = starField(p, 14.0, sd * 19.0 + 3.0, 0.88) * mix(1.0, 0.35, bl);

  if (st < 2.5) {
    float nArm = st < 0.5 ? 4.0 : (st > 1.5 ? 2.0 : arms);
    float twist = st < 0.5 ? 3.1 : (st > 1.5 ? 3.0 : (nArm < 2.5 ? 3.6 : 2.9));
    float startR = st > 1.5 ? 0.28 : 0.08, rA = max(0.0, (r - startR) / (1.0 - startR));
    float n1 = fbm3(p * 4.5 + sd * 7.3), ph = nArm * (ang - p0 - rA * twist) + (n1 - 0.5) * 1.35;
    float ridge = pow(max(0.0001, 0.5 + 0.5 * cos(ph)), mix(3.4, 1.5, bl));
    float dust = pow(max(0.0001, 0.5 + 0.5 * cos(ph + 0.85)), 4.5) * smoothstep(0.12, 0.5, r) * (1.0 - r) * 0.42 * sharp;
    float disk = exp(-r * 2.7) * 0.34 + ridge * smoothstep(startR * 0.7, startR + 0.14, r) * exp(-r * 1.45) * 0.88;
    vec3 armCol;
    if (st < 0.5) {
      float sec = fract((ang - p0 - rA * twist) / 6.28318);
      vec3 c0 = vec3(0.18, 0.90, 0.65), c1 = vec3(0.13, 0.83, 0.93), c2 = vec3(0.65, 0.54, 0.98), c3 = vec3(0.98, 0.75, 0.14);
      armCol = sec < 0.25 ? mix(c0, c1, sec * 4.0) : sec < 0.50 ? mix(c1, c2, (sec - 0.25) * 4.0)
             : sec < 0.75 ? mix(c2, c3, (sec - 0.50) * 4.0) : mix(c3, c0, (sec - 0.75) * 4.0);
    } else {
      armCol = mix(uPrimary, uSecondary, smoothstep(0.35, 0.95, r) * 0.7);
    }
    vec3 body = mix(warm, armCol, smoothstep(0.05, 0.42, r));
    float bar = 0.0;
    if (st > 1.5) {
      float cb = cos(p0), sb = sin(p0);
      vec2 bp = vec2(p.x * cb + p.y * sb, -p.x * sb + p.y * cb);
      bar = exp(-bp.y * bp.y * mix(220.0, 55.0, bl)) * smoothstep(0.36, 0.08, abs(bp.x)) * 0.78;
    }
    float dens = (disk + bar) * (1.0 - dust);
    col += body * dens * (0.72 + 0.55 * n1) * edge + mix(body, white, 0.55) * stars * (0.25 + dens * 1.9) * edge
         + uKnot * knots * ridge * 0.95 * edge + mix(uPrimary, warm, 0.78) * exp(-r * r * mix(16.0, 7.5, bl)) * (st < 0.5 ? 1.15 : 0.95);
  } else if (st < 3.5) {
    float n1 = fbm3(p * 6.0 + sd * 9.1), ring = exp(-sq((r - 0.62) / (0.078 + bl * 0.055))) * (0.62 + 0.65 * n1);
    float inner = exp(-r * 3.4) * 0.28;
    vec3 rc = mix(uPrimary, uSecondary, n1);
    col += (rc * ring * 0.95 + mix(warm, uPrimary, r) * inner + mix(rc, white, 0.5) * stars * (ring * 2.2 + inner) + uKnot * knots * ring * 1.15) * edge
         + warm * exp(-r * r * mix(22.0, 10.0, bl)) * 0.95;
  } else if (st < 4.5) {
    float c = cos(p0), s = sin(p0), er = length(vec2(p.x * c + p.y * s, (-p.x * s + p.y * c) * 1.56));
    float env = exp(-pow(max(er, 0.001) * mix(2.35, 1.85, bl), 0.92));
    vec3 ec = mix(warm, uPrimary, smoothstep(0.15, 0.85, er) * 0.65);
    col += (ec * env * 1.05 + mix(ec, white, 0.5) * stars * env * 1.4) * edge;
  } else if (st < 5.5) {
    float disk = exp(-r * 2.3) * 0.72 * (1.0 - 0.68 * sharp * exp(-sq((r - 0.46) / 0.048)));
    vec3 lc = mix(warm, uPrimary, smoothstep(0.12, 0.72, r));
    col += (lc * disk + mix(lc, white, 0.45) * stars * (disk * 1.6 + 0.15)) * edge + warm * exp(-r * r * mix(26.0, 11.0, bl)) * 1.1;
  } else {
    vec2 q = p * 2.6 + vec2(sd * 5.3, sd * 9.7);
    float w1 = fbm3(q), w2 = fbm4(q * 1.45 + vec2(w1 * 1.6, -w1 * 1.3));
    float cloud = smoothstep(0.24, 0.85, w2) * exp(-r * r * 1.9);
    float fil = sq(max(0.0, 1.0 - abs(fbm3(p * 4.8 + w1) - 0.5) * 4.2)) * exp(-r * 1.6) * sharp;
    float bok = smoothstep(0.68, 0.86, fbm3(p * 6.2 + sd * 13.0)) * 0.48 * sharp;
    vec3 ec = mix(mix(uPrimary, uSecondary, smoothstep(0.25, 0.75, w1)), vec3(0.96, 0.45, 0.71), smoothstep(0.55, 0.9, w2) * 0.45);
    col += (ec * (cloud * 1.05 + fil * 0.55) * (1.0 - bok) + mix(uKnot, white, 0.65) * stars * (cloud * 1.8 + exp(-r * r * 5.0) * 1.2)) * edge
         + mix(uKnot, warm, 0.55) * exp(-r * r * 14.0) * 0.55;
  }

  if (uFx.y > 0.5) {
    float ring = exp(-sq((r - 0.96) / (0.017 + bl * 0.01)));
    col += uPrimary * (ring * smoothstep(-0.15, 0.25, sin(ang * 24.0 - uFx.z * 3.5)) * 0.75);
  }
  gl_FragColor = vec4(col * uFx.x, 1.0);
}`;
