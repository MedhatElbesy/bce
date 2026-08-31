/**
 * Nest's default HttpException JSON body — no custom exception filter
 * exists in backend/src (docs/frontend/Frontend_Architecture.md §6).
 * `message` is a single string for most thrown exceptions, or a string
 * array for ValidationPipe failures (one entry per rejected field).
 */
export interface RawApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}

/** Normalized shape every ApiClient method throws on a non-2xx response. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: string[] | null;

  constructor(status: number, body: RawApiErrorBody | undefined, fallbackMessage: string) {
    const fieldErrors = Array.isArray(body?.message) ? body.message : null;
    const message: string = fieldErrors
      ? fieldErrors.join(' ')
      : ((body?.message as string | undefined) ?? fallbackMessage);
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
  get isConflict() {
    return this.status === 409;
  }
  get isValidation() {
    // The backend's ValidationPipe rejects with 400, never 422
    // (docs/frontend/Frontend_Architecture.md §8 — grepped, zero 422 uses).
    return this.status === 400 && this.fieldErrors !== null;
  }
}

/** Thrown by ApiClient when fetch itself fails (offline, DNS, CORS, timeout) — never a backend response. */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Unable to reach the server. Check your connection and try again.');
    this.name = 'NetworkError';
    this.cause = cause;
  }
}
