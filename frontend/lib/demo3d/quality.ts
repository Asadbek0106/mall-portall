// Automatic quality tiers for the 3D scene. Pure module (no three.js) so the rules are tested.
// Strong devices get shadows, moving people and cars; weak ones get the plain scene; a device that is still slow at the
// lowest tier switches to the list view (the Explorer's existing fallback).

export type Quality = "high" | "medium" | "low";

export type QualitySettings = {
  shadows: boolean;
  shadowMapSize: number;
  maxDpr: number;
  walkers: number; // people walking on the plaza
  cars: number; // cars driving on the front road
  stars: number; // stars at night
  grass: boolean; // flower beds and extra planting
};

const SETTINGS: Record<Quality, QualitySettings> = {
  high: { shadows: true, shadowMapSize: 2048, maxDpr: 1.75, walkers: 24, cars: 6, stars: 260, grass: true },
  medium: { shadows: true, shadowMapSize: 1024, maxDpr: 1.5, walkers: 10, cars: 3, stars: 120, grass: true },
  low: { shadows: false, shadowMapSize: 512, maxDpr: 1, walkers: 0, cars: 0, stars: 0, grass: false },
};

export function qualitySettings(q: Quality): QualitySettings {
  return SETTINGS[q];
}

export type DeviceHints = {
  deviceMemory?: number; // GB, Chrome only
  cores?: number;
  coarsePointer: boolean; // a phone or a tablet
  width: number; // CSS pixels
};

/** First guess from what the browser tells us; the PerformanceMonitor corrects it later by measuring. */
export function initialQuality(h: DeviceHints): Quality {
  const memory = h.deviceMemory ?? 4;
  const cores = h.cores ?? 4;
  if (memory <= 2 || cores <= 2) return "low";
  if (h.coarsePointer || h.width < 700) return memory >= 6 && cores >= 8 ? "high" : "medium";
  return cores <= 4 ? "medium" : "high";
}

/**
 * True when the browser draws WebGL on the processor because there is no usable graphics card (the renderer names
 * itself). 3D would freeze such a device for seconds, so the page offers the list first.
 */
export function isSoftwareRenderer(renderer: string): boolean {
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}

/** One step down, or null when already at the lowest tier (then the page should show the list). */
export function lowerQuality(q: Quality): Quality | null {
  if (q === "high") return "medium";
  if (q === "medium") return "low";
  return null;
}
