"""FastAPI 메인 애플리케이션"""
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가 (가장 먼저 실행)
project_root = Path(__file__).parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
import logging

from api.config import settings
from api.services.session_manager import SessionManager
from api.routers import sessions, maze, learning, visualization

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# 전역 세션 매니저
session_manager = SessionManager()


async def periodic_cleanup():
    """5분마다 만료된 세션 정리"""
    while True:
        await asyncio.sleep(settings.cleanup_interval_seconds)
        session_manager.cleanup_expired()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """앱 시작/종료 시 실행되는 컨텍스트 매니저"""
    # 시작 시: 백그라운드 정리 작업 시작
    logger.info("Starting Future-SR API server")
    logger.info(f"Session TTL: {settings.session_ttl_hours} hours")
    logger.info(f"Cleanup interval: {settings.cleanup_interval_seconds} seconds")
    
    cleanup_task = asyncio.create_task(periodic_cleanup())
    
    try:
        yield
    finally:
        # 종료 시: 정리 작업 중단
        logger.info("Shutting down Future-SR API server")
        cleanup_task.cancel()
        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass


# FastAPI 앱 생성
app = FastAPI(
    title="Future-SR Learning API",
    description="SR/TD Learning API with session management for Hippocampus Future Simulator",
    version="1.0.0",
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 라우터 등록
app.include_router(sessions.router, prefix="/api", tags=["Sessions"])
app.include_router(maze.router, prefix="/api", tags=["Maze"])
app.include_router(learning.router, prefix="/api", tags=["Learning"])
app.include_router(visualization.router, prefix="/api", tags=["Visualization"])


@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "Future-SR Learning API",
        "docs": "/docs",
        "health": "/api/health"
    }


@app.get("/api/health")
async def health_check():
    """헬스 체크"""
    return {
        "status": "healthy",
        "active_sessions": session_manager.get_active_session_count()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
