"""미로 관련 API 라우터"""
from fastapi import APIRouter, Depends

from api.schemas.maze import MazeCreate, MazeResponse
from api.services.session_manager import SessionManager
from api.services.maze_service import MazeService
from api.utils.converters import numpy_to_list

router = APIRouter()


def get_session_manager() -> SessionManager:
    """의존성 주입: SessionManager 인스턴스 반환"""
    from api.main import session_manager
    return session_manager


@router.post("/sessions/{session_id}/maze", response_model=MazeResponse, status_code=201)
async def create_maze(
    session_id: str,
    maze_config: MazeCreate,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    미로 생성
    
    - 지정된 세션에 새로운 미로를 생성합니다
    - 미로 타입: generated, square, circular, hexagonal, hairpin, multicomp
    - 생성된 미로는 세션에 저장됩니다
    """
    # 세션 검증
    session = manager.get_session(session_id)
    
    # 미로 생성
    maze_data = MazeService.create_maze(maze_config)
    
    # 세션에 저장
    session.mazes[maze_data.maze_id] = maze_data
    
    # 응답 생성
    return MazeResponse(
        maze_id=maze_data.maze_id,
        maze_array=numpy_to_list(maze_data.maze),
        reward_array=numpy_to_list(maze_data.reward),
        start_position=numpy_to_list(maze_data.start_pos),
        preview_image_url=None  # TODO: 프리뷰 이미지 생성
    )


@router.get("/sessions/{session_id}/mazes/{maze_id}", response_model=MazeResponse)
async def get_maze(
    session_id: str,
    maze_id: str,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    미로 조회
    
    - 세션에 저장된 미로 정보를 조회합니다
    """
    from api.utils.exceptions import MazeNotFoundError
    
    session = manager.get_session(session_id)
    
    if maze_id not in session.mazes:
        raise MazeNotFoundError(maze_id)
    
    maze_data = session.mazes[maze_id]
    
    return MazeResponse(
        maze_id=maze_data.maze_id,
        maze_array=numpy_to_list(maze_data.maze),
        reward_array=numpy_to_list(maze_data.reward),
        start_position=numpy_to_list(maze_data.start_pos),
        preview_image_url=None
    )
