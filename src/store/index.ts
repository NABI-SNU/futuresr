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
 */
import { create } from 'zustand';
import { runTDLearning, runSRLearning, computeEigen, resumeTDLearning, resumeSRLearning, revalueSR } from '../api';
import type {
  MazePreset,
  TDLearningResponse,
  SRLearningResponse,
  EigenResponse,
} from '../api/types';
import { historyMinMax } from '../utils/color';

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
  /** SR values history — now comes directly from backend response */
  srValuesHistory: number[][][] | null;

  // SR Revalue — populated by the /api/learn/sr/revalue endpoint
  /** Revalued value grid (V = M·r_new) without re-learning */
  revalueValues: number[][] | null;
  /** The reward map used for the most recent revalue computation */
  revalueRewards: number[][] | null;

  // History-wide bounds for stable heatmap scales
  /** min/max across all TD values_history snapshots (stable scale) */
  tdHistoryBounds: { min: number; max: number } | null;
  /** min/max across all SR values_history snapshots (stable scale) */
  srHistoryBounds: { min: number; max: number } | null;

  // TD learning-required flag — set when rewards change but TD hasn't re-learned
  /** True when rewards changed and TD needs to re-learn to reflect new values */
  tdNeedsRelearn: boolean;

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
  /** Move the start position to a new free cell */
  moveStart: (toR: number, toC: number) => void;
  /** Move a reward from one cell to another free cell */
  moveReward: (fromR: number, fromC: number, toR: number, toC: number) => void;
  /** Set a cell to wall (asWall=true) or free (asWall=false). Skips border, start, and reward cells. */
  paintWall: (r: number, c: number, asWall: boolean) => void;
  /** Reset all learning results and derived data to null */
  clearResults: () => void;
  /** Run TD + SR + Eigen in parallel */
  runAll: () => Promise<void>;
  /** Resume TD learning from previous values with new rewards */
  resumeTD: () => Promise<void>;
  /** Resume SR learning from previous SR matrix on modified maze (topology change) */
  resumeSR: (freezeM?: boolean) => Promise<void>;
  /** Handle reward relocation: SR revalue instant, TD mark as needs-relearn */
  handleRewardChange: () => Promise<void>;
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
    max_iter: 10000,
    log_every: 50,
    seed: null,
  },

  tdResult: null,
  srResult: null,
  eigenResult: null,
  srValuesHistory: null,

  revalueValues: null,
  revalueRewards: null,

  tdHistoryBounds: null,
  srHistoryBounds: null,
  tdNeedsRelearn: false,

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
    set({ maze: enforcedMaze, rewards: enforcedRewards, start: enforcedStart, tdResult: null, srResult: null, eigenResult: null, srValuesHistory: null, revalueValues: null, revalueRewards: null, tdHistoryBounds: null, srHistoryBounds: null, tdNeedsRelearn: false, historyIndex: 0, eigenIndex: 0 });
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
      set({ maze: newMaze, rewards: newRewards, revalueValues: null, revalueRewards: null });
    } else if (editTool === 'reward') {
      if (maze[r][c] !== 1) return; // can't place reward on wall
      const newRewards = rewards.map(row => [...row]);
      // Toggle: if already has this reward value, clear it
      newRewards[r][c] = rewards[r][c] === rewardValue ? 0 : rewardValue;
      set({ rewards: newRewards });
    } else if (editTool === 'start') {
      if (maze[r][c] !== 1) return;
      set({ start: [r, c], revalueValues: null, revalueRewards: null });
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
  moveStart: (toR, toC) => {
    const { maze } = get();
    if (maze[toR]?.[toC] !== 1) return; // target must be free
    set({ start: [toR, toC], revalueValues: null, revalueRewards: null });
  },

  moveReward: (fromR, fromC, toR, toC) => {
    const { maze, rewards } = get();
    if (maze[toR]?.[toC] !== 1) return; // target must be free
    const val = rewards[fromR]?.[fromC] ?? 0;
    if (val === 0) return; // nothing to move
    const newRewards = rewards.map(row => [...row]);
    newRewards[fromR][fromC] = 0;
    newRewards[toR][toC] = val;
    set({ rewards: newRewards });
  },

  paintWall: (r, c, asWall) => {
    const { maze, rewards, start } = get();
    const rows = maze.length;
    const cols = maze[0].length;
    // Skip out-of-bounds
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    // Skip border cells
    if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return;
    // Skip cells with start marker
    if (start[0] === r && start[1] === c) return;
    // Skip cells with reward
    if ((rewards[r]?.[c] ?? 0) !== 0) return;
    const target = asWall ? 0 : 1;
    if (maze[r][c] === target) return; // already in desired state
    const newMaze = maze.map(row => [...row]);
    newMaze[r][c] = target;
    set({ maze: newMaze, revalueValues: null, revalueRewards: null });
  },

  clearResults: () =>
    set({ tdResult: null, srResult: null, eigenResult: null, srValuesHistory: null, revalueValues: null, revalueRewards: null, tdHistoryBounds: null, srHistoryBounds: null, tdNeedsRelearn: false, historyIndex: 0, eigenIndex: 0 }),

  runAll: async () => {
    const { maze, rewards, start, params } = get();
    set({ loading: true, error: null });
    try {
      const [td, sr, eigen] = await Promise.all([
        runTDLearning({ maze, rewards, start, ...params }),
        runSRLearning({ maze, rewards, start, ...params, return_sr_history: false }),
        computeEigen({ maze, gamma: params.gamma }),
      ]);
      const srValuesHistory = sr.values_history;
      const tdBounds = historyMinMax(td.values_history, maze);
      const srBounds = historyMinMax(srValuesHistory, maze);
      set({
        tdResult: td,
        srResult: sr,
        eigenResult: eigen,
        srValuesHistory,
        revalueValues: null,
        revalueRewards: null,
        historyIndex: 0,
        eigenIndex: 0,
        tdHistoryBounds: tdBounds,
        srHistoryBounds: srBounds,
        tdNeedsRelearn: false,
      });
    } catch (e: unknown) {
      set({ error: e instanceof Error ? e.message : 'Learning failed' });
    } finally {
      set({ loading: false });
    }
  },

  resumeTD: async () => {
    const { maze, rewards, start, params, tdResult } = get();
    if (!tdResult) return;
    set({ loading: true, error: null });
    try {
      const td = await resumeTDLearning({
        maze, rewards, start, ...params,
        init_values: tdResult.final_values,
      });
      const tdBounds = historyMinMax(td.values_history, maze);
      set({
        tdResult: td,
        historyIndex: 0,
        tdHistoryBounds: tdBounds,
        tdNeedsRelearn: false,
      });
    } catch (e: unknown) {
      set({ error: e instanceof Error ? e.message : 'TD resume failed' });
    } finally {
      set({ loading: false });
    }
  },

  resumeSR: async (freezeM = false) => {
    const { maze, rewards, start, params, srResult } = get();
    if (!srResult) return;
    const rows = maze.length;
    const cols = maze[0]?.length ?? 0;
    set({ loading: true, error: null });
    try {
      const sr = await resumeSRLearning({
        maze, rewards, start,
        init_sr_matrix: srResult.final_sr_matrix,
        maze_shape: [rows, cols],
        freeze_m: freezeM,
        alpha: params.alpha,
        gamma: params.gamma,
        max_iter: params.max_iter,
        log_every: params.log_every,
        seed: params.seed,
      });
      const srValuesHistory = sr.values_history;
      const srBounds = historyMinMax(srValuesHistory, maze);
      set({
        srResult: sr,
        srValuesHistory,
        revalueValues: null,
        revalueRewards: null,
        historyIndex: 0,
        srHistoryBounds: srBounds,
      });
    } catch (e: unknown) {
      set({ error: e instanceof Error ? e.message : 'SR resume failed' });
    } finally {
      set({ loading: false });
    }
  },

  handleRewardChange: async () => {
    const { maze, rewards, srResult } = get();
    // Mark TD as needing re-learning; reset playback to iter 0
    set({ tdNeedsRelearn: true, historyIndex: 0, srValuesHistory: null });
    // SR revalue: compute V = M·r_new instantly (no re-learning)
    if (srResult) {
      const rows = maze.length;
      const cols = maze[0]?.length ?? 0;
      try {
        const res = await revalueSR({
          sr_matrix: srResult.final_sr_matrix,
          maze_shape: [rows, cols],
          rewards,
        });
        set({ revalueValues: res.values, revalueRewards: rewards });
      } catch {
        // Revalue failure is non-critical
      }
    }
  },

  hasResults: () => {
    const { tdResult, srResult, eigenResult } = get();
    return tdResult !== null || srResult !== null || eigenResult !== null;
  },
}));
