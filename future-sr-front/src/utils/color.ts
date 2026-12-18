/**
 * @file Color scale utilities for heatmap visualization.
 *
 * Provides multi-stop linear color interpolation for three use cases:
 * - `viridis` -- blue->teal->green->yellow (value functions, non-negative data)
 * - `diverging` -- blue->white->red (eigenvectors with positive/negative values)
 * - `heat` -- black->red->orange->yellow (visit count heatmaps)
 *
 * ## Exported functions
 * - `colorScale(value, min, max, scale)` -> CSS `rgb()` string
 * - `gridMinMax(grid, maze?)` -> `{ min, max }` ignoring wall cells
 *
 * ## Refactoring notes
 * - Color stops are hardcoded approximations. For perceptually-uniform scales,
 *   consider importing from a library (d3-scale-chromatic, chroma.js).
 * - `gridMinMax` scans every cell; for large mazes or frequent calls, results
 *   could be memoized.
 * - The `lerpColor` and `multiStopScale` helpers are private; if reused
 *   elsewhere, promote to exports.
 */

/**
 * Interpolate between two RGB colors.
 */
function lerpColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Multi-stop color scale. Stops are evenly distributed between 0 and 1.
 */
function multiStopScale(
  stops: [number, number, number][],
  t: number,
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const n = stops.length - 1;
  const idx = clamped * n;
  const lo = Math.floor(idx);
  const hi = Math.min(lo + 1, n);
  const frac = idx - lo;
  return lerpColor(stops[lo], stops[hi], frac);
}

// === Color Scales ===

// Dark blue → cyan → yellow → red (good for value functions)
const VIRIDIS_APPROX: [number, number, number][] = [
  [13, 8, 135],   // deep blue
  [49, 104, 142], // teal
  [53, 183, 121], // green
  [253, 231, 37], // yellow
];

// Blue → white → red (good for eigenvectors with negative values)
const DIVERGING: [number, number, number][] = [
  [44, 123, 182],  // blue
  [171, 217, 233], // light blue
  [255, 255, 255], // white
  [253, 174, 97],  // light orange
  [215, 48, 39],   // red
];

// Dark → orange → yellow (visit heatmap)
const HEAT: [number, number, number][] = [
  [10, 10, 10],    // near black
  [180, 30, 20],   // dark red
  [255, 140, 0],   // orange
  [255, 255, 100], // yellow
];

export type ColorScaleType = 'viridis' | 'diverging' | 'heat';

export function colorScale(
  value: number,
  min: number,
  max: number,
  scale: ColorScaleType = 'viridis',
): string {
  if (max === min) return 'rgb(128,128,128)';
  const t = (value - min) / (max - min);

  let stops: [number, number, number][];
  switch (scale) {
    case 'diverging':
      stops = DIVERGING;
      break;
    case 'heat':
      stops = HEAT;
      break;
    default:
      stops = VIRIDIS_APPROX;
  }

  const [r, g, b] = multiStopScale(stops, t);
  return `rgb(${r},${g},${b})`;
}

/**
 * Get min/max from a 2D grid, ignoring wall cells (where maze[r][c] === 0).
 */
export function gridMinMax(
  grid: number[][],
  maze?: number[][],
): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (maze && maze[r][c] === 0) continue;
      const v = grid[r][c];
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  if (min === Infinity) return { min: 0, max: 0 };
  return { min, max };
}

/**
 * Compute min/max across an entire values_history array (all snapshots),
 * ignoring wall cells. Returns a stable scale for the whole learning run.
 */
export function historyMinMax(
  history: number[][][],
  maze: number[][],
): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const snapshot of history) {
    for (let r = 0; r < snapshot.length; r++) {
      for (let c = 0; c < snapshot[r].length; c++) {
        if (maze[r]?.[c] === 0) continue;
        const v = snapshot[r][c];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
  }
  if (min === Infinity) return { min: 0, max: 0 };
  return { min, max };
}
