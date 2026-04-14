import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router
} from '@angular/router';
import { vi } from 'vitest';

import { ThemeService } from '@quest-app/web-ui';
import { AuthSessionService } from '@quest-app/web-util-auth';

import { Login } from './login';

interface LoginComponentApi {
  loginModel: WritableSignal<{
    email: string;
    password: string;
  }>;
  hidePassword(): boolean;
  isDarkTheme(): boolean;
  themeToggleAriaLabel(): string;
  submitErrorMessage(): string | null;
  togglePasswordVisibility(): void;
  toggleTheme(): void;
  doLogin(event: Event): Promise<void>;
}

describe('Login', () => {
  let authSessionMock: {
    isLoginPending: WritableSignal<boolean>;
    login: ReturnType<typeof vi.fn>;
  };
  let activatedRouteMock: {
    snapshot: {
      paramMap: ReturnType<typeof convertToParamMap>;
      queryParamMap: ReturnType<typeof convertToParamMap>;
    };
  };
  let themeServiceMock: {
    theme: WritableSignal<'light' | 'dark'>;
    toggleTheme: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let navigateByUrlSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    authSessionMock = {
      isLoginPending: signal(false),
      login: vi.fn().mockResolvedValue(undefined)
    };
    themeServiceMock = {
      theme: signal('light'),
      toggleTheme: vi.fn()
    };
    activatedRouteMock = {
      snapshot: {
        paramMap: convertToParamMap({}),
        queryParamMap: convertToParamMap({ returnUrl: '/quests/quest-1' })
      }
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: ThemeService, useValue: themeServiceMock },
        { provide: ActivatedRoute, useValue: activatedRouteMock }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs in with the current form model and redirects to the safe returnUrl', async () => {
    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn()
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass'
    });

    await component.doLogin(event);

    expect(authSessionMock.login).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'secret-pass'
    });
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/quests/quest-1');
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('maps invalid credentials to the user-facing login error message', async () => {
    authSessionMock.login.mockRejectedValue({
      code: 'UNAUTHENTICATED',
      message: 'Invalid credentials'
    });

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn()
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'wrong-pass'
    });

    await component.doLogin(event);

    expect(component.submitErrorMessage()).toBe('Неверный email или пароль.');
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
  });

  it('maps throttling errors to the user-facing rate-limit message', async () => {
    authSessionMock.login.mockRejectedValue({
      statusCode: 429,
      message: 'Too many requests',
    });

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn()
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass'
    });

    await component.doLogin(event);

    expect(component.submitErrorMessage()).toBe(
      'Слишком много попыток входа. Попробуйте позже.',
    );
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
  });

  it('falls back to the default profile route when returnUrl is unsafe', async () => {
    activatedRouteMock.snapshot.queryParamMap = convertToParamMap({
      returnUrl: '//malicious.example',
    });

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn(),
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass',
    });

    await component.doLogin(event);

    expect(authSessionMock.login).toHaveBeenCalledTimes(1);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/profile');
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('uses the generic login error message for unknown failures', async () => {
    authSessionMock.login.mockRejectedValue({
      networkError: {
        result: {
          errors: [{ extensions: { reason: 'unexpected' } }],
        },
      },
    });

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn(),
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass',
    });

    await component.doLogin(event);

    expect(component.submitErrorMessage()).toBe(
      'Не удалось войти. Проверьте данные и попробуйте ещё раз.',
    );
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
  });

  it('does not submit again while login is already pending', async () => {
    authSessionMock.isLoginPending.set(true);

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;
    const event = {
      preventDefault: vi.fn()
    } as unknown as Event;

    component.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass'
    });

    await component.doLogin(event);

    expect(authSessionMock.login).not.toHaveBeenCalled();
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('toggles password visibility locally', () => {
    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;

    expect(component.hidePassword()).toBe(true);

    component.togglePasswordVisibility();
    expect(component.hidePassword()).toBe(false);
  });

  it('derives the current theme state and delegates theme toggling', () => {
    themeServiceMock.theme.set('dark');

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;

    expect(component.isDarkTheme()).toBe(true);
    expect(component.themeToggleAriaLabel()).toBe(
      'Переключить на светлую тему',
    );

    component.toggleTheme();

    expect(themeServiceMock.toggleTheme).toHaveBeenCalledTimes(1);
  });

  it('exposes the light theme label before toggling', () => {
    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance as unknown as LoginComponentApi;

    expect(component.isDarkTheme()).toBe(false);
    expect(component.themeToggleAriaLabel()).toBe(
      'Переключить на тёмную тему',
    );
  });
});
