from __future__ import annotations

from collections import defaultdict

import numpy as np


def run_rollout(
    maze: list[list[int]],
    rewards: list[list[float]],
    start: list[int],
    values: list[list[float]],
    policy_mode: str = "greedy",
    epsilon: float = 0.0,
    max_steps: int = 500,
    seed: int | None = None,
) -> dict[str, object]:
    maze_arr = np.array(maze, dtype=int)
    rewards_arr = np.array(rewards, dtype=float)
    values_arr = np.array(values, dtype=float)
    rng = np.random.default_rng(seed)

    pos = (int(start[0]), int(start[1]))
    path: list[tuple[int, int]] = [pos]
    visited_counts: defaultdict[tuple[int, int], int] = defaultdict(int)
    looped = False
    reached = bool(rewards_arr[pos[0], pos[1]] != 0)

    def valid_neighbors(r: int, c: int) -> list[tuple[int, int]]:
        neighbors: list[tuple[int, int]] = []
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if nr < 0 or nc < 0 or nr >= maze_arr.shape[0] or nc >= maze_arr.shape[1]:
                continue
            if maze_arr[nr, nc] == 1:
                neighbors.append((nr, nc))
        return neighbors

    for _ in range(max_steps):
        neighbors = valid_neighbors(pos[0], pos[1])
        if not neighbors:
            break

        if policy_mode == "epsilon_greedy" and float(rng.random()) < epsilon:
            next_pos = neighbors[int(rng.integers(len(neighbors)))]
        else:
            neighbor_values = [values_arr[nr, nc] for nr, nc in neighbors]
            max_value = max(neighbor_values)
            best_neighbors = [
                neighbors[i]
                for i, value in enumerate(neighbor_values)
                if value == max_value
            ]
            next_pos = best_neighbors[int(rng.integers(len(best_neighbors)))]

        pos = next_pos
        path.append(pos)
        visited_counts[pos] += 1

        if any(count > (max_steps // 5) for count in visited_counts.values()):
            looped = True

        if rewards_arr[pos[0], pos[1]] != 0:
            reached = True
            break

    return {
        "path": [list(p) for p in path],
        "steps": len(path) - 1,
        "reached": reached,
        "looped": looped,
        "end": list(path[-1]),
    }
