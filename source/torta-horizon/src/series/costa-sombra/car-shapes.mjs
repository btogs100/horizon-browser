// Small helpers for the car sheets: door seams, lamps and outlines drawn on the body.
/** The seam of a door: front and rear edge, lower edge, height at both ends. */
export const doors = (f, r, lo, hiF, hiR, k = 0.03) => ({
  v: 'side',
  p: [
    [f - k, hiF],
    [f, (lo + hiF) / 2],
    [f - 0.03, lo],
    [r + 0.02, lo],
    [r - k, (lo + hiR) / 2],
    [r + k, hiR],
  ],
  r: 0.05,
});
export const led = (line, t = 'drl', w = 0.016, c) => ({ line, t, w, c });
/** Points of a circle, for round lamps drawn on a curved panel. */
export const dot = (x, y, r, n = 16) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * r, y + Math.sin((i / n) * 6.28319) * r]);
/** The part of a side panel's outline that runs around a wheel arch, from back to front or the other way. */
export const around = (zc, y, R, floor, n = 9) => {
  const a = Math.asin(Math.min(1, Math.max(-1, (floor - y) / R)));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.PI - a + (i / n) * (2 * a - Math.PI);
    return [zc + Math.cos(t) * R, y + Math.sin(t) * R];
  });
};
export const rect = (x0, x1, y0, y1) => [
  [x1, y1],
  [x0, y1],
  [x0, y0],
  [x1, y0],
];
export const CHROME = '#e6e8ea';
