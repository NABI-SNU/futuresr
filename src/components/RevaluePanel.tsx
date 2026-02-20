/**
 * @file RevaluePanel — SR reward-decoupling demo with mini reward grid.
 *
 * ## Purpose
 * Demonstrates the key advantage of SR: changing the reward function
 * produces new state values **instantly** via matrix multiplication
 * (`M · r_new`) — no re-learning required.
 *
 * ## Key behaviours
 * - **Auto-hides** unless `overlayMode === 'sr'` AND `srResult` exists.
 * - Displays a miniature copy of the maze where tapping a free cell
 *   cycles its reward: 0 → +1 → −1 → 0.
 * - "Revalue" button sends the modified rewards + the stored SR matrix
 *   to the API (`/sr/revalue`) and receives new values.
 * - "Reset" clears local reward edits and removes the revalue overlay.
 * - Lives inside the Settings `BottomSheet`.
 *
 * ## Data flow
 * `localRewards` (component state) → editable reward grid
 * `revalueSR()` → API → `setRevalueValues()` → store → MazeGrid overlay
 * `handleReset()` → clears localRewards + revalueValues + revalueRewards
 *
 * ## Refactoring notes
 * - The mini grid rendering logic duplicates parts of `MazeGrid`.
 *   A shared `<CellGrid>` primitive could reduce duplication.
 * - `localRewards` is initialised lazily from `rewards` via the
 *   `activeRewards` fallback. Consider using `useEffect` to sync
 *   when `rewards` changes externally (e.g. user edits the main maze).
 * - Reward cycling could show a small toast or haptic feedback on
 *   mobile for better UX.
 */
import { useState } from 'react';
import { useStore } from '../store';
import { revalueSR } from '../api';

export function RevaluePanel() {
  const {
    overlayMode, srResult, maze, rewards,
    setRevalueValues, setRevalueRewards,
    setLoading, setError,
  } = useStore();

  const [localRewards, setLocalRewards] = useState<number[][] | null>(null);

  if (overlayMode !== 'sr' || !srResult) return null;

  const rows = maze.length;
  const cols = maze[0].length;

  // Initialize local rewards from current rewards
  const activeRewards = localRewards ?? rewards;

  const handleCellClick = (r: number, c: number) => {
    if (maze[r][c] !== 1) return;
    const next = activeRewards.map((row) => [...row]);
    // Cycle: 0 → 1 → -1 → 0
    const v = next[r][c];
    if (v === 0) next[r][c] = 1;
    else if (v > 0) next[r][c] = -1;
    else next[r][c] = 0;
    setLocalRewards(next);
  };

  const handleRevalue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await revalueSR({
        sr_matrix: srResult.final_sr_matrix,
        maze_shape: [rows, cols],
        rewards: activeRewards,
      });
      setRevalueValues(res.values);
      setRevalueRewards(activeRewards);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Revalue failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setLocalRewards(null);
    setRevalueValues(null);
    setRevalueRewards(null);
  };

  return (
    <div className="revalue-panel">
      <h3 className="panel-title">SR Revalue (Reward Decoupling)</h3>
      <p className="help-text">
        Tap cells below to change rewards, then revalue to see instant value changes without re-learning.
      </p>

      <div
        className="revalue-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          aspectRatio: `${cols} / ${rows}`,
        }}
      >
        {maze.map((row, r) =>
          row.map((cell, c) => {
            const rv = activeRewards[r]?.[c] ?? 0;
            return (
              <div
                key={`rv-${r}-${c}`}
                className={`revalue-cell ${cell === 0 ? 'wall' : ''}`}
                onClick={() => handleCellClick(r, c)}
                style={{
                  backgroundColor:
                    cell === 0
                      ? 'var(--wall)'
                      : rv > 0
                        ? '#22c55e'
                        : rv < 0
                          ? '#ef4444'
                          : 'var(--free)',
                }}
              >
                {rv !== 0 && cell === 1 && (
                  <span className="rv-label">{rv > 0 ? '+' : ''}{rv}</span>
                )}
              </div>
            );
          }),
        )}
      </div>

      <div className="action-buttons">
        <button className="btn primary" onClick={handleRevalue}>
          Revalue
        </button>
        <button className="btn secondary" onClick={handleReset}>
          Reset
        </button>
      </div>
    </div>
  );
}
