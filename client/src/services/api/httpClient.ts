export type QueryParamValue =
  | string
  | number
  | boolean
  | readonly string[]
  | undefined
  | null;

export type QueryParams = object;

export interface ApiErrorPayload {
  success?: boolean;
  code?: string;
  message?: string;
  details?: unknown;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: QueryParams;
}

/**
 * Structured HTTP/API error matching the backend uniform JSON error contract.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Resolves the configured API base URL without trailing slashes.
 * Defaults to same-origin (`""`) so Vite dev proxy and deployed single-origin routing work uniformly.
 */
export function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured !== 'string') {
    return '';
  }
  return configured.trim().replace(/\/+$/, '');
}

/**
 * Serializes defined query parameters into a `?key=value` suffix while omitting empty values.
 */
export function buildQueryString(params?: QueryParams): string {
  if (!params) {
    return '';
  }

  const searchParams = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      continue;
    }

    if (Array.isArray(rawValue)) {
      const cleaned = rawValue
        .map((item) => String(item).trim())
        .filter((item) => item.length > 0);
      if (cleaned.length > 0) {
        searchParams.set(key, cleaned.join(','));
      }
      continue;
    }

    searchParams.set(key, String(rawValue));
  }

  const encoded = searchParams.toString();
  return encoded ? `?${encoded}` : '';
}

export function resolveApiUrl(path: string, query?: QueryParams): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${resolveApiBaseUrl()}${normalizedPath}${buildQueryString(query)}`;
}

async function safeParseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * Executes an HTTP request against the SMACKGYM backend with cookie credentials enabled.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, query, headers: customHeaders, ...init } = options;
  const url = resolveApiUrl(path, query);

  const headers = new Headers(customHeaders);
  headers.set('Accept', 'application/json');

  let requestBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData || typeof body === 'string') {
      requestBody = body;
    } else {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      requestBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      body: requestBody,
      credentials: 'include',
    });
  } catch (networkError) {
    const message =
      networkError instanceof Error && networkError.message
        ? networkError.message
        : 'Unable to reach SMACKGYM servers. Please check your connection.';
    throw new ApiError(0, 'NETWORK_ERROR', message);
  }

  const payload = await safeParseJson(response);

  if (!response.ok) {
    const errPayload = (payload ?? {}) as ApiErrorPayload;
    const code =
      typeof errPayload.code === 'string' && errPayload.code
        ? errPayload.code
        : `HTTP_${response.status}`;
    const message =
      typeof errPayload.message === 'string' && errPayload.message
        ? errPayload.message
        : response.statusText || 'Request failed';
    throw new ApiError(response.status, code, message, errPayload.details);
  }

  if (
    payload !== null &&
    typeof payload === 'object' &&
    'success' in payload &&
    (payload as ApiErrorPayload).success === false
  ) {
    const errPayload = payload as ApiErrorPayload;
    throw new ApiError(
      response.status,
      errPayload.code ?? 'API_ERROR',
      errPayload.message ?? 'Request failed',
      errPayload.details,
    );
  }

  return payload as T;
}
