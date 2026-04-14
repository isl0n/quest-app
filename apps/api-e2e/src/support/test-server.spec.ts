import axios from 'axios';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { startApiE2eServer, stopApiE2eServer } from './test-server';

jest.mock('@nestjs/core', () => ({
  NestFactory: {
    create: jest.fn(),
  },
}));

jest.mock('@quest-app/shared-env', () => ({
  env: {
    API_PREFIX: 'api',
  },
}));

jest.mock('../../../api/src/app/app.module', () => ({
  AppModule: class AppModule {},
}));

describe('api-e2e test server', () => {
  const globalState = globalThis as typeof globalThis & {
    __API_E2E_APP__?: INestApplication;
    __API_E2E_BASE_URL__?: string;
  };

  const nestFactoryCreate = jest.mocked(NestFactory.create);

  beforeEach(() => {
    jest.clearAllMocks();
    delete globalState.__API_E2E_APP__;
    delete globalState.__API_E2E_BASE_URL__;
    delete axios.defaults.baseURL;
  });

  afterEach(async () => {
    await stopApiE2eServer();
  });

  it('starts the API once, configures the prefix, and exposes axios baseURL', async () => {
    const close = jest.fn();
    const setGlobalPrefix = jest.fn();
    const listen = jest.fn().mockResolvedValue(undefined);
    const address = jest.fn().mockReturnValue({ port: 4310 });
    const app = {
      setGlobalPrefix,
      listen,
      getHttpServer: () => ({ address }),
      close,
    } as unknown as INestApplication;

    nestFactoryCreate.mockResolvedValue(app);

    await expect(startApiE2eServer()).resolves.toBe('http://127.0.0.1:4310');
    expect(NestFactory.create).toHaveBeenCalledTimes(1);
    expect(setGlobalPrefix).toHaveBeenCalledWith('api');
    expect(listen).toHaveBeenCalledWith(0, '127.0.0.1');
    expect(axios.defaults.baseURL).toBe('http://127.0.0.1:4310');

    await stopApiE2eServer();

    expect(close).toHaveBeenCalledTimes(1);
    expect(globalState.__API_E2E_APP__).toBeUndefined();
    expect(globalState.__API_E2E_BASE_URL__).toBeUndefined();
    expect(axios.defaults.baseURL).toBeUndefined();
  });

  it('reuses the already started app instead of creating a second Nest instance', async () => {
    const app = {
      close: jest.fn().mockResolvedValue(undefined),
    } as unknown as INestApplication;

    globalState.__API_E2E_APP__ = app;
    globalState.__API_E2E_BASE_URL__ = 'http://127.0.0.1:4999';

    await expect(startApiE2eServer()).resolves.toBe('http://127.0.0.1:4999');
    expect(NestFactory.create).not.toHaveBeenCalled();
    expect(axios.defaults.baseURL).toBe('http://127.0.0.1:4999');
  });

  it('throws when the started app does not expose a numeric TCP port', async () => {
    const app = {
      setGlobalPrefix: jest.fn(),
      listen: jest.fn().mockResolvedValue(undefined),
      getHttpServer: () => ({ address: () => null }),
      close: jest.fn().mockResolvedValue(undefined),
    } as unknown as INestApplication;

    nestFactoryCreate.mockResolvedValue(app);

    await expect(startApiE2eServer()).rejects.toThrow(
      'API e2e server did not expose a numeric TCP port.',
    );
  });
});
