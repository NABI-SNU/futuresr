# PLAN: Teleport 구현 계획

## 개요
Maze 내 순간이동 포탈 — 특정 셀에 도달하면 다른 셀로 즉시 이동하는 구조.

## 영향 범위 (3개 레이어)

### 1. Maze 표현 (`maze.py`)
현재 maze는 `0/1` 2D array (벽/통로)만 지원. 포탈 정보를 추가로 저장해야 함.

```python
# 옵션 A: 별도 dict로 관리 (기존 maze array 변경 없음)
teleports = {(2, 3): (7, 1), (7, 1): (2, 3)}  # 양방향 포탈

# 옵션 B: MazeGenerator에 메서드 추가
def add_teleport(self, from_pos, to_pos, bidirectional=True)
```

### 2. Policy/Learning (`TD_learning.py`, `SR_learning.py`)
현재 `policy()`와 `random_policy()`에서 `s_new`를 결정한 뒤, teleport 체크 필요:

```python
# s_new 결정 후
if s_new in self.teleports:
    s_new = self.teleports[tuple(s_new)]
```

`TD_learning_base`에 넣으면 SR_learning도 자동 상속.

### 3. Transition matrix (`eigendecomposition.py`)
Analytic SR 계산 시 `transition_matrix()`가 인접 셀만 고려. 포탈 연결 반영 필요:

```python
def transition_matrix(maze, teleports=None):
    # 기존 adjacency 생성 후
    if teleports:
        for (r1,c1), (r2,c2) in teleports.items():
            # from 셀의 이웃 목록에 to 셀 추가
            adja[idx[r1,c1], idx[r2,c2]] = 1
    # 정규화
```

## 핵심 설계 결정

| 결정사항 | 옵션 |
|---------|------|
| 포탈 작동 방식 | A) 이웃처럼 취급 (한 step 소모) vs B) 도달 즉시 자동 이동 (zero-cost) |
| 방향성 | 양방향 vs 단방향 |
| 저장 위치 | `maze.py`의 MazeGenerator vs TD_learning_base의 속성 |

## 추천: "추가 이웃" 방식 (옵션 A)

이유:
- Transition matrix에 자연스럽게 반영됨 (T 행렬의 nonzero entry 추가)
- SR의 analytic/TD 양쪽 모두 일관됨
- 기존 `valid_state` → `get_neighbors` 패턴으로 깔끔하게 확장 가능
