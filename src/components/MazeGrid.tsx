/**
 * @file MazeGrid — The main maze renderer and primary interaction surface.
 *
 * ## Purpose
 * Renders the maze as a CSS grid where each cell is a coloured `<div>`.
 * Handles both click and **touch-drag painting** so mobile users can
 * paint walls / rewards / start by swiping across cells.
 *
 * ## Key behaviours
 * - Determines which overlay data to show (TD / SR / Eigen) based on
 *   `overlayMode` and the corresponding result in the store.
 * - SR overlay respects `srValuesHistory` (playback) → `revalueValues`
 *   (instant revalue) → `srResult.final_values` (fallback).
 * - Eigenvector overlay uses a diverging colour scale (`diverging`)
 *   while TD/SR use `viridis`.
 * - Touch handling uses three refs (`paintingRef`, `lastCellRef`,
 *   `touchedRef`) to support drag-painting without re-triggering the
 *   same cell twice and to prevent the `onClick` handler from firing
 *   after a touch event.
 *
 * ## Data flow
 * `useStore()` → maze / rewards / start / overlay results
 * `getCellFromTouch()` → maps touch coordinates to grid row/col
 * `toggleCell()` → dispatches to the store depending on active `editTool`
 *
 * ## Refactoring notes
 * - `getCellFromTouch` relies on `containerRef` bounding rect and
 *   uniform cell sizing; if cell gaps are added the math must change.
 * - The overlay selection logic duplicates what `ColorLegend` does —
 *   could be extracted into a shared hook (e.g. `useActiveOverlay`).
 * - Cell className assembly is a long ternary chain; consider a
 *   `classNames` helper or `clsx`.
 */
import { useCallback, useRef } from 'react';
import { useStore } from '../store';
import { colorScale, gridMinMax } from '../utils/color';
import type { ColorScaleType } from '../utils/color';

export function MazeGrid() {
  const {
    maze, rewards, start,
    overlayMode, tdResult, srResult, eigenResult,
    historyIndex, eigenIndex, revalueValues, srValuesHistory,
  } = useStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const toggleCell = useStore((s) => s.toggleCell);

  const rows = maze.length;
  const cols = maze[0]?.length ?? 0;

  // Determine overlay data
  let overlayGrid: number[][] | null = null;
  let scale: ColorScaleType = 'viridis';

  if (overlayMode === 'td' && tdResult) {
    overlayGrid = tdResult.values_history[historyIndex] ?? tdResult.final_values;
  } else if (overlayMode === 'sr' && srResult) {
    if (srValuesHistory && srValuesHistory.length > 0) {
      overlayGrid = srValuesHistory[historyIndex] ?? srResult.final_values;
    } else {
      overlayGrid = revalueValues ?? srResult.final_values;
    }
  } else if (overlayMode === 'eigen' && eigenResult) {
    overlayGrid = eigenResult.eigenvectors_on_maze[eigenIndex] ?? null;
    scale = 'diverging';
  }

  const overlayBounds = overlayGrid ? gridMinMax(overlayGrid, maze) : null;

  // Touch handling for drag-painting
  const paintingRef = useRef(false);
  const lastCellRef = useRef<string>('');
  const touchedRef = useRef(false);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (touchedRef.current) return;
      toggleCell(r, c);
    },
    [toggleCell],
  );

  const getCellFromTouch = useCallback(
    (e: React.TouchEvent) => {
      const touch = e.touches[0];
      if (!touch || !containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const cellW = rect.width / cols;
      const cellH = rect.height / rows;
      const c = Math.floor((touch.clientX - rect.left) / cellW);
      const r = Math.floor((touch.clientY - rect.top) / cellH);
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return { r, c };
    },
    [rows, cols],
  );

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      touchedRef.current = true;
      paintingRef.current = true;
      const cell = getCellFromTouch(e);
      if (cell) {
        const key = `${cell.r},${cell.c}`;
        lastCellRef.current = key;
        toggleCell(cell.r, cell.c);
      }
    },
    [getCellFromTouch, toggleCell],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      if (!paintingRef.current) return;
      const cell = getCellFromTouch(e);
      if (cell) {
        const key = `${cell.r},${cell.c}`;
        if (key !== lastCellRef.current) {
          lastCellRef.current = key;
          toggleCell(cell.r, cell.c);
        }
      }
    },
    [getCellFromTouch, toggleCell],
  );

  const onTouchEnd = useCallback(() => {
    paintingRef.current = false;
    lastCellRef.current = '';
  }, []);

  return (
    <div
      ref={containerRef}
      className="maze-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        width: `min(calc(100vw - 24px), calc(55dvh * ${cols} / ${rows}))`,
        aspectRatio: `${cols} / ${rows}`,
        gap: 0,
        touchAction: 'none',
        userSelect: 'none',
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {maze.map((row, r) =>
        row.map((cell, c) => {
          const isWall = cell === 0;
          const isStart = start[0] === r && start[1] === c;
          const reward = rewards[r]?.[c] ?? 0;

          let bg = isWall ? 'var(--wall)' : 'var(--free)';

          if (!isWall && overlayGrid && overlayBounds) {
            bg = colorScale(
              overlayGrid[r][c],
              overlayBounds.min,
              overlayBounds.max,
              scale,
            );
          }

          return (
            <div
              key={`${r}-${c}`}
              className={`maze-cell${isWall ? ' wall' : ''}${isStart ? ' start' : ''}${reward > 0 ? ' reward-pos' : ''}${reward < 0 ? ' reward-neg' : ''}`}
              style={{ backgroundColor: bg }}
              onClick={() => handleCellClick(r, c)}
            >
              {isStart && (
                <span className="cell-icon">▶</span>
              )}
              {reward > 0 && (
                <span className="cell-icon reward-icon">★</span>
              )}
              {reward < 0 && (
                <span className="cell-icon penalty-icon">✕</span>
              )}
            </div>
          );
        }),
      )}
    </div>
  );
}
