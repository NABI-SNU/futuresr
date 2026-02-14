from __future__ import annotations

from fastapi import APIRouter, HTTPException

from api.schemas.maze import (
    MazeGenerateRequest,
    MazePresetRequest,
    MazePresetsResponse,
    MazeResponse,
    MazeValidateRequest,
    MazeValidateResponse,
)
from api.services.maze_service import (
    generate_maze,
    get_preset_maze,
    list_presets,
    validate_maze,
)

maze_router = APIRouter()


@maze_router.get("/presets", response_model=MazePresetsResponse)
def get_maze_presets() -> MazePresetsResponse:
    return MazePresetsResponse(presets=list_presets())


@maze_router.post("/preset", response_model=MazeResponse)
def create_preset_maze(payload: MazePresetRequest) -> MazeResponse:
    try:
        result = get_preset_maze(name=payload.name, size=payload.size)
        return MazeResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@maze_router.post("/generate", response_model=MazeResponse)
def create_generated_maze(payload: MazeGenerateRequest) -> MazeResponse:
    try:
        result = generate_maze(
            size=payload.size,
            barrier_type=payload.barrier_type,
            reward_num=payload.reward_num,
            seed=payload.seed,
        )
        return MazeResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@maze_router.post("/validate", response_model=MazeValidateResponse)
def validate_maze_input(payload: MazeValidateRequest) -> MazeValidateResponse:
    return MazeValidateResponse(**validate_maze(payload.maze))
