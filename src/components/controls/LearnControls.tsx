type LearnControlsProps = {
  learningType: 'sr' | 'td'
  maxIter: number
  alpha: number
  gamma: number
  onChange: (next: {
    learningType: 'sr' | 'td'
    maxIter: number
    alpha: number
    gamma: number
  }) => void
  onRun: () => void
  busy?: boolean
  disabled?: boolean
}

function LearnControls({
  learningType,
  maxIter,
  alpha,
  gamma,
  onChange,
  onRun,
  busy,
  disabled,
}: LearnControlsProps) {
  return (
    <div className="controls">
      <div className="control-row">
        <label>
          Learning Type
          <select
            value={learningType}
            onChange={(event) =>
              onChange({
                learningType: event.target.value as 'sr' | 'td',
                maxIter,
                alpha,
                gamma,
              })
            }
          >
            <option value="sr">SR</option>
            <option value="td">TD</option>
          </select>
        </label>
        <label>
          Max Iter
          <input
            type="number"
            min={50}
            max={5000}
            value={maxIter}
            onChange={(event) =>
              onChange({
                learningType,
                maxIter: Number(event.target.value),
                alpha,
                gamma,
              })
            }
          />
        </label>
      </div>
      <div className="control-row">
        <label>
          Alpha
          <input
            type="number"
            step="0.05"
            min={0.01}
            max={1}
            value={alpha}
            onChange={(event) =>
              onChange({
                learningType,
                maxIter,
                alpha: Number(event.target.value),
                gamma,
              })
            }
          />
        </label>
        <label>
          Gamma
          <input
            type="number"
            step="0.05"
            min={0.1}
            max={1}
            value={gamma}
            onChange={(event) =>
              onChange({
                learningType,
                maxIter,
                alpha,
                gamma: Number(event.target.value),
              })
            }
          />
        </label>
      </div>
      <button
        className="btn btn-primary"
        type="button"
        onClick={onRun}
        disabled={busy || disabled}
      >
        Run Learning
      </button>
    </div>
  )
}

export default LearnControls
