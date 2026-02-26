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
    return_sr_history: bool = True,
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
    reward_vec = rewards_arr.flatten()
    values_history = [
        (np.array(m, dtype=float) @ reward_vec).reshape(maze_arr.shape).tolist()
        for m in sr_matrix_history
    ]

    return {
        "sr_matrix_history": (
            [np.array(m, dtype=float).tolist() for m in sr_matrix_history]
            if return_sr_history
            else None
        ),
        "final_sr_matrix": np.array(sr.sr_matrix, dtype=float).tolist(),
        "final_values": np.array(sr.get_V(), dtype=float).tolist(),
        "values_history": values_history,
        "visited": np.array(sr.visited, dtype=float).tolist(),
        "params": {
            "alpha": alpha,
            "gamma": gamma,
            "max_iter": max_iter,
            "log_every": log_every,
            "return_sr_history": return_sr_history,
            "seed": seed,
        },
    }


def run_td_resume(
    maze: list[list[int]],
    rewards: list[list[float]],
    start: list[int],
    init_values: list[list[float]],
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
    values = np.array(init_values, dtype=float)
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


def run_sr_resume(
    maze: list[list[int]],
    rewards: list[list[float]],
    start: list[int],
    init_sr_matrix: list[list[float]],
    freeze_m: bool = False,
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

    sr = SR_learning_base(maze_arr, rewards_arr, values=values)
    sr.sr_matrix = np.array(init_sr_matrix, dtype=np.float32)

    if freeze_m:
        values_history = [np.array(sr.get_V(), dtype=float).tolist()]
        visited = np.zeros(maze_arr.shape, dtype=float)
    else:
        sr_matrix_history = sr.SR_learning(
            s_0=s_0,
            max_iter=max_iter,
            alpha=alpha,
            gamma=gamma,
            log_every=log_every,
        )
        reward_vec = rewards_arr.flatten()
        values_history = [
            (np.array(m, dtype=float) @ reward_vec).reshape(maze_arr.shape).tolist()
            for m in sr_matrix_history
        ]
        visited = np.array(sr.visited, dtype=float)

    return {
        "sr_matrix_history": None,
        "final_sr_matrix": np.array(sr.sr_matrix, dtype=float).tolist(),
        "final_values": np.array(sr.get_V(), dtype=float).tolist(),
        "values_history": values_history,
        "visited": np.array(visited, dtype=float).tolist(),
        "params": {
            "freeze_m": freeze_m,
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
