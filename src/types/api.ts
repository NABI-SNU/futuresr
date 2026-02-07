export type SessionCreateResponse = {
  session_id: string
  created_at: string
  expires_at: string
  active_experiments: number
}

export type MazeCreateRequest = {
  maze_type: string
  size: number
  barrier_type?: string
  reward_num?: number
}

export type MazeCreateResponse = {
  maze_id: string
  maze_array: number[][]
  reward_array: number[][]
  start_position: [number, number]
  preview_image_url: string | null
}

export type LearnRequest = {
  maze_id: string
  learning_type: 'sr' | 'td'
  max_iter?: number
  alpha?: number
  gamma?: number
}

export type LearnResponse = {
  experiment_id: string
  learning_type: 'sr' | 'td'
  status: string
  final_values?: number[][]
  history_length?: number
  execution_time?: number
  error?: string | null
}

export type VisualizeResponse = {
  experiment_id: string
  images: Record<string, string>
}
