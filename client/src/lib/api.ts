import { API_BASE, type ApiErrorBody, type FieldIssue, type SessionDto } from '@ums/shared';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Messages by field name, for errors that belong to form fields. */
  get fields(): Record<string, string> {
    if (!Array.isArray(this.details)) return {};
    const issues = this.details as FieldIssue[];
    return Object.fromEntries(issues.filter((issue) => issue.path).map((issue) => [issue.path, issue.message]));
  }
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** A value that is undefined is left out. */
  query?: Record<string, string | number | boolean | undefined>;
}

// Kept in memory only, so other scripts cannot read it from browser storage.
let accessToken: string | null = null;
let onSessionEnded: () => void = () => {};

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionEndedHandler = (handler: () => void) => {
  onSessionEnded = handler;
};

/** Sends one request. Every answer that is not a success becomes an `ApiError`. */
async function request(path: string, { method = 'GET', body, query }: RequestOptions): Promise<Response> {
  const values = Object.entries(query ?? {}).filter(([, value]) => value !== undefined);
  const search = values.length > 0 ? `?${new URLSearchParams(values.map(([key, value]) => [key, String(value)]))}` : '';
  const headers = new Headers();
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}${search}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'The server cannot be reached. Check your connection and try again');
  }

  if (response.ok) return response;
  const payload = (await response.json().catch(() => null)) as ApiErrorBody | null;
  throw new ApiError(
    response.status,
    payload?.error?.code ?? 'UNKNOWN',
    payload?.error?.message ?? UNCLEAR_ANSWER,
    payload?.error?.details,
  );
}

const UNCLEAR_ANSWER = 'The server did not answer correctly. Please try again';

async function send<T>(path: string, options: RequestOptions): Promise<T> {
  const response = await request(path, options);
  const payload = (await response.json().catch(() => null)) as { data: T } | null;
  if (payload && 'data' in payload) return payload.data;
  throw new ApiError(response.status, 'UNKNOWN', UNCLEAR_ANSWER);
}

let pendingRefresh: Promise<SessionDto | null> | null = null;

/**
 * Gets a new access token with the refresh cookie. A refresh token works once, so calls in
 * this tab share one request, and a browser lock makes other tabs wait for the new cookie.
 */
export function refreshSession(): Promise<SessionDto | null> {
  pendingRefresh ??= (async () => {
    const run = () => send<SessionDto | null>('/auth/refresh', { method: 'POST' });
    const session = navigator.locks ? await navigator.locks.request('ums-refresh', run) : await run();
    setAccessToken(session?.accessToken ?? null);
    return session;
  })().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

export const api = <T>(path: string, options: RequestOptions = {}) => withSession(() => send<T>(path, options));

/** Loads a file, such as a PDF. */
export const apiFile = (path: string) => withSession(async () => (await request(path, {})).blob());

/** Runs a request, and once more with a new access token when the old one has expired. */
async function withSession<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (error.code === 'TOKEN_INVALID') {
      const session = await refreshSession().catch((refreshError: unknown) => {
        if (refreshError instanceof ApiError && refreshError.status === 401) return null;
        throw refreshError;
      });
      if (session) return run();
    } else if (error.code !== 'SESSION_ENDED' && error.code !== 'UNAUTHORIZED') {
      throw error;
    }
    setAccessToken(null);
    onSessionEnded();
    throw error;
  }
}
