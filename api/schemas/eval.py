from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from .learning import _is_rectangular, _validate_maze_grid  # pyright: ignore[reportPrivateUsage]


class RolloutRequest(BaseModel):
    maze: list[list[int]]
    rewards: list[list[float]]
    start: list[int]
    values: list[list[float]]
    policy_mode: Literal["greedy", "epsilon_greedy"] = "greedy"
    epsilon: float = Field(default=0.0, ge=0.0, le=1.0)
    max_steps: int = Field(default=500, ge=1)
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
    def validate_consistency(self) -> "RolloutRequest":
        if not _is_rectangular(self.rewards):
            raise ValueError("Rewards must be a non-empty rectangular 2D list")
        if len(self.rewards) != len(self.maze) or len(self.rewards[0]) != len(
            self.maze[0]
        ):
            raise ValueError("Rewards shape must match maze shape")

        if not _is_rectangular(self.values):
            raise ValueError("Values must be a non-empty rectangular 2D list")
        if len(self.values) != len(self.maze) or len(self.values[0]) != len(self.maze[0]):
            raise ValueError("Values shape must match maze shape")

        row, col = self.start
        if row < 0 or col < 0 or row >= len(self.maze) or col >= len(self.maze[0]):
            raise ValueError("Start must be within maze bounds")
        if self.maze[row][col] != 1:
            raise ValueError("Start must be on a free cell")

        return self


class RolloutResponse(BaseModel):
    path: list[list[int]]
    steps: int
    reached: bool
    looped: bool
    end: list[int]
