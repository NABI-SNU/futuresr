from __future__ import annotations

from fastapi import APIRouter, HTTPException

from api.schemas.eigen import EigenRequest, EigenResponse
from api.services.eigen_service import run_eigendecomposition

eigen_router = APIRouter()


@eigen_router.post("", response_model=EigenResponse)
def eigen_from_maze(payload: EigenRequest) -> EigenResponse:
    try:
        result = run_eigendecomposition(maze=payload.maze, gamma=payload.gamma)
        return EigenResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
