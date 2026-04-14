import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'qa.theme';
const THEME_LIGHT_CLASS = 'theme-light';
const THEME_DARK_CLASS = 'theme-dark';
const TAILWIND_DARK_CLASS = 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly themeState = signal<ThemeMode>('light');

  readonly theme = this.themeState.asReadonly();
  readonly isDark = computed(() => this.themeState() === 'dark');

  init(): void {
    const persistedTheme = this.readPersistedTheme();

    this.applyTheme(persistedTheme ?? 'light', {
      persist: false
    });
  }

  setTheme(theme: ThemeMode, options?: { persist?: boolean }): void {
    this.applyTheme(theme, { persist: options?.persist ?? true });
  }

  toggle(): void {
    this.setTheme(this.isDark() ? 'light' : 'dark');
  }

  toggleTheme(): void {
    this.toggle();
  }

  private applyTheme(theme: ThemeMode, options: { persist: boolean }): void {
    const root = this.document.documentElement;
    const body = this.document.body;
    const isDark = theme === 'dark';

    root.classList.remove(THEME_LIGHT_CLASS, THEME_DARK_CLASS);
    root.classList.add(isDark ? THEME_DARK_CLASS : THEME_LIGHT_CLASS);
    root.classList.toggle(TAILWIND_DARK_CLASS, isDark);

    body?.classList.remove(THEME_LIGHT_CLASS, THEME_DARK_CLASS);
    body?.classList.add(isDark ? THEME_DARK_CLASS : THEME_LIGHT_CLASS);
    body?.classList.toggle(TAILWIND_DARK_CLASS, isDark);

    this.themeState.set(theme);

    if (options.persist) {
      this.persistTheme(theme);
    }
  }

  private readPersistedTheme(): ThemeMode | null {
    try {
      const value = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);

      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  private persistTheme(theme: ThemeMode): void {
    try {
      globalThis.localStorage?.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage access errors
    }
  }
}
