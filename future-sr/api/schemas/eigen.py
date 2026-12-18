from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


def _is_rectangular(grid: list[list[int]]) -> bool:
    if not grid or not grid[0]:
        return False
    width = len(grid[0])
    return all(len(row) == width for row in grid)


class EigenRequest(BaseModel):
    maze: list[list[int]]
    gamma: float = Field(default=0.9, ge=0.0, lt=1.0)

    @field_validator("maze")
    @classmethod
    def validate_maze(cls, maze: list[list[int]]) -> list[list[int]]:
        if not _is_rectangular(maze):
            raise ValueError("Maze must be a non-empty rectangular 2D list")
        if len(maze) > 30 or len(maze[0]) > 30:
            raise ValueError("Maze dimensions must be <= 30")
        for row in maze:
            for cell in row:
                if cell not in (0, 1):
                    raise ValueError("Maze values must be 0 or 1")
        return maze


class EigenResponse(BaseModel):
    eigenvalues: list[float]
    eigenvectors_on_maze: list[list[list[float]]]
    n_free_states: int
    sr_matrix: list[list[float]]
