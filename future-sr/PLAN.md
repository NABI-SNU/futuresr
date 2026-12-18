# PLAN: core_AI 구현 계획

## 분석 결과 요약

`predictive-map-simulations.ipynb`와 `core_AI/` 폴더를 비교 분석한 결과, 아래 5개 항목이 notebook에 있으나 core_AI에 미구현 상태.

### 이미 구현 완료된 항목
| 항목 | 파일 |
|------|------|
| Maze 생성 함수들 (square, circular, trapezoidal, hexagonal, hairpin, multicomp) | `maze.py` |
| MazeGenerator class (barrier + reward 자동 생성) | `maze.py` |
| TD Learning (value function update, policy, softmax) | `TD_learning.py` |
| SR Learning (SR matrix TD update, random policy, get_V) | `SR_learning.py` |
| Transition matrix & Analytic SR (T, M = (I - γT)^-1) | `eigendecomposition.py` |
| Eigendecomposition & eigvec 시각화 | `eigendecomposition.py` |
| Value history plot, SR matrix history, SR rows/cols on maze, open field fig2c | `visualize.py` |

### 미구현 항목 (우선순위순)

#### 1. `preferred_direction_policy` → `SR_learning.py`
- **중요도**: 🔴 높음
- **설명**: 1D maze에서 오른쪽 80% / 왼쪽 20% 확률의 비대칭 방향 정책
- **용도**: Place field skew 실험 핵심 (Fig 3 재현)
- **원본 위치**: ipynb cell 21, lines 766-773
- **구현 내용**:
  ```python
  def preferred_direction_policy(self, s, directions=None, probs=None):
      # 1D: directions=[[0,1],[0,-1]], probs=[0.8, 0.2]
      # 2 neighbors → p=[0.8, 0.2], 1 neighbor → p=[1]
  ```

#### 2. `compute_cut` / `cut_approx` → `eigendecomposition.py`
- **중요도**: 🔴 높음
- **설명**: SR matrix eigendecomposition 기반 recursive graph cut subgoal discovery
- **용도**: Fig 8 재현 (SR 기반 subgoal/bottleneck 발견)
- **원본 위치**: ipynb cell 33, lines 1117-1140
- **구현 내용**:
  ```python
  def compute_cut(maze, mask, depth, max_depth=3):
      # Fiedler vector (2nd eigenvector of SR) 기반 recursive partitioning
      # yield from 패턴, mask에 2/3 값으로 partition 표시
  
  def cut_approx(maze):
      return compute_cut(maze, np.ones(maze.shape), 1)
  ```

#### 3. Reward Decoupling → `SR_learning.py`
- **중요도**: 🔴 중간
- **설명**: SR 한 번 학습 후 서로 다른 reward vector로 value map 즉시 재계산
- **용도**: SR의 핵심 장점 시연 (reward 변경 시 재학습 불필요)
- **원본 위치**: ipynb cells 17-19
- **구현 내용**:
  ```python
  def get_V_with_reward(self, reward_vec):
      # v_sr = (sr_matrix @ reward_vec.flatten()).reshape(maze.shape)
      # 기존 get_V()와 별도로, 임의의 reward vector 사용 가능
  ```

#### 4. Place Field Skew Line Plot → `visualize.py`
- **중요도**: 🔴 중간
- **설명**: 1D SR의 M(:, s⁵), M(s¹, :), M(s⁵, :) line plot 비교
- **용도**: Place field skew 시각적 확인 (Fig 3 보조)
- **구현 내용**:
  ```python
  def plot_sr_line_1d(sr_matrix, state_indices, mode='col', labels=None):
      # mode='col' → M(:, s'), mode='row' → M(s, :)
      # 여러 state를 하나의 line plot에 overlay
  ```

#### 5. Visited Heatmap → `visualize.py`
- **중요도**: 🟡 낮음
- **설명**: 방문 횟수 시각화 전용 함수
- **구현 내용**:
  ```python
  def plot_visited_heatmap(maze, visited, name='visited'):
      # maze 위에 방문 횟수 heatmap overlay
  ```

## 구현 순서
1. preferred_direction_policy (SR_learning.py)
2. compute_cut / cut_approx (eigendecomposition.py)
3. reward decoupling (SR_learning.py)
4. place field skew line plot (visualize.py)
5. visited heatmap (visualize.py)
