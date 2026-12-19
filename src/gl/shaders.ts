/**
 * GLSL for the stage (E2). All passes write premultiplied colour, composited by
 * the browser as `out = dom·(1−a) + rgb`. Every pass keeps rgb ≤ a so the
 * canvas stays valid premultiplied (screen-like light, never undefined blending).
 * three's ShaderMaterial converts GLSL1-style code for WebGL2.
 */

/** Fullscreen triangle; vUv is 0..1 with y DOWN (CSS orientation). */
export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vec2 uv = position.xy * 0.5 + 0.5;
  vUv = vec2(uv.x, 1.0 - uv.y);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const COMMON = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }
vec4 premul(vec3 S, float A) {
  float a = clamp(max(A, maxc(S)), 0.0, 1.0);
  return vec4(min(S, vec3(a)), a);
}
`;

/** Atmosphere: grain, vignette, lift/shade, leak + god rays, halation, rim, pool, kisses. */
export const ATMOS_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;          // CSS px
uniform float uTime;
uniform float uGrainSeed;
uniform float uGrain;
uniform vec3 uLift;
uniform float uShade;
uniform float uVig;
uniform vec2 uLeakPos;      // uv, y down
uniform vec3 uLeakCol;
uniform float uLeakA;
uniform float uLeakR;
uniform float uRays;
uniform float uRim;
uniform vec3 uRimCol;
uniform vec3 uPool;         // px x, px y, intensity
uniform vec4 uKiss[4];      // px x, px y, phase 0..1, strength
${COMMON}
void main() {
  vec2 px = vUv * uRes;
  float L = max(uRes.x, uRes.y);

  // vignette: aspect-aware ellipse; corners = 1
  vec2 c = (vUv - 0.5) * 2.0;
  float r = length(c) * 0.7071;
  float vig = uVig * smoothstep(0.42, 1.0, r);
  // lower-third reading band: keep it light
  float band = smoothstep(0.58, 0.72, vUv.y) * (1.0 - smoothstep(0.18, 0.46, abs(vUv.x - 0.5)));
  vig *= mix(1.0, 0.4, band);
  float A = uShade + min(vig, 0.35);

  vec3 S = uLift;

  // leak + halation + rays from the scene's visible source
  vec2 d = (px - uLeakPos * uRes) / L;
  float dl = length(d);
  float leak = exp(-dl * dl / max(uLeakR * uLeakR, 1e-4));
  float hal = exp(-dl / max(uLeakR * 1.8, 1e-3));
  S += uLeakCol * uLeakA * leak;
  S += vec3(1.0, 0.42, 0.18) * uLeakA * hal * 0.18;
#ifdef RAYS
  if (uRays > 0.001) {
    float ang = atan(d.y, d.x);
    float n = 0.5 + 0.5 * sin(ang * 9.0 + sin(ang * 5.0 + uTime * 0.07) * 2.0 + uTime * 0.03);
    n *= 0.55 + 0.45 * sin(ang * 17.0 - uTime * 0.05);
    float rays = pow(n, 3.0) * exp(-dl * 1.7) * uRays;
    S += uLeakCol * uLeakA * rays * 0.6;
  }
#endif

  // rim: dawn arriving behind the viewer
  S += uRimCol * uRim * smoothstep(0.55, 1.05, r) * 0.5;

  // the light pool (gold line's foot)
  if (uPool.z > 0.001) {
    float dp = length(px - uPool.xy);
    S += vec3(0.97, 0.78, 0.48) * uPool.z * (exp(-dp * dp / 900.0) * 0.55 + exp(-dp / 70.0) * 0.18);
  }

  // gather kisses
  for (int i = 0; i < 4; i++) {
    vec4 k = uKiss[i];
    if (k.w > 0.0) {
      float dk = length(px - k.xy);
      float amp = k.w * sin(clamp(k.z, 0.0, 1.0) * 3.14159);
      S += vec3(0.95, 0.74, 0.44) * amp * exp(-dk * dk / 8100.0);
    }
  }

  // grain: film cadence (seed changes at 24 fps), split light/dark
  float g = (hash12(floor(px) + uGrainSeed * 17.13) - 0.5) * 2.0 * uGrain;
  S += vec3(max(g, 0.0));
  A += max(-g, 0.0);

  gl_FragColor = premul(S, A);
}`;

