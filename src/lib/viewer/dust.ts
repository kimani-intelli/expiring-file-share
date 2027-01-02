import { getEnd, type Ending } from "./fall";
import {
  DRIFT_S,
  GATHER_S,
  GRAIN_FRAGMENT,
  GRAIN_VERTEX,
  PICTURE_FRAGMENT,
  PICTURE_VERTEX,
} from "./dust-shaders";

/** In CSS pixels. Small enough to look like dust on a sharp screen. */
const SMALLEST_GRAIN = 1.9;
const MOST_GRAINS = 190_000;
const LONG_AGO = 1e5;
/** How long the last grains take to reach the picture that comes next. */
const SETTLE_MS = 1700;

type Box = [x: number, y: number, width: number, height: number];

export interface Scene extends Ending {
  now: number;
  /** When the first page was ready, or null before that. */
  openedAt: number | null;
  /** Where the grains come from when the file opens. */
  from: Box;
  /** The bottom of the bar that whole pages scroll under. */
  top: number;
  /** Where the last grains go when it has gone. */
  to: [x: number, y: number, radius: number];
}

export interface Dust {
  /** Starts drawing a page that is on the screen. */
  add: (picture: HTMLCanvasElement) => void;
  remove: (picture: HTMLCanvasElement) => void;
  /** Keeps the pages where they are, after the real ones have gone. */
  freeze: () => void;
  draw: (scene: Scene) => void;
  clear: () => void;
  destroy: () => void;
}

interface Sheet {
  picture: WebGLTexture;
  holds: WebGLTexture;
  grains: WebGLBuffer;
  grid: [columns: number, rows: number];
  box: Box;
}

/** Whether anything is moving. When nothing is, the real pages can be shown. */
export function isMoving({ now, openedAt, fallsAt, fallMs, dropsAt }: Omit<Scene, "from" | "to" | "top">) {
  const isGathering = openedAt !== null && now - openedAt < GATHER_S * 1000;
  return isGathering || now >= Math.min(fallsAt, dropsAt ?? Infinity, fallsAt + fallMs);
}

/** When the last grain has faded. */
export function getLastGrain(ending: Ending): number {
  return getEnd(ending) + DRIFT_S * 1000;
}

/** Draws pages as grains that gather and blow away. Null if WebGL isn't there. */
export function createDust(canvas: HTMLCanvasElement): Dust | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) return null;
  const pictures = createProgram(gl, PICTURE_VERTEX, PICTURE_FRAGMENT);
  const grains = createProgram(gl, GRAIN_VERTEX, GRAIN_FRAGMENT);
  if (!pictures || !grains) return null;

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const sheets = new Map<HTMLCanvasElement, Sheet>();
  let isFrozen = false;

  function fitCanvas(): number {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl!.viewport(0, 0, width, height);
    return ratio;
  }

  function setShared(program: Program, scene: Scene, sheet: Sheet) {
    const since = (moment: number | null) =>
      moment === null || moment === Infinity
        ? -LONG_AGO
        : Math.max(-LONG_AGO, (scene.now - moment) / 1000);
    gl!.uniform2f(program.at("uView"), window.innerWidth, window.innerHeight);
    gl!.uniform4f(program.at("uPage"), ...sheet.box);
    gl!.uniform2f(program.at("uGrid"), ...sheet.grid);
    gl!.uniform1f(program.at("uSinceFall"), since(scene.fallsAt));
    gl!.uniform1f(program.at("uFall"), scene.fallMs / 1000);
    gl!.uniform1f(program.at("uSinceDrop"), since(scene.dropsAt));
    gl!.uniform1f(program.at("uSinceOpen"), since(scene.openedAt));
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, sheet.picture);
    gl!.uniform1i(program.at("uPicture"), 0);
  }

  return {
    add(picture) {
      if (isFrozen || sheets.has(picture) || picture.width === 0) return;
      sheets.set(picture, createSheet(gl, picture));
    },

    remove(picture) {
      const sheet = sheets.get(picture);
      if (!sheet || isFrozen) return;
      deleteSheet(gl, sheet);
      sheets.delete(picture);
    },

    freeze() {
      isFrozen = true;
    },

    draw(scene) {
      const ratio = fitCanvas();
      gl.clear(gl.COLOR_BUFFER_BIT);
      const settled = Math.min(1, Math.max(0, (scene.now - getEnd(scene)) / SETTLE_MS));
      const settle = settled * settled * (3 - 2 * settled);

      for (const [element, sheet] of sheets) {
        if (!isFrozen) {
          const { x, y, width, height } = element.getBoundingClientRect();
          sheet.box = [x, y, width, height];
        }

        gl.useProgram(pictures.program);
        setShared(pictures, scene, sheet);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, sheet.holds);
        gl.uniform1i(pictures.at("uHolds"), 1);
        gl.bindBuffer(gl.ARRAY_BUFFER, corners);
        setAttribute(gl, pictures, "aCorner", 2, 0, 0);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, 0, canvas.width, Math.max(0, canvas.height - Math.round(scene.top * ratio)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.SCISSOR_TEST);

        gl.useProgram(grains.program);
        setShared(grains, scene, sheet);
        gl.uniform4f(grains.at("uFrom"), ...scene.from);
        gl.uniform3f(grains.at("uTo"), ...scene.to);
        gl.uniform1f(grains.at("uSettle"), settle);
        gl.uniform1f(grains.at("uTime"), (scene.now / 1000) % 1000);
        gl.uniform1f(grains.at("uRatio"), ratio);
        gl.bindBuffer(gl.ARRAY_BUFFER, sheet.grains);
        setAttribute(gl, grains, "aCell", 2, 20, 0);
        setAttribute(gl, grains, "aSeed", 3, 20, 8);
        gl.drawArrays(gl.POINTS, 0, sheet.grid[0] * sheet.grid[1]);
      }
    },

    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT);
    },

    destroy() {
      sheets.forEach((sheet) => deleteSheet(gl, sheet));
      sheets.clear();
      gl.deleteBuffer(corners);
      gl.deleteProgram(pictures.program);
      gl.deleteProgram(grains.program);
    },
  };
}

