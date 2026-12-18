"""실험 데이터 모델"""
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, Any, List
import numpy as np


@dataclass
class ExperimentData:
    """실험 결과 데이터 클래스"""
    experiment_id: str
    maze_id: str
    learning_type: str  # "sr" | "td" | "both"
    parameters: Dict[str, Any]  # max_iter, alpha, gamma 등
    final_values: np.ndarray  # 최종 가치 함수
    sr_matrix: np.ndarray | None = None  # SR인 경우만
    value_history: List | None = None  # 가치 함수 히스토리
    sr_matrix_history: List | None = None  # SR 행렬 히스토리
    execution_time: float = 0.0  # 초 단위
    created_at: datetime = field(default_factory=datetime.now)
