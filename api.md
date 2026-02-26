# Future-SR API Reference

## Overview

Stateless REST API for interactive SR/TD learning maze visualization. The server holds no session state — clients send the full maze, rewards, and parameters with every request.

**Base URL**: `http://127.0.0.1:8000`
**Swagger UI**: `http://127.0.0.1:8000/docs`
**Start server**: `uvicorn api.main:app --reload` (from project root)

**Response format**: JSON (via ORJSONResponse). Responses over 1KB are GZip-compressed.
**CORS**: Allowed origins: `localhost:3000`, `localhost:5173`, `127.0.0.1:3000`, `127.0.0.1:5173`.

---

## Data Conventions

### Maze

2D integer array. `0` = wall, `1` = free cell. Max 30x30.

```json
{
  "maze": [
    [0, 0, 0, 0, 0],
    [0, 1, 1, 1, 0],
    [0, 1, 0, 1, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 0, 0, 0]
  ]
}
```

### Rewards

2D float array, same shape as maze. `0.0` = neutral, positive = reward, negative = punishment. Non-zero values are **only allowed on free cells** (`maze[r][c] == 1`).

### Start

`[row, col]` — must point to a free cell.

### SR Matrix Dimensions (Important)

Two different SR matrices exist in this API — their dimensions differ:

| Endpoint | Matrix | Dimension | Includes walls? |
|----------|--------|-----------|-----------------|
| `POST /api/learn/sr` | `final_sr_matrix` | `n_total x n_total` | Yes — `n_total = rows * cols` |
| `POST /api/eigen` | `sr_matrix` | `n_free x n_free` | No — only free cells |

The learning SR matrix uses **all cells** (wall states have zero rows). The analytic SR matrix from eigendecomposition uses **only free cells** and the transition matrix between them.

---

## Endpoints

### 1. List Maze Presets

```
GET /api/maze/presets
```

Returns available preset maze configurations.

#### Response `200`

```json
{
  "presets": [
    {
      "name": "square",
      "description": "Open square maze with all cells free.",
      "configurable": true,
      "default_size": 10
    },
    {
      "name": "hairpin",
      "description": "Fixed 5x5 hairpin maze.",
      "configurable": false,
      "default_size": null
    }
  ]
}
```

#### Preset Reference

| name | configurable | default_size | description |
|------|-------------|-------------|-------------|
| `square` | true | 10 | Open square maze with all cells free |
| `circular` | true | 11 | Circular free-space maze in a square grid |
| `trapezoidal` | true | 6 | Repeated trapezoidal corridor maze |
| `hexagonal` | true | 6 | Hexagon-like open region created from triangular masks |
| `hairpin` | false | null | Fixed 5x5 hairpin maze |
| `hairpin_general` | true | 9 | Generalized hairpin layout |
| `multicomp` | false | null | Fixed 20x20 multi-compartment maze |
| `multicomp_circ` | false | null | Fixed 20x20 multi-compartment circular-bridge maze |

---

### 2. Create Preset Maze

```
POST /api/maze/preset
```

#### Request Body

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `name` | string | yes | — | Preset name (see table above) |
| `size` | int \| null | no | null | Override size (2-30). Ignored for non-configurable presets. Uses `default_size` when null. |

```json
{
  "name": "square",
  "size": 15
}
```

#### Response `200` — `MazeResponse`

```json
{
  "maze": [[0, 0, ...], ...],
  "rewards": [[0.0, 0.0, ...], ...],
  "start": [1, 1]
}
```

- `maze`: 2D int array
- `rewards`: 2D float array (all zeros for presets)
- `start`: `[row, col]` — first free cell found

#### Errors

| Status | Cause |
|--------|-------|
| 422 | Unknown preset name |

---

### 3. Generate Custom Maze

```
POST /api/maze/generate
```

Uses `MazeGenerator` to create a randomized maze with barriers and rewards.

#### Request Body

| Field | Type | Required | Default | Constraints | Description |
|-------|------|----------|---------|-------------|-------------|
| `size` | int | yes | — | 2-30 | Grid size (square) |
| `barrier_type` | string | no | `"horizontal"` | `horizontal`, `diagonal`, `none`, `random` | Barrier generation strategy |
| `reward_num` | int | no | 1 | >= 0 | Number of reward cells to place |
| `seed` | int \| null | no | null | — | Random seed for reproducibility |

