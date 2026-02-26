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
 * - Touch handling uses refs (`wallPaintingRef`, `lastCellRef`,
 *   `touchedRef`) to support drag-painting without re-triggering the
 *   same cell twice and to prevent the `onClick` handler from firing
 *   after a touch event.
 * - **Wall paint-drag**: In wall mode, pressing a cell determines the
 *   paint direction (wall→free or free→wall). Dragging then applies
 *   that same direction to every cell the pointer passes through.
 *   Border cells, start markers, and reward markers are skipped.
 * - **Drag-and-drop**: Existing start (▶) and reward (★/✕) markers can
 *   be dragged to another free cell, but only when the matching
 *   editTool tab is active. Works with both mouse and touch.
 *
 * ## Data flow
 * `useStore()` → maze / rewards / start / overlay results
 * `getCellFromPoint()` → maps pixel coordinates to grid row/col
 * `toggleCell()` → dispatches to the store depending on active `editTool`
 * `moveStart()` / `moveReward()` → store actions for drag-and-drop
 *
 * ## Refactoring notes
 * - `getCellFromPoint` relies on `containerRef` bounding rect and
 *   uniform cell sizing; if cell gaps are added the math must change.
 * - The overlay selection logic duplicates what `ColorLegend` does —
 *   could be extracted into a shared hook (e.g. `useActiveOverlay`).
 * - Cell className assembly uses a filter(Boolean).join pattern.
 */
import { useCallback, useRef, useState } from 'react';
import { useStore } from '../store';
import { colorScale, gridMinMax } from '../utils/color';
import type { ColorScaleType } from '../utils/color';


/** Info about an active drag operation */
interface DragInfo {
  type: 'start' | 'reward';
  fromR: number;
  fromC: number;
}

