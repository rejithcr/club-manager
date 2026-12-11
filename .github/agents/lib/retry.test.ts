import { describe,it,expect,vi,afterEach } from 'vitest';
import { withRetry, PermanentError, defaultRetryable } from './retry';

afterEach(() => vi.useRealTimers());

describe('withRetry', () => {
  it('succeeds after a retryable failure', async () => {
    vi.useFakeTimers();
    let calls = 0;
    const promise = withRetry(async () => { calls++; if (calls === 1) throw new Error('503 overloaded'); return 'ok'; }, { baseDelay:100, jitter:()=>0.5 });
    await vi.runAllTimersAsync();
    expect(await promise).toBe('ok');
  });
  it('does not retry permanent errors', async () => {
    const operation = vi.fn(async () => { throw new PermanentError('401 invalid key'); });
    await expect(withRetry(operation)).rejects.toThrow('invalid key');
    expect(operation).toHaveBeenCalledTimes(1);
  });
  it('recognizes retryable and permanent HTTP statuses', () => {
    expect(defaultRetryable({status:429})).toBe(true);
    expect(defaultRetryable({status:503})).toBe(true);
    expect(defaultRetryable({status:400})).toBe(false);
    expect(defaultRetryable(new Error('truncated response (MAX_TOKENS)'))).toBe(false);
  });
  it('honors Retry-After', async () => {
    vi.useFakeTimers();
    const waits: number[] = [];
    let calls = 0;
    const promise = withRetry(async () => {
      calls++;
      if (calls === 1) throw Object.assign(new Error('limited'), { status:429, response:{headers:{'retry-after':'3'}} });
      return 'ok';
    }, { onRetry:(_attempt,_error,delay)=>waits.push(delay) });
    await vi.runAllTimersAsync();
    expect(await promise).toBe('ok');
    expect(waits[0]).toBe(3000);
  });
});
