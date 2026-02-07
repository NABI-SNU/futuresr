"""미로 관련 Pydantic 스키마"""
from pydantic import BaseModel, Field
from typing import List, Literal


class MazeCreate(BaseModel):
    """미로 생성 요청"""
    maze_type: Literal["generated", "square", "circular", "hexagonal", "hairpin", "multicomp"] = "generated"
    size: int = Field(default=10, ge=5, le=50)
    barrier_type: Literal["horizontal", "diagonal", "random"] = "horizontal"
    reward_num: int = Field(default=1, ge=1, le=5)


class MazeResponse(BaseModel):
    """미로 생성 응답"""
    maze_id: str
    maze_array: List[List[float]]
    reward_array: List[List[float]]
    start_position: List[int]
    preview_image_url: str | None = None
