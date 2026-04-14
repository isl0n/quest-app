import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { vi } from 'vitest';

import { appConfig } from './app.config';

describe('appConfig', () => {
  const titleMock = {
    setTitle: vi.fn()
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();

    TestBed.configureTestingModule({
      providers: [
        ...(appConfig.providers ?? []),
        { provide: Title, useValue: titleMock }
      ]
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('sets branded document titles when the route has a title', () => {
    const strategy = TestBed.inject(TitleStrategy);

    vi.spyOn(strategy, 'buildTitle').mockReturnValue('Профиль');

    strategy.updateTitle({} as RouterStateSnapshot);

    expect(titleMock.setTitle).toHaveBeenCalledWith('Профиль — Квесты');
  });

  it('falls back to the base app title when the route title is missing', () => {
    const strategy = TestBed.inject(TitleStrategy);

    vi.spyOn(strategy, 'buildTitle').mockReturnValue(undefined);

    strategy.updateTitle({} as RouterStateSnapshot);

    expect(titleMock.setTitle).toHaveBeenCalledWith('Квесты');
  });
});
