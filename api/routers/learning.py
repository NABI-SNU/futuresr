"""학습 관련 API 라우터"""
from fastapi import APIRouter, Depends

from api.schemas.learning import LearningRequest, LearningResponse, ExperimentDetail
from api.services.session_manager import SessionManager
from api.services.learning_service import LearningService
from api.utils.converters import numpy_to_list, serialize_numpy
from api.utils.exceptions import MazeNotFoundError, ExperimentNotFoundError

router = APIRouter()


def get_session_manager() -> SessionManager:
    """의존성 주입: SessionManager 인스턴스 반환"""
    from api.main import session_manager
    return session_manager


@router.post("/sessions/{session_id}/learn", response_model=LearningResponse, status_code=201)
async def run_learning(
    session_id: str,
    learning_request: LearningRequest,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    학습 실행
    
    - 지정된 미로에서 SR/TD 학습을 실행합니다
    - 학습은 동기적으로 실행되며, 완료될 때까지 대기합니다
    - 학습 결과는 세션에 저장됩니다
    """
    # 세션 검증
    session = manager.get_session(session_id)
    
    # 미로 검증
    if learning_request.maze_id not in session.mazes:
        raise MazeNotFoundError(learning_request.maze_id)
    
    maze_data = session.mazes[learning_request.maze_id]
    
    # 학습 실행
    experiment = LearningService.run_learning(maze_data, learning_request)
    
    # 세션에 저장
    session.experiments[experiment.experiment_id] = experiment
    
    # 응답 생성
    history_length = 0
    if experiment.value_history:
        history_length = len(experiment.value_history)
    elif experiment.sr_matrix_history:
        history_length = len(experiment.sr_matrix_history)
    
    return LearningResponse(
        experiment_id=experiment.experiment_id,
        learning_type=experiment.learning_type,
        status="completed",
        final_values=numpy_to_list(experiment.final_values),
        history_length=history_length,
        execution_time=experiment.execution_time,
        error=None
    )


@router.get("/sessions/{session_id}/experiments/{experiment_id}", response_model=ExperimentDetail)
async def get_experiment(
    session_id: str,
    experiment_id: str,
    manager: SessionManager = Depends(get_session_manager)
):
    """
    실험 결과 조회
    
    - 완료된 학습 실험의 상세 결과를 조회합니다
    - SR 학습의 경우 SR 행렬도 포함됩니다
    """
    session = manager.get_session(session_id)
    
    if experiment_id not in session.experiments:
        raise ExperimentNotFoundError(experiment_id)
    
    experiment = session.experiments[experiment_id]
    
    # 결과 데이터 직렬화
    results = {
        'final_values': numpy_to_list(experiment.final_values)
    }
    
    if experiment.sr_matrix is not None:
        results['sr_matrix'] = numpy_to_list(experiment.sr_matrix)
    
    if experiment.value_history:
        results['value_history'] = serialize_numpy(experiment.value_history)
    
    if experiment.sr_matrix_history:
        results['sr_matrix_history'] = serialize_numpy(experiment.sr_matrix_history)
    
    return ExperimentDetail(
        experiment_id=experiment.experiment_id,
        maze_id=experiment.maze_id,
        learning_type=experiment.learning_type,
        parameters=experiment.parameters,
        results=results,
        created_at=experiment.created_at
    )
