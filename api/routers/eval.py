from __future__ import annotations

from fastapi import APIRouter, HTTPException

from api.schemas.eval import RolloutRequest, RolloutResponse
from api.services.eval_service import run_rollout

eval_router = APIRouter()


@eval_router.post("/rollout", response_model=RolloutResponse)
def rollout(payload: RolloutRequest) -> RolloutResponse:
    try:
        result = run_rollout(
            maze=payload.maze,
            rewards=payload.rewards,
            start=payload.start,
            values=payload.values,
            policy_mode=payload.policy_mode,
            epsilon=payload.epsilon,
            max_steps=payload.max_steps,
            seed=payload.seed,
        )
        return RolloutResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
