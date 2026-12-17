// Day and night looks of the 3D scene: sky, fog, lights and how much windows and lamps glow.
// Pure data (hex strings and numbers), no three.js. Scene code blends from one palette to the other.
import type { Vec3 } from "./scene";

export type TimeOfDay = "day" | "night";

export type Palette = {
  skyTop: string;
  skyHorizon: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sun: string;
  sunIntensity: number;
  sunPosition: Vec3; // light direction from the origin; the disc in the sky sits on the same line
  fill: string;
  fillIntensity: number;
  glow: number; // 0 = lit windows are just glass, 1 = they shine
  stars: number; // 0..1 opacity
  body: string; // colour of the sun or moon disc
};

export const PALETTES: Record<TimeOfDay, Palette> = {
  day: {
    skyTop: "#5E9BDB",
    skyHorizon: "#DCE9F2",
    fog: "#D3E1EB",
    hemiSky: "#CFE3FF",
    hemiGround: "#8A8574",
    hemiIntensity: 1.25,
    sun: "#FFF0D2",
    sunIntensity: 3.2,
    sunPosition: [-60, 80, 70],
    fill: "#B8CCE8",
    fillIntensity: 0.55,
    glow: 0.05,
    stars: 0,
    body: "#FFF6DC",
  },
  night: {
    skyTop: "#070B1C",
    skyHorizon: "#26335A",
    fog: "#1B2542",
    hemiSky: "#5C70A8",
    hemiGround: "#232633",
    hemiIntensity: 0.55,
    sun: "#9DB2E8",
    sunIntensity: 0.95,
    sunPosition: [50, 70, 40],
    fill: "#3A4A7A",
    fillIntensity: 0.35,
    glow: 1,
    stars: 1,
    body: "#E8EEFF",
  },
};

export function otherTime(t: TimeOfDay): TimeOfDay {
  return t === "day" ? "night" : "day";
}

/** Moves `value` towards `target` by at most `rate * dt`; used to fade between day and night without a jump. */
export function approach(value: number, target: number, rate: number, dt: number): number {
  const step = rate * Math.min(dt, 0.1);
  if (Math.abs(target - value) <= step) return target;
  return value + Math.sign(target - value) * step;
}

export function mix(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
