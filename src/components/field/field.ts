import { FRAGMENT, VERTEX } from "./shaders";
import { createShapes } from "./shapes";

const SHAPES = ["dust", "page", "address", "dial", "link"] as const;

export type ShapeName = (typeof SHAPES)[number];

export interface Frame {
  from: ShapeName;
  to: ShapeName;
  /** How far the points have moved between the two shapes, from 0 to 1. */
  amount: number;
  /** How much of the time has gone, from 0 to 1. Wears the page and the dial. */
  spent: number;
  /** How far the link has come apart, from 0 to 1. */
  broken: number;
  /** How far the page behind has turned from dark to light, from 0 to 1. */
  dawn: number;
  time: number;
  /** In CSS pixels from the top left of the canvas. */
  center: [x: number, y: number];
  size: number;
  tilt: [yaw: number, pitch: number];
  pointer: [x: number, y: number];
  push: number;
}

export interface Field {
  draw: (frame: Frame) => void;
  resize: () => void;
  destroy: () => void;
}

const MAX_PIXEL_RATIO = 2;

/** Draws the points with WebGL. Returns null where that isn't available. */
export function createField(canvas: HTMLCanvasElement): Field | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) return null;

  const program = createProgram(gl);
  if (!program) return null;
  gl.useProgram(program);

  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  const rows = isSmall ? 150 : 210;
  const shapes = createShapes(rows, getComputedStyle(canvas).fontFamily);

  const buffers = [
    bind(gl, program, "aPage", shapes.page),
    bind(gl, program, "aAddress", shapes.address),
    bind(gl, program, "aDial", shapes.dial),
    bind(gl, program, "aLink", shapes.link),
    bind(gl, program, "aSeed", shapes.seed),
  ];
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    resolution: at("uResolution"),
    center: at("uCenter"),
    size: at("uSize"),
    dot: at("uDot"),
    from: at("uFrom"),
    to: at("uTo"),
    amount: at("uAmount"),
    broken: at("uBroken"),
    dawn: at("uDawn"),
    spent: at("uSpent"),
    time: at("uTime"),
    tilt: at("uTilt"),
    pointer: at("uPointer"),
    push: at("uPush"),
  };

  let ratio = 1;
  function resize() {
    ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl!.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();

  return {
    resize,
    draw(frame) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform2f(uniforms.center, frame.center[0] * ratio, frame.center[1] * ratio);
      gl.uniform1f(uniforms.size, frame.size * ratio);
      gl.uniform1f(uniforms.dot, Math.max(1.6, (frame.size * ratio * 1.12) / rows));
      gl.uniform1f(uniforms.from, SHAPES.indexOf(frame.from));
      gl.uniform1f(uniforms.to, SHAPES.indexOf(frame.to));
      gl.uniform1f(uniforms.amount, frame.amount);
      gl.uniform1f(uniforms.broken, frame.broken);
      gl.uniform1f(uniforms.dawn, frame.dawn);
      gl.uniform1f(uniforms.spent, frame.spent);
      gl.uniform1f(uniforms.time, frame.time);
      gl.uniform2f(uniforms.tilt, ...frame.tilt);
      gl.uniform2f(uniforms.pointer, frame.pointer[0] * ratio, frame.pointer[1] * ratio);
      gl.uniform1f(uniforms.push, frame.push);
      gl.drawArrays(gl.POINTS, 0, shapes.count);
    },
    destroy() {
      buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      gl.deleteProgram(program);
    },
  };
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error("The point field could not start.", gl.getProgramInfoLog(program));
  return null;
}

function bind(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  name: string,
  values: Float32Array,
): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  const location = gl.getAttribLocation(program, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 0, 0);
  return buffer;
}
