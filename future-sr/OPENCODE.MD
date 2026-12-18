# FastAPI 다중 사용자 SR/TD 학습 백엔드 개발 계획

## 1. 시스템 아키텍처 개요

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ HTTP/REST
       v
┌─────────────────────────────────────┐
│         FastAPI Server              │
│  ┌──────────────────────────────┐   │
│  │   Session Manager            │   │
│  │   (메모리 기반, 1시간 TTL)    │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │   Learning Engine            │   │
│  │   (SR/TD 학습 실행)          │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │   Image Storage              │   │
│  │   (임시 디렉토리)             │   │
│  └──────────────────────────────┘   │
└─────────────────────────────────────┘
       │
       v
┌─────────────────┐
│  core_AI 모듈   │
│  (기존 코드)     │
└─────────────────┘
```

## 2. API 엔드포인트 설계

### 2.1 세션 관리
```
POST   /api/sessions
  → 새로운 세션 생성
  → Response: { "session_id": "uuid-v4", "created_at": "timestamp" }

GET    /api/sessions/{session_id}
  → 세션 상태 조회
  → Response: { "session_id", "status", "experiments": [...], "expires_at" }

DELETE /api/sessions/{session_id}
  → 세션 삭제 (리소스 정리)
  → Response: { "message": "Session deleted" }
```

### 2.2 미로 생성
```
POST   /api/sessions/{session_id}/maze
  → 미로 생성 요청
  → Body: {
      "maze_type": "generated|square|circular|hexagonal|hairpin|multicomp",
      "size": 10,
      "barrier_type": "horizontal|diagonal|random",
      "reward_num": 1
    }
  → Response: {
      "maze_id": "uuid",
      "maze_array": [[...]],
      "reward_array": [[...]],
      "start_position": [x, y],
      "preview_image_url": "/api/sessions/{sid}/images/{maze_id}_preview.png"
    }
```

### 2.3 학습 실행
```
POST   /api/sessions/{session_id}/learn
  → SR/TD 학습 실행 (동기)
  → Body: {
      "maze_id": "uuid",
      "learning_type": "sr|td|both",
      "max_iter": 500,
      "alpha": 0.1,
      "gamma": 0.9
    }
  → Response: {
      "experiment_id": "uuid",
      "learning_type": "sr",
      "status": "completed",
      "final_values": [[...]],
      "history_length": 10,
      "execution_time": 2.5
    }
```

### 2.4 학습 결과 조회
```
GET    /api/sessions/{session_id}/experiments/{experiment_id}
  → 실험 결과 조회
  → Response: {
      "experiment_id": "uuid",
      "maze_id": "uuid",
      "learning_type": "sr",
      "parameters": {...},
      "results": {
        "final_values": [[...]],
        "sr_matrix": [[...]] (SR만 해당),
        "value_history": [[...], [...]]
      },
      "created_at": "timestamp"
    }
```

### 2.5 시각화 이미지
```
GET    /api/sessions/{session_id}/visualize/{experiment_id}
  → 시각화 생성
  → Query: viz_type=maze|values_history|sr_matrix|sr_rows
  → Response: {
      "images": {
        "maze": "/api/sessions/{sid}/images/{eid}_maze.png",
        "sr_matrix_history": "/api/sessions/{sid}/images/{eid}_sr_matrix.png",
        "sr_rows": "/api/sessions/{sid}/images/{eid}_sr_rows.png"
      }
    }

GET    /api/sessions/{session_id}/images/{filename}
  → 이미지 파일 다운로드
  → Response: PNG 파일 스트림 (Content-Type: image/png)
```

### 2.6 헬스체크
```
GET    /api/health
  → 서버 상태 확인
  → Response: { "status": "healthy", "active_sessions": 5 }
```

## 3. 세션 관리 시스템 설계

### 3.1 세션 데이터 구조
```python
class Session:
    session_id: str          # UUID v4
    created_at: datetime     # 생성 시간
    expires_at: datetime     # 생성 시간 + 1시간
    mazes: Dict[str, Maze]   # maze_id -> Maze 객체
    experiments: Dict[str, Experiment]  # experiment_id -> Experiment 결과
    image_dir: Path          # 이미지 저장 경로 (temp/{session_id}/)
```

### 3.2 세션 스토리지
- 메모리 기반 딕셔너리 (`sessions: Dict[str, Session] = {}`)
- 백그라운드 작업: 만료된 세션 정리 (5분마다 실행)

### 3.3 이미지 저장 구조
```
temp/
├── {session_id_1}/
│   ├── {maze_id}_preview.png
│   ├── {experiment_id}_maze.png
│   ├── {experiment_id}_sr_matrix.png
│   ├── {experiment_id}_sr_rows.png
│   └── {experiment_id}_values_history.png
└── {session_id_2}/
    └── ...
