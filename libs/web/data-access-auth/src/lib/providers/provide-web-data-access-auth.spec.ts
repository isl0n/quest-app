import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AUTH_SESSION } from '@quest-app/web-util-auth';

import { AuthStore } from '../store/auth.store';
import { provideWebDataAccessAuth } from './provide-web-data-access-auth';

describe('provideWebDataAccessAuth', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('aliases AUTH_SESSION to the existing AuthStore instance', () => {
    const authStoreMock = {
      hydrate: vi.fn(),
      ensureHydrated: vi.fn(),
      login: vi.fn(),
      clearToken: vi.fn(),
      setToken: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: authStoreMock },
        provideWebDataAccessAuth()
      ]
    });

    expect(TestBed.inject(AUTH_SESSION)).toBe(authStoreMock);
    expect(TestBed.inject(AUTH_SESSION)).toBe(TestBed.inject(AuthStore));
  });
});