export function MazeGrid() {
  const {
    maze, rewards, start, editTool,
    overlayMode, tdResult, srResult, eigenResult,
    historyIndex, eigenIndex, revalueValues, srValuesHistory,
    tdHistoryBounds, srHistoryBounds,
  } = useStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const toggleCell = useStore((s) => s.toggleCell);
  const moveStart = useStore((s) => s.moveStart);
  const moveReward = useStore((s) => s.moveReward);
  const paintWall = useStore((s) => s.paintWall);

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

  // Use history-wide bounds for stable TD/SR heatmap scales; per-frame for eigen
  let overlayBounds: { min: number; max: number } | null = null;
  if (overlayGrid) {
    if (overlayMode === 'td' && tdHistoryBounds) {
      overlayBounds = tdHistoryBounds;
    } else if (overlayMode === 'sr' && srHistoryBounds) {
      overlayBounds = srHistoryBounds;
    } else {
      overlayBounds = gridMinMax(overlayGrid, maze);
    }
  }

  // --- Drag-and-drop state ---
  const [dragInfo, setDragInfo] = useState<DragInfo | null>(null);
  const [dragOver, setDragOver] = useState<{ r: number; c: number } | null>(null);
  /** Whether the pointer actually moved after pressing down (distinguishes tap from drag) */
  const didMoveRef = useRef(false);

  // --- Wall paint-drag state ---
  /** Whether a wall paint stroke is in progress (mouse or touch) */
  const wallPaintingRef = useRef(false);
  /** Paint direction for the current stroke: true = set wall, false = set free */
  const wallPaintModeRef = useRef(false);

  // --- Touch handling ---
  const lastCellRef = useRef<string>('');
  const touchedRef = useRef(false);
  /** Stores the drag info during a touch sequence (ref to avoid stale closures) */
  const touchDragRef = useRef<DragInfo | null>(null);
  /** Stores a pending tap cell from onTouchStart (for non-draggable cells) */
  const pendingTapRef = useRef<{ r: number; c: number } | null>(null);
  /** Set in onMouseDown to suppress the subsequent onClick from double-toggling */
  const mouseHandledRef = useRef(false);

  // --- Shared helpers ---

  /** Map pixel coordinates to grid cell */
  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const cellW = rect.width / cols;
      const cellH = rect.height / rows;
      const c = Math.floor((clientX - rect.left) / cellW);
      const r = Math.floor((clientY - rect.top) / cellH);
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return { r, c };
    },
    [rows, cols],
  );

  /** Check if cell holds a draggable marker matching the active editTool */
  const getDraggable = useCallback(
    (r: number, c: number): DragInfo | null => {
      if (editTool === 'start' && start[0] === r && start[1] === c) {
        return { type: 'start', fromR: r, fromC: c };
      }
      if (editTool === 'reward') {
        const rv = rewards[r]?.[c] ?? 0;
        if (rv !== 0) {
          return { type: 'reward', fromR: r, fromC: c };
        }
      }
      return null;
    },
    [editTool, start, rewards],
  );

  /** Execute the drop: move the marker to the target cell */
  const executeDrop = useCallback(
    (drag: DragInfo, toR: number, toC: number) => {
      if (drag.fromR === toR && drag.fromC === toC) return; // dropped on self
      if (maze[toR]?.[toC] !== 1) return; // target must be free
      if (drag.type === 'start') {
        moveStart(toR, toC);
      } else {
        moveReward(drag.fromR, drag.fromC, toR, toC);
      }
    },
    [maze, moveStart, moveReward],
  );

  // ========== Mouse handlers (desktop) ==========

  const onMouseDown = useCallback(
    (r: number, c: number, e: React.MouseEvent) => {
      if (touchedRef.current) return; // suppress synthetic mouse events after touch
      e.preventDefault();

      if (editTool === 'wall') {
        // Start wall paint stroke: first cell determines direction
        const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const hasStart = start[0] === r && start[1] === c;
        const hasReward = (rewards[r]?.[c] ?? 0) !== 0;
        if (isBorder || hasStart || hasReward) return; // skip protected cells
        const isWall = maze[r][c] === 0;
        wallPaintModeRef.current = !isWall; // free→wall, wall→free
        wallPaintingRef.current = true;
        mouseHandledRef.current = true;
        lastCellRef.current = `${r},${c}`;
        paintWall(r, c, wallPaintModeRef.current);
        return;
      }

      const draggable = getDraggable(r, c);
      if (draggable) {
        didMoveRef.current = false;
        mouseHandledRef.current = true;
        setDragInfo(draggable);
        setDragOver(null);
      }
    },
    [editTool, maze, rows, cols, start, rewards, paintWall, getDraggable],
  );

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      // Wall paint-drag
      if (wallPaintingRef.current) {
        const cell = getCellFromPoint(e.clientX, e.clientY);
        if (cell) {
          const key = `${cell.r},${cell.c}`;
          if (key !== lastCellRef.current) {
            lastCellRef.current = key;
            paintWall(cell.r, cell.c, wallPaintModeRef.current);
          }
        }
        return;
      }

      // Reward/start drag
      if (!dragInfo) return;
      didMoveRef.current = true;
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (cell && (cell.r !== dragOver?.r || cell.c !== dragOver?.c)) {
        setDragOver(cell);
      }
    },
    [dragInfo, dragOver, getCellFromPoint, paintWall],
  );

  const onMouseUp = useCallback(
    (e: React.MouseEvent) => {
      // End wall painting
      if (wallPaintingRef.current) {
        wallPaintingRef.current = false;
        lastCellRef.current = '';
        return;
      }

      // End reward/start drag
      if (!dragInfo) return;
      if (didMoveRef.current) {
        const cell = getCellFromPoint(e.clientX, e.clientY);
        if (cell) {
          executeDrop(dragInfo, cell.r, cell.c);
        }
      } else {
        // No movement — treat as click on the marker (e.g. remove reward)
        toggleCell(dragInfo.fromR, dragInfo.fromC);
      }
      setDragInfo(null);
      setDragOver(null);
    },
    [dragInfo, getCellFromPoint, executeDrop, toggleCell],
  );

  const onMouseLeave = useCallback(() => {
    if (wallPaintingRef.current) {
      wallPaintingRef.current = false;
      lastCellRef.current = '';
    }
    if (dragInfo) {
      setDragInfo(null);
      setDragOver(null);
    }
  }, [dragInfo]);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (touchedRef.current) return;
      // mouseDown→mouseUp already handled this interaction — suppress the click
      if (mouseHandledRef.current) {
        mouseHandledRef.current = false;
        return;
      }
      // Wall tool uses mouseDown paint — don't also fire click
      if (editTool === 'wall') return;
      toggleCell(r, c);
    },
    [editTool, toggleCell],
  );

  // ========== Touch handlers (mobile) ==========

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      touchedRef.current = true;
      const cell = getCellFromPoint(
        e.touches[0].clientX,
        e.touches[0].clientY,
      );
      if (!cell) return;

      if (editTool === 'wall') {
        // Wall paint stroke via touch
        const isBorder = cell.r === 0 || cell.r === rows - 1 || cell.c === 0 || cell.c === cols - 1;
        const hasStart = start[0] === cell.r && start[1] === cell.c;
        const hasReward = (rewards[cell.r]?.[cell.c] ?? 0) !== 0;
        if (isBorder || hasStart || hasReward) return;
        const isWall = maze[cell.r][cell.c] === 0;
        wallPaintModeRef.current = !isWall;
        wallPaintingRef.current = true;
        lastCellRef.current = `${cell.r},${cell.c}`;
        paintWall(cell.r, cell.c, wallPaintModeRef.current);
        return;
      }

      const draggable = getDraggable(cell.r, cell.c);
      if (draggable) {
        // Start a potential drag
        touchDragRef.current = draggable;
        pendingTapRef.current = null;
        didMoveRef.current = false;
        setDragInfo(draggable);
        setDragOver(null);
      } else {
        // Store pending tap — only fire toggleCell in onTouchEnd
        touchDragRef.current = null;
        pendingTapRef.current = cell;
      }
    },
    [editTool, maze, rows, cols, start, rewards, getCellFromPoint, getDraggable, paintWall],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      const cell = getCellFromPoint(
        e.touches[0].clientX,
        e.touches[0].clientY,
      );

      // Wall paint stroke
      if (wallPaintingRef.current) {
        if (cell) {
          const key = `${cell.r},${cell.c}`;
          if (key !== lastCellRef.current) {
            lastCellRef.current = key;
            paintWall(cell.r, cell.c, wallPaintModeRef.current);
          }
        }
        return;
      }

      if (touchDragRef.current) {
        // Drag mode
        didMoveRef.current = true;
        if (cell && (cell.r !== dragOver?.r || cell.c !== dragOver?.c)) {
          setDragOver(cell);
        }
        return;
      }
    },
    [getCellFromPoint, paintWall, dragOver],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      // End wall paint stroke
      if (wallPaintingRef.current) {
        wallPaintingRef.current = false;
        lastCellRef.current = '';
        return;
      }

      if (touchDragRef.current) {
        const drag = touchDragRef.current;
        if (didMoveRef.current) {
          // Use changedTouches for the final position
          const touch = e.changedTouches[0];
          if (touch) {
            const cell = getCellFromPoint(touch.clientX, touch.clientY);
            if (cell) {
              executeDrop(drag, cell.r, cell.c);
            }
          }
        } else {
          // It was a tap on a draggable — run normal toggleCell
          toggleCell(drag.fromR, drag.fromC);
        }
        touchDragRef.current = null;
        setDragInfo(null);
        setDragOver(null);
        return;
      }

      // Pending tap on a non-draggable cell (e.g. placing reward on free cell)
      if (pendingTapRef.current) {
        const { r, c } = pendingTapRef.current;
        pendingTapRef.current = null;
        toggleCell(r, c);
      }
    },
    [getCellFromPoint, executeDrop, toggleCell],
  );

  return (
    <div
      ref={containerRef}
      className={`maze-grid${dragInfo ? ' dragging' : ''}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        width: `min(calc(100vw - 24px), calc(55dvh * ${cols} / ${rows}))`,
        aspectRatio: `${cols} / ${rows}`,
        gap: 0,
        touchAction: 'none',
        userSelect: 'none',
        '--maze-rows': rows,
        '--maze-cols': cols,
      } as React.CSSProperties}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
    >
      {maze.map((row, r) =>
        row.map((cell, c) => {
          const isWall = cell === 0;
          const isStart = start[0] === r && start[1] === c;
          const reward = rewards[r]?.[c] ?? 0;

          // Is this cell the source of an active drag?
          const isDragSource =
            dragInfo !== null &&
            dragInfo.fromR === r &&
            dragInfo.fromC === c;

          // Is this cell the current drop target?
          const isDragOver =
            dragOver !== null &&
            dragOver.r === r &&
            dragOver.c === c &&
            !isWall;

          let bg = isWall ? 'var(--wall)' : 'var(--free)';

          if (!isWall && overlayGrid && overlayBounds) {
            bg = colorScale(
              overlayGrid[r][c],
              overlayBounds.min,
              overlayBounds.max,
              scale,
            );
          }

          // Is this cell draggable with the current editTool?
          const isDraggable =
            (editTool === 'start' && isStart) ||
            (editTool === 'reward' && reward !== 0);

          const cellClasses = [
            'maze-cell',
            isWall && 'wall',
            isStart && 'start',
            reward > 0 && 'reward-pos',
            reward < 0 && 'reward-neg',
            isDraggable && 'draggable',
            isDragSource && 'drag-source',
            isDragOver && 'drag-over',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={`${r}-${c}`}
              className={cellClasses}
              style={{ backgroundColor: bg }}
              onClick={() => handleCellClick(r, c)}
              onMouseDown={(e) => onMouseDown(r, c, e)}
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
