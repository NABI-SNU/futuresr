"""학습 서비스"""
from uuid import uuid4
import time
import numpy as np
import logging
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from api.schemas.learning import LearningRequest
from api.models.experiment import ExperimentData
from api.models.maze import MazeData
from core_AI.SR_learning import SR_learning_base
from core_AI.TD_learning import TD_learning_base
from api.utils.exceptions import LearningFailedError

logger = logging.getLogger(__name__)


class LearningService:
    """SR/TD 학습 실행을 담당하는 클래스"""
    
    @staticmethod
    def run_learning(
        maze_data: MazeData, 
        request: LearningRequest
    ) -> ExperimentData:
        """
        SR/TD 학습 실행
        
        Args:
            maze_data: 미로 데이터
            request: 학습 요청 파라미터
            
        Returns:
            ExperimentData: 학습 결과
        """
        experiment_id = str(uuid4())
        logger.info(f"Starting {request.learning_type} learning for experiment {experiment_id}")
        
        start_time = time.time()
        
        try:
            if request.learning_type == "sr":
                result = LearningService._run_sr_learning(maze_data, request)
            elif request.learning_type == "td":
                result = LearningService._run_td_learning(maze_data, request)
            elif request.learning_type == "both":
                # TODO: SR과 TD 둘 다 실행
                raise NotImplementedError("Both learning type not yet implemented")
            else:
                raise ValueError(f"Unknown learning type: {request.learning_type}")
            
            execution_time = time.time() - start_time
            
            experiment = ExperimentData(
                experiment_id=experiment_id,
                maze_id=maze_data.maze_id,
                learning_type=request.learning_type,
                parameters=request.model_dump(),
                final_values=result['final_values'],
                sr_matrix=result.get('sr_matrix'),
                value_history=result.get('value_history'),
                sr_matrix_history=result.get('sr_matrix_history'),
                execution_time=execution_time
            )
            
            logger.info(f"Experiment {experiment_id} completed in {execution_time:.2f}s")
            return experiment
            
        except Exception as e:
            logger.error(f"Learning failed for experiment {experiment_id}: {str(e)}")
            raise LearningFailedError(str(e))
    
    @staticmethod
    def _run_sr_learning(maze_data: MazeData, request: LearningRequest) -> dict:
        """SR 학습 실행"""
        learner = SR_learning_base(
            maze_data.maze, 
            maze_data.reward,
            values=np.zeros(maze_data.maze.shape)
        )
        
        sr_matrix_history = learner.SR_learning(
            maze_data.start_pos,
            max_iter=request.max_iter,
            alpha=request.alpha,
            gamma=request.gamma
        )
        
        final_values = learner.get_V()
        
        return {
            'final_values': final_values,
            'sr_matrix': learner.sr_matrix,
            'sr_matrix_history': sr_matrix_history,
            'value_history': None
        }
    
    @staticmethod
    def _run_td_learning(maze_data: MazeData, request: LearningRequest) -> dict:
        """TD 학습 실행"""
        learner = TD_learning_base(
            maze_data.maze, 
            maze_data.reward,
            values=np.zeros(maze_data.maze.shape)
        )
        
        value_history = learner.TD_learning(
            maze_data.start_pos,
            max_iter=request.max_iter,
            alpha=request.alpha,
            gamma=request.gamma
        )
        
        final_values = learner.values
        
        return {
            'final_values': final_values,
            'sr_matrix': None,
            'sr_matrix_history': None,
            'value_history': value_history
        }
