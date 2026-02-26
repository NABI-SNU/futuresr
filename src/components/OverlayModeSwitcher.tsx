/**
 * @file OverlayModeSwitcher — TD / SR / Eigen pill-button switcher.
 *
 * ## Purpose
 * Lets the user pick which overlay is displayed on the maze grid.
 * Buttons are disabled when their corresponding result is `null`
 * (i.e. not yet computed).
 *
 * ## Key behaviours
 * - Three modes: `td`, `sr`, `eigen` (type `OverlayMode`).
 * - Active mode is highlighted via `.active` CSS class.
 * - Disabled buttons are styled with reduced opacity and are not
 *   clickable until the user runs learning (which populates the
 *   result objects).
 *
 * ## Data flow
 * `useStore()` → overlayMode, tdResult, srResult, eigenResult
 * `setOverlayMode()` → updates store → MazeGrid + ColorLegend react
 *
 * ## Refactoring notes
 * - The `modes` array is static and could live outside the component.
 * - If more overlay types are added, consider a generic registry
 *   pattern rather than a hardcoded array.
 */
import { useStore } from '../store';
import type { OverlayMode } from '../store';

export function OverlayModeSwitcher() {
  const {
    overlayMode, setOverlayMode,
    tdResult, srResult, eigenResult,
  } = useStore();

  const modes: { id: OverlayMode; label: string; available: boolean }[] = [
    { id: 'td', label: 'TD', available: tdResult !== null },
    { id: 'sr', label: 'SR', available: srResult !== null },
    { id: 'eigen', label: 'Eigen', available: eigenResult !== null },
  ];

  const modeDescriptions: Record<OverlayMode, string> = {
    td: 'Learning: V(s) propagation',
    sr: 'Learning: M(s,s\') · Revalue: V = M·r (instant)',
    eigen: 'SR eigenvector decomposition',
  };

  return (
    <div className="overlay-switcher">
      <div className="overlay-pills">
        {modes.map((m) => (
          <button
            key={m.id}
            className={`overlay-btn ${overlayMode === m.id ? 'active' : ''}`}
            disabled={!m.available}
            onClick={() => setOverlayMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <span className="overlay-desc">{modeDescriptions[overlayMode]}</span>
    </div>
  );
}
