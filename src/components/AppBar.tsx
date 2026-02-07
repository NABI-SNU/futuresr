type AppBarProps = {
  sessionId: string
  sessionStatus: string
  onNewSession: () => void
  busy?: boolean
}

const shorten = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value

function AppBar({ sessionId, sessionStatus, onNewSession, busy }: AppBarProps) {
  return (
    <header className="app-bar">
      <div className="app-title">
        <span className="app-title__eyebrow">Future-SR</span>
        <span className="app-title__main">Mobile Learning Demo</span>
      </div>
      <div className="app-status">
        <div className="status-pill">
          <span className="status-dot" />
          <span>{sessionStatus}</span>
        </div>
        <div className="status-meta">
          {sessionId ? `Session ${shorten(sessionId)}` : 'No session'}
        </div>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={onNewSession}
          disabled={busy}
        >
          New Session
        </button>
      </div>
    </header>
  )
}

export default AppBar
