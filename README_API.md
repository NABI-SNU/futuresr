# Future-SR Learning API 문서

FastAPI 기반의 SR/TD 학습 백엔드 API입니다. 여러 사용자가 세션 ID를 통해 각자의 미로 생성 및 학습을 진행할 수 있습니다.

## 서버 실행

### 개발 모드
```bash
# 의존성 설치
pip install -r requirements.txt

# 서버 시작 (hot reload 활성화)
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### 프로덕션 모드
```bash
uvicorn api.main:app --host 0.0.0.0 --port 8000 --workers 4
```

## API 문서

서버 실행 후 아래 URL에서 대화형 API 문서를 확인할 수 있습니다:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 사용 예시

### 1. 세션 생성
```bash
curl -X POST http://localhost:8000/api/sessions \
  -H "Content-Type: application/json" \
  -d '{}'
```

**응답 예시:**
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "created_at": "2024-01-01T00:00:00",
  "expires_at": "2024-01-01T01:00:00",
  "active_experiments": 0
}
```

### 2. 미로 생성
```bash
curl -X POST http://localhost:8000/api/sessions/{session_id}/maze \
  -H "Content-Type: application/json" \
  -d '{
    "maze_type": "generated",
    "size": 10,
    "barrier_type": "horizontal",
    "reward_num": 2
  }'
```

**응답 예시:**
```json
{
  "maze_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "maze_array": [[1, 1, 1, ...], ...],
  "reward_array": [[0, 0, 1, ...], ...],
  "start_position": [2, 3],
  "preview_image_url": null
}
```

### 3. SR 학습 실행
```bash
curl -X POST http://localhost:8000/api/sessions/{session_id}/learn \
  -H "Content-Type: application/json" \
  -d '{
    "maze_id": "{maze_id}",
    "learning_type": "sr",
    "max_iter": 500,
    "alpha": 0.1,
    "gamma": 0.9
  }'
```

**응답 예시:**
```json
{
  "experiment_id": "a1b2c3d4-5678-90ab-cdef-1234567890ab",
  "learning_type": "sr",
  "status": "completed",
  "final_values": [[0.5, 0.3, ...], ...],
  "history_length": 10,
  "execution_time": 2.5,
  "error": null
}
```

### 4. 시각화 생성
```bash
curl -X GET "http://localhost:8000/api/sessions/{session_id}/visualize/{experiment_id}?viz_type=all"
```

**응답 예시:**
```json
{
  "experiment_id": "a1b2c3d4-5678-90ab-cdef-1234567890ab",
  "images": {
    "maze": "/api/sessions/{session_id}/images/{experiment_id}_maze.png",
    "sr_matrix": "/api/sessions/{session_id}/images/{experiment_id}_sr_matrix.png",
    "sr_rows": "/api/sessions/{session_id}/images/{experiment_id}_sr_rows.png"
  }
}
```

### 5. 이미지 다운로드
```bash
curl http://localhost:8000/api/sessions/{session_id}/images/{experiment_id}_maze.png \
  --output maze.png
```

### 6. 세션 상태 조회
```bash
curl http://localhost:8000/api/sessions/{session_id}
```

### 7. 세션 삭제
```bash
curl -X DELETE http://localhost:8000/api/sessions/{session_id}
```

## 엔드포인트 요약

### 세션 관리
- `POST /api/sessions` - 새 세션 생성
- `GET /api/sessions/{session_id}` - 세션 상태 조회
- `DELETE /api/sessions/{session_id}` - 세션 삭제

### 미로
- `POST /api/sessions/{session_id}/maze` - 미로 생성
- `GET /api/sessions/{session_id}/mazes/{maze_id}` - 미로 조회

### 학습
- `POST /api/sessions/{session_id}/learn` - 학습 실행
- `GET /api/sessions/{session_id}/experiments/{experiment_id}` - 실험 결과 조회

### 시각화
- `GET /api/sessions/{session_id}/visualize/{experiment_id}` - 시각화 생성
- `GET /api/sessions/{session_id}/images/{filename}` - 이미지 다운로드

### 헬스체크
- `GET /api/health` - 서버 상태 확인

## 설정

`.env` 파일을 생성하여 설정을 커스터마이징할 수 있습니다:

```env
SESSION_TTL_HOURS=1
CLEANUP_INTERVAL_SECONDS=300
MAX_MAZE_SIZE=50
MAX_ITERATIONS=5000
TEMP_DIR=api/temp
```

## 에러 코드

- `200` - 성공
- `201` - 생성 성공
- `204` - 삭제 성공 (응답 본문 없음)
- `404` - 리소스를 찾을 수 없음
- `410` - 세션 만료
- `500` - 서버 내부 오류

## 세션 관리

- 세션은 생성 후 **1시간** 동안 유효합니다
- 만료된 세션은 **5분마다** 자동으로 정리됩니다
- 세션 삭제 시 관련된 모든 리소스(이미지 등)가 함께 삭제됩니다

## 미로 타입

- `generated` - 자동 생성 미로 (barrier_type 지정 가능)
- `square` - 정사각형 오픈 필드
- `circular` - 원형 미로
- `hexagonal` - 육각형 미로
- `hairpin` - 헤어핀 미로 (5x5)
- `multicomp` - 다중 구획 미로 (20x20)

## 학습 타입

- `sr` - Successor Representation 학습
- `td` - Temporal Difference 학습
- `both` - SR과 TD 모두 실행 (미구현)

## 시각화 타입

- `maze` - 미로 구조 시각화
- `values_history` - 가치 함수 진화 (TD)
- `sr_matrix` - SR 행렬 진화 (SR)
- `sr_rows` - SR 행렬 행 투영 (SR)
- `all` - 모든 시각화

## 완전한 워크플로우 예시 (Bash)

```bash
#!/bin/bash

# 1. 세션 생성
SESSION_ID=$(curl -s -X POST http://localhost:8000/api/sessions | jq -r '.session_id')
echo "Session created: $SESSION_ID"

# 2. 미로 생성
MAZE_ID=$(curl -s -X POST http://localhost:8000/api/sessions/$SESSION_ID/maze \
  -H "Content-Type: application/json" \
  -d '{"maze_type":"generated","size":10,"barrier_type":"horizontal","reward_num":2}' \
  | jq -r '.maze_id')
echo "Maze created: $MAZE_ID"

# 3. SR 학습 실행
EXPERIMENT_ID=$(curl -s -X POST http://localhost:8000/api/sessions/$SESSION_ID/learn \
  -H "Content-Type: application/json" \
  -d "{\"maze_id\":\"$MAZE_ID\",\"learning_type\":\"sr\",\"max_iter\":500}" \
  | jq -r '.experiment_id')
echo "Experiment completed: $EXPERIMENT_ID"

# 4. 시각화 생성
curl -s "http://localhost:8000/api/sessions/$SESSION_ID/visualize/$EXPERIMENT_ID" | jq

# 5. 이미지 다운로드
curl http://localhost:8000/api/sessions/$SESSION_ID/images/${EXPERIMENT_ID}_maze.png \
  --output maze.png
curl http://localhost:8000/api/sessions/$SESSION_ID/images/${EXPERIMENT_ID}_sr_matrix.png \
  --output sr_matrix.png
curl http://localhost:8000/api/sessions/$SESSION_ID/images/${EXPERIMENT_ID}_sr_rows.png \
  --output sr_rows.png

echo "Images downloaded: maze.png, sr_matrix.png, sr_rows.png"
```

## 라이선스

이 프로젝트는 기존 future-sr 프로젝트의 라이선스를 따릅니다.
