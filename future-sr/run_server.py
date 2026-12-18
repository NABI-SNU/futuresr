"""
서버 실행 전 환경 설정
"""
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

print(f"Python path configured. Project root: {project_root}")
print(f"sys.path[0]: {sys.path[0]}")

# 이제 uvicorn으로 서버 실행
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
