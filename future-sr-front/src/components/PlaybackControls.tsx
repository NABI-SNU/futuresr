/**
 * @file PlaybackControls — Timeline slider and play/pause for learning history.
 *
 * ## Purpose
 * Lets the user scrub through the TD or SR learning history
 * (values at each `log_every` checkpoint) and auto-play it as an
 * animation.
 *
 * ## Key behaviours
 * - **Auto-hides** (`return null`) when there is no playable history
 *   for the current overlay mode.
 * - Play button starts a `setInterval` (400 ms) that increments
 *   `historyIndex`, wrapping back to 0 at the end.
 * - The slider and play/pause/reset buttons share a single
 *   `historyIndex` in the store.
 * - Displays "iter {current}/{total}" based on `log_every`.
 * - Automatically stops playback when overlay mode changes or when
 *   `canPlay` becomes false (e.g. results are cleared).
 *
 * ## Data flow
 * `useStore()` → overlayMode, tdResult, srResult, srValuesHistory,
 *                historyIndex
 * `setHistoryIndex()` → store → MazeGrid + ColorLegend react
 *
 * ## Refactoring notes
 * - `startPlaying` reads `maxIndex` from closure which may be stale
 *   if results change mid-playback. Consider reading from the store
 *   inside the interval callback.
 * - The `useStore.getState()` call inside `setInterval` is a Zustand
 *   pattern to avoid stale closures; it works but is non-obvious.
 * - Play speed is hardcoded (400 ms). A speed control could be added.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '../store';

export function PlaybackControls() {
  const {
    overlayMode, tdResult, srResult, srValuesHistory,
    historyIndex, setHistoryIndex,
  } = useStore();

  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Determine max index based on current mode
  let maxIndex = 0;
  if (overlayMode === 'td' && tdResult) {
    maxIndex = tdResult.values_history.length - 1;
  } else if (overlayMode === 'sr' && srValuesHistory) {
    maxIndex = srValuesHistory.length - 1;
  }

  const canPlay =
    (overlayMode === 'td' && tdResult !== null && tdResult.values_history.length > 1) ||
    (overlayMode === 'sr' && srValuesHistory !== null && srValuesHistory.length > 1);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopPlaying = useCallback(() => {
    setPlaying(false);
    clearTimer();
  }, [clearTimer]);

  const startPlaying = useCallback(() => {
    if (!canPlay) return;
    setPlaying(true);
    timerRef.current = window.setInterval(() => {
      const current = useStore.getState().historyIndex;
      if (current >= maxIndex) {
        stopPlaying();
      } else {
        setHistoryIndex(current + 1);
      }
    }, 400);
  }, [canPlay, maxIndex, setHistoryIndex, stopPlaying]);

  // Cleanup timer on unmount
  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  // Stop playing when overlay mode changes or canPlay becomes false
  useEffect(() => {
    if (!canPlay) {
      clearTimer();
    }
  }, [canPlay, overlayMode, clearTimer]);

  if (!canPlay) return null;

  const activeResult = overlayMode === 'sr' ? srResult : tdResult;
  const logEvery = activeResult?.params.log_every ?? 50;
  const currentIter = historyIndex * logEvery;
  const totalIter = activeResult?.params.max_iter ?? 0;

  return (
    <div className="playback-controls">
      <button
        className="btn icon-btn"
        onClick={() => setHistoryIndex(0)}
        title="Reset"
      >
        ⏮
      </button>
      <button
        className="btn icon-btn"
        onClick={playing ? stopPlaying : startPlaying}
        title={playing ? 'Pause' : 'Play'}
      >
        {playing ? '⏸' : '▶'}
      </button>
      <input
        type="range"
        min={0}
        max={maxIndex}
        value={historyIndex}
        onChange={(e) => {
          stopPlaying();
          setHistoryIndex(Number(e.target.value));
        }}
        className="playback-slider"
      />
      <span className="playback-label">
        learning {currentIter}/{totalIter}
      </span>
    </div>
  );
}
