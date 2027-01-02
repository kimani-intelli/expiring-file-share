import { LINK_ANGLE } from "./shapes";

export const VERTEX = /* glsl */ `
attribute vec4 aPage;
attribute vec4 aAddress;
attribute vec4 aDial;
attribute vec4 aLink;
attribute vec4 aSeed;

uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uSize;
uniform float uDot;
uniform float uFrom;
uniform float uTo;
uniform float uAmount;
uniform float uBroken;
uniform float uDawn;
uniform float uSpent;
uniform float uTime;
uniform vec2 uTilt;
uniform vec2 uPointer;
uniform float uPush;

varying vec3 vColor;
varying float vAlpha;

const vec3 IVORY = vec3(0.957, 0.925, 0.867);
const vec3 INK = vec3(0.106, 0.102, 0.090);
const vec3 ACCENT = vec3(0.914, 0.490, 0.325);
const float PI = 3.14159265;
const vec2 CHAIN = vec2(${Math.cos(LINK_ANGLE).toFixed(5)}, ${Math.sin(LINK_ANGLE).toFixed(5)});

// xyz is the position, w is the brightness.
vec4 dust() {
  float rise = fract(aSeed.y + uTime * (0.008 + aSeed.z * 0.014));
  vec3 place = vec3(
    (aSeed.x + fract(aSeed.w * 6.25) - 1.0) * 1.5 + sin(uTime * 0.2 + aSeed.w * 20.0) * 0.05,
    0.95 - rise * 1.9,
    (aSeed.z - 0.5) * 1.2
  );
  float shown = step(aSeed.w, 0.16) * sin(rise * PI);
  return vec4(place, shown * 0.6);
}

vec4 page() {
  float wave = sin(aPage.x * 5.0 + aPage.y * 3.0 + uTime * 0.7) * 0.014;

  // Wears away from the right as its time is spent.
  float place = (aPage.x + 0.38) / 0.76 * 0.8 + aSeed.x * 0.2;
  float worn = smoothstep(0.0, 0.16, place - (1.0 - uSpent) + 0.0001) * step(0.0001, uSpent);
  vec2 drift = vec2(0.05 + aSeed.y * 0.3, (aSeed.z - 0.62) * 0.4) * worn;
  float stray = step(aSeed.w, 0.3) * 0.5 * (1.0 - smoothstep(0.1, 0.45, place - (1.0 - uSpent)));
  return vec4(aPage.xy + drift, wave + worn * (aSeed.x - 0.5) * 0.3,
    mix(aPage.z, stray, worn));
}

vec4 link() {
  float side = sign(aLink.w);
  float along = dot(aLink.xy, CHAIN);
  // The first link gives way where the two meet, and then they part.
  float shatter = step(side, 0.0) * smoothstep(-0.1, -0.02, along);
  float burst = smoothstep(0.0, 0.55, uBroken) * shatter;
  float part = smoothstep(0.12, 1.0, uBroken);
  vec3 p = aLink.xyz;
  p.xy += CHAIN * side * part * 0.13;
  p.xy += vec2(-CHAIN.y, CHAIN.x) * side * part * 0.035;
  vec3 spray = vec3(aSeed.x - 0.5, aSeed.y - 0.5 + burst * 0.22, aSeed.z - 0.5);
  p += spray * burst * 0.75;
  float left = step(aSeed.w, 0.35) * 0.75;
  return vec4(p, mix(abs(aLink.w), left * (1.0 - part * 0.55), burst));
}

vec4 dial() {
  float late = smoothstep(0.0, 0.05, aDial.z - (1.0 - uSpent) + 0.0001);
  vec2 outward = aDial.xy * late * (0.1 + aSeed.x * 0.5);
  float drop = late * late * aSeed.y * 0.22;
  return vec4(aDial.xy + outward + vec2(0.0, drop), late * (aSeed.z - 0.5) * 0.5,
    mix(1.0, 0.0, late));
}

vec4 shapeAt(float index) {
  if (index < 0.5) return dust();
  if (index < 1.5) return page();
  if (index < 2.5) return vec4(aAddress.xy, 0.0, aAddress.z);
  if (index < 3.5) return dial();
  return link();
}

void main() {
  // Each point sets off at its own time, sweeping from one side to the other.
  float start = (aSeed.x * 0.45 + (aPage.x + 0.38) * 0.72) * 0.55;
  float moved = smoothstep(start, start + 0.45, uAmount);
  vec4 a = shapeAt(uFrom);
  vec4 b = shapeAt(uTo);
  vec3 p = mix(a.xyz, b.xyz, moved);
  float brightness = mix(a.w, b.w, moved);

  float loose = sin(moved * PI);
  p.xy += loose * 0.13 * vec2(
    sin(p.y * 7.0 + uTime * 0.5 + aSeed.x * 5.0),
    cos(p.x * 6.0 + uTime * 0.4 + aSeed.y * 5.0)
  );
  p.z += loose * (aSeed.z - 0.5) * 0.9;

  float cy = cos(uTilt.x), sy = sin(uTilt.x);
  p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
  float cx = cos(uTilt.y), sx = sin(uTilt.y);
  p = vec3(p.x, p.y * cx - p.z * sx, p.z * cx + p.y * sx);
  float depth = 2.4 / (2.4 - p.z);

  vec2 pixel = uCenter + p.xy * uSize * depth;
  vec2 away = pixel - uPointer;
  float reach = uSize * 0.17;
  float push = exp(-dot(away, away) / (reach * reach)) * uPush;
  pixel += normalize(away + 0.001) * push * uSize * 0.085 * (0.5 + aSeed.y);

  vec2 clip = pixel / uResolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  // Darker parts are smaller dots, like a printed halftone.
  float settled = 1.0 - loose * 0.35;
  gl_PointSize = uDot * depth * (0.42 + 0.58 * brightness) * settled * (1.0 + push * 0.5);

  // The accent belongs to the page, so it fades as points leave it.
  float isPageA = step(abs(uFrom - 1.0), 0.1);
  float isPageB = step(abs(uTo - 1.0), 0.1);
  float isLinkA = step(3.5, uFrom);
  float isLinkB = step(3.5, uTo);
  float spark = step(aLink.w, 0.0) * smoothstep(-0.1, -0.02, dot(aLink.xy, CHAIN))
    * smoothstep(0.0, 0.3, uBroken);
  float accent = aPage.w * mix(isPageA, isPageB, moved)
    + spark * mix(isLinkA, isLinkB, moved);
  vColor = mix(mix(IVORY, INK, smoothstep(0.35, 0.65, uDawn)), ACCENT, max(accent, push * 0.9));
  vAlpha = clamp(brightness * 1.05, 0.0, 1.0) * clamp(0.62 + p.z * 0.9 + 0.38, 0.35, 1.0);
}
`;

export const FRAGMENT = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float edge = length(gl_PointCoord - 0.5);
  float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, edge));
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor * alpha, alpha);
}
`;
