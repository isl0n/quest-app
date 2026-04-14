import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { vi } from 'vitest';

type ApolloRequest = NonNullable<InstanceType<typeof import('@apollo/client').ApolloLink>['request']>;

const mockCombinedGraphQLErrorsIs = vi.hoisted(() => vi.fn());

vi.mock('@apollo/client/errors', () => ({
  CombinedGraphQLErrors: {
    is: mockCombinedGraphQLErrorsIs,
  },
}));

vi.mock('@apollo/client/link/error', async () => {
  const { ApolloLink } =
    await vi.importActual<typeof import('@apollo/client')>('@apollo/client');

  return {
    ErrorLink: class extends ApolloLink {
      constructor(readonly handler: (payload: { error: unknown }) => unknown) {
        super();
      }

      override request(
        operation: Parameters<ApolloRequest>[0],
        forward: Parameters<ApolloRequest>[1]
      ): ReturnType<ApolloRequest> {
        void operation;
        void forward;
        return new Observable() as ReturnType<ApolloRequest>;
      }
    },
  };
});

import { createAuthErrorLink } from './auth-error-link';
import {
  clearAuthToken,
  LogoutService,
  setAuthToken,
} from '@quest-app/web-util-auth';

type ErrorLinkWithHandler = {
  handler: (payload: { error: unknown }) => unknown;
};

describe('createAuthErrorLink', () => {
  let logoutServiceMock: { logout: ReturnType<typeof vi.fn> };
  let logoutServiceFactory: ReturnType<typeof vi.fn>;
  let link: ErrorLinkWithHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
    clearAuthToken();

    logoutServiceMock = {
      logout: vi.fn().mockResolvedValue(undefined),
    };
    logoutServiceFactory = vi.fn(() => logoutServiceMock);

    TestBed.configureTestingModule({
      providers: [{ provide: LogoutService, useFactory: logoutServiceFactory }],
    });

    link = TestBed.runInInjectionContext(
      () => createAuthErrorLink() as unknown as ErrorLinkWithHandler,
    );
  });

  it('does not resolve LogoutService while the Apollo link is being created', () => {
    expect(logoutServiceFactory).not.toHaveBeenCalled();
  });

  it('logs the user out when GraphQL returns UNAUTHENTICATED and a token exists', async () => {
    setAuthToken('jwt-token');
    mockCombinedGraphQLErrorsIs.mockReturnValue(true);

    await link.handler({
      error: {
        errors: [{ extensions: { code: 'UNAUTHENTICATED' } }],
      },
    });

    expect(logoutServiceMock.logout).toHaveBeenCalledWith({
      reason: 'expired',
      preserveReturnUrl: true,
    });
    expect(logoutServiceFactory).toHaveBeenCalledTimes(1);
  });

  it('logs the user out when the transport returns HTTP 401 and a token exists', async () => {
    setAuthToken('jwt-token');
    mockCombinedGraphQLErrorsIs.mockReturnValue(false);

    await link.handler({
      error: {
        status: 401,
      },
    });

    expect(logoutServiceMock.logout).toHaveBeenCalledWith({
      reason: 'expired',
      preserveReturnUrl: true,
    });
  });

  it('also logs the user out when the transport exposes statusCode 401', async () => {
    setAuthToken('jwt-token');
    mockCombinedGraphQLErrorsIs.mockReturnValue(false);

    await link.handler({
      error: {
        statusCode: 401,
      },
    });

    expect(logoutServiceMock.logout).toHaveBeenCalledWith({
      reason: 'expired',
      preserveReturnUrl: true,
    });
  });

  it('ignores authentication errors when there is no active token', async () => {
    mockCombinedGraphQLErrorsIs.mockReturnValue(false);

    await link.handler({
      error: {
        statusCode: 401,
      },
    });

    expect(logoutServiceMock.logout).not.toHaveBeenCalled();
  });

  it('ignores malformed GraphQL errors even when the CombinedGraphQLErrors guard matches', async () => {
    setAuthToken('jwt-token');
    mockCombinedGraphQLErrorsIs.mockReturnValue(true);

    await link.handler({
      error: {
        errors: null,
      },
    });

    expect(logoutServiceMock.logout).not.toHaveBeenCalled();
  });

  it('ignores unrelated GraphQL and transport errors', async () => {
    setAuthToken('jwt-token');
    mockCombinedGraphQLErrorsIs.mockReturnValue(true);

    await link.handler({
      error: {
        errors: [{ extensions: { code: 'FORBIDDEN' } }],
      },
    });
    await link.handler({
      error: {
        status: 500,
      },
    });

    expect(logoutServiceMock.logout).not.toHaveBeenCalled();
  });
});
