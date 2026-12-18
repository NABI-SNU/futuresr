/**
 * @file SR matrix -> 2D value grid conversion utilities.
 *
 * Computes V = M*r (successor representation value function) by multiplying
 * the SR matrix with a flattened reward vector, then reshaping to [rows][cols].
 *
 * ## Index convention
 * Row-major: `state_index = row * cols + col`.
 * Wall states (maze[r][c] === 0) are skipped and get value 0.
 *
 * ## Exported functions
 * - `srValuesFromMatrix(srMatrix, rewards, maze)` -- single snapshot -> value grid
 * - `srValuesHistoryFromMatrices(history, rewards, maze)` -- array of snapshots -> array of grids
 *
 * ## Refactoring notes
 * - `srMatrix` accepts `number[][] | number[][][]` for flexibility (single matrix
 *   vs batch). The 3D case unwraps `srMatrix[0]` -- this could be made explicit
 *   with separate function signatures or overloads.
 * - The inner triple loop (O(n_total^2) per state) is fine for <=30x30 mazes
 *   but would need optimization (typed arrays, WASM) for larger grids.
 */

/**
 * Compute value grid from SR matrix and rewards grid.
 * sr_matrix: [n_total][n_total] where n_total = rows * cols
 * rewards: [rows][cols] 2D grid
 * maze: [rows][cols] where 0=wall, 1=free
 * Returns: [rows][cols] value grid
 *
 * For each state i (row-major: i = r * cols + c):
 *   V[i] = sum_j( sr_matrix[i][j] * rewards_flat[j] )
 * Wall states get value 0.
 */
export function srValuesFromMatrix(
  srMatrix: number[][] | number[][][],
  rewards: number[][],
  maze: number[][],
): number[][] {
  const rows = maze.length;
  const cols = maze[0].length;
  const nTotal = rows * cols;

  const rewardsFlat: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rewardsFlat.push(rewards[r]?.[c] ?? 0);
    }
  }

  const matrix2D: number[][] = Array.isArray(srMatrix[0]?.[0])
    ? (srMatrix[0] as number[][])
    : (srMatrix as number[][]);

  const values: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (maze[r][c] === 0) {
        continue;
      }
      const i = r * cols + c;
      if (i >= nTotal || !matrix2D[i]) {
        continue;
      }
      let v = 0;
      for (let j = 0; j < nTotal; j++) {
        v += (matrix2D[i][j] ?? 0) * rewardsFlat[j];
      }
      values[r][c] = v;
    }
  }

  return values;
}

/**
 * Compute SR values history: convert sr_matrix_history to values_history grids.
 * sr_matrix_history: [snapshots][n_total][n_total]
 * Returns: [snapshots][rows][cols] value grids
 */
export function srValuesHistoryFromMatrices(
  srMatrixHistory: number[][][][],
  rewards: number[][],
  maze: number[][],
): number[][][] {
  return srMatrixHistory.map((mat) => srValuesFromMatrix(mat, rewards, maze));
}
