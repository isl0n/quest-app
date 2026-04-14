import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { ThemeService } from './theme.service';

const THEME_CLASSES = ['theme-light', 'theme-dark', 'dark'];

function clearThemeClasses(document: Document): void {
  document.documentElement.classList.remove(...THEME_CLASSES);
  document.body?.classList.remove(...THEME_CLASSES);
}

describe('ThemeService', () => {
  let service: ThemeService;
  let document: Document;

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.restoreAllMocks();

    TestBed.configureTestingModule({
      providers: [ThemeService],
    });

    service = TestBed.inject(ThemeService);
    document = TestBed.inject(DOCUMENT);
    clearThemeClasses(document);
  });

  afterEach(() => {
    clearThemeClasses(document);
    localStorage.clear();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('init restores the persisted dark theme and applies the document classes', () => {
    localStorage.setItem('qa.theme', 'dark');

    service.init();

    expect(service.theme()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.body.classList.contains('theme-dark')).toBe(true);
    expect(document.body.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('qa.theme')).toBe('dark');
  });

  it('init falls back to light when the persisted value is invalid or unreadable', () => {
    localStorage.setItem('qa.theme', 'system');

    service.init();

    expect(service.theme()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    service.setTheme('dark');
    clearThemeClasses(document);

    service.init();

    expect(service.theme()).toBe('light');
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.body.classList.contains('theme-light')).toBe(true);
  });

  it('setTheme persists the theme by default and keeps storage untouched when persist is disabled', () => {
    service.setTheme('dark');

    expect(localStorage.getItem('qa.theme')).toBe('dark');
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
    expect(document.body.classList.contains('theme-dark')).toBe(true);

    localStorage.setItem('qa.theme', 'dark');

    service.setTheme('light', { persist: false });

    expect(service.theme()).toBe('light');
    expect(localStorage.getItem('qa.theme')).toBe('dark');
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(false);
    expect(document.body.classList.contains('theme-light')).toBe(true);
    expect(document.body.classList.contains('theme-dark')).toBe(false);
  });

  it('toggleTheme switches between light and dark modes', () => {
    service.init();

    service.toggleTheme();
    expect(service.theme()).toBe('dark');
    expect(localStorage.getItem('qa.theme')).toBe('dark');

    service.toggle();
    expect(service.theme()).toBe('light');
    expect(localStorage.getItem('qa.theme')).toBe('light');
  });

  it('swallows storage write failures while still updating the applied theme', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    service.setTheme('dark');

    expect(service.theme()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
    expect(document.body.classList.contains('theme-dark')).toBe(true);
  });

  it('does not persist during init and keeps body access optional', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    service.init();

    expect(setItemSpy).not.toHaveBeenCalled();
    expect(service.theme()).toBe('light');
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
  });
});
