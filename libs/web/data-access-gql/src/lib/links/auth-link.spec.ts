import { HttpHeaders } from '@angular/common/http';
import { vi } from 'vitest';

import { createAuthLink } from './auth-link';
import { clearAuthToken, setAuthToken } from '@quest-app/web-util-auth';

type OperationContext = { headers?: unknown };

function createOperation(headers?: unknown) {
  let context: OperationContext = { headers };

  return {
    getContext: () => context,
    setContext: (
      nextContext:
        | Partial<OperationContext>
        | ((prevContext: OperationContext) => Partial<OperationContext>),
    ) => {
      const resolvedContext =
        typeof nextContext === 'function' ? nextContext({ ...context }) : nextContext;

      context = { ...context, ...resolvedContext };
    },
    get headers() {
      return context.headers;
    },
  };
}

describe('createAuthLink', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAuthToken();
  });

  it('adds the bearer token while preserving existing HttpHeaders', () => {
    setAuthToken('jwt-token');
    const operation = createOperation(new HttpHeaders().set('X-Request-Id', 'req-1'));
    const forwardResult = { ok: true };
    const forward = vi.fn().mockReturnValue(forwardResult);

    const result = createAuthLink().request(operation as never, forward as never);

    expect(result).toBe(forwardResult);
    expect(forward).toHaveBeenCalledWith(operation);
    expect(operation.headers).toBeInstanceOf(HttpHeaders);
    expect((operation.headers as HttpHeaders).get('Authorization')).toBe(
      'Bearer jwt-token',
    );
    expect((operation.headers as HttpHeaders).get('X-Request-Id')).toBe('req-1');
  });

  it('replaces a stale Authorization header while preserving unrelated HttpHeaders', () => {
    setAuthToken('fresh-token');
    const operation = createOperation(
      new HttpHeaders()
        .set('Authorization', 'Bearer stale-token')
        .set('X-Trace', 'trace-1'),
    );
    const forward = vi.fn();

    createAuthLink().request(operation as never, forward as never);

    expect(forward).toHaveBeenCalledWith(operation);
    expect((operation.headers as HttpHeaders).get('Authorization')).toBe(
      'Bearer fresh-token',
    );
    expect((operation.headers as HttpHeaders).get('X-Trace')).toBe('trace-1');
  });

  it('falls back to a fresh HttpHeaders instance when the current context does not use HttpHeaders', () => {
    setAuthToken('jwt-token');
    const operation = createOperation({ Authorization: 'stale-token' });
    const forward = vi.fn();

    createAuthLink().request(operation as never, forward as never);

    expect(forward).toHaveBeenCalledWith(operation);
    expect(operation.headers).toBeInstanceOf(HttpHeaders);
    expect((operation.headers as HttpHeaders).get('Authorization')).toBe(
      'Bearer jwt-token',
    );
  });

  it('keeps the operation context unchanged when there is no token', () => {
    const operation = createOperation();
    const forwardResult = { ok: true };
    const forward = vi.fn().mockReturnValue(forwardResult);

    const result = createAuthLink().request(operation as never, forward as never);

    expect(result).toBe(forwardResult);
    expect(forward).toHaveBeenCalledWith(operation);
    expect(operation.headers).toBeUndefined();
  });

  it('does not rewrite non-HttpHeaders context when there is no token', () => {
    const originalHeaders = { 'X-Request-Id': 'req-1' };
    const operation = createOperation(originalHeaders);
    const forward = vi.fn();

    createAuthLink().request(operation as never, forward as never);

    expect(forward).toHaveBeenCalledWith(operation);
    expect(operation.headers).toBe(originalHeaders);
  });
});