function createSheet(gl: WebGLRenderingContext, picture: HTMLCanvasElement): Sheet {
  const { x, y, width, height } = picture.getBoundingClientRect();
  const grain = Math.max(SMALLEST_GRAIN, Math.sqrt((width * height) / MOST_GRAINS));
  const columns = Math.max(1, Math.round(width / grain));
  const rows = Math.max(1, Math.round(height / grain));
  const count = columns * rows;

  const holds = getHolds(columns, rows);
  // Two bytes each. One would only give 256 steps, which shows as jumps.
  const stored = new Uint8Array(count * 2);
  const grains = new Float32Array(count * 5);
  for (let index = 0; index < count; index++) {
    stored[index * 2] = holds[index] >> 8;
    stored[index * 2 + 1] = holds[index] & 255;
    grains[index * 5] = index % columns;
    grains[index * 5 + 1] = Math.floor(index / columns);
    grains[index * 5 + 2] = holds[index] / 65535;
    grains[index * 5 + 3] = Math.random();
    grains[index * 5 + 4] = Math.random();
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, grains, gl.STATIC_DRAW);

  const pictureTexture = createTexture(gl, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);

  const holdsTexture = createTexture(gl, gl.NEAREST);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE_ALPHA,
    columns,
    rows,
    0,
    gl.LUMINANCE_ALPHA,
    gl.UNSIGNED_BYTE,
    stored,
  );

  return {
    picture: pictureTexture,
    holds: holdsTexture,
    grains: buffer,
    grid: [columns, rows],
    box: [x, y, width, height],
  };
}

/**
 * How long each grain holds on, from 0 to 65535. The page goes from its top right
 * corner, in soft uneven patches, with a little noise so that no edge is sharp.
 */
function getHolds(columns: number, rows: number): Uint16Array {
  const raw = new Float32Array(columns * rows);
  let least = Infinity;
  let most = -Infinity;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column / columns;
      const y = row / columns;
      const patches = noise(x * 5, y * 5) * 0.6 + noise(x * 13 + 40, y * 13) * 0.4;
      const value =
        1 - x * 0.42 + (row / rows) * 0.34 - patches * 0.52 - Math.random() * 0.17;
      raw[row * columns + column] = value;
      least = Math.min(least, value);
      most = Math.max(most, value);
    }
  }
  return spread(raw, least, most);
}

/** Evens the values out, so that as many grains leave at the end as at the start. */
function spread(raw: Float32Array, least: number, most: number): Uint16Array {
  const steps = 8192;
  const place = (value: number) =>
    Math.min(steps - 1, Math.floor(((value - least) / (most - least || 1)) * steps));
  const before = new Uint32Array(steps + 1);
  for (const value of raw) before[place(value) + 1]++;
  for (let step = 0; step < steps; step++) before[step + 1] += before[step];
  return Uint16Array.from(raw, (value) => {
    const step = place(value);
    const within = before[step] + Math.random() * (before[step + 1] - before[step]);
    return Math.round((within / raw.length) * 65535);
  });
}

/** Smooth random hills, from 0 to 1. */
function noise(x: number, y: number): number {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const ease = (value: number) => value * value * (3 - 2 * value);
  const across = ease(x - column);
  const down = ease(y - row);
  const top = mix(random(column, row), random(column + 1, row), across);
  const bottom = mix(random(column, row + 1), random(column + 1, row + 1), across);
  return mix(top, bottom, down);
}

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

function random(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

interface Program {
  program: WebGLProgram;
  at: (uniform: string) => WebGLUniformLocation | null;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string,
): Program | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("The dust could not be drawn.", gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("The dust could not be drawn.", gl.getProgramInfoLog(program));
    return null;
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(uniform) {
      if (!places.has(uniform)) places.set(uniform, gl.getUniformLocation(program, uniform));
      return places.get(uniform) ?? null;
    },
  };
}

function setAttribute(
  gl: WebGLRenderingContext,
  { program }: Program,
  name: string,
  size: number,
  stride: number,
  offset: number,
) {
  const place = gl.getAttribLocation(program, name);
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride, offset);
}

function createTexture(gl: WebGLRenderingContext, filter: number): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function deleteSheet(gl: WebGLRenderingContext, { picture, holds, grains }: Sheet) {
  gl.deleteTexture(picture);
  gl.deleteTexture(holds);
  gl.deleteBuffer(grains);
}
