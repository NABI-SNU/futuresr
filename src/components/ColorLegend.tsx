/**
 * @file ColorLegend — Gradient colour bar showing the current overlay scale.
 *
 * ## Purpose
 * Displays a horizontal gradient that maps the current overlay's
 * numerical range [min, max] to its colour scale (viridis or
 * diverging), along with min/max labels and a descriptive title.
 *
 * ## Key behaviours
 * - **Auto-hides** (`return null`) when no overlay result is available
 *   for the active mode.
 * - Generates a 20-stop CSS `linear-gradient` by sampling the same
 *   `colorScale()` function that `MazeGrid` uses, ensuring visual
 *   consistency.
 * - Label adapts: "Value (TD)", "Value (SR)", "Value (Revalued)",
 *   or "Eigenvector N" depending on the active mode and whether
 *   revalue data is present.
 *
 * ## Data flow
 * `useStore()` → overlayMode, results, historyIndex, eigenIndex,
 *                revalueValues, srValuesHistory
 * `gridMinMax()` → computes bounds over free cells only
 * `colorScale()` → samples colour at each of 20 gradient stops
 *
 * ## Refactoring notes
 * - The overlay-selection logic largely mirrors `MazeGrid`'s overlay
 *   logic. Extracting a shared `useActiveOverlay()` hook would
 *   eliminate this duplication and guarantee consistency.
 * - `maze` is read via `useStore.getState()` (non-reactive) rather
 *   than destructured from the selector. This works because `maze`
 *   changes trigger re-renders through other selectors, but it's
 *   fragile — consider adding `maze` to the reactive selector.
 * - The 20-stop count is arbitrary; fewer stops (10) would be
 *   sufficient and cheaper.
 */
import { useStore } from '../store';
import { colorScale, gridMinMax } from '../utils/color';
import type { ColorScaleType } from '../utils/color';

export function ColorLegend() {
  const {
    overlayMode,
    tdResult,
    srResult,
    eigenResult,
    historyIndex,
    eigenIndex,
    revalueValues,
    srValuesHistory,
    tdHistoryBounds,
    srHistoryBounds,
  } = useStore();

  let label = '';
  let scale: ColorScaleType = 'viridis';
  let min = 0;
  let max = 1;
  const maze = useStore.getState().maze;

  if (overlayMode === 'td' && tdResult) {
    if (tdHistoryBounds) {
      min = tdHistoryBounds.min;
      max = tdHistoryBounds.max;
    } else {
      const grid = tdResult.values_history[historyIndex] ?? tdResult.final_values;
      const bounds = gridMinMax(grid, maze);
      min = bounds.min;
      max = bounds.max;
    }
    label = 'Value (TD)';
  } else if (overlayMode === 'sr' && srResult) {
    if (srHistoryBounds && !revalueValues) {
      min = srHistoryBounds.min;
      max = srHistoryBounds.max;
    } else {
      const grid = revalueValues ?? srValuesHistory?.[historyIndex] ?? srResult.final_values;
      const bounds = gridMinMax(grid, maze);
      min = bounds.min;
      max = bounds.max;
    }
    label = revalueValues ? 'Value (Revalued)' : 'Value (SR)';
  } else if (overlayMode === 'eigen' && eigenResult) {
    const grid = eigenResult.eigenvectors_on_maze[eigenIndex];
    if (grid) {
      const bounds = gridMinMax(grid, maze);
      min = bounds.min;
      max = bounds.max;
    }
    scale = 'diverging';
    label = `Eigenvector ${eigenIndex + 1}`;
  } else {
    return null;
  }

  // Generate gradient bar
  const stops = 20;
  const colors: string[] = [];
  for (let i = 0; i <= stops; i++) {
    const t = i / stops;
    const v = min + t * (max - min);
    colors.push(colorScale(v, min, max, scale));
  }
  const gradient = `linear-gradient(to right, ${colors.join(', ')})`;

  return (
    <div className="color-legend">
      <span className="legend-label">{label}</span>
      <div className="legend-bar" style={{ background: gradient }} />
      <div className="legend-values">
        <span>{min.toFixed(2)}</span>
        <span>{max.toFixed(2)}</span>
      </div>
    </div>
  );
}
