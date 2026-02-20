/**
 * @file EigenControls — Eigenvector index slider and navigation buttons.
 *
 * ## Purpose
 * When the overlay mode is `eigen`, this component lets the user
 * browse through the computed eigenvectors of the SR matrix.
 *
 * ## Key behaviours
 * - **Auto-hides** (`return null`) unless `overlayMode === 'eigen'`
 *   AND `eigenResult` is non-null.
 * - Shows current eigenvector number (1-indexed) and the associated
 *   eigenvalue (λ) to 3 decimal places.
 * - A range slider and ◀ Prev / Next ▶ buttons let the user navigate.
 * - Prev is disabled at index 0; Next is disabled at the last index.
 *
 * ## Data flow
 * `useStore()` → overlayMode, eigenResult, eigenIndex
 * `setEigenIndex()` → store → MazeGrid + ColorLegend react
 *
 * ## Refactoring notes
 * - The eigenvalue display could include a tooltip explaining what
 *   eigenvalues closer to 1 represent (slower-decaying features).
 * - Navigation could wrap around instead of clamping.
 */
import { useStore } from '../store';

export function EigenControls() {
  const {
    overlayMode, eigenResult,
    eigenIndex, setEigenIndex,
  } = useStore();

  if (overlayMode !== 'eigen' || !eigenResult) return null;

  const n = eigenResult.eigenvalues.length;

  return (
    <div className="eigen-controls">
      <div className="eigen-header">
        <span className="eigen-title">Eigenvector {eigenIndex + 1}/{n}</span>
        <span className="eigen-value">
          λ = {eigenResult.eigenvalues[eigenIndex]?.toFixed(3)}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={n - 1}
        value={eigenIndex}
        onChange={(e) => setEigenIndex(Number(e.target.value))}
        className="eigen-slider"
      />
      <div className="eigen-nav">
        <button
          className="btn small"
          disabled={eigenIndex === 0}
          onClick={() => setEigenIndex(eigenIndex - 1)}
        >
          ◀ Prev
        </button>
        <button
          className="btn small"
          disabled={eigenIndex >= n - 1}
          onClick={() => setEigenIndex(eigenIndex + 1)}
        >
          Next ▶
        </button>
      </div>
    </div>
  );
}
