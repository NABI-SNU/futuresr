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
  sr_matrix_history: number[][][][];
  final_sr_matrix: number[][];
  final_values: number[][];
  visited: number[][];
  params: LearningParams;
}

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
