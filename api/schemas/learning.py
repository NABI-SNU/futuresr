"""학습 관련 Pydantic 스키마"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Dict, Any, Literal


class LearningRequest(BaseModel):
    """학습 실행 요청"""
    maze_id: str
    learning_type: Literal["sr", "td", "both"] = "sr"
    max_iter: int = Field(default=500, ge=100, le=5000)
    alpha: float = Field(default=0.1, ge=0.01, le=1.0)
    gamma: float = Field(default=0.9, ge=0.0, le=1.0)


class LearningResponse(BaseModel):
    """학습 실행 응답"""
    experiment_id: str
    learning_type: str
    status: str  # "completed" | "failed"
    final_values: List[List[float]]
    history_length: int
    execution_time: float  # 초 단위
    error: str | None = None


class ExperimentDetail(BaseModel):
    """실험 상세 정보"""
    experiment_id: str
    maze_id: str
    learning_type: str
    parameters: Dict[str, Any]
    results: Dict[str, Any]  # final_values, sr_matrix, value_history 등
    created_at: datetime
