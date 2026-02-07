"""세션 데이터 모델"""
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict


@dataclass
class Session:
    """세션 데이터 클래스"""
    session_id: str
    created_at: datetime = field(default_factory=datetime.now)
    expires_at: datetime = field(init=False)
    mazes: Dict[str, 'MazeData'] = field(default_factory=dict)
    experiments: Dict[str, 'ExperimentData'] = field(default_factory=dict)
    image_dir: Path = field(init=False)
    
    def __post_init__(self):
        """초기화 후처리"""
        from api.config import settings
        self.expires_at = self.created_at + timedelta(hours=settings.session_ttl_hours)
        self.image_dir = Path(settings.temp_dir) / self.session_id
        self.image_dir.mkdir(parents=True, exist_ok=True)
    
    def is_expired(self) -> bool:
        """세션 만료 여부 확인"""
        return datetime.now() > self.expires_at


# Forward reference를 위한 import
from api.models.maze import MazeData
from api.models.experiment import ExperimentData
