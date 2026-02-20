# Future SR Front — OpenCode Reference

## What Is This

Mobile-first React+Vite web app for visualizing hippocampal Successor Representation (SR) matrices. Users create/edit mazes, set rewards and start positions, then compare TD learning vs SR learning vs eigenvector decomposition as overlay heatmaps.

**Stack**: React 19 + TypeScript 5.9 + Vite 7 + Zustand 5 (no router, no CSS framework)

---

## Architecture

```
src/
├── main.tsx                    # Entry point (StrictMode)
├── App.tsx                     # Root layout + auto-recompute effect
├── App.css                     # All component styles (single file)
├── index.css                   # CSS variables + reset + dark theme
├── api/
│   ├── types.ts                # Request/Response TypeScript types
│   ├── client.ts               # fetch wrapper, all API calls, BASE_URL=''
│   └── index.ts                # Barrel export
├── store/
│   └── index.ts                # Zustand store (single flat store, all state + actions)
├── utils/
│   ├── color.ts                # Color scales: viridis, diverging, heat + gridMinMax
│   └── sr.ts                   # SR matrix → 2D value grid conversion (V = M·r)
├── hooks/                      # Empty (unused)
└── components/
    ├── MazeGrid.tsx             # Main grid renderer + touch drag-painting
    ├── MazeControls.tsx         # Preset selector + maze generator (in bottom sheet)
    ├── EditToolbar.tsx          # Wall/Reward/Start tool switcher (always visible)
    ├── OverlayModeSwitcher.tsx  # TD/SR/Eigen mode pills (always visible)
    ├── LearningPanel.tsx        # Learning params + Learn button (in bottom sheet)
    ├── PlaybackControls.tsx     # TD/SR history timeline slider + play/pause
    ├── EigenControls.tsx        # Eigenvector index selector + prev/next
    ├── RevaluePanel.tsx         # SR revalue demo with mini reward grid (in bottom sheet)
    ├── ColorLegend.tsx          # Gradient color bar with min/max labels
    └── BottomSheet.tsx          # Swipe-to-dismiss modal sheet
```

---

## Key Files

### `store/index.ts` — State

Single Zustand store. Key state:

| State | Type | Purpose |
|-------|------|---------|
| `maze` | `number[][]` | 0=wall, 1=free |
| `rewards` | `number[][]` | Same shape as maze, float values |
| `start` | `[number, number]` | `[row, col]` of agent start position |
| `editTool` | `'wall' \| 'reward' \| 'start'` | Current editing mode |
| `overlayMode` | `'td' \| 'sr' \| 'eigen'` | Current visualization overlay |
| `tdResult / srResult / eigenResult` | API responses | Cached computation results |
| `srValuesHistory` | `number[][][]` | Derived: V = M·r for each SR snapshot |
| `historyIndex` | `number` | Current playback frame |
| `eigenIndex` | `number` | Current eigenvector being displayed |

Key actions:
- **`toggleCell(r, c)`**: Handles wall toggle, reward placement, and start placement based on `editTool`
- **`runAll()`**: Runs TD + SR + Eigen in parallel via `Promise.all`, derives `srValuesHistory`
- **`setMaze(maze, rewards, start)`**: Enforces wall border on the incoming maze (sets all edge cells to 0), clears rewards on newly-walled cells, relocates start if it lands on a wall, then resets all results.

### `components/MazeGrid.tsx` — Grid Rendering + Touch

- CSS Grid with `gridTemplateColumns: repeat(cols, 1fr)`
- Grid width: `min(calc(100vw - 24px), calc(55dvh * cols / rows))`
- Touch handling: `getCellFromTouch()` uses `getBoundingClientRect()` to map touch coords to grid cells
- `touchedRef` prevents double-toggle (touch + click on mobile)
- `paintingRef` enables drag-painting walls on touch move

### `api/client.ts` — API Layer

- `BASE_URL = ''` — all requests go through Vite proxy
- Vite proxy: `/api/*` → `http://127.0.0.1:8000`
- 8 endpoints: presets, preset maze, generate maze, validate, TD learn, SR learn, SR revalue, eigen