/** Dust of light: GPU-only motion. aSeed = (x, y, depth, w). */
export const DUST_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;   // viewport heights scrolled
uniform float uDpr;
uniform float uLevel;
uniform float uStretch;
uniform float uZ;        // walkway dolly 0..1
uniform float uBokehMax; // px
varying float vA;
varying float vStretch;
varying float vMix;
void main() {
  float depth = aSeed.z;
  vec2 p = aSeed.xy;
  float t = uTime;
  p.y = fract(p.y - t * mix(0.003, 0.012, depth) - uScroll * mix(0.04, 0.3, depth));
  p.x = fract(p.x + sin(t * 0.13 * (0.5 + aSeed.w) + aSeed.w * 6.2831) * 0.015 * (1.0 + 1.5 * uLevel));
  // walkway: radial streaming as you dolly in
  float z = fract(aSeed.w * 7.31 + uZ * (0.6 + depth));
  float zon = step(0.0001, uZ);
  p = mix(p, 0.5 + (p - 0.5) * (0.55 + z * 0.9), zon);
  float zfade = mix(1.0, sin(z * 3.14159), zon);

  float size = mix(1.1, 3.6, depth * depth) * (1.0 + 0.3 * uLevel);
  float bokeh = step(0.92, aSeed.w);
  size = mix(size, min(size * 3.2, uBokehMax), bokeh);
  vStretch = uStretch * depth;
  gl_PointSize = size * uDpr * (1.0 + vStretch);

  float tw = 0.65 + 0.35 * sin(t * (0.6 + aSeed.w) + aSeed.x * 40.0);
  vA = mix(0.12, 0.55, depth) * tw * zfade * (1.0 + 0.8 * uLevel) * mix(1.0, 0.35, bokeh);
  vMix = fract(aSeed.w * 13.7);
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

export const DUST_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCol;
uniform float uAlpha;
varying float vA;
varying float vStretch;
varying float vMix;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.x *= 1.0 + vStretch;
  float d = length(q);
  float a = smoothstep(1.0, 0.0, d);
  a = a * a * vA * uAlpha;
  vec3 col = mix(uCol, vec3(0.98, 0.95, 0.9), vMix * 0.5);
  gl_FragColor = vec4(col * a, a);
}`;

/** Motes (CPU positions in CSS px). */
export const MOTE_VERT = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
uniform vec2 uRes;
uniform float uDpr;
varying float vA;
void main() {
  vA = aAlpha;
  gl_PointSize = aSize * uDpr;
  vec2 p = position.xy / uRes;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

export const MOTE_FRAG = /* glsl */ `
precision highp float;
varying float vA;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  float core = exp(-d * d * 10.0);
  float halo = exp(-d * 3.0) * 0.3 * (1.0 - smoothstep(0.8, 1.0, d));
  float a = (core + halo) * vA;
  vec3 col = mix(vec3(0.9, 0.62, 0.3), vec3(1.0, 0.93, 0.8), core);
  gl_FragColor = vec4(col * a, a);
}`;

/** Prayer flame → ring → sun corona. */
export const FLAME_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uFlamePos;   // px
uniform float uFlameSize; // px (height)
uniform float uFlameA;
uniform float uBoost;
uniform vec2 uRingPos;    // px
uniform float uRingR;     // px
uniform float uRingW;     // px
uniform float uRingA;
uniform vec2 uSunPos;     // px
uniform float uSunR;
uniform float uSunA;
${COMMON}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return s;
}
void main() {
  vec2 px = vUv * uRes;
  vec3 S = vec3(0.0);
  const vec3 EMBER = vec3(0.769, 0.416, 0.208);
  const vec3 GOLD = vec3(0.902, 0.710, 0.416);
  const vec3 DAWN = vec3(0.969, 0.851, 0.659);

  if (uFlameA > 0.001) {
    float sz = uFlameSize * (1.0 + 0.7 * uBoost);
    vec2 p = (px - uFlamePos) / sz;     // y down; flame tip is -y
    p.y = -p.y;                          // y up from here
    float t = uTime;
    float warp = (fbm(vec2(p.y * 3.0 - t * 1.6, t * 0.4)) - 0.5) * 0.16 * clamp(p.y + 0.4, 0.0, 1.4);
    p.x += warp;
    float flick = 1.0 + 0.06 * sin(t * 12.6) + 0.05 * (fbm(vec2(t * 2.0, 3.1)) - 0.5);
    float y = p.y / flick;
    float w = 0.36 * pow(max(0.0, 1.0 - y), 0.75) * smoothstep(-0.46, -0.02, y);
    float body = exp(-pow(abs(p.x) / max(w, 1e-3), 2.0) * 2.2) * smoothstep(1.0, 0.55, y) * smoothstep(-0.45, -0.25, y);
    float heat = body * (1.1 - 0.55 * clamp(y, 0.0, 1.0));
    vec3 col = mix(EMBER, GOLD, smoothstep(0.15, 0.55, heat));
    col = mix(col, DAWN, smoothstep(0.55, 0.95, heat));
    float glow = exp(-length(p * vec2(1.6, 1.0)) * 2.4) * (0.22 + 0.6 * uBoost);
    S += (col * body * 1.15 + vec3(1.0, 0.42, 0.18) * glow * 0.55 + GOLD * glow * 0.45) * uFlameA;
  }

  if (uRingA > 0.001) {
    float dr = length(px - uRingPos);
    float ring = exp(-pow((dr - uRingR) / max(uRingW, 0.5), 2.0));
    float rglow = exp(-abs(dr - uRingR) / max(uRingW * 5.0, 1.0)) * 0.3;
    S += (DAWN * ring + GOLD * rglow) * uRingA;
  }

  if (uSunA > 0.001) {
    // Sunrise bloom. The bright core lives in the DOM (.gl-sun, behind the logo) because this
    // canvas sits OVER the DOM: anything bright here would wash out "OF FAITH". So GL adds a
    // soft, monotonic warm bloom (no rim spike, no dark centre) plus rays outside the ring.
    float ds = length(px - uSunPos);
    float R = max(uSunR, 1.0);
    float bloom = 0.16 * exp(-pow(max(ds - R * 0.6, 0.0) / (R * 0.9), 1.3));
    float wide = 0.07 * exp(-ds / (R * 3.0));
    float outside = max(ds - R, 0.0);
    float ang = atan(px.y - uSunPos.y, px.x - uSunPos.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.05) * sin(ang * 5.0 - uTime * 0.03), 5.0);
    rays *= smoothstep(0.0, R * 0.25, outside) * exp(-outside / (R * 1.3));
    S += (mix(GOLD, DAWN, 0.6) * (bloom + wide) + GOLD * rays * 0.12 + vec3(1.0, 0.42, 0.18) * wide * 0.4) * uSunA;
  }

  gl_FragColor = premul(S, 0.0);
}`;

