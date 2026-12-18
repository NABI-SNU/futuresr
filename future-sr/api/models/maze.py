"""미로 데이터 모델"""
from dataclasses import dataclass
from typing import Dict, Any
import numpy as np


@dataclass
class MazeData:
    """미로 데이터 클래스"""
    maze_id: str
    maze: np.ndarray  # 2D array: 1 = free, 0 = barrier
    reward: np.ndarray  # 2D array: reward values
    start_pos: np.ndarray  # [row, col]
    config: Dict[str, Any]  # 생성 파라미터 저장
