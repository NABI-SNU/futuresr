/**
 * @file API request/response TypeScript interfaces.
 *
 * Mirrors the backend's Pydantic models. All types are pure data (no methods).
 *
 * ## Key dimension conventions
 * - `maze`: `number[][]` — 2D grid, `0` = wall, `1` = free. Max 30x30.
 * - `rewards`: `number[][]` — same shape as maze, floats. Non-zero only on free cells.
 * - `start`: `[row, col]` — must point to a free cell.
 * - Learning SR matrix: `n_total x n_total` where `n_total = rows * cols` (includes walls).
 * - Eigen SR matrix: `n_free x n_free` (free cells only) — NOT interchangeable.
 *
 * ## Refactoring notes
 * - Consider using Zod schemas to validate API responses at runtime, deriving
 *   these types from the schemas.
 * - `LearningRequest` is shared by TD and SR endpoints. If they diverge,
 *   create separate request types.
 */

// === API Request/Response Types ===

// Maze
export interface MazePreset {
  name: string;
  description: string;
  configurable: boolean;
  default_size: number | null;
}

export interface PresetsResponse {
  presets: MazePreset[];
}

export interface PresetMazeRequest {
  name: string;
  size?: number | null;
}

export interface GenerateMazeRequest {
  size: number;
  barrier_type?: 'horizontal' | 'diagonal' | 'none' | 'random';
  reward_num?: number;
  seed?: number | null;
}

export interface MazeResponse {
  maze: number[][];
  rewards: number[][];
  start: [number, number];
}

export interface ValidateResponse {
  valid: boolean;
  free_cells: number;
  components: number;
  errors: string[];
}

// Learning
export interface LearningRequest {
  maze: number[][];
  rewards: number[][];
  start: [number, number];
  alpha?: number;
  gamma?: number;
  max_iter?: number;
  log_every?: number;
  seed?: number | null;
}

/** SR learning request — extends LearningRequest with SR-specific options */
export interface SRLearningRequest extends LearningRequest {
  /** If false, omits the large sr_matrix_history from the response. Default true. */
  return_sr_history?: boolean;
}

/** TD resume request — continues TD learning from a previous value function */
export interface TDResumeRequest extends LearningRequest {
  /** Previous value function to resume from (same shape as maze) */
  init_values: number[][];
}

/** SR resume request — continues SR learning from a previous SR matrix on a modified maze */
export interface SRResumeRequest {
  maze: number[][];
  rewards: number[][];
  start: [number, number];
  /** Previous SR matrix from old topology (n_total x n_total) */
  init_sr_matrix: number[][];
  /** Maze dimensions [rows, cols] — rows*cols must match SR matrix size */
  maze_shape: [number, number];
  /** If true, skip learning and only compute V = M * r (shows failure state) */
  freeze_m?: boolean;
  alpha?: number;
  gamma?: number;
  max_iter?: number;
  log_every?: number;
  seed?: number | null;
}

export interface LearningParams {
  alpha: number;
  gamma: number;
  max_iter: number;
  log_every: number;
  seed: number | null;
}

export interface TDLearningResponse {
  values_history: number[][][];
  final_values: number[][];
  visited: number[][];
  params: LearningParams;
}

export interface SRLearningResponse {
  /** SR matrix snapshots. null when return_sr_history=false. */
  sr_matrix_history: number[][][][] | null;
  final_sr_matrix: number[][];
  final_values: number[][];
  /** Value function snapshots (V = M_snapshot * r) at each log_every interval */
  values_history: number[][][];
  visited: number[][];
  params: LearningParams;
}

/** SR resume response — same shape as SRLearningResponse */
export type SRResumeResponse = SRLearningResponse;

// Rollout / Eval
export interface RolloutRequest {
  maze: number[][];
  rewards: number[][];
  start: [number, number];
  /** Value function used for greedy action selection */
  values: number[][];
  policy_mode?: 'greedy' | 'epsilon_greedy';
  epsilon?: number;
  max_steps?: number;
  seed?: number | null;
}

export interface RolloutResponse {
  /** Sequence of [row, col] positions from start to end (inclusive) */
  path: number[][];
  /** Number of steps taken (= path.length - 1) */
  steps: number;
  /** True if agent reached a reward cell */
  reached: boolean;
  /** True if loop was detected */
  looped: boolean;
  /** Final position [row, col] */
  end: [number, number];
}

/** Direction for policy arrows */
export type Direction = 'up' | 'down' | 'left' | 'right' | 'none';

// SR Revalue
export interface SRRevalueRequest {
  sr_matrix: number[][];
  maze_shape: [number, number];
  rewards: number[][];
}

export interface SRRevalueResponse {
  values: number[][];
}

// Eigen
export interface EigenRequest {
  maze: number[][];
  gamma?: number;
}

export interface EigenResponse {
  eigenvalues: number[];
  eigenvectors_on_maze: number[][][];
  n_free_states: number;
  sr_matrix: number[][];
}
