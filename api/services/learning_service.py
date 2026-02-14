from __future__ import annotations

import numpy as np

from core_AI.SR_learning import SR_learning_base
from core_AI.TD_learning import TD_learning_base


def run_td_learning(
    maze: list[list[int]],
    rewards: list[list[float]],
    start: list[int],
    alpha: float = 0.1,
    gamma: float = 0.9,
    max_iter: int = 500,
    log_every: int = 50,
    seed: int | None = None,
) -> dict[str, object]:
    if seed is not None:
        np.random.seed(seed)

    maze_arr = np.array(maze, dtype=int)
    rewards_arr = np.array(rewards, dtype=float)
    values = np.zeros_like(rewards_arr, dtype=float)
    s_0 = np.array(start, dtype=int)

    td = TD_learning_base(maze_arr, rewards_arr, values)
    values_history = td.TD_learning(
        s_0=s_0,
        max_iter=max_iter,
        alpha=alpha,
        gamma=gamma,
        log_every=log_every,
    )

    return {
        "values_history": [np.array(v, dtype=float).tolist() for v in values_history],
        "final_values": np.array(td.values, dtype=float).tolist(),
        "visited": np.array(td.visited, dtype=float).tolist(),
        "params": {
            "alpha": alpha,
            "gamma": gamma,
            "max_iter": max_iter,
            "log_every": log_every,
            "seed": seed,
        },
    }


def run_sr_learning(
    maze: list[list[int]],
    rewards: list[list[float]],
    start: list[int],
    alpha: float = 0.1,
    gamma: float = 0.9,
    max_iter: int = 500,
    log_every: int = 50,
    seed: int | None = None,
) -> dict[str, object]:
    if seed is not None:
        np.random.seed(seed)

    maze_arr = np.array(maze, dtype=int)
    rewards_arr = np.array(rewards, dtype=float)
    values = np.zeros_like(rewards_arr, dtype=float)
    s_0 = np.array(start, dtype=int)

    sr = SR_learning_base(maze_arr, rewards_arr, values)
    sr_matrix_history = sr.SR_learning(
        s_0=s_0,
        max_iter=max_iter,
        alpha=alpha,
        gamma=gamma,
        log_every=log_every,
    )

    return {
        "sr_matrix_history": [
            np.array(m, dtype=float).tolist() for m in sr_matrix_history
        ],
        "final_sr_matrix": np.array(sr.sr_matrix, dtype=float).tolist(),
        "final_values": np.array(sr.get_V(), dtype=float).tolist(),
        "visited": np.array(sr.visited, dtype=float).tolist(),
        "params": {
            "alpha": alpha,
            "gamma": gamma,
            "max_iter": max_iter,
            "log_every": log_every,
            "seed": seed,
        },
    }


def revalue_from_sr(
    sr_matrix: list[list[float]], maze_shape: list[int], rewards: list[list[float]]
) -> dict[str, object]:
    matrix = np.array(sr_matrix, dtype=float)
    reward_vec = np.array(rewards, dtype=float).flatten()
    values = matrix @ reward_vec
    reshaped = values.reshape((maze_shape[0], maze_shape[1]))
    return {"values": reshaped.tolist()}
