"""세션 관련 Pydantic 스키마"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import List


class SessionCreate(BaseModel):
    """세션 생성 요청 (빈 바디)"""
    pass


class SessionResponse(BaseModel):
    """세션 생성 응답"""
    session_id: str
    created_at: datetime
    expires_at: datetime
    active_experiments: int = 0


class SessionStatus(BaseModel):
    """세션 상태 조회 응답"""
    session_id: str
    status: str  # "active" | "expired"
    experiments: List[str]  # experiment_id 목록
    mazes: List[str]  # maze_id 목록
    expires_at: datetime
