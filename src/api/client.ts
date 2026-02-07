import type {
  LearnRequest,
  LearnResponse,
  MazeCreateRequest,
  MazeCreateResponse,
  SessionCreateResponse,
  VisualizeResponse,
} from '../types/api'

const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ||
  'http://localhost:8000'

const buildUrl = (path: string) => {
  if (path.startsWith('http')) return path
  return `${API_BASE}${path}`
}

const requestJson = async <T>(path: string, options?: RequestInit) => {
  const response = await fetch(buildUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `${response.status} ${response.statusText}`)
  }

  return (await response.json()) as T
}

export const apiClient = {
  createSession: () =>
    requestJson<SessionCreateResponse>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  createMaze: (sessionId: string, payload: MazeCreateRequest) =>
    requestJson<MazeCreateResponse>(`/api/sessions/${sessionId}/maze`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  runLearning: (sessionId: string, payload: LearnRequest) =>
    requestJson<LearnResponse>(`/api/sessions/${sessionId}/learn`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  visualize: (sessionId: string, experimentId: string) =>
    requestJson<VisualizeResponse>(
      `/api/sessions/${sessionId}/visualize/${experimentId}`,
    ),
  imageUrl: (path: string) => buildUrl(path),
}
