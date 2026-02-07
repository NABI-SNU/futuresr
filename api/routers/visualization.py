"""시각화 관련 API 라우터"""
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from pathlib import Path

from api.schemas.visualization import VisualizationRequest, VisualizationResponse
from api.services.session_manager import SessionManager
from api.services.viz_service import VizService
from api.utils.exceptions import MazeNotFoundError, ExperimentNotFoundError

router = APIRouter()


def get_session_manager() -> SessionManager:
    """의존성 주입: SessionManager 인스턴스 반환"""
    from api.main import session_manager
    return session_manager


@router.get("/sessions/{session_id}/visualize/{experiment_id}", response_model=VisualizationResponse)
async def generate_visualization(
    session_id: str,
    experiment_id: str,
    viz_request: VisualizationRequest = VisualizationRequest(),
    manager: SessionManager = Depends(get_session_manager)
):
    """
    시각화 생성
    
    - 실험 결과에 대한 시각화 이미지를 생성합니다
    - viz_type: maze, values_history, sr_matrix, sr_rows, all
    - 생성된 이미지는 세션 디렉토리에 저장됩니다
    """
    session = manager.get_session(session_id)
    
    # 실험 검증
    if experiment_id not in session.experiments:
        raise ExperimentNotFoundError(experiment_id)
    
    experiment = session.experiments[experiment_id]
    
    # 미로 검증
    if experiment.maze_id not in session.mazes:
        raise MazeNotFoundError(experiment.maze_id)
    
    maze = session.mazes[experiment.maze_id]
    
    # 시각화 생성
    image_urls = VizService.generate_visualizations(
        session=session,
        experiment=experiment,
        maze=maze,
        viz_type=viz_request.viz_type
    )
    
    return VisualizationResponse(
        experiment_id=experiment_id,
        images=image_urls
    )


@router.get("/sessions/{session_id}/images/{filename}")
async def get_image(
    session_id: str,
    filename: str,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    이미지 파일 다운로드
    
    - 생성된 시각화 이미지를 다운로드합니다
    - PNG 형식으로 반환됩니다
    """
    from fastapi import HTTPException
    
    session = manager.get_session(session_id)
    
    # 파일 경로 검증
    filepath = session.image_dir / filename
    
    if not filepath.exists():
        raise HTTPException(status_code=404, detail=f"Image {filename} not found")
    
    # 보안: 경로 traversal 방지
    if not filepath.is_relative_to(session.image_dir):
        raise HTTPException(status_code=403, detail="Access denied")
    
    return FileResponse(
        path=filepath,
        media_type="image/png",
        filename=filename
    )
