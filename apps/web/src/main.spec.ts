import { vi } from 'vitest';

import { App } from './app/app';
import { appConfig } from './app/app.config';

describe('main bootstrap', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('bootstraps the root App with the shared appConfig', async () => {
    const bootstrapApplication = vi.fn().mockResolvedValue(undefined);

    vi.doMock('@angular/platform-browser', () => ({
      bootstrapApplication,
    }));

    await import('./main');

    expect(bootstrapApplication).toHaveBeenCalledTimes(1);
    const [rootComponent, config] = bootstrapApplication.mock.calls[0] ?? [];

    expect(rootComponent).toBeTypeOf('function');
    expect(rootComponent.name).toBe(App.name);
    expect(config).toEqual(
      expect.objectContaining({
        providers: expect.any(Array),
      }),
    );
    expect(config.providers).toHaveLength(appConfig.providers.length);
  });

  it('logs bootstrap failures to the console', async () => {
    const error = new Error('bootstrap failed');
    const bootstrapApplication = vi.fn().mockRejectedValue(error);
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    vi.doMock('@angular/platform-browser', () => ({
      bootstrapApplication,
    }));

    await import('./main');
    await Promise.resolve();

    expect(errorSpy).toHaveBeenCalledWith(error);
  });
});
