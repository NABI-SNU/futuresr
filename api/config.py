"""FastAPI 애플리케이션 설정"""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """애플리케이션 설정"""
    
    # 세션 설정
    session_ttl_hours: int = 1
    cleanup_interval_seconds: int = 300  # 5분
    
    # 미로 생성 제한
    max_maze_size: int = 50
    min_maze_size: int = 5
    max_reward_num: int = 5
    
    # 학습 설정 제한
    max_iterations: int = 5000
    min_iterations: int = 100
    
    # 임시 파일 저장 경로
    temp_dir: str = "api/temp"
    
    # CORS 설정
    cors_origins: list[str] = ["*"]
    
    class Config:
        env_file = ".env"


settings = Settings()
