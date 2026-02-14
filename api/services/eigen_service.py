from __future__ import annotations

import numpy as np

from core_AI.eigendecomposition import eigdecomp, sr_matrix_from, transition_matrix, vec2maze


def run_eigendecomposition(maze: list[list[int]], gamma: float) -> dict[str, object]:
    maze_arr = np.array(maze, dtype=int)
    _ = transition_matrix(maze_arr)
    sr_matrix = sr_matrix_from(maze_arr, gamma)
    eigenvectors, eigenvalues = eigdecomp(sr_matrix)

    sorted_eigenvalues = np.sort(np.real(eigenvalues))[::-1]
    vectors_on_maze = [
        np.array(vec2maze(np.real(eigenvectors[:, i]), maze_arr), dtype=float).tolist()
        for i in range(eigenvectors.shape[1])
    ]

    return {
        "eigenvalues": sorted_eigenvalues.astype(float).tolist(),
        "eigenvectors_on_maze": vectors_on_maze,
        "n_free_states": int(sr_matrix.shape[0]),
        "sr_matrix": np.array(sr_matrix, dtype=float).tolist(),
    }
