#!/bin/bash
# API 테스트 스크립트

API_URL="http://localhost:8000"

echo "=== Future-SR API 테스트 ==="
echo ""

# 1. 헬스 체크
echo "1. 헬스 체크..."
curl -s "$API_URL/api/health" | jq
echo ""

# 2. 세션 생성
echo "2. 세션 생성..."
SESSION_RESPONSE=$(curl -s -X POST "$API_URL/api/sessions" -H "Content-Type: application/json" -d '{}')
SESSION_ID=$(echo $SESSION_RESPONSE | jq -r '.session_id')
echo "Session ID: $SESSION_ID"
echo $SESSION_RESPONSE | jq
echo ""

# 3. 미로 생성
echo "3. 미로 생성..."
MAZE_RESPONSE=$(curl -s -X POST "$API_URL/api/sessions/$SESSION_ID/maze" \
  -H "Content-Type: application/json" \
  -d '{
    "maze_type": "generated",
    "size": 10,
    "barrier_type": "horizontal",
    "reward_num": 2
  }')
MAZE_ID=$(echo $MAZE_RESPONSE | jq -r '.maze_id')
echo "Maze ID: $MAZE_ID"
echo $MAZE_RESPONSE | jq '.maze_id, .start_position'
echo ""

# 4. SR 학습 실행
echo "4. SR 학습 실행 (500 iterations)..."
LEARNING_RESPONSE=$(curl -s -X POST "$API_URL/api/sessions/$SESSION_ID/learn" \
  -H "Content-Type: application/json" \
  -d "{
    \"maze_id\": \"$MAZE_ID\",
    \"learning_type\": \"sr\",
    \"max_iter\": 500,
    \"alpha\": 0.1,
    \"gamma\": 0.9
  }")
EXPERIMENT_ID=$(echo $LEARNING_RESPONSE | jq -r '.experiment_id')
echo "Experiment ID: $EXPERIMENT_ID"
echo $LEARNING_RESPONSE | jq 'del(.final_values)'
echo ""

# 5. 시각화 생성
echo "5. 시각화 생성..."
VIZ_RESPONSE=$(curl -s "$API_URL/api/sessions/$SESSION_ID/visualize/$EXPERIMENT_ID")
echo $VIZ_RESPONSE | jq
echo ""

# 6. 이미지 다운로드
echo "6. 이미지 다운로드..."
IMAGES=$(echo $VIZ_RESPONSE | jq -r '.images | to_entries[] | .value')
for img_url in $IMAGES; do
    filename=$(basename $img_url)
    echo "  Downloading $filename..."
    curl -s "$API_URL$img_url" --output "test_$filename"
done
echo ""

# 7. 세션 상태 조회
echo "7. 세션 상태 조회..."
curl -s "$API_URL/api/sessions/$SESSION_ID" | jq
echo ""

echo "=== 테스트 완료 ==="
echo "다운로드된 이미지: $(ls test_*.png 2>/dev/null | wc -l)개"
ls -lh test_*.png 2>/dev/null || echo "이미지가 없습니다"