```

### 3.4 세션 생명주기
1. POST /api/sessions → UUID 생성 → 세션 객체 생성 (expires_at = now + 1시간)
2. 학습/시각화 요청 시 → session_id 유효성 검증 → 만료 여부 확인
3. 만료 또는 DELETE 요청 시 → temp/{session_id}/ 삭제 → 세션 제거

## 4. 프로젝트 파일 구조

```
future-sr/
├── core_AI/                    # 기존 코드 (수정 없음)
│   ├── maze.py
│   ├── TD_learning.py
│   ├── SR_learning.py
│   ├── visualize.py
│   └── run.py
│
├── api/                        # 새로 추가할 FastAPI 백엔드
│   ├── __init__.py
│   ├── main.py                 # FastAPI 앱 진입점
│   ├── config.py               # 설정 (CORS, 세션 TTL 등)
│   │
│   ├── models/                 # 데이터 모델
│   │   ├── __init__.py
│   │   ├── session.py          # Session 클래스
│   │   ├── maze.py             # Maze 데이터 클래스
│   │   └── experiment.py       # Experiment 결과 클래스
│   │
│   ├── schemas/                # Pydantic 스키마 (요청/응답)
│   │   ├── __init__.py
│   │   ├── session.py          # SessionCreate, SessionResponse
│   │   ├── maze.py             # MazeCreate, MazeResponse
│   │   ├── learning.py         # LearningRequest, LearningResponse
│   │   └── visualization.py    # VisualizationResponse
│   │
│   ├── services/               # 비즈니스 로직
│   │   ├── __init__.py
│   │   ├── session_manager.py  # 세션 CRUD 및 정리
│   │   ├── maze_service.py     # 미로 생성 로직
│   │   ├── learning_service.py # SR/TD 학습 실행
│   │   └── viz_service.py      # 시각화 생성 로직
│   │
│   ├── routers/                # API 라우터
│   │   ├── __init__.py
│   │   ├── sessions.py         # 세션 관련 엔드포인트
│   │   ├── maze.py             # 미로 생성 엔드포인트
│   │   ├── learning.py         # 학습 실행 엔드포인트
│   │   └── visualization.py    # 시각화 엔드포인트
│   │
│   ├── utils/                  # 유틸리티
│   │   ├── __init__.py
│   │   ├── validators.py       # 입력 검증
│   │   ├── converters.py       # numpy ↔ list 변환
│   │   └── exceptions.py       # 커스텀 예외
│   │
│   └── temp/                   # 임시 이미지 저장 (gitignore)
│       └── {session_id}/
│
├── tests/                      # 테스트 (선택 사항)
│   ├── __init__.py
│   ├── test_sessions.py
│   ├── test_learning.py
│   └── test_visualization.py
│
├── requirements.txt            # Python 의존성
├── .env                        # 환경 변수 (선택)
├── .gitignore                  # temp/, __pycache__, .env 추가
└── README_API.md               # API 문서
```

## 5. 필요한 패키지 및 의존성

### requirements.txt
```txt
# 기존 의존성
numpy>=1.24.0
matplotlib>=3.7.0
seaborn>=0.12.0

# FastAPI 관련
fastapi>=0.104.0
uvicorn[standard]>=0.24.0
python-multipart>=0.0.6

# 데이터 검증
pydantic>=2.0.0
pydantic-settings>=2.0.0

# 유틸리티
python-dotenv>=1.0.0

# 개발/테스트 (선택 사항)
pytest>=7.4.0
httpx>=0.25.0  # FastAPI 테스트용
```

## 6. 구현 순서

1. **기본 구조 생성** (1-2시간)
   - 디렉토리 구조 생성
   - requirements.txt 작성 및 설치
   - 기본 main.py 및 config.py 작성

2. **데이터 모델 구현** (1시간)
   - Pydantic 스키마 작성
   - 내부 데이터 클래스 작성

3. **세션 관리 구현** (2시간)
   - SessionManager 클래스
   - 세션 CRUD 엔드포인트
   - 만료 정리 로직

4. **미로 생성 기능** (1-2시간)
   - MazeService 구현
   - 미로 생성 엔드포인트
   - 프리뷰 이미지 생성

5. **학습 기능 구현** (2-3시간)
   - LearningService 구현
   - SR/TD 학습 엔드포인트
   - 결과 저장 및 조회

6. **시각화 기능** (2시간)
   - VizService 구현
   - 이미지 생성 엔드포인트
   - 정적 파일 서빙

7. **테스트 및 디버깅** (2-3시간)
   - 각 엔드포인트 테스트
   - 에러 케이스 처리
   - 성능 확인

**예상 총 소요 시간: 11-15시간**

## 7. 실행 방법

### 서버 시작
```bash
# 개발 모드 (hot reload)
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000

# 프로덕션 모드
uvicorn api.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### API 문서 접속
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### 사용 예시 (curl)
```bash
# 1. 세션 생성
SESSION_ID=$(curl -X POST http://localhost:8000/api/sessions | jq -r '.session_id')

# 2. 미로 생성
MAZE_ID=$(curl -X POST http://localhost:8000/api/sessions/$SESSION_ID/maze \
  -H "Content-Type: application/json" \
  -d '{"maze_type":"generated","size":10,"barrier_type":"horizontal","reward_num":2}' \
  | jq -r '.maze_id')

# 3. SR 학습 실행
EXPERIMENT_ID=$(curl -X POST http://localhost:8000/api/sessions/$SESSION_ID/learn \
  -H "Content-Type: application/json" \
  -d "{\"maze_id\":\"$MAZE_ID\",\"learning_type\":\"sr\",\"max_iter\":500}" \
  | jq -r '.experiment_id')

# 4. 시각화 생성
curl http://localhost:8000/api/sessions/$SESSION_ID/visualize/$EXPERIMENT_ID

# 5. 이미지 다운로드
curl http://localhost:8000/api/sessions/$SESSION_ID/images/${EXPERIMENT_ID}_maze.png \
  --output result.png
```

## 8. 최종 체크리스트

- [ ] FastAPI 앱 구조 생성
- [ ] 세션 관리 시스템 구현
- [ ] 미로 생성 API 구현
- [ ] SR/TD 학습 API 구현
- [ ] 시각화 API 구현
- [ ] 이미지 파일 서빙 설정
- [ ] 만료된 세션 자동 정리
- [ ] CORS 설정
- [ ] API 문서 확인 (Swagger)
- [ ] 에러 핸들링
- [ ] 로깅 설정
- [ ] .gitignore 업데이트 (temp/, .env)
- [ ] README_API.md 작성
