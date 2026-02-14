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


class MazePresetInfo(BaseModel):
    name: str
    description: str
    configurable: bool
    default_size: int | None = None


class MazePresetsResponse(BaseModel):
    presets: list[MazePresetInfo]


class MazePresetRequest(BaseModel):
    name: str
    size: int | None = Field(default=None, ge=2, le=30)


class MazeGenerateRequest(BaseModel):
    size: int = Field(ge=2, le=30)
    barrier_type: str = "horizontal"
    reward_num: int = Field(default=1, ge=0)
    seed: int | None = None

    @field_validator("barrier_type")
    @classmethod
    def validate_barrier_type(cls, value: str) -> str:
        allowed = {"horizontal", "diagonal", "none", "random"}
        if value not in allowed:
            raise ValueError(f"barrier_type must be one of {sorted(allowed)}")
        return value


class MazeResponse(BaseModel):
    maze: list[list[int]]
    rewards: list[list[float]]
    start: list[int] | None = None

    @field_validator("maze")
    @classmethod
    def validate_maze(cls, maze: list[list[int]]) -> list[list[int]]:
        return _validate_maze_grid(maze)

    @model_validator(mode="after")
    def validate_shapes(self) -> "MazeResponse":
        if not _is_rectangular(self.rewards):
            raise ValueError("Rewards must be a non-empty rectangular 2D list")
        if len(self.rewards) != len(self.maze) or len(self.rewards[0]) != len(
            self.maze[0]
        ):
            raise ValueError("Rewards shape must match maze shape")
        if self.start is not None:
            if len(self.start) != 2:
                raise ValueError("Start must be [row, col]")
            row, col = self.start
            if row < 0 or col < 0 or row >= len(self.maze) or col >= len(self.maze[0]):
                raise ValueError("Start must be within maze bounds")
            if self.maze[row][col] != 1:
                raise ValueError("Start must be on a free cell")
        for i, row in enumerate(self.maze):
            for j, cell in enumerate(row):
                if cell == 0 and float(self.rewards[i][j]) != 0.0:
                    raise ValueError("Rewards can only be non-zero on free cells")
        return self


class MazeValidateRequest(BaseModel):
    maze: list[list[int]]

    @field_validator("maze")
    @classmethod
    def validate_maze(cls, maze: list[list[int]]) -> list[list[int]]:
        return _validate_maze_grid(maze)


class MazeValidateResponse(BaseModel):
    valid: bool
    free_cells: int
    components: int
    errors: list[str]
