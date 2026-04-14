import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { AUTH_SESSION, AuthSessionPort } from '@quest-app/web-util-auth';

import { App } from './app';

describe('App', () => {
  let authSessionMock: AuthSessionPort;
  let shouldBlockUi: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    shouldBlockUi = signal(false);
    authSessionMock = {
      token: signal<string | null>(null),
      me: signal(null),
      role: signal(null),
      isAuthenticated: signal(false),
      isHydrating: signal(false),
      isReady: signal(true),
      isLoginPending: signal(false),
      shouldBlockUi,
      setToken: vi.fn(),
      clearToken: vi.fn(),
      hydrate: vi.fn().mockResolvedValue(undefined),
      ensureHydrated: vi.fn().mockResolvedValue(undefined),
      login: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: AUTH_SESSION, useValue: authSessionMock },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the routed app shell and triggers session hydration when the UI is not blocked', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('router-outlet')).toBeTruthy();
    expect(compiled.querySelector('qa-loading-block')).toBeNull();
    expect(authSessionMock.ensureHydrated).toHaveBeenCalled();
  });

  it('renders the blocking loading state while the auth session is being restored', async () => {
    shouldBlockUi.set(true);
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('router-outlet')).toBeNull();
    expect(compiled.querySelector('qa-loading-block')).toBeTruthy();
    expect(compiled.textContent).toContain('Восстанавливаем сессию');
    expect(authSessionMock.ensureHydrated).toHaveBeenCalledTimes(1);
  });
});