```json
{
  "size": 10,
  "barrier_type": "diagonal",
  "reward_num": 2,
  "seed": 42
}
```

#### Response `200` — `MazeResponse`

```json
{
  "maze": [[0, 0, ...], ...],
  "rewards": [[0.0, 0.0, 1.0, ...], ...],
  "start": [3, 4]
}
```

---

### 4. Validate Maze

```
POST /api/maze/validate
```

Checks maze structure validity: rectangular shape, value range, dimensions, free cell count, and connected component analysis (BFS).

#### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `maze` | int[][] | yes | 2D maze grid to validate |

```json
{
  "maze": [
    [0, 1, 0],
    [1, 1, 1],
    [0, 1, 0]
  ]
}
```

#### Response `200`

```json
{
  "valid": true,
  "free_cells": 5,
  "components": 1,
  "errors": []
}
```

| Field | Type | Description |
|-------|------|-------------|
| `valid` | bool | `true` if no errors found |
| `free_cells` | int | Count of `1` cells |
| `components` | int | Number of connected components among free cells (BFS). Ideally 1 for a fully connected maze. |
| `errors` | string[] | List of validation error messages |

---

### 5. TD Learning

```
POST /api/learn/td
```

Runs temporal-difference learning on the maze. Returns the full value history for animation/playback.

#### Request Body — `LearningRequest`

| Field | Type | Required | Default | Constraints | Description |
|-------|------|----------|---------|-------------|-------------|
| `maze` | int[][] | yes | — | max 30x30, values 0/1 | Maze grid |
| `rewards` | float[][] | yes | — | same shape as maze | Reward map |
| `start` | int[2] | yes | — | must be free cell | Start position `[row, col]` |
| `alpha` | float | no | 0.1 | (0, 1] | Learning rate |
| `gamma` | float | no | 0.9 | [0, 1) | Discount factor |
| `max_iter` | int | no | 500 | >= 1 | Number of learning iterations |
| `log_every` | int | no | 50 | >= 1 | Snapshot interval (every N iterations) |
| `seed` | int \| null | no | null | — | Random seed |

```json
{
  "maze": [[0,0,0,0,0],[0,1,1,1,0],[0,1,0,1,0],[0,1,1,1,0],[0,0,0,0,0]],
  "rewards": [[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,1,0],[0,0,0,0,0]],
  "start": [1, 1],
  "alpha": 0.1,
  "gamma": 0.9,
  "max_iter": 500,
  "log_every": 100,
  "seed": 42
}
```

#### Response `200` — `TDLearningResponse`

```json
{
  "values_history": [
    [[0.0, ...], ...],
    [[0.0, ...], ...],
    ...
  ],
  "final_values": [[0.0, ...], ...],
  "visited": [[0.0, ...], ...],
  "params": {
    "alpha": 0.1,
    "gamma": 0.9,
    "max_iter": 500,
    "log_every": 100,
    "seed": 42
  }
}
```

| Field | Type | Shape | Description |
|-------|------|-------|-------------|
| `values_history` | float[][][] | `[snapshots][rows][cols]` | Value function snapshots taken every `log_every` iterations. Length = `max_iter / log_every`. |
| `final_values` | float[][] | `[rows][cols]` | Final converged value function |
| `visited` | float[][] | `[rows][cols]` | Visit count heatmap (how many times each cell was visited during learning) |
| `params` | object | — | Echo of the learning parameters used |

---

### 6. SR Learning
```
POST /api/learn/sr
```

Runs successor representation learning. Returns SR matrix history and derived values.

#### Request Body — `SRLearningRequest`

