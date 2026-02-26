/**
 * @file ConvergenceKPI — Shows how many iterations were needed for value
 * convergence (90% of final values).
 *
 * ## Purpose
 * Replaces RolloutKPI. For both TD and SR tabs, displays the iteration
 * count at which the value function first reached 90% of its final values
 * across all free cells.
 *
 * ## Key behaviours
 * - **Auto-hides** when no learning results exist or in Eigen mode.
 * - **TD tab**: Shows convergence iteration from TD values_history.
 * - **SR tab**: Shows convergence iteration from SR values_history.
 *   When SR revalue is active for the current reward map, shows "0" (instant).
 *
 * ## Data flow
 * `useStore()` → tdResult, srResult, srValuesHistory, revalueValues,
 *                revalueRewards, rewards, maze, overlayMode
 * `findConvergenceIteration()` → iteration number
 */
import { useMemo } from 'react';
import { useStore } from '../store';
import { findConvergenceIteration } from '../utils/convergence';

export function ConvergenceKPI() {
  const overlayMode = useStore((s) => s.overlayMode);
  const tdResult = useStore((s) => s.tdResult);
  const srResult = useStore((s) => s.srResult);
  const srValuesHistory = useStore((s) => s.srValuesHistory);
  const revalueValues = useStore((s) => s.revalueValues);
  const revalueRewards = useStore((s) => s.revalueRewards);
  const rewards = useStore((s) => s.rewards);
  const maze = useStore((s) => s.maze);

  const convergenceIter = useMemo(() => {
    if (overlayMode === 'td') {
      if (!tdResult) return null;
      return findConvergenceIteration(
        tdResult.values_history,
        tdResult.final_values,
        maze,
        tdResult.params.log_every,
      );
    }

    if (overlayMode === 'sr') {
      // SR revalue (reward-only change): instant V = M·r, 0 iterations
      // Guard against stale revalue values after topology/start changes.
      const revalueActive = revalueValues !== null && revalueRewards === rewards;
      if (revalueActive) return 0;

      if (!srResult) return null;
      const history = srValuesHistory ?? srResult.values_history;
      return findConvergenceIteration(
        history,
        srResult.final_values,
        maze,
        srResult.params.log_every,
      );
    }

    // Eigen mode — no convergence to show
    return null;
  }, [overlayMode, tdResult, srResult, srValuesHistory, revalueValues, revalueRewards, rewards, maze]);

  if (convergenceIter === null) return null;

  const label = overlayMode === 'td' ? 'TD convergence' : 'SR convergence';

  return (
    <div className="convergence-kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{convergenceIter}</span>
      <span className="kpi-unit">iterations</span>
    </div>
  );
}
