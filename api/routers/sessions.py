"""세션 관련 API 라우터"""
from fastapi import APIRouter, Depends
from typing import List

from api.schemas.session import SessionCreate, SessionResponse, SessionStatus
from api.services.session_manager import SessionManager

router = APIRouter()


def get_session_manager() -> SessionManager:
    """의존성 주입: SessionManager 인스턴스 반환"""
    from api.main import session_manager
    return session_manager


@router.post("/sessions", response_model=SessionResponse, status_code=201)
async def create_session(
    session_create: SessionCreate = SessionCreate(),
    manager: SessionManager = Depends(get_session_manager)
):
    """
    새로운 세션 생성
    
    - 세션 ID는 UUID v4로 자동 생성됩니다
    - 세션은 생성 후 1시간 동안 유효합니다
    """
    session = manager.create_session()
    return SessionResponse(
        session_id=session.session_id,
        created_at=session.created_at,
        expires_at=session.expires_at,
        active_experiments=len(session.experiments)
    )


@router.get("/sessions/{session_id}", response_model=SessionStatus)
async def get_session_status(
    session_id: str,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    세션 상태 조회
    
    - 세션 ID로 세션 정보를 조회합니다
    - 만료된 세션은 410 Gone 에러를 반환합니다
    """
    session = manager.get_session(session_id)
    return SessionStatus(
        session_id=session.session_id,
        status="active",
        experiments=list(session.experiments.keys()),
        mazes=list(session.mazes.keys()),
        expires_at=session.expires_at
    )


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: str,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    세션 삭제
    
    - 세션과 관련된 모든 리소스(이미지 등)를 삭제합니다
    """
    manager.delete_session(session_id)
    return None
