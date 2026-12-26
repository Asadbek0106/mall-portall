/** Normal space between and inside the buttons of a sideways row (px); globals.css uses the same defaults. */
export const GAP = 8;
export const PAD = 14;
const LIMITS = { gap: [5, 20], pad: [8, 20] } as const;

const clamp = (x: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, x));

/**
 * The gap and side padding that put the middle of some button exactly on the edge of the row, so it is seen cut in
 * half. `centers` are measured with GAP and PAD. Of the buttons that can get there, the one needing the smallest
 * change wins; the gap changes first, the padding only for the rest. null = no button can.
 */
export function halfCutSpace(centers: number[], edge: number): { gap: number; pad: number } | null {
  const options = centers.flatMap((center, i) => {
    if (i === 0) return [];
    const shift = edge - center;
    const gap = clamp(GAP + shift / i, LIMITS.gap);
    // Padding moves a centre by both sides of every button before it and one side of its own.
    const pad = PAD + (shift - i * (gap - GAP)) / (2 * i + 1);
    return pad === clamp(pad, LIMITS.pad) ? [{ gap, pad, cost: Math.abs(shift) / i }] : [];
  });
  options.sort((a, b) => a.cost - b.cost);
  return options.length > 0 ? { gap: options[0].gap, pad: options[0].pad } : null;
}
