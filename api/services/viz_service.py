"""시각화 서비스"""
import matplotlib
matplotlib.use('Agg')  # GUI 없는 백엔드 사용
import matplotlib.pyplot as plt
from pathlib import Path
import logging
import numpy as np
import sys

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from api.models.session import Session
from api.models.experiment import ExperimentData
from api.models.maze import MazeData
from core_AI.visualize import plot_maze_barrier_free_start, plot_values_history, plot_sr_matrix_history, plot_sr_rows_on_maze

logger = logging.getLogger(__name__)


class VizService:
    """시각화 이미지 생성을 담당하는 클래스"""
    
    @staticmethod
    def generate_visualizations(
        session: Session,
        experiment: ExperimentData,
        maze: MazeData,
        viz_type: str = "all"
    ) -> dict:
        """
        시각화 이미지 생성
        
        Args:
            session: 세션 객체
            experiment: 실험 데이터
            maze: 미로 데이터
            viz_type: 생성할 시각화 타입
            
        Returns:
            dict: 이미지 타입 -> URL 매핑
        """
        image_urls = {}
        base_path = session.image_dir
        session_id = session.session_id
        experiment_id = experiment.experiment_id
        
        logger.info(f"Generating visualizations for experiment {experiment_id}, type: {viz_type}")
        
        try:
            # 미로 구조 시각화
            if viz_type in ["maze", "all"]:
                filename = f"{experiment_id}_maze.png"
                filepath = base_path / filename
                plot_maze_barrier_free_start(maze.maze, maze.reward, maze.start_pos)
                plt.savefig(filepath, bbox_inches='tight', dpi=100)
                plt.close()
                image_urls["maze"] = f"/api/sessions/{session_id}/images/{filename}"
                logger.info(f"Generated maze visualization: {filename}")
            
            # 가치 함수 히스토리 (TD 학습)
            if viz_type in ["values_history", "all"] and experiment.value_history:
                filename = f"{experiment_id}_values_history.png"
                filepath = base_path / filename
                plot_values_history(maze.maze, maze.reward, experiment.value_history)
                plt.savefig(filepath, bbox_inches='tight', dpi=100)
                plt.close()
                image_urls["values_history"] = f"/api/sessions/{session_id}/images/{filename}"
                logger.info(f"Generated values history visualization: {filename}")
            
            # SR 행렬 히스토리
            if viz_type in ["sr_matrix", "all"] and experiment.sr_matrix_history:
                filename = f"{experiment_id}_sr_matrix.png"
                filepath = base_path / filename
                plot_sr_matrix_history(maze.maze, experiment.sr_matrix_history, name="")
                plt.savefig(filepath, bbox_inches='tight', dpi=100)
                plt.close()
                image_urls["sr_matrix"] = f"/api/sessions/{session_id}/images/{filename}"
                logger.info(f"Generated SR matrix visualization: {filename}")
            
            # SR 행렬 행 투영
            if viz_type in ["sr_rows", "all"] and experiment.sr_matrix is not None:
                filename = f"{experiment_id}_sr_rows.png"
                filepath = base_path / filename
                
                # 시각화할 행 선택 (미로 크기에 따라 조정)
                n_states = experiment.sr_matrix.shape[0]
                row_indices = [0, n_states//4, n_states//2, 3*n_states//4]
                
                plot_sr_rows_on_maze(maze.maze, experiment.sr_matrix, name="", row_indices=row_indices)
                plt.savefig(filepath, bbox_inches='tight', dpi=100)
                plt.close()
                image_urls["sr_rows"] = f"/api/sessions/{session_id}/images/{filename}"
                logger.info(f"Generated SR rows visualization: {filename}")
            
        except Exception as e:
            logger.error(f"Visualization generation failed: {str(e)}")
            raise
        
        return image_urls
