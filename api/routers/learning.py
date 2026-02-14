from __future__ import annotations

from fastapi import APIRouter, HTTPException

from api.schemas.learning import (
    LearningRequest,
    SRLearningResponse,
    SRRevalueRequest,
    SRRevalueResponse,
    TDLearningResponse,
)
from api.services.learning_service import (
    revalue_from_sr,
    run_sr_learning,
    run_td_learning,
)

learning_router = APIRouter()


@learning_router.post("/td", response_model=TDLearningResponse)
def learn_td(payload: LearningRequest) -> TDLearningResponse:
    try:
        result = run_td_learning(
            maze=payload.maze,
            rewards=payload.rewards,
            start=payload.start,
            alpha=payload.alpha,
            gamma=payload.gamma,
            max_iter=payload.max_iter,
            log_every=payload.log_every,
            seed=payload.seed,
        )
        return TDLearningResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@learning_router.post("/sr", response_model=SRLearningResponse)
def learn_sr(payload: LearningRequest) -> SRLearningResponse:
    try:
        result = run_sr_learning(
            maze=payload.maze,
            rewards=payload.rewards,
            start=payload.start,
            alpha=payload.alpha,
            gamma=payload.gamma,
            max_iter=payload.max_iter,
            log_every=payload.log_every,
            seed=payload.seed,
        )
        return SRLearningResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@learning_router.post("/sr/revalue", response_model=SRRevalueResponse)
def revalue_sr(payload: SRRevalueRequest) -> SRRevalueResponse:
    try:
        result = revalue_from_sr(
            sr_matrix=payload.sr_matrix,
            maze_shape=payload.maze_shape,
            rewards=payload.rewards,
        )
        return SRRevalueResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
