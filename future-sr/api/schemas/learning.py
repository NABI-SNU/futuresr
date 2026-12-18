from __future__ import annotations

from collections.abc import Sequence

from pydantic import BaseModel, Field, field_validator, model_validator


def _is_rectangular(grid: Sequence[Sequence[int | float]]) -> bool:
    if not grid or not grid[0]:
        return False
    width = len(grid[0])
    return all(len(row) == width for row in grid)


def _validate_maze_grid(maze: list[list[int]]) -> list[list[int]]:
    if not _is_rectangular(maze):
        raise ValueError("Maze must be a non-empty rectangular 2D list")
    if len(maze) > 30 or len(maze[0]) > 30:
        raise ValueError("Maze dimensions must be <= 30")
    for row in maze:
        for cell in row:
            if cell not in (0, 1):
                raise ValueError("Maze values must be 0 or 1")
    return maze


class LearningParams(BaseModel):
    alpha: float
    gamma: float
    max_iter: int
    log_every: int
    seed: int | None = None


class LearningRequest(BaseModel):
    maze: list[list[int]]
    rewards: list[list[float]]
    start: list[int]
    alpha: float = Field(default=0.1, gt=0.0, le=1.0)
    gamma: float = Field(default=0.9, ge=0.0, lt=1.0)
    max_iter: int = Field(default=10000, ge=1)
    log_every: int = Field(default=50, ge=1)
    seed: int | None = None

    @field_validator("maze")
    @classmethod
    def validate_maze(cls, maze: list[list[int]]) -> list[list[int]]:
        return _validate_maze_grid(maze)

    @field_validator("start")
    @classmethod
    def validate_start_shape(cls, start: list[int]) -> list[int]:
        if len(start) != 2:
            raise ValueError("Start must be [row, col]")
        return start

    @model_validator(mode="after")
    def validate_consistency(self) -> "LearningRequest":
        if not _is_rectangular(self.rewards):
            raise ValueError("Rewards must be a non-empty rectangular 2D list")
        if len(self.rewards) != len(self.maze) or len(self.rewards[0]) != len(
            self.maze[0]
        ):
            raise ValueError("Rewards shape must match maze shape")

        row, col = self.start
        if row < 0 or col < 0 or row >= len(self.maze) or col >= len(self.maze[0]):
            raise ValueError("Start must be within maze bounds")
        if self.maze[row][col] != 1:
            raise ValueError("Start must be on a free cell")

        for i, maze_row in enumerate(self.maze):
            for j, cell in enumerate(maze_row):
                if cell == 0 and float(self.rewards[i][j]) != 0.0:
                    raise ValueError("Rewards can only be non-zero on free cells")

        return self


class SRLearningRequest(LearningRequest):
    return_sr_history: bool = True


class TDResumeRequest(LearningRequest):
    init_values: list[list[float]]

    @model_validator(mode="after")
    def validate_init_values_shape(self) -> "TDResumeRequest":
        if not _is_rectangular(self.init_values):
            raise ValueError("init_values must be a non-empty rectangular 2D list")
        if len(self.init_values) != len(self.maze) or len(self.init_values[0]) != len(
            self.maze[0]
        ):
            raise ValueError("init_values shape must match maze shape")
        return self


class TDLearningResponse(BaseModel):
    values_history: list[list[list[float]]]
    final_values: list[list[float]]
    visited: list[list[float]]
    params: LearningParams


class SRLearningResponse(BaseModel):
    sr_matrix_history: list[list[list[float]]] | None = None
    final_sr_matrix: list[list[float]]
    final_values: list[list[float]]
    values_history: list[list[list[float]]]
    visited: list[list[float]]
    params: LearningParams