/** The Turn: cylindrical whip-pan between two plates with velocity blur. */
export const TURN_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform sampler2D uWalls;
uniform vec2 uFrontS;   // cover-fit scale
uniform vec2 uBackS;
uniform float uHasWalls;
uniform float uTheta;
uniform float uFov;
uniform float uBlur;    // radians spread
uniform float uRoll;
uniform float uZoom;
uniform float uKiss;
uniform float uAlpha;
const float PI = 3.14159265;
vec3 plate(sampler2D tex, vec2 s, float u, float v) {
  vec2 uv = (vec2(u, v) - 0.5) * s + 0.5;
  return texture2D(tex, vec2(uv.x, 1.0 - uv.y)).rgb;
}
vec3 sampleAt(float ang, float v) {
  float a = mod(ang + PI, 2.0 * PI) - PI;  // 0 = front
  float hf = uFov * 0.5;
  if (abs(a) < hf) return plate(uFront, uFrontS, a / uFov + 0.5, v);
  float b = a > 0.0 ? a - PI : a + PI;
  if (abs(b) < hf) return plate(uBack, uBackS, b / uFov + 0.5, v);
  float x = (a > 0.0 ? a - hf : -a - hf) / uFov;          // plate widths travelled into the wall
  float span = (PI - 2.0 * hf) / uFov;
  vec3 c;
  if (uHasWalls > 0.5) {
    float w = x / span;
    float wu = a > 0.0 ? w * 0.5 : 1.0 - w * 0.5;
    c = texture2D(uWalls, vec2(wu, 1.0 - v)).rgb;
  } else {
    float m = abs(fract(x * 0.5) * 2.0 - 1.0);            // mirror repeat
    float u = a > 0.0 ? 1.0 - m : m;
    c = plate(uFront, uFrontS, u, v) * 0.55;
  }
  return c * 0.72;
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 c = vUv - 0.5;
  c.x *= aspect;
  float cs = cos(uRoll), sn = sin(uRoll);
  c = mat2(cs, -sn, sn, cs) * c / uZoom;
  c.x /= aspect;
  vec2 uv = c + 0.5;
  float ang = uTheta + (uv.x - 0.5) * uFov;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 10; i++) {
    float o = (float(i) / 9.0 - 0.5) * uBlur;
    col += sampleAt(ang + o, clamp(uv.y, 0.0, 1.0));
  }
  col /= 10.0;
  float sun = exp(-length((vUv - vec2(0.5, 0.62)) * vec2(1.0, 1.4)) * 3.0);
  col += uKiss * vec3(0.97, 0.85, 0.66) * sun;
  col = min(col, vec3(1.0));
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}`;
