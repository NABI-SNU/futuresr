"""커스텀 예외 클래스"""
from fastapi import HTTPException


class SessionNotFoundError(HTTPException):
    """세션을 찾을 수 없음"""
    def __init__(self, session_id: str):
        super().__init__(status_code=404, detail=f"Session {session_id} not found")


class SessionExpiredError(HTTPException):
    """세션이 만료됨"""
    def __init__(self, session_id: str):
        super().__init__(status_code=410, detail=f"Session {session_id} has expired")


class MazeNotFoundError(HTTPException):
    """미로를 찾을 수 없음"""
    def __init__(self, maze_id: str):
        super().__init__(status_code=404, detail=f"Maze {maze_id} not found")


class ExperimentNotFoundError(HTTPException):
    """실험을 찾을 수 없음"""
    def __init__(self, experiment_id: str):
        super().__init__(status_code=404, detail=f"Experiment {experiment_id} not found")


class LearningFailedError(HTTPException):
    """학습 실패"""
    def __init__(self, error_msg: str):
        super().__init__(status_code=500, detail=f"Learning failed: {error_msg}")
