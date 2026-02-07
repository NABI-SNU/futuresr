# Future-SR Frontend Plan (API v2)

## Goal
- Mobile-first React + TypeScript demo where each audience member can create a session, generate a maze, run SR/TD learning, and visualize results using the existing FastAPI endpoints in README_API.md.

## Constraints
- Use existing API as-is; backend changes postponed.
- Render maze as a grid canvas (from `maze_array`).
- Default learning type: SR.

## Planned UX
- Single-page demo with AppBar, central canvas/image area, and bottom-sheet controls.
- Three tabs:
  - Map: generate maze and view grid canvas.
  - Learn: run learning and show status/time.
  - Visualize: fetch and display visualization images.

## Data Flow
1. Create session: `POST /api/sessions` → store session ID (localStorage).
2. Generate maze: `POST /api/sessions/{session_id}/maze` → render grid.
3. Run learning: `POST /api/sessions/{session_id}/learn` → get experiment ID.
4. Visualize: `GET /api/sessions/{session_id}/visualize/{experiment_id}` → show images.

## Proposed Structure
- `src/app/App.tsx`
- `src/pages/DemoPage.tsx`
- `src/api/client.ts`
- `src/components/AppBar.tsx`
- `src/components/BottomSheet.tsx`
- `src/components/TabBar.tsx`
- `src/components/controls/MapControls.tsx`
- `src/components/controls/LearnControls.tsx`
- `src/components/controls/VisualizeControls.tsx`
- `src/render/CanvasGrid.tsx`
- `src/types/api.ts`
- `src/styles/*` (global + component styles)

## Visual Style
- Mobile-first layout, large touch targets.
- Neutral light theme with gradient background and deliberate typography.
- Canvas and image view centered, scaled for mobile.

## Verification Checklist
- Session creation + persistence
- Maze generation and grid rendering
- Learning run and experiment ID capture
- Visualization fetch and image display
