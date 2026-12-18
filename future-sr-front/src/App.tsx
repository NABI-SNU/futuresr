/**
 * @file Root application component — layout, auto-recompute, and sheet management.
 *
 * ## Layout (top to bottom)
 * 1. Header (title + subtitle)
 * 2. Error banner (dismissible, click-to-close)
 * 3. Loading overlay (fixed, covers entire screen during API calls)
 * 4. OverlayModeSwitcher (TD / SR / Eigen pills)
 * 5. MazeGrid (main viewport, flex: 1)
 * 6. ColorLegend (gradient bar with min/max)
 * 7. EditToolbar (wall / reward / start — always visible)
 * 8. PlaybackControls (TD/SR history slider — conditional)
 * 9. EigenControls (eigenvector selector — conditional)
 * 10. Bottom nav bar (Maze / Learn tabs)
 * 11. Bottom sheets (Maze Setup, Learning + Revalue)
 *
 * ## Auto-recompute effect
 * When `maze`, `rewards`, or `start` change AND results already exist,
 * a 600ms debounced action runs:
 * - `maze` change (topology/wall edit): full `runAll()` from scratch
 * - `rewards` change: `handleRewardChange()` + `resumeTD()` + `resumeSR(true)`
 * - `start` change: `resumeTD()` + `resumeSR(true)`
 *
 * The first mount is skipped via `hasMountedRef`.
 *
 * ## Refactoring notes
 * - `SheetView` state could move into the Zustand store if other components
 *   need to open/close sheets programmatically.
 * - The auto-recompute effect watches all three deps — fine for now, but
 *   could use a hash/checksum for deep equality if false triggers occur.
 */
import { useEffect, useRef, useState } from 'react';
import { useStore } from './store';
import { MazeGrid } from './components/MazeGrid';
import { MazeControls } from './components/MazeControls';
import { EditToolbar } from './components/EditToolbar';
import { OverlayModeSwitcher } from './components/OverlayModeSwitcher';
import { LearningPanel } from './components/LearningPanel';
import { PlaybackControls } from './components/PlaybackControls';
import { EigenControls } from './components/EigenControls';
import { RevaluePanel } from './components/RevaluePanel';
import { BottomSheet } from './components/BottomSheet';
import { ColorLegend } from './components/ColorLegend';
import { ConvergenceKPI } from './components/ConvergenceKPI';
import './App.css';

type SheetView = 'maze' | 'learn' | null;

export default function App() {
  const {
    loading, error, setError,
    maze, rewards, start,
    hasResults, runAll, resumeTD, resumeSR, handleRewardChange,
    tdNeedsRelearn, overlayMode,
  } = useStore();
  const [activeSheet, setActiveSheet] = useState<SheetView>(null);
  const hasMountedRef = useRef(false);

  // Track previous values to detect what changed
  const prevMazeRef = useRef(maze);
  const prevRewardsRef = useRef(rewards);
  const prevStartRef = useRef(start);
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevMazeRef.current = maze;
      prevRewardsRef.current = rewards;
      prevStartRef.current = start;
      return;
    }
    if (!hasResults()) {
      prevMazeRef.current = maze;
      prevRewardsRef.current = rewards;
      prevStartRef.current = start;
      return;
    }

    const mazeChanged = prevMazeRef.current !== maze;
    const rewardsChanged = prevRewardsRef.current !== rewards;
    const startChanged = prevStartRef.current !== start;
    // Update refs before the debounced action
    prevMazeRef.current = maze;
    prevRewardsRef.current = rewards;
    prevStartRef.current = start;
    const timer = window.setTimeout(() => {
      if (mazeChanged) {
        // Wall/topology change: re-learn everything from scratch
        void runAll();
      } else if (rewardsChanged) {
        // Reward relocation: SR revalue instant, then TD/SR adapt from previous state
        void handleRewardChange(); // instant SR revalue + mark TD as needs-relearn
        void resumeTD();           // TD re-learns from old values
        void resumeSR(true);       // keep SR matrix fixed while adapting values
      } else if (startChanged) {
        // Start-position change: keep SR matrix fixed and adapt values
        void resumeTD();
        void resumeSR(true);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [maze, rewards, start, hasResults, runAll, resumeTD, resumeSR, handleRewardChange]);

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">SR Matrix Explorer</h1>
        <span className="app-subtitle">Hippocampal Successor Representation</span>
      </header>

      {/* Error banner */}
      {error && (
        <button type="button" className="error-banner" onClick={() => setError(null)}>
          <span>{error}</span>
          <span className="dismiss" aria-hidden="true">✕</span>
        </button>
      )}

      {/* Loading overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="spinner" />
          <span>Computing…</span>
        </div>
      )}

      {/* Overlay mode switcher - always visible */}
      <OverlayModeSwitcher />

      {/* Learning required badge — shown when TD needs re-learning after reward change */}
      {tdNeedsRelearn && overlayMode === 'td' && (
        <div className="relearn-badge">
          ⏳ Learning required — TD re-adapting…
        </div>
      )}

      {/* Main maze view */}
      <main className="maze-viewport">
        <MazeGrid />
      </main>

      {/* Color legend */}
      <ColorLegend />

      {/* Convergence KPI — iterations to 90% convergence */}
      <ConvergenceKPI />

      {/* Contextual controls based on overlay mode */}
      <EditToolbar />
      <PlaybackControls />
      <EigenControls />

      {/* Bottom navigation bar */}
      <nav className="bottom-nav">
        <button
          type="button"
          className={`nav-btn ${activeSheet === 'maze' ? 'active' : ''}`}
          onClick={() => setActiveSheet(activeSheet === 'maze' ? null : 'maze')}
        >
          <span className="nav-icon">🏗</span>
          <span className="nav-label">Maze</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${activeSheet === 'learn' ? 'active' : ''}`}
          onClick={() => setActiveSheet(activeSheet === 'learn' ? null : 'learn')}
        >
          <span className="nav-icon">🧠</span>
          <span className="nav-label">Learn</span>
        </button>
      </nav>

      {/* Bottom Sheets */}
      <BottomSheet
        open={activeSheet === 'maze'}
        onClose={() => setActiveSheet(null)}
        title="Maze Setup"
      >
        <MazeControls />
      </BottomSheet>

      <BottomSheet
        open={activeSheet === 'learn'}
        onClose={() => setActiveSheet(null)}
        title="Learning"
      >
        <LearningPanel />
        <RevaluePanel />
      </BottomSheet>
    </div>
  );
}
