/**
 * @file Global Zustand store — single flat store holding all app state and actions.
 *
 * ## State groups
 * - **Maze data**: `maze`, `rewards`, `start`, `presets`
 * - **Edit mode**: `editTool`, `rewardValue`
 * - **Learning params**: `params` (alpha, gamma, max_iter, log_every, seed)
 * - **API results**: `tdResult`, `srResult`, `eigenResult`, `srValuesHistory`
 * - **SR revalue**: `revalueValues`, `revalueRewards` (instant re-evaluation with new rewards)
 * - **Overlay / playback**: `overlayMode`, `historyIndex`, `eigenIndex`
 * - **UI flags**: `loading`, `error`, `bottomSheetOpen`, `settingsOpen`
 *
 * ## Key actions
 * - `toggleCell(r, c)` — dispatches wall/reward/start edits based on `editTool`.
 *   Border guard blocks wall toggling on edge cells only; reward/start use the
 *   `maze[r][c] !== 1` check instead.
 * - `runAll()` — fires TD + SR + Eigen API calls in parallel (`Promise.all`),
 *   then derives `srValuesHistory` from the returned SR matrix snapshots.
 * - `setMaze()` — replaces maze/rewards/start and clears all cached results.
 *
 * ## Refactoring notes
 * - The store is intentionally flat (no slices) — if it grows, consider splitting
 *   into domain slices (maze, learning, overlay, ui) via Zustand's `combine` or
 *   separate stores.
 * - `toggleCell` mixes business rules (border guard, tool dispatch) with state
 *   mutation — could be extracted into a pure function for testability.
 * - `runAll` handles API orchestration + derived state; a middleware or thunk
 *   pattern could separate concerns.
 */
import { create } from 'zustand';
import { runTDLearning, runSRLearning, computeEigen } from '../api';
import type {
  MazePreset,
  TDLearningResponse,
  SRLearningResponse,
  EigenResponse,
} from '../api/types';
import { srValuesHistoryFromMatrices } from '../utils/sr';

// === View Modes ===
/** Overlay visualization mode: TD values, SR values, or eigenvector heatmap */
export type OverlayMode = 'td' | 'sr' | 'eigen';
/** Active editing tool in the toolbar */
export type EditTool = 'wall' | 'reward' | 'start';

export interface AppState {
  // Maze
  /** 2D grid: 0 = wall, 1 = free cell */
  maze: number[][];
  /** 2D grid (same shape as maze): float reward values per cell */
  rewards: number[][];
  /** Agent start position [row, col] — must be a free cell */
  start: [number, number];
  /** Available maze presets fetched from the API */
  presets: MazePreset[];

  // Edit
  /** Currently selected editing tool (wall / reward / start) */
  editTool: EditTool;
  /** Reward magnitude to place when editTool === 'reward' */
  rewardValue: number;

  // Learning params
  /** Hyperparameters sent to both TD and SR learning endpoints */
  params: {
    alpha: number;   // learning rate (0, 1]
    gamma: number;   // discount factor [0, 1)
    max_iter: number; // total learning iterations
    log_every: number; // snapshot interval
    seed: number | null; // RNG seed (null = random)
  };

  // Results — null when no computation has been run yet
  tdResult: TDLearningResponse | null;
  srResult: SRLearningResponse | null;
  eigenResult: EigenResponse | null;
  /** Derived: V = M·r for each SR snapshot. Computed client-side from srResult. */
  srValuesHistory: number[][][] | null;

  // SR Revalue — populated by the /api/learn/sr/revalue endpoint
  /** Revalued value grid (V = M·r_new) without re-learning */
  revalueValues: number[][] | null;
  /** The reward map used for the most recent revalue computation */
  revalueRewards: number[][] | null;

  // Overlay
  overlayMode: OverlayMode;
  /** Current snapshot index for TD/SR history playback */
  historyIndex: number;
  /** Index of the eigenvector currently being displayed */
  eigenIndex: number;

  // UI
  loading: boolean;
  error: string | null;
  bottomSheetOpen: boolean;
  settingsOpen: boolean;

  // Actions — see file-level JSDoc for behavioral notes
  /** Replace the entire maze, rewards, and start; clears all cached results */
  setMaze: (maze: number[][], rewards: number[][], start: [number, number]) => void;
  setPresets: (presets: MazePreset[]) => void;
  setEditTool: (tool: EditTool) => void;
  setRewardValue: (v: number) => void;
  /** Edit a cell based on the active editTool — see file-level JSDoc */
  toggleCell: (r: number, c: number) => void;
  setParams: (p: Partial<AppState['params']>) => void;
  setTDResult: (r: TDLearningResponse | null) => void;
  setSRResult: (r: SRLearningResponse | null) => void;
  setEigenResult: (r: EigenResponse | null) => void;
  setSRValuesHistory: (v: number[][][] | null) => void;
  setRevalueValues: (v: number[][] | null) => void;
  setRevalueRewards: (r: number[][] | null) => void;
  setOverlayMode: (m: OverlayMode) => void;
  setHistoryIndex: (i: number) => void;
  setEigenIndex: (i: number) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  setBottomSheetOpen: (v: boolean) => void;
  setSettingsOpen: (v: boolean) => void;
  /** Reset all learning results and derived data to null */
  clearResults: () => void;
  /** Run TD + SR + Eigen in parallel; derive srValuesHistory from SR result */
  runAll: () => Promise<void>;
  /** True if any of tdResult/srResult/eigenResult is non-null */
  hasResults: () => boolean;
}

