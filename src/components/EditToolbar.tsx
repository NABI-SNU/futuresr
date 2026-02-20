/**
 * @file EditToolbar — Wall / Reward / Start tool selector.
 *
 * ## Purpose
 * Always-visible toolbar that lets the user pick which editing tool
 * is active. Tapping a cell in `MazeGrid` applies the selected tool
 * via `store.toggleCell()`.
 *
 * ## Key behaviours
 * - Three tools: Wall (toggle free↔wall), Reward (set/clear reward),
 *   Start (move the agent start position).
 * - When `reward` tool is selected an additional numeric input appears
 *   so the user can specify the reward value (−10 … +10, step 0.5).
 * - The active tool is highlighted with the `.active` CSS class.
 *
 * ## Data flow
 * `useStore()` → editTool, rewardValue
 * `setEditTool()` / `setRewardValue()` → updates store
 *
 * ## Refactoring notes
 * - The `tools` array is static and could be defined outside the
 *   component to avoid re-creation on every render (minor).
 * - Keyboard shortcuts (W / R / S) could be added for desktop users.
 */
import { useStore } from '../store';
import type { EditTool } from '../store';

export function EditToolbar() {
  const { editTool, setEditTool, rewardValue, setRewardValue } = useStore();

  const tools: { id: EditTool; label: string; icon: string }[] = [
    { id: 'wall', label: 'Wall', icon: '🧱' },
    { id: 'reward', label: 'Reward', icon: '★' },
    { id: 'start', label: 'Start', icon: '▶' },
  ];

  return (
    <div className="edit-toolbar">
      <div className="tool-group">
        {tools.map((t) => (
          <button
            key={t.id}
            className={`tool-btn ${editTool === t.id ? 'active' : ''}`}
            onClick={() => setEditTool(t.id)}
          >
            <span className="tool-icon">{t.icon}</span>
            <span className="tool-label">{t.label}</span>
          </button>
        ))}
      </div>
      {editTool === 'reward' && (
        <div className="reward-value-control">
          <label className="field inline">
            <span className="field-label">Value</span>
            <input
              type="number"
              step={0.5}
              min={-10}
              max={10}
              value={rewardValue}
              onChange={(e) => setRewardValue(Number(e.target.value))}
              className="narrow-input"
            />
          </label>
        </div>
      )}
    </div>
  );
}
