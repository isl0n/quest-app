jest.mock('@nx/playwright/preset', () => ({
  nxE2EPreset: jest.fn(() => ({
    reporter: [['list']]
  }))
}));

jest.mock('@playwright/test', () => ({
  defineConfig: (config: unknown) => config,
  devices: {
    'Desktop Chrome': { browserName: 'chromium' },
    'Desktop Firefox': { browserName: 'firefox' },
    'Desktop Safari': { browserName: 'webkit' }
  }
}));

jest.mock('@nx/devkit', () => ({
  workspaceRoot: 'D:/Work/My/quest-app'
}));

describe('web-e2e playwright config', () => {
  const originalBaseUrl = process.env['BASE_URL'];

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    delete process.env['BASE_URL'];
  });

  afterAll(() => {
    if (originalBaseUrl === undefined) {
      delete process.env['BASE_URL'];
    } else {
      process.env['BASE_URL'] = originalBaseUrl;
    }
  });

  async function loadConfig() {
    let config!: Awaited<typeof import('./playwright.config')>['default'];
    let presetMock!: jest.Mock;

    jest.isolateModules(() => {
      config = require('./playwright.config').default;
      presetMock = (jest.requireMock('@nx/playwright/preset') as {
        nxE2EPreset: jest.Mock;
      }).nxE2EPreset;
    });

    return { config, presetMock };
  }

  it('keeps the stability-first baseline with one worker and local web server wiring', async () => {
    const { config, presetMock } = await loadConfig();

    expect(presetMock).toHaveBeenCalledWith(
      expect.stringContaining('playwright.config.ts'),
      { testDir: './src' }
    );
    expect(config.workers).toBe(1);
    expect(config.use?.baseURL).toBe('http://localhost:4200');
    expect(config.use?.trace).toBe('on-first-retry');
    expect(config.webServer).toEqual({
      command: 'npx nx run web:serve',
      url: 'http://localhost:4200',
      reuseExistingServer: true,
      cwd: 'D:/Work/My/quest-app'
    });
  });

  it('keeps the cross-browser project list and respects BASE_URL overrides', async () => {
    process.env['BASE_URL'] = 'https://qa.quest-app.example';

    const { config } = await loadConfig();
    const projectNames = config.projects?.map((project) => project.name);

    expect(config.use?.baseURL).toBe('https://qa.quest-app.example');
    expect(projectNames).toEqual(['chromium', 'firefox', 'webkit']);
  });
});
