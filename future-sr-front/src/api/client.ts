/**
 * @file API client — typed fetch wrappers for all backend endpoints.
 *
 * Uses raw `fetch` (no axios). All requests go through Vite's dev proxy
 * (`/api` → `http://127.0.0.1:8000`), so `BASE_URL` defaults to `''`.
 *
 * ## Endpoints (8 total)
 * - **Maze**: `getPresets`, `createPresetMaze`, `generateMaze`, `validateMaze`
 * - **Learning**: `runTDLearning`, `runSRLearning`, `revalueSR`
 * - **Eigen**: `computeEigen`
 *
 * ## Error handling
 * Non-2xx responses throw `ApiError` with `status` and `detail` fields.
 * The caller (store's `runAll`, component handlers) catches and sets `error` state.
 *
 * ## Refactoring notes
 * - `request<T>()` and `post<T>()` are generic helpers; if request complexity grows
 *   (auth headers, retries, AbortController), consider a class-based client or
 *   wrapping with a library like ky.
 * - `BASE_URL` is read once at module load from `VITE_API_URL` env var.
 */
import type {
  PresetsResponse,
  PresetMazeRequest,
  GenerateMazeRequest,
  MazeResponse,
  ValidateResponse,
  LearningRequest,
  SRLearningRequest,
  TDResumeRequest,
  SRResumeRequest,
  TDLearningResponse,
  SRLearningResponse,
  SRResumeResponse,
  SRRevalueRequest,
  SRRevalueResponse,
  EigenRequest,
  EigenResponse,
} from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(res.status, body.detail ?? JSON.stringify(body));
  }
  return res.json();
}

function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

// === Maze endpoints ===

export function getPresets(): Promise<PresetsResponse> {
  return request<PresetsResponse>('/api/maze/presets');
}

export function createPresetMaze(req: PresetMazeRequest): Promise<MazeResponse> {
  return post<MazeResponse>('/api/maze/preset', req);
}

export function generateMaze(req: GenerateMazeRequest): Promise<MazeResponse> {
  return post<MazeResponse>('/api/maze/generate', req);
}

export function validateMaze(maze: number[][]): Promise<ValidateResponse> {
  return post<ValidateResponse>('/api/maze/validate', { maze });
}

// === Learning endpoints ===

export function runTDLearning(req: LearningRequest): Promise<TDLearningResponse> {
  return post<TDLearningResponse>('/api/learn/td', req);
}

export function runSRLearning(req: SRLearningRequest): Promise<SRLearningResponse> {
  return post<SRLearningResponse>('/api/learn/sr', req);
}

export function resumeTDLearning(req: TDResumeRequest): Promise<TDLearningResponse> {
  return post<TDLearningResponse>('/api/learn/td/resume', req);
}

export function resumeSRLearning(req: SRResumeRequest): Promise<SRResumeResponse> {
  return post<SRResumeResponse>('/api/learn/sr/resume', req);
}

export function revalueSR(req: SRRevalueRequest): Promise<SRRevalueResponse> {
  return post<SRRevalueResponse>('/api/learn/sr/revalue', req);
}


// === Eigen endpoint ===

export function computeEigen(req: EigenRequest): Promise<EigenResponse> {
  return post<EigenResponse>('/api/eigen', req);
}

export { ApiError };
