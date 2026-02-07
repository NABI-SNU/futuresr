import type { MazeCreateRequest } from '../../types/api'

type MapControlsProps = {
  value: MazeCreateRequest
  onChange: (next: MazeCreateRequest) => void
  onGenerate: () => void
  busy?: boolean
}

function MapControls({ value, onChange, onGenerate, busy }: MapControlsProps) {
  return (
    <div className="controls">
      <div className="control-row">
        <label>
          Maze Type
          <select
            value={value.maze_type}
            onChange={(event) =>
              onChange({ ...value, maze_type: event.target.value })
            }
          >
            <option value="generated">generated</option>
            <option value="square">square</option>
            <option value="circular">circular</option>
            <option value="hexagonal">hexagonal</option>
            <option value="hairpin">hairpin</option>
            <option value="multicomp">multicomp</option>
          </select>
        </label>
        <label>
          Size
          <input
            type="number"
            min={5}
            max={50}
            value={value.size}
            onChange={(event) =>
              onChange({ ...value, size: Number(event.target.value) })
            }
          />
        </label>
      </div>
      <div className="control-row">
        <label>
          Barrier Type
          <select
            value={value.barrier_type ?? 'horizontal'}
            onChange={(event) =>
              onChange({ ...value, barrier_type: event.target.value })
            }
          >
            <option value="horizontal">horizontal</option>
            <option value="diagonal">diagonal</option>
            <option value="random">random</option>
          </select>
        </label>
        <label>
          Rewards
          <input
            type="number"
            min={1}
            max={5}
            value={value.reward_num ?? 2}
            onChange={(event) =>
              onChange({ ...value, reward_num: Number(event.target.value) })
            }
          />
        </label>
      </div>
      <button
        className="btn btn-primary"
        type="button"
        onClick={onGenerate}
        disabled={busy}
      >
        Generate Map
      </button>
    </div>
  )
}

export default MapControls