/** 5x5 default maze: wall border with a ring of free cells and a center wall */
const DEFAULT_MAZE: number[][] = [
  [0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0],
  [0, 1, 0, 1, 0],
  [0, 1, 1, 1, 0],
  [0, 0, 0, 0, 0],
];

const DEFAULT_REWARDS: number[][] = DEFAULT_MAZE.map(row => row.map(() => 0));

export const useStore = create<AppState>((set, get) => ({
  maze: DEFAULT_MAZE,
  rewards: DEFAULT_REWARDS,
  start: [1, 1],
  presets: [],

  editTool: 'wall',
  rewardValue: 1.0,

  params: {
    alpha: 0.1,
    gamma: 0.9,
    max_iter: 500,
    log_every: 50,
    seed: null,
  },

  tdResult: null,
  srResult: null,
  eigenResult: null,
  srValuesHistory: null,

  revalueValues: null,
  revalueRewards: null,

  overlayMode: 'td',
  historyIndex: 0,
  eigenIndex: 0,

  loading: false,
  error: null,
  bottomSheetOpen: false,
  settingsOpen: false,

  setMaze: (maze, rewards, start) => {
    // Enforce wall border — some presets may return mazes without border walls
    const rows = maze.length;
    const cols = maze[0]?.length ?? 0;
    const enforcedMaze = maze.map((row, r) =>
      row.map((cell, c) => {
        if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return 0;
        return cell;
      }),
    );
    // Clear rewards on cells that became walls due to border enforcement
    const enforcedRewards = rewards.map((row, r) =>
      row.map((val, c) => {
        if (enforcedMaze[r][c] === 0) return 0;
        return val;
      }),
    );
    // If start position landed on a wall after enforcement, find the first free cell
    let enforcedStart = start;
    if (enforcedMaze[start[0]]?.[start[1]] !== 1) {
      outer: for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (enforcedMaze[r][c] === 1) {
            enforcedStart = [r, c];
            break outer;
          }
        }
      }
    }
    set({ maze: enforcedMaze, rewards: enforcedRewards, start: enforcedStart, tdResult: null, srResult: null, eigenResult: null, srValuesHistory: null, revalueValues: null, revalueRewards: null, historyIndex: 0, eigenIndex: 0 });
  },

  setPresets: (presets) => set({ presets }),
  setEditTool: (editTool) => set({ editTool }),
  setRewardValue: (rewardValue) => set({ rewardValue }),

  toggleCell: (r, c) => {
    const { maze, rewards, editTool, rewardValue } = get();
    const rows = maze.length;
    const cols = maze[0].length;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;

    // Don't allow toggling border walls (but reward/start on border free cells is fine)
    const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;

    if (editTool === 'wall') {
      if (isBorder) return;
      const newMaze = maze.map(row => [...row]);
      const newRewards = rewards.map(row => [...row]);
      newMaze[r][c] = maze[r][c] === 1 ? 0 : 1;
      // Clear reward if turning into wall
      if (newMaze[r][c] === 0) newRewards[r][c] = 0;
      set({ maze: newMaze, rewards: newRewards });
    } else if (editTool === 'reward') {
      if (maze[r][c] !== 1) return; // can't place reward on wall
      const newRewards = rewards.map(row => [...row]);
      // Toggle: if already has this reward value, clear it
      newRewards[r][c] = rewards[r][c] === rewardValue ? 0 : rewardValue;
      set({ rewards: newRewards });
    } else if (editTool === 'start') {
      if (maze[r][c] !== 1) return;
      set({ start: [r, c] });
    }
  },

  setParams: (p) => set((s) => ({ params: { ...s.params, ...p } })),
  setTDResult: (tdResult) => set({ tdResult, historyIndex: 0 }),
  setSRResult: (srResult) => set({ srResult, srValuesHistory: null, historyIndex: 0 }),
  setEigenResult: (eigenResult) => set({ eigenResult, eigenIndex: 0 }),
  setSRValuesHistory: (srValuesHistory) => set({ srValuesHistory }),
  setRevalueValues: (revalueValues) => set({ revalueValues }),
  setRevalueRewards: (revalueRewards) => set({ revalueRewards }),
  setOverlayMode: (overlayMode) => set({ overlayMode, historyIndex: 0 }),
  setHistoryIndex: (historyIndex) => set({ historyIndex }),
  setEigenIndex: (eigenIndex) => set({ eigenIndex }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setBottomSheetOpen: (bottomSheetOpen) => set({ bottomSheetOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  clearResults: () =>
    set({ tdResult: null, srResult: null, eigenResult: null, srValuesHistory: null, revalueValues: null, revalueRewards: null, historyIndex: 0, eigenIndex: 0 }),
  runAll: async () => {
    const { maze, rewards, start, params } = get();
    set({ loading: true, error: null });
    try {
      const [td, sr, eigen] = await Promise.all([
        runTDLearning({ maze, rewards, start, ...params }),
        runSRLearning({ maze, rewards, start, ...params }),
        computeEigen({ maze, gamma: params.gamma }),
      ]);
      const srValuesHistory = srValuesHistoryFromMatrices(sr.sr_matrix_history, rewards, maze);
      set({
        tdResult: td,
        srResult: sr,
        eigenResult: eigen,
        srValuesHistory,
        historyIndex: 0,
        eigenIndex: 0,
      });
    } catch (e: unknown) {
      set({ error: e instanceof Error ? e.message : 'Learning failed' });
    } finally {
      set({ loading: false });
    }
  },
  hasResults: () => {
    const { tdResult, srResult, eigenResult } = get();
    return tdResult !== null || srResult !== null || eigenResult !== null;
  },
}));
