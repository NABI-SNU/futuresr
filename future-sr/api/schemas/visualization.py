"""시각화 관련 Pydantic 스키마"""
from pydantic import BaseModel, Field
from typing import Dict, Literal


class VisualizationRequest(BaseModel):
    """시각화 요청"""
    viz_type: Literal["maze", "values_history", "sr_matrix", "sr_rows", "all"] = "all"


class VisualizationResponse(BaseModel):
    """시각화 응답"""
    experiment_id: str
    images: Dict[str, str]  # 이미지 타입 -> URL 매핑
