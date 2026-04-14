import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';

import { AuthSessionService, LogoutService } from '@quest-app/web-util-auth';

import { AppShellComponent } from './app-shell';
import { ThemeService } from '../theme/theme.service';

describe('AppShellComponent', () => {
  const handset$ = new BehaviorSubject({ matches: false });
  const isAdmin = signal(false);
  const isDark = signal(false);
  const logoutMock = {
    logout: vi.fn().mockResolvedValue(true)
  };
  const themeMock = {
    isDark,
    toggle: vi.fn(() => {
      isDark.set(!isDark());
    })
  };
  const authSessionMock = {
    isAdmin
  };
  const breakpointObserverMock = {
    observe: vi.fn((query: string | string[]) => {
      const matchesHandset = Array.isArray(query)
        ? query.includes(Breakpoints.Handset)
        : query === Breakpoints.Handset;

      return matchesHandset ? handset$.asObservable() : of({ matches: false });
    })
  };

  beforeEach(() => {
    handset$.next({ matches: false });
    isAdmin.set(false);
    isDark.set(false);
    vi.clearAllMocks();
  });

  function createFixture() {
    return TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([]),
        { provide: BreakpointObserver, useValue: breakpointObserverMock },
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: LogoutService, useValue: logoutMock },
        { provide: ThemeService, useValue: themeMock }
      ]
    }).createComponent(AppShellComponent);
  }

  it('shows admin navigation only for admins and derives theme labels', () => {
    isAdmin.set(true);

    const fixture = createFixture();

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Пользователи');
    expect(text).toContain('Архив');
    expect(fixture.componentInstance.sidenavMode()).toBe('side');
    expect(fixture.componentInstance.sidenavOpened()).toBe(true);
    expect(fixture.componentInstance.themeToggleLabel()).toBe('Включить тёмную тему');
    expect(fixture.componentInstance.themeToggleIcon()).toBe('dark_mode');
  });

  it('closes the drawer only on mobile and toggles theme/logout actions', async () => {
    const fixture = createFixture();

    fixture.detectChanges();

    const drawer = { close: vi.fn() };

    fixture.componentInstance.closeOnMobile(drawer);
    expect(drawer.close).not.toHaveBeenCalled();

    handset$.next({ matches: true });
    fixture.detectChanges();

    fixture.componentInstance.closeOnMobile(drawer);
    fixture.componentInstance.toggleTheme();
    await fixture.componentInstance.logout();

    expect(drawer.close).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.sidenavMode()).toBe('over');
    expect(fixture.componentInstance.sidenavOpened()).toBe(false);
    expect(themeMock.toggle).toHaveBeenCalledTimes(1);
    expect(logoutMock.logout).toHaveBeenCalledWith({ reason: 'manual' });
  });

  it('hides admin links for regular users, renders the mobile shell, and switches dark-theme labels', () => {
    handset$.next({ matches: true });
    isDark.set(true);

    const fixture = createFixture();

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const menuButton = fixture.nativeElement.querySelector(
      'button[aria-label="Открыть меню"]'
    ) as HTMLButtonElement | null;
    const mailLink = fixture.nativeElement.querySelector(
      'footer a[href="mailto:support@example.com"]'
    ) as HTMLAnchorElement | null;

    expect(text).toContain('Профиль');
    expect(text).toContain('Квесты');
    expect(text).not.toContain('Пользователи');
    expect(text).not.toContain('Архив');
    expect(text).toContain('support@example.com');
    expect(menuButton).toBeTruthy();
    expect(mailLink?.textContent).toContain('support@example.com');
    expect(fixture.componentInstance.themeToggleLabel()).toBe(
      'Включить светлую тему'
    );
    expect(fixture.componentInstance.themeToggleIcon()).toBe('light_mode');
  });
});
