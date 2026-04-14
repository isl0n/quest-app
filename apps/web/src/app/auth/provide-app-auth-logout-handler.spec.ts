import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { vi } from 'vitest';

import { AUTH_LOGOUT_HANDLER, AuthLogoutHandler } from '@quest-app/web-util-auth';
import { QaToastService } from '@quest-app/web-ui';

import { provideAppAuthLogoutHandler } from './provide-app-auth-logout-handler';

describe('provideAppAuthLogoutHandler', () => {
  let handler: AuthLogoutHandler;
  let clearStoreMock: ReturnType<typeof vi.fn>;
  let toastMock: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    clearStoreMock = vi.fn().mockResolvedValue(undefined);
    toastMock = {
      error: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideAppAuthLogoutHandler(),
        {
          provide: Apollo,
          useValue: {
            client: {
              clearStore: clearStoreMock,
            },
          },
        },
        { provide: QaToastService, useValue: toastMock },
      ],
    });

    handler = TestBed.inject(AUTH_LOGOUT_HANDLER);
  });

  it('keeps AUTH_LOGOUT_HANDLER stable across repeated injections', () => {
    expect(TestBed.inject(AUTH_LOGOUT_HANDLER)).toBe(handler);
  });

  it('clears Apollo store on manual logout without showing the session-expired toast', async () => {
    await expect(handler.onLogout({ reason: 'manual' })).resolves.toBeUndefined();

    expect(clearStoreMock).toHaveBeenCalledTimes(1);
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('shows the session-expired toast after clearing Apollo store for expired sessions', async () => {
    await expect(handler.onLogout({ reason: 'expired' })).resolves.toBeUndefined();

    expect(clearStoreMock).toHaveBeenCalledTimes(1);
    expect(toastMock.error).toHaveBeenCalledWith(
      'Время сессии истекло. Войдите ещё раз.',
    );
  });

  it('still resolves logout when Apollo cache cleanup fails', async () => {
    clearStoreMock.mockRejectedValueOnce(new Error('boom'));

    await expect(handler.onLogout({ reason: 'manual' })).resolves.toBeUndefined();

    expect(clearStoreMock).toHaveBeenCalledTimes(1);
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('still shows the session-expired toast when Apollo cache cleanup fails', async () => {
    clearStoreMock.mockRejectedValueOnce(new Error('boom'));

    await expect(handler.onLogout({ reason: 'expired' })).resolves.toBeUndefined();

    expect(clearStoreMock).toHaveBeenCalledTimes(1);
    expect(toastMock.error).toHaveBeenCalledWith(
      'Время сессии истекло. Войдите ещё раз.',
    );
  });
});
