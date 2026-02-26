/**
 * @file Convergence iteration calculator.
 *
 * Given a values_history (snapshots of value function over learning),
 * finds the first snapshot where all free cells are within 90% of their
 * final value range.
 *
 * Convergence criterion: for every free cell (r,c),
 *   |snapshot[r][c] - final[r][c]| <= 0.10 * range
 * where range = max(final) - min(final) over free cells.
 *
 * If range is 0 (flat final values), convergence is at snapshot 0.
 */

/**
 * Find the first snapshot index where the value function has reached
 * 90% convergence toward its final values.
 *
 * @param valuesHistory - Array of value snapshots [snapshots][rows][cols]
 * @param finalValues - The converged value function [rows][cols]
 * @param maze - 2D maze grid [rows][cols], 0=wall, 1=free
 * @param logEvery - Snapshot interval (iterations between snapshots)
 * @returns The iteration number at which 90% convergence was first reached,
 *          or null if valuesHistory is empty
 */
export function findConvergenceIteration(
  valuesHistory: number[][][],
  finalValues: number[][],
  maze: number[][],
  logEvery: number,
): number | null {
  if (valuesHistory.length === 0) return null;

  const rows = maze.length;
  const cols = maze[0]?.length ?? 0;

  // Compute range of final values over free cells
  let fMin = Infinity;
  let fMax = -Infinity;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (maze[r][c] === 0) continue;
      const v = finalValues[r]?.[c] ?? 0;
      if (v < fMin) fMin = v;
      if (v > fMax) fMax = v;
    }
  }

  const range = fMax - fMin;

  // If range is 0 (all final values identical), already converged at snapshot 0
  if (range === 0 || !isFinite(range)) {
    return 0;
  }

  const threshold = 0.10 * range;

  // Find first snapshot where ALL free cells are within threshold of final
  for (let i = 0; i < valuesHistory.length; i++) {
    const snapshot = valuesHistory[i];
    let converged = true;

    for (let r = 0; r < rows && converged; r++) {
      for (let c = 0; c < cols && converged; c++) {
        if (maze[r][c] === 0) continue;
        const diff = Math.abs((snapshot[r]?.[c] ?? 0) - (finalValues[r]?.[c] ?? 0));
        if (diff > threshold) {
          converged = false;
        }
      }
    }

    if (converged) {
      return i * logEvery;
    }
  }

  // Never reached 90% within recorded history — return total iterations
  return valuesHistory.length * logEvery;
}
