export interface RetryOptions {
  baseDelay?: number;
  maxDelay?: number;
  maxAttempts?: number;
  jitter?: () => number;
  isRetryable?: (error: unknown) => boolean;
  onRetry?: (attempt: number, error: unknown, delayMs: number) => void;
}

export class PermanentError extends Error {
  constructor(message: string) { super(message); this.name = 'PermanentError'; }
}

export function statusCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as { status?: number; statusCode?: number; response?: { status?: number; headers?: Record<string,string> } };
    return candidate.status ?? candidate.statusCode ?? candidate.response?.status;
  }
  return undefined;
}

export function retryAfterMs(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const candidate = error as { response?: { headers?: Record<string, string> }; headers?: Record<string, string> };
  const value = candidate.response?.headers?.['retry-after'] ?? candidate.headers?.['retry-after'];
  if (!value) return undefined;
  const seconds = Number(value);
  return Number.isFinite(seconds) ? seconds * 1000 : undefined;
}

export function defaultRetryable(error: unknown): boolean {
  if (error instanceof PermanentError) return false;
  const code = statusCode(error);
  if (code !== undefined) return [408, 409, 425, 429, 500, 502, 503, 504].includes(code);
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return /network|timeout|timed out|aborted|overloaded|empty response|truncated|max_tokens|finish reason length|blocked|filtered/.test(message);
}

export async function withRetry<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const baseDelay = options.baseDelay ?? Number(process.env.RETRY_BASE_DELAY_MS ?? 2000);
  const maxDelay = options.maxDelay ?? Number(process.env.RETRY_MAX_DELAY_MS ?? 60000);
  const maxAttempts = options.maxAttempts ?? Number(process.env.RETRY_MAX_ATTEMPTS ?? 6);
  const jitter = options.jitter ?? (() => 0.5 + Math.random() * 0.5);
  const isRetryable = options.isRetryable ?? defaultRetryable;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !isRetryable(error)) throw error;
      const retryAfter = retryAfterMs(error);
      const exponential = Math.min(maxDelay, baseDelay * 2 ** (attempt - 1));
      const delay = retryAfter ?? exponential * jitter();
      options.onRetry?.(attempt, error, delay);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
