"""미로 생성 서비스"""
from uuid import uuid4
import numpy as np
import logging
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from api.schemas.maze import MazeCreate
from api.models.maze import MazeData
from core_AI.maze import MazeGenerator, square_maze, circular_maze, hexagonal_maze, hairpin_maze, multicomp_maze

logger = logging.getLogger(__name__)


class MazeService:
    """미로 생성 로직을 담당하는 클래스"""
    
    @staticmethod
    def create_maze(config: MazeCreate) -> MazeData:
        """
        미로 생성
        
        Args:
            config: 미로 생성 설정
            
        Returns:
            MazeData: 생성된 미로 데이터
        """
        maze_id = str(uuid4())
        logger.info(f"Creating maze {maze_id} with type {config.maze_type}")
        
        if config.maze_type == "generated":
            # 자동 생성 미로
            mg = MazeGenerator(config.size)
            maze, r, s_0 = mg.generate_maze(
                barrier_type=config.barrier_type,
                reward_num=config.reward_num
            )
        elif config.maze_type == "square":
            maze = square_maze(config.size)
            r, s_0 = MazeService._add_rewards(maze, config.reward_num)
        elif config.maze_type == "circular":
            maze = circular_maze(config.size)
            r, s_0 = MazeService._add_rewards(maze, config.reward_num)
        elif config.maze_type == "hexagonal":
            maze = hexagonal_maze(config.size)
            r, s_0 = MazeService._add_rewards(maze, config.reward_num)
        elif config.maze_type == "hairpin":
            maze = hairpin_maze()
            r, s_0 = MazeService._add_rewards(maze, config.reward_num)
        elif config.maze_type == "multicomp":
            maze = multicomp_maze()
            r, s_0 = MazeService._add_rewards(maze, config.reward_num)
        else:
            raise ValueError(f"Unknown maze type: {config.maze_type}")
        
        logger.info(f"Maze {maze_id} created successfully, shape: {maze.shape}")
        
        return MazeData(
            maze_id=maze_id,
            maze=maze,
            reward=r,
            start_pos=s_0,
            config=config.model_dump()
        )
    
    @staticmethod
    def _add_rewards(maze: np.ndarray, reward_num: int) -> tuple:
        """
        미로에 보상 추가 (사전 정의된 미로용)
        
        Args:
            maze: 미로 배열
            reward_num: 추가할 보상 개수
            
        Returns:
            tuple: (reward_array, start_position)
        """
        rows, cols = maze.shape
        r = np.zeros((rows, cols))
        
        # 자유 공간 찾기
        free_spaces = np.argwhere(maze == 1)
        
        if len(free_spaces) == 0:
            raise ValueError("No free spaces in maze")
        
        # 무작위로 보상 배치
        num_rewards = min(reward_num, len(free_spaces))
        reward_indices = np.random.choice(len(free_spaces), num_rewards, replace=False)
        
        for idx in reward_indices:
            pos = free_spaces[idx]
            # 보상과 처벌을 무작위로
            r[pos[0], pos[1]] = np.random.choice([1, -1])
        
        # 시작 위치 선택 (보상이 없는 자유 공간)
        available_starts = [pos for pos in free_spaces if r[pos[0], pos[1]] == 0]
        if len(available_starts) == 0:
            # 보상이 모든 공간에 있다면 아무 곳이나
            s_0 = free_spaces[np.random.randint(len(free_spaces))]
        else:
            s_0 = available_starts[np.random.randint(len(available_starts))]
        
        return r, s_0
