// Procedural texture pixels, made in code (no image files, nothing downloaded). Seeded, so the same call always gives the
// same bytes: tested, and the scene looks identical on every device. The scene wraps the bytes in a three.js DataTexture.

export type TextureKind = "asphalt" | "paving" | "grass" | "stone" | "tile";

export type TextureData = { size: number; data: Uint8Array };

/** Small seeded random generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type RGB = [number, number, number];

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

/** Tiling is seamless because every pattern is built from the pixel's own coordinates, modulo the size. */
export function makeTextureData(kind: TextureKind, size = 128, seed = 7): TextureData {
  const rand = rng(seed + kind.length * 101);
  const data = new Uint8Array(size * size * 4);
  const set = (x: number, y: number, c: RGB) => {
    const i = (y * size + x) * 4;
    data[i] = clamp(c[0]);
    data[i + 1] = clamp(c[1]);
    data[i + 2] = clamp(c[2]);
    data[i + 3] = 255;
  };
  const cell = size / 4; // tile edge for the patterned kinds: 4 x 4 tiles per texture

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = rand() - 0.5;
      let c: RGB;
      if (kind === "asphalt") {
        const speck = rand() > 0.985 ? 38 : 0;
        c = [70 + n * 26 + speck, 72 + n * 26 + speck, 78 + n * 26 + speck];
      } else if (kind === "grass") {
        const tau = Math.PI * 2;
        const blade = (Math.sin((x / size) * tau * 14 + Math.sin((y / size) * tau * 5) * 2) + 1) * 4;
        c = [66 + n * 30 + blade, 112 + n * 38 + blade * 2, 62 + n * 24];
      } else if (kind === "paving") {
        // Light paving slabs with dark joints and a slightly different tone per slab.
        const sx = Math.floor(x / cell);
        const sy = Math.floor(y / cell);
        const tone = ((sx * 7 + sy * 13) % 5) * 4;
        const joint = x % cell < 1.5 || y % cell < 1.5;
        const base = joint ? 112 : 176 + tone;
        c = [base + n * 10, base - 2 + n * 10, base - 8 + n * 10];
      } else if (kind === "stone") {
        // Warm light stone blocks (brick-like bond), soft noise.
        const row = Math.floor(y / (cell / 2));
        const off = row % 2 ? cell / 2 : 0;
        const bx = (x + off) % cell;
        const joint = bx < 1 || y % (cell / 2) < 1;
        const tone = ((Math.floor((x + off) / cell) * 5 + row * 3) % 4) * 3;
        const base = joint ? 170 : 214 + tone;
        c = [base + n * 12, base - 6 + n * 12, base - 18 + n * 12];
      } else {
        // Floor tiles inside the shops: big light squares with thin grout.
        const sx = Math.floor(x / (cell * 2));
        const sy = Math.floor(y / (cell * 2));
        const checker = (sx + sy) % 2 ? 6 : 0;
        const joint = x % (cell * 2) < 1 || y % (cell * 2) < 1;
        const base = joint ? 120 : 205 + checker;
        c = [base + n * 7, base + n * 7, base + 2 + n * 7];
      }
      set(x, y, c);
    }
  }
  return { size, data };
}
