/**
 * Where every point sits in each shape. A shape is 1 unit tall, centered on
 * zero, with y pointing down. All shapes use the same points in the same order.
 */
export interface Shapes {
  count: number;
  /** x, y, brightness, accent */
  page: Float32Array;
  /** x, y, brightness, accent */
  address: Float32Array;
  /** x, y, position around the dial from 0 to 1, accent */
  dial: Float32Array;
  /** x, y, z, brightness. Negative brightness marks the link that breaks. */
  link: Float32Array;
  seed: Float32Array;
}

/** Which way the chain runs, in radians. The shader pulls it apart along this. */
export const LINK_ANGLE = -0.55;

type Point = [number, number, number, number];

export const PAGE_RATIO = 0.76;
const DIAL_TICKS = 60;

export function createShapes(rows: number, fontFamily: string): Shapes {
  const page = samplePage(rows);
  const count = page.length;
  const address = sampleAddress(count, fontFamily);
  const dial = sampleDial(count);
  const link = sampleLink(count);

  // Left to right in every shape, so points flow across instead of crossing over.
  for (const points of [page, address, dial, link]) points.sort((a, b) => a[0] - b[0]);

  const random = createRandom(7);
  return {
    count,
    page: new Float32Array(page.flat()),
    address: new Float32Array(address.flat()),
    dial: new Float32Array(dial.flat()),
    link: new Float32Array(link.flat()),
    seed: Float32Array.from({ length: count * 4 }, random),
  };
}

/** A typed page with a chart, read back as one point per pixel. */
function samplePage(rows: number): Point[] {
  const height = rows;
  const width = Math.round(rows * PAGE_RATIO);
  const draw = createDrawing(width, height);
  const unit = height / 100;
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    draw.fillStyle = color;
    draw.fillRect(x * unit, y * unit, w * unit, h * unit);
  };
  const ink = "#262626";

  box("#fff", 0, 0, 76, 100);
  box("#f00", 8, 9, 7, 7);
  box(ink, 8, 23, 42, 4.5);
  box(ink, 8, 30, 27, 4.5);
  for (const [line, length] of [60, 57, 60, 38].entries()) box("#777", 8, 41 + line * 4, length, 1.5);
  for (const [bar, size] of [9, 14, 11, 19, 16, 24].entries()) {
    box(bar === 5 ? "#f00" : ink, 8 + bar * 10.3, 88 - size, 7, size);
  }
  box(ink, 8, 90, 60, 1);

  const { data } = draw.getImageData(0, 0, width, height);
  const points: Point[] = [];
  // A perfect grid shimmers when it is tilted. A little noise stops that.
  const random = createRandom(3);
  const jitter = () => (random() - 0.5) * 0.36;
  const fold = width * 0.2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x - (width - fold) > y) continue;
      const offset = (y * width + x) * 4;
      const isAccent = data[offset] > 200 && data[offset + 1] < 90;
      const isFold = x > width - fold && y < fold;
      const brightness = isAccent ? 1 : isFold ? 0.45 : data[offset + 1] / 255;
      points.push([
        (x + 0.5 + jitter() - width / 2) / height,
        (y + 0.5 + jitter()) / height - 0.5,
        brightness,
        isAccent ? 1 : 0,
      ]);
    }
  }
  return points;
}

/** Part of a link's random address. Real ones are 43 characters long. */
function sampleAddress(count: number, fontFamily: string): Point[] {
  const size = 420;
  const draw = createDrawing(size, size);
  draw.fillStyle = "#fff";
  draw.font = `700 84px ${fontFamily}`;
  draw.textAlign = "center";
  draw.textBaseline = "middle";
  const lines = ["q7Zk2v", "Xw9LpR", "4tYbHn", "6Jd8Ms"];
  lines.forEach((line, row) => {
    [...line].forEach((letter, column) => {
      draw.fillText(letter, 42 + column * 67, 78 + row * 90);
    });
  });

  const { data } = draw.getImageData(0, 0, size, size);
  const lit: [number, number][] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 128) lit.push([x, y]);
    }
  }
  const random = createRandom(11);
  return Array.from({ length: count }, (_, index) => {
    const [x, y] = lit[Math.floor((index / count) * lit.length)] ?? [size / 2, size / 2];
    return [(x + random() - size / 2) / size, (y + random() - size / 2) / size, 1, 0];
  });
}

function sampleDial(count: number): Point[] {
  const random = createRandom(23);
  return Array.from({ length: count }, (_, index) => {
    const tick = index % DIAL_TICKS;
    const isMajor = tick % 5 === 0;
    const inner = isMajor ? 0.385 : 0.42;
    const radius = inner + Math.sqrt(random()) * (0.49 - inner);
    const across = (random() - 0.5) * (isMajor ? 0.011 : 0.007);
    const angle = (tick / DIAL_TICKS) * Math.PI * 2;
    return [
      Math.sin(angle) * radius + Math.cos(angle) * across,
      -Math.cos(angle) * radius + Math.sin(angle) * across,
      tick / DIAL_TICKS,
      0,
    ];
  });
}

/** Two chain links, threaded through each other at right angles. */
function sampleLink(count: number): Point[] {
  const random = createRandom(31);
  const tube = 0.05;
  const bend = 0.125;
  const straight = 0.15;
  const around = Math.PI * bend;
  const total = 2 * (2 * straight + around);
  const light = [-0.42, -0.62, 0.66];
  const cos = Math.cos(LINK_ANGLE);
  const sin = Math.sin(LINK_ANGLE);

  return Array.from({ length: count }, (_, index) => {
    const isFirst = index % 2 === 0;

    // A place along the loop, and which way is outward there.
    let along = random() * total;
    let u: number, v: number, outU: number, outV: number;
    if (along < 2 * straight) {
      [u, v, outU, outV] = [along - straight, -bend, 0, -1];
    } else if ((along -= 2 * straight) < around) {
      const turn = along / bend;
      [outU, outV] = [Math.sin(turn), -Math.cos(turn)];
      [u, v] = [straight + outU * bend, outV * bend];
    } else if ((along -= around) < 2 * straight) {
      [u, v, outU, outV] = [straight - along, bend, 0, 1];
    } else {
      const turn = (along - 2 * straight) / bend;
      [outU, outV] = [-Math.sin(turn), Math.cos(turn)];
      [u, v] = [-straight + outU * bend, outV * bend];
    }

    // Then a place on the surface of the tube around it.
    const spin = random() * Math.PI * 2;
    const normal = [outU * Math.cos(spin), outV * Math.cos(spin), Math.sin(spin)];
    const place = [u + normal[0] * tube, v + normal[1] * tube, normal[2] * tube];
    if (!isFirst) {
      [place[1], place[2]] = [-place[2], place[1]];
      [normal[1], normal[2]] = [-normal[2], normal[1]];
    }
    place[0] += isFirst ? -0.185 : 0.185;

    const rotate = ([x, y, z]: number[]) => [x * cos - y * sin, x * sin + y * cos, z];
    const [x, y, z] = rotate(place);
    const facing = rotate(normal);
    const lit = facing.reduce((sum, part, axis) => sum + part * light[axis], 0);
    const brightness = Math.max(0.06, 0.2 + lit * 0.85) * (facing[2] < -0.15 ? 0.25 : 1);
    return [x, y, z, isFirst ? -brightness : brightness];
  });
}

function createDrawing(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

/** Repeatable random numbers, so the field looks the same on every visit. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
