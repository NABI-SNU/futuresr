"""세션 관리 서비스"""
from uuid import uuid4
from typing import Dict
import shutil
import logging

from api.models.session import Session
from api.utils.exceptions import SessionNotFoundError, SessionExpiredError

logger = logging.getLogger(__name__)


class SessionManager:
    """세션 생성, 조회, 삭제 및 정리를 담당하는 클래스"""
    
    def __init__(self):
        self.sessions: Dict[str, Session] = {}
    
    def create_session(self) -> Session:
        """새 세션 생성"""
        session_id = str(uuid4())
        session = Session(session_id=session_id)
        self.sessions[session_id] = session
        logger.info(f"Session created: {session_id}, expires at {session.expires_at}")
        return session
    
    def get_session(self, session_id: str) -> Session:
        """세션 조회 (만료 검증 포함)"""
        if session_id not in self.sessions:
            raise SessionNotFoundError(session_id)
        
        session = self.sessions[session_id]
        if session.is_expired():
            self.delete_session(session_id)
            raise SessionExpiredError(session_id)
        
        return session
    
    def delete_session(self, session_id: str):
        """세션 삭제 및 리소스 정리"""
        session = self.sessions.get(session_id)
        if session:
            # 이미지 디렉토리 삭제
            if session.image_dir.exists():
                shutil.rmtree(session.image_dir, ignore_errors=True)
                logger.info(f"Deleted image directory for session {session_id}")
            
            # 세션 삭제
            del self.sessions[session_id]
            logger.info(f"Session deleted: {session_id}")
    
    def cleanup_expired(self):
        """만료된 세션 일괄 정리"""
        expired = [sid for sid, sess in self.sessions.items() 
                   if sess.is_expired()]
        for sid in expired:
            self.delete_session(sid)
        
        if expired:
            logger.info(f"Cleaned up {len(expired)} expired sessions")
    
    def get_active_session_count(self) -> int:
        """활성 세션 개수 반환"""
        return len(self.sessions)