class SRResumeRequest(BaseModel):
    maze: list[list[int]]
    rewards: list[list[float]]
    start: list[int]
    init_sr_matrix: list[list[float]]
    maze_shape: list[int]
    freeze_m: bool = False
    alpha: float = Field(default=0.1, gt=0.0, le=1.0)
    gamma: float = Field(default=0.9, ge=0.0, lt=1.0)
    max_iter: int = Field(default=10000, ge=1)
    log_every: int = Field(default=50, ge=1)
    seed: int | None = None

    @field_validator("maze")
    @classmethod
    def validate_maze(cls, maze: list[list[int]]) -> list[list[int]]:
        return _validate_maze_grid(maze)

    @field_validator("maze_shape")
    @classmethod
    def validate_maze_shape(cls, maze_shape: list[int]) -> list[int]:
        if len(maze_shape) != 2:
            raise ValueError("maze_shape must be [rows, cols]")
        rows, cols = maze_shape
        if rows <= 0 or cols <= 0:
            raise ValueError("maze_shape must contain positive dimensions")
        if rows > 30 or cols > 30:
            raise ValueError("maze_shape dimensions must be <= 30")
        return maze_shape

    @field_validator("start")
    @classmethod
    def validate_start_shape(cls, start: list[int]) -> list[int]:
        if len(start) != 2:
            raise ValueError("Start must be [row, col]")
        return start

    @model_validator(mode="after")
    def validate_consistency(self) -> "SRResumeRequest":
        if not _is_rectangular(self.rewards):
            raise ValueError("Rewards must be a non-empty rectangular 2D list")
        if len(self.rewards) != len(self.maze) or len(self.rewards[0]) != len(
            self.maze[0]
        ):
            raise ValueError("Rewards shape must match maze shape")

        row, col = self.start
        if row < 0 or col < 0 or row >= len(self.maze) or col >= len(self.maze[0]):
            raise ValueError("Start must be within maze bounds")
        if self.maze[row][col] != 1:
            raise ValueError("Start must be on a free cell")

        for i, maze_row in enumerate(self.maze):
            for j, cell in enumerate(maze_row):
                if cell == 0 and float(self.rewards[i][j]) != 0.0:
                    raise ValueError("Rewards can only be non-zero on free cells")

        if not _is_rectangular(self.init_sr_matrix):
            raise ValueError("init_sr_matrix must be a non-empty rectangular 2D list")
        if len(self.init_sr_matrix) != len(self.init_sr_matrix[0]):
            raise ValueError("init_sr_matrix must be square")

        rows, cols = self.maze_shape
        if len(self.maze) != rows or len(self.maze[0]) != cols:
            raise ValueError("Maze shape must match maze_shape")

        n_states = rows * cols
        if len(self.init_sr_matrix) != n_states:
            raise ValueError("init_sr_matrix shape must be (rows*cols, rows*cols)")

        return self


class SRRevalueRequest(BaseModel):
    sr_matrix: list[list[float]]
    maze_shape: list[int]
    rewards: list[list[float]]

    @field_validator("maze_shape")
    @classmethod
    def validate_maze_shape(cls, maze_shape: list[int]) -> list[int]:
        if len(maze_shape) != 2:
            raise ValueError("maze_shape must be [rows, cols]")
        rows, cols = maze_shape
        if rows <= 0 or cols <= 0:
            raise ValueError("maze_shape must contain positive dimensions")
        if rows > 30 or cols > 30:
            raise ValueError("maze_shape dimensions must be <= 30")
        return maze_shape

    @model_validator(mode="after")
    def validate_consistency(self) -> "SRRevalueRequest":
        if not _is_rectangular(self.sr_matrix):
            raise ValueError("sr_matrix must be a non-empty rectangular 2D list")
        if len(self.sr_matrix) != len(self.sr_matrix[0]):
            raise ValueError("sr_matrix must be square")

        if not _is_rectangular(self.rewards):
            raise ValueError("Rewards must be a non-empty rectangular 2D list")

        rows, cols = self.maze_shape
        if len(self.rewards) != rows or len(self.rewards[0]) != cols:
            raise ValueError("Rewards shape must match maze_shape")

        n_states = rows * cols
        if len(self.sr_matrix) != n_states:
            raise ValueError("sr_matrix shape must be (rows*cols, rows*cols)")
        return self


class SRRevalueResponse(BaseModel):
    values: list[list[float]]
