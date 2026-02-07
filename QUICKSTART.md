# Future-SR API 서버 빠른 시작 가이드

## 1. 의존성 설치

```bash
pip install -r requirements.txt
```

만약 `cp949` 인코딩 에러가 발생하면 아래 명령어를 사용하세요:
```bash
pip install numpy matplotlib seaborn fastapi uvicorn[standard] pydantic pydantic-settings python-dotenv
```

## 2. 서버 실행

### 방법 1: Python 스크립트 사용 (권장)
```bash
python run_server.py
```

### 방법 2: uvicorn 직접 실행
```bash
# Windows
set PYTHONPATH=%CD%
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000

# Linux/Mac
export PYTHONPATH=$PWD
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### 방법 3: 배치 파일 사용 (Windows)
```bash
start_server.bat
```

## 3. API 문서 확인

서버 실행 후 브라우저에서 아래 URL 접속:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 4. 간단한 테스트

```bash
# 헬스 체크
curl http://localhost:8000/api/health

# 세션 생성
curl -X POST http://localhost:8000/api/sessions -H "Content-Type: application/json" -d "{}"
```

## 문제 해결

### ModuleNotFoundError: No module named 'core_AI'

**원인**: Python이 프로젝트 루트를 찾지 못함

**해결**: `run_server.py`를 사용하거나 PYTHONPATH 설정
```bash
# Windows
set PYTHONPATH=%CD%

# Linux/Mac  
export PYTHONPATH=$PWD
```

### ImportError: cannot import name 'BaseSettings'

**원인**: pydantic-settings 미설치

**해결**:
```bash
pip install pydantic-settings
```

## 전체 워크플로우 테스트

Linux/Mac:
```bash
bash test_api.sh
```

Windows PowerShell:
```powershell
# 수동으로 각 단계 실행
curl -X POST http://localhost:8000/api/sessions
# ... (나머지 단계)
```

자세한 API 사용법은 `README_API.md`를 참조하세요.
