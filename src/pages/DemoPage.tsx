import { useCallback, useEffect, useMemo, useState } from 'react'
import AppBar from '../components/AppBar'
import BottomSheet from '../components/BottomSheet'
import TabBar from '../components/TabBar'
import LearnControls from '../components/controls/LearnControls'
import MapControls from '../components/controls/MapControls'
import VisualizeControls from '../components/controls/VisualizeControls'
import { apiClient } from '../api/client'
import CanvasGrid from '../render/CanvasGrid'
import type { LearnRequest, MazeCreateRequest } from '../types/api'

type TabKey = 'map' | 'learn' | 'visualize'

const SESSION_KEY = 'future-sr-session'

function DemoPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('map')
  const [sessionId, setSessionId] = useState(
    () => localStorage.getItem(SESSION_KEY) ?? '',
  )
  const [sessionStatus, setSessionStatus] = useState('Creating session')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [mazeConfig, setMazeConfig] = useState<MazeCreateRequest>({
    maze_type: 'generated',
    size: 10,
    barrier_type: 'horizontal',
    reward_num: 2,
  })
  const [mazeId, setMazeId] = useState<string>('')
  const [mazeArray, setMazeArray] = useState<number[][] | null>(null)
  const [rewardArray, setRewardArray] = useState<number[][] | null>(null)
  const [startPosition, setStartPosition] = useState<[number, number] | null>(
    null,
  )

  const [learningType, setLearningType] = useState<'sr' | 'td'>('sr')
  const [maxIter, setMaxIter] = useState(500)
  const [alpha, setAlpha] = useState(0.1)
  const [gamma, setGamma] = useState(0.9)
  const [experimentId, setExperimentId] = useState<string>('')
  const [learnStatus, setLearnStatus] = useState<string>('Idle')
  const [executionTime, setExecutionTime] = useState<number | null>(null)

  const [images, setImages] = useState<Record<string, string>>({})
  const [selectedImageKey, setSelectedImageKey] = useState<string | null>(null)

  const createSession = useCallback(async () => {
    setBusy(true)
    setError(null)
    setSessionStatus('Creating session')
    try {
      const response = await apiClient.createSession()
      setSessionId(response.session_id)
      localStorage.setItem(SESSION_KEY, response.session_id)
      setSessionStatus('Session ready')
    } catch (err) {
      setSessionStatus('Session failed')
      setError(err instanceof Error ? err.message : 'Failed to create session')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (!sessionId && !busy) {
      createSession()
    } else if (sessionId) {
      setSessionStatus('Session ready')
    }
  }, [sessionId, busy, createSession])

  const resetSession = async () => {
    setSessionId('')
    localStorage.removeItem(SESSION_KEY)
    setMazeId('')
    setMazeArray(null)
    setRewardArray(null)
    setStartPosition(null)
    setExperimentId('')
    setImages({})
    setSelectedImageKey(null)
    setLearnStatus('Idle')
    setExecutionTime(null)
    await createSession()
  }

  const handleGenerateMaze = async () => {
    if (!sessionId) return
    setBusy(true)
    setError(null)
    try {
      const response = await apiClient.createMaze(sessionId, mazeConfig)
      setMazeId(response.maze_id)
      setMazeArray(response.maze_array)
      setRewardArray(response.reward_array)
      setStartPosition(response.start_position)
      setImages({})
      setSelectedImageKey(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create maze')
    } finally {
      setBusy(false)
    }
  }

  const handleRunLearning = async () => {
    if (!sessionId || !mazeId) return
    setBusy(true)
    setError(null)
    setLearnStatus('Running')
    try {
      const payload: LearnRequest = {
        maze_id: mazeId,
        learning_type: learningType,
        max_iter: maxIter,
        alpha,
        gamma,
      }
      const response = await apiClient.runLearning(sessionId, payload)
      setExperimentId(response.experiment_id)
      setLearnStatus(response.status ?? 'Completed')
      setExecutionTime(response.execution_time ?? null)
    } catch (err) {
      setLearnStatus('Failed')
      setError(err instanceof Error ? err.message : 'Failed to run learning')
    } finally {
      setBusy(false)
    }
  }

  const handleFetchVisuals = async () => {
    if (!sessionId || !experimentId) return
    setBusy(true)
    setError(null)
    try {
      const response = await apiClient.visualize(sessionId, experimentId)
      const resolved = Object.fromEntries(
        Object.entries(response.images).map(([key, path]) => [
          key,
          apiClient.imageUrl(path),
        ]),
      )
      setImages(resolved)
      const firstKey = Object.keys(resolved)[0] ?? null
      setSelectedImageKey(firstKey)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load images')
    } finally {
      setBusy(false)
    }
  }

  const visualizeUrl = useMemo(() => {
    if (!selectedImageKey) return null
    return images[selectedImageKey] ?? null
  }, [images, selectedImageKey])

  return (
    <div className="demo-page">
      <AppBar
        sessionId={sessionId}
        sessionStatus={sessionStatus}
        onNewSession={resetSession}
        busy={busy}
      />
      <main className="demo-main">
        <div className="canvas-card">
          {activeTab === 'visualize' && visualizeUrl ? (
            <img className="viz-image" src={visualizeUrl} alt="visualization" />
          ) : (
            <CanvasGrid
              mazeArray={mazeArray}
              rewardArray={rewardArray}
              startPosition={startPosition}
            />
          )}
        </div>
        <div className="status-panel">
          <div>
            <span className="status-label">Maze</span>
            <span>{mazeId ? 'Ready' : 'Not generated'}</span>
          </div>
          <div>
            <span className="status-label">Learning</span>
            <span>{learnStatus}</span>
          </div>
          <div>
            <span className="status-label">Experiment</span>
            <span>{experimentId || 'None'}</span>
          </div>
          <div>
            <span className="status-label">Time</span>
            <span>
              {executionTime ? `${executionTime.toFixed(2)}s` : '—'}
            </span>
          </div>
        </div>
        {error ? <div className="error-banner">{error}</div> : null}
      </main>
      <BottomSheet>
        <TabBar active={activeTab} onChange={setActiveTab} />
        {activeTab === 'map' ? (
          <MapControls
            value={mazeConfig}
            onChange={setMazeConfig}
            onGenerate={handleGenerateMaze}
            busy={busy || !sessionId}
          />
        ) : null}
        {activeTab === 'learn' ? (
          <LearnControls
            learningType={learningType}
            maxIter={maxIter}
            alpha={alpha}
            gamma={gamma}
            onChange={({ learningType, maxIter, alpha, gamma }) => {
              setLearningType(learningType)
              setMaxIter(maxIter)
              setAlpha(alpha)
              setGamma(gamma)
            }}
            onRun={handleRunLearning}
            busy={busy}
            disabled={!mazeId}
          />
        ) : null}
        {activeTab === 'visualize' ? (
          <VisualizeControls
            hasExperiment={Boolean(experimentId)}
            busy={busy}
            images={images}
            selectedKey={selectedImageKey}
            onFetch={handleFetchVisuals}
            onSelect={setSelectedImageKey}
          />
        ) : null}
      </BottomSheet>
    </div>
  )
}

export default DemoPage
