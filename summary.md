# Future SR Front — Work Summary

## Project Overview

Mobile-first React+Vite web app that visualizes hippocampal Successor Representation (SR) matrices. Users create/edit mazes, set rewards, and compare TD learning vs SR learning vs eigenvector decomposition as overlay heatmaps.

---

## Phase 1: Initial Project Scaffold

- Initialized React+Vite+TypeScript project with Zustand for state management
- Built API client layer covering all 8 endpoints from `api.md`
- Built Zustand store, 10 components, mobile-first dark theme CSS
- Build + lint clean

## Phase 2: Unified Learning & Always-Editable UI

- Created `src/utils/sr.ts` — `srValuesFromMatrix()` and `srValuesHistoryFromMatrices()` for V = M·r
- Store: removed `'none'` overlay mode (default `'td'`), added `srValuesHistory`, `runAll()` (TD+SR+Eigen in parallel via `Promise.all`), `hasResults()`
- LearningPanel: simplified to 4 params (learning rate, discount, iterations, log every) + single "Learn" button
- OverlayModeSwitcher: removed "Edit" mode, only TD/SR/Eigen
- MazeGrid: always editable, icons always visible over heatmap, SR uses `srValuesHistory` for playback
- PlaybackControls: supports both TD and SR history
- ColorLegend: SR uses `srValuesHistory` snapshots
- App.tsx: EditToolbar always visible, debounced auto-recompute (600ms) on edits
- Build + lint clean

## Phase 3: External Access Fix

- Diagnosed `BASE_URL` pointing to `127.0.0.1:8000` — unreachable from external devices
- Final solution: **Vite proxy** in `vite.config.ts` proxying `/api` → `http://127.0.0.1:8000`, `BASE_URL` set to `''`
- No need to open port 8000 externally; all API requests go through Vite's 5173 port

## Phase 4: Mobile Touch & Grid Fixes

- **Double-toggle fix**: Added `touchedRef` — on `touchStart`, sets flag to `true`; `onClick` skips if flag is set. Desktop clicks still work (flag stays `false`)
- **Grid sizing fix**:
  - Removed `aspect-ratio: 1` from `.maze-cell` (was forcing minimum cell size)
  - Changed grid width to `min(calc(100vw - 24px), calc(55dvh * cols / rows))` — fits screen width AND respects height limit
  - Removed `max-height: 55dvh` from `.maze-grid` CSS (was causing overflow clipping + touch coordinate mismatch)
  - Added `min-height: 0` to `.maze-viewport` for proper flex shrinking
- Build clean

---

## Key Technical Details

| Topic | Detail |
|-------|--------|
| SR matrix dimensions | `sr_matrix_history` is `[snapshots][n_total][n_total]` where `n_total = rows * cols`, row-major indexing |
| Value from SR | `V[i] = sum_j(M[i][j] * r[j])` |
| Touch handling | `touchedRef` prevents double-toggle; `getCellFromTouch` uses `getBoundingClientRect()` for coordinate mapping |
| Grid sizing | Width = `min(screen width, height-derived width)` with `aspect-ratio` maintaining proportions |
| Vite proxy | All `/api/*` requests proxied to `http://127.0.0.1:8000`, so `BASE_URL = ''` |
| Auto-recompute | 600ms debounce, skips first mount, only fires if `hasResults()` is true |

---

## File Structure

```
E:\dev\future-sr-front\
├── api.md                          # API specification (reference)
├── vite.config.ts                  # Vite config with proxy
├── package.json                    # Project config
├── tsconfig.app.json               # TS config
├── index.html                      # Entry HTML with mobile viewport
├── src/
│   ├── main.tsx                    # Entry point
│   ├── App.tsx                     # Main layout + auto-recompute
│   ├── App.css                     # All component styles
│   ├── index.css                   # Base styles + CSS vars
│   ├── api/
│   │   ├── types.ts                # API types
│   │   ├── client.ts               # API client, BASE_URL=''
│   │   └── index.ts                # Barrel export
│   ├── store/
│   │   └── index.ts                # Zustand store with runAll/hasResults
│   ├── utils/
│   │   ├── color.ts                # Color scale utilities
│   │   └── sr.ts                   # SR matrix → value grid
│   └── components/
│       ├── MazeGrid.tsx            # Grid + touch handling
│       ├── MazeControls.tsx        # Preset/generate controls
│       ├── EditToolbar.tsx         # Wall/reward/start tools
│       ├── OverlayModeSwitcher.tsx # TD/SR/Eigen pills
│       ├── LearningPanel.tsx       # Single Learn button
│       ├── PlaybackControls.tsx    # TD+SR history playback
│       ├── EigenControls.tsx       # Eigenvector selector
│       ├── RevaluePanel.tsx        # SR revalue demo
│       ├── BottomSheet.tsx         # Mobile bottom sheet
│       └── ColorLegend.tsx         # Color bar legend
```

---

## User Constraints (Verbatim)

- "모바일 환경이니까 SR learning/TD learning/eigenvector는 각각 다른 모드로 오버레이처럼 보여줄 수 있게 할 거야"
- "학습 과정 자체는 항상 TD+SR을 모두 하는 것으로 하고, eigenvector도 항상 같이 뽑아줘"
- "learn 버튼을 누르면 learning rate, discount, iterations, log every만 남기고, 버튼은 learn 하나만 있는 거야"
- "가능하면 항상 edit 가능하게 하고, TD/SR/Eigen은 오버레이로 보여줘"
- "벽이나 reward, start를 클릭할 때마다 실시간 업데이트가 가능하면 그렇게 해줘"
