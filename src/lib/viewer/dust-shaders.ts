import { DROP_MS } from "./fall";

/** Seconds that a grain drifts for after it comes loose. */
export const DRIFT_S = 2.6;
/** Seconds between the first grain and the last when the file comes together. */
const GATHER_SPREAD_S = 0.75;
const GATHER_FLIGHT_S = 1.25;
/** Seconds until every grain of a new file is in place. */
export const GATHER_S = GATHER_SPREAD_S + GATHER_FLIGHT_S;

const float = (value: number) => value.toFixed(3);

// Both shaders ask the same questions about a grain, so that a grain leaves the
// flat picture in the same frame that it starts to fly.
const TIMES = `
  precision highp float;
  uniform float uSinceFall;
  uniform float uFall;
  uniform float uSinceDrop;
  uniform float uSinceOpen;

  /** Seconds since this grain came loose. Negative while it still holds on. */
  float sinceLoose(float hold) {
    // The fall starts slowly, so the file can be read for most of it.
    float fell = uSinceFall - uFall * pow(hold, 0.6);
    float dropped = uSinceDrop - ${float(DROP_MS / 1000)} * hold;
    return max(fell, dropped);
  }

  /** From 0, before it sets off, to 1, when it has landed. */
  float landed(float hold) {
    return clamp((uSinceOpen - ${float(GATHER_SPREAD_S)} * (1.0 - hold)) / ${float(GATHER_FLIGHT_S)}, 0.0, 1.0);
  }
`;

export const GRAIN_VERTEX = `
  ${TIMES}
  attribute vec2 aCell;
  attribute vec3 aSeed;
  uniform vec2 uView;
  uniform vec4 uPage;
  uniform vec2 uGrid;
  uniform vec4 uFrom;
  uniform vec3 uTo;
  uniform float uSettle;
  uniform float uTime;
  uniform float uRatio;
  varying vec2 vCell;
  varying float vAlpha;
  varying float vPale;
  varying float vRound;

  void main() {
    float hold = aSeed.x;
    vec2 cell = (aCell + 0.5) / uGrid;
    vec2 home = uPage.xy + cell * uPage.zw;
    float grain = max(uPage.z / uGrid.x, uPage.w / uGrid.y);
    float loose = sinceLoose(hold);
    float arrived = landed(hold);

    // Two slow waves make neighbors drift together, like smoke.
    vec2 flow = vec2(
      sin(home.y * 0.011 + uTime * 0.8 + aSeed.y * 1.6) + 0.5 * sin(home.y * 0.029 - uTime * 1.3 + home.x * 0.008),
      cos(home.x * 0.010 - uTime * 0.7 + home.y * 0.007 + aSeed.z * 1.6) + 0.5 * cos(home.x * 0.026 + uTime * 1.1 - home.y * 0.019)
    );

    vec2 place = home;
    float size = grain;
    vAlpha = 1.0;
    vPale = 0.0;
    vRound = 0.0;

    if (loose > 0.0) {
      float age = loose / ${float(DRIFT_S)};
      float go = pow(min(age, 1.0), 1.5);
      place += vec2(60.0 + aSeed.y * 210.0, -50.0 - aSeed.z * 170.0) * go + flow * 42.0 * go;
      size = mix(grain, max(1.1, grain * (0.35 + aSeed.y * 0.4)), smoothstep(0.0, 0.5, age));
      vAlpha = 1.0 - smoothstep(0.5, 1.0, age);
      // Dark grains would be lost against the page, so they pale as they go.
      vPale = 0.75 * smoothstep(0.08, 0.7, age);
      vRound = smoothstep(0.0, 0.25, age);
      // What is still in the air at the end is drawn towards the next picture.
      float angle = aSeed.y * 6.2832;
      vec2 next = uTo.xy + vec2(cos(angle), sin(angle) * 0.6) * sqrt(aSeed.z) * uTo.z;
      place = mix(place, next, uSettle * (0.55 + 0.45 * aSeed.z));
      if (age >= 1.0) vAlpha = 0.0;
    } else if (arrived < 1.0) {
      float ease = arrived * arrived * arrived * (arrived * (arrived * 6.0 - 15.0) + 10.0);
      vec2 start = uFrom.xy + cell * uFrom.zw + flow * 16.0;
      place = mix(start, home, ease) + (flow * 46.0 + vec2(0.0, -40.0 * aSeed.y)) * sin(ease * 3.1416);
      size = mix(max(1.3, grain * 0.6), grain, smoothstep(0.55, 1.0, ease));
      // A whole page of grains would be a solid block in the small picture. Only a
      // few are there at first, and the rest appear once they have room.
      float room = 0.3 * (uFrom.z * uFrom.w) / (uPage.z * uPage.w);
      float isEarly = step(fract(aSeed.y * 7.0 + aSeed.z * 13.0), room);
      vAlpha = smoothstep(0.0, 0.45, uSinceOpen) * max(isEarly, smoothstep(0.12, 0.62, ease));
      vPale = 1.0 - smoothstep(0.25, 0.9, ease);
      vRound = 1.0 - smoothstep(0.75, 1.0, ease);
    } else {
      vAlpha = 0.0;
    }

    vCell = cell;
    vec2 clip = place / uView * 2.0 - 1.0;
    // Grains that the flat picture shows are moved out of sight.
    gl_Position = vAlpha > 0.0 ? vec4(clip.x, -clip.y, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = size * uRatio;
  }
`;

export const GRAIN_FRAGMENT = `
  precision highp float;
  uniform sampler2D uPicture;
  uniform vec2 uGrid;
  varying vec2 vCell;
  varying float vAlpha;
  varying float vPale;
  varying float vRound;

  void main() {
    vec2 spot = gl_PointCoord - 0.5;
    // Each grain carries its own piece of the picture, so nothing looks blocky.
    vec4 color = texture2D(uPicture, vCell + spot / uGrid);
    color.rgb = mix(color.rgb, vec3(0.957, 0.925, 0.867) * color.a, vPale);
    float dot = 1.0 - smoothstep(0.32, 0.5, length(spot));
    gl_FragColor = color * vAlpha * mix(1.0, dot, vRound);
  }
`;

export const PICTURE_VERTEX = `
  precision highp float;
  attribute vec2 aCorner;
  uniform vec2 uView;
  uniform vec4 uPage;
  varying vec2 vUv;

  void main() {
    vUv = aCorner;
    vec2 clip = (uPage.xy + aCorner * uPage.zw) / uView * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }
`;

/** The part of the picture that is still whole. */
export const PICTURE_FRAGMENT = `
  ${TIMES}
  uniform sampler2D uPicture;
  uniform sampler2D uHolds;
  uniform vec2 uGrid;
  varying vec2 vUv;

  void main() {
    vec4 stored = texture2D(uHolds, (floor(vUv * uGrid) + 0.5) / uGrid);
    float hold = (stored.r * 255.0 * 256.0 + stored.a * 255.0) / 65535.0;
    if (sinceLoose(hold) > 0.0 || landed(hold) < 1.0) discard;
    gl_FragColor = texture2D(uPicture, vUv);
  }
`;