All fields from [LearningRequest](#5-td-learning), plus:

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `return_sr_history` | bool | no | `true` | If `false`, omits the large `sr_matrix_history` array from the response to reduce payload size. |

#### Response `200` — `SRLearningResponse`
```json
{
  "sr_matrix_history": [
    [[0.0, ...], ...],
    ...
  ],
  "final_sr_matrix": [[0.0, ...], ...],
  "final_values": [[0.0, ...], ...],
  "values_history": [
    [[0.0, ...], ...],
    ...
  ],
  "visited": [[0.0, ...], ...],
  "params": { ... }
}
```
| Field | Type | Shape | Description |
|-------|------|-------|-------------|
| `sr_matrix_history` | float[][][] \| null | `[snapshots][n_total][n_total]` | SR matrix snapshots. `null` if `return_sr_history=false`. |
| `final_sr_matrix` | float[][] | `[n_total][n_total]` | Final SR matrix after all iterations |
| `final_values` | float[][] | `[rows][cols]` | Value function derived from SR: `V = M * r` |
| `values_history` | float[][][] | `[snapshots][rows][cols]` | Value function snapshots (`V = M_snapshot * r`) at each `log_every` interval. Same length as `sr_matrix_history`. |
| `visited` | float[][] | `[rows][cols]` | Visit count heatmap |
| `params` | object | — | Echo of learning parameters |

---

### 7. SR Revalue (Reward Decoupling)

```
POST /api/learn/sr/revalue
```

Instantly recomputes value function from an existing SR matrix with **new rewards** — without re-running learning. This demonstrates the SR's key advantage: reward decoupling.

`V = M * r_new`

#### Request Body — `SRRevalueRequest`

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `sr_matrix` | float[][] | yes | Square, `n_total x n_total` | Previously learned SR matrix (from `/api/learn/sr`) |
| `maze_shape` | int[2] | yes | `[rows, cols]`, each <= 30 | Original maze dimensions. `rows * cols` must equal SR matrix size. |
| `rewards` | float[][] | yes | shape = `[rows][cols]` | New reward map to evaluate |

```json
{
  "sr_matrix": [[1.0, 0.1, ...], ...],
  "maze_shape": [5, 5],
  "rewards": [[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,1,0,0,0],[0,0,0,0,0]]
}
```

#### Response `200` — `SRRevalueResponse`

```json
{
  "values": [[0.0, ...], ...]
}
```

| Field | Type | Shape | Description |
|-------|------|-------|-------------|
| `values` | float[][] | `[rows][cols]` | Recomputed value function with new rewards |

**Usage pattern**: Run `/api/learn/sr` once, then call `/api/learn/sr/revalue` repeatedly with different reward maps to show how the value landscape changes instantly without re-learning.

---

### 8. Eigendecomposition

```
POST /api/eigen
```

Computes the analytic SR matrix from the maze's transition matrix, then performs eigendecomposition. Returns eigenvectors mapped back onto the maze grid for visualization.

#### Request Body — `EigenRequest`

| Field | Type | Required | Default | Constraints | Description |
|-------|------|----------|---------|-------------|-------------|
| `maze` | int[][] | yes | — | max 30x30 | Maze grid |
| `gamma` | float | no | 0.9 | [0, 1) | Discount factor for SR computation |

```json
{
  "maze": [[0,0,0,0,0],[0,1,1,1,0],[0,1,0,1,0],[0,1,1,1,0],[0,0,0,0,0]],
  "gamma": 0.9
}
```

#### Response `200` — `EigenResponse`

```json
{
  "eigenvalues": [10.0, 5.2, 3.1, ...],
  "eigenvectors_on_maze": [
    [[0.0, 0.0, ...], [0.0, 0.3, ...], ...],
    ...
  ],
  "n_free_states": 8,
  "sr_matrix": [[1.5, 0.9, ...], ...]
}
```

| Field | Type | Shape | Description |
|-------|------|-------|-------------|
| `eigenvalues` | float[] | `[n_free]` | Eigenvalues sorted in descending order |
| `eigenvectors_on_maze` | float[][][] | `[n_free][rows][cols]` | Each eigenvector mapped back onto the maze grid. Wall cells are 0. |
| `n_free_states` | int | — | Number of free cells in the maze |
| `sr_matrix` | float[][] | `[n_free][n_free]` | Analytic SR matrix (free cells only, unlike `/api/learn/sr`) |

**Note**: This SR matrix is `n_free x n_free` — **different dimension** from the learning SR matrix which is `n_total x n_total`. They are not directly interchangeable.

---

### 9. Rollout / Eval

```
POST /api/eval/rollout
```

Runs one greedy episode from start to reward using a pre-computed value map. Returns the path and step count for KPI display and path animation.

#### Request Body — `RolloutRequest`

| Field | Type | Required | Default | Constraints | Description |
|-------|------|----------|---------|-------------|-------------|
| `maze` | int[][] | yes | — | max 30x30, values 0/1 | Maze grid |
| `rewards` | float[][] | yes | — | same shape as maze | Reward map (episode ends when agent reaches any non-zero reward cell) |
| `start` | int[2] | yes | — | must be free cell | Start position `[row, col]` |
| `values` | float[][] | yes | — | same shape as maze | Value function used for greedy action selection |
| `policy_mode` | string | no | `"greedy"` | `greedy` or `epsilon_greedy` | Action selection mode |
| `epsilon` | float | no | 0.0 | [0, 1] | Exploration rate (only used when `policy_mode="epsilon_greedy"`) |
| `max_steps` | int | no | 500 | >= 1 | Maximum steps before timeout |
| `seed` | int \| null | no | null | — | Random seed for tie-breaking and epsilon-greedy exploration |

```json
{
  "maze": [[0,0,0,0,0],[0,1,1,1,0],[0,1,0,1,0],[0,1,1,1,0],[0,0,0,0,0]],
  "rewards": [[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,1,0],[0,0,0,0,0]],
  "start": [1, 1],
  "values": [[0,0,0,0,0],[0,0.1,0.2,0.3,0],[0,0.2,0,0.5,0],[0,0.3,0.5,1.0,0],[0,0,0,0,0]],
  "max_steps": 200
}
```

**Greedy rule**: At each step, move to the neighbor (up/down/left/right) with the highest value. Ties are broken randomly (seed-controlled). The episode ends when the agent reaches a cell with non-zero reward, or when `max_steps` is exceeded.

**Loop detection**: If the agent visits the same cell more than `max_steps / 5` times, `looped` is set to `true`.

#### Response `200` — `RolloutResponse`

```json
{
  "path": [[1,1], [1,2], [1,3], [2,3], [3,3]],
  "steps": 4,
  "reached": true,
  "looped": false,
  "end": [3, 3]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `path` | int[][] | Sequence of `[row, col]` positions from start to end (inclusive) |
| `steps` | int | Number of steps taken (= `len(path) - 1`) |
| `reached` | bool | `true` if agent reached a reward cell |
| `looped` | bool | `true` if loop was detected during episode |
| `end` | int[2] | Final position `[row, col]` |

---

### 10. TD Resume (Reward Relocation)

```
POST /api/learn/td/resume
```

Continues TD learning from a previously learned value function with updated rewards. Demonstrates that TD must re-propagate values slowly after reward relocation, unlike SR's instant revalue.

#### Request Body — `TDResumeRequest`

All fields from [LearningRequest](#5-td-learning), plus:

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `init_values` | float[][] | yes | — | Previous value function to resume from (same shape as maze) |

```json
{
  "maze": [[0,0,0,0,0],[0,1,1,1,0],[0,1,0,1,0],[0,1,1,1,0],[0,0,0,0,0]],
  "rewards": [[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,1,0,0,0],[0,0,0,0,0]],
  "start": [1, 1],
  "init_values": [[0,0,0,0,0],[0,0.1,0.2,0.3,0],[0,0.2,0,0.5,0],[0,0.3,0.5,1.0,0],[0,0,0,0,0]],
  "max_iter": 1000,
  "log_every": 50
}
```

#### Response `200` — `TDLearningResponse`

Same as [TD Learning](#5-td-learning). `values_history` shows how V converges from `init_values` toward the new reward layout.

**Usage pattern**: After SR revalue shows instant adaptation, call this endpoint with the same maze/rewards but using the old TD values as `init_values`. The `values_history` shows the slow propagation — a direct comparison with SR's zero-cost revalue.

---

### 11. SR Resume (Topology Change)

```
POST /api/learn/sr/resume
```

Continues SR learning from a previously learned SR matrix on a **modified maze** (topology change). Demonstrates SR's limitation: when the maze structure changes, the old M is wrong and must be re-learned. Optionally freezes M to show the failure state.

#### Request Body — `SRResumeRequest`

| Field | Type | Required | Default | Constraints | Description |
|-------|------|----------|---------|-------------|-------------|
| `maze` | int[][] | yes | — | max 30x30 | **New** maze (after topology change) |
| `rewards` | float[][] | yes | — | same shape as maze | Reward map |
| `start` | int[2] | yes | — | free cell in new maze | Start position |
| `init_sr_matrix` | float[][] | yes | — | `n_total x n_total` | Previous SR matrix (from old topology) |
| `maze_shape` | int[2] | yes | — | `[rows, cols]` | Maze dimensions (for validation: `rows * cols` must match SR matrix size) |
| `freeze_m` | bool | no | `false` | — | If `true`, skip learning and only compute `V = M * r` (shows failure state) |
| `alpha` | float | no | 0.1 | (0, 1] | Learning rate |
| `gamma` | float | no | 0.9 | [0, 1) | Discount factor |
| `max_iter` | int | no | 500 | >= 1 | Learning iterations |
| `log_every` | int | no | 50 | >= 1 | Snapshot interval |
| `seed` | int \| null | no | null | — | Random seed |

```json
{
  "maze": [[1,1,1,1,1],[1,1,1,1,1],[1,1,0,1,1],[1,1,1,1,1],[1,1,1,1,1]],
  "rewards": [[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,1],[0,0,0,0,0]],
  "start": [0, 0],
  "init_sr_matrix": [[1.0, 0.1, ...], ...],
  "maze_shape": [5, 5],
  "freeze_m": false,
  "max_iter": 2000,
  "log_every": 100
}
```

#### Response `200` — `SRResumeResponse`

```json
{
  "sr_matrix_history": null,
  "final_sr_matrix": [[...], ...],
  "final_values": [[...], ...],
  "values_history": [[[...], ...], ...],
  "visited": [[...], ...],
  "params": { ... }
}
```

Same fields as [SRLearningResponse](#6-sr-learning). When `freeze_m=true`, `values_history` contains a single snapshot and `visited` is all zeros (no learning occurred).

**Usage pattern**:
1. Run `/api/learn/sr` on the original maze → get `final_sr_matrix`
2. Modify the maze (add/remove walls)
3. Call `/api/learn/sr/resume` with `freeze_m=true` → see wrong values (SR's limitation)
4. Call `/api/learn/sr/resume` with `freeze_m=false` → watch M recover over iterations via `values_history`

---

## Error Handling

All endpoints return `422 Unprocessable Entity` for validation errors:

```json
{
  "detail": "Error message describing what went wrong"
}
```

Common validation errors:

| Error | Cause |
|-------|-------|
| `"Maze must be a non-empty rectangular 2D list"` | Non-rectangular or empty maze |
| `"Maze dimensions must be <= 30"` | Maze exceeds 30x30 |
| `"Maze values must be 0 or 1"` | Invalid cell values |
| `"Rewards shape must match maze shape"` | Rewards/maze dimension mismatch |
| `"Start must be on a free cell"` | Start position is on a wall |
| `"Rewards can only be non-zero on free cells"` | Reward placed on a wall cell |
| `"sr_matrix must be square"` | Non-square SR matrix in revalue |
| `"sr_matrix shape must be (rows*cols, rows*cols)"` | SR matrix size doesn't match maze_shape |

Pydantic field-level validation errors (e.g., `alpha` out of range) return the standard FastAPI 422 format with `loc` and `msg` fields.

---

## Frontend Integration Notes

### Typical Workflow
2. **Create maze** → `POST /api/maze/preset` or `POST /api/maze/generate`
3. **Validate** (if user edits maze) → `POST /api/maze/validate`
4. **Run learning** → `POST /api/learn/td` and/or `POST /api/learn/sr` (same request body)
5. **Animate** → iterate over `values_history` (TD or SR) on the client
6. **Evaluate** → `POST /api/eval/rollout` with `final_values` to get steps-to-reward KPI
7. **Revalue** → `POST /api/learn/sr/revalue` with modified rewards and the `final_sr_matrix` from step 4
8. **TD Resume** → `POST /api/learn/td/resume` with old `final_values` + new rewards to show slow TD re-adaptation
9. **Topology change** → modify maze, then `POST /api/learn/sr/resume` with `freeze_m=true` (failure) then `freeze_m=false` (recovery)
10. **Eigenvectors** → `POST /api/eigen` to visualize spatial basis functions

### Response Size Considerations

- SR matrix for a 20x20 maze: `400 x 400 = 160,000` floats per snapshot
- With `log_every=50, max_iter=500`: 10 snapshots = 1.6M floats
- GZip compression is applied automatically for responses > 1KB
- Consider using larger `log_every` values for big mazes, or reducing `max_iter`

### State Index Mapping

For the learning SR matrix (`n_total x n_total`):
```
state_index = row * cols + col
row = state_index // cols
col = state_index % cols
```

This mapping covers all cells including walls. Wall states will have near-zero values in the SR matrix.
