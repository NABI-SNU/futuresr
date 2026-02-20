/**
 * @file MazeControls — Preset selector and maze generator panel.
 *
 * ## Purpose
 * Provides a tabbed UI ("Preset" / "Generate") for creating new mazes.
 * Lives inside the Settings `BottomSheet`.
 *
 * ## Key behaviours
 * - **Preset tab**: fetches preset list on mount via `getPresets()`.
 *   Shows a `<select>` for choosing a preset, an optional size input
 *   (only when `preset.configurable === true`), and a "Load Preset"
 *   button that calls `createPresetMaze()`.
 * - **Generate tab**: lets the user set size (2–30), barrier type
 *   (horizontal / diagonal / random / none), and number of rewards,
 *   then calls `generateMaze()`.
 * - Both tabs call `setMaze()` on success which resets all learning
 *   results and overlay data in the store.
 *
 * ## Data flow
 * `getPresets()` → API → `setPresets()`
 * `createPresetMaze()` / `generateMaze()` → API → `setMaze()`
 * Error / loading states are forwarded to the global store.
 *
 * ## Refactoring notes
 * - `selectedPreset` defaults to `'square'` which silently breaks if
 *   the backend ever removes that preset. Consider defaulting to the
 *   first element of the fetched list.
 * - `presetSize` uses a union type `number | ''` to represent "not
 *   set". A clearer approach would be `number | undefined`.
 * - Error handling duplicates the same `e instanceof Error` pattern
 *   used elsewhere — extract a shared `getErrorMessage()` helper.
 */
import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { getPresets, createPresetMaze, generateMaze } from '../api';

export function MazeControls() {
  const {
    presets, setPresets, setMaze, setLoading, setError,
  } = useStore();

  const [selectedPreset, setSelectedPreset] = useState('square');
  const [presetSize, setPresetSize] = useState<number | ''>('');
  const [genSize, setGenSize] = useState(10);
  const [barrierType, setBarrierType] = useState<'horizontal' | 'diagonal' | 'none' | 'random'>('horizontal');
  const [rewardNum, setRewardNum] = useState(1);
  const [tab, setTab] = useState<'preset' | 'generate'>('preset');

  useEffect(() => {
    getPresets()
      .then((r) => setPresets(r.presets))
      .catch((e) => setError(e.message));
  }, [setPresets, setError]);

  const currentPreset = presets.find((p) => p.name === selectedPreset);

  const handleLoadPreset = async () => {
    setLoading(true);
    setError(null);
    try {
      const size = presetSize !== '' ? presetSize : undefined;
      const res = await createPresetMaze({ name: selectedPreset, size });
      setMaze(res.maze, res.rewards, res.start);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load preset');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await generateMaze({
        size: genSize,
        barrier_type: barrierType,
        reward_num: rewardNum,
      });
      setMaze(res.maze, res.rewards, res.start);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to generate maze');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="maze-controls">
      <div className="tab-bar">
        <button
          className={`tab-btn ${tab === 'preset' ? 'active' : ''}`}
          onClick={() => setTab('preset')}
        >
          Preset
        </button>
        <button
          className={`tab-btn ${tab === 'generate' ? 'active' : ''}`}
          onClick={() => setTab('generate')}
        >
          Generate
        </button>
      </div>

      {tab === 'preset' ? (
        <div className="control-section">
          <label className="field">
            <span className="field-label">Preset</span>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
            >
              {presets.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {currentPreset?.description && (
            <p className="preset-desc">{currentPreset.description}</p>
          )}
          {currentPreset?.configurable && (
            <label className="field">
              <span className="field-label">
                Size {currentPreset.default_size ? `(default: ${currentPreset.default_size})` : ''}
              </span>
              <input
                type="number"
                min={2}
                max={30}
                placeholder={String(currentPreset.default_size ?? '')}
                value={presetSize}
                onChange={(e) =>
                  setPresetSize(e.target.value ? Number(e.target.value) : '')
                }
              />
            </label>
          )}
          <button className="btn primary" onClick={handleLoadPreset}>
            Load Preset
          </button>
        </div>
      ) : (
        <div className="control-section">
          <label className="field">
            <span className="field-label">Size</span>
            <input
              type="number"
              min={2}
              max={30}
              value={genSize}
              onChange={(e) => setGenSize(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span className="field-label">Barriers</span>
            <select
              value={barrierType}
              onChange={(e) =>
                setBarrierType(e.target.value as typeof barrierType)
              }
            >
              <option value="horizontal">Horizontal</option>
              <option value="diagonal">Diagonal</option>
              <option value="random">Random</option>
              <option value="none">None</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Rewards</span>
            <input
              type="number"
              min={0}
              max={20}
              value={rewardNum}
              onChange={(e) => setRewardNum(Number(e.target.value))}
            />
          </label>
          <button className="btn primary" onClick={handleGenerate}>
            Generate
          </button>
        </div>
      )}
    </div>
  );
}
