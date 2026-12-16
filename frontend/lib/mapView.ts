// Pure geometry for the floor map: the visible part of the plan is an SVG viewBox.
export type View = { x: number; y: number; w: number; h: number };

export const MAX_ZOOM = 4;

/** viewBox="0 0 800 520" -> { x: 0, y: 0, w: 800, h: 520 } */
export function parseViewBox(value: string | null): View | null {
  const n = (value ?? "").trim().split(/[\s,]+/).map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v)) || n[2] <= 0 || n[3] <= 0) return null;
  return { x: n[0], y: n[1], w: n[2], h: n[3] };
}

export function toViewBox(v: View): string {
  return [v.x, v.y, v.w, v.h].map((n) => Math.round(n * 100) / 100).join(" ");
}

/** Keep the view inside the plan: never smaller than 1/MAX_ZOOM, never bigger than the plan, never off the edge. */
export function clampView(v: View, base: View): View {
  const w = Math.min(base.w, Math.max(base.w / MAX_ZOOM, v.w));
  const h = (w / base.w) * base.h;
  const x = Math.min(base.x + base.w - w, Math.max(base.x, v.x));
  const y = Math.min(base.y + base.h - h, Math.max(base.y, v.y));
  return { x, y, w, h };
}

/** Zoom by `factor` (>1 = closer) keeping the plan point (px, py) under the same spot on screen. */
export function zoomAt(v: View, factor: number, px: number, py: number, base: View): View {
  const w = v.w / factor;
  const h = v.h / factor;
  return clampView({ x: px - ((px - v.x) * w) / v.w, y: py - ((py - v.y) * h) / v.h, w, h }, base);
}

/** Move the view by a drag of (dx, dy) screen pixels on a map that is `screenWidth` pixels wide. */
export function panBy(v: View, dx: number, dy: number, screenWidth: number, base: View): View {
  const k = v.w / screenWidth;
  return clampView({ ...v, x: v.x - dx * k, y: v.y - dy * k }, base);
}

/** Centre the view on a point (used to bring the selected shop into view after zooming). */
export function centerOn(v: View, px: number, py: number, base: View): View {
  return clampView({ ...v, x: px - v.w / 2, y: py - v.h / 2 }, base);
}

/** Plan units that look `pixels` tall on screen, so the pin keeps its size at any zoom. */
export function unitsForPixels(pixels: number, v: View, screenWidth: number): number {
  return screenWidth > 0 ? (pixels * v.w) / screenWidth : pixels;
}

/** Split a shop name into lines that fit a zone: at most `maxChars` per line, whole words. */
export function wrapLabel(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