### `utils/sr.ts` — SR Matrix Math

- `srValuesFromMatrix(srMatrix, rewards, maze)` → `number[][]`
- Row-major indexing: `state_index = row * cols + col`
- `srValuesHistoryFromMatrices()` maps over snapshots

### `utils/color.ts` — Color Scales

- `colorScale(value, min, max, scale)` → `rgb(r,g,b)` string
- Scales: `viridis` (values), `diverging` (eigenvectors), `heat` (visits)
- `gridMinMax(grid, maze?)` — min/max ignoring wall cells

---

## Data Flow

```
User clicks cell
  → toggleCell(r, c) in store
    → Updates maze/rewards/start
      → App.tsx useEffect detects change
        → 600ms debounce
          → runAll() if hasResults()
            → TD + SR + Eigen API calls in parallel
              → Results stored → overlays re-render
```

**Maze format**: Outer border is always walls (0). Inner cells are free (1) or walls (0).
Default maze is a 5x5 grid with walls on the border and a ring of free cells inside.

**SR matrix dimensions**: Learning SR is `n_total x n_total` (all cells including walls). Eigen SR is `n_free x n_free` (free cells only). These are NOT interchangeable.

---

## UI Layout (Mobile-First)

```
┌──────────────────────┐
│     SR Matrix Explorer│  ← header
│  Hippocampal SR       │
├──────────────────────┤
│  [TD] [SR] [Eigen]   │  ← overlay mode pills
├──────────────────────┤
│                      │
│    ┌────────────┐    │
│    │ Maze Grid  │    │  ← main viewport (flex: 1)
│    │            │    │
│    └────────────┘    │
│                      │
├──────────────────────┤
│  Color Legend Bar     │  ← gradient + min/max
├──────────────────────┤
│ 🧱 Wall │ ★ Reward │ ▶ Start │  ← edit toolbar (always visible)
├──────────────────────┤
│ ⏮ ▶ ═══════ iter/500│  ← playback (TD/SR only, when results exist)
├──────────────────────┤
│  🏗 Maze  │  🧠 Learn │  ← bottom nav (opens sheets)
└──────────────────────┘
```

Bottom sheets (swipe down to dismiss):
- **Maze**: Preset selector + custom generator
- **Learn**: Params (alpha, gamma, iterations, log_every) + Learn button + SR revalue panel

---

## Conventions

- **Single CSS file** (`App.css`) for all component styles. No CSS modules or CSS-in-JS.
- **No router** — single page app
- **Zustand store** is flat (no slices, no middleware)
- **API client** uses raw `fetch` — no axios or other HTTP library
- **No test files** exist yet
- **Build**: `tsc -b && vite build`
- **Dev**: `vite` with proxy to backend at `http://127.0.0.1:8000`

---

## Known Bugs

*(None currently — previously known bugs listed below as resolved.)*

### ✅ FIXED — Border guard blocks reward/start on edge free cells

**Location**: `store/index.ts`, `toggleCell()`

**Problem**: An unconditional border guard (`if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return;`) blocked ALL tool interactions on border cells, even when free cells existed on edges.

**Fix applied**: The border guard now only activates when `editTool === 'wall'`. Reward and start tools pass through and rely on their own `maze[r][c] !== 1` checks downstream.

### ✅ FIXED — Presets with open borders don't get wall enforcement

**Location**: `store/index.ts`, `setMaze()`

**Problem**: `setMaze()` stored the incoming maze as-is. Presets returning mazes without border walls (e.g., open-edge grids) would be loaded without enforcing the wall border invariant, breaking the assumption that outer cells are always walls (0).

**Fix applied**: `setMaze()` now enforces wall borders by setting all edge cells to 0, clears rewards on cells that became walls, and relocates the start position to the first free cell if it landed on a wall.

---

## Backend Dependency

Backend server (separate repo) must be running at `http://127.0.0.1:8000`.
Start: `uvicorn api.main:app --reload`
Full API reference: see `api.md` in project root.
