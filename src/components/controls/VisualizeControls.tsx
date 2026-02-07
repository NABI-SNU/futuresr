type VisualizeControlsProps = {
  hasExperiment: boolean
  busy?: boolean
  images: Record<string, string>
  selectedKey: string | null
  onFetch: () => void
  onSelect: (key: string) => void
}

const imageLabels: Record<string, string> = {
  maze: 'Maze',
  sr_matrix: 'SR Matrix',
  sr_rows: 'SR Rows',
  values_history: 'Values History',
}

function VisualizeControls({
  hasExperiment,
  busy,
  images,
  selectedKey,
  onFetch,
  onSelect,
}: VisualizeControlsProps) {
  const keys = Object.keys(images)

  return (
    <div className="controls">
      <button
        className="btn btn-primary"
        type="button"
        onClick={onFetch}
        disabled={!hasExperiment || busy}
      >
        Fetch Visualizations
      </button>
      <div className="pill-grid">
        {keys.length === 0 ? (
          <div className="empty-note">No images loaded yet.</div>
        ) : (
          keys.map((key) => (
            <button
              key={key}
              type="button"
              className={`pill ${selectedKey === key ? 'is-active' : ''}`}
              onClick={() => onSelect(key)}
            >
              {imageLabels[key] ?? key}
            </button>
          ))
        )}
      </div>
    </div>
  )
}

export default VisualizeControls
