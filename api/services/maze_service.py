from __future__ import annotations

from collections import deque

import numpy as np

from core_AI.maze import (
    MazeGenerator,
    circular_maze,
    hairpin_maze,
    hairpin_maze_general,
    hexagonal_maze,
    multicomp_maze,
    multicomp_maze_circ,
    square_maze,
    trapezoidal_maze,
)


PRESET_METADATA: list[dict[str, object]] = [
    {
        "name": "square",
        "description": "Open square maze with all cells free.",
        "configurable": True,
        "default_size": 10,
    },
    {
        "name": "circular",
        "description": "Circular free-space maze in a square grid.",
        "configurable": True,
        "default_size": 11,
    },
    {
        "name": "trapezoidal",
        "description": "Repeated trapezoidal corridor maze.",
        "configurable": True,
        "default_size": 6,
    },
    {
        "name": "hexagonal",
        "description": "Hexagon-like open region created from triangular masks.",
        "configurable": True,
        "default_size": 6,
    },
    {
        "name": "hairpin",
        "description": "Fixed 5x5 hairpin maze.",
        "configurable": False,
        "default_size": None,
    },
    {
        "name": "hairpin_general",
        "description": "Generalized hairpin layout (currently returns n=9 internally).",
        "configurable": True,
        "default_size": 9,
    },
    {
        "name": "multicomp",
        "description": "Fixed 20x20 multi-compartment maze.",
        "configurable": False,
        "default_size": None,
    },
    {
        "name": "multicomp_circ",
        "description": "Fixed 20x20 multi-compartment circular-bridge maze.",
        "configurable": False,
        "default_size": None,
    },
]


def _first_free_cell(maze: np.ndarray) -> list[int] | None:
    free = np.argwhere(maze == 1)
    if free.size == 0:
        return None
    return free[0].astype(int).tolist()


def list_presets() -> list[dict[str, object]]:
    return PRESET_METADATA


def get_preset_maze(name: str, size: int | None = None) -> dict[str, object]:
    maze_name = name.lower()
    if maze_name == "square":
        maze = square_maze(size or 10)
        start = None
    elif maze_name == "circular":
        maze = circular_maze(size or 11)
        start = None
    elif maze_name == "trapezoidal":
        maze = trapezoidal_maze(size or 6)
        start = None
    elif maze_name == "hexagonal":
        maze = hexagonal_maze(size or 6)
        start = None
    elif maze_name == "hairpin":
        maze = hairpin_maze()
        start = None
    elif maze_name == "hairpin_general":
        maze, s_0, _ = hairpin_maze_general(size or 9)
        start = [int(s_0[0]), int(s_0[1])]
    elif maze_name == "multicomp":
        maze = multicomp_maze()
        start = None
    elif maze_name == "multicomp_circ":
        maze = multicomp_maze_circ()
        start = None
    else:
        raise ValueError(f"Unknown maze preset: {name}")

    maze_arr = np.array(maze, dtype=int)
    rewards = np.zeros_like(maze_arr, dtype=float)
    if start is None:
        start = _first_free_cell(maze_arr)
    return {
        "maze": maze_arr.tolist(),
        "rewards": rewards.tolist(),
        "start": start,
    }


def generate_maze(
    size: int, barrier_type: str, reward_num: int, seed: int | None = None
) -> dict[str, object]:
    if seed is not None:
        np.random.seed(seed)
    generator = MazeGenerator(size=size)
    maze, rewards, start = generator.generate_maze(
        barrier_type=barrier_type, reward_num=reward_num
    )
    return {
        "maze": np.array(maze, dtype=int).tolist(),
        "rewards": np.array(rewards, dtype=float).tolist(),
        "start": np.array(start, dtype=int).tolist(),
    }


def validate_maze(maze: list[list[int]]) -> dict[str, object]:
    errors: list[str] = []
    if not maze or not maze[0]:
        errors.append("Maze must be a non-empty rectangular 2D list")
        return {"valid": False, "free_cells": 0, "components": 0, "errors": errors}

    width = len(maze[0])
    if any(len(row) != width for row in maze):
        errors.append("Maze must be rectangular")
        return {"valid": False, "free_cells": 0, "components": 0, "errors": errors}

    if len(maze) > 30 or width > 30:
        errors.append("Maze dimensions must be <= 30")

    for i, row in enumerate(maze):
        for j, cell in enumerate(row):
            if cell not in (0, 1):
                errors.append(
                    f"Invalid value at ({i}, {j}): {cell}. Maze values must be 0 or 1"
                )

    maze_arr = np.array(maze, dtype=int)
    free_cells = int(np.sum(maze_arr == 1))
    if free_cells == 0:
        errors.append("Maze must contain at least one free cell")

    components = _count_components(maze_arr)
    return {
        "valid": len(errors) == 0,
        "free_cells": free_cells,
        "components": components,
        "errors": errors,
    }


def _count_components(maze: np.ndarray) -> int:
    rows, cols = maze.shape
    visited = np.zeros_like(maze, dtype=bool)
    components = 0
    directions = ((1, 0), (-1, 0), (0, 1), (0, -1))

    for r in range(rows):
        for c in range(cols):
            if maze[r, c] != 1 or visited[r, c]:
                continue
            components += 1
            queue: deque[tuple[int, int]] = deque([(r, c)])
            visited[r, c] = True
            while queue:
                cr, cc = queue.popleft()
                for dr, dc in directions:
                    nr, nc = cr + dr, cc + dc
                    if nr < 0 or nc < 0 or nr >= rows or nc >= cols:
                        continue
                    if maze[nr, nc] != 1 or visited[nr, nc]:
                        continue
                    visited[nr, nc] = True
                    queue.append((nr, nc))
    return components
