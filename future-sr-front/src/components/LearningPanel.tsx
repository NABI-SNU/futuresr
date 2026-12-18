/**
 * @file LearningPanel — Learning hyperparameter inputs and Learn button.
 *
 * ## Purpose
 * Exposes four hyperparameters (α, γ, iterations, log_every) and a
 * single "Learn" button that triggers `store.runAll()`. Lives inside
 * the Settings `BottomSheet`.
 *
 * ## Key behaviours
 * - `runAll()` runs TD learning + SR learning + eigen-decomposition
 *   in one API call. The user never runs them individually.
 * - The Learn button is disabled while `loading` is true.
 * - Parameter changes are immediately reflected in the store via
 *   `setParams()` (partial update).
 *
 * ## Data flow
 * `useStore()` → params (alpha, gamma, max_iter, log_every), loading
 * `setParams()` → merges partial update into store
 * `runAll()` → API → populates tdResult, srResult, eigenResult
 *
 * ## Refactoring notes
 * - Input validation is minimal (relies on HTML `min`/`max`/`step`
 *   attributes). Adding programmatic validation would prevent edge
 *   cases (e.g. user typing 0 for iterations).
 * - The panel could show a progress indicator or iteration count
 *   while learning is in progress (backend doesn't stream yet).
 */
import { useStore } from '../store';

export function LearningPanel() {
  const { params, setParams, runAll, loading } = useStore();

  return (
    <div className="learning-panel">
      <h3 className="panel-title">Learning Parameters</h3>

      <div className="params-grid">
        <label className="field">
          <span className="field-label">α (learning rate)</span>
          <input
            type="number"
            min={0.01}
            max={1}
            step={0.01}
            value={params.alpha}
            onChange={(e) => setParams({ alpha: Number(e.target.value) })}
          />
        </label>
        <label className="field">
          <span className="field-label">γ (discount)</span>
          <input
            type="number"
            min={0}
            max={0.99}
            step={0.01}
            value={params.gamma}
            onChange={(e) => setParams({ gamma: Number(e.target.value) })}
          />
        </label>
        <label className="field">
          <span className="field-label">Iterations</span>
          <input
            type="number"
            min={1}
            max={5000}
            step={50}
            value={params.max_iter}
            onChange={(e) => setParams({ max_iter: Number(e.target.value) })}
          />
        </label>
        <label className="field">
          <span className="field-label">Log every</span>
          <input
            type="number"
            min={1}
            max={1000}
            step={10}
            value={params.log_every}
            onChange={(e) => setParams({ log_every: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="action-buttons">
        <button className="btn primary" onClick={runAll} disabled={loading}>
          Learn
        </button>
      </div>
    </div>
  );
}
